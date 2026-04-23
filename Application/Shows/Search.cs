using Application.Core;
using Application.Interfaces;
using Application.Shows.TMDB;
using MediatR;

namespace Application.Shows;

public class Search
{
    public class Query : IRequest<Result<List<TmdbShowDto>>>
    {
        public string SearchTerm { get; set; } = string.Empty;
    }

    public class Handler : IRequestHandler<Query, Result<List<TmdbShowDto>>>
    {
        private readonly ITmdbAccessor _tmdbAccessor;

        public Handler(ITmdbAccessor tmdbAccessor)
        {
            _tmdbAccessor = tmdbAccessor;
        }

        public async Task<Result<List<TmdbShowDto>>> Handle(Query request, CancellationToken cancellationToken)
        {
            var results = await _tmdbAccessor.SearchShowsAsync(request.SearchTerm);
            
            if (results == null) 
                return Result<List<TmdbShowDto>>.Failure("Failed to search TMDB", 400);
                
            return Result<List<TmdbShowDto>>.Success(results);
        }
    }
}
