using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class RegisterDto
{
    [Required]
    public string DisplayName { get; set; } = "";

    [Required]
    [EmailAddress]
    public string Email { get; set; } = "";

    public string Password { get; set; } = "";

    public string? PublicHandle { get; set; }
    public string? Lang { get; set; } = "pt-BR";
}

public class ResendVerificationDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = "";

    public string? Lang { get; set; } = "pt-BR";
}
