namespace API.Mcp;

public sealed class McpAuthOptions
{
    public const string SectionName = "McpAuth";

    /// <summary>
    /// Canonical public HTTPS base URL (e.g. "https://d123.cloudfront.net" or "https://seriestracker.example.com").
    /// Falls back to EmailSettings:ClientAppUrl or the incoming HTTP request origin.
    /// </summary>
    public string? PublicBaseUrl { get; set; }

    /// <summary>
    /// Preferred MCP endpoint path advertised in the UI (default "/api/mcp" for immediate CloudFront /api/* routing;
    /// can be set to "/mcp" when dedicated CloudFront behaviors for /mcp* and /.well-known/* are configured).
    /// </summary>
    public string EndpointPath { get; set; } = "/api/mcp";

    /// <summary>
    /// Optional explicit HMAC-SHA256 signing secret (recommended >= 32 random chars in production).
    /// When empty, a random 256-bit key is generated once, encrypted via ASP.NET Core Data Protection,
    /// and persisted in the database so restarts do not invalidate tokens.
    /// </summary>
    public string? SigningKey { get; set; }

    public int AccessTokenLifetimeMinutes { get; set; } = 60;
    public int RefreshTokenLifetimeDays { get; set; } = 30;
    public int AuthorizationCodeLifetimeMinutes { get; set; } = 3;
}

public static class McpAuthConstants
{
    public const string AuthenticationScheme = "McpBearer";
    public const string AuthorizationPolicy = "McpAccess";
    public const string PublicCorsPolicy = "McpPublicCors";

    public const string PatPrefix = "st_mcp_";
    public const string ClientIdPrefix = "st_cli_";
    public const string ClientSecretPrefix = "st_sec_";
    public const string AuthCodePrefix = "st_cod_";
    public const string RefreshTokenPrefix = "st_ref_";

    public const string ScopeRead = "mcp:read";
    public const string ScopeWrite = "mcp:write";
    public const string DefaultScopes = "mcp:read mcp:write";

    public const string ClaimAuthType = "mcp_auth_type";
    public const string ClaimGrantId = "grant_id";
    public const string ClaimTokenId = "token_id";
    public const string ClaimScope = "scope";
    public const string ClaimClientId = "client_id";

    public static readonly string[] SupportedScopes = [ScopeRead, ScopeWrite];
}
