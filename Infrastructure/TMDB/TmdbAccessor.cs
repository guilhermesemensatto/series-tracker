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
        // For API Key auth in TMDB v3 you can use query param or Authorization Header.
        // If it's a bearer token:
        _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_settings.ApiKey}");
    }

    public async Task<List<TmdbShowDto>?> SearchShowsAsync(string query)
    {
        var response = await _httpClient.GetAsync($"/3/search/tv?query={query}&language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        var result = await response.Content.ReadFromJsonAsync<TmdbSearchResponse>();
        return result?.Results;
    }

    public async Task<TmdbShowDto?> GetShowDetailsAsync(int externalShowId)
    {
        var response = await _httpClient.GetAsync($"/3/tv/{externalShowId}?language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        return await response.Content.ReadFromJsonAsync<TmdbShowDto>();
    }

    public async Task<TmdbSeasonDto?> GetSeasonDetailsAsync(int externalShowId, int seasonNumber)
    {
        var response = await _httpClient.GetAsync($"/3/tv/{externalShowId}/season/{seasonNumber}?language=en-US");
        if (!response.IsSuccessStatusCode)
            return null;

        return await response.Content.ReadFromJsonAsync<TmdbSeasonDto>();
    }
}
