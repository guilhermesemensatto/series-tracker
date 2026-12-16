using Application.Core;
using Application.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class GetEpisodeInsights
{
    public class Query : IRequest<Result<EpisodeInsightsDto>>
    {
        public int ShowId { get; set; }
        public int SeasonNumber { get; set; }
        public int EpisodeNumber { get; set; }
        public string Lang { get; set; } = "pt-BR";
    }

    public class Handler : IRequestHandler<Query, Result<EpisodeInsightsDto>>
    {
        private readonly AppDbContext _context;
        private readonly IEpisodeInsightsService _insightsService;

        public Handler(AppDbContext context, IEpisodeInsightsService insightsService)
        {
            _context = context;
            _insightsService = insightsService;
        }

        public async Task<Result<EpisodeInsightsDto>> Handle(Query request, CancellationToken cancellationToken)
        {
            var show = await _context.Shows
                .Include(s => s.Seasons)
                .ThenInclude(sec => sec.Episodes)
                .FirstOrDefaultAsync(s => s.Id == request.ShowId, cancellationToken);

            if (show == null)
                return Result<EpisodeInsightsDto>.Failure("Show not found", 404);

            var localEp = show.Seasons
                .FirstOrDefault(s => s.SeasonNumber == request.SeasonNumber)?
                .Episodes.FirstOrDefault(e => e.EpisodeNumber == request.EpisodeNumber);

            var insights = await _insightsService.GetEpisodeInsightsAsync(
                show.Id,
                show.Name,
                string.IsNullOrWhiteSpace(show.MediaType) ? "tv" : show.MediaType,
                request.SeasonNumber,
                request.EpisodeNumber,
                localEp?.Name ?? "",
                request.Lang,
                cancellationToken
            );

            if (insights == null)
                return Result<EpisodeInsightsDto>.Failure("Could not fetch episode insights from external sources", 404);

            if (string.IsNullOrWhiteSpace(insights.TmdbOverview) && localEp != null)
                insights.TmdbOverview = localEp.Overview;

            if (insights.Runtime <= 0 && localEp != null)
                insights.Runtime = localEp.Runtime;

            return Result<EpisodeInsightsDto>.Success(insights);
        }
    }
}
