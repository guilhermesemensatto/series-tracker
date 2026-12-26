using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using Application.Interfaces;
using Application.Shows;
using Infrastructure.TMDB;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Infrastructure.Media;

public partial class EpisodeInsightsService : IEpisodeInsightsService
{
    private readonly HttpClient _httpClient;
    private readonly TmdbSettings _tmdbSettings;
    private readonly OmdbSettings _omdbSettings;
    private readonly IMemoryCache _cache;
    private readonly ILogger<EpisodeInsightsService> _logger;

    public EpisodeInsightsService(
        HttpClient httpClient,
        IOptions<TmdbSettings> tmdbSettings,
        IOptions<OmdbSettings> omdbSettings,
        IMemoryCache cache,
        ILogger<EpisodeInsightsService> logger
    )
    {
        _httpClient = httpClient;
        _tmdbSettings = tmdbSettings.Value;
        _omdbSettings = omdbSettings.Value;
        _cache = cache;
        _logger = logger;
    }

    public async Task<EpisodeInsightsDto?> GetEpisodeInsightsAsync(
        int showId,
        string showName,
        string mediaType,
        int seasonNumber,
        int episodeNumber,
        string episodeTitle,
        string lang = "pt-BR",
        CancellationToken cancellationToken = default
    )
    {
        var normalizedLang = string.Equals(lang, "en", StringComparison.OrdinalIgnoreCase) ? "en-US" : "pt-BR";
        var cacheKey = $"ep-insights:v2:{mediaType}:{showId}:{seasonNumber}:{episodeNumber}:{normalizedLang}:{!string.IsNullOrWhiteSpace(_omdbSettings.ApiKey)}";

        if (_cache.TryGetValue(cacheKey, out EpisodeInsightsDto? cached) && cached != null)
            return cached;

        var isMovie = string.Equals(mediaType, "movie", StringComparison.OrdinalIgnoreCase);
        var rawTmdbId = isMovie && showId >= AddUserShow.MovieIdOffset
            ? showId - AddUserShow.MovieIdOffset
            : showId;

        var (doc, usedFallback) = await FetchTmdbDocumentWithFallbackAsync(
            rawTmdbId,
            isMovie,
            seasonNumber,
            episodeNumber,
            normalizedLang,
            cancellationToken
        );
        if (doc == null)
            return null;

        using (doc)
        {
            var root = doc.RootElement;

            var dto = new EpisodeInsightsDto
            {
                ShowId = showId,
                ShowName = showName,
                MediaType = isMovie ? "movie" : "tv",
                SeasonNumber = seasonNumber,
                EpisodeNumber = episodeNumber,
                Name = GetString(root, isMovie ? "title" : "name") is { Length: > 0 } n ? n : episodeTitle,
                AirDate = GetString(root, isMovie ? "release_date" : "air_date"),
                Runtime = GetInt(root, "runtime"),
                TmdbOverview = GetString(root, "overview"),
                TmdbRating = Math.Round(GetDouble(root, "vote_average"), 1),
                TmdbVoteCount = GetInt(root, "vote_count"),
                OmdbConfigured = !string.IsNullOrWhiteSpace(_omdbSettings.ApiKey)
            };

            // Fallback to English TMDB overview if PT-BR overview is missing (lightweight base payload)
            if (string.IsNullOrWhiteSpace(dto.TmdbOverview) && normalizedLang != "en-US")
            {
                using var enDoc = await FetchTmdbDocumentAsync(
                    rawTmdbId,
                    isMovie,
                    seasonNumber,
                    episodeNumber,
                    "en-US",
                    appendToResponse: null,
                    cancellationToken
                );
                if (enDoc != null)
                {
                    dto.TmdbOverview = GetString(enDoc.RootElement, "overview");
                    if (string.IsNullOrWhiteSpace(dto.Name))
                        dto.Name = GetString(enDoc.RootElement, isMovie ? "title" : "name");
                }
            }

            // External IDs
            string? wikidataId = null;
            if (root.TryGetProperty("external_ids", out var extEl) && extEl.ValueKind == JsonValueKind.Object)
            {
                var imdbId = GetString(extEl, "imdb_id");
                if (!string.IsNullOrWhiteSpace(imdbId))
                {
                    dto.ImdbId = imdbId;
                    dto.ImdbUrl = $"https://www.imdb.com/title/{imdbId}/";
                }

                var wd = GetString(extEl, "wikidata_id");
                if (!string.IsNullOrWhiteSpace(wd))
                    wikidataId = wd;
            }

            // Credits: Directors, Writers, Guest Stars / Cast
            // (TV episodes also expose top-level `crew` & `guest_stars` when `credits` isn't appended)
            var creditsSource = root.TryGetProperty("credits", out var creditsEl) && creditsEl.ValueKind == JsonValueKind.Object
                ? creditsEl
                : root;

            if (creditsSource.TryGetProperty("crew", out var crewEl) && crewEl.ValueKind == JsonValueKind.Array)
            {
                foreach (var person in crewEl.EnumerateArray())
                {
                    var job = GetString(person, "job");
                    var name = GetString(person, "name");
                    if (string.IsNullOrWhiteSpace(name)) continue;

                    if (job.Equals("Director", StringComparison.OrdinalIgnoreCase) && !dto.Directors.Contains(name))
                        dto.Directors.Add(name);
                    else if ((job.Equals("Writer", StringComparison.OrdinalIgnoreCase) || job.Equals("Screenplay", StringComparison.OrdinalIgnoreCase) || job.Equals("Teleplay", StringComparison.OrdinalIgnoreCase)) && !dto.Writers.Contains(name))
                        dto.Writers.Add(name);
                }
            }

            var castProp = isMovie ? "cast" : "guest_stars";
            if (creditsSource.TryGetProperty(castProp, out var guestsEl) && guestsEl.ValueKind == JsonValueKind.Array)
            {
                foreach (var g in guestsEl.EnumerateArray().Take(10))
                {
                    var name = GetString(g, "name");
                    if (string.IsNullOrWhiteSpace(name)) continue;
                    dto.GuestStars.Add(new EpisodePersonDto
                    {
                        Name = name,
                        Character = GetString(g, "character"),
                        ProfilePath = GetString(g, "profile_path")
                    });
                }
            }

            // Stills / Backdrops gallery
            var primaryStill = GetString(root, isMovie ? "backdrop_path" : "still_path");
            if (!string.IsNullOrWhiteSpace(primaryStill))
                dto.Stills.Add(primaryStill);

            if (root.TryGetProperty("images", out var imagesEl) && imagesEl.ValueKind == JsonValueKind.Object)
            {
                var imgKey = isMovie ? "backdrops" : "stills";
                if (imagesEl.TryGetProperty(imgKey, out var stillsEl) && stillsEl.ValueKind == JsonValueKind.Array)
                {
                    foreach (var s in stillsEl.EnumerateArray())
                    {
                        var path = GetString(s, "file_path");
                        if (!string.IsNullOrWhiteSpace(path) && !dto.Stills.Contains(path))
                        {
                            dto.Stills.Add(path);
                            if (dto.Stills.Count >= 6) break;
                        }
                    }
                }
            }

            // Videos (YouTube trailers / recaps / featurettes)
            if (root.TryGetProperty("videos", out var videosEl) &&
                videosEl.ValueKind == JsonValueKind.Object &&
                videosEl.TryGetProperty("results", out var vRes) &&
                vRes.ValueKind == JsonValueKind.Array)
            {
                foreach (var v in vRes.EnumerateArray())
                {
                    var site = GetString(v, "site");
                    var key = GetString(v, "key");
                    if (!site.Equals("YouTube", StringComparison.OrdinalIgnoreCase) || string.IsNullOrWhiteSpace(key))
                        continue;

                    dto.Videos.Add(new EpisodeVideoDto
                    {
                        Name = GetString(v, "name"),
                        Site = site,
                        Key = key,
                        Type = GetString(v, "type")
                    });
                    if (dto.Videos.Count >= 4) break;
                }
            }

            // Parallel enrichment: OMDb (IMDb Rating + Full Plot) + Wikipedia (Full Plot) + TVMaze fallback
            var preferPt = normalizedLang.StartsWith("pt", StringComparison.OrdinalIgnoreCase);

            var omdbTask = FetchOmdbAsync(dto.ImdbId, cancellationToken);
            var wikiTask = FetchWikipediaPlotAsync(wikidataId, showName, dto.Name, isMovie, preferPt, cancellationToken);
            await Task.WhenAll((Task)omdbTask, (Task)wikiTask);

            var omdb = omdbTask.Result;
            var wiki = wikiTask.Result;

            if (omdb != null)
            {
                if (!string.IsNullOrWhiteSpace(omdb.Value.Rating) && omdb.Value.Rating != "N/A")
                    dto.ImdbRating = omdb.Value.Rating;
                if (!string.IsNullOrWhiteSpace(omdb.Value.Votes) && omdb.Value.Votes != "N/A")
                    dto.ImdbVotes = omdb.Value.Votes;
            }

            if (wiki != null && !string.IsNullOrWhiteSpace(wiki.Value.Plot))
            {
                dto.DetailedPlot = wiki.Value.Plot;
                dto.DetailedPlotSource = wiki.Value.SourceLabel;
                dto.WikipediaUrl = wiki.Value.Url;
            }
            else if (omdb != null && !string.IsNullOrWhiteSpace(omdb.Value.Plot) && omdb.Value.Plot != "N/A" && omdb.Value.Plot.Length > dto.TmdbOverview.Length + 20)
            {
                dto.DetailedPlot = omdb.Value.Plot;
                dto.DetailedPlotSource = "OMDb / IMDb";
                if (wiki != null) dto.WikipediaUrl = wiki.Value.Url;
            }
            else if (!isMovie)
            {
                if (wiki != null) dto.WikipediaUrl = wiki.Value.Url;
                var tvMazePlot = await FetchTvMazeSummaryAsync(showName, seasonNumber, episodeNumber, cancellationToken);
                if (!string.IsNullOrWhiteSpace(tvMazePlot) && tvMazePlot.Length > dto.TmdbOverview.Length)
                {
                    dto.DetailedPlot = tvMazePlot;
                    dto.DetailedPlotSource = "TVMaze";
                }
            }

            _cache.Set(cacheKey, dto, usedFallback ? TimeSpan.FromHours(1) : TimeSpan.FromHours(24));
            return dto;
        }
    }

