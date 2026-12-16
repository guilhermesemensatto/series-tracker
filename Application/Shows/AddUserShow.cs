using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class AddUserShow
{
    public const int MovieIdOffset = 1_000_000_000;

    public class Command : IRequest<Result<Unit>>
    {
        public int ShowId { get; set; }
        public string MediaType { get; set; } = "tv";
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

            var isMovie = string.Equals(request.MediaType, "movie", StringComparison.OrdinalIgnoreCase);
            var rawTmdbId = isMovie && request.ShowId >= MovieIdOffset ? request.ShowId - MovieIdOffset : request.ShowId;
            var internalShowId = isMovie ? MovieIdOffset + rawTmdbId : request.ShowId;

            var existingShow = await _context.UserShows.FindAsync(user.Id, internalShowId);
            if (existingShow != null)
                return Result<Unit>.Failure("You are already tracking this title", 400);

            var localShow = await _context.Shows.FirstOrDefaultAsync(s => s.Id == internalShowId, cancellationToken);

            if (localShow == null)
            {
                if (isMovie)
                {
                    var tmdbMovie = await _tmdbAccessor.GetMovieDetailsAsync(rawTmdbId);
                    if (tmdbMovie == null)
                        return Result<Unit>.Failure("Movie not found in TMDB", 404);

                    var releaseDate = TryParseDate(tmdbMovie.FirstAirDate);
                    var runtimeMinutes = tmdbMovie.EpisodeRunTime?.FirstOrDefault() ?? 0;

                    localShow = new Show
                    {
                        Id = internalShowId,
                        Name = tmdbMovie.Name ?? "",
                        Overview = tmdbMovie.Overview ?? "",
                        PosterPath = tmdbMovie.PosterPath ?? "",
                        BackdropPath = tmdbMovie.BackdropPath ?? "",
                        Status = string.IsNullOrWhiteSpace(tmdbMovie.Status) ? "Released" : tmdbMovie.Status,
                        FirstAirDate = releaseDate,
                        Genres = tmdbMovie.Genres != null ? string.Join(", ", tmdbMovie.Genres.Select(g => g.Name)) : "",
                        Networks = tmdbMovie.Networks != null ? string.Join(", ", tmdbMovie.Networks.Select(n => n.Name)) : "",
                        RunTime = runtimeMinutes > 0 ? $"{runtimeMinutes}m" : "",
                        MediaType = "movie"
                    };

                    var movieSeason = new Season
                    {
                        Id = internalShowId,
                        SeasonNumber = 1,
                        Name = "Feature Film",
                        Overview = localShow.Overview,
                        PosterPath = localShow.PosterPath,
                        AirDate = releaseDate,
                        ShowId = localShow.Id
                    };

                    movieSeason.Episodes.Add(new Episode
                    {
                        Id = internalShowId,
                        EpisodeNumber = 1,
                        Name = localShow.Name,
                        Overview = localShow.Overview,
                        StillPath = localShow.BackdropPath,
                        AirDate = releaseDate,
                        Runtime = runtimeMinutes,
                        SeasonId = movieSeason.Id
                    });

                    localShow.Seasons.Add(movieSeason);
                    _context.Shows.Add(localShow);
                }
                else
                {
                    var tmdbShow = await _tmdbAccessor.GetShowDetailsAsync(request.ShowId);
                    if (tmdbShow == null)
                        return Result<Unit>.Failure("Show not found in TMDB", 404);

                    localShow = new Show
                    {
                        Id = tmdbShow.Id,
                        Name = tmdbShow.Name ?? "",
                        Overview = tmdbShow.Overview ?? "",
                        PosterPath = tmdbShow.PosterPath ?? "",
                        BackdropPath = tmdbShow.BackdropPath ?? "",
                        Status = tmdbShow.Status ?? "",
                        FirstAirDate = TryParseDate(tmdbShow.FirstAirDate),
                        Genres = tmdbShow.Genres != null ? string.Join(", ", tmdbShow.Genres.Select(g => g.Name)) : "",
                        Networks = tmdbShow.Networks != null ? string.Join(", ", tmdbShow.Networks.Select(n => n.Name)) : "",
                        RunTime = tmdbShow.EpisodeRunTime != null && tmdbShow.EpisodeRunTime.Any()
                            ? tmdbShow.EpisodeRunTime.FirstOrDefault() + "m"
                            : "",
                        MediaType = "tv"
                    };

                    foreach (var seasonSummary in tmdbShow.Seasons)
                    {
                        var seasonDetails = await _tmdbAccessor.GetSeasonDetailsAsync(request.ShowId, seasonSummary.SeasonNumber);
                        if (seasonDetails != null)
                        {
                            var newSeason = new Season
                            {
                                Id = seasonDetails.Id,
                                SeasonNumber = seasonDetails.SeasonNumber,
                                Name = seasonDetails.Name ?? "",
                                Overview = seasonDetails.Overview ?? "",
                                PosterPath = seasonDetails.PosterPath ?? "",
                                AirDate = TryParseDate(seasonDetails.AirDate),
                                ShowId = localShow.Id
                            };

                            foreach (var ep in seasonDetails.Episodes)
                            {
                                newSeason.Episodes.Add(new Episode
                                {
                                    Id = ep.Id,
                                    EpisodeNumber = ep.EpisodeNumber,
                                    Name = ep.Name ?? "",
                                    Overview = ep.Overview ?? "",
                                    StillPath = ep.StillPath ?? "",
                                    AirDate = TryParseDate(ep.AirDate),
                                    Runtime = ep.Runtime ?? 0,
                                    SeasonId = newSeason.Id
                                });
                            }

                            localShow.Seasons.Add(newSeason);
                        }
                    }

                    _context.Shows.Add(localShow);
                }
            }

            var userShow = new UserShow
            {
                AppUser = user,
                ShowId = localShow.Id,
                Status = UserShowStatus.PlanToWatch,
                CreatedAt = DateTime.UtcNow
            };

            _context.UserShows.Add(userShow);

            var result = await _context.SaveChangesAsync(cancellationToken) > 0;
            if (!result) return Result<Unit>.Failure("Failed to add title to tracking", 400);

            return Result<Unit>.Success(Unit.Value);
        }

        private static DateTime? TryParseDate(string? dateStr)
        {
            if (string.IsNullOrWhiteSpace(dateStr)) return null;
            return DateTime.TryParse(dateStr, out var parsed) ? parsed : null;
        }
    }
}
