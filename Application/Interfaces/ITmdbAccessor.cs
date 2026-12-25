using Application.Shows.TMDB;

namespace Application.Interfaces;

public interface ITmdbAccessor
{
    Task<List<TmdbShowDto>?> SearchShowsAsync(string query);
    Task<List<TmdbShowDto>?> SearchMoviesAsync(string query);
    Task<TmdbShowDto?> GetShowDetailsAsync(int externalShowId);
    Task<TmdbShowDto?> GetMovieDetailsAsync(int externalMovieId);
    Task<TmdbSeasonDto?> GetSeasonDetailsAsync(int externalShowId, int seasonNumber);
    Task<List<ShowcaseItemDto>> GetTrendingShowcaseAsync(string lang = "pt-BR");
    Task<List<ShowcaseItemDto>> GetTrendingAsync(string timeWindow = "day", string lang = "pt-BR");
    Task<List<ShowcaseItemDto>> GetRecommendationsAsync(int tmdbId, string mediaType = "tv", string lang = "pt-BR");
    Task<List<ShowcaseItemDto>> DiscoverByGenresAsync(IEnumerable<int> genreIds, string mediaType = "tv", string lang = "pt-BR");
}
