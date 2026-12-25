using System.ComponentModel;
using Application.Discover;
using Application.Interfaces;
using Application.Shows;
using MediatR;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Server;
using Persistence;

namespace API.Mcp.Tools;

[McpServerToolType]
public sealed class CatalogTools(
    IMediator mediator,
    AppDbContext db,
    IUserAccessor userAccessor,
    IHttpContextAccessor httpContextAccessor)
{
    [McpServerTool(
        Name = "search_catalog",
        Title = "Search TMDB Catalog",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = true)]
    [Description(
        "Searches TMDB for TV series and movies by title. Returns tmdbId, mediaType ('tv' or 'movie'), year, short overview, " +
        "and whether each title is already in the user's library (with libraryShowId). Use before add_to_library.")]
    public async Task<string> SearchCatalog(
        [Description("Title to search for (e.g. 'Severance', 'Dune: Part Two', 'The Bear').")]
        string query,
        [Description("Filter by media type: 'all' (default), 'tv', or 'movie'.")]
        string mediaType = "all",
        [Description("Maximum results to return (default 8, max 16).")]
        int limit = 8,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var results = McpToolHelpers.UnwrapResult(
            await mediator.Send(new Search.Query { SearchTerm = query, MediaType = mediaType }, ct),
            "Failed to search catalog.");

        var userId = userAccessor.GetUserId();
        var trackedIds = (await db.UserShows
            .AsNoTracking()
            .Where(us => us.AppUserId == userId)
            .Select(us => us.ShowId)
            .ToListAsync(ct))
            .ToHashSet();

        var capped = Math.Clamp(limit, 1, 16);
        var items = results.Take(capped).Select(r =>
        {
            var type = string.Equals(r.MediaType, "movie", StringComparison.OrdinalIgnoreCase) ? "movie" : "tv";
            var internalId = type == "movie" && r.Id < AddUserShow.MovieIdOffset
                ? AddUserShow.MovieIdOffset + r.Id
                : r.Id;
            var rawTmdbId = type == "movie" && r.Id >= AddUserShow.MovieIdOffset
                ? r.Id - AddUserShow.MovieIdOffset
                : r.Id;
            var inLibrary = trackedIds.Contains(internalId);

            return new
            {
                tmdbId = rawTmdbId,
                name = r.Name,
                mediaType = type,
                firstAirDate = string.IsNullOrWhiteSpace(r.FirstAirDate) ? null : r.FirstAirDate,
                overview = McpToolHelpers.Truncate(r.Overview, 220),
                inLibrary,
                libraryShowId = inLibrary ? internalId : (int?)null
            };
        }).ToList();

        return McpToolHelpers.ToJson(new
        {
            query,
            mediaType,
            count = items.Count,
            results = items
        });
    }

    [McpServerTool(
        Name = "get_trending",
        Title = "Get Trending Series & Movies",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = true)]
    [Description(
        "Gets trending TV series and movies from SeriesTracker Discover (day or week window), marking which titles are already in the user's library.")]
    public async Task<string> GetTrending(
        [Description("Time window: 'day' or 'week' (default 'week').")]
        string window = "week",
        [Description("Language for metadata: 'pt-BR' (default) or 'en-US'.")]
        string lang = "pt-BR",
        [Description("Maximum items to return (default 10, max 20).")]
        int limit = 10,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var trending = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetTrending.Query { Window = window, Lang = lang }, ct),
            "Failed to load trending titles.");

        var capped = Math.Clamp(limit, 1, 20);
        var items = trending.Items.Take(capped).Select(i => new
        {
            tmdbId = i.Id,
            title = i.Title,
            mediaType = i.MediaType,
            year = i.Year,
            voteAverage = Math.Round(i.VoteAverage, 1),
            inLibrary = i.IsTracked,
            overview = McpToolHelpers.Truncate(i.Overview, 200)
        }).ToList();

        return McpToolHelpers.ToJson(new
        {
            window = trending.Window,
            updatedAt = trending.UpdatedAt,
            count = items.Count,
            items
        });
    }

    [McpServerTool(
        Name = "get_recommendations",
        Title = "Get Personalized Recommendations",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = true)]
    [Description(
        "Returns personalized TV series and movie recommendations based on the user's favorites, high ratings, and top genres, excluding titles already tracked.")]
    public async Task<string> GetRecommendations(
        [Description("Language for metadata: 'pt-BR' (default) or 'en-US'.")]
        string lang = "pt-BR",
        [Description("Maximum items to return (default 10, max 12).")]
        int limit = 10,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var recs = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetRecommendations.Query { Lang = lang }, ct),
            "Failed to load personalized recommendations.");

        var capped = Math.Clamp(limit, 1, 12);
        var items = recs.Items.Take(capped).Select(i => new
        {
            tmdbId = i.Id,
            title = i.Title,
            mediaType = i.MediaType,
            year = i.Year,
            voteAverage = Math.Round(i.VoteAverage, 1),
            reasonType = i.ReasonType,
            reasonContext = string.IsNullOrWhiteSpace(i.ReasonParam) ? null : i.ReasonParam,
            overview = McpToolHelpers.Truncate(i.Overview, 200)
        }).ToList();

        return McpToolHelpers.ToJson(new
        {
            topGenres = recs.TopGenres,
            seedShows = recs.SeedShows,
            count = items.Count,
            items
        });
    }
}
