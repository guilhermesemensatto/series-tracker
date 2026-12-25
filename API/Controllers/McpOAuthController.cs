using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using API.Mcp;
using Application.Interfaces;
using Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Persistence;

namespace API.Controllers;

public sealed class RegisterOAuthClientDto
{
    [JsonPropertyName("client_name")]
    public string? ClientName { get; set; }

    [JsonPropertyName("redirect_uris")]
    public List<string>? RedirectUris { get; set; }

    [JsonPropertyName("token_endpoint_auth_method")]
    public string? TokenEndpointAuthMethod { get; set; }

    [JsonPropertyName("grant_types")]
    public List<string>? GrantTypes { get; set; }

    [JsonPropertyName("response_types")]
    public List<string>? ResponseTypes { get; set; }
}

public sealed class ApproveOAuthDto
{
    public string ClientId { get; set; } = string.Empty;
    public string RedirectUri { get; set; } = string.Empty;
    public string CodeChallenge { get; set; } = string.Empty;
    public string CodeChallengeMethod { get; set; } = "S256";
    public string? Scope { get; set; }
    public string? State { get; set; }
    public string? Resource { get; set; }
    public bool Approved { get; set; }
}

public sealed class CreateMcpTokenDto
{
    public string Name { get; set; } = string.Empty;
    public string? Scope { get; set; }
    public int? ExpiresInDays { get; set; }
}

