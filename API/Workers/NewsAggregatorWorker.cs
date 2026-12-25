using Application.Interfaces;
using Domain;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace API.Workers;

/// <summary>
/// Legally aggregates short RSS headlines & publisher attributions for tracked active shows
/// plus top general TV & Cinema buzz into PostgreSQL/SQLite, pruning items older than 14 days.
/// </summary>
public class NewsAggregatorWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<NewsAggregatorWorker> logger) : BackgroundService
{
    private static readonly TimeSpan RefreshInterval = TimeSpan.FromHours(6);
    private static readonly TimeSpan RetentionWindow = TimeSpan.FromDays(14);
    private static readonly string[] Languages = ["pt-BR", "en"];

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(20), stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        await AggregateNewsCycleAsync(stoppingToken);

        using var timer = new PeriodicTimer(RefreshInterval);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await AggregateNewsCycleAsync(stoppingToken);
        }
    }

    private async Task AggregateNewsCycleAsync(CancellationToken ct)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var newsProvider = scope.ServiceProvider.GetRequiredService<INewsFeedProvider>();

            // Prioritize active/returning tracked shows first, then recently added tracked shows
            var trackedShows = await db.Shows
                .Where(s => s.UserShows.Any() && s.MediaType != "movie")
                .OrderByDescending(s => s.Status == "Returning Series" || s.Status == "In Production" || s.Status == "Planned")
                .ThenByDescending(s => s.UserShows.Count)
                .Select(s => new { s.Id, s.Name })
                .Take(8)
                .ToListAsync(ct);

            var insertedTotal = 0;

            foreach (var lang in Languages)
            {
                if (ct.IsCancellationRequested) break;

                var batch = new List<RawNewsItem>();

                // 1. General top TV & Movie buzz
                var general = await newsProvider.FetchGeneralEntertainmentNewsAsync(lang, ct);
                batch.AddRange(general);

                // 2. Targeted renewal/premiere news for active tracked shows
                foreach (var show in trackedShows)
                {
                    if (ct.IsCancellationRequested) break;
                    var showNews = await newsProvider.FetchShowNewsAsync(show.Id, show.Name, lang, ct);
                    batch.AddRange(showNews);
                    await Task.Delay(TimeSpan.FromMilliseconds(200), ct);
                }

                if (batch.Count == 0) continue;

                // Deduplicate against existing hashes in DB for this language
                var candidateHashes = batch.Select(x => x.TitleHash).Distinct().ToList();
                var existingHashes = (await db.NewsArticles
                    .Where(x => x.Language == lang && candidateHashes.Contains(x.TitleHash))
                    .Select(x => x.TitleHash)
                    .ToListAsync(ct))
                    .ToHashSet(StringComparer.OrdinalIgnoreCase);

                var seenInBatch = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var now = DateTime.UtcNow;

                foreach (var item in batch.OrderByDescending(x => x.Category == "library").ThenByDescending(x => x.PublishedAt))
                {
                    if (existingHashes.Contains(item.TitleHash) || !seenInBatch.Add(item.TitleHash))
                        continue;

                    db.NewsArticles.Add(new NewsArticle
                    {
                        TitleHash = item.TitleHash,
                        Title = item.Title,
                        Snippet = item.Snippet,
                        Publisher = item.Publisher,
                        Url = item.Url,
                        ImageUrl = item.ImageUrl,
                        Language = item.Language,
                        ShowId = item.ShowId,
                        ShowName = item.ShowName,
                        Category = item.Category,
                        PublishedAt = item.PublishedAt,
                        FetchedAt = now
                    });
                    insertedTotal++;
                }

                await db.SaveChangesAsync(ct);
            }

            // Prune articles older than 14 days to keep Neon Free Tier storage lean
            var cutoff = DateTime.UtcNow.Subtract(RetentionWindow);
            var expired = await db.NewsArticles.Where(x => x.FetchedAt < cutoff).ToListAsync(ct);
            if (expired.Count > 0)
            {
                db.NewsArticles.RemoveRange(expired);
                await db.SaveChangesAsync(ct);
            }

            if (insertedTotal > 0)
            {
                logger.LogInformation("NewsAggregatorWorker stored {Inserted} new RSS headlines (pruned {Pruned}).", insertedTotal, expired.Count);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "NewsAggregatorWorker cycle failed softly; existing news remain intact.");
        }
    }
}
