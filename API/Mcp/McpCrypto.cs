using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;

namespace API.Mcp;

public static class McpCrypto
{
    public static string Sha256Hex(string value)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(value));
        return Convert.ToHexStringLower(bytes);
    }

    public static string GenerateSecretToken(string prefix, int byteLength = 32)
    {
        var raw = RandomNumberGenerator.GetBytes(byteLength);
        return $"{prefix}{WebEncoders.Base64UrlEncode(raw)}";
    }

    public static bool VerifyPkceS256(string? codeVerifier, string? expectedCodeChallenge)
    {
        if (string.IsNullOrWhiteSpace(codeVerifier) || string.IsNullOrWhiteSpace(expectedCodeChallenge))
            return false;

        // RFC 7636: code_verifier must be 43..128 characters
        if (codeVerifier.Length < 43 || codeVerifier.Length > 128)
            return false;

        var hash = SHA256.HashData(Encoding.ASCII.GetBytes(codeVerifier));
        var computed = WebEncoders.Base64UrlEncode(hash);
        return ConstantTimeEquals(computed, expectedCodeChallenge.Trim());
    }

    public static bool ConstantTimeEquals(string a, string b)
    {
        var aBytes = Encoding.UTF8.GetBytes(a);
        var bBytes = Encoding.UTF8.GetBytes(b);
        return aBytes.Length == bBytes.Length && CryptographicOperations.FixedTimeEquals(aBytes, bBytes);
    }

    public static string ResolvePublicBaseUrl(McpAuthOptions options, IConfiguration config, HttpRequest? request)
    {
        if (!string.IsNullOrWhiteSpace(options.PublicBaseUrl))
            return options.PublicBaseUrl.Trim().TrimEnd('/');

        var clientUrl = config["EmailSettings:ClientAppUrl"]?.Trim().TrimEnd('/');
        var isLocalRequest = request != null && request.Host.HasValue &&
            (request.Host.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
             || request.Host.Host.Equals("127.0.0.1", StringComparison.Ordinal)
             || request.Host.Host.Equals("::1", StringComparison.Ordinal));

        if (!isLocalRequest &&
            !string.IsNullOrWhiteSpace(clientUrl) &&
            !clientUrl.Contains("localhost", StringComparison.OrdinalIgnoreCase) &&
            !clientUrl.Contains("127.0.0.1", StringComparison.Ordinal))
        {
            return clientUrl;
        }

        if (request != null && request.Host.HasValue)
        {
            var scheme = request.Scheme;
            var host = request.Host.Value;
            return $"{scheme}://{host}".TrimEnd('/');
        }

        if (!string.IsNullOrWhiteSpace(clientUrl))
            return clientUrl;

        return "https://localhost:5001";
    }

    public static string NormalizeEndpointPath(string? path)
    {
        if (string.IsNullOrWhiteSpace(path)) return "/api/mcp";
        var clean = path.Trim();
        if (!clean.StartsWith('/')) clean = "/" + clean;
        return clean.TrimEnd('/');
    }

    public static string NormalizeScopes(string? requestedScopes)
    {
        if (string.IsNullOrWhiteSpace(requestedScopes))
            return McpAuthConstants.DefaultScopes;

        var requested = requestedScopes
            .Split([' ', ','], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var allowed = requested
            .Where(s => McpAuthConstants.SupportedScopes.Contains(s, StringComparer.OrdinalIgnoreCase))
            .Select(s => s.ToLowerInvariant())
            .ToList();

        // Some MCP clients request generic scopes like "openid" or "mcp"; normalize cleanly to supported scopes.
        return allowed.Count > 0 ? string.Join(' ', allowed) : McpAuthConstants.DefaultScopes;
    }

    public static bool HasScope(string? grantedScopes, string requiredScope)
    {
        if (string.IsNullOrWhiteSpace(grantedScopes)) return false;
        var parts = grantedScopes.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (parts.Any(p => p.Equals(requiredScope, StringComparison.OrdinalIgnoreCase)))
            return true;
        // Write access implies read access
        if (requiredScope.Equals(McpAuthConstants.ScopeRead, StringComparison.OrdinalIgnoreCase) &&
            parts.Any(p => p.Equals(McpAuthConstants.ScopeWrite, StringComparison.OrdinalIgnoreCase)))
        {
            return true;
        }
        return false;
    }
}
