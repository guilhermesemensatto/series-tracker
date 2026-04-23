using Application.Shows.TMDB;

namespace Application.Shows;

public class DashboardDto
{
    public List<TmdbShowDto> TrackedShows { get; set; } = new();
    public List<TimelineGroupDto> UpcomingTimeline { get; set; } = new();
    public List<EndedShowDto> RecentlyEnded { get; set; } = new();
}

public class TimelineGroupDto
{
    public string Period { get; set; } = string.Empty; // "THIS WEEK" or specific month
    public List<UpcomingEpisodeDto> Items { get; set; } = new();
}

public class UpcomingEpisodeDto
{
    public int Id { get; set; }
    public string Month { get; set; } = string.Empty;
    public string Day { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
}

public class EndedShowDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Cover { get; set; } = string.Empty;
    public string EndDate { get; set; } = string.Empty;
    public string Status { get; set; } = "Concluded";
}
