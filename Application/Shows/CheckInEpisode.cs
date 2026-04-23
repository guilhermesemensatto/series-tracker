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
        public int ExternalShowId { get; set; }
        public int ExternalEpisodeId { get; set; }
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

            var existingCheckin = await _context.UserEpisodes.FindAsync(user.Id, request.ExternalShowId, request.ExternalEpisodeId);
            if (existingCheckin != null)
                return Result<Unit>.Failure("Episode already checked in", 400);

            var episode = new UserEpisode
            {
                AppUser = user,
                ExternalShowId = request.ExternalShowId,
                ExternalEpisodeId = request.ExternalEpisodeId,
                WatchedAt = DateTime.UtcNow
            };

            _context.UserEpisodes.Add(episode);

            var result = await _context.SaveChangesAsync() > 0;
            if (!result) return Result<Unit>.Failure("Failed to check in episode", 400);

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
