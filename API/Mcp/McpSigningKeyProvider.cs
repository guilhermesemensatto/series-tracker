using System.Security.Cryptography;
using System.Text;
using Domain;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Persistence;

namespace API.Mcp;

public sealed class McpSigningKeyProvider(
    IOptions<McpAuthOptions> options,
    IServiceScopeFactory scopeFactory,
    IDataProtectionProvider dataProtectionProvider,
    ILogger<McpSigningKeyProvider> logger)
{
    private const string SnapshotKey = "mcp:oauth:signing-key:v1";
    private const string ProtectorPurpose = "SeriesTracker.McpOAuthSigningKey.v1";

    private readonly SemaphoreSlim _lock = new(1, 1);
    private SymmetricSecurityKey? _cachedKey;

    public async Task<SymmetricSecurityKey> GetSigningKeyAsync(CancellationToken ct = default)
    {
        if (_cachedKey != null)
            return _cachedKey;

        await _lock.WaitAsync(ct);
        try
        {
            if (_cachedKey != null)
                return _cachedKey;

            var configured = options.Value.SigningKey;
            if (!string.IsNullOrWhiteSpace(configured))
            {
                // Derive a clean 256-bit key from any configured secret string
                var derived = SHA256.HashData(Encoding.UTF8.GetBytes(configured.Trim()));
                _cachedKey = new SymmetricSecurityKey(derived) { KeyId = "st-mcp-env-v1" };
                return _cachedKey;
            }

            // Fallback: generate once, encrypt with DataProtection (backed by DB keys), persist in CachedSnapshots
            using var scope = scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var protector = dataProtectionProvider.CreateProtector(ProtectorPurpose);

            var existing = await db.CachedSnapshots.FirstOrDefaultAsync(x => x.Key == SnapshotKey, ct);
            if (existing != null && !string.IsNullOrWhiteSpace(existing.PayloadJson))
            {
                try
                {
                    var unprotectedBase64 = protector.Unprotect(existing.PayloadJson);
                    var keyBytes = Convert.FromBase64String(unprotectedBase64);
                    if (keyBytes.Length >= 32)
                    {
                        _cachedKey = new SymmetricSecurityKey(keyBytes) { KeyId = "st-mcp-db-v1" };
                        return _cachedKey;
                    }
                }
                catch (Exception ex)
                {
                    logger.LogWarning(ex, "Could not decrypt persisted MCP signing key; regenerating a fresh key.");
                }
            }

            var freshBytes = RandomNumberGenerator.GetBytes(32);
            var protectedPayload = protector.Protect(Convert.ToBase64String(freshBytes));

            if (existing == null)
            {
                db.CachedSnapshots.Add(new CachedSnapshot
                {
                    Key = SnapshotKey,
                    PayloadJson = protectedPayload,
                    UpdatedAt = DateTime.UtcNow
                });
            }
            else
            {
                existing.PayloadJson = protectedPayload;
                existing.UpdatedAt = DateTime.UtcNow;
            }

            await db.SaveChangesAsync(ct);
            logger.LogInformation("Generated and persisted encrypted MCP OAuth signing key in database.");

            _cachedKey = new SymmetricSecurityKey(freshBytes) { KeyId = "st-mcp-db-v1" };
            return _cachedKey;
        }
        finally
        {
            _lock.Release();
        }
    }
}
