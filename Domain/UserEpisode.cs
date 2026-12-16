namespace Domain;

public class UserEpisode
{
    public string AppUserId { get; set; } = null!;
    public User AppUser { get; set; } = null!;

    public int EpisodeId { get; set; }
    public Episode Episode { get; set; } = null!;

    public DateTime WatchedAt { get; set; } = DateTime.UtcNow;
    public bool ExcludeFromTimeline { get; set; } = false;
    public string DateSource { get; set; } = "Exact"; // "Exact" | "AirDate" | "Custom" | "UnknownPast"
}
