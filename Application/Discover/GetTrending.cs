using System.Text.Json;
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

public class GetTrending
{
    public class Query : IRequest<Result<DiscoverTrendingDto>>
    {
        public string Window { get; set; } = "day"; // "day" | "week"
        public string Lang { get; set; } = "pt-BR";
    }

    public class Handler(
        AppDbContext db,
        ITmdbAccessor tmdb,
        IUserAccessor userAccessor,
        IMemoryCache cache) : IRequestHandler<Query, Result<DiscoverTrendingDto>>
    {
        private static readonly TimeSpan MemoryTtl = TimeSpan.FromHours(6);

        public async Task<Result<DiscoverTrendingDto>> Handle(Query request, CancellationToken ct)
        {
            var window = request.Window.Equals("week", StringComparison.OrdinalIgnoreCase) ? "week" : "day";
            var tmdbLang = request.Lang.StartsWith("en", StringComparison.OrdinalIgnoreCase) ? "en-US" : "pt-BR";
            var snapshotKey = $"discover:trending:{window}:{tmdbLang}";

            List<ShowcaseItemDto>? rawItems = null;
            DateTime? updatedAt = null;

            // 1. Fast path: IMemoryCache
            if (cache.TryGetValue(snapshotKey, out List<ShowcaseItemDto>? memItems) && memItems is { Count: > 0 })
            {
                rawItems = memItems;
                updatedAt = DateTime.UtcNow;
            }

            // 2. Durable Last-Known-Good SWR path: PostgreSQL / SQLite CachedSnapshots
            if (rawItems == null)
            {
                var snap = await db.CachedSnapshots.AsNoTracking().FirstOrDefaultAsync(x => x.Key == snapshotKey, ct);
                if (snap != null && !string.IsNullOrWhiteSpace(snap.PayloadJson))
                {
                    try
                    {
                        var deserialized = JsonSerializer.Deserialize<List<ShowcaseItemDto>>(snap.PayloadJson);
                        if (deserialized is { Count: > 0 })
                        {
                            rawItems = deserialized;
                            updatedAt = snap.UpdatedAt;
                            cache.Set(snapshotKey, rawItems, MemoryTtl);
                        }
                    }
                    catch
                    {
                        // fall through to live resilient fetch
                    }
                }
            }

            // 3. Cold-boot resilient live fetch + persist snapshot
            if (rawItems == null)
            {
                try
                {
                    rawItems = await tmdb.GetTrendingAsync(window, tmdbLang);
                    if (rawItems.Count > 0)
                    {
                        updatedAt = DateTime.UtcNow;
                        cache.Set(snapshotKey, rawItems, MemoryTtl);
                        var json = JsonSerializer.Serialize(rawItems);
                        var existing = await db.CachedSnapshots.FirstOrDefaultAsync(x => x.Key == snapshotKey, ct);
                        if (existing == null)
                            db.CachedSnapshots.Add(new CachedSnapshot { Key = snapshotKey, PayloadJson = json, UpdatedAt = updatedAt.Value });
                        else
                        {
                            existing.PayloadJson = json;
                            existing.UpdatedAt = updatedAt.Value;
                        }
                        await db.SaveChangesAsync(ct);
                    }
                }
                catch
                {
                    rawItems = [];
                }
            }

            // Mark items already in user's library
            var trackedKeys = await GetTrackedMediaKeysAsync(db, userAccessor, ct);

            var mapped = rawItems.Select(x => new DiscoverItemDto
            {
                Id = x.Id,
                Title = x.Title,
                Overview = x.Overview,
                Year = x.Year,
                MediaType = x.MediaType,
                PosterUrl = x.PosterUrl,
                BackdropUrl = x.BackdropUrl,
                VoteAverage = x.VoteAverage,
                VoteCount = x.VoteCount,
                IsTracked = trackedKeys.Contains($"{x.MediaType}:{x.Id}")
            }).ToList();

            return Result<DiscoverTrendingDto>.Success(new DiscoverTrendingDto
            {
                Window = window,
                UpdatedAt = updatedAt,
                Items = mapped
            });
        }

        internal static async Task<HashSet<string>> GetTrackedMediaKeysAsync(
            AppDbContext db,
            IUserAccessor userAccessor,
            CancellationToken ct)
        {
            var userId = userAccessor.GetUserId();
            if (string.IsNullOrWhiteSpace(userId)) return [];

            var rows = await db.UserShows
                .Where(us => us.AppUserId == userId)
                .Select(us => new { us.ShowId, us.Show.MediaType })
                .ToListAsync(ct);

            var keys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var r in rows)
            {
                var media = string.IsNullOrWhiteSpace(r.MediaType) ? "tv" : r.MediaType;
                var tmdbId = media == "movie" && r.ShowId >= AddUserShow.MovieIdOffset
                    ? r.ShowId - AddUserShow.MovieIdOffset
                    : r.ShowId;
                keys.Add($"{media}:{tmdbId}");
            }
            return keys;
        }
    }
}
