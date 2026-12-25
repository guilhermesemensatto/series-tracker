using System.Text;
using API.DTOs;
using Application.Core;
using Application.Interfaces;
using Domain;
using Infrastructure.Email;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Persistence;

namespace API.Controllers;

public class AccountController(
    SignInManager<User> signInManager,
    AppDbContext context,
    IEmailSenderService emailSender,
    IOptions<EmailSettings> emailSettings
) : BaseApiController
{
    [AllowAnonymous]
    [HttpGet("suggest-handle")]
    public async Task<ActionResult> SuggestHandle()
    {
        var handle = await GenerateUniqueHandleAsync();
        return Ok(new { publicHandle = handle });
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth-write")]
    [HttpPost("register")]
    public async Task<ActionResult> RegisterUser(RegisterDto registerDto)
    {
        string publicHandle;
        if (!string.IsNullOrWhiteSpace(registerDto.PublicHandle))
        {
            var normalized = AnonymousHandleGenerator.Normalize(registerDto.PublicHandle);
            if (!AnonymousHandleGenerator.IsValid(normalized))
            {
                ModelState.AddModelError("PublicHandle", "Handle must be 3-24 lowercase letters, numbers, or underscores.");
                return ValidationProblem();
            }

            var taken = await context.Users.AnyAsync(u => u.PublicHandle == normalized);
            if (taken)
            {
                ModelState.AddModelError("PublicHandle", "This anonymous handle is already taken.");
                return ValidationProblem();
            }
            publicHandle = normalized;
        }
        else
        {
            publicHandle = await GenerateUniqueHandleAsync();
        }

        var user = new User
        {
            UserName = registerDto.Email,
            Email = registerDto.Email,
            DisplayName = registerDto.DisplayName,
            PublicHandle = publicHandle,
            EmailConfirmed = false
        };

        var result = await signInManager.UserManager.CreateAsync(user, registerDto.Password);

        if (!result.Succeeded)
        {
            foreach (var error in result.Errors)
            {
                ModelState.AddModelError(error.Code, error.Description);
            }
            return ValidationProblem();
        }

        var token = await signInManager.UserManager.GenerateEmailConfirmationTokenAsync(user);
        var encodedToken = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
        var clientBase = (emailSettings.Value.ClientAppUrl ?? "https://localhost:3000").TrimEnd('/');
        var verificationUrl = $"{clientBase}/verify-email?userId={Uri.EscapeDataString(user.Id)}&token={Uri.EscapeDataString(encodedToken)}";

        var delivery = await emailSender.SendVerificationEmailAsync(
            user.Email!,
            user.PublicHandle,
            verificationUrl,
            registerDto.Lang ?? "pt-BR"
        );

        return Ok(new
        {
            user.Id,
            user.Email,
            user.DisplayName,
            user.PublicHandle,
            user.EmailConfirmed,
            requiresEmailVerification = emailSettings.Value.RequireConfirmedEmail,
            emailProvider = delivery.Provider,
            devVerificationUrl = delivery.DevPreviewUrl
        });
    }

    [AllowAnonymous]
    [HttpGet("verify-email")]
    public async Task<ActionResult> VerifyEmail([FromQuery] string userId, [FromQuery] string token)
    {
        if (string.IsNullOrWhiteSpace(userId) || string.IsNullOrWhiteSpace(token))
            return BadRequest(new { verified = false, message = "Invalid verification parameters." });

        var user = await signInManager.UserManager.FindByIdAsync(userId);
        if (user == null)
            return BadRequest(new { verified = false, message = "Invalid verification link." });

        if (user.EmailConfirmed)
            return Ok(new { verified = true, alreadyConfirmed = true, user.PublicHandle });

        try
        {
            var decodedBytes = WebEncoders.Base64UrlDecode(token);
            var rawToken = Encoding.UTF8.GetString(decodedBytes);
            var res = await signInManager.UserManager.ConfirmEmailAsync(user, rawToken);

            if (!res.Succeeded)
                return BadRequest(new { verified = false, message = "Verification link is invalid or expired." });

            return Ok(new { verified = true, alreadyConfirmed = false, user.PublicHandle });
        }
        catch
        {
            return BadRequest(new { verified = false, message = "Malformed verification token." });
        }
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth-write")]
    [HttpPost("resend-verification")]
    public async Task<ActionResult> ResendVerification([FromBody] ResendVerificationDto dto)
    {
        // Anti-enumeration: always return 200 OK even if email doesn't exist
        var user = await signInManager.UserManager.FindByEmailAsync(dto.Email);
        string? devPreviewUrl = null;

        if (user != null && !user.EmailConfirmed)
        {
            var token = await signInManager.UserManager.GenerateEmailConfirmationTokenAsync(user);
            var encodedToken = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
            var clientBase = (emailSettings.Value.ClientAppUrl ?? "https://localhost:3000").TrimEnd('/');
            var verificationUrl = $"{clientBase}/verify-email?userId={Uri.EscapeDataString(user.Id)}&token={Uri.EscapeDataString(encodedToken)}";

            var delivery = await emailSender.SendVerificationEmailAsync(
                user.Email!,
                user.PublicHandle,
                verificationUrl,
                dto.Lang ?? "pt-BR"
            );
            devPreviewUrl = delivery.DevPreviewUrl;
        }

        return Ok(new
        {
            sent = true,
            devVerificationUrl = devPreviewUrl
        });
    }

    [AllowAnonymous]
    [HttpGet("user-info")]
    public async Task<ActionResult> GetUserInfo()
    {
        if (User.Identity?.IsAuthenticated == false)
            return NoContent();

        var user = await signInManager.UserManager.GetUserAsync(User);

        if (user == null)
            return Unauthorized();

        return Ok(new
        {
            user.DisplayName,
            user.PublicHandle,
            user.Email,
            user.EmailConfirmed,
            user.Id,
            user.ImageUrl,
        });
    }

    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<ActionResult> Logout()
    {
        await signInManager.SignOutAsync();
        return NoContent();
    }

    private async Task<string> GenerateUniqueHandleAsync()
    {
        for (int attempt = 0; attempt < 25; attempt++)
        {
            var candidate = AnonymousHandleGenerator.GenerateCandidate();
            var exists = await context.Users.AnyAsync(u => u.PublicHandle == candidate);
            if (!exists) return candidate;
        }

        return $"cine_{Guid.NewGuid().ToString("N")[..8]}";
    }
}
