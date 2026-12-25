using Application.Core;
using Application.Interfaces;
using Application.Shows;
using Application.Shows.TMDB;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Persistence;

namespace Application.Discover;

/// <summary>
/// Personalized "For You" taste engine built directly from the user's favorited & high-rated
/// shows + dominant genres — zero external ML cost, 4h per-user cache, soft graceful degradation.
/// </summary>
public class GetRecommendations
{
    public class Query : IRequest<Result<DiscoverRecommendationsDto>>
    {
        public string Lang { get; set; } = "pt-BR";
    }

    public class Handler(
        AppDbContext db,
        ITmdbAccessor tmdb,
        IUserAccessor userAccessor,
        IMemoryCache cache) : IRequestHandler<Query, Result<DiscoverRecommendationsDto>>
    {
        private static readonly TimeSpan CacheTtl = TimeSpan.FromHours(4);

        private static readonly Dictionary<string, int> TvGenreIds = new(StringComparer.OrdinalIgnoreCase)
        {
            ["Action & Adventure"] = 10759,
            ["Animation"] = 16,
            ["Comedy"] = 35,
            ["Crime"] = 80,
            ["Documentary"] = 99,
            ["Drama"] = 18,
            ["Family"] = 10751,
            ["Mystery"] = 9648,
            ["Sci-Fi & Fantasy"] = 10765,
            ["War & Politics"] = 10768,
            ["Western"] = 37,
        };

        private static readonly Dictionary<string, int> MovieGenreIds = new(StringComparer.OrdinalIgnoreCase)
        {
            ["Action"] = 28,
            ["Action & Adventure"] = 28,
            ["Adventure"] = 12,
            ["Animation"] = 16,
            ["Comedy"] = 35,
            ["Crime"] = 80,
            ["Documentary"] = 99,
            ["Drama"] = 18,
            ["Fantasy"] = 14,
            ["Horror"] = 27,
            ["Mystery"] = 9648,
            ["Science Fiction"] = 878,
            ["Sci-Fi & Fantasy"] = 878,
            ["Thriller"] = 53,
        };

        public async Task<Result<DiscoverRecommendationsDto>> Handle(Query request, CancellationToken ct)
        {
            var userId = userAccessor.GetUserId();
            var tmdbLang = request.Lang.StartsWith("en", StringComparison.OrdinalIgnoreCase) ? "en-US" : "pt-BR";

            var tracked = await db.UserShows
                .Include(us => us.Show)
                .Where(us => us.AppUserId == userId)
                .ToListAsync(ct);

            var trackedKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var us in tracked)
            {
                var media = string.IsNullOrWhiteSpace(us.Show.MediaType) ? "tv" : us.Show.MediaType;
                var tmdbId = media == "movie" && us.ShowId >= AddUserShow.MovieIdOffset
                    ? us.ShowId - AddUserShow.MovieIdOffset
                    : us.ShowId;
                trackedKeys.Add($"{media}:{tmdbId}");
            }

            // Build cache key incorporating library count + favorites/rating fingerprint so changes refresh cleanly
            var fingerprint = $"{tracked.Count}:{tracked.Count(x => x.IsFavorite)}:{tracked.Count(x => x.Rating >= 4)}";
            var cacheKey = $"discover:recs:{userId}:{tmdbLang}:{fingerprint}";

            if (cache.TryGetValue(cacheKey, out DiscoverRecommendationsDto? cached) && cached != null)
            {
                // Refresh IsTracked dynamically in case user just added an item
                foreach (var item in cached.Items)
                    item.IsTracked = trackedKeys.Contains($"{item.MediaType}:{item.Id}");
                return Result<DiscoverRecommendationsDto>.Success(cached);
            }

            // 1. Identify top taste seeds (exclude Dropped; favor Favorites & >=4 star ratings)
            var eligible = tracked
                .Where(us => us.Status != UserShowStatus.Dropped)
                .OrderByDescending(us => us.IsFavorite ? 3 : 0)
                .ThenByDescending(us => us.Rating ?? 0)
                .ThenByDescending(us => us.Status == UserShowStatus.Completed || us.Status == UserShowStatus.Watching ? 1 : 0)
                .ThenByDescending(us => us.UpdatedAt ?? us.CreatedAt)
                .ToList();

            var seeds = eligible.Take(3).ToList();

            // 2. Identify top genres across eligible library
            var genreWeights = new Dictionary<string, double>(StringComparer.OrdinalIgnoreCase);
            foreach (var us in eligible)
            {
                var weight = 1.0 + (us.IsFavorite ? 2.0 : 0) + ((us.Rating ?? 0) >= 4 ? 1.5 : 0);
                foreach (var genre in GetDashboard.SplitCsv(us.Show.Genres))
                {
                    genreWeights[genre] = genreWeights.GetValueOrDefault(genre) + weight;
                }
            }

            var topGenres = genreWeights
                .OrderByDescending(kv => kv.Value)
                .Select(kv => kv.Key)
                .Take(3)
                .ToList();

            // 3. Gather candidate recommendations in parallel with soft failure isolation
            var scoreMap = new Dictionary<string, (ShowcaseItemDto Item, double Score, string ReasonType, string ReasonParam)>(
                StringComparer.OrdinalIgnoreCase);

            var seedTasks = seeds.Select(async seed =>
            {
                var media = string.IsNullOrWhiteSpace(seed.Show.MediaType) ? "tv" : seed.Show.MediaType;
                var tmdbId = media == "movie" && seed.ShowId >= AddUserShow.MovieIdOffset
                    ? seed.ShowId - AddUserShow.MovieIdOffset
                    : seed.ShowId;
                try
                {
                    var list = await tmdb.GetRecommendationsAsync(tmdbId, media, tmdbLang);
                    return (SeedName: seed.Show.Name, Items: list);
                }
                catch
                {
                    return (SeedName: seed.Show.Name, Items: new List<ShowcaseItemDto>());
                }
            }).ToList();

            var tvGenreIds = topGenres.Where(TvGenreIds.ContainsKey).Select(g => TvGenreIds[g]).Take(2).ToList();
            var movieGenreIds = topGenres.Where(MovieGenreIds.ContainsKey).Select(g => MovieGenreIds[g]).Take(2).ToList();

            Task<List<ShowcaseItemDto>> genreTvTask = tvGenreIds.Count > 0
                ? SafeDiscoverAsync(() => tmdb.DiscoverByGenresAsync(tvGenreIds, "tv", tmdbLang))
                : Task.FromResult(new List<ShowcaseItemDto>());

            Task<List<ShowcaseItemDto>> genreMovieTask = movieGenreIds.Count > 0
                ? SafeDiscoverAsync(() => tmdb.DiscoverByGenresAsync(movieGenreIds, "movie", tmdbLang))
                : Task.FromResult(new List<ShowcaseItemDto>());

            await Task.WhenAll([.. seedTasks, genreTvTask, genreMovieTask]);

            foreach (var task in seedTasks)
            {
                var (seedName, items) = task.Result;
                foreach (var item in items)
                {
                    var key = $"{item.MediaType}:{item.Id}";
                    if (trackedKeys.Contains(key)) continue;

                    var qualityScore = item.VoteAverage * Math.Log10(item.VoteCount + 10);
                    if (scoreMap.TryGetValue(key, out var prev))
                    {
                        scoreMap[key] = (prev.Item, prev.Score + qualityScore * 0.65 + 8.0, prev.ReasonType, prev.ReasonParam);
                    }
                    else
                    {
                        scoreMap[key] = (item, qualityScore + 12.0, "similar", seedName);
                    }
                }
            }

            var primaryGenreLabel = topGenres.FirstOrDefault() ?? "Drama";
            foreach (var item in genreTvTask.Result.Concat(genreMovieTask.Result))
            {
                var key = $"{item.MediaType}:{item.Id}";
                if (trackedKeys.Contains(key)) continue;

                var matchedGenre = ResolveMatchedGenre(item, topGenres, primaryGenreLabel);
                var qualityScore = item.VoteAverage * Math.Log10(item.VoteCount + 10);
                if (scoreMap.TryGetValue(key, out var prev))
                {
                    scoreMap[key] = (prev.Item, prev.Score + 5.0, prev.ReasonType, prev.ReasonParam);
                }
                else
                {
                    scoreMap[key] = (item, qualityScore, "genre", matchedGenre);
                }
            }

            // Fallback for brand-new empty accounts: critically acclaimed trending picks
            if (scoreMap.Count == 0)
            {
                var fallback = await SafeDiscoverAsync(() => tmdb.GetTrendingAsync("week", tmdbLang));
                foreach (var item in fallback)
                {
                    var key = $"{item.MediaType}:{item.Id}";
                    if (trackedKeys.Contains(key)) continue;
                    scoreMap[key] = (item, item.VoteAverage * Math.Log10(item.VoteCount + 10), "acclaimed", string.Empty);
                }
            }

            var finalItems = scoreMap.Values
                .OrderByDescending(x => x.Score)
                .Take(12)
                .Select(x => new DiscoverItemDto
                {
                    Id = x.Item.Id,
                    Title = x.Item.Title,
                    Overview = x.Item.Overview,
                    Year = x.Item.Year,
                    MediaType = x.Item.MediaType,
                    PosterUrl = x.Item.PosterUrl,
                    BackdropUrl = x.Item.BackdropUrl,
                    VoteAverage = x.Item.VoteAverage,
                    VoteCount = x.Item.VoteCount,
                    IsTracked = false,
                    ReasonType = x.ReasonType,
                    ReasonParam = x.ReasonParam
                })
                .ToList();

            var dto = new DiscoverRecommendationsDto
            {
                TopGenres = topGenres,
                SeedShows = seeds.Select(s => s.Show.Name).ToList(),
                Items = finalItems
            };

            if (finalItems.Count > 0)
            {
                cache.Set(cacheKey, dto, CacheTtl);
            }

            return Result<DiscoverRecommendationsDto>.Success(dto);
        }

        private static string ResolveMatchedGenre(ShowcaseItemDto item, List<string> topGenres, string fallback)
        {
            if (item.GenreIds.Count == 0 || topGenres.Count == 0)
                return fallback;

            var lookup = string.Equals(item.MediaType, "movie", StringComparison.OrdinalIgnoreCase)
                ? MovieGenreIds
                : TvGenreIds;

            foreach (var genreName in topGenres)
            {
                if (lookup.TryGetValue(genreName, out var genreId) && item.GenreIds.Contains(genreId))
                {
                    return genreName;
                }
            }

            return fallback;
        }

        private static async Task<List<ShowcaseItemDto>> SafeDiscoverAsync(Func<Task<List<ShowcaseItemDto>>> action)
        {
            try
            {
                return await action();
            }
            catch
            {
                return [];
            }
        }
    }
}
