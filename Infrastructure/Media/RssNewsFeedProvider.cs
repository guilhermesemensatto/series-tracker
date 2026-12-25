using System.Globalization;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace Infrastructure.Media;

/// <summary>
/// Legally compliant RSS headline & short teaser aggregator (never republishes full articles).
/// Always preserves original publisher attribution and outbound canonical URL.
/// </summary>
public partial class RssNewsFeedProvider : INewsFeedProvider
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<RssNewsFeedProvider> _logger;

    public RssNewsFeedProvider(HttpClient httpClient, ILogger<RssNewsFeedProvider> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("SeriesTracker-RSS/1.0 (+https://github.com/guilhermesemensatto/series-tracker)");
        _httpClient.DefaultRequestHeaders.Accept.ParseAdd("application/rss+xml, application/xml, text/xml;q=0.9");
    }

    public async Task<List<RawNewsItem>> FetchGeneralEntertainmentNewsAsync(string lang, CancellationToken ct = default)
    {
        var isEn = lang.StartsWith("en", StringComparison.OrdinalIgnoreCase);
        var normalizedLang = isEn ? "en" : "pt-BR";

        var feeds = isEn
            ? new (string Url, string DefaultPublisher)[]
            {
                ("https://variety.com/v/tv/feed/", "Variety"),
                ("https://deadline.com/v/tv/feed/", "Deadline"),
                ("https://news.google.com/rss/search?q=(TV+series+OR+streaming+OR+movies)+renewed+OR+premiere+OR+trailer+when:4d&hl=en-US&gl=US&ceid=US:en", "Google News"),
            }
            : new (string Url, string DefaultPublisher)[]
            {
                ("https://news.google.com/rss/search?q=(site:omelete.com.br+OR+site:adorocinema.com)+(s%C3%A9rie+OR+temporada+OR+filme)+when:5d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "Entretenimento"),
                ("https://news.google.com/rss/search?q=(s%C3%A9ries+OR+streaming)+(Netflix+OR+HBO+OR+%22Apple+TV%22+OR+%22Prime+Video%22)+(estreia+OR+renovada+OR+temporada)+when:4d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "Entretenimento"),
            };

        var results = new List<RawNewsItem>();
        foreach (var (url, defaultPub) in feeds)
        {
            var items = await FetchRssFeedAsync(url, defaultPub, normalizedLang, showId: null, showName: null, category: "trending", maxItems: 8, ct);
            results.AddRange(items);
        }

        return Deduplicate(results).Take(14).ToList();
    }

    public async Task<List<RawNewsItem>> FetchShowNewsAsync(int showId, string showName, string lang, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(showName)) return [];

        var isEn = lang.StartsWith("en", StringComparison.OrdinalIgnoreCase);
        var normalizedLang = isEn ? "en" : "pt-BR";

        var query = isEn
            ? $"\"{showName}\" (series OR season OR premiere OR renewed OR trailer) when:45d"
            : $"\"{showName}\" (série OR temporada OR estreia OR renovada OR trailer) when:45d";

        var url = isEn
            ? $"https://news.google.com/rss/search?q={Uri.EscapeDataString(query)}&hl=en-US&gl=US&ceid=US:en"
            : $"https://news.google.com/rss/search?q={Uri.EscapeDataString(query)}&hl=pt-BR&gl=BR&ceid=BR:pt-419";

        var items = await FetchRssFeedAsync(url, "News", normalizedLang, showId, showName, category: "library", maxItems: 4, ct);
        return Deduplicate(items);
    }

    private async Task<List<RawNewsItem>> FetchRssFeedAsync(
        string url,
        string defaultPublisher,
        string lang,
        int? showId,
        string? showName,
        string category,
        int maxItems,
        CancellationToken ct)
    {
        try
        {
            using var response = await _httpClient.GetAsync(url, ct);
            if (!response.IsSuccessStatusCode) return [];

            var xmlText = await response.Content.ReadAsStringAsync(ct);
            if (string.IsNullOrWhiteSpace(xmlText)) return [];

            var doc = XDocument.Parse(xmlText);
            var rssItems = doc.Descendants("item").Take(maxItems * 2);

            var list = new List<RawNewsItem>();
            foreach (var item in rssItems)
            {
                var rawTitle = item.Element("title")?.Value?.Trim();
                var link = item.Element("link")?.Value?.Trim();
                if (string.IsNullOrWhiteSpace(rawTitle) || string.IsNullOrWhiteSpace(link)) continue;
                if (!Uri.TryCreate(link, UriKind.Absolute, out var uri) ||
                    (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
                    continue;

                var publisher = item.Element("source")?.Value?.Trim();
                var title = CleanGoogleNewsTitle(WebUtility.HtmlDecode(rawTitle), ref publisher);
                if (string.IsNullOrWhiteSpace(publisher)) publisher = defaultPublisher;
                if (title.Length < 14) continue;

                var rawDesc = item.Element("description")?.Value ?? string.Empty;
                var snippet = BuildCleanSnippet(rawDesc, title);

                var pubDateStr = item.Element("pubDate")?.Value;
                var publishedAt = ParseRssDate(pubDateStr);

                // Extract optional RSS media thumbnail if present
                string? imageUrl = item.Elements()
                    .FirstOrDefault(e => e.Name.LocalName is "thumbnail" or "content" && e.Attribute("url") != null)
                    ?.Attribute("url")?.Value;

                list.Add(new RawNewsItem
                {
                    TitleHash = ComputeTitleHash(title),
                    Title = Truncate(title, 280),
                    Snippet = Truncate(snippet, 220),
                    Publisher = Truncate(publisher, 110),
                    Url = Truncate(link, 980),
                    ImageUrl = imageUrl != null && imageUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
                        ? Truncate(imageUrl, 980)
                        : null,
                    Language = lang,
                    ShowId = showId,
                    ShowName = showName,
                    Category = category,
                    PublishedAt = publishedAt
                });

                if (list.Count >= maxItems) break;
            }

            return list;
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "RSS feed fetch failed softly for {Url}", url);
            return [];
        }
    }

    private static string CleanGoogleNewsTitle(string decodedTitle, ref string? publisher)
    {
        var dashIdx = decodedTitle.LastIndexOf(" - ", StringComparison.Ordinal);
        if (dashIdx > 18 && dashIdx < decodedTitle.Length - 3)
        {
            var trailingPub = decodedTitle[(dashIdx + 3)..].Trim();
            if (trailingPub.Length is >= 2 and <= 45)
            {
                if (string.IsNullOrWhiteSpace(publisher))
                    publisher = trailingPub;
                return decodedTitle[..dashIdx].Trim();
            }
        }
        return decodedTitle.Trim();
    }

    private static string BuildCleanSnippet(string rawHtml, string title)
    {
        if (string.IsNullOrWhiteSpace(rawHtml)) return string.Empty;
        var decoded = WebUtility.HtmlDecode(rawHtml);
        var noTags = HtmlTagRegex().Replace(decoded, " ");
        var collapsed = WhitespaceRegex().Replace(noTags, " ").Trim();

        // Google News RSS descriptions often just echo the title + publisher
        if (collapsed.StartsWith(title, StringComparison.OrdinalIgnoreCase))
            return string.Empty;

        return collapsed.Length <= 180 ? collapsed : collapsed[..177].TrimEnd() + "...";
    }

    private static DateTime ParseRssDate(string? raw)
    {
        if (!string.IsNullOrWhiteSpace(raw) &&
            DateTimeOffset.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var dto))
        {
            return dto.UtcDateTime;
        }
        return DateTime.UtcNow;
    }

    private static string ComputeTitleHash(string title)
    {
        var normalized = new string(title.ToLowerInvariant().Where(char.IsLetterOrDigit).ToArray());
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(normalized));
        return Convert.ToHexString(bytes)[..32];
    }

    private static List<RawNewsItem> Deduplicate(List<RawNewsItem> items)
    {
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var unique = new List<RawNewsItem>();
        foreach (var item in items.OrderByDescending(i => i.PublishedAt))
        {
            if (seen.Add(item.TitleHash))
                unique.Add(item);
        }
        return unique;
    }

    private static string Truncate(string value, int maxLen) =>
        value.Length <= maxLen ? value : value[..maxLen];

    [GeneratedRegex("<.*?>", RegexOptions.Singleline)]
    private static partial Regex HtmlTagRegex();

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();
}
