namespace Domain;

public class Show
{
    public int Id { get; set; } // TMDB Id acts as Primary Key
    public string Name { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
    public string BackdropPath { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Genres { get; set; } = string.Empty; // Comma separated
    public string Networks { get; set; } = string.Empty; // Comma separated
    public string RunTime { get; set; } = string.Empty;
    public DateTime? FirstAirDate { get; set; }
    public string MediaType { get; set; } = "tv"; // "tv" or "movie"

    // Background sync & multi-provider schedule horizon metadata
    public DateTime? LastSyncedAt { get; set; }
    public string? ProductionHint { get; set; }
    public DateTime? NextEpisodeAirDate { get; set; }
    public string? NextEpisodeCode { get; set; }

    // Relationships
    public ICollection<Season> Seasons { get; set; } = new List<Season>();
    public ICollection<UserShow> UserShows { get; set; } = new List<UserShow>();
}
