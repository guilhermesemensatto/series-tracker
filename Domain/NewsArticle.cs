namespace Domain;

/// <summary>
/// Legally attributed RSS news headline & short snippet (never full-text republication).
/// </summary>
public class NewsArticle
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string TitleHash { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Snippet { get; set; } = string.Empty;
    public string Publisher { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public string Language { get; set; } = "pt-BR"; // "pt-BR" | "en"
    public int? ShowId { get; set; }
    public Show? Show { get; set; }
    public string? ShowName { get; set; }
    public string Category { get; set; } = "trending"; // "library" | "trending"
    public DateTime PublishedAt { get; set; } = DateTime.UtcNow;
    public DateTime FetchedAt { get; set; } = DateTime.UtcNow;
}
