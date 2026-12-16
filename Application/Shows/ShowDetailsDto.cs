namespace Application.Shows;

public class ShowDetailsDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
    public string BackdropPath { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string MediaType { get; set; } = "tv";
    public string FirstAirDate { get; set; } = string.Empty;
    public string Genres { get; set; } = string.Empty;
    public string Networks { get; set; } = string.Empty;
    public string RunTime { get; set; } = string.Empty;
    public int TotalEpisodes { get; set; }
    public int WatchedMinutes { get; set; }
    public string UserStatus { get; set; } = "PlanToWatch";
    public bool IsFavorite { get; set; }
    public double? Rating { get; set; }
    public int ShowNoteCount { get; set; }
    public WatchStateDto WatchState { get; set; } = new WatchStateDto();
    public List<SeasonDto> Seasons { get; set; } = new List<SeasonDto>();
}

public class WatchStateDto
{
    public int WatchedCount { get; set; }
    public UpNextDto? UpNext { get; set; }
}

public class UpNextDto
{
    public int Id { get; set; }
    public int Season { get; set; }
    public int Episode { get; set; }
    public string Title { get; set; } = string.Empty;
    public string StillPath { get; set; } = string.Empty;
    public string AirDate { get; set; } = string.Empty;
}

public class SeasonDto
{
    public int SeasonNumber { get; set; }
    public string Name { get; set; } = string.Empty;
    public int NoteCount { get; set; }
    public List<EpisodeDto> Episodes { get; set; } = new List<EpisodeDto>();
}

public class EpisodeDto
{
    public int Id { get; set; }
    public int EpisodeNumber { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string StillPath { get; set; } = string.Empty;
    public int Runtime { get; set; }
    public string AirDate { get; set; } = string.Empty;
    public bool Watched { get; set; }
    public string? WatchedAt { get; set; }
    public string? DateSource { get; set; }
    public bool ExcludeFromTimeline { get; set; }
    public int NoteCount { get; set; }
}
