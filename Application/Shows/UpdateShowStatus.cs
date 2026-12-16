using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class UpdateShowStatus
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ShowId { get; set; }
        public string Status { get; set; } = string.Empty;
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

            if (!Enum.TryParse<UserShowStatus>(request.Status, ignoreCase: true, out var parsedStatus))
                return Result<Unit>.Failure("Invalid status value", 400);

            var userShow = await _context.UserShows
                .FirstOrDefaultAsync(x => x.AppUserId == user.Id && x.ShowId == request.ShowId, cancellationToken);

            if (userShow == null)
                return Result<Unit>.Failure("Show not found in your tracking list", 404);

            userShow.Status = parsedStatus;
            userShow.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);
            return Result<Unit>.Success(Unit.Value);
        }
    }
}
