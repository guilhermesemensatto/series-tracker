namespace Application.Profiles.DTOs;

public class UserProfile
{
    public required string Id { get; set; }
    public required string DisplayName { get; set; }
    public string PublicHandle { get; set; } = string.Empty;
    public bool EmailConfirmed { get; set; }
    public string? Bio { get; set; }
    public string? ImageUrl { get; set; }
}
