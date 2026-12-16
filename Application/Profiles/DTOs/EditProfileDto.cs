namespace Application.Profiles.DTOs;

public class EditProfileDto
{
    public required string DisplayName { get; set; }
    public string? PublicHandle { get; set; }
    public string? Bio { get; set; }
}
