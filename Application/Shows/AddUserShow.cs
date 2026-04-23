using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class AddUserShow
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ShowId { get; set; }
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

            var existingShow = await _context.UserShows.FindAsync(user.Id, request.ShowId);
            if (existingShow != null) 
                return Result<Unit>.Failure("You are already tracking this show", 400);

            // Check if Show exists in our DB
            var localShow = await _context.Shows.FirstOrDefaultAsync(s => s.Id == request.ShowId);
            
            if (localShow == null)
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
                    FirstAirDate = string.IsNullOrEmpty(tmdbShow.FirstAirDate) ? null : DateTime.Parse(tmdbShow.FirstAirDate),
                    Genres = tmdbShow.Genres != null ? string.Join(", ", tmdbShow.Genres.Select(g => g.Name)) : "",
                    Networks = tmdbShow.Networks != null ? string.Join(", ", tmdbShow.Networks.Select(n => n.Name)) : "",
                    RunTime = tmdbShow.EpisodeRunTime != null && tmdbShow.EpisodeRunTime.Any() ? tmdbShow.EpisodeRunTime.FirstOrDefault().ToString() + "m" : ""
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
                            AirDate = string.IsNullOrEmpty(seasonDetails.AirDate) ? null : DateTime.Parse(seasonDetails.AirDate),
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
                                AirDate = string.IsNullOrEmpty(ep.AirDate) ? null : DateTime.Parse(ep.AirDate),
                                Runtime = ep.Runtime ?? 0,
                                SeasonId = newSeason.Id
                            });
                        }
                        
                        localShow.Seasons.Add(newSeason);
                    }
                }

                _context.Shows.Add(localShow);
            }

            var userShow = new UserShow
            {
                AppUser = user,
                ShowId = localShow.Id,
                Status = UserShowStatus.PlanToWatch
            };

            _context.UserShows.Add(userShow);

            var result = await _context.SaveChangesAsync() > 0;
            if (!result) return Result<Unit>.Failure("Failed to add show tracking", 400);

            return Result<Unit>.Success(Unit.Value);
        }
    }
}
