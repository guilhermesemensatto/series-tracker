namespace Domain;

public class Season
{
    public int Id { get; set; } // Auto-increment or TMDB Season ID
    public int SeasonNumber { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
    public DateTime? AirDate { get; set; }

    // Relationships
    public int ShowId { get; set; }
    public Show Show { get; set; } = null!;
    
    public ICollection<Episode> Episodes { get; set; } = new List<Episode>();
}