[ApiController]
public sealed class McpOAuthController(
    McpOAuthService oauthService,
    AppDbContext db,
    IUserAccessor userAccessor,
    IOptions<McpAuthOptions> mcpOptions,
    IConfiguration configuration) : ControllerBase
{
    // --- RFC 9728: OAuth 2.0 Protected Resource Metadata (Root & /api prefix for CloudFront /api/*) ---
    [AllowAnonymous]
    [EnableCors(McpAuthConstants.PublicCorsPolicy)]
    [HttpGet("/.well-known/oauth-protected-resource")]
    [HttpGet("/.well-known/oauth-protected-resource/{*subpath}")]
    public IActionResult GetProtectedResourceMetadata()
    {
        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);
        return Ok(new
        {
            resource = $"{baseUrl}/mcp",
            authorization_servers = new[] { baseUrl },
            scopes_supported = McpAuthConstants.SupportedScopes,
            bearer_methods_supported = new[] { "header" },
            resource_name = "SeriesTracker MCP",
            resource_documentation = $"{baseUrl}/ai"
        });
    }

    [AllowAnonymous]
    [EnableCors(McpAuthConstants.PublicCorsPolicy)]
    [HttpGet("/api/.well-known/oauth-protected-resource")]
    [HttpGet("/api/.well-known/oauth-protected-resource/{*subpath}")]
    public IActionResult GetApiPrefixedProtectedResourceMetadata()
    {
        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);
        return Ok(new
        {
            resource = $"{baseUrl}/api/mcp",
            authorization_servers = new[] { $"{baseUrl}/api" },
            scopes_supported = McpAuthConstants.SupportedScopes,
            bearer_methods_supported = new[] { "header" },
            resource_name = "SeriesTracker MCP",
            resource_documentation = $"{baseUrl}/ai"
        });
    }

    // --- RFC 8414: OAuth 2.0 Authorization Server Metadata ---
    [AllowAnonymous]
    [EnableCors(McpAuthConstants.PublicCorsPolicy)]
    [HttpGet("/.well-known/oauth-authorization-server")]
    [HttpGet("/.well-known/oauth-authorization-server/api")]
    [HttpGet("/.well-known/openid-configuration")]
    public IActionResult GetAuthorizationServerMetadata()
    {
        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);
        var isApiIssuer = Request.Path.Value?.EndsWith("/api", StringComparison.OrdinalIgnoreCase) == true;
        return Ok(BuildAuthorizationServerMetadata(baseUrl, isApiIssuer ? $"{baseUrl}/api" : baseUrl));
    }

    [AllowAnonymous]
    [EnableCors(McpAuthConstants.PublicCorsPolicy)]
    [HttpGet("/api/.well-known/oauth-authorization-server")]
    [HttpGet("/api/.well-known/openid-configuration")]
    public IActionResult GetApiPrefixedAuthorizationServerMetadata()
    {
        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);
        return Ok(BuildAuthorizationServerMetadata(baseUrl, $"{baseUrl}/api"));
    }

    private static object BuildAuthorizationServerMetadata(string baseUrl, string issuer) => new
    {
        issuer,
        authorization_endpoint = $"{baseUrl}/oauth/authorize",
        token_endpoint = $"{baseUrl}/api/oauth/token",
        registration_endpoint = $"{baseUrl}/api/oauth/register",
        revocation_endpoint = $"{baseUrl}/api/oauth/revoke",
        response_types_supported = new[] { "code" },
        grant_types_supported = new[] { "authorization_code", "refresh_token" },
        token_endpoint_auth_methods_supported = new[] { "none", "client_secret_post", "client_secret_basic" },
        code_challenge_methods_supported = new[] { "S256" },
        scopes_supported = McpAuthConstants.SupportedScopes
    };

    // --- RFC 7591: Dynamic Client Registration ---
    [AllowAnonymous]
    [EnableCors(McpAuthConstants.PublicCorsPolicy)]
    [EnableRateLimiting("oauth-public")]
    [HttpPost("/api/oauth/register")]
    public async Task<IActionResult> RegisterClient([FromBody] RegisterOAuthClientDto body, CancellationToken ct)
    {
        var result = await oauthService.RegisterClientAsync(
            new OAuthClientRegistrationRequest(
                body.ClientName,
                body.RedirectUris,
                body.TokenEndpointAuthMethod,
                body.GrantTypes,
                body.ResponseTypes),
            ct);

        if (!result.IsSuccess || result.Value == null)
        {
            return StatusCode(result.StatusCode, new
            {
                error = result.Error ?? "invalid_client_metadata",
                error_description = result.ErrorDescription
            });
        }

        var v = result.Value;
        return StatusCode(StatusCodes.Status201Created, new
        {
            client_id = v.ClientId,
            client_secret = v.ClientSecret,
            client_name = v.ClientName,
            redirect_uris = v.RedirectUris,
            token_endpoint_auth_method = v.TokenEndpointAuthMethod,
            grant_types = v.GrantTypes,
            response_types = v.ResponseTypes,
            client_id_issued_at = v.ClientIdIssuedAt
        });
    }

    // --- OAuth 2.1 Consent Context (Authenticated SPA Cookie) ---
    [HttpGet("/api/oauth/authorize/context")]
    public async Task<IActionResult> GetAuthorizeContext(
        [FromQuery(Name = "client_id")] string? clientId,
        [FromQuery(Name = "redirect_uri")] string? redirectUri,
        [FromQuery(Name = "response_type")] string? responseType,
        [FromQuery(Name = "code_challenge")] string? codeChallenge,
        [FromQuery(Name = "code_challenge_method")] string? codeChallengeMethod,
        [FromQuery(Name = "scope")] string? scope,
        [FromQuery(Name = "state")] string? state,
        [FromQuery(Name = "resource")] string? resource,
        CancellationToken ct)
    {
        var result = await oauthService.ValidateAuthorizeRequestAsync(
            clientId,
            redirectUri,
            responseType,
            codeChallenge,
            codeChallengeMethod,
            scope,
            state,
            resource,
            ct);

        if (!result.IsSuccess || result.Value == null)
        {
            return BadRequest(new
            {
                error = result.Error ?? "invalid_request",
                errorDescription = result.ErrorDescription
            });
        }

        return Ok(result.Value);
    }

    // --- OAuth 2.1 Consent Decision (Authenticated SPA Cookie) ---
    [HttpPost("/api/oauth/authorize/approve")]
    public async Task<IActionResult> ApproveAuthorization([FromBody] ApproveOAuthDto body, CancellationToken ct)
    {
        var userId = userAccessor.GetUserId();
        var result = await oauthService.ApproveAuthorizationAsync(
            userId,
            body.ClientId,
            body.RedirectUri,
            body.CodeChallenge,
            body.CodeChallengeMethod,
            body.Scope,
            body.State,
            body.Resource,
            body.Approved,
            ct);

        if (!result.IsSuccess || result.Value == null)
        {
            return BadRequest(new
            {
                error = result.Error ?? "invalid_request",
                errorDescription = result.ErrorDescription
            });
        }

        return Ok(new { redirectUrl = result.Value });
    }

    // --- OAuth 2.1 Token Endpoint (supports application/x-www-form-urlencoded and application/json) ---
    [AllowAnonymous]
    [EnableCors(McpAuthConstants.PublicCorsPolicy)]
    [EnableRateLimiting("oauth-public")]
    [HttpPost("/api/oauth/token")]
    public async Task<IActionResult> Token(CancellationToken ct)
    {
        var form = await ReadFormOrJsonParametersAsync(ct);

        form.TryGetValue("grant_type", out var grantType);
        form.TryGetValue("code", out var code);
        form.TryGetValue("redirect_uri", out var redirectUri);
        form.TryGetValue("client_id", out var clientId);
        form.TryGetValue("client_secret", out var clientSecret);
        form.TryGetValue("code_verifier", out var codeVerifier);
        form.TryGetValue("refresh_token", out var refreshToken);
        form.TryGetValue("resource", out var resource);

        // Support client_secret_basic header when provided
        if (TryExtractBasicAuth(out var basicClientId, out var basicClientSecret))
        {
            if (string.IsNullOrWhiteSpace(clientId)) clientId = basicClientId;
            if (string.IsNullOrWhiteSpace(clientSecret)) clientSecret = basicClientSecret;
        }

        OAuthResult<OAuthTokenResponseDto> result = grantType switch
        {
            "authorization_code" => await oauthService.ExchangeAuthorizationCodeAsync(
                code, redirectUri, clientId, clientSecret, codeVerifier, resource, Request, ct),
            "refresh_token" => await oauthService.RefreshAccessTokenAsync(
                refreshToken, clientId, clientSecret, Request, ct),
            _ => OAuthResult<OAuthTokenResponseDto>.Fail(
                "unsupported_grant_type",
                "Supported grant_types are authorization_code and refresh_token.")
        };

        Response.Headers.CacheControl = "no-store";
        Response.Headers.Pragma = "no-cache";

        if (!result.IsSuccess || result.Value == null)
        {
            return StatusCode(result.StatusCode, new
            {
                error = result.Error ?? "invalid_request",
                error_description = result.ErrorDescription
            });
        }

        var v = result.Value;
        return Ok(new
        {
            access_token = v.AccessToken,
            token_type = v.TokenType,
            expires_in = v.ExpiresIn,
            refresh_token = v.RefreshToken,
            scope = v.Scope
        });
    }

    // --- RFC 7009: Token Revocation ---
    [AllowAnonymous]
    [EnableCors(McpAuthConstants.PublicCorsPolicy)]
    [EnableRateLimiting("oauth-public")]
    [HttpPost("/api/oauth/revoke")]
    public async Task<IActionResult> Revoke(CancellationToken ct)
    {
        var form = await ReadFormOrJsonParametersAsync(ct);
        form.TryGetValue("token", out var token);
        await oauthService.RevokeTokenAsync(token, ct);
        return Ok(new { revoked = true });
    }

    // --- User AI Assistants Management (Authenticated SPA Cookie) ---
    [HttpGet("/api/mcp/connections")]
    public async Task<IActionResult> GetConnections(CancellationToken ct)
    {
        var userId = userAccessor.GetUserId();
        var now = DateTime.UtcNow;
        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, Request);

        var grants = await db.OAuthGrants
            .AsNoTracking()
            .Where(g => g.AppUserId == userId && g.RevokedAt == null && g.ExpiresAt > now)
            .OrderByDescending(g => g.LastUsedAt ?? g.CreatedAt)
            .Select(g => new
            {
                g.Id,
                g.ClientId,
                g.ClientName,
                g.Scopes,
                g.CreatedAt,
                g.LastUsedAt,
                g.ExpiresAt
            })
            .ToListAsync(ct);

        var tokens = await db.UserMcpTokens
            .AsNoTracking()
            .Where(t => t.AppUserId == userId && t.RevokedAt == null && (t.ExpiresAt == null || t.ExpiresAt > now))
            .OrderByDescending(t => t.LastUsedAt ?? t.CreatedAt)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.TokenPrefix,
                t.Scopes,
                t.CreatedAt,
                t.LastUsedAt,
                t.ExpiresAt
            })
            .ToListAsync(ct);

        var endpointPath = McpCrypto.NormalizeEndpointPath(mcpOptions.Value.EndpointPath);

        return Ok(new
        {
            mcpEndpointUrl = $"{baseUrl}{endpointPath}",
            grants,
            tokens
        });
    }

    [HttpDelete("/api/mcp/grants/{grantId:guid}")]
    public async Task<IActionResult> RevokeGrant(Guid grantId, CancellationToken ct)
    {
        var userId = userAccessor.GetUserId();
        var revoked = await oauthService.RevokeGrantForUserAsync(userId, grantId, ct);
        if (!revoked) return NotFound();
        return NoContent();
    }

    [HttpPost("/api/mcp/tokens")]
    public async Task<IActionResult> CreatePersonalToken([FromBody] CreateMcpTokenDto body, CancellationToken ct)
    {
        var userId = userAccessor.GetUserId();
        var name = (body.Name ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(name) || name.Length > 80)
            return BadRequest(new { message = "Token name must be between 1 and 80 characters." });

        var activeCount = await db.UserMcpTokens
            .CountAsync(t => t.AppUserId == userId && t.RevokedAt == null, ct);
        if (activeCount >= 10)
            return BadRequest(new { message = "You can have at most 10 active personal MCP tokens." });

        var rawToken = McpCrypto.GenerateSecretToken(McpAuthConstants.PatPrefix, 32);
        var now = DateTime.UtcNow;
        DateTime? expiresAt = body.ExpiresInDays.HasValue && body.ExpiresInDays.Value > 0
            ? now.AddDays(Math.Clamp(body.ExpiresInDays.Value, 1, 365))
            : null;

        var entity = new UserMcpToken
        {
            Id = Guid.NewGuid(),
            AppUserId = userId,
            Name = name,
            TokenPrefix = rawToken[..Math.Min(14, rawToken.Length)],
            TokenHash = McpCrypto.Sha256Hex(rawToken),
            Scopes = McpCrypto.NormalizeScopes(body.Scope),
            CreatedAt = now,
            ExpiresAt = expiresAt
        };

        db.UserMcpTokens.Add(entity);
        await db.SaveChangesAsync(ct);

        return StatusCode(StatusCodes.Status201Created, new
        {
            entity.Id,
            entity.Name,
            entity.TokenPrefix,
            token = rawToken,
            entity.Scopes,
            entity.CreatedAt,
            entity.ExpiresAt
        });
    }

    [HttpDelete("/api/mcp/tokens/{tokenId:guid}")]
    public async Task<IActionResult> RevokePersonalToken(Guid tokenId, CancellationToken ct)
    {
        var userId = userAccessor.GetUserId();
        var token = await db.UserMcpTokens
            .FirstOrDefaultAsync(t => t.Id == tokenId && t.AppUserId == userId, ct);

        if (token == null) return NotFound();

        if (!token.RevokedAt.HasValue)
        {
            token.RevokedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }

        return NoContent();
    }

    private async Task<Dictionary<string, string>> ReadFormOrJsonParametersAsync(CancellationToken ct)
    {
        var dict = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        if (Request.HasFormContentType)
        {
            var form = await Request.ReadFormAsync(ct);
            foreach (var kv in form)
                dict[kv.Key] = kv.Value.ToString();
            return dict;
        }

        if (Request.ContentLength is > 0)
        {
            try
            {
                using var doc = await JsonDocument.ParseAsync(Request.Body, cancellationToken: ct);
                if (doc.RootElement.ValueKind == JsonValueKind.Object)
                {
                    foreach (var prop in doc.RootElement.EnumerateObject())
                    {
                        if (prop.Value.ValueKind == JsonValueKind.String)
                            dict[prop.Name] = prop.Value.GetString() ?? string.Empty;
                        else if (prop.Value.ValueKind is JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False)
                            dict[prop.Name] = prop.Value.ToString();
                    }
                }
            }
            catch
            {
                // Ignored; downstream validation returns invalid_request
            }
        }

        return dict;
    }

    private bool TryExtractBasicAuth(out string? clientId, out string? clientSecret)
    {
        clientId = null;
        clientSecret = null;

        if (!Request.Headers.TryGetValue("Authorization", out var authHeader))
            return false;

        var raw = authHeader.ToString().Trim();
        if (!raw.StartsWith("Basic ", StringComparison.OrdinalIgnoreCase))
            return false;

        try
        {
            var decoded = Encoding.UTF8.GetString(Convert.FromBase64String(raw["Basic ".Length..].Trim()));
            var idx = decoded.IndexOf(':');
            if (idx <= 0) return false;
            clientId = Uri.UnescapeDataString(decoded[..idx]);
            clientSecret = Uri.UnescapeDataString(decoded[(idx + 1)..]);
            return true;
        }
        catch
        {
            return false;
        }
    }
}
