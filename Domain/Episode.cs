namespace Domain;

public class Episode
{
    public int Id { get; set; } // Auto-increment or TMDB Episode ID
    public int EpisodeNumber { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string StillPath { get; set; } = string.Empty; // Episode thumbnail
    public DateTime? AirDate { get; set; }
    public int Runtime { get; set; }

    // Relationships
    public int SeasonId { get; set; }
    public Season Season { get; set; } = null!;
}
