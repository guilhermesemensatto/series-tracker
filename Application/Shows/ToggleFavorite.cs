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
        public int ShowId { get; set; }
        /// <summary>
        /// When null, toggles the current value. When specified, sets favorite idempotently.
        /// </summary>
        public bool? DesiredFavorite { get; set; }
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
                .FirstOrDefaultAsync(x => x.AppUserId == user.Id && x.ShowId == request.ShowId, cancellationToken);

            if (userShow == null) return Result<Unit>.Failure("Show not found in your tracking list.", 404);

            var nextFavorite = request.DesiredFavorite ?? !userShow.IsFavorite;
            if (userShow.IsFavorite == nextFavorite)
                return Result<Unit>.Success(Unit.Value);

            userShow.IsFavorite = nextFavorite;
            userShow.UpdatedAt = DateTime.UtcNow;

            var result = await _context.SaveChangesAsync(cancellationToken) > 0;

            if (!result) return Result<Unit>.Failure("Failed to update favorite status.", 400);

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
