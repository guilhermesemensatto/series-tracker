using Application.Shows.TMDB;

namespace Application.Interfaces;

public interface ITmdbAccessor
{
    Task<List<TmdbShowDto>?> SearchShowsAsync(string query);
    Task<TmdbShowDto?> GetShowDetailsAsync(int externalShowId);
    Task<TmdbSeasonDto?> GetSeasonDetailsAsync(int externalShowId, int seasonNumber);
}
