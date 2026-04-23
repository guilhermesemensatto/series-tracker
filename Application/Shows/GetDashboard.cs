using Application.Core;
using Application.Interfaces;
using Application.Shows.TMDB;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class GetDashboard
{
    public class Query : IRequest<Result<DashboardDto>>
    {
    }

    public class Handler : IRequestHandler<Query, Result<DashboardDto>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<DashboardDto>> Handle(Query request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var trackedShows = await _context.UserShows
                .Include(x => x.Show)
                .ThenInclude(s => s.Seasons)
                .ThenInclude(s => s.Episodes)
                .Where(x => x.AppUserId == user.Id)
                .ToListAsync();

            var result = new DashboardDto();

            // 1. Populate Tracked Shows
            foreach (var us in trackedShows)
            {
                var s = us.Show;
                
                // Mapear Show pro TmdbShowDto
                var dto = new TmdbShowDto
                {
                    Id = s.Id,
                    Name = s.Name,
                    Overview = s.Overview,
                    PosterPath = s.PosterPath,
                    BackdropPath = s.BackdropPath,
                    Status = s.Status,
                    FirstAirDate = s.FirstAirDate?.ToString("yyyy-MM-dd") ?? "",
                    IsFavorite = us.IsFavorite
                    // O runtime, networks, genres foram salvos em string e o DTO exige listas de objetos/ints, 
                    // para a tela inicial básica eles não são cruciais de ser repopulados aqui.
                };
                result.TrackedShows.Add(dto);
            }

            // 2. Populate Recently Ended
            var endedShows = trackedShows
                .Where(us => us.Show.Status == "Ended" || us.Show.Status == "Canceled")
                .Select(us => new EndedShowDto
                {
                    Id = us.Show.Id,
                    Title = us.Show.Name,
                    Cover = us.Show.PosterPath,
                    EndDate = us.Show.Seasons.Max(s => s.AirDate)?.ToString("MMM dd, yyyy") ?? "Unknown",
                    Status = us.Show.Status == "Ended" ? "Concluded" : "Canceled"
                }).ToList();
            
            result.RecentlyEnded = endedShows;

            // 3. Populate Upcoming Schedule
            var upcomingEpisodes = trackedShows
                .SelectMany(us => us.Show.Seasons.SelectMany(s => s.Episodes))
                .Where(e => e.AirDate.HasValue && e.AirDate.Value >= DateTime.UtcNow.Date)
                .OrderBy(e => e.AirDate)
                .Take(10)
                .ToList();

            if (upcomingEpisodes.Any())
            {
                var thisWeek = upcomingEpisodes.Where(e => e.AirDate.Value <= DateTime.UtcNow.AddDays(7)).ToList();
                if (thisWeek.Any())
                {
                    result.UpcomingTimeline.Add(new TimelineGroupDto
                    {
                        Period = "THIS WEEK",
                        Items = thisWeek.Select(e => new UpcomingEpisodeDto
                        {
                            Id = e.Id,
                            Month = e.AirDate.Value.ToString("MMM").ToUpper(),
                            Day = e.AirDate.Value.ToString("dd"),
                            Title = $"{e.Season.Show.Name} - S{e.Season.SeasonNumber:D2}E{e.EpisodeNumber:D2}",
                            PosterPath = e.Season.Show.PosterPath
                        }).ToList()
                    });
                }

                var nextWeeks = upcomingEpisodes.Where(e => e.AirDate.Value > DateTime.UtcNow.AddDays(7)).ToList();
                if (nextWeeks.Any())
                {
                    result.UpcomingTimeline.Add(new TimelineGroupDto
                    {
                        Period = "UPCOMING",
                        Items = nextWeeks.Select(e => new UpcomingEpisodeDto
                        {
                            Id = e.Id,
                            Month = e.AirDate.Value.ToString("MMM").ToUpper(),
                            Day = e.AirDate.Value.ToString("dd"),
                            Title = $"{e.Season.Show.Name} - S{e.Season.SeasonNumber:D2}E{e.EpisodeNumber:D2}",
                            PosterPath = e.Season.Show.PosterPath
                        }).ToList()
                    });
                }
            }

            return Result<DashboardDto>.Success(result);
        }
    }
}
