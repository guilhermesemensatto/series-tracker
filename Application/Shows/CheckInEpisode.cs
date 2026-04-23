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
            if (existingCheckin != null)
            {
                _context.UserEpisodes.Remove(existingCheckin);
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
            }

            var result = await _context.SaveChangesAsync() > 0;
            if (!result) return Result<Unit>.Failure("Failed to toggle episode status", 400);

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
