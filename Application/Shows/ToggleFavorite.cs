using Application.Core;
using Application.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class ToggleFavorite
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ExternalShowId { get; set; }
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

            var userShow = await _context.UserShows
                .FirstOrDefaultAsync(x => x.AppUserId == user.Id && x.ExternalShowId == request.ExternalShowId);

            if (userShow == null) return Result<Unit>.Failure("Show not found in your tracking list.", 404);

            userShow.IsFavorite = !userShow.IsFavorite;

            var result = await _context.SaveChangesAsync() > 0;

            if (!result) return Result<Unit>.Failure("Failed to toggle favorite status.", 400);

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
