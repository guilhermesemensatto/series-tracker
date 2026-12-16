namespace Application.Interfaces;

public class EmailDeliveryResult
{
    public bool Sent { get; set; }
    public string Provider { get; set; } = "Dev";
    public string? DevPreviewUrl { get; set; }
}

public interface IEmailSenderService
{
    Task<EmailDeliveryResult> SendVerificationEmailAsync(
        string toEmail,
        string publicHandle,
        string verificationUrl,
        string lang = "pt-BR"
    );
}
