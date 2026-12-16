using Application.Shows;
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

public class ShowsController : BaseApiController
{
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

    [HttpPost("{showId}/episodes/{episodeId}/checkin")]
    public async Task<IActionResult> CheckInEpisode(int showId, int episodeId)
    {
        return HandleResult(await Mediator.Send(new CheckInEpisode.Command { ShowId = showId, EpisodeId = episodeId }));
    }

    [HttpPost("{showId}/seasons/{seasonNumber}/checkin")]
    public async Task<IActionResult> CheckInSeason(int showId, int seasonNumber)
    {
        return HandleResult(await Mediator.Send(new CheckInSeason.Command { ShowId = showId, SeasonNumber = seasonNumber }));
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