    private async Task<(JsonDocument? Doc, bool UsedFallback)> FetchTmdbDocumentWithFallbackAsync(
        int rawTmdbId,
        bool isMovie,
        int seasonNumber,
        int episodeNumber,
        string tmdbLang,
        CancellationToken ct
    )
    {
        var fullDoc = await FetchTmdbDocumentAsync(
            rawTmdbId,
            isMovie,
            seasonNumber,
            episodeNumber,
            tmdbLang,
            "credits,external_ids,videos,images",
            ct
        );
        if (fullDoc != null)
            return (fullDoc, false);

        // Fallback 1: omit `videos` (TMDB/CloudFront has intermittently returned truncated JSON when videos is appended)
        var noVideosDoc = await FetchTmdbDocumentAsync(
            rawTmdbId,
            isMovie,
            seasonNumber,
            episodeNumber,
            tmdbLang,
            "credits,external_ids,images",
            ct
        );
        if (noVideosDoc != null)
            return (noVideosDoc, true);

        // Fallback 2: bare base episode/movie payload
        var baseDoc = await FetchTmdbDocumentAsync(
            rawTmdbId,
            isMovie,
            seasonNumber,
            episodeNumber,
            tmdbLang,
            appendToResponse: null,
            ct
        );
        return (baseDoc, true);
    }

