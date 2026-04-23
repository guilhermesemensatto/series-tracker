namespace Application.Shows.TMDB;

public class TmdbShowDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string PosterPath { get; set; } = string.Empty;
    public string FirstAirDate { get; set; } = string.Empty;
}

public class TmdbSearchResponse
{
    public List<TmdbShowDto> Results { get; set; } = [];
}
