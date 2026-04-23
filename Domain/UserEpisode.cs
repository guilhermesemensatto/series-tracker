namespace Domain;

public class UserEpisode
{
    public string AppUserId { get; set; } = null!;
    public User AppUser { get; set; } = null!;

    public int ExternalShowId { get; set; }
    public int ExternalEpisodeId { get; set; }

    public DateTime WatchedAt { get; set; } = DateTime.UtcNow;
}
