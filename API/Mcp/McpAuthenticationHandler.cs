using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Persistence;

namespace API.Mcp;

public sealed class McpAuthenticationSchemeOptions : AuthenticationSchemeOptions
{
}

public sealed class McpAuthenticationHandler(
    IOptionsMonitor<McpAuthenticationSchemeOptions> schemeOptions,
    ILoggerFactory logger,
    UrlEncoder encoder,
    AppDbContext db,
    McpSigningKeyProvider signingKeyProvider,
    IOptions<McpAuthOptions> mcpOptions,
    IConfiguration configuration,
    IMemoryCache cache)
    : AuthenticationHandler<McpAuthenticationSchemeOptions>(schemeOptions, logger, encoder)
{
    private static readonly JwtSecurityTokenHandler TokenHandler = new() { MapInboundClaims = false };

    public static string GrantActiveCacheKey(Guid grantId) => $"mcp:oauth:grant-active:{grantId:N}";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue("Authorization", out var headerValues))
            return AuthenticateResult.NoResult();

        var header = headerValues.ToString().Trim();
        if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            return AuthenticateResult.NoResult();

        var rawToken = header["Bearer ".Length..].Trim();
        if (string.IsNullOrWhiteSpace(rawToken))
            return AuthenticateResult.Fail("Empty bearer token.");

        if (rawToken.StartsWith(McpAuthConstants.PatPrefix, StringComparison.Ordinal))
        {
            return await AuthenticatePersonalAccessTokenAsync(rawToken);
        }

        return await AuthenticateOAuthJwtAsync(rawToken);
    }

    private async Task<AuthenticateResult> AuthenticatePersonalAccessTokenAsync(string rawToken)
    {
        var hash = McpCrypto.Sha256Hex(rawToken);
        var now = DateTime.UtcNow;

        var record = await db.UserMcpTokens
            .FirstOrDefaultAsync(t => t.TokenHash == hash, Context.RequestAborted);

        if (record == null || record.RevokedAt.HasValue || (record.ExpiresAt.HasValue && record.ExpiresAt.Value <= now))
            return AuthenticateResult.Fail("Invalid or revoked MCP personal access token.");

        if (!record.LastUsedAt.HasValue || record.LastUsedAt.Value < now.AddMinutes(-5))
        {
            record.LastUsedAt = now;
            await db.SaveChangesAsync(Context.RequestAborted);
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, record.AppUserId),
            new(McpAuthConstants.ClaimAuthType, "pat"),
            new(McpAuthConstants.ClaimTokenId, record.Id.ToString()),
            new(McpAuthConstants.ClaimScope, record.Scopes)
        };

        var identity = new ClaimsIdentity(claims, Scheme.Name);
        var principal = new ClaimsPrincipal(identity);
        return AuthenticateResult.Success(new AuthenticationTicket(principal, Scheme.Name));
    }

    private async Task<AuthenticateResult> AuthenticateOAuthJwtAsync(string rawToken)
    {
        try
        {
            var signingKey = await signingKeyProvider.GetSigningKeyAsync(Context.RequestAborted);
            var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);
            var validIssuers = new[]
            {
                baseUrl,
                $"{baseUrl}/api"
            };
            var validAudiences = new[]
            {
                $"{baseUrl}/mcp",
                $"{baseUrl}/mcp/",
                $"{baseUrl}/api/mcp",
                $"{baseUrl}/api/mcp/",
                baseUrl
            };

            var validationParams = new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = signingKey,
                ValidateIssuer = true,
                ValidIssuers = validIssuers,
                ValidateAudience = true,
                ValidAudiences = validAudiences,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromSeconds(30)
            };

            var principal = TokenHandler.ValidateToken(rawToken, validationParams, out _);
            var userId = principal.FindFirst("sub")?.Value;
            var grantIdRaw = principal.FindFirst(McpAuthConstants.ClaimGrantId)?.Value;
            var scopes = principal.FindFirst(McpAuthConstants.ClaimScope)?.Value ?? McpAuthConstants.DefaultScopes;
            var clientId = principal.FindFirst(McpAuthConstants.ClaimClientId)?.Value ?? string.Empty;

            if (string.IsNullOrWhiteSpace(userId) || !Guid.TryParse(grantIdRaw, out var grantId))
                return AuthenticateResult.Fail("Malformed MCP access token claims.");

            var isActive = await IsGrantActiveAsync(grantId, userId, Context.RequestAborted);
            if (!isActive)
                return AuthenticateResult.Fail("OAuth grant has been revoked or expired.");

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, userId),
                new(McpAuthConstants.ClaimAuthType, "oauth"),
                new(McpAuthConstants.ClaimGrantId, grantId.ToString()),
                new(McpAuthConstants.ClaimClientId, clientId),
                new(McpAuthConstants.ClaimScope, scopes)
            };

            var identity = new ClaimsIdentity(claims, Scheme.Name);
            return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name));
        }
        catch (SecurityTokenException ex)
        {
            return AuthenticateResult.Fail($"Invalid OAuth access token: {ex.Message}");
        }
        catch (Exception ex)
        {
            Logger.LogWarning(ex, "Unexpected error while validating MCP bearer token.");
            return AuthenticateResult.Fail("Token validation failed.");
        }
    }

    private async Task<bool> IsGrantActiveAsync(Guid grantId, string userId, CancellationToken ct)
    {
        var cacheKey = GrantActiveCacheKey(grantId);
        if (cache.TryGetValue(cacheKey, out bool cachedActive))
            return cachedActive;

        var now = DateTime.UtcNow;
        var grant = await db.OAuthGrants.FirstOrDefaultAsync(g => g.Id == grantId && g.AppUserId == userId, ct);
        var active = grant != null && !grant.RevokedAt.HasValue && grant.ExpiresAt > now;

        if (active && grant != null && (!grant.LastUsedAt.HasValue || grant.LastUsedAt.Value < now.AddMinutes(-5)))
        {
            grant.LastUsedAt = now;
            await db.SaveChangesAsync(ct);
        }

        cache.Set(cacheKey, active, TimeSpan.FromSeconds(20));
        return active;
    }

    protected override async Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);
        var isApiPrefixed = Request.Path.StartsWithSegments("/api/mcp", StringComparison.OrdinalIgnoreCase);
        var metadataUrl = isApiPrefixed
            ? $"{baseUrl}/api/.well-known/oauth-protected-resource"
            : $"{baseUrl}/.well-known/oauth-protected-resource";

        Response.StatusCode = StatusCodes.Status401Unauthorized;
        Response.Headers.WWWAuthenticate =
            $"Bearer realm=\"SeriesTracker MCP\", resource_metadata=\"{metadataUrl}\", scope=\"{McpAuthConstants.DefaultScopes}\"";

        if (!Response.HasStarted)
        {
            await Response.WriteAsJsonAsync(new
            {
                error = "invalid_token",
                error_description = "A valid SeriesTracker OAuth 2.1 access token or personal MCP token is required."
            });
        }
    }

    protected override async Task HandleForbiddenAsync(AuthenticationProperties properties)
    {
        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);
        var isApiPrefixed = Request.Path.StartsWithSegments("/api/mcp", StringComparison.OrdinalIgnoreCase);
        var metadataUrl = isApiPrefixed
            ? $"{baseUrl}/api/.well-known/oauth-protected-resource"
            : $"{baseUrl}/.well-known/oauth-protected-resource";

        Response.StatusCode = StatusCodes.Status403Forbidden;
        Response.Headers.WWWAuthenticate =
            $"Bearer error=\"insufficient_scope\", resource_metadata=\"{metadataUrl}\", scope=\"{McpAuthConstants.DefaultScopes}\"";

        if (!Response.HasStarted)
        {
            await Response.WriteAsJsonAsync(new
            {
                error = "insufficient_scope",
                error_description = "The access token does not have the required scope for this operation."
            });
        }
    }
}
