using Application.Core;
using Application.Interfaces;
using Application.Shows.TMDB;
using MediatR;
using Microsoft.Extensions.Caching.Memory;

namespace Application.Shows;

public class GetShowcase
{
    public class Query : IRequest<Result<List<ShowcaseItemDto>>>
    {
        public string Lang { get; set; } = "pt-BR";
    }

    public class Handler(ITmdbAccessor tmdbAccessor, IMemoryCache cache)
        : IRequestHandler<Query, Result<List<ShowcaseItemDto>>>
    {
        private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(6);

        public async Task<Result<List<ShowcaseItemDto>>> Handle(Query request, CancellationToken cancellationToken)
        {
            var normalizedLang = request.Lang.StartsWith("en", StringComparison.OrdinalIgnoreCase)
                ? "en-US"
                : "pt-BR";
            var cacheKey = $"tmdb:trending-showcase:{normalizedLang}";

            if (cache.TryGetValue(cacheKey, out List<ShowcaseItemDto>? cached) && cached is { Count: > 0 })
            {
                return Result<List<ShowcaseItemDto>>.Success(cached);
            }

            try
            {
                var items = await tmdbAccessor.GetTrendingShowcaseAsync(normalizedLang);
                if (items.Count > 0)
                {
                    cache.Set(cacheKey, items, CacheDuration);
                }
                return Result<List<ShowcaseItemDto>>.Success(items);
            }
            catch
            {
                // Non-critical showcase endpoint: fail softly so frontend uses its curated fallback
                return Result<List<ShowcaseItemDto>>.Success([]);
            }
        }
    }
}
