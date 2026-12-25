namespace Application.Discover;

public class DiscoverItemDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string Year { get; set; } = string.Empty;
    public string MediaType { get; set; } = "tv"; // "tv" | "movie"
    public string PosterUrl { get; set; } = string.Empty;
    public string BackdropUrl { get; set; } = string.Empty;
    public double VoteAverage { get; set; }
    public int VoteCount { get; set; }
    public bool IsTracked { get; set; }
    public string? ReasonType { get; set; } // "similar" | "genre" | "acclaimed"
    public string? ReasonParam { get; set; } // e.g., "Breaking Bad" or "Drama"
}

public class DiscoverTrendingDto
{
    public string Window { get; set; } = "day";
    public DateTime? UpdatedAt { get; set; }
    public List<DiscoverItemDto> Items { get; set; } = [];
}

public class DiscoverRecommendationsDto
{
    public List<string> TopGenres { get; set; } = [];
    public List<string> SeedShows { get; set; } = [];
    public List<DiscoverItemDto> Items { get; set; } = [];
}

public class NewsItemDto
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Snippet { get; set; } = string.Empty;
    public string Publisher { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public DateTime PublishedAt { get; set; }
    public int? ShowId { get; set; }
    public string? ShowName { get; set; }
    public string Category { get; set; } = "trending"; // "library" | "trending"
}

public class DiscoverNewsDto
{
    public List<NewsItemDto> LibraryNews { get; set; } = [];
    public List<NewsItemDto> TrendingNews { get; set; } = [];
    public DateTime? LastUpdated { get; set; }
}
