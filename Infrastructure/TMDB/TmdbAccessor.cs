using System.Net.Http.Json;
using Application.Interfaces;
using Application.Shows.TMDB;
using Microsoft.Extensions.Options;

namespace Infrastructure.TMDB;

public class TmdbAccessor : ITmdbAccessor
{
    private readonly HttpClient _httpClient;
    private readonly TmdbSettings _settings;

    public TmdbAccessor(HttpClient httpClient, IOptions<TmdbSettings> settings)
    {
        _httpClient = httpClient;
        _settings = settings.Value;

        _httpClient.BaseAddress = new Uri(_settings.BaseUrl);
        _httpClient.DefaultRequestHeaders.Add("Accept", "application/json");
        _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_settings.ApiKey}");
    }

    public async Task<List<TmdbShowDto>?> SearchShowsAsync(string query)
    {
        var encoded = Uri.EscapeDataString(query);
        var response = await _httpClient.GetAsync($"/3/search/tv?query={encoded}&language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        var result = await response.Content.ReadFromJsonAsync<TmdbSearchResponse>();
        if (result?.Results == null) return [];

        foreach (var item in result.Results)
            item.MediaType = "tv";

        return result.Results;
    }

    public async Task<List<TmdbShowDto>?> SearchMoviesAsync(string query)
    {
        var encoded = Uri.EscapeDataString(query);
        var response = await _httpClient.GetAsync($"/3/search/movie?query={encoded}&language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        var result = await response.Content.ReadFromJsonAsync<TmdbMovieSearchResponse>();
        if (result?.Results == null) return [];

        return result.Results.Select(m => new TmdbShowDto
        {
            Id = m.Id,
            Name = m.Title,
            Overview = m.Overview,
            PosterPath = m.PosterPath,
            BackdropPath = m.BackdropPath,
            Status = m.Status,
            FirstAirDate = m.ReleaseDate,
            VoteAverage = m.VoteAverage,
            MediaType = "movie"
        }).ToList();
    }

    public async Task<TmdbShowDto?> GetShowDetailsAsync(int externalShowId)
    {
        var response = await _httpClient.GetAsync($"/3/tv/{externalShowId}?language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        var dto = await response.Content.ReadFromJsonAsync<TmdbShowDto>();
        if (dto != null) dto.MediaType = "tv";
        return dto;
    }

    public async Task<TmdbShowDto?> GetMovieDetailsAsync(int externalMovieId)
    {
        var response = await _httpClient.GetAsync($"/3/movie/{externalMovieId}?language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        var m = await response.Content.ReadFromJsonAsync<TmdbMovieDto>();
        if (m == null) return null;

        return new TmdbShowDto
        {
            Id = m.Id,
            Name = m.Title,
            Overview = m.Overview,
            PosterPath = m.PosterPath,
            BackdropPath = m.BackdropPath,
            Status = string.IsNullOrWhiteSpace(m.Status) ? "Released" : m.Status,
            FirstAirDate = m.ReleaseDate,
            Genres = m.Genres ?? [],
            Networks = m.ProductionCompanies?.Take(3).ToList() ?? [],
            EpisodeRunTime = m.Runtime.HasValue && m.Runtime.Value > 0 ? [m.Runtime.Value] : [],
            VoteAverage = m.VoteAverage,
            MediaType = "movie"
        };
    }

    public async Task<TmdbSeasonDto?> GetSeasonDetailsAsync(int externalShowId, int seasonNumber)
    {
        var response = await _httpClient.GetAsync($"/3/tv/{externalShowId}/season/{seasonNumber}?language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        return await response.Content.ReadFromJsonAsync<TmdbSeasonDto>();
    }
}
