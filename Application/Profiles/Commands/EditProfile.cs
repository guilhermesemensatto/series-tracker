using Application.Core;
using Application.Interfaces;
using Application.Profiles.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Profiles.Commands;

public class EditProfile
{
    public class Command : IRequest<Result<Unit>>
    {
        public required EditProfileDto EditProfileDto;
    }

    public class Handler(IUserAccessor userAccessor, AppDbContext context)
        : IRequestHandler<Command, Result<Unit>>
    {
        public async Task<Result<Unit>> Handle(Command request, CancellationToken cancellationToken)
        {
            var user = await userAccessor.GetUserAsync();
            var dto = request.EditProfileDto;

            user.DisplayName = dto.DisplayName.Trim();
            user.Bio = dto.Bio;

            if (!string.IsNullOrWhiteSpace(dto.PublicHandle))
            {
                var normalized = AnonymousHandleGenerator.Normalize(dto.PublicHandle);
                if (!AnonymousHandleGenerator.IsValid(normalized))
                    return Result<Unit>.Failure("Handle must be 3-24 lowercase letters, numbers, or underscores.", 400);

                if (!string.Equals(user.PublicHandle, normalized, StringComparison.OrdinalIgnoreCase))
                {
                    var taken = await context.Users.AnyAsync(
                        u => u.Id != user.Id && u.PublicHandle == normalized,
                        cancellationToken
                    );
                    if (taken)
                        return Result<Unit>.Failure("This anonymous handle is already in use.", 400);

                    user.PublicHandle = normalized;
                }
            }

            await context.SaveChangesAsync(cancellationToken);
            return Result<Unit>.Success(Unit.Value);
        }
    }
}
