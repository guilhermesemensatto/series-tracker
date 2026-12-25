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
}
