using Application.Interfaces;
using Domain;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace API.Workers;

/// <summary>
/// Periodically re-syncs active (Returning / In Production / Planned) tracked shows via TMDB
/// with TVMaze schedule cross-verification so future seasons, status changes, and newly announced
/// premiere dates update automatically without blocking user requests.
/// </summary>
public class CatalogSyncWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<CatalogSyncWorker> logger) : BackgroundService
{
    private static readonly TimeSpan SyncInterval = TimeSpan.FromHours(12);
    private static readonly TimeSpan StaleThreshold = TimeSpan.FromHours(20);
    private const int BatchLimit = 12;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(35), stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        await RunSyncCycleAsync(stoppingToken);

        using var timer = new PeriodicTimer(SyncInterval);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await RunSyncCycleAsync(stoppingToken);
        }
    }

    private async Task RunSyncCycleAsync(CancellationToken ct)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var tmdb = scope.ServiceProvider.GetRequiredService<ITmdbAccessor>();
            var tvMaze = scope.ServiceProvider.GetRequiredService<ITvMazeScheduleProvider>();

            var staleCutoff = DateTime.UtcNow.Subtract(StaleThreshold);

            // Pick tracked TV shows that are still active (not permanently Ended/Canceled) or never synced
            var candidateIds = await db.Shows
                .Where(s =>
                    s.MediaType != "movie"
                    && s.UserShows.Any()
                    && (s.LastSyncedAt == null || s.LastSyncedAt < staleCutoff)
                    && (s.Status != "Ended" && s.Status != "Canceled" || s.LastSyncedAt == null))
                .OrderBy(s => s.LastSyncedAt ?? DateTime.MinValue)
                .Select(s => s.Id)
                .Take(BatchLimit)
                .ToListAsync(ct);

            if (candidateIds.Count == 0) return;

            var synced = 0;
            foreach (var showId in candidateIds)
            {
                if (ct.IsCancellationRequested) break;

                try
                {
                    var show = await db.Shows
                        .Include(s => s.Seasons)
                        .ThenInclude(sec => sec.Episodes)
                        .FirstOrDefaultAsync(s => s.Id == showId, ct);

                    if (show == null) continue;

                    var detailsTask = tmdb.GetShowDetailsAsync(show.Id);
                    var tvMazeTask = tvMaze.GetScheduleByNameAsync(show.Name, ct);
                    await Task.WhenAll(detailsTask, tvMazeTask);

                    var details = detailsTask.Result;
                    var maze = tvMazeTask.Result;

                    if (details != null)
                    {
                        if (!string.IsNullOrWhiteSpace(details.Status))
                            show.Status = details.Status;
                        if (!string.IsNullOrWhiteSpace(details.PosterPath))
                            show.PosterPath = details.PosterPath;
                        if (!string.IsNullOrWhiteSpace(details.BackdropPath))
                            show.BackdropPath = details.BackdropPath;

                        // Sync any newly added or latest regular season episodes
                        var regularSeasons = details.Seasons
                            .Where(sec => sec.SeasonNumber > 0)
                            .OrderBy(sec => sec.SeasonNumber)
                            .ToList();

                        var existingSeasonNumbers = show.Seasons.Select(s => s.SeasonNumber).ToHashSet();
                        var latestSeasonNum = regularSeasons.LastOrDefault()?.SeasonNumber ?? 0;

                        foreach (var tSeason in regularSeasons)
                        {
                            var isNewOrLatest = !existingSeasonNumbers.Contains(tSeason.SeasonNumber) || tSeason.SeasonNumber == latestSeasonNum;
                            if (!isNewOrLatest) continue;

                            var fullSeason = await tmdb.GetSeasonDetailsAsync(show.Id, tSeason.SeasonNumber);
                            var targetSeason = show.Seasons.FirstOrDefault(s => s.SeasonNumber == tSeason.SeasonNumber);

                            if (targetSeason == null)
                            {
                                targetSeason = new Season
                                {
                                    ShowId = show.Id,
                                    SeasonNumber = tSeason.SeasonNumber,
                                    Name = string.IsNullOrWhiteSpace(tSeason.Name) ? $"Season {tSeason.SeasonNumber}" : tSeason.Name,
                                    Overview = tSeason.Overview ?? string.Empty,
                                    PosterPath = tSeason.PosterPath ?? string.Empty,
                                    AirDate = TryParseUtcDate(tSeason.AirDate)
                                };
                                show.Seasons.Add(targetSeason);
                            }
                            else if (targetSeason.AirDate == null)
                            {
                                targetSeason.AirDate = TryParseUtcDate(tSeason.AirDate);
                            }

                            if (fullSeason?.Episodes != null)
                            {
                                foreach (var tEp in fullSeason.Episodes)
                                {
                                    var epAirDate = TryParseUtcDate(tEp.AirDate);
                                    var existingEp = targetSeason.Episodes.FirstOrDefault(e => e.EpisodeNumber == tEp.EpisodeNumber);
                                    if (existingEp == null)
                                    {
                                        targetSeason.Episodes.Add(new Episode
                                        {
                                            EpisodeNumber = tEp.EpisodeNumber,
                                            Name = tEp.Name ?? $"Episode {tEp.EpisodeNumber}",
                                            Overview = tEp.Overview ?? string.Empty,
                                            StillPath = tEp.StillPath ?? string.Empty,
                                            AirDate = epAirDate,
                                            Runtime = tEp.Runtime ?? 0
                                        });
                                    }
                                    else
                                    {
                                        if (epAirDate.HasValue && existingEp.AirDate != epAirDate)
                                            existingEp.AirDate = epAirDate;
                                        if (string.IsNullOrWhiteSpace(existingEp.StillPath) && !string.IsNullOrWhiteSpace(tEp.StillPath))
                                            existingEp.StillPath = tEp.StillPath;
                                        if (existingEp.Runtime == 0 && tEp.Runtime.HasValue && tEp.Runtime.Value > 0)
                                            existingEp.Runtime = tEp.Runtime.Value;
                                    }
                                }
                            }
                        }

                        // Compute NextEpisode & ProductionHint combining TMDB + TVMaze
                        DateTime? nextAirDate = TryParseUtcDate(details.NextEpisodeToAir?.AirDate);
                        string? nextCode = details.NextEpisodeToAir is { SeasonNumber: > 0, EpisodeNumber: > 0 }
                            ? $"S{details.NextEpisodeToAir.SeasonNumber:D2}E{details.NextEpisodeToAir.EpisodeNumber:D2}"
                            : null;

                        // Cross-verify with TVMaze when TMDB has no date yet
                        if (!nextAirDate.HasValue && maze?.NextEpisodeAirDate != null)
                        {
                            nextAirDate = maze.NextEpisodeAirDate;
                            nextCode ??= maze.NextEpisodeCode;
                        }

                        show.NextEpisodeAirDate = nextAirDate;
                        show.NextEpisodeCode = nextCode;
                        show.ProductionHint = BuildProductionHint(show, details.InProduction, regularSeasons, maze);
                    }
                    else if (maze != null)
                    {
                        // TMDB unavailable: fall back gracefully to TVMaze status/date
                        if (maze.NextEpisodeAirDate.HasValue)
                        {
                            show.NextEpisodeAirDate = maze.NextEpisodeAirDate;
                            show.NextEpisodeCode = maze.NextEpisodeCode;
                        }
                        if (!string.IsNullOrWhiteSpace(maze.Status))
                        {
                            show.ProductionHint = $"TVMaze · {maze.Status}";
                        }
                    }

                    show.LastSyncedAt = DateTime.UtcNow;
                    await db.SaveChangesAsync(ct);
                    synced++;

                    // Gentle pacing to respect external API limits and keep EC2 RAM flat
                    await Task.Delay(TimeSpan.FromMilliseconds(350), ct);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogWarning(ex, "CatalogSyncWorker skipped ShowId={ShowId}; keeping existing DB state.", showId);
                }
            }

            if (synced > 0)
            {
                logger.LogInformation("CatalogSyncWorker refreshed {Count} tracked shows.", synced);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "CatalogSyncWorker cycle failed softly.");
        }
    }

    private static string? BuildProductionHint(
        Show show,
        bool inProduction,
        List<Application.Shows.TMDB.TmdbSeasonDto> regularSeasons,
        TvMazeScheduleSnapshot? maze)
    {
        if (show.Status is "Ended" or "Canceled") return null;

        var today = DateTime.UtcNow.Date;
        var futureSeason = regularSeasons
            .OrderByDescending(s => s.SeasonNumber)
            .FirstOrDefault(s =>
            {
                var d = TryParseUtcDate(s.AirDate);
                return (d.HasValue && d.Value.Date > today) || !d.HasValue;
            });

        if (futureSeason != null)
        {
            var d = TryParseUtcDate(futureSeason.AirDate);
            if (d.HasValue && d.Value.Year >= today.Year)
                return $"S{futureSeason.SeasonNumber:D2} · {d.Value.Year}";
            return $"S{futureSeason.SeasonNumber:D2} · TBA";
        }

        if (maze?.Status is "In Development" or "To Be Determined")
            return maze.Status;

        if (inProduction || show.Status == "In Production")
            return "In Production";

        if (show.Status is "Returning Series" or "Planned")
            return show.Status;

        return null;
    }

    private static DateTime? TryParseUtcDate(string? raw)
    {
        if (!string.IsNullOrWhiteSpace(raw) && DateTime.TryParse(raw, out var dt))
            return DateTime.SpecifyKind(dt.Date, DateTimeKind.Utc);
        return null;
    }
}
