namespace Application.Shows;

public class EpisodeInsightsDto
{
    public int ShowId { get; set; }
    public string ShowName { get; set; } = string.Empty;
    public string MediaType { get; set; } = "tv";
    public int SeasonNumber { get; set; }
    public int EpisodeNumber { get; set; }
    public string Name { get; set; } = string.Empty;
    public string AirDate { get; set; } = string.Empty;
    public int Runtime { get; set; }

    public string TmdbOverview { get; set; } = string.Empty;
    public double TmdbRating { get; set; }
    public int TmdbVoteCount { get; set; }

    public string? ImdbId { get; set; }
    public string? ImdbUrl { get; set; }
    public string? ImdbRating { get; set; }
    public string? ImdbVotes { get; set; }
    public bool OmdbConfigured { get; set; }

    public string? DetailedPlot { get; set; }
    public string? DetailedPlotSource { get; set; }
    public string? WikipediaUrl { get; set; }

    public List<string> Directors { get; set; } = new();
    public List<string> Writers { get; set; } = new();
    public List<EpisodePersonDto> GuestStars { get; set; } = new();
    public List<string> Stills { get; set; } = new();
    public List<EpisodeVideoDto> Videos { get; set; } = new();
}

public class EpisodePersonDto
{
    public string Name { get; set; } = string.Empty;
    public string Character { get; set; } = string.Empty;
    public string ProfilePath { get; set; } = string.Empty;
}

public class EpisodeVideoDto
{
    public string Name { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public string Key { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
}
