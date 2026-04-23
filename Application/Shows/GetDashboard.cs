using Application.Core;
using Application.Interfaces;
using Application.Shows.TMDB;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class GetDashboard
{
    public class Query : IRequest<Result<List<TmdbShowDto>>>
    {
    }

    public class Handler : IRequestHandler<Query, Result<List<TmdbShowDto>>>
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

        public async Task<Result<List<TmdbShowDto>>> Handle(Query request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var trackedShows = await _context.UserShows
                .Where(x => x.AppUserId == user.Id)
                .ToListAsync();

            var result = new List<TmdbShowDto>();

            // For MVP: Fetching directly from TMDB one by one. In production, consider caching logic.
            foreach (var show in trackedShows)
            {
                var details = await _tmdbAccessor.GetShowDetailsAsync(show.ExternalShowId);
                if (details != null)
                {
                    details.IsFavorite = show.IsFavorite;
                    result.Add(details);
                }
            }

            return Result<List<TmdbShowDto>>.Success(result);
        }
    }
}
