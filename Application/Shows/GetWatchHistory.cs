using Application.Core;
using Application.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class WatchHistoryDto
{
    public int ShowId { get; set; }
    public string ShowName { get; set; } = string.Empty;
    public int EpisodeId { get; set; }
    public string Title { get; set; } = string.Empty;
    public int SeasonNumber { get; set; }
    public int EpisodeNumber { get; set; }
    public string StillPath { get; set; } = string.Empty;
    public DateTime WatchedAt { get; set; }
}

public class GetWatchHistory
{
    public class Query : IRequest<Result<List<WatchHistoryDto>>>
    {
    }

    public class Handler : IRequestHandler<Query, Result<List<WatchHistoryDto>>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<List<WatchHistoryDto>>> Handle(Query request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var history = await _context.UserEpisodes
                .Include(ue => ue.Episode)
                .ThenInclude(e => e.Season)
                .ThenInclude(s => s.Show)
                .Where(ue => ue.AppUserId == user.Id)
                .OrderByDescending(ue => ue.WatchedAt)
                .Take(15)
                .Select(ue => new WatchHistoryDto
                {
                    ShowId = ue.Episode.Season.ShowId,
                    ShowName = ue.Episode.Season.Show.Name,
                    EpisodeId = ue.EpisodeId,
                    Title = ue.Episode.Name,
                    SeasonNumber = ue.Episode.Season.SeasonNumber,
                    EpisodeNumber = ue.Episode.EpisodeNumber,
                    StillPath = ue.Episode.StillPath,
                    WatchedAt = ue.WatchedAt
                })
                .ToListAsync(cancellationToken);

            return Result<List<WatchHistoryDto>>.Success(history);
        }
    }
}
