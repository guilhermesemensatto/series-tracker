using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class AddUserShow
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ExternalShowId { get; set; }
    }

    public class Handler : IRequestHandler<Command, Result<Unit>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;
        private readonly ITmdbAccessor _tmdbAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor, ITmdbAccessor tmdbAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
            _tmdbAccessor = tmdbAccessor;
        }

        public async Task<Result<Unit>> Handle(Command request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var existingShow = await _context.UserShows.FindAsync(user.Id, request.ExternalShowId);
            if (existingShow != null) 
                return Result<Unit>.Failure("You are already tracking this show", 400);

            var tmdbShow = await _tmdbAccessor.GetShowDetailsAsync(request.ExternalShowId);
            if (tmdbShow == null)
                return Result<Unit>.Failure("Show not found in TMDB", 404);

            var userShow = new UserShow
            {
                AppUser = user,
                ExternalShowId = request.ExternalShowId,
                Status = UserShowStatus.PlanToWatch
            };

            _context.UserShows.Add(userShow);

            var result = await _context.SaveChangesAsync() > 0;
            if (!result) return Result<Unit>.Failure("Failed to add show tracking", 400);

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
