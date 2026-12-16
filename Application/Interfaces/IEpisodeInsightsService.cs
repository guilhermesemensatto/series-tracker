using Application.Shows;

namespace Application.Interfaces;

public interface IEpisodeInsightsService
{
    Task<EpisodeInsightsDto?> GetEpisodeInsightsAsync(
        int showId,
        string showName,
        string mediaType,
        int seasonNumber,
        int episodeNumber,
        string episodeTitle,
        string lang = "pt-BR",
        CancellationToken cancellationToken = default
    );
}