    private async Task<JsonDocument?> FetchTmdbDocumentAsync(
        int rawTmdbId,
        bool isMovie,
        int seasonNumber,
        int episodeNumber,
        string tmdbLang,
        string? appendToResponse,
        CancellationToken ct
    )
    {
        try
        {
            var baseUri = new Uri(_tmdbSettings.BaseUrl);
            var endpoint = isMovie
                ? $"/3/movie/{rawTmdbId}"
                : $"/3/tv/{rawTmdbId}/season/{seasonNumber}/episode/{episodeNumber}";

            var query = string.IsNullOrWhiteSpace(appendToResponse)
                ? $"language={tmdbLang}"
                : $"append_to_response={appendToResponse}&language={tmdbLang}&include_image_language=en,null";

            var url = new Uri(baseUri, $"{endpoint}?{query}");

            using var req = new HttpRequestMessage(HttpMethod.Get, url);
            req.Headers.Add("Accept", "application/json");
            req.Headers.Add("Authorization", $"Bearer {_tmdbSettings.ApiKey}");

            using var res = await _httpClient.SendAsync(req, ct);
            if (!res.IsSuccessStatusCode) return null;

            var payload = await res.Content.ReadAsStringAsync(ct);
            if (string.IsNullOrWhiteSpace(payload)) return null;

            return JsonDocument.Parse(payload);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(
                ex,
                "TMDB returned invalid/truncated JSON for {Id} S{S}E{E} (append={Append})",
                rawTmdbId,
                seasonNumber,
                episodeNumber,
                appendToResponse ?? "none"
            );
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(
                ex,
                "Failed to fetch TMDB insights for {Id} S{S}E{E} (append={Append})",
                rawTmdbId,
                seasonNumber,
                episodeNumber,
                appendToResponse ?? "none"
            );
            return null;
        }
    }

