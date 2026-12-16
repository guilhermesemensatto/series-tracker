using Application.Core;
using Application.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class UpdateShowRating
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ShowId { get; set; }
        public double? Rating { get; set; }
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

            if (request.Rating.HasValue && (request.Rating.Value < 0.5 || request.Rating.Value > 5.0))
                return Result<Unit>.Failure("Rating must be between 0.5 and 5.0", 400);

            var userShow = await _context.UserShows
                .FirstOrDefaultAsync(x => x.AppUserId == user.Id && x.ShowId == request.ShowId, cancellationToken);

            if (userShow == null)
                return Result<Unit>.Failure("Show not found in your tracking list", 404);

            userShow.Rating = request.Rating;
            userShow.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);
            return Result<Unit>.Success(Unit.Value);
        }
    }
}
