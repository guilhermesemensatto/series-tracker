using System.Text.Json;
using Application.Interfaces;
using Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Persistence;

namespace API.Workers;

/// <summary>
/// Proactively warms daily & weekly quality-filtered TMDB trending snapshots into both
/// PostgreSQL/SQLite (durable Last-Known-Good SWR store) and IMemoryCache.
/// </summary>
public class DiscoveryPrewarmerWorker(
    IServiceScopeFactory scopeFactory,
    IMemoryCache cache,
    ILogger<DiscoveryPrewarmerWorker> logger) : BackgroundService
{
    private static readonly TimeSpan RefreshInterval = TimeSpan.FromHours(6);
    private static readonly (string Window, string Lang)[] Targets =
    [
        ("day", "pt-BR"),
        ("day", "en-US"),
        ("week", "pt-BR"),
        ("week", "en-US"),
    ];

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(8), stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        await RefreshAllSnapshotsAsync(stoppingToken);

        using var timer = new PeriodicTimer(RefreshInterval);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await RefreshAllSnapshotsAsync(stoppingToken);
        }
    }

    private async Task RefreshAllSnapshotsAsync(CancellationToken ct)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var tmdb = scope.ServiceProvider.GetRequiredService<ITmdbAccessor>();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var updated = 0;
            foreach (var (window, lang) in Targets)
            {
                if (ct.IsCancellationRequested) break;

                try
                {
                    var items = await tmdb.GetTrendingAsync(window, lang);
                    if (items.Count == 0) continue;

                    var snapshotKey = $"discover:trending:{window}:{lang}";
                    var json = JsonSerializer.Serialize(items);
                    var now = DateTime.UtcNow;

                    var existing = await db.CachedSnapshots.FirstOrDefaultAsync(x => x.Key == snapshotKey, ct);
                    if (existing == null)
                    {
                        db.CachedSnapshots.Add(new CachedSnapshot
                        {
                            Key = snapshotKey,
                            PayloadJson = json,
                            UpdatedAt = now
                        });
                    }
                    else
                    {
                        existing.PayloadJson = json;
                        existing.UpdatedAt = now;
                    }

                    cache.Set(snapshotKey, items, RefreshInterval);
                    updated++;
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogWarning(ex, "DiscoveryPrewarmer skipped {Window}/{Lang}; retaining last-known-good snapshot.", window, lang);
                }
            }

            if (updated > 0)
            {
                await db.SaveChangesAsync(ct);
                logger.LogInformation("DiscoveryPrewarmer refreshed {Count} trending snapshots.", updated);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "DiscoveryPrewarmer cycle encountered an error; existing snapshots remain intact.");
        }
    }
}
