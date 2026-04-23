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
                .FirstOrDefaultAsync(s => s.Id == request.ShowId);

            if (show == null) return Result<Unit>.Failure("Show not found", 404);

            var season = show.Seasons.FirstOrDefault(s => s.SeasonNumber == request.SeasonNumber);
            if (season == null) return Result<Unit>.Failure("Season not found", 404);

            var userShow = await _context.UserShows.FindAsync(user.Id, request.ShowId);
            if (userShow == null) return Result<Unit>.Failure("You must add the show to your list first", 400);

            var existingUserEpisodes = await _context.UserEpisodes
                .Where(ue => ue.AppUserId == user.Id && ue.Episode.SeasonId == season.Id)
                .Select(ue => ue.EpisodeId)
                .ToListAsync();

            var episodesToMark = season.Episodes.Where(e => !existingUserEpisodes.Contains(e.Id)).ToList();

            foreach (var ep in episodesToMark)
            {
                _context.UserEpisodes.Add(new UserEpisode
                {
                    AppUser = user,
                    EpisodeId = ep.Id
                });
            }

            var result = await _context.SaveChangesAsync() > 0;
            
            // If there were no episodes to mark (already all marked), we consider it successful anyway
            if (!result && episodesToMark.Any()) return Result<Unit>.Failure("Failed to check in season", 400);

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
