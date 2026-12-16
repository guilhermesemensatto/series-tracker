using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class CheckInSeason
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ShowId { get; set; }
        public int SeasonNumber { get; set; }
        public string DateMode { get; set; } = "now"; // "now" | "airDate" | "custom" | "unknownPast"
        public string? CustomDate { get; set; }
        public bool UpdateExisting { get; set; } = false;
    }

    public class Handler : IRequestHandler<Command, Result<Unit>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<Unit>> Handle(Command request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var show = await _context.Shows
                .Include(s => s.Seasons)
                .ThenInclude(s => s.Episodes)
                .FirstOrDefaultAsync(s => s.Id == request.ShowId, cancellationToken);

            if (show == null) return Result<Unit>.Failure("Show not found", 404);

            var season = show.Seasons.FirstOrDefault(s => s.SeasonNumber == request.SeasonNumber);
            if (season == null) return Result<Unit>.Failure("Season not found", 404);

            var userShow = await _context.UserShows.FindAsync(user.Id, request.ShowId);
            if (userShow == null) return Result<Unit>.Failure("You must add the show to your list first", 400);

            var existingUserEpisodes = await _context.UserEpisodes
                .Where(ue => ue.AppUserId == user.Id && ue.Episode.SeasonId == season.Id)
                .ToListAsync(cancellationToken);

            var existingMap = existingUserEpisodes.ToDictionary(ue => ue.EpisodeId);
            var todayUtc = DateTime.UtcNow.Date;

            foreach (var ep in season.Episodes)
            {
                if (ep.AirDate.HasValue && ep.AirDate.Value.Date > todayUtc)
                    continue;

                var (watchedAt, excludeFromTimeline, dateSource) = CheckInEpisode.Handler.ResolveWatchDate(
                    request.DateMode,
                    request.CustomDate,
                    ep.AirDate ?? season.AirDate
                );

                if (existingMap.TryGetValue(ep.Id, out var existing))
                {
                    if (request.UpdateExisting)
                    {
                        existing.WatchedAt = watchedAt;
                        existing.ExcludeFromTimeline = excludeFromTimeline;
                        existing.DateSource = dateSource;
                    }
                }
                else
                {
                    _context.UserEpisodes.Add(new UserEpisode
                    {
                        AppUser = user,
                        EpisodeId = ep.Id,
                        WatchedAt = watchedAt,
                        ExcludeFromTimeline = excludeFromTimeline,
                        DateSource = dateSource
                    });
                }
            }

            await _context.SaveChangesAsync(cancellationToken);

            var regular = show.Seasons.Where(s => s.SeasonNumber > 0).SelectMany(s => s.Episodes).ToList();
            var primary = regular.Any() ? regular : show.Seasons.SelectMany(s => s.Episodes).ToList();
            var primaryIds = primary.Select(e => e.Id).ToHashSet();
            var totalWatched = await _context.UserEpisodes
                .CountAsync(ue => ue.AppUserId == user.Id && primaryIds.Contains(ue.EpisodeId), cancellationToken);

            if (primary.Count > 0 && totalWatched >= primary.Count)
            {
                userShow.Status = UserShowStatus.Completed;
                userShow.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync(cancellationToken);
            }
            else if (totalWatched > 0 && userShow.Status != UserShowStatus.Dropped)
            {
                userShow.Status = UserShowStatus.Watching;
                userShow.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync(cancellationToken);
            }

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
