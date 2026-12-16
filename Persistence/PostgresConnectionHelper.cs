using Npgsql;

namespace Persistence;

public static class PostgresConnectionHelper
{
    /// <summary>
    /// Accepts either a standard ADO.NET Npgsql connection string (`Host=...;Database=...;`)
    /// or a Neon / PostgreSQL URI (`postgresql://user:pass@host/db?sslmode=require`).
    /// </summary>
    public static string Normalize(string rawConnectionString)
    {
        if (string.IsNullOrWhiteSpace(rawConnectionString))
            return rawConnectionString;

        var trimmed = rawConnectionString.Trim();
        if (!trimmed.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
            !trimmed.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        var uri = new Uri(trimmed);
        var userInfoParts = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = userInfoParts.Length > 0 ? Uri.UnescapeDataString(userInfoParts[0]) : string.Empty,
            Password = userInfoParts.Length > 1 ? Uri.UnescapeDataString(userInfoParts[1]) : string.Empty,
            SslMode = SslMode.Require,
        };

        if (!string.IsNullOrWhiteSpace(uri.Query))
        {
            foreach (var segment in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var kv = segment.Split('=', 2);
                if (kv.Length != 2) continue;

                var key = Uri.UnescapeDataString(kv[0]);
                var val = Uri.UnescapeDataString(kv[1]);

                if (key.Equals("sslmode", StringComparison.OrdinalIgnoreCase) &&
                    Enum.TryParse<SslMode>(val, ignoreCase: true, out var parsedSsl))
                {
                    builder.SslMode = parsedSsl;
                }
                else if (key.Equals("channel_binding", StringComparison.OrdinalIgnoreCase) &&
                    Enum.TryParse<ChannelBinding>(val, ignoreCase: true, out var parsedCb))
                {
                    builder.ChannelBinding = parsedCb;
                }
            }
        }

        return builder.ConnectionString;
    }
}
