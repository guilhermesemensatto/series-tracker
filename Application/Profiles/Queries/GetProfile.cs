using Application.Core;
using Application.Profiles.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Profiles.Queries;

public class GetProfile
{
    public class Query : IRequest<Result<UserProfile>>
    {
        public required string UserId { get; set; }
    }

    public class Handler(AppDbContext context)
        : IRequestHandler<Query, Result<UserProfile>>
    {
        public async Task<Result<UserProfile>> Handle(
            Query request,
            CancellationToken cancellationToken
        )
        {
            var profile = await context.Users
                .Where(x => x.Id == request.UserId)
                .Select(x => new UserProfile
                {
                    Id = x.Id,
                    DisplayName = x.DisplayName ?? string.Empty,
                    PublicHandle = x.PublicHandle,
                    EmailConfirmed = x.EmailConfirmed,
                    Bio = x.Bio,
                    ImageUrl = x.ImageUrl,
                })
                .SingleOrDefaultAsync(cancellationToken);

            return (profile != null)
                ? Result<UserProfile>.Success(profile)
                : Result<UserProfile>.Failure("Profile not found", 400);
        }
    }
}
