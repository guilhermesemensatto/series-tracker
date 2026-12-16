using Application.Core;
using Application.Interfaces;
using Domain;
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
                .ToListAsync(cancellationToken);

            var userEpisodes = await _context.UserEpisodes
                .Where(ue => ue.AppUserId == user.Id)
                .Select(ue => new { ue.EpisodeId, ue.WatchedAt, ue.ExcludeFromTimeline })
                .ToListAsync(cancellationToken);

            var watchedEpisodeIds = userEpisodes.Select(ue => ue.EpisodeId).ToHashSet();
            var todayUtc = DateTime.UtcNow.Date;
            var result = new DashboardDto();

            foreach (var us in trackedShows)
            {
                var s = us.Show;
                var mediaType = string.IsNullOrWhiteSpace(s.MediaType) ? "tv" : s.MediaType;
                var regularSeasons = s.Seasons.Where(sec => sec.SeasonNumber > 0).OrderBy(sec => sec.SeasonNumber).ToList();
                var targetSeasons = regularSeasons.Any() ? regularSeasons : s.Seasons.OrderBy(sec => sec.SeasonNumber).ToList();
                var orderedEpisodes = targetSeasons
                    .SelectMany(sec => sec.Episodes.OrderBy(e => e.EpisodeNumber).Select(e => new { Season = sec, Episode = e }))
                    .ToList();

                var totalEpisodes = orderedEpisodes.Count;
                var watchedEpisodes = orderedEpisodes.Count(x => watchedEpisodeIds.Contains(x.Episode.Id));
                var fallbackRuntime = ParseRunTimeMinutes(s.RunTime);
                var watchedMinutes = orderedEpisodes
                    .Where(x => watchedEpisodeIds.Contains(x.Episode.Id))
                    .Sum(x => x.Episode.Runtime > 0 ? x.Episode.Runtime : fallbackRuntime);

                var effectiveStatus = ResolveEffectiveStatus(us, watchedEpisodes, totalEpisodes);

                var nextUnwatchedAired = orderedEpisodes.FirstOrDefault(x =>
                    !watchedEpisodeIds.Contains(x.Episode.Id) &&
                    x.Episode.AirDate.HasValue &&
                    x.Episode.AirDate.Value.Date <= todayUtc);

                var nextUnwatched = nextUnwatchedAired ?? orderedEpisodes.FirstOrDefault(x => !watchedEpisodeIds.Contains(x.Episode.Id));

                UpNextSummaryDto? upNext = null;
                if (nextUnwatched != null)
                {
                    var airDate = nextUnwatched.Episode.AirDate;
                    upNext = new UpNextSummaryDto
                    {
                        EpisodeId = nextUnwatched.Episode.Id,
                        SeasonNumber = nextUnwatched.Season.SeasonNumber,
                        EpisodeNumber = nextUnwatched.Episode.EpisodeNumber,
                        Title = nextUnwatched.Episode.Name,
                        AirDate = airDate?.ToString("yyyy-MM-dd") ?? "",
                        IsFuture = !airDate.HasValue || airDate.Value.Date > todayUtc
                    };
                }

                var tmdbId = mediaType == "movie" && s.Id >= AddUserShow.MovieIdOffset
                    ? s.Id - AddUserShow.MovieIdOffset
                    : s.Id;

                var dto = new TrackedShowDto
                {
                    Id = s.Id,
                    TmdbId = tmdbId,
                    Name = s.Name,
                    Overview = s.Overview,
                    PosterPath = s.PosterPath,
                    BackdropPath = s.BackdropPath,
                    Status = s.Status,
                    MediaType = mediaType,
                    FirstAirDate = s.FirstAirDate?.ToString("yyyy-MM-dd") ?? "",
                    Genres = SplitCsv(s.Genres),
                    Networks = SplitCsv(s.Networks),
                    RunTime = s.RunTime,
                    UserStatus = effectiveStatus.ToString(),
                    IsFavorite = us.IsFavorite,
                    Rating = us.Rating,
                    WatchedEpisodes = watchedEpisodes,
                    TotalEpisodes = totalEpisodes,
                    TotalSeasons = regularSeasons.Count,
                    WatchedMinutes = watchedMinutes,
                    UpNext = upNext,
                    CreatedAt = us.CreatedAt,
                    UpdatedAt = us.UpdatedAt
                };

                result.TrackedShows.Add(dto);
            }

            result.Summary = new DashboardSummaryDto
            {
                TotalTracked = result.TrackedShows.Count,
                SeriesCount = result.TrackedShows.Count(x => x.MediaType != "movie"),
                MoviesCount = result.TrackedShows.Count(x => x.MediaType == "movie"),
                WatchingCount = result.TrackedShows.Count(x => x.UserStatus == nameof(UserShowStatus.Watching)),
                PlanToWatchCount = result.TrackedShows.Count(x => x.UserStatus == nameof(UserShowStatus.PlanToWatch)),
                CompletedCount = result.TrackedShows.Count(x => x.UserStatus == nameof(UserShowStatus.Completed)),
                PausedCount = result.TrackedShows.Count(x => x.UserStatus == nameof(UserShowStatus.Paused)),
                DroppedCount = result.TrackedShows.Count(x => x.UserStatus == nameof(UserShowStatus.Dropped)),
                TotalWatchedEpisodes = userEpisodes.Count,
                TotalWatchedMinutes = result.TrackedShows.Sum(x => x.WatchedMinutes),
                CurrentStreakDays = ComputeCurrentStreakDays(userEpisodes.Where(ue => !ue.ExcludeFromTimeline).Select(ue => ue.WatchedAt))
            };

            // Recently Ended sorted newest-first
            result.RecentlyEnded = trackedShows
                .Where(us => us.Show.Status == "Ended" || us.Show.Status == "Canceled")
                .Select(us =>
                {
                    var latestDate = us.Show.Seasons
                        .SelectMany(sec => sec.Episodes)
                        .Where(e => e.AirDate.HasValue)
                        .Select(e => e.AirDate!.Value)
                        .DefaultIfEmpty()
                        .Max();

                    if (latestDate == default)
                        latestDate = us.Show.Seasons.Where(sec => sec.AirDate.HasValue).Select(sec => sec.AirDate!.Value).DefaultIfEmpty().Max();

                    return new
                    {
                        SortDate = latestDate,
                        Dto = new EndedShowDto
                        {
                            Id = us.Show.Id,
                            Title = us.Show.Name,
                            Cover = us.Show.PosterPath,
                            EndDate = latestDate != default ? latestDate.ToString("yyyy-MM-dd") : "",
                            Status = us.Show.Status == "Ended" ? "Concluded" : "Canceled",
                            MediaType = string.IsNullOrWhiteSpace(us.Show.MediaType) ? "tv" : us.Show.MediaType
                        }
                    };
                })
                .OrderByDescending(x => x.SortDate)
                .Select(x => x.Dto)
                .ToList();

            // Upcoming Schedule (regular seasons & movies)
            var upcomingEpisodes = trackedShows
                .SelectMany(us => us.Show.Seasons
                    .Where(sec => sec.SeasonNumber > 0 || us.Show.MediaType == "movie")
                    .SelectMany(sec => sec.Episodes.Select(e => new { us.Show, Season = sec, Episode = e })))
                .Where(x => x.Episode.AirDate.HasValue && x.Episode.AirDate.Value.Date >= todayUtc)
                .OrderBy(x => x.Episode.AirDate)
                .Take(12)
                .ToList();

            if (upcomingEpisodes.Any())
            {
                var thisWeek = upcomingEpisodes.Where(x => x.Episode.AirDate!.Value.Date <= todayUtc.AddDays(7)).ToList();
                if (thisWeek.Any())
                {
                    result.UpcomingTimeline.Add(new TimelineGroupDto
                    {
                        Period = "THIS_WEEK",
                        Items = thisWeek.Select(x => new UpcomingEpisodeDto
                        {
                            Id = x.Episode.Id,
                            ShowId = x.Show.Id,
                            ShowName = x.Show.Name,
                            SeasonNumber = x.Season.SeasonNumber,
                            EpisodeNumber = x.Episode.EpisodeNumber,
                            EpisodeTitle = x.Episode.Name,
                            AirDate = x.Episode.AirDate!.Value.ToString("yyyy-MM-dd"),
                            Month = x.Episode.AirDate!.Value.ToString("MMM").ToUpperInvariant(),
                            Day = x.Episode.AirDate!.Value.ToString("dd"),
                            Title = x.Show.MediaType == "movie"
                                ? x.Show.Name
                                : $"{x.Show.Name} - S{x.Season.SeasonNumber:D2}E{x.Episode.EpisodeNumber:D2}",
                            PosterPath = x.Show.PosterPath,
                            MediaType = string.IsNullOrWhiteSpace(x.Show.MediaType) ? "tv" : x.Show.MediaType
                        }).ToList()
                    });
                }

                var nextWeeks = upcomingEpisodes.Where(x => x.Episode.AirDate!.Value.Date > todayUtc.AddDays(7)).ToList();
                if (nextWeeks.Any())
                {
                    result.UpcomingTimeline.Add(new TimelineGroupDto
                    {
                        Period = "UPCOMING",
                        Items = nextWeeks.Select(x => new UpcomingEpisodeDto
                        {
                            Id = x.Episode.Id,
                            ShowId = x.Show.Id,
                            ShowName = x.Show.Name,
                            SeasonNumber = x.Season.SeasonNumber,
                            EpisodeNumber = x.Episode.EpisodeNumber,
                            EpisodeTitle = x.Episode.Name,
                            AirDate = x.Episode.AirDate!.Value.ToString("yyyy-MM-dd"),
                            Month = x.Episode.AirDate!.Value.ToString("MMM").ToUpperInvariant(),
                            Day = x.Episode.AirDate!.Value.ToString("dd"),
                            Title = x.Show.MediaType == "movie"
                                ? x.Show.Name
                                : $"{x.Show.Name} - S{x.Season.SeasonNumber:D2}E{x.Episode.EpisodeNumber:D2}",
                            PosterPath = x.Show.PosterPath,
                            MediaType = string.IsNullOrWhiteSpace(x.Show.MediaType) ? "tv" : x.Show.MediaType
                        }).ToList()
                    });
                }
            }

            return Result<DashboardDto>.Success(result);
        }
    }

    public static UserShowStatus ResolveEffectiveStatus(UserShow us, int watchedEpisodes, int totalEpisodes)
    {
        if (us.UpdatedAt.HasValue) return us.Status;
        if (watchedEpisodes > 0)
        {
            if (totalEpisodes > 0 && watchedEpisodes >= totalEpisodes)
                return UserShowStatus.Completed;
            return UserShowStatus.Watching;
        }
        return us.Status;
    }

    public static List<string> SplitCsv(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return [];
        return value.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();
    }

    public static int ParseRunTimeMinutes(string? runTime)
    {
        if (string.IsNullOrWhiteSpace(runTime)) return 42;
        var digits = new string(runTime.Where(char.IsDigit).ToArray());
        return int.TryParse(digits, out var mins) && mins > 0 ? mins : 42;
    }

    public static int ComputeCurrentStreakDays(IEnumerable<DateTime> watchedDates)
    {
        var uniqueDays = watchedDates
            .Select(d => d.Date)
            .Distinct()
            .OrderByDescending(d => d)
            .ToList();

        if (!uniqueDays.Any()) return 0;

        var today = DateTime.UtcNow.Date;
        if (uniqueDays[0] < today.AddDays(-1)) return 0;

        int streak = 1;
        for (int i = 1; i < uniqueDays.Count; i++)
        {
            if ((uniqueDays[i - 1] - uniqueDays[i]).Days == 1)
                streak++;
            else
                break;
        }
        return streak;
    }
}
