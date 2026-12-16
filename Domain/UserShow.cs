namespace Domain;

public class UserShow
{
    public string AppUserId { get; set; } = null!;
    public User AppUser { get; set; } = null!;
    
    public int ShowId { get; set; }
    public Show Show { get; set; } = null!;
    
    public UserShowStatus Status { get; set; } = UserShowStatus.PlanToWatch;
    public bool IsFavorite { get; set; }
    public double? Rating { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
