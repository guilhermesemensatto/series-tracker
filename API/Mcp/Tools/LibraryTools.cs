using System.ComponentModel;
using Application.Interfaces;
using Application.Shows;
using MediatR;
using ModelContextProtocol.Server;
using Persistence;

namespace API.Mcp.Tools;

[McpServerToolType]
public sealed class LibraryTools(
    IMediator mediator,
    AppDbContext db,
    IUserAccessor userAccessor,
    IHttpContextAccessor httpContextAccessor)
{
    [McpServerTool(
        Name = "get_my_library",
        Title = "Get My Library",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Lists TV series and movies tracked in the user's SeriesTracker library along with progress, next episode, ratings, and summary counts. " +
        "Supports optional filters by status (Watching, PlanToWatch, Completed, Paused, Dropped), mediaType (tv or movie), search query, or favoritesOnly.")]
    public async Task<string> GetMyLibrary(
        [Description("Optional user status filter: Watching, PlanToWatch, Completed, Paused, or Dropped.")]
        string? status = null,
        [Description("Optional media type filter: tv or movie.")]
        string? mediaType = null,
        [Description("Optional case-insensitive substring filter on title or genre.")]
        string? query = null,
        [Description("When true, returns only favorited titles.")]
        bool favoritesOnly = false,
        [Description("Maximum number of titles to return (default 40, max 100).")]
        int limit = 40,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var dashboard = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetDashboard.Query(), ct),
            "Failed to load library.");

        IEnumerable<TrackedShowDto> items = dashboard.TrackedShows;

        if (!string.IsNullOrWhiteSpace(status))
            items = items.Where(x => x.UserStatus.Equals(status.Trim(), StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(mediaType))
            items = items.Where(x => x.MediaType.Equals(mediaType.Trim(), StringComparison.OrdinalIgnoreCase));

        if (favoritesOnly)
            items = items.Where(x => x.IsFavorite);

        if (!string.IsNullOrWhiteSpace(query))
        {
            var needle = query.Trim();
            items = items.Where(x =>
                x.Name.Contains(needle, StringComparison.OrdinalIgnoreCase) ||
                x.Genres.Any(g => g.Contains(needle, StringComparison.OrdinalIgnoreCase)));
        }

        var capped = Math.Clamp(limit, 1, 100);
        var ordered = items
            .OrderByDescending(x => x.UserStatus == "Watching")
            .ThenByDescending(x => x.IsFavorite)
            .ThenByDescending(x => x.UpdatedAt ?? x.CreatedAt)
            .ToList();

        var projected = ordered.Take(capped).Select(x => new
        {
            showId = x.Id,
            tmdbId = x.TmdbId,
            name = x.Name,
            mediaType = x.MediaType,
            userStatus = x.UserStatus,
            releaseStatus = x.Status,
            isFavorite = x.IsFavorite,
            rating = x.Rating,
            watchedEpisodes = x.WatchedEpisodes,
            totalEpisodes = x.TotalEpisodes,
            totalSeasons = x.TotalSeasons,
            runtime = string.IsNullOrWhiteSpace(x.RunTime) ? null : x.RunTime,
            genres = x.Genres,
            networks = x.Networks,
            upNext = x.UpNext == null
                ? null
                : new
                {
                    episodeId = x.UpNext.EpisodeId,
                    code = $"S{x.UpNext.SeasonNumber:D2}E{x.UpNext.EpisodeNumber:D2}",
                    seasonNumber = x.UpNext.SeasonNumber,
                    episodeNumber = x.UpNext.EpisodeNumber,
                    title = x.UpNext.Title,
                    airDate = string.IsNullOrWhiteSpace(x.UpNext.AirDate) ? null : x.UpNext.AirDate,
                    isFuture = x.UpNext.IsFuture
                }
        }).ToList();

        return McpToolHelpers.ToJson(new
        {
            summary = new
            {
                dashboard.Summary.TotalTracked,
                dashboard.Summary.SeriesCount,
                dashboard.Summary.MoviesCount,
                dashboard.Summary.WatchingCount,
                dashboard.Summary.PlanToWatchCount,
                dashboard.Summary.CompletedCount,
                dashboard.Summary.PausedCount,
                dashboard.Summary.DroppedCount,
                dashboard.Summary.TotalWatchedEpisodes,
                totalWatchedHours = Math.Round(dashboard.Summary.TotalWatchedMinutes / 60.0, 1),
                dashboard.Summary.CurrentStreakDays
            },
            matchedCount = ordered.Count,
            returnedCount = projected.Count,
            titles = projected
        });
    }

    [McpServerTool(
        Name = "get_up_next",
        Title = "Get Up Next & Upcoming Schedule",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Answers 'What should I watch tonight?' and 'Which episodes come out this week?'. " +
        "Returns active series with ready-to-watch next episodes (Continue Watching), PlanToWatch picks, upcoming episodes this week/later, and returning series.")]
    public async Task<string> GetUpNext(
        [Description("Include returning/in-production series awaiting a premiere date (default true).")]
        bool includeReturning = true,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var dashboard = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetDashboard.Query(), ct),
            "Failed to load schedule.");

        var showLookup = dashboard.TrackedShows.ToDictionary(s => s.Id);

        var continueWatching = dashboard.ContinueWatching.Select(c =>
        {
            showLookup.TryGetValue(c.ShowId, out var meta);
            return new
            {
                showId = c.ShowId,
                showName = c.ShowName,
                episodeId = c.EpisodeId,
                code = $"S{c.SeasonNumber:D2}E{c.EpisodeNumber:D2}",
                seasonNumber = c.SeasonNumber,
                episodeNumber = c.EpisodeNumber,
                episodeTitle = c.EpisodeTitle,
                watchedEpisodes = c.WatchedEpisodes,
                totalEpisodes = c.TotalEpisodes,
                runtime = meta?.RunTime,
                networks = meta?.Networks,
                genres = meta?.Genres,
                isFavorite = meta?.IsFavorite ?? false
            };
        }).ToList();

        var planToWatch = dashboard.TrackedShows
            .Where(s => s.UserStatus == "PlanToWatch")
            .OrderByDescending(s => s.IsFavorite)
            .ThenByDescending(s => s.CreatedAt)
            .Take(8)
            .Select(s => new
            {
                showId = s.Id,
                name = s.Name,
                mediaType = s.MediaType,
                runtime = s.RunTime,
                genres = s.Genres,
                networks = s.Networks,
                totalSeasons = s.TotalSeasons,
                totalEpisodes = s.TotalEpisodes
            })
            .ToList();

        var thisWeek = dashboard.UpcomingTimeline
            .FirstOrDefault(g => g.Period == "THIS_WEEK")?.Items
            .Select(i => new
            {
                showId = i.ShowId,
                showName = i.ShowName,
                mediaType = i.MediaType,
                code = i.MediaType == "movie" ? null : $"S{i.SeasonNumber:D2}E{i.EpisodeNumber:D2}",
                episodeTitle = i.EpisodeTitle,
                airDate = i.AirDate
            }).ToList() ?? [];

        var upcomingLater = dashboard.UpcomingTimeline
            .FirstOrDefault(g => g.Period == "UPCOMING")?.Items
            .Select(i => new
            {
                showId = i.ShowId,
                showName = i.ShowName,
                mediaType = i.MediaType,
                code = i.MediaType == "movie" ? null : $"S{i.SeasonNumber:D2}E{i.EpisodeNumber:D2}",
                episodeTitle = i.EpisodeTitle,
                airDate = i.AirDate
            }).ToList() ?? [];

        var returning = includeReturning
            ? dashboard.ReturningShows.Take(10).Select(r => new
            {
                showId = r.Id,
                title = r.Title,
                status = r.TmdbStatus,
                hint = r.ProductionHint,
                watchedEpisodes = r.WatchedEpisodes,
                totalEpisodes = r.TotalEpisodes
            }).ToList()
            : null;

        return McpToolHelpers.ToJson(new
        {
            utcToday = DateTime.UtcNow.ToString("yyyy-MM-dd"),
            continueWatching,
            planToWatchPicks = planToWatch,
            airingThisWeek = thisWeek,
            upcomingLater,
            returningShows = returning
        });
    }

    [McpServerTool(
        Name = "get_show_progress",
        Title = "Get Show Progress & Episodes",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Gets detailed progress for a tracked series or movie (where the user left off, next episode, season summaries, and episode list). " +
        "Provide either showId or showName. Optionally pass seasonNumber to inspect all episodes of a specific season.")]
    public async Task<string> GetShowProgress(
        [Description("Internal SeriesTracker showId (from get_my_library). Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library (e.g. 'The Bear', 'Severance'). Optional if showId is provided.")]
        string? showName = null,
        [Description("Optional season number to list individual episodes with watched status and episode IDs.")]
        int? seasonNumber = null,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);
        var details = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetShowDetails.Query { Id = resolved.ShowId }, ct),
            "Failed to load title details.");

        var includeAllEpisodes = details.TotalEpisodes <= 35 && !seasonNumber.HasValue;

        var seasons = details.Seasons
            .Where(s => !seasonNumber.HasValue || s.SeasonNumber == seasonNumber.Value)
            .Select(s => new
            {
                seasonNumber = s.SeasonNumber,
                name = s.Name,
                watchedEpisodes = s.Episodes.Count(e => e.Watched),
                totalEpisodes = s.Episodes.Count,
                noteCount = s.NoteCount,
                episodes = (seasonNumber.HasValue || includeAllEpisodes)
                    ? s.Episodes.Select(e => new
                    {
                        episodeId = e.Id,
                        code = $"S{s.SeasonNumber:D2}E{e.EpisodeNumber:D2}",
                        episodeNumber = e.EpisodeNumber,
                        title = e.Title,
                        airDate = e.AirDate,
                        runtime = e.Runtime > 0 ? e.Runtime : (int?)null,
                        watched = e.Watched,
                        watchedAt = e.WatchedAt
                    }).ToList()
                    : null
            })
            .ToList();

        return McpToolHelpers.ToJson(new
        {
            showId = details.Id,
            name = details.Name,
            mediaType = details.MediaType,
            userStatus = details.UserStatus,
            releaseStatus = details.Status,
            firstAirDate = details.FirstAirDate,
            genres = details.Genres,
            networks = details.Networks,
            runtime = details.RunTime,
            overview = McpToolHelpers.Truncate(details.Overview, 320),
            isFavorite = details.IsFavorite,
            rating = details.Rating,
            watchedEpisodes = details.WatchState.WatchedCount,
            totalEpisodes = details.TotalEpisodes,
            watchedHours = Math.Round(details.WatchedMinutes / 60.0, 1),
            showNoteCount = details.ShowNoteCount,
            upNext = details.WatchState.UpNext == null
                ? null
                : new
                {
                    episodeId = details.WatchState.UpNext.Id,
                    code = $"S{details.WatchState.UpNext.Season:D2}E{details.WatchState.UpNext.Episode:D2}",
                    seasonNumber = details.WatchState.UpNext.Season,
                    episodeNumber = details.WatchState.UpNext.Episode,
                    title = details.WatchState.UpNext.Title,
                    airDate = details.WatchState.UpNext.AirDate
                },
            seasons
        });
    }

    [McpServerTool(
        Name = "get_watch_stats",
        Title = "Get Viewing Stats & Recent History",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Returns the user's viewing statistics (total hours, watched episodes, streak, average rating, top genres, status breakdown) " +
        "and optionally the 15 most recently watched episodes.")]
    public async Task<string> GetWatchStats(
        [Description("Include the 15 most recently watched episodes (default true).")]
        bool includeRecentHistory = true,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var stats = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetShowStats.Query(), ct),
            "Failed to load viewing stats.");

        object? recentHistory = null;
        if (includeRecentHistory)
        {
            var history = McpToolHelpers.UnwrapResult(
                await mediator.Send(new GetWatchHistory.Query(), ct),
                "Failed to load watch history.");

            recentHistory = history.Select(h => new
            {
                showId = h.ShowId,
                showName = h.ShowName,
                episodeId = h.EpisodeId,
                code = $"S{h.SeasonNumber:D2}E{h.EpisodeNumber:D2}",
                title = h.Title,
                watchedAt = h.WatchedAt.ToString("yyyy-MM-dd")
            }).ToList();
        }

        return McpToolHelpers.ToJson(new
        {
            stats.TotalTracked,
            stats.SeriesCount,
            stats.MoviesCount,
            stats.TotalWatchedEpisodes,
            totalWatchedMinutes = stats.TotalWatchedMinutes,
            totalWatchedHours = Math.Round(stats.TotalWatchedMinutes / 60.0, 1),
            stats.AverageRating,
            stats.RatedCount,
            stats.CurrentStreakDays,
            stats.LongestStreakDays,
            statusBreakdown = stats.StatusBreakdown,
            topGenres = stats.GenreBreakdown,
            ratingDistribution = stats.RatingDistribution,
            recentHistory
        });
    }
}
