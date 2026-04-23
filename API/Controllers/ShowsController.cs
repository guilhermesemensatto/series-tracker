using Application.Shows;
using Application.Shows.TMDB;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

public class ShowsController : BaseApiController
{
    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string query)
    {
        return HandleResult(await Mediator.Send(new Search.Query { SearchTerm = query }));
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        return HandleResult(await Mediator.Send(new GetDashboard.Query()));
    }

    [HttpGet("details/{id}")]
    public async Task<IActionResult> GetShowDetails(int id)
    {
        return HandleResult(await Mediator.Send(new GetShowDetails.Query { Id = id }));
    }

    [HttpPost("{id}")]
    public async Task<IActionResult> AddUserShow(int id)
    {
        return HandleResult(await Mediator.Send(new AddUserShow.Command { ShowId = id }));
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
