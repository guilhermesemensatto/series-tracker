using Application.Core;
using Application.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class GetShowDetails
{
    public class Query : IRequest<Result<ShowDetailsDto>>
    {
        public int Id { get; set; }
    }

    public class Handler : IRequestHandler<Query, Result<ShowDetailsDto>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<ShowDetailsDto>> Handle(Query request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var show = await _context.Shows
                .Include(s => s.Seasons)
                .ThenInclude(s => s.Episodes)
                .FirstOrDefaultAsync(s => s.Id == request.Id);

            if (show == null) return Result<ShowDetailsDto>.Failure("Show not found in tracking list", 404);

            var watchedEpisodesIds = await _context.UserEpisodes
                .Where(ue => ue.AppUserId == user.Id && ue.Episode.Season.ShowId == request.Id)
                .Select(ue => ue.EpisodeId)
                .ToListAsync();

            var dto = new ShowDetailsDto
            {
                Id = show.Id,
                Name = show.Name,
                Overview = string.IsNullOrEmpty(show.Overview) ? "No overview available." : show.Overview,
                PosterPath = show.PosterPath,
                BackdropPath = show.BackdropPath,
                Status = show.Status,
                Genres = show.Genres,
                Networks = show.Networks,
                RunTime = show.RunTime,
                TotalEpisodes = show.Seasons.SelectMany(s => s.Episodes).Count()
            };

            EpisodeDto nextEpisodeToWatch = null;

            foreach (var season in show.Seasons.OrderBy(s => s.SeasonNumber))
            {
                var seasonDto = new SeasonDto { SeasonNumber = season.SeasonNumber };
                foreach (var ep in season.Episodes.OrderBy(e => e.EpisodeNumber))
                {
                    var isWatched = watchedEpisodesIds.Contains(ep.Id);
                    
                    var epDto = new EpisodeDto
                    {
                        Id = ep.Id,
                        EpisodeNumber = ep.EpisodeNumber,
                        Title = ep.Name,
                        Overview = ep.Overview,
                        StillPath = ep.StillPath,
                        Runtime = ep.Runtime,
                        AirDate = ep.AirDate?.ToString("yyyy-MM-dd") ?? "Unknown",
                        Watched = isWatched
                    };
                    seasonDto.Episodes.Add(epDto);

                    if (isWatched) 
                    {
                        dto.WatchState.WatchedCount++;
                    }
                    else if (nextEpisodeToWatch == null && ep.AirDate.HasValue && ep.AirDate.Value <= DateTime.UtcNow)
                    {
                         // First unwatched episode that has already aired
                         nextEpisodeToWatch = epDto;
                         dto.WatchState.UpNext = new UpNextDto 
                         {
                             Id = ep.Id,
                             Season = season.SeasonNumber,
                             Episode = ep.EpisodeNumber,
                             Title = ep.Name,
                             AirDate = ep.AirDate?.ToString("yyyy-MM-dd") ?? "Unknown"
                         };
                    }
                }
                dto.Seasons.Add(seasonDto);
            }

            // Fallback if no aired unwatched episodes, just point to the next one even if it hasn't aired
            if (nextEpisodeToWatch == null && dto.WatchState.WatchedCount < dto.TotalEpisodes)
            {
                var fallback = show.Seasons.OrderBy(s => s.SeasonNumber)
                                           .SelectMany(s => s.Episodes.OrderBy(e => e.EpisodeNumber))
                                           .FirstOrDefault(e => !watchedEpisodesIds.Contains(e.Id));
                if (fallback != null)
                {
                     dto.WatchState.UpNext = new UpNextDto 
                     {
                         Id = fallback.Id,
                         Season = fallback.SeasonId, // Need to grab season number actually
                         Episode = fallback.EpisodeNumber,
                         Title = fallback.Name,
                         AirDate = fallback.AirDate?.ToString("yyyy-MM-dd") ?? "Unknown"
                     };
                     
                     var fallbackSeason = show.Seasons.First(s => s.Id == fallback.SeasonId);
                     dto.WatchState.UpNext.Season = fallbackSeason.SeasonNumber;
                }
            }

            return Result<ShowDetailsDto>.Success(dto);
        }
    }
}
