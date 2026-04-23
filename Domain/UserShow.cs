namespace Domain;

public class UserShow
{
    public string AppUserId { get; set; } = null!;
    public User AppUser { get; set; } = null!;
    
    public int ExternalShowId { get; set; }
    
    public UserShowStatus Status { get; set; } = UserShowStatus.PlanToWatch;
    public bool IsFavorite { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
