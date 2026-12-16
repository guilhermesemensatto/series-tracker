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
        public string MediaType { get; set; } = "all"; // "all" | "tv" | "movie"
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
            if (string.IsNullOrWhiteSpace(request.SearchTerm))
                return Result<List<TmdbShowDto>>.Success([]);

            var normalizedType = (request.MediaType ?? "all").Trim().ToLowerInvariant();

            if (normalizedType == "tv")
            {
                var tvResults = await _tmdbAccessor.SearchShowsAsync(request.SearchTerm);
                if (tvResults == null)
                    return Result<List<TmdbShowDto>>.Failure("Failed to search TMDB", 400);
                return Result<List<TmdbShowDto>>.Success(tvResults);
            }

            if (normalizedType == "movie")
            {
                var movieResults = await _tmdbAccessor.SearchMoviesAsync(request.SearchTerm);
                if (movieResults == null)
                    return Result<List<TmdbShowDto>>.Failure("Failed to search TMDB", 400);
                return Result<List<TmdbShowDto>>.Success(movieResults);
            }

            var tvTask = _tmdbAccessor.SearchShowsAsync(request.SearchTerm);
            var movieTask = _tmdbAccessor.SearchMoviesAsync(request.SearchTerm);
            await Task.WhenAll(tvTask, movieTask);

            var tv = tvTask.Result ?? [];
            var movies = movieTask.Result ?? [];

            if (tvTask.Result == null && movieTask.Result == null)
                return Result<List<TmdbShowDto>>.Failure("Failed to search TMDB", 400);

            var combined = new List<TmdbShowDto>();
            var maxCount = Math.Max(tv.Count, movies.Count);
            for (int i = 0; i < maxCount && combined.Count < 16; i++)
            {
                if (i < tv.Count) combined.Add(tv[i]);
                if (i < movies.Count) combined.Add(movies[i]);
            }

            return Result<List<TmdbShowDto>>.Success(combined);
        }
    }
}
