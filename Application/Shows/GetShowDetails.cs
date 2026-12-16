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
                .FirstOrDefaultAsync(s => s.Id == request.Id, cancellationToken);

            if (show == null) return Result<ShowDetailsDto>.Failure("Show not found in tracking list", 404);

            var userShow = await _context.UserShows
                .FirstOrDefaultAsync(us => us.AppUserId == user.Id && us.ShowId == request.Id, cancellationToken);

            var watchedEpisodesIds = (await _context.UserEpisodes
                .Where(ue => ue.AppUserId == user.Id && ue.Episode.Season.ShowId == request.Id)
                .Select(ue => ue.EpisodeId)
                .ToListAsync(cancellationToken)).ToHashSet();

            var regularSeasons = show.Seasons.Where(s => s.SeasonNumber > 0).OrderBy(s => s.SeasonNumber).ToList();
            var specialSeasons = show.Seasons.Where(s => s.SeasonNumber == 0).OrderBy(s => s.SeasonNumber).ToList();
            var orderedSeasons = regularSeasons.Concat(specialSeasons).ToList();
            var primarySeasons = regularSeasons.Any() ? regularSeasons : orderedSeasons;
            var fallbackRuntime = GetDashboard.ParseRunTimeMinutes(show.RunTime);

            var totalPrimaryEpisodes = primarySeasons.SelectMany(s => s.Episodes).Count();
            var watchedPrimaryCount = primarySeasons.SelectMany(s => s.Episodes).Count(e => watchedEpisodesIds.Contains(e.Id));
            var watchedMinutes = primarySeasons
                .SelectMany(s => s.Episodes)
                .Where(e => watchedEpisodesIds.Contains(e.Id))
                .Sum(e => e.Runtime > 0 ? e.Runtime : fallbackRuntime);

            var dto = new ShowDetailsDto
            {
                Id = show.Id,
                Name = show.Name,
                Overview = string.IsNullOrEmpty(show.Overview) ? "" : show.Overview,
                PosterPath = show.PosterPath,
                BackdropPath = show.BackdropPath,
                Status = show.Status,
                MediaType = string.IsNullOrWhiteSpace(show.MediaType) ? "tv" : show.MediaType,
                FirstAirDate = show.FirstAirDate?.ToString("yyyy-MM-dd") ?? "",
                Genres = show.Genres,
                Networks = show.Networks,
                RunTime = show.RunTime,
                TotalEpisodes = totalPrimaryEpisodes,
                WatchedMinutes = watchedMinutes,
                IsFavorite = userShow?.IsFavorite ?? false,
                Rating = userShow?.Rating,
                UserStatus = userShow != null
                    ? GetDashboard.ResolveEffectiveStatus(userShow, watchedPrimaryCount, totalPrimaryEpisodes).ToString()
                    : "PlanToWatch"
            };

            dto.WatchState.WatchedCount = watchedPrimaryCount;
            var todayUtc = DateTime.UtcNow.Date;
            UpNextDto? nextAired = null;
            UpNextDto? nextFallback = null;

            foreach (var season in orderedSeasons)
            {
                var seasonDto = new SeasonDto
                {
                    SeasonNumber = season.SeasonNumber,
                    Name = season.Name
                };

                var isPrimarySeason = !regularSeasons.Any() || season.SeasonNumber > 0;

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

                    if (isPrimarySeason && !isWatched)
                    {
                        var candidate = new UpNextDto
                        {
                            Id = ep.Id,
                            Season = season.SeasonNumber,
                            Episode = ep.EpisodeNumber,
                            Title = ep.Name,
                            StillPath = ep.StillPath,
                            AirDate = ep.AirDate?.ToString("yyyy-MM-dd") ?? "Unknown"
                        };

                        if (nextFallback == null)
                            nextFallback = candidate;

                        if (nextAired == null && ep.AirDate.HasValue && ep.AirDate.Value.Date <= todayUtc)
                            nextAired = candidate;
                    }
                }

                dto.Seasons.Add(seasonDto);
            }

            dto.WatchState.UpNext = nextAired ?? nextFallback;

            return Result<ShowDetailsDto>.Success(dto);
        }
    }
}
