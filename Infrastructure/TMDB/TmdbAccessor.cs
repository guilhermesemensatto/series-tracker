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

    private static readonly HashSet<int> AnchorShowcaseIds = [1396, 76479, 66732];

    public async Task<List<ShowcaseItemDto>> GetTrendingShowcaseAsync(string lang = "pt-BR")
    {
        if (string.IsNullOrWhiteSpace(_settings.ApiKey))
            return [];

        var tmdbLang = lang.StartsWith("en", StringComparison.OrdinalIgnoreCase) ? "en-US" : "pt-BR";

        var tvTask = _httpClient.GetAsync($"/3/trending/tv/week?language={tmdbLang}");
        var movieTask = _httpClient.GetAsync($"/3/trending/movie/week?language={tmdbLang}");
        await Task.WhenAll(tvTask, movieTask);

        var items = new List<ShowcaseItemDto>();

        if (tvTask.Result.IsSuccessStatusCode)
        {
            var tvData = await tvTask.Result.Content.ReadFromJsonAsync<TmdbSearchResponse>();
            if (tvData?.Results != null)
            {
                items.AddRange(
                    tvData.Results
                        .Where(x =>
                            !x.Adult
                            && !AnchorShowcaseIds.Contains(x.Id)
                            && !string.IsNullOrWhiteSpace(x.Name)
                            && !string.IsNullOrWhiteSpace(x.PosterPath)
                            && !string.IsNullOrWhiteSpace(x.BackdropPath)
                            && x.VoteCount >= 150
                            && x.VoteAverage >= 6.8
                            && HasReadableLatinTitle(x.Name))
                        .OrderByDescending(x => x.VoteAverage * Math.Log10(x.VoteCount + 10))
                        .Take(10)
                        .Select(x => new ShowcaseItemDto
                        {
                            Id = x.Id,
                            Title = x.Name.Trim(),
                            Year = ExtractYear(x.FirstAirDate),
                            MediaType = "tv",
                            PosterUrl = $"https://image.tmdb.org/t/p/w500{x.PosterPath}",
                            BackdropUrl = $"https://image.tmdb.org/t/p/w1280{x.BackdropPath}",
                            VoteAverage = Math.Round(x.VoteAverage, 1),
                            VoteCount = x.VoteCount
                        }));
            }
        }

        if (movieTask.Result.IsSuccessStatusCode)
        {
            var movieData = await movieTask.Result.Content.ReadFromJsonAsync<TmdbMovieSearchResponse>();
            if (movieData?.Results != null)
            {
                items.AddRange(
                    movieData.Results
                        .Where(x =>
                            !x.Adult
                            && !AnchorShowcaseIds.Contains(x.Id)
                            && !string.IsNullOrWhiteSpace(x.Title)
                            && !string.IsNullOrWhiteSpace(x.PosterPath)
                            && !string.IsNullOrWhiteSpace(x.BackdropPath)
                            && x.VoteCount >= 150
                            && x.VoteAverage >= 6.8
                            && HasReadableLatinTitle(x.Title))
                        .OrderByDescending(x => x.VoteAverage * Math.Log10(x.VoteCount + 10))
                        .Take(10)
                        .Select(x => new ShowcaseItemDto
                        {
                            Id = x.Id,
                            Title = x.Title.Trim(),
                            Year = ExtractYear(x.ReleaseDate),
                            MediaType = "movie",
                            PosterUrl = $"https://image.tmdb.org/t/p/w500{x.PosterPath}",
                            BackdropUrl = $"https://image.tmdb.org/t/p/w1280{x.BackdropPath}",
                            VoteAverage = Math.Round(x.VoteAverage, 1),
                            VoteCount = x.VoteCount
                        }));
            }
        }

        return items;
    }

    private static string ExtractYear(string? isoDate)
    {
        if (string.IsNullOrWhiteSpace(isoDate) || isoDate.Length < 4)
            return "";
        return isoDate[..4];
    }

    private static bool HasReadableLatinTitle(string title)
    {
        var latinLetters = 0;
        var totalLetters = 0;
        foreach (var ch in title)
        {
            if (!char.IsLetter(ch)) continue;
            totalLetters++;
            if (ch <= '\u024F') latinLetters++;
        }
        return totalLetters == 0 || (double)latinLetters / totalLetters >= 0.7;
    }
}
