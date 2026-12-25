using Microsoft.EntityFrameworkCore;
using Persistence;

namespace API.Workers;

/// <summary>
/// Periodically cleans up expired OAuth authorization codes and stale revoked grants
/// so Neon PostgreSQL storage stays lean.
/// </summary>
public sealed class McpOAuthCleanupWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<McpOAuthCleanupWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TimeSpan.FromMinutes(2), stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        await CleanupAsync(stoppingToken);

        using var timer = new PeriodicTimer(Interval);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await CleanupAsync(stoppingToken);
        }
    }

    private async Task CleanupAsync(CancellationToken ct)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var now = DateTime.UtcNow;

            var codeCutoff = now.AddHours(-24);
            var staleCodes = await db.OAuthAuthorizationCodes
                .Where(c => c.ExpiresAt < codeCutoff || c.UsedAt != null && c.UsedAt < codeCutoff)
                .ToListAsync(ct);

            var grantCutoff = now.AddDays(-30);
            var staleGrants = await db.OAuthGrants
                .Where(g => g.ExpiresAt < grantCutoff || (g.RevokedAt != null && g.RevokedAt < grantCutoff))
                .ToListAsync(ct);

            if (staleCodes.Count > 0)
                db.OAuthAuthorizationCodes.RemoveRange(staleCodes);

            if (staleGrants.Count > 0)
                db.OAuthGrants.RemoveRange(staleGrants);

            if (staleCodes.Count > 0 || staleGrants.Count > 0)
            {
                await db.SaveChangesAsync(ct);
                logger.LogInformation(
                    "MCP OAuth cleanup removed {Codes} expired codes and {Grants} stale grants.",
                    staleCodes.Count,
                    staleGrants.Count);
            }
        }
        catch (OperationCanceledException)
        {
            // shutting down
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "MCP OAuth cleanup cycle encountered an error.");
        }
    }
}
