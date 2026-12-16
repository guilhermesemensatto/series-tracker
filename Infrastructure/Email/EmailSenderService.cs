using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using Application.Interfaces;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Infrastructure.Email;

public class EmailSettings
{
    public string Provider { get; set; } = "Dev"; // "Dev" | "Resend" | "Smtp"
    public string ApiKey { get; set; } = string.Empty;
    public string FromEmail { get; set; } = "no-reply@seriestracker.app";
    public string FromName { get; set; } = "SeriesTracker";
    public string ClientAppUrl { get; set; } = "https://localhost:3000";
    public bool RequireConfirmedEmail { get; set; } = false;

    // Optional SMTP fields (Brevo / Mailjet / custom)
    public string SmtpHost { get; set; } = string.Empty;
    public int SmtpPort { get; set; } = 587;
    public string SmtpUser { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
}

public class EmailSenderService : IEmailSenderService
{
    private readonly EmailSettings _settings;
    private readonly HttpClient _httpClient;
    private readonly ILogger<EmailSenderService> _logger;
    private readonly IHostEnvironment _env;

    public EmailSenderService(
        IOptions<EmailSettings> settings,
        HttpClient httpClient,
        ILogger<EmailSenderService> logger,
        IHostEnvironment env
    )
    {
        _settings = settings.Value;
        _httpClient = httpClient;
        _logger = logger;
        _env = env;
    }

    public async Task<EmailDeliveryResult> SendVerificationEmailAsync(
        string toEmail,
        string publicHandle,
        string verificationUrl,
        string lang = "pt-BR"
    )
    {
        var isPt = !string.Equals(lang, "en", StringComparison.OrdinalIgnoreCase);
        var subject = isPt
            ? "Confirme seu e-mail no SeriesTracker"
            : "Verify your email on SeriesTracker";

        var html = isPt
            ? $@"<div style=""font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b101d;color:#f1f5f9;border-radius:14px;border:1px solid #2c3c60;"">
                <h2 style=""margin:0 0 12px;color:#ffffff;"">Bem-vindo ao SeriesTracker!</h2>
                <p style=""color:#a1b2cf;line-height:1.6;"">Seu perfil anônimo na comunidade já foi criado como <strong style=""color:#22d3ee;"">@{publicHandle}</strong>.</p>
                <p style=""color:#a1b2cf;line-height:1.6;"">Clique no botão abaixo para confirmar seu endereço de e-mail (válido por 24 horas):</p>
                <p style=""margin:24px 0;""><a href=""{verificationUrl}"" style=""display:inline-block;padding:12px 24px;background:#e11d48;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;"">Confirmar meu e-mail</a></p>
                <p style=""font-size:12px;color:#7d92b5;"">Se você não solicitou este cadastro, pode ignorar este e-mail com segurança.</p>
              </div>"
            : $@"<div style=""font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b101d;color:#f1f5f9;border-radius:14px;border:1px solid #2c3c60;"">
                <h2 style=""margin:0 0 12px;color:#ffffff;"">Welcome to SeriesTracker!</h2>
                <p style=""color:#a1b2cf;line-height:1.6;"">Your anonymous community handle is <strong style=""color:#22d3ee;"">@{publicHandle}</strong>.</p>
                <p style=""color:#a1b2cf;line-height:1.6;"">Click the button below to verify your email address (valid for 24 hours):</p>
                <p style=""margin:24px 0;""><a href=""{verificationUrl}"" style=""display:inline-block;padding:12px 24px;background:#e11d48;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;"">Verify my email</a></p>
                <p style=""font-size:12px;color:#7d92b5;"">If you didn't request this account, you can safely ignore this email.</p>
              </div>";

        var plainText = isPt
            ? $"Bem-vindo ao SeriesTracker (@{publicHandle})! Confirme seu e-mail acessando: {verificationUrl}"
            : $"Welcome to SeriesTracker (@{publicHandle})! Verify your email here: {verificationUrl}";

        var provider = (_settings.Provider ?? "Dev").Trim();

        if (provider.Equals("Resend", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrWhiteSpace(_settings.ApiKey))
        {
            using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
            req.Headers.Add("Authorization", $"Bearer {_settings.ApiKey}");
            req.Content = JsonContent.Create(new
            {
                from = $"{_settings.FromName} <{_settings.FromEmail}>",
                to = new[] { toEmail },
                subject,
                html,
                text = plainText
            });

            var res = await _httpClient.SendAsync(req);
            if (!res.IsSuccessStatusCode)
            {
                var errBody = await res.Content.ReadAsStringAsync();
                _logger.LogError("Resend email delivery failed ({Status}): {Body}", res.StatusCode, errBody);
                return new EmailDeliveryResult { Sent = false, Provider = "Resend" };
            }

            return new EmailDeliveryResult { Sent = true, Provider = "Resend" };
        }

        if (provider.Equals("Smtp", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrWhiteSpace(_settings.SmtpHost))
        {
            try
            {
                using var client = new SmtpClient(_settings.SmtpHost, _settings.SmtpPort)
                {
                    EnableSsl = true,
                    Credentials = new NetworkCredential(_settings.SmtpUser, _settings.SmtpPassword)
                };

                using var msg = new MailMessage
                {
                    From = new MailAddress(_settings.FromEmail, _settings.FromName),
                    Subject = subject,
                    Body = html,
                    IsBodyHtml = true
                };
                msg.To.Add(toEmail);
                await client.SendMailAsync(msg);

                return new EmailDeliveryResult { Sent = true, Provider = "Smtp" };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SMTP email delivery failed");
                return new EmailDeliveryResult { Sent = false, Provider = "Smtp" };
            }
        }

        // Development / local fallback: log verification link cleanly and return preview URL only in Development
        _logger.LogInformation(
            "[DEV EMAIL VERIFICATION] To: {Email} (@{Handle}) | Subject: {Subject} | URL: {Url}",
            toEmail,
            publicHandle,
            subject,
            verificationUrl
        );

        return new EmailDeliveryResult
        {
            Sent = true,
            Provider = "Dev",
            DevPreviewUrl = _env.IsDevelopment() ? verificationUrl : null
        };
    }
}
