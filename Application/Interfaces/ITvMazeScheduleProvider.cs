namespace Application.Interfaces;

public class TvMazeScheduleSnapshot
{
    public string Status { get; set; } = string.Empty; // Running, In Development, To Be Determined, Ended
    public DateTime? NextEpisodeAirDate { get; set; }
    public string? NextEpisodeCode { get; set; }
    public string? NextEpisodeName { get; set; }
}

/// <summary>
/// Free, keyless secondary schedule provider (TVMaze) for cross-verifying show renewal status
/// and upcoming episode dates without hard-coupling solely to TMDB.
/// </summary>
public interface ITvMazeScheduleProvider
{
    Task<TvMazeScheduleSnapshot?> GetScheduleByNameAsync(string showName, CancellationToken ct = default);
}
