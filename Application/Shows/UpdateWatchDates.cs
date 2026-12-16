using Application.Core;
using Application.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class UpdateWatchDates
{
    public class Command : IRequest<Result<int>>
    {
        public int ShowId { get; set; }
        public int? SeasonNumber { get; set; } // null => entire show
        public int? EpisodeId { get; set; } // set => single episode
        public string DateMode { get; set; } = "airDate"; // "now" | "airDate" | "custom" | "unknownPast"
        public string? CustomDate { get; set; }
    }

    public class Handler : IRequestHandler<Command, Result<int>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<int>> Handle(Command request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var query = _context.UserEpisodes
                .Include(ue => ue.Episode)
                .ThenInclude(e => e.Season)
                .Where(ue => ue.AppUserId == user.Id && ue.Episode.Season.ShowId == request.ShowId);

            if (request.EpisodeId.HasValue)
            {
                query = query.Where(ue => ue.EpisodeId == request.EpisodeId.Value);
            }
            else if (request.SeasonNumber.HasValue)
            {
                query = query.Where(ue => ue.Episode.Season.SeasonNumber == request.SeasonNumber.Value);
            }

            var items = await query.ToListAsync(cancellationToken);
            if (!items.Any())
                return Result<int>.Success(0);

            foreach (var ue in items)
            {
                var (watchedAt, excludeFromTimeline, dateSource) = CheckInEpisode.Handler.ResolveWatchDate(
                    request.DateMode,
                    request.CustomDate,
                    ue.Episode.AirDate ?? ue.Episode.Season.AirDate
                );

                ue.WatchedAt = watchedAt;
                ue.ExcludeFromTimeline = excludeFromTimeline;
                ue.DateSource = dateSource;
            }

            await _context.SaveChangesAsync(cancellationToken);
            return Result<int>.Success(items.Count);
        }
    }
}
