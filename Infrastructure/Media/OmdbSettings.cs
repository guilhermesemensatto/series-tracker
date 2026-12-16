namespace Infrastructure.Media;

public class OmdbSettings
{
    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://www.omdbapi.com/";
}
