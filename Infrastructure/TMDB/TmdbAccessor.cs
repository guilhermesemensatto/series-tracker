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
        var items = await GetTrendingAsync("week", lang);
        return items.Where(x => !AnchorShowcaseIds.Contains(x.Id)).ToList();
    }

    public async Task<List<ShowcaseItemDto>> GetTrendingAsync(string timeWindow = "day", string lang = "pt-BR")
    {
        if (string.IsNullOrWhiteSpace(_settings.ApiKey))
            return [];

        var window = timeWindow.Equals("week", StringComparison.OrdinalIgnoreCase) ? "week" : "day";
        var tmdbLang = NormalizeTmdbLang(lang);

        var tvTask = _httpClient.GetAsync($"/3/trending/tv/{window}?language={tmdbLang}");
        var movieTask = _httpClient.GetAsync($"/3/trending/movie/{window}?language={tmdbLang}");
        await Task.WhenAll(tvTask, movieTask);

        var items = new List<ShowcaseItemDto>();

        if (tvTask.Result.IsSuccessStatusCode)
        {
            var tvData = await tvTask.Result.Content.ReadFromJsonAsync<TmdbSearchResponse>();
            if (tvData?.Results != null)
            {
                items.AddRange(FilterAndMapTv(tvData.Results, minVotes: 120, minRating: 6.8, take: 12));
            }
        }

        if (movieTask.Result.IsSuccessStatusCode)
        {
            var movieData = await movieTask.Result.Content.ReadFromJsonAsync<TmdbMovieSearchResponse>();
            if (movieData?.Results != null)
            {
                items.AddRange(FilterAndMapMovies(movieData.Results, minVotes: 120, minRating: 6.8, take: 12));
            }
        }

        return items;
    }

    public async Task<List<ShowcaseItemDto>> GetRecommendationsAsync(int tmdbId, string mediaType = "tv", string lang = "pt-BR")
    {
        if (string.IsNullOrWhiteSpace(_settings.ApiKey))
            return [];

        var tmdbLang = NormalizeTmdbLang(lang);
        var isMovie = mediaType.Equals("movie", StringComparison.OrdinalIgnoreCase);

        if (isMovie)
        {
            var res = await _httpClient.GetAsync($"/3/movie/{tmdbId}/recommendations?language={tmdbLang}&page=1");
            if (!res.IsSuccessStatusCode) return [];
            var data = await res.Content.ReadFromJsonAsync<TmdbMovieSearchResponse>();
            return data?.Results == null ? [] : FilterAndMapMovies(data.Results, minVotes: 100, minRating: 6.8, take: 10);
        }
        else
        {
            var res = await _httpClient.GetAsync($"/3/tv/{tmdbId}/recommendations?language={tmdbLang}&page=1");
            if (!res.IsSuccessStatusCode) return [];
            var data = await res.Content.ReadFromJsonAsync<TmdbSearchResponse>();
            return data?.Results == null ? [] : FilterAndMapTv(data.Results, minVotes: 100, minRating: 6.8, take: 10);
        }
    }

    public async Task<List<ShowcaseItemDto>> DiscoverByGenresAsync(IEnumerable<int> genreIds, string mediaType = "tv", string lang = "pt-BR")
    {
        if (string.IsNullOrWhiteSpace(_settings.ApiKey))
            return [];

        var ids = genreIds.Distinct().Take(3).ToList();
        if (ids.Count == 0) return [];

        var genreParam = string.Join("|", ids);
        var tmdbLang = NormalizeTmdbLang(lang);
        var isMovie = mediaType.Equals("movie", StringComparison.OrdinalIgnoreCase);

        if (isMovie)
        {
            var res = await _httpClient.GetAsync(
                $"/3/discover/movie?language={tmdbLang}&with_genres={Uri.EscapeDataString(genreParam)}&sort_by=popularity.desc&vote_count.gte=250&vote_average.gte=7.0&page=1");
            if (!res.IsSuccessStatusCode) return [];
            var data = await res.Content.ReadFromJsonAsync<TmdbMovieSearchResponse>();
            return data?.Results == null ? [] : FilterAndMapMovies(data.Results, minVotes: 200, minRating: 7.0, take: 10);
        }
        else
        {
            var res = await _httpClient.GetAsync(
                $"/3/discover/tv?language={tmdbLang}&with_genres={Uri.EscapeDataString(genreParam)}&sort_by=popularity.desc&vote_count.gte=200&vote_average.gte=7.0&page=1");
            if (!res.IsSuccessStatusCode) return [];
            var data = await res.Content.ReadFromJsonAsync<TmdbSearchResponse>();
            return data?.Results == null ? [] : FilterAndMapTv(data.Results, minVotes: 150, minRating: 7.0, take: 10);
        }
    }

    private static string NormalizeTmdbLang(string lang) =>
        lang.StartsWith("en", StringComparison.OrdinalIgnoreCase) ? "en-US" : "pt-BR";

    private static List<ShowcaseItemDto> FilterAndMapTv(List<TmdbShowDto> source, int minVotes, double minRating, int take) =>
        source
            .Where(x =>
                !x.Adult
                && !string.IsNullOrWhiteSpace(x.Name)
                && !string.IsNullOrWhiteSpace(x.PosterPath)
                && !string.IsNullOrWhiteSpace(x.BackdropPath)
                && x.VoteCount >= minVotes
                && x.VoteAverage >= minRating
                && HasReadableLatinTitle(x.Name))
            .OrderByDescending(x => x.VoteAverage * Math.Log10(x.VoteCount + 10))
            .Take(take)
            .Select(x => new ShowcaseItemDto
            {
                Id = x.Id,
                Title = x.Name.Trim(),
                Overview = TruncateOverview(x.Overview),
                Year = ExtractYear(x.FirstAirDate),
                MediaType = "tv",
                PosterUrl = $"https://image.tmdb.org/t/p/w500{x.PosterPath}",
                BackdropUrl = $"https://image.tmdb.org/t/p/w1280{x.BackdropPath}",
                VoteAverage = Math.Round(x.VoteAverage, 1),
                VoteCount = x.VoteCount,
                GenreIds = x.GenreIds ?? []
            })
            .ToList();

    private static List<ShowcaseItemDto> FilterAndMapMovies(List<TmdbMovieDto> source, int minVotes, double minRating, int take) =>
        source
            .Where(x =>
                !x.Adult
                && !string.IsNullOrWhiteSpace(x.Title)
                && !string.IsNullOrWhiteSpace(x.PosterPath)
                && !string.IsNullOrWhiteSpace(x.BackdropPath)
                && x.VoteCount >= minVotes
                && x.VoteAverage >= minRating
                && HasReadableLatinTitle(x.Title))
            .OrderByDescending(x => x.VoteAverage * Math.Log10(x.VoteCount + 10))
            .Take(take)
            .Select(x => new ShowcaseItemDto
            {
                Id = x.Id,
                Title = x.Title.Trim(),
                Overview = TruncateOverview(x.Overview),
                Year = ExtractYear(x.ReleaseDate),
                MediaType = "movie",
                PosterUrl = $"https://image.tmdb.org/t/p/w500{x.PosterPath}",
                BackdropUrl = $"https://image.tmdb.org/t/p/w1280{x.BackdropPath}",
                VoteAverage = Math.Round(x.VoteAverage, 1),
                VoteCount = x.VoteCount,
                GenreIds = x.GenreIds ?? []
            })
            .ToList();

    private static string TruncateOverview(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return string.Empty;
        var clean = text.Trim();
        return clean.Length <= 180 ? clean : clean[..177].TrimEnd() + "...";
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
