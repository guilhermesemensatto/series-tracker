using Application.Discover;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

public class DiscoverController : BaseApiController
{
    [HttpGet("trending")]
    public async Task<IActionResult> Trending(
        [FromQuery] string window = "day",
        [FromQuery] string lang = "pt-BR")
    {
        return HandleResult(await Mediator.Send(new GetTrending.Query { Window = window, Lang = lang }));
    }

    [HttpGet("recommendations")]
    public async Task<IActionResult> Recommendations([FromQuery] string lang = "pt-BR")
    {
        return HandleResult(await Mediator.Send(new GetRecommendations.Query { Lang = lang }));
    }

    [HttpGet("news")]
    public async Task<IActionResult> News([FromQuery] string lang = "pt-BR")
    {
        return HandleResult(await Mediator.Send(new GetNews.Query { Lang = lang }));
    }
}
