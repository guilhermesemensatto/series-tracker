using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Persistence;

namespace API.Controllers;

[AllowAnonymous]
public class HealthController(AppDbContext context, IConfiguration configuration) : BaseApiController
{
    [HttpGet]
    public async Task<ActionResult> Get(CancellationToken cancellationToken)
    {
        var provider = configuration["Database:Provider"] ?? "Sqlite";
        var canConnect = await context.Database.CanConnectAsync(cancellationToken);

        if (!canConnect)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                status = "unhealthy",
                provider,
                utcTime = DateTime.UtcNow,
            });
        }

        return Ok(new
        {
            status = "healthy",
            provider,
            utcTime = DateTime.UtcNow,
        });
    }
}
