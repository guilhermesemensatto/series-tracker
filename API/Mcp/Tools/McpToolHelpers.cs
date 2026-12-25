using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Core;
using Application.Interfaces;
using Application.Shows;
using Domain;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol;
using Persistence;

namespace API.Mcp.Tools;

public static class McpToolHelpers
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        WriteIndented = false
    };

    public static string ToJson(object value) => JsonSerializer.Serialize(value, JsonOptions);

    public static void EnsureScope(IHttpContextAccessor httpContextAccessor, string requiredScope)
    {
        var user = httpContextAccessor.HttpContext?.User;
        if (user?.Identity?.IsAuthenticated != true)
            throw new McpException("Authentication is required to invoke this tool.");

        var granted = user.FindFirst(McpAuthConstants.ClaimScope)?.Value;
        if (!McpCrypto.HasScope(granted, requiredScope))
            throw new McpException($"Insufficient permissions: scope '{requiredScope}' is required.");
    }

    public static T UnwrapResult<T>(Result<T>? result, string fallbackError)
    {
        if (result == null)
            throw new McpException(fallbackError);

        if (!result.IsSuccess || result.Value == null)
            throw new McpException(string.IsNullOrWhiteSpace(result.Error) ? fallbackError : result.Error);

        return result.Value;
    }

    public static string? Truncate(string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var clean = value.Trim();
        return clean.Length <= maxLength ? clean : $"{clean[..(maxLength - 1)].TrimEnd()}…";
    }

    public static async Task<(int ShowId, string ShowName, string MediaType)> ResolveTrackedShowAsync(
        AppDbContext db,
        IUserAccessor userAccessor,
        int? showId,
        string? showName,
        CancellationToken ct)
    {
        var userId = userAccessor.GetUserId();

        if (showId.HasValue && showId.Value > 0)
        {
            var id = showId.Value;
            var movieId = id >= AddUserShow.MovieIdOffset ? id : AddUserShow.MovieIdOffset + id;

            var match = await db.UserShows
                .AsNoTracking()
                .Where(us => us.AppUserId == userId && (us.ShowId == id || us.ShowId == movieId))
                .Select(us => new { us.ShowId, us.Show.Name, us.Show.MediaType })
                .FirstOrDefaultAsync(ct);

            if (match != null)
                return (match.ShowId, match.Name, string.IsNullOrWhiteSpace(match.MediaType) ? "tv" : match.MediaType);

            throw new McpException(
                $"Title with showId={id} was not found in the user's library. Call get_my_library to list tracked titles or search_catalog + add_to_library to add it first.");
        }

        if (string.IsNullOrWhiteSpace(showName))
            throw new McpException("Provide either showId or showName to identify a title in the user's library.");

        var needle = showName.Trim();
        var allTracked = await db.UserShows
            .AsNoTracking()
            .Where(us => us.AppUserId == userId)
            .Select(us => new { us.ShowId, us.Show.Name, us.Show.MediaType })
            .ToListAsync(ct);

        var exact = allTracked
            .Where(x => string.Equals(x.Name, needle, StringComparison.OrdinalIgnoreCase))
            .ToList();
        if (exact.Count == 1)
            return (exact[0].ShowId, exact[0].Name, string.IsNullOrWhiteSpace(exact[0].MediaType) ? "tv" : exact[0].MediaType);

        var startsWith = allTracked
            .Where(x => x.Name.StartsWith(needle, StringComparison.OrdinalIgnoreCase))
            .ToList();
        if (startsWith.Count == 1)
            return (startsWith[0].ShowId, startsWith[0].Name, string.IsNullOrWhiteSpace(startsWith[0].MediaType) ? "tv" : startsWith[0].MediaType);

        var contains = allTracked
            .Where(x => x.Name.Contains(needle, StringComparison.OrdinalIgnoreCase))
            .ToList();
        if (contains.Count == 1)
            return (contains[0].ShowId, contains[0].Name, string.IsNullOrWhiteSpace(contains[0].MediaType) ? "tv" : contains[0].MediaType);

        var candidates = exact.Count > 1 ? exact : startsWith.Count > 1 ? startsWith : contains;
        if (candidates.Count > 1)
        {
            var list = string.Join(", ", candidates.Take(8).Select(c => $"'{c.Name}' (showId={c.ShowId}, {c.MediaType})"));
            throw new McpException($"Multiple titles in the library match '{needle}': {list}. Retry with the exact showId.");
        }

        throw new McpException(
            $"No title matching '{needle}' was found in the user's library. Use search_catalog to find it on TMDB and add_to_library to add it first.");
    }
}
