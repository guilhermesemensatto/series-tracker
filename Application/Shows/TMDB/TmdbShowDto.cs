using System.Text.Json.Serialization;

namespace Application.Shows.TMDB;

public class TmdbShowDto
{
    [JsonPropertyName("id")]
    public int Id { get; set; }

    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("overview")]
    public string Overview { get; set; } = string.Empty;

    [JsonPropertyName("poster_path")]
    public string PosterPath { get; set; } = string.Empty;

    [JsonPropertyName("first_air_date")]
    public string FirstAirDate { get; set; } = string.Empty;

    public bool IsFavorite { get; set; }
}

public class TmdbSearchResponse
{
    [JsonPropertyName("results")]
    public List<TmdbShowDto> Results { get; set; } = [];
}
