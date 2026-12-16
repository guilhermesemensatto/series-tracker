using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class CheckInEpisode
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ShowId { get; set; }
        public int EpisodeId { get; set; }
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

            var existingCheckin = await _context.UserEpisodes.FindAsync(user.Id, request.EpisodeId);
            bool markedWatched;
            if (existingCheckin != null)
            {
                _context.UserEpisodes.Remove(existingCheckin);
                markedWatched = false;
            }
            else
            {
                var episode = new UserEpisode
                {
                    AppUser = user,
                    EpisodeId = request.EpisodeId,
                    WatchedAt = DateTime.UtcNow
                };

                _context.UserEpisodes.Add(episode);
                markedWatched = true;
            }

            await _context.SaveChangesAsync(cancellationToken);

            // Auto-sync user show status if user hasn't dropped it
            var userShow = await _context.UserShows
                .Include(us => us.Show)
                .ThenInclude(s => s.Seasons)
                .ThenInclude(sec => sec.Episodes)
                .FirstOrDefaultAsync(us => us.AppUserId == user.Id && us.ShowId == request.ShowId, cancellationToken);

            if (userShow != null && userShow.Status != UserShowStatus.Dropped)
            {
                var regular = userShow.Show.Seasons.Where(s => s.SeasonNumber > 0).SelectMany(s => s.Episodes).ToList();
                var primary = regular.Any() ? regular : userShow.Show.Seasons.SelectMany(s => s.Episodes).ToList();
                var primaryIds = primary.Select(e => e.Id).ToHashSet();

                var watchedCount = await _context.UserEpisodes
                    .CountAsync(ue => ue.AppUserId == user.Id && primaryIds.Contains(ue.EpisodeId), cancellationToken);

                if (primary.Count > 0 && watchedCount >= primary.Count)
                {
                    userShow.Status = UserShowStatus.Completed;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
                else if (markedWatched && (userShow.Status == UserShowStatus.PlanToWatch || userShow.Status == UserShowStatus.Paused || userShow.Status == UserShowStatus.Completed))
                {
                    userShow.Status = UserShowStatus.Watching;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
                else if (!markedWatched && watchedCount == 0 && userShow.Status == UserShowStatus.Completed)
                {
                    userShow.Status = UserShowStatus.PlanToWatch;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
                else if (!markedWatched && userShow.Status == UserShowStatus.Completed)
                {
                    userShow.Status = UserShowStatus.Watching;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }

                await _context.SaveChangesAsync(cancellationToken);
            }

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
