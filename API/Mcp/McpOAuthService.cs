using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Persistence;

namespace API.Mcp;

public sealed record OAuthClientRegistrationRequest(
    string? ClientName,
    List<string>? RedirectUris,
    string? TokenEndpointAuthMethod,
    List<string>? GrantTypes,
    List<string>? ResponseTypes
);

public sealed record OAuthClientRegistrationResponse(
    string ClientId,
    string? ClientSecret,
    string ClientName,
    List<string> RedirectUris,
    string TokenEndpointAuthMethod,
    List<string> GrantTypes,
    List<string> ResponseTypes,
    long ClientIdIssuedAt
);

public sealed record OAuthAuthorizeContextDto(
    string ClientId,
    string ClientName,
    string RedirectUri,
    string Scope,
    List<string> Scopes,
    string? State,
    string? Resource
);

public sealed record OAuthTokenResponseDto(
    string AccessToken,
    string TokenType,
    int ExpiresIn,
    string RefreshToken,
    string Scope
);

public sealed record OAuthResult<T>(bool IsSuccess, T? Value, string? Error, string? ErrorDescription, int StatusCode = 200)
{
    public static OAuthResult<T> Ok(T value, int statusCode = 200) => new(true, value, null, null, statusCode);
    public static OAuthResult<T> Fail(string error, string description, int statusCode = 400) => new(false, default, error, description, statusCode);
}

