using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace Infrastructure.Media;

public class TvMazeScheduleProvider : ITvMazeScheduleProvider
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<TvMazeScheduleProvider> _logger;

    public TvMazeScheduleProvider(HttpClient httpClient, ILogger<TvMazeScheduleProvider> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
        if (_httpClient.BaseAddress == null)
        {
            _httpClient.BaseAddress = new Uri("https://api.tvmaze.com");
        }
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("SeriesTracker/1.0 (+https://github.com/guilhermesemensatto/series-tracker)");
    }

    public async Task<TvMazeScheduleSnapshot?> GetScheduleByNameAsync(string showName, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(showName)) return null;

        try
        {
            var encoded = Uri.EscapeDataString(showName.Trim());
            var response = await _httpClient.GetAsync($"/singlesearch/shows?q={encoded}&embed=nextepisode", ct);
            if (!response.IsSuccessStatusCode) return null;

            var payload = await response.Content.ReadFromJsonAsync<TvMazeShowPayload>(cancellationToken: ct);
            if (payload == null || string.IsNullOrWhiteSpace(payload.Name)) return null;

            // Sanity check to prevent false match on unrelated series
            if (!IsTitleMatch(showName, payload.Name)) return null;

            var snapshot = new TvMazeScheduleSnapshot
            {
                Status = payload.Status ?? string.Empty
            };

            var next = payload.Embedded?.NextEpisode;
            if (next != null)
            {
                if (DateTime.TryParse(next.AirDate, out var parsedDate))
                {
                    snapshot.NextEpisodeAirDate = DateTime.SpecifyKind(parsedDate.Date, DateTimeKind.Utc);
                }

                if (next.Season > 0 && next.Number > 0)
                {
                    snapshot.NextEpisodeCode = $"S{next.Season:D2}E{next.Number:D2}";
                }

                snapshot.NextEpisodeName = next.Name;
            }

            return snapshot;
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "TVMaze schedule lookup failed softly for {ShowName}", showName);
            return null;
        }
    }

    private static bool IsTitleMatch(string expected, string actual)
    {
        static string Norm(string s) =>
            new string(s.ToLowerInvariant().Where(char.IsLetterOrDigit).ToArray());

        var a = Norm(expected);
        var b = Norm(actual);
        if (a.Length == 0 || b.Length == 0) return false;
        return a == b || a.Contains(b) || b.Contains(a);
    }

    private sealed class TvMazeShowPayload
    {
        [JsonPropertyName("name")]
        public string? Name { get; set; }

        [JsonPropertyName("status")]
        public string? Status { get; set; }

        [JsonPropertyName("_embedded")]
        public TvMazeEmbedded? Embedded { get; set; }
    }

    private sealed class TvMazeEmbedded
    {
        [JsonPropertyName("nextepisode")]
        public TvMazeEpisode? NextEpisode { get; set; }
    }

    private sealed class TvMazeEpisode
    {
        [JsonPropertyName("name")]
        public string? Name { get; set; }

        [JsonPropertyName("season")]
        public int Season { get; set; }

        [JsonPropertyName("number")]
        public int Number { get; set; }

        [JsonPropertyName("airdate")]
        public string? AirDate { get; set; }
    }
}
