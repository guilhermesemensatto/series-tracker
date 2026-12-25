namespace Application.Shows;

public class DashboardDto
{
    public DashboardSummaryDto Summary { get; set; } = new();
    public List<TrackedShowDto> TrackedShows { get; set; } = new();
    public List<ContinueWatchingItemDto> ContinueWatching { get; set; } = new();
    public List<TimelineGroupDto> UpcomingTimeline { get; set; } = new();
    public List<ReturningShowDto> ReturningShows { get; set; } = new();
    public List<EndedShowDto> RecentlyEnded { get; set; } = new();
}

public class DashboardSummaryDto
{
    public int TotalTracked { get; set; }
    public int SeriesCount { get; set; }
    public int MoviesCount { get; set; }
    public int WatchingCount { get; set; }
    public int PlanToWatchCount { get; set; }
    public int CompletedCount { get; set; }
    public int PausedCount { get; set; }
    public int DroppedCount { get; set; }
    public int TotalWatchedEpisodes { get; set; }
    public int TotalWatchedMinutes { get; set; }
    public int CurrentStreakDays { get; set; }
}

public class TrackedShowDto
{
    public int Id { get; set; }
    public int TmdbId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
    public string BackdropPath { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty; // TMDB show status: Returning Series, Ended, Canceled, Released
    public string MediaType { get; set; } = "tv"; // "tv" | "movie"
    public string FirstAirDate { get; set; } = string.Empty;
    public List<string> Genres { get; set; } = new();
    public List<string> Networks { get; set; } = new();
    public string RunTime { get; set; } = string.Empty;

    public string UserStatus { get; set; } = "PlanToWatch";
    public bool IsFavorite { get; set; }
    public double? Rating { get; set; }

    public int WatchedEpisodes { get; set; }
    public int TotalEpisodes { get; set; }
    public int TotalSeasons { get; set; }
    public int WatchedMinutes { get; set; }
    public UpNextSummaryDto? UpNext { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class UpNextSummaryDto
{
    public int EpisodeId { get; set; }
    public int SeasonNumber { get; set; }
    public int EpisodeNumber { get; set; }
    public string Title { get; set; } = string.Empty;
    public string AirDate { get; set; } = string.Empty;
    public bool IsFuture { get; set; }
}

public class TimelineGroupDto
{
    public string Period { get; set; } = string.Empty; // "THIS_WEEK" | "UPCOMING"
    public List<UpcomingEpisodeDto> Items { get; set; } = new();
}

public class UpcomingEpisodeDto
{
    public int Id { get; set; }
    public int ShowId { get; set; }
    public string ShowName { get; set; } = string.Empty;
    public int SeasonNumber { get; set; }
    public int EpisodeNumber { get; set; }
    public string EpisodeTitle { get; set; } = string.Empty;
    public string AirDate { get; set; } = string.Empty; // ISO yyyy-MM-dd
    public string Month { get; set; } = string.Empty;
    public string Day { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
    public string MediaType { get; set; } = "tv";
}

public class EndedShowDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Cover { get; set; } = string.Empty;
    public string EndDate { get; set; } = string.Empty; // ISO yyyy-MM-dd
    public string Status { get; set; } = "Concluded";
    public string MediaType { get; set; } = "tv";
}

public class ReturningShowDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Cover { get; set; } = string.Empty;
    public string TmdbStatus { get; set; } = string.Empty; // Returning Series, In Production, Planned
    public string ProductionHint { get; set; } = string.Empty; // e.g. "S05 · TBA", "S02 · 2027", "In Production"
    public int TotalSeasons { get; set; }
    public int WatchedEpisodes { get; set; }
    public int TotalEpisodes { get; set; }
    public DateTime? LastSyncedAt { get; set; }
}

public class ContinueWatchingItemDto
{
    public int ShowId { get; set; }
    public string ShowName { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
    public string BackdropPath { get; set; } = string.Empty;
    public int EpisodeId { get; set; }
    public int SeasonNumber { get; set; }
    public int EpisodeNumber { get; set; }
    public string EpisodeTitle { get; set; } = string.Empty;
    public string StillPath { get; set; } = string.Empty;
    public int WatchedEpisodes { get; set; }
    public int TotalEpisodes { get; set; }
}