public sealed class McpOAuthService(
    AppDbContext db,
    McpSigningKeyProvider signingKeyProvider,
    IOptions<McpAuthOptions> mcpOptions,
    IConfiguration configuration,
    IMemoryCache cache)
{
    private static readonly JwtSecurityTokenHandler TokenHandler = new();

    public static bool IsValidRedirectUri(string? uriString)
    {
        if (string.IsNullOrWhiteSpace(uriString) || uriString.Length > 1000)
            return false;

        if (!Uri.TryCreate(uriString.Trim(), UriKind.Absolute, out var uri))
            return false;

        if (!string.IsNullOrEmpty(uri.Fragment))
            return false;

        if (uri.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
            return !string.IsNullOrWhiteSpace(uri.Host);

        if (uri.Scheme.Equals(Uri.UriSchemeHttp, StringComparison.OrdinalIgnoreCase))
        {
            return uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
                || uri.Host.Equals("127.0.0.1", StringComparison.Ordinal)
                || uri.Host.Equals("::1", StringComparison.Ordinal)
                || uri.Host.Equals("[::1]", StringComparison.Ordinal);
        }

        // Allow custom app schemes for native desktop/mobile assistants (e.g. cursor://, antigravity://, claude://)
        // while strictly blocking script/data schemes.
        if (uri.Scheme.Equals("javascript", StringComparison.OrdinalIgnoreCase) ||
            uri.Scheme.Equals("data", StringComparison.OrdinalIgnoreCase) ||
            uri.Scheme.Equals("file", StringComparison.OrdinalIgnoreCase) ||
            uri.Scheme.Equals("vbscript", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return uri.Scheme.All(c => char.IsLetterOrDigit(c) || c is '+' or '-' or '.')
            && char.IsLetter(uri.Scheme[0]);
    }

    public async Task<OAuthResult<OAuthClientRegistrationResponse>> RegisterClientAsync(
        OAuthClientRegistrationRequest req,
        CancellationToken ct)
    {
        if (req.RedirectUris == null || req.RedirectUris.Count == 0)
            return OAuthResult<OAuthClientRegistrationResponse>.Fail("invalid_redirect_uri", "At least one redirect_uri is required.");

        if (req.RedirectUris.Count > 10)
            return OAuthResult<OAuthClientRegistrationResponse>.Fail("invalid_redirect_uri", "A maximum of 10 redirect_uris is allowed.");

        var cleanedUris = new List<string>();
        foreach (var raw in req.RedirectUris)
        {
            if (!IsValidRedirectUri(raw))
                return OAuthResult<OAuthClientRegistrationResponse>.Fail("invalid_redirect_uri", $"Invalid or disallowed redirect_uri: {raw}");
            cleanedUris.Add(raw.Trim());
        }

        var authMethod = (req.TokenEndpointAuthMethod ?? "none").Trim().ToLowerInvariant();
        if (authMethod is not ("none" or "client_secret_post" or "client_secret_basic"))
            authMethod = "none";

        var clientName = string.IsNullOrWhiteSpace(req.ClientName)
            ? "AI Assistant"
            : req.ClientName.Trim();
        if (clientName.Length > 140)
            clientName = clientName[..140];

        var clientId = McpCrypto.GenerateSecretToken(McpAuthConstants.ClientIdPrefix, 18);
        string? rawSecret = null;
        string? secretHash = null;

        if (authMethod != "none")
        {
            rawSecret = McpCrypto.GenerateSecretToken(McpAuthConstants.ClientSecretPrefix, 24);
            secretHash = McpCrypto.Sha256Hex(rawSecret);
        }

        var now = DateTime.UtcNow;
        var entity = new OAuthClient
        {
            ClientId = clientId,
            ClientName = clientName,
            RedirectUrisJson = JsonSerializer.Serialize(cleanedUris),
            TokenEndpointAuthMethod = authMethod,
            ClientSecretHash = secretHash,
            CreatedAt = now
        };

        db.OAuthClients.Add(entity);
        await db.SaveChangesAsync(ct);

        return OAuthResult<OAuthClientRegistrationResponse>.Ok(
            new OAuthClientRegistrationResponse(
                ClientId: clientId,
                ClientSecret: rawSecret,
                ClientName: clientName,
                RedirectUris: cleanedUris,
                TokenEndpointAuthMethod: authMethod,
                GrantTypes: ["authorization_code", "refresh_token"],
                ResponseTypes: ["code"],
                ClientIdIssuedAt: new DateTimeOffset(now).ToUnixTimeSeconds()
            ),
            StatusCodes.Status201Created
        );
    }

    public async Task<OAuthResult<OAuthAuthorizeContextDto>> ValidateAuthorizeRequestAsync(
        string? clientId,
        string? redirectUri,
        string? responseType,
        string? codeChallenge,
        string? codeChallengeMethod,
        string? scope,
        string? state,
        string? resource,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(clientId))
            return OAuthResult<OAuthAuthorizeContextDto>.Fail("invalid_request", "Missing client_id.");

        if (!string.Equals(responseType, "code", StringComparison.Ordinal))
            return OAuthResult<OAuthAuthorizeContextDto>.Fail("unsupported_response_type", "Only response_type=code is supported.");

        if (string.IsNullOrWhiteSpace(codeChallenge) || codeChallenge.Length < 43 || codeChallenge.Length > 128)
            return OAuthResult<OAuthAuthorizeContextDto>.Fail("invalid_request", "A valid PKCE code_challenge is required.");

        var method = string.IsNullOrWhiteSpace(codeChallengeMethod) ? "S256" : codeChallengeMethod.Trim();
        if (!string.Equals(method, "S256", StringComparison.Ordinal))
            return OAuthResult<OAuthAuthorizeContextDto>.Fail("invalid_request", "Only PKCE code_challenge_method=S256 is supported.");

        var client = await db.OAuthClients.AsNoTracking()
            .FirstOrDefaultAsync(c => c.ClientId == clientId.Trim(), ct);

        if (client == null)
            return OAuthResult<OAuthAuthorizeContextDto>.Fail("invalid_client", "Unknown OAuth client_id.");

        var allowedUris = ParseRedirectUris(client.RedirectUrisJson);
        if (string.IsNullOrWhiteSpace(redirectUri) || !allowedUris.Contains(redirectUri.Trim(), StringComparer.Ordinal))
            return OAuthResult<OAuthAuthorizeContextDto>.Fail("invalid_request", "The redirect_uri does not match any URI registered for this client.");

        var normalizedScopes = McpCrypto.NormalizeScopes(scope);
        var scopeList = normalizedScopes.Split(' ', StringSplitOptions.RemoveEmptyEntries).ToList();

        return OAuthResult<OAuthAuthorizeContextDto>.Ok(new OAuthAuthorizeContextDto(
            ClientId: client.ClientId,
            ClientName: client.ClientName,
            RedirectUri: redirectUri.Trim(),
            Scope: normalizedScopes,
            Scopes: scopeList,
            State: state,
            Resource: string.IsNullOrWhiteSpace(resource) ? null : resource.Trim()
        ));
    }

    public async Task<OAuthResult<string>> ApproveAuthorizationAsync(
        string userId,
        string clientId,
        string redirectUri,
        string codeChallenge,
        string codeChallengeMethod,
        string? scope,
        string? state,
        string? resource,
        bool approved,
        CancellationToken ct)
    {
        var validation = await ValidateAuthorizeRequestAsync(
            clientId,
            redirectUri,
            "code",
            codeChallenge,
            codeChallengeMethod,
            scope,
            state,
            resource,
            ct);

        if (!validation.IsSuccess || validation.Value == null)
            return OAuthResult<string>.Fail(validation.Error ?? "invalid_request", validation.ErrorDescription ?? "Invalid OAuth request.");

        var ctx = validation.Value;
        if (!approved)
        {
            var deniedUrl = AppendQueryParams(ctx.RedirectUri, new Dictionary<string, string?>
            {
                ["error"] = "access_denied",
                ["error_description"] = "The user denied access to SeriesTracker.",
                ["state"] = ctx.State
            });
            return OAuthResult<string>.Ok(deniedUrl);
        }

        var rawCode = McpCrypto.GenerateSecretToken(McpAuthConstants.AuthCodePrefix, 32);
        var now = DateTime.UtcNow;

        db.OAuthAuthorizationCodes.Add(new OAuthAuthorizationCode
        {
            CodeHash = McpCrypto.Sha256Hex(rawCode),
            ClientId = ctx.ClientId,
            AppUserId = userId,
            RedirectUri = ctx.RedirectUri,
            CodeChallenge = codeChallenge.Trim(),
            CodeChallengeMethod = "S256",
            Scopes = ctx.Scope,
            Resource = ctx.Resource,
            CreatedAt = now,
            ExpiresAt = now.AddMinutes(Math.Clamp(mcpOptions.Value.AuthorizationCodeLifetimeMinutes, 1, 10))
        });

        await db.SaveChangesAsync(ct);

        var callbackUrl = AppendQueryParams(ctx.RedirectUri, new Dictionary<string, string?>
        {
            ["code"] = rawCode,
            ["state"] = ctx.State
        });

        return OAuthResult<string>.Ok(callbackUrl);
    }

    public async Task<OAuthResult<OAuthTokenResponseDto>> ExchangeAuthorizationCodeAsync(
        string? code,
        string? redirectUri,
        string? clientId,
        string? clientSecret,
        string? codeVerifier,
        string? resource,
        HttpRequest httpRequest,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(redirectUri))
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_request", "code, redirect_uri, and client_id are required.");

        var codeHash = McpCrypto.Sha256Hex(code.Trim());
        var authCode = await db.OAuthAuthorizationCodes
            .Include(c => c.Client)
            .FirstOrDefaultAsync(c => c.CodeHash == codeHash, ct);

        if (authCode == null)
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "Authorization code is invalid.");

        if (authCode.UsedAt.HasValue)
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "Authorization code has already been used.");

        if (authCode.ExpiresAt <= DateTime.UtcNow)
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "Authorization code has expired.");

        if (!string.Equals(authCode.ClientId, clientId.Trim(), StringComparison.Ordinal))
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "client_id does not match authorization code.");

        if (!string.Equals(authCode.RedirectUri, redirectUri.Trim(), StringComparison.Ordinal))
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "redirect_uri does not match authorization code.");

        if (!ValidateClientSecretIfRequired(authCode.Client, clientSecret))
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_client", "Client authentication failed.", StatusCodes.Status401Unauthorized);

        if (!McpCrypto.VerifyPkceS256(codeVerifier, authCode.CodeChallenge))
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "PKCE code_verifier verification failed.");

        var now = DateTime.UtcNow;
        authCode.UsedAt = now;
        authCode.Client.LastUsedAt = now;

        var rawRefreshToken = McpCrypto.GenerateSecretToken(McpAuthConstants.RefreshTokenPrefix, 32);
        var refreshDays = Math.Clamp(mcpOptions.Value.RefreshTokenLifetimeDays, 1, 90);
        var effectiveResource = !string.IsNullOrWhiteSpace(resource) ? resource.Trim() : authCode.Resource;

        var grant = new OAuthGrant
        {
            Id = Guid.NewGuid(),
            ClientId = authCode.ClientId,
            ClientName = authCode.Client.ClientName,
            AppUserId = authCode.AppUserId,
            Scopes = authCode.Scopes,
            Resource = effectiveResource,
            RefreshTokenHash = McpCrypto.Sha256Hex(rawRefreshToken),
            CreatedAt = now,
            LastUsedAt = now,
            ExpiresAt = now.AddDays(refreshDays)
        };

        db.OAuthGrants.Add(grant);
        await db.SaveChangesAsync(ct);

        cache.Set(McpAuthenticationHandler.GrantActiveCacheKey(grant.Id), true, TimeSpan.FromSeconds(20));

        var (jwt, expiresIn) = await MintAccessTokenAsync(grant, httpRequest, ct);

        return OAuthResult<OAuthTokenResponseDto>.Ok(new OAuthTokenResponseDto(
            AccessToken: jwt,
            TokenType: "Bearer",
            ExpiresIn: expiresIn,
            RefreshToken: rawRefreshToken,
            Scope: grant.Scopes
        ));
    }

    public async Task<OAuthResult<OAuthTokenResponseDto>> RefreshAccessTokenAsync(
        string? refreshToken,
        string? clientId,
        string? clientSecret,
        HttpRequest httpRequest,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_request", "refresh_token is required.");

        var refreshHash = McpCrypto.Sha256Hex(refreshToken.Trim());
        var now = DateTime.UtcNow;

        var grant = await db.OAuthGrants
            .Include(g => g.Client)
            .FirstOrDefaultAsync(g => g.RefreshTokenHash == refreshHash, ct);

        if (grant == null || grant.RevokedAt.HasValue || grant.ExpiresAt <= now)
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "Refresh token is invalid, revoked, or expired.");

        if (!string.IsNullOrWhiteSpace(clientId) &&
            !string.Equals(grant.ClientId, clientId.Trim(), StringComparison.Ordinal))
        {
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_grant", "client_id does not match refresh token.");
        }

        if (!ValidateClientSecretIfRequired(grant.Client, clientSecret))
            return OAuthResult<OAuthTokenResponseDto>.Fail("invalid_client", "Client authentication failed.", StatusCodes.Status401Unauthorized);

        // Rotate refresh token on every refresh (OAuth 2.1 best practice)
        var newRefreshToken = McpCrypto.GenerateSecretToken(McpAuthConstants.RefreshTokenPrefix, 32);
        var refreshDays = Math.Clamp(mcpOptions.Value.RefreshTokenLifetimeDays, 1, 90);

        grant.RefreshTokenHash = McpCrypto.Sha256Hex(newRefreshToken);
        grant.LastUsedAt = now;
        grant.ExpiresAt = now.AddDays(refreshDays);
        grant.Client.LastUsedAt = now;

        await db.SaveChangesAsync(ct);

        cache.Set(McpAuthenticationHandler.GrantActiveCacheKey(grant.Id), true, TimeSpan.FromSeconds(20));

        var (jwt, expiresIn) = await MintAccessTokenAsync(grant, httpRequest, ct);

        return OAuthResult<OAuthTokenResponseDto>.Ok(new OAuthTokenResponseDto(
            AccessToken: jwt,
            TokenType: "Bearer",
            ExpiresIn: expiresIn,
            RefreshToken: newRefreshToken,
            Scope: grant.Scopes
        ));
    }

    public async Task RevokeTokenAsync(string? token, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(token)) return;
        var trimmed = token.Trim();
        var now = DateTime.UtcNow;

        // 1. Check refresh token
        var hash = McpCrypto.Sha256Hex(trimmed);
        var byRefresh = await db.OAuthGrants.FirstOrDefaultAsync(g => g.RefreshTokenHash == hash, ct);
        if (byRefresh != null)
        {
            byRefresh.RevokedAt = now;
            await db.SaveChangesAsync(ct);
            cache.Set(McpAuthenticationHandler.GrantActiveCacheKey(byRefresh.Id), false, TimeSpan.FromMinutes(2));
            return;
        }

        // 2. Check personal access token
        if (trimmed.StartsWith(McpAuthConstants.PatPrefix, StringComparison.Ordinal))
        {
            var pat = await db.UserMcpTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
            if (pat != null)
            {
                pat.RevokedAt = now;
                await db.SaveChangesAsync(ct);
            }
            return;
        }

        // 3. Check JWT access token -> extract grant_id
        try
        {
            var key = await signingKeyProvider.GetSigningKeyAsync(ct);
            var principal = TokenHandler.ValidateToken(trimmed, new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = key,
                ValidateIssuer = false,
                ValidateAudience = false,
                ValidateLifetime = false
            }, out _);

            var grantIdStr = principal.FindFirst(McpAuthConstants.ClaimGrantId)?.Value;
            if (Guid.TryParse(grantIdStr, out var grantId))
            {
                var grant = await db.OAuthGrants.FirstOrDefaultAsync(g => g.Id == grantId, ct);
                if (grant != null)
                {
                    grant.RevokedAt = now;
                    await db.SaveChangesAsync(ct);
                    cache.Set(McpAuthenticationHandler.GrantActiveCacheKey(grant.Id), false, TimeSpan.FromMinutes(2));
                }
            }
        }
        catch
        {
            // RFC 7009: invalid tokens still return 200 OK
        }
    }

    public async Task<bool> RevokeGrantForUserAsync(string userId, Guid grantId, CancellationToken ct)
    {
        var grant = await db.OAuthGrants
            .FirstOrDefaultAsync(g => g.Id == grantId && g.AppUserId == userId, ct);

        if (grant == null) return false;

        if (!grant.RevokedAt.HasValue)
        {
            grant.RevokedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }

        cache.Set(McpAuthenticationHandler.GrantActiveCacheKey(grant.Id), false, TimeSpan.FromMinutes(2));
        return true;
    }

    private async Task<(string Jwt, int ExpiresInSeconds)> MintAccessTokenAsync(
        OAuthGrant grant,
        HttpRequest httpRequest,
        CancellationToken ct)
    {
        var signingKey = await signingKeyProvider.GetSigningKeyAsync(ct);
        var creds = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var baseUrl = McpCrypto.ResolvePublicBaseUrl(mcpOptions.Value, configuration, httpRequest);
        var endpointPath = McpCrypto.NormalizeEndpointPath(mcpOptions.Value.EndpointPath);
        var defaultAudience = $"{baseUrl}{endpointPath}";
        var isApiScoped = grant.Resource?.TrimEnd('/').EndsWith("/api/mcp", StringComparison.OrdinalIgnoreCase) == true
                          || (string.IsNullOrWhiteSpace(grant.Resource) && endpointPath.Equals("/api/mcp", StringComparison.OrdinalIgnoreCase));
        var issuer = isApiScoped ? $"{baseUrl}/api" : baseUrl;
        var audience = !string.IsNullOrWhiteSpace(grant.Resource) &&
                       (grant.Resource.TrimEnd('/').Equals($"{baseUrl}/mcp", StringComparison.OrdinalIgnoreCase) ||
                        grant.Resource.TrimEnd('/').Equals($"{baseUrl}/api/mcp", StringComparison.OrdinalIgnoreCase))
            ? grant.Resource.TrimEnd('/')
            : defaultAudience;
        var lifetimeMinutes = Math.Clamp(mcpOptions.Value.AccessTokenLifetimeMinutes, 10, 1440);
        var now = DateTime.UtcNow;
        var expires = now.AddMinutes(lifetimeMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, grant.AppUserId),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
            new(McpAuthConstants.ClaimGrantId, grant.Id.ToString()),
            new(McpAuthConstants.ClaimClientId, grant.ClientId),
            new(McpAuthConstants.ClaimScope, grant.Scopes)
        };

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = issuer,
            Audience = audience,
            Subject = new ClaimsIdentity(claims),
            NotBefore = now,
            Expires = expires,
            SigningCredentials = creds
        };

        var token = TokenHandler.CreateToken(descriptor);
        return (TokenHandler.WriteToken(token), lifetimeMinutes * 60);
    }

    private static bool ValidateClientSecretIfRequired(OAuthClient client, string? providedSecret)
    {
        if (string.Equals(client.TokenEndpointAuthMethod, "none", StringComparison.OrdinalIgnoreCase))
            return true;

        if (string.IsNullOrWhiteSpace(client.ClientSecretHash) || string.IsNullOrWhiteSpace(providedSecret))
            return false;

        return McpCrypto.ConstantTimeEquals(McpCrypto.Sha256Hex(providedSecret.Trim()), client.ClientSecretHash);
    }

    private static List<string> ParseRedirectUris(string json)
    {
        try
        {
            return JsonSerializer.Deserialize<List<string>>(json) ?? [];
        }
        catch
        {
            return [];
        }
    }

    private static string AppendQueryParams(string baseUri, IDictionary<string, string?> parameters)
    {
        var separator = baseUri.Contains('?') ? "&" : "?";
        var pairs = parameters
            .Where(kv => !string.IsNullOrWhiteSpace(kv.Value))
            .Select(kv => $"{Uri.EscapeDataString(kv.Key)}={Uri.EscapeDataString(kv.Value!)}");
        var query = string.Join("&", pairs);
        return string.IsNullOrEmpty(query) ? baseUri : $"{baseUri}{separator}{query}";
    }
}
