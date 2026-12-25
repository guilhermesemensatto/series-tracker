namespace Domain;

public class UserMcpToken
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string AppUserId { get; set; } = string.Empty;
    public User AppUser { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public string TokenPrefix { get; set; } = string.Empty;
    public string TokenHash { get; set; } = string.Empty;
    public string Scopes { get; set; } = "mcp:read mcp:write";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastUsedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
}

public class OAuthClient
{
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string RedirectUrisJson { get; set; } = "[]";
    public string TokenEndpointAuthMethod { get; set; } = "none";
    public string? ClientSecretHash { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastUsedAt { get; set; }
}

public class OAuthAuthorizationCode
{
    public string CodeHash { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public OAuthClient Client { get; set; } = null!;

    public string AppUserId { get; set; } = string.Empty;
    public User AppUser { get; set; } = null!;

    public string RedirectUri { get; set; } = string.Empty;
    public string CodeChallenge { get; set; } = string.Empty;
    public string CodeChallengeMethod { get; set; } = "S256";
    public string Scopes { get; set; } = "mcp:read mcp:write";
    public string? Resource { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
    public DateTime? UsedAt { get; set; }
}

public class OAuthGrant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string ClientId { get; set; } = string.Empty;
    public OAuthClient Client { get; set; } = null!;

    public string ClientName { get; set; } = string.Empty;
    public string AppUserId { get; set; } = string.Empty;
    public User AppUser { get; set; } = null!;

    public string Scopes { get; set; } = "mcp:read mcp:write";
    public string? Resource { get; set; }
    public string RefreshTokenHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastUsedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
}
