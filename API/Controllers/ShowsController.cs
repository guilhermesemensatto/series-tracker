using Application.Shows;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

public class UpdateStatusDto
{
    public string Status { get; set; } = string.Empty;
}

public class UpdateRatingDto
{
    public double? Rating { get; set; }
}

public class CheckInOptionsDto
{
    public string DateMode { get; set; } = "now"; // "now" | "airDate" | "custom" | "unknownPast"
    public string? CustomDate { get; set; }
    public bool UpdateOnly { get; set; } = false;
    public bool UpdateExisting { get; set; } = false;
}

public class UpdateWatchDatesDto
{
    public int? SeasonNumber { get; set; }
    public int? EpisodeId { get; set; }
    public string DateMode { get; set; } = "airDate";
    public string? CustomDate { get; set; }
}

public class ShowsController : BaseApiController
{
    [AllowAnonymous]
    [HttpGet("showcase")]
    public async Task<IActionResult> Showcase([FromQuery] string lang = "pt-BR")
    {
        return HandleResult(await Mediator.Send(new GetShowcase.Query { Lang = lang }));
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string query, [FromQuery] string type = "all")
    {
        return HandleResult(await Mediator.Send(new Search.Query { SearchTerm = query, MediaType = type }));
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        return HandleResult(await Mediator.Send(new GetDashboard.Query()));
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory()
    {
        return HandleResult(await Mediator.Send(new GetWatchHistory.Query()));
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        return HandleResult(await Mediator.Send(new GetShowStats.Query()));
    }

    [HttpGet("details/{id}")]
    public async Task<IActionResult> GetShowDetails(int id)
    {
        return HandleResult(await Mediator.Send(new GetShowDetails.Query { Id = id }));
    }

    [HttpGet("{showId}/seasons/{seasonNumber}/episodes/{episodeNumber}/insights")]
    public async Task<IActionResult> GetEpisodeInsights(
        int showId,
        int seasonNumber,
        int episodeNumber,
        [FromQuery] string lang = "pt-BR"
    )
    {
        return HandleResult(await Mediator.Send(new GetEpisodeInsights.Query
        {
            ShowId = showId,
            SeasonNumber = seasonNumber,
            EpisodeNumber = episodeNumber,
            Lang = lang
        }));
    }

    [HttpPost("{id}")]
    public async Task<IActionResult> AddUserShow(int id, [FromQuery] string mediaType = "tv")
    {
        return HandleResult(await Mediator.Send(new AddUserShow.Command { ShowId = id, MediaType = mediaType }));
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusDto body)
    {
        return HandleResult(await Mediator.Send(new UpdateShowStatus.Command { ShowId = id, Status = body.Status }));
    }

    [HttpPut("{id}/rating")]
    public async Task<IActionResult> UpdateRating(int id, [FromBody] UpdateRatingDto body)
    {
        return HandleResult(await Mediator.Send(new UpdateShowRating.Command { ShowId = id, Rating = body.Rating }));
    }

    [HttpPut("{showId}/watch-dates")]
    public async Task<IActionResult> UpdateWatchDates(int showId, [FromBody] UpdateWatchDatesDto body)
    {
        return HandleResult(await Mediator.Send(new UpdateWatchDates.Command
        {
            ShowId = showId,
            SeasonNumber = body.SeasonNumber,
            EpisodeId = body.EpisodeId,
            DateMode = body.DateMode,
            CustomDate = body.CustomDate
        }));
    }

    [HttpPost("{showId}/episodes/{episodeId}/checkin")]
    public async Task<IActionResult> CheckInEpisode(int showId, int episodeId, [FromBody] CheckInOptionsDto? body = null)
    {
        return HandleResult(await Mediator.Send(new CheckInEpisode.Command
        {
            ShowId = showId,
            EpisodeId = episodeId,
            DateMode = body?.DateMode ?? "now",
            CustomDate = body?.CustomDate,
            UpdateOnly = body?.UpdateOnly ?? false
        }));
    }

    [HttpPost("{showId}/seasons/{seasonNumber}/checkin")]
    public async Task<IActionResult> CheckInSeason(int showId, int seasonNumber, [FromBody] CheckInOptionsDto? body = null)
    {
        return HandleResult(await Mediator.Send(new CheckInSeason.Command
        {
            ShowId = showId,
            SeasonNumber = seasonNumber,
            DateMode = body?.DateMode ?? "now",
            CustomDate = body?.CustomDate,
            UpdateExisting = body?.UpdateExisting ?? false
        }));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> RemoveUserShow(int id)
    {
        return HandleResult(await Mediator.Send(new RemoveUserShow.Command { ShowId = id }));
    }

    [HttpPost("{id}/favorite")]
    public async Task<IActionResult> ToggleFavorite(int id)
    {
        return HandleResult(await Mediator.Send(new ToggleFavorite.Command { ShowId = id }));
    }
}
