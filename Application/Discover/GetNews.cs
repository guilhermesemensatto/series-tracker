using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Discover;

public class GetNews
{
    public class Query : IRequest<Result<DiscoverNewsDto>>
    {
        public string Lang { get; set; } = "pt-BR";
    }

    public class Handler(
        AppDbContext db,
        IUserAccessor userAccessor,
        INewsFeedProvider newsProvider) : IRequestHandler<Query, Result<DiscoverNewsDto>>
    {
        public async Task<Result<DiscoverNewsDto>> Handle(Query request, CancellationToken ct)
        {
            var normalizedLang = request.Lang.StartsWith("en", StringComparison.OrdinalIgnoreCase) ? "en" : "pt-BR";
            var userId = userAccessor.GetUserId();

            var userShows = await db.UserShows
                .Where(us => us.AppUserId == userId)
                .Select(us => new { us.ShowId, us.Show.Name })
                .ToListAsync(ct);

            var userShowIds = userShows.Select(x => x.ShowId).ToHashSet();
            var userShowNames = userShows
                .Where(x => !string.IsNullOrWhiteSpace(x.Name) && x.Name.Length >= 4)
                .Select(x => (x.ShowId, Name: x.Name.Trim()))
                .ToList();

            var stored = await db.NewsArticles
                .AsNoTracking()
                .Where(n => n.Language == normalizedLang)
                .OrderByDescending(n => n.PublishedAt)
                .Take(120)
                .ToListAsync(ct);

            // Cold-boot fallback if background NewsAggregatorWorker hasn't run its first cycle yet
            if (stored.Count == 0)
            {
                try
                {
                    var fetched = await newsProvider.FetchGeneralEntertainmentNewsAsync(normalizedLang, ct);
                    var now = DateTime.UtcNow;
                    foreach (var item in fetched)
                    {
                        var entity = new NewsArticle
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
                        };
                        db.NewsArticles.Add(entity);
                        stored.Add(entity);
                    }
                    if (fetched.Count > 0)
                    {
                        await db.SaveChangesAsync(ct);
                    }
                }
                catch
                {
                    // Soft degradation: return empty news without exposing errors
                }
            }

            var libraryNews = new List<NewsItemDto>();
            var trendingNews = new List<NewsItemDto>();
            var usedIds = new HashSet<string>();
            var perShowCount = new Dictionary<int, int>();
            var matchedLibraryPool = new List<(NewsArticle Article, int ShowId, string? ShowName)>();

            foreach (var n in stored)
            {
                int? matchedShowId = n.ShowId.HasValue && userShowIds.Contains(n.ShowId.Value) ? n.ShowId : null;
                string? matchedShowName = matchedShowId.HasValue ? n.ShowName : null;

                if (!matchedShowId.HasValue)
                {
                    var match = userShowNames.FirstOrDefault(s =>
                        n.Title.Contains(s.Name, StringComparison.OrdinalIgnoreCase));
                    if (match.ShowId != 0)
                    {
                        matchedShowId = match.ShowId;
                        matchedShowName = match.Name;
                    }
                }

                if (matchedShowId.HasValue)
                {
                    matchedLibraryPool.Add((n, matchedShowId.Value, matchedShowName));
                }
            }

            // Pass 1: diversity cap (at most 2 headlines per tracked show, avoiding same-day same-publisher duplicates)
            var seenShowPublisherDay = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var (article, showId, showName) in matchedLibraryPool)
            {
                if (libraryNews.Count >= 8) break;
                var count = perShowCount.GetValueOrDefault(showId);
                if (count >= 2) continue;

                var pubDayKey = $"{showId}:{article.Publisher}:{article.PublishedAt:yyyyMMdd}";
                if (!seenShowPublisherDay.Add(pubDayKey)) continue;

                libraryNews.Add(MapDto(article, showId, showName, "library"));
                usedIds.Add(article.Id);
                perShowCount[showId] = count + 1;
            }

            // Pass 2: if fewer than 8 after diversity cap, top up with remaining matched library articles
            if (libraryNews.Count < 8)
            {
                foreach (var (article, showId, showName) in matchedLibraryPool)
                {
                    if (libraryNews.Count >= 8) break;
                    if (usedIds.Contains(article.Id)) continue;

                    libraryNews.Add(MapDto(article, showId, showName, "library"));
                    usedIds.Add(article.Id);
                }
            }

            foreach (var n in stored)
            {
                if (usedIds.Contains(n.Id)) continue;
                if (n.Category == "trending" || n.ShowId == null)
                {
                    trendingNews.Add(MapDto(n, null, null, "trending"));
                    if (trendingNews.Count >= 8) break;
                }
            }

            // If general trending is sparse, top up with remaining recent articles
            if (trendingNews.Count < 4)
            {
                foreach (var n in stored)
                {
                    if (usedIds.Contains(n.Id) || trendingNews.Any(t => t.Id == n.Id)) continue;
                    trendingNews.Add(MapDto(n, n.ShowId, n.ShowName, "trending"));
                    if (trendingNews.Count >= 6) break;
                }
            }

            return Result<DiscoverNewsDto>.Success(new DiscoverNewsDto
            {
                LibraryNews = libraryNews,
                TrendingNews = trendingNews,
                LastUpdated = stored.FirstOrDefault()?.FetchedAt
            });
        }

        private static NewsItemDto MapDto(NewsArticle n, int? showId, string? showName, string category) => new()
        {
            Id = n.Id,
            Title = n.Title,
            Snippet = n.Snippet,
            Publisher = n.Publisher,
            Url = n.Url,
            ImageUrl = n.ImageUrl,
            PublishedAt = n.PublishedAt,
            ShowId = showId,
            ShowName = showName,
            Category = category
        };
    }
}