    private async Task<(string? Rating, string? Votes, string? Plot)?> FetchOmdbAsync(string? imdbId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(_omdbSettings.ApiKey) || string.IsNullOrWhiteSpace(imdbId))
            return null;

        try
        {
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(TimeSpan.FromSeconds(6));

            var url = $"{_omdbSettings.BaseUrl.TrimEnd('/')}/?i={Uri.EscapeDataString(imdbId)}&plot=full&apikey={Uri.EscapeDataString(_omdbSettings.ApiKey)}";
            using var res = await _httpClient.GetAsync(url, cts.Token);
            if (!res.IsSuccessStatusCode) return null;

            var json = await res.Content.ReadAsStringAsync(cts.Token);
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;

            if (GetString(root, "Response") != "True") return null;

            return (
                GetString(root, "imdbRating"),
                GetString(root, "imdbVotes"),
                GetString(root, "Plot")
            );
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "OMDb lookup failed for {ImdbId}", imdbId);
            return null;
        }
    }

    private async Task<(string? Plot, string SourceLabel, string? Url)?> FetchWikipediaPlotAsync(
        string? wikidataId,
        string showName,
        string episodeTitle,
        bool isMovie,
        bool preferPt,
        CancellationToken ct
    )
    {
        try
        {
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(TimeSpan.FromSeconds(8));

            string? ptTitle = null;
            string? enTitle = null;

            // Step 1: Resolve exact Wikipedia titles from Wikidata QID if present
            if (!string.IsNullOrWhiteSpace(wikidataId))
            {
                var wdUrl = $"https://www.wikidata.org/w/api.php?action=wbgetentities&ids={Uri.EscapeDataString(wikidataId)}&props=sitelinks&format=json";
                var wdJson = await GetWithUserAgentAsync(wdUrl, cts.Token);
                if (wdJson != null)
                {
                    using var doc = JsonDocument.Parse(wdJson);
                    if (doc.RootElement.TryGetProperty("entities", out var entities) &&
                        entities.TryGetProperty(wikidataId, out var entity) &&
                        entity.TryGetProperty("sitelinks", out var sitelinks))
                    {
                        if (sitelinks.TryGetProperty("ptwiki", out var pt))
                            ptTitle = GetString(pt, "title");
                        if (sitelinks.TryGetProperty("enwiki", out var en))
                            enTitle = GetString(en, "title");
                    }
                }
            }

            // Step 2: Controlled search fallback on en.wikipedia if Wikidata didn't yield an article
            if (string.IsNullOrWhiteSpace(ptTitle) && string.IsNullOrWhiteSpace(enTitle) && !string.IsNullOrWhiteSpace(episodeTitle))
            {
                var suffix = isMovie ? "film" : "episode";
                var searchQuery = $"\"{episodeTitle}\" \"{showName}\" {suffix}";
                var searchUrl = $"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={Uri.EscapeDataString(searchQuery)}&srlimit=3&format=json";
                var searchJson = await GetWithUserAgentAsync(searchUrl, cts.Token);
                if (searchJson != null)
                {
                    using var doc = JsonDocument.Parse(searchJson);
                    if (doc.RootElement.TryGetProperty("query", out var q) &&
                        q.TryGetProperty("search", out var results) &&
                        results.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var item in results.EnumerateArray())
                        {
                            var candidateTitle = GetString(item, "title");
                            if (candidateTitle.Contains(episodeTitle, StringComparison.OrdinalIgnoreCase) &&
                                !candidateTitle.StartsWith("List of ", StringComparison.OrdinalIgnoreCase))
                            {
                                enTitle = candidateTitle;
                                break;
                            }
                        }
                    }
                }
            }

            // Step 3: Extract Plot / Enredo section prioritizing user's active language
            var targets = preferPt
                ? new[] { ("pt", ptTitle, "Wikipedia (PT)"), ("en", enTitle, "Wikipedia (EN)") }
                : new[] { ("en", enTitle, "Wikipedia (EN)"), ("pt", ptTitle, "Wikipedia (PT)") };

            string? fallbackArticleUrl = null;
            foreach (var (wikiLang, title, label) in targets)
            {
                if (string.IsNullOrWhiteSpace(title)) continue;
                var articleUrl = $"https://{wikiLang}.wikipedia.org/wiki/{Uri.EscapeDataString(title.Replace(' ', '_'))}";
                fallbackArticleUrl ??= articleUrl;

                var plot = await ExtractWikipediaPlotSectionAsync(wikiLang, title, cts.Token);
                if (!string.IsNullOrWhiteSpace(plot))
                    return (plot, label, articleUrl);
            }

            if (fallbackArticleUrl != null)
                return (null, "Wikipedia", fallbackArticleUrl);

            return null;
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Wikipedia plot enrichment failed for {Show} - {Ep}", showName, episodeTitle);
            return null;
        }
    }

    private async Task<string?> ExtractWikipediaPlotSectionAsync(string wikiLang, string pageTitle, CancellationToken ct)
    {
        var sectionsUrl = $"https://{wikiLang}.wikipedia.org/w/api.php?action=parse&page={Uri.EscapeDataString(pageTitle)}&prop=sections&format=json";
        var sectionsJson = await GetWithUserAgentAsync(sectionsUrl, ct);
        if (sectionsJson == null) return null;

        string? sectionIndex = null;
        using (var doc = JsonDocument.Parse(sectionsJson))
        {
            if (doc.RootElement.TryGetProperty("parse", out var parse) &&
                parse.TryGetProperty("sections", out var sections) &&
                sections.ValueKind == JsonValueKind.Array)
            {
                foreach (var sec in sections.EnumerateArray())
                {
                    var line = GetString(sec, "line").Trim();
                    if (line.Equals("Plot", StringComparison.OrdinalIgnoreCase) ||
                        line.Equals("Enredo", StringComparison.OrdinalIgnoreCase) ||
                        line.Equals("Sinopse", StringComparison.OrdinalIgnoreCase) ||
                        line.Equals("Synopsis", StringComparison.OrdinalIgnoreCase) ||
                        line.Equals("Trama", StringComparison.OrdinalIgnoreCase) ||
                        line.Equals("Premise", StringComparison.OrdinalIgnoreCase) ||
                        line.Equals("Summary", StringComparison.OrdinalIgnoreCase))
                    {
                        sectionIndex = GetString(sec, "index");
                        break;
                    }
                }
            }
        }

        if (string.IsNullOrWhiteSpace(sectionIndex)) return null;

        var parseUrl = $"https://{wikiLang}.wikipedia.org/w/api.php?action=parse&page={Uri.EscapeDataString(pageTitle)}&section={sectionIndex}&prop=text&disableeditsection=1&format=json";
        var htmlJson = await GetWithUserAgentAsync(parseUrl, ct);
        if (htmlJson == null) return null;

        using var textDoc = JsonDocument.Parse(htmlJson);
        if (!textDoc.RootElement.TryGetProperty("parse", out var parseObj) ||
            !parseObj.TryGetProperty("text", out var textObj) ||
            !textObj.TryGetProperty("*", out var htmlEl))
        {
            return null;
        }

        var rawHtml = htmlEl.GetString() ?? "";
        return CleanWikipediaHtml(rawHtml);
    }

    private async Task<string?> FetchTvMazeSummaryAsync(string showName, int seasonNumber, int episodeNumber, CancellationToken ct)
    {
        if (seasonNumber <= 0) return null;
        try
        {
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(TimeSpan.FromSeconds(5));

            var showJson = await GetWithUserAgentAsync(
                $"https://api.tvmaze.com/singlesearch/shows?q={Uri.EscapeDataString(showName)}",
                cts.Token
            );
            if (showJson == null) return null;

            int tvMazeId;
            using (var doc = JsonDocument.Parse(showJson))
            {
                tvMazeId = GetInt(doc.RootElement, "id");
            }
            if (tvMazeId <= 0) return null;

            var epJson = await GetWithUserAgentAsync(
                $"https://api.tvmaze.com/shows/{tvMazeId}/episodebynumber?season={seasonNumber}&number={episodeNumber}",
                cts.Token
            );
            if (epJson == null) return null;

            using var epDoc = JsonDocument.Parse(epJson);
            var htmlSummary = GetString(epDoc.RootElement, "summary");
            return StripSimpleHtml(htmlSummary);
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "TVMaze fallback failed for {Show} S{S}E{E}", showName, seasonNumber, episodeNumber);
            return null;
        }
    }

    private async Task<string?> GetWithUserAgentAsync(string url, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Get, url);
        req.Headers.Add("User-Agent", "SeriesTracker/1.0 (https://github.com/SeriesTracker; media-tracker-bff)");
        req.Headers.Add("Accept", "application/json");
        using var res = await _httpClient.SendAsync(req, ct);
        if (!res.IsSuccessStatusCode) return null;
        return await res.Content.ReadAsStringAsync(ct);
    }

    private static string? CleanWikipediaHtml(string html)
    {
        if (string.IsNullOrWhiteSpace(html)) return null;

        // Extract only paragraph text to skip infoboxes, hats, headings, and tables
        var paragraphs = new List<string>();
        foreach (Match m in ParagraphRegex().Matches(html))
        {
            var inner = m.Groups[1].Value;
            inner = SupTagRegex().Replace(inner, "");
            inner = StyleScriptRegex().Replace(inner, "");
            inner = AnyHtmlTagRegex().Replace(inner, "");
            inner = WebUtility.HtmlDecode(inner);
            inner = CitationBracketRegex().Replace(inner, "");
            inner = MultiWhitespaceRegex().Replace(inner, " ").Trim();

            if (inner.StartsWith("Erro de citação:", StringComparison.OrdinalIgnoreCase) ||
                inner.StartsWith("Cite error:", StringComparison.OrdinalIgnoreCase) ||
                inner.Contains("Existem etiquetas <ref>", StringComparison.OrdinalIgnoreCase) ||
                inner.Contains("<references group=", StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            if (inner.Length >= 30)
                paragraphs.Add(inner);
        }

        if (!paragraphs.Any()) return null;
        var combined = string.Join("\n\n", paragraphs);
        return combined.Length > 3500 ? combined[..3500].TrimEnd() + "..." : combined;
    }

    private static string? StripSimpleHtml(string html)
    {
        if (string.IsNullOrWhiteSpace(html)) return null;
        var text = AnyHtmlTagRegex().Replace(html, " ");
        text = WebUtility.HtmlDecode(text);
        text = MultiWhitespaceRegex().Replace(text, " ").Trim();
        return string.IsNullOrWhiteSpace(text) ? null : text;
    }

    private static string GetString(JsonElement el, string prop)
    {
        return el.TryGetProperty(prop, out var v) && v.ValueKind == JsonValueKind.String
            ? v.GetString() ?? string.Empty
            : string.Empty;
    }

    private static int GetInt(JsonElement el, string prop)
    {
        return el.TryGetProperty(prop, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetInt32(out var i)
            ? i
            : 0;
    }

    private static double GetDouble(JsonElement el, string prop)
    {
        return el.TryGetProperty(prop, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetDouble(out var d)
            ? d
            : 0;
    }

    [GeneratedRegex("<p[^>]*>(.*?)</p>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex ParagraphRegex();

    [GeneratedRegex("<sup[^>]*>.*?</sup>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex SupTagRegex();

    [GeneratedRegex("<(script|style)[^>]*>.*?</\\1>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex StyleScriptRegex();

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex AnyHtmlTagRegex();

    [GeneratedRegex("\\[\\d+\\]|\\[citation needed\\]|\\[edit\\]", RegexOptions.IgnoreCase)]
    private static partial Regex CitationBracketRegex();

    [GeneratedRegex("\\s+")]
    private static partial Regex MultiWhitespaceRegex();
}
