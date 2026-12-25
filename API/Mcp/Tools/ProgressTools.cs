using System.ComponentModel;
using Application.Interfaces;
using Application.Shows;
using MediatR;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol;
using ModelContextProtocol.Server;
using Persistence;

namespace API.Mcp.Tools;

[McpServerToolType]
public sealed class ProgressTools(
    IMediator mediator,
    AppDbContext db,
    IUserAccessor userAccessor,
    IHttpContextAccessor httpContextAccessor)
{
    [McpServerTool(
        Name = "add_to_library",
        Title = "Add Series or Movie to Library",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = true)]
    [Description(
        "Adds a TV series or movie from TMDB to the user's SeriesTracker library (idempotent: if already tracked, returns existing progress without error). " +
        "Use search_catalog first to confirm the tmdbId and mediaType ('tv' or 'movie'). Optionally set initialStatus (PlanToWatch, Watching, Completed, Paused, Dropped).")]
    public async Task<string> AddToLibrary(
        [Description("TMDB numeric ID of the series or movie (from search_catalog, get_trending, or get_recommendations).")]
        int tmdbId,
        [Description("Media type: 'tv' (default) or 'movie'.")]
        string mediaType = "tv",
        [Description("Optional initial status: PlanToWatch (default), Watching, Completed, Paused, or Dropped.")]
        string? initialStatus = null,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeWrite);

        var isMovie = string.Equals(mediaType, "movie", StringComparison.OrdinalIgnoreCase);
        var normalizedType = isMovie ? "movie" : "tv";
        var rawTmdbId = isMovie && tmdbId >= AddUserShow.MovieIdOffset ? tmdbId - AddUserShow.MovieIdOffset : tmdbId;
        var internalShowId = isMovie ? AddUserShow.MovieIdOffset + rawTmdbId : rawTmdbId;

        var userId = userAccessor.GetUserId();
        var alreadyTracked = await db.UserShows
            .AsNoTracking()
            .AnyAsync(us => us.AppUserId == userId && us.ShowId == internalShowId, ct);

        if (!alreadyTracked)
        {
            var addResult = await mediator.Send(new AddUserShow.Command
            {
                ShowId = rawTmdbId,
                MediaType = normalizedType
            }, ct);

            if (!addResult.IsSuccess)
                throw new McpException(addResult.Error ?? "Failed to add title to library.");
        }

        if (!string.IsNullOrWhiteSpace(initialStatus))
        {
            var statusResult = await mediator.Send(new UpdateShowStatus.Command
            {
                ShowId = internalShowId,
                Status = initialStatus.Trim()
            }, ct);

            if (!statusResult.IsSuccess)
                throw new McpException(statusResult.Error ?? "Title added, but failed to apply initialStatus.");
        }

        var details = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetShowDetails.Query { Id = internalShowId }, ct),
            "Title was added, but failed to load details.");

        return McpToolHelpers.ToJson(new
        {
            alreadyInLibrary = alreadyTracked,
            showId = details.Id,
            tmdbId = rawTmdbId,
            name = details.Name,
            mediaType = details.MediaType,
            userStatus = details.UserStatus,
            totalSeasons = details.Seasons.Count(s => s.SeasonNumber > 0),
            totalEpisodes = details.TotalEpisodes,
            watchedEpisodes = details.WatchState.WatchedCount
        });
    }

    [McpServerTool(
        Name = "mark_episode_watched",
        Title = "Mark Episode or Movie Watched",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Idempotently marks (or unmarks) a specific TV episode or movie as watched. " +
        "Identify the title via showId or showName. For TV series, specify seasonNumber and episodeNumber (or episodeId, or set useUpNext=true to check off the next unwatched episode). " +
        "For movies, only showId or showName is needed.")]
    public async Task<string> MarkEpisodeWatched(
        [Description("Internal SeriesTracker showId. Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library (e.g. 'The Bear'). Optional if showId is provided.")]
        string? showName = null,
        [Description("Season number (e.g. 3). Required for TV series unless episodeId or useUpNext=true is provided.")]
        int? seasonNumber = null,
        [Description("Episode number within the season (e.g. 4). Required for TV series unless episodeId or useUpNext=true is provided.")]
        int? episodeNumber = null,
        [Description("Optional direct episodeId (from get_show_progress or get_up_next).")]
        int? episodeId = null,
        [Description("When true and seasonNumber/episodeNumber are omitted, marks the next unwatched episode in the series.")]
        bool useUpNext = false,
        [Description("Target state: true to mark watched (default), false to unmark.")]
        bool watched = true,
        [Description("Watch date mode: 'now' (default), 'airDate', 'custom', or 'unknownPast'.")]
        string dateMode = "now",
        [Description("ISO date string (yyyy-MM-dd) used when dateMode='custom'.")]
        string? customDate = null,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeWrite);

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);
        var detailsBefore = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetShowDetails.Query { Id = resolved.ShowId }, ct),
            "Failed to load title details.");

        int targetEpisodeId;
        int resolvedSeasonNum;
        int resolvedEpisodeNum;
        string resolvedEpisodeTitle;

        if (episodeId.HasValue && episodeId.Value > 0)
        {
            var found = detailsBefore.Seasons
                .SelectMany(s => s.Episodes.Select(e => new { s.SeasonNumber, Episode = e }))
                .FirstOrDefault(x => x.Episode.Id == episodeId.Value)
                ?? throw new McpException($"Episode id={episodeId.Value} was not found in '{detailsBefore.Name}'.");

            targetEpisodeId = found.Episode.Id;
            resolvedSeasonNum = found.SeasonNumber;
            resolvedEpisodeNum = found.Episode.EpisodeNumber;
            resolvedEpisodeTitle = found.Episode.Title;
        }
        else if (string.Equals(detailsBefore.MediaType, "movie", StringComparison.OrdinalIgnoreCase))
        {
            var movieEp = detailsBefore.Seasons.SelectMany(s => s.Episodes).FirstOrDefault()
                ?? throw new McpException($"Movie entry '{detailsBefore.Name}' has no watchable item.");

            targetEpisodeId = movieEp.Id;
            resolvedSeasonNum = 1;
            resolvedEpisodeNum = 1;
            resolvedEpisodeTitle = detailsBefore.Name;
        }
        else if (seasonNumber.HasValue && episodeNumber.HasValue)
        {
            var sec = detailsBefore.Seasons.FirstOrDefault(s => s.SeasonNumber == seasonNumber.Value)
                ?? throw new McpException($"Season {seasonNumber.Value} not found for '{detailsBefore.Name}'.");
            var ep = sec.Episodes.FirstOrDefault(e => e.EpisodeNumber == episodeNumber.Value)
                ?? throw new McpException($"Episode S{seasonNumber.Value:D2}E{episodeNumber.Value:D2} not found for '{detailsBefore.Name}'.");

            targetEpisodeId = ep.Id;
            resolvedSeasonNum = sec.SeasonNumber;
            resolvedEpisodeNum = ep.EpisodeNumber;
            resolvedEpisodeTitle = ep.Title;
        }
        else if (useUpNext && detailsBefore.WatchState.UpNext != null)
        {
            var up = detailsBefore.WatchState.UpNext;
            targetEpisodeId = up.Id;
            resolvedSeasonNum = up.Season;
            resolvedEpisodeNum = up.Episode;
            resolvedEpisodeTitle = up.Title;
        }
        else
        {
            throw new McpException(
                "For a TV series, specify seasonNumber and episodeNumber, or episodeId, or set useUpNext=true.");
        }

        var checkInResult = await mediator.Send(new CheckInEpisode.Command
        {
            ShowId = resolved.ShowId,
            EpisodeId = targetEpisodeId,
            DateMode = dateMode,
            CustomDate = customDate,
            DesiredWatchedState = watched
        }, ct);

        if (!checkInResult.IsSuccess)
            throw new McpException(checkInResult.Error ?? "Failed to update episode watched state.");

        var detailsAfter = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetShowDetails.Query { Id = resolved.ShowId }, ct),
            "Episode updated, but failed to refresh progress.");

        return McpToolHelpers.ToJson(new
        {
            showId = detailsAfter.Id,
            showName = detailsAfter.Name,
            episodeId = targetEpisodeId,
            episodeCode = detailsAfter.MediaType == "movie" ? "MOVIE" : $"S{resolvedSeasonNum:D2}E{resolvedEpisodeNum:D2}",
            episodeTitle = resolvedEpisodeTitle,
            watched,
            userStatus = detailsAfter.UserStatus,
            watchedEpisodes = detailsAfter.WatchState.WatchedCount,
            totalEpisodes = detailsAfter.TotalEpisodes,
            upNext = detailsAfter.WatchState.UpNext == null
                ? null
                : new
                {
                    episodeId = detailsAfter.WatchState.UpNext.Id,
                    code = $"S{detailsAfter.WatchState.UpNext.Season:D2}E{detailsAfter.WatchState.UpNext.Episode:D2}",
                    title = detailsAfter.WatchState.UpNext.Title,
                    airDate = detailsAfter.WatchState.UpNext.AirDate
                }
        });
    }

    [McpServerTool(
        Name = "mark_season_watched",
        Title = "Mark Entire Season Watched",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Marks all already-aired episodes of a specific season as watched. " +
        "Use dateMode='unknownPast' (default) when logging past viewing so it does not skew today's watch streak, or 'now' / 'airDate' / 'custom'.")]
    public async Task<string> MarkSeasonWatched(
        [Description("Season number to mark as watched (e.g. 1).")]
        int seasonNumber,
        [Description("Internal SeriesTracker showId. Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library. Optional if showId is provided.")]
        string? showName = null,
        [Description("Watch date mode: 'unknownPast' (default), 'now', 'airDate', or 'custom'.")]
        string dateMode = "unknownPast",
        [Description("ISO date string (yyyy-MM-dd) used when dateMode='custom'.")]
        string? customDate = null,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeWrite);

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);

        var result = await mediator.Send(new CheckInSeason.Command
        {
            ShowId = resolved.ShowId,
            SeasonNumber = seasonNumber,
            DateMode = dateMode,
            CustomDate = customDate
        }, ct);

        if (!result.IsSuccess)
            throw new McpException(result.Error ?? "Failed to mark season as watched.");

        var detailsAfter = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetShowDetails.Query { Id = resolved.ShowId }, ct),
            "Season marked watched, but failed to refresh progress.");

        return McpToolHelpers.ToJson(new
        {
            showId = detailsAfter.Id,
            showName = detailsAfter.Name,
            markedSeasonNumber = seasonNumber,
            userStatus = detailsAfter.UserStatus,
            watchedEpisodes = detailsAfter.WatchState.WatchedCount,
            totalEpisodes = detailsAfter.TotalEpisodes,
            upNext = detailsAfter.WatchState.UpNext == null
                ? null
                : new
                {
                    episodeId = detailsAfter.WatchState.UpNext.Id,
                    code = $"S{detailsAfter.WatchState.UpNext.Season:D2}E{detailsAfter.WatchState.UpNext.Episode:D2}",
                    title = detailsAfter.WatchState.UpNext.Title
                }
        });
    }

    [McpServerTool(
        Name = "mark_episodes_up_to",
        Title = "Mark Episodes Watched Up To SxxEyy",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Batch-marks all aired episodes up to a given season and episode (e.g. 'I already watched up to S02E05'). " +
        "When includePreviousSeasons=true (default), also marks all earlier regular seasons.")]
    public async Task<string> MarkEpisodesUpTo(
        [Description("Target season number (e.g. 2).")]
        int seasonNumber,
        [Description("Inclusive target episode number in target season (e.g. 5). Omit or pass 0 to mark the entire target season and previous seasons.")]
        int? episodeNumber = null,
        [Description("Internal SeriesTracker showId. Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library. Optional if showId is provided.")]
        string? showName = null,
        [Description("Include all previous seasons 1..(seasonNumber-1) as watched (default true).")]
        bool includePreviousSeasons = true,
        [Description("Watch date mode: 'unknownPast' (default for catching up), 'now', 'airDate', or 'custom'.")]
        string dateMode = "unknownPast",
        [Description("ISO date string (yyyy-MM-dd) used when dateMode='custom'.")]
        string? customDate = null,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeWrite);

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);

        var result = McpToolHelpers.UnwrapResult(
            await mediator.Send(new MarkEpisodesUpTo.Command
            {
                ShowId = resolved.ShowId,
                SeasonNumber = seasonNumber,
                EpisodeNumber = episodeNumber,
                IncludePreviousSeasons = includePreviousSeasons,
                DateMode = dateMode,
                CustomDate = customDate
            }, ct),
            "Failed to batch-mark episodes.");

        return McpToolHelpers.ToJson(result);
    }

    [McpServerTool(
        Name = "update_show_status",
        Title = "Update Show Status",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Updates the tracking status of a series or movie in the user's library. " +
        "Valid statuses: PlanToWatch, Watching, Completed, Paused, Dropped.")]
    public async Task<string> UpdateShowStatus(
        [Description("Target status: PlanToWatch, Watching, Completed, Paused, or Dropped.")]
        string status,
        [Description("Internal SeriesTracker showId. Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library. Optional if showId is provided.")]
        string? showName = null,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeWrite);

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);

        var result = await mediator.Send(new UpdateShowStatus.Command
        {
            ShowId = resolved.ShowId,
            Status = status.Trim()
        }, ct);

        if (!result.IsSuccess)
            throw new McpException(result.Error ?? "Failed to update show status.");

        return McpToolHelpers.ToJson(new
        {
            showId = resolved.ShowId,
            showName = resolved.ShowName,
            userStatus = status.Trim()
        });
    }

    [McpServerTool(
        Name = "rate_or_favorite_show",
        Title = "Rate or Favorite Show",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Sets a user's star rating (0.5 to 5.0, or clearRating=true) and/or favorite flag (isFavorite=true/false) for a title in the library.")]
    public async Task<string> RateOrFavoriteShow(
        [Description("Internal SeriesTracker showId. Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library. Optional if showId is provided.")]
        string? showName = null,
        [Description("Optional star rating between 0.5 and 5.0 (in 0.5 increments).")]
        double? rating = null,
        [Description("When true, clears any existing rating.")]
        bool clearRating = false,
        [Description("Optional explicit favorite flag: true to favorite, false to unfavorite.")]
        bool? isFavorite = null,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeWrite);

        if (!rating.HasValue && !clearRating && !isFavorite.HasValue)
            throw new McpException("Provide at least one of rating, clearRating=true, or isFavorite.");

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);

        if (rating.HasValue || clearRating)
        {
            var ratingRes = await mediator.Send(new UpdateShowRating.Command
            {
                ShowId = resolved.ShowId,
                Rating = clearRating ? null : rating
            }, ct);

            if (!ratingRes.IsSuccess)
                throw new McpException(ratingRes.Error ?? "Failed to update rating.");
        }

        if (isFavorite.HasValue)
        {
            var favRes = await mediator.Send(new ToggleFavorite.Command
            {
                ShowId = resolved.ShowId,
                DesiredFavorite = isFavorite.Value
            }, ct);

            if (!favRes.IsSuccess)
                throw new McpException(favRes.Error ?? "Failed to update favorite flag.");
        }

        var updated = await db.UserShows
            .AsNoTracking()
            .Where(us => us.AppUserId == userAccessor.GetUserId() && us.ShowId == resolved.ShowId)
            .Select(us => new { us.Rating, us.IsFavorite, Status = us.Status.ToString() })
            .FirstAsync(ct);

        return McpToolHelpers.ToJson(new
        {
            showId = resolved.ShowId,
            showName = resolved.ShowName,
            rating = updated.Rating,
            isFavorite = updated.IsFavorite,
            userStatus = updated.Status
        });
    }
}
