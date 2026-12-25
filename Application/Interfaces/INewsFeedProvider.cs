namespace Application.Interfaces;

public class RawNewsItem
{
    public string TitleHash { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Snippet { get; set; } = string.Empty;
    public string Publisher { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public string Language { get; set; } = "pt-BR";
    public int? ShowId { get; set; }
    public string? ShowName { get; set; }
    public string Category { get; set; } = "trending";
    public DateTime PublishedAt { get; set; } = DateTime.UtcNow;
}

public interface INewsFeedProvider
{
    Task<List<RawNewsItem>> FetchGeneralEntertainmentNewsAsync(string lang, CancellationToken ct = default);
    Task<List<RawNewsItem>> FetchShowNewsAsync(int showId, string showName, string lang, CancellationToken ct = default);
}
