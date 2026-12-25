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

                // Populate Continue Watching (Up Next 1-Click) for active TV series with an already-aired next episode
                if (mediaType != "movie"
                    && effectiveStatus is not (UserShowStatus.Dropped or UserShowStatus.Paused)
                    && nextUnwatchedAired != null
                    && (effectiveStatus == UserShowStatus.Watching || watchedEpisodes > 0))
                {
                    result.ContinueWatching.Add(new ContinueWatchingItemDto
                    {
                        ShowId = s.Id,
                        ShowName = s.Name,
                        PosterPath = s.PosterPath,
                        BackdropPath = s.BackdropPath,
                        EpisodeId = nextUnwatchedAired.Episode.Id,
                        SeasonNumber = nextUnwatchedAired.Season.SeasonNumber,
                        EpisodeNumber = nextUnwatchedAired.Episode.EpisodeNumber,
                        EpisodeTitle = nextUnwatchedAired.Episode.Name,
                        StillPath = nextUnwatchedAired.Episode.StillPath,
                        WatchedEpisodes = watchedEpisodes,
                        TotalEpisodes = totalEpisodes
                    });
                }
            }

            result.ContinueWatching = result.ContinueWatching
                .OrderByDescending(c =>
                {
                    var ts = result.TrackedShows.First(t => t.Id == c.ShowId);
                    return ts.IsFavorite ? 1 : 0;
                })
                .ThenByDescending(c =>
                {
                    var ts = result.TrackedShows.First(t => t.Id == c.ShowId);
                    return ts.UpdatedAt ?? ts.CreatedAt;
                })
                .Take(6)
                .ToList();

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

            // Upcoming Schedule (regular seasons & movies + synced NextEpisodeAirDate fallback)
            var upcomingItems = trackedShows
                .SelectMany(us => us.Show.Seasons
                    .Where(sec => sec.SeasonNumber > 0 || us.Show.MediaType == "movie")
                    .SelectMany(sec => sec.Episodes.Select(e => new { us.Show, Season = sec, Episode = e })))
                .Where(x => x.Episode.AirDate.HasValue && x.Episode.AirDate.Value.Date >= todayUtc)
                .OrderBy(x => x.Episode.AirDate)
                .Take(12)
                .Select(x => new
                {
                    SortDate = x.Episode.AirDate!.Value.Date,
                    ShowId = x.Show.Id,
                    Dto = new UpcomingEpisodeDto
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
                    }
                })
                .ToList();

            var showsWithDatedUpcoming = upcomingItems.Select(x => x.ShowId).ToHashSet();

            // Enrich with worker-synced NextEpisodeAirDate (from TMDB next_episode_to_air or TVMaze) when episode row isn't created yet
            foreach (var us in trackedShows)
            {
                var s = us.Show;
                if (s.MediaType == "movie" || showsWithDatedUpcoming.Contains(s.Id)) continue;
                if (!s.NextEpisodeAirDate.HasValue || s.NextEpisodeAirDate.Value.Date < todayUtc) continue;

                var d = s.NextEpisodeAirDate.Value.Date;
                var (sn, en) = ParseEpisodeCode(s.NextEpisodeCode);
                upcomingItems.Add(new
                {
                    SortDate = d,
                    ShowId = s.Id,
                    Dto = new UpcomingEpisodeDto
                    {
                        Id = -s.Id,
                        ShowId = s.Id,
                        ShowName = s.Name,
                        SeasonNumber = sn,
                        EpisodeNumber = en,
                        EpisodeTitle = s.NextEpisodeCode ?? string.Empty,
                        AirDate = d.ToString("yyyy-MM-dd"),
                        Month = d.ToString("MMM").ToUpperInvariant(),
                        Day = d.ToString("dd"),
                        Title = string.IsNullOrWhiteSpace(s.NextEpisodeCode) ? s.Name : $"{s.Name} - {s.NextEpisodeCode}",
                        PosterPath = s.PosterPath,
                        MediaType = "tv"
                    }
                });
                showsWithDatedUpcoming.Add(s.Id);
            }

            var orderedUpcoming = upcomingItems.OrderBy(x => x.SortDate).Take(12).ToList();

            if (orderedUpcoming.Any())
            {
                var thisWeek = orderedUpcoming.Where(x => x.SortDate <= todayUtc.AddDays(7)).ToList();
                if (thisWeek.Any())
                {
                    result.UpcomingTimeline.Add(new TimelineGroupDto
                    {
                        Period = "THIS_WEEK",
                        Items = thisWeek.Select(x => x.Dto).ToList()
                    });
                }

                var nextWeeks = orderedUpcoming.Where(x => x.SortDate > todayUtc.AddDays(7)).ToList();
                if (nextWeeks.Any())
                {
                    result.UpcomingTimeline.Add(new TimelineGroupDto
                    {
                        Period = "UPCOMING",
                        Items = nextWeeks.Select(x => x.Dto).ToList()
                    });
                }
            }

            // Horizon 2: Confirmed Returning / In Production / Planned TV series without an exact upcoming episode date yet
            result.ReturningShows = trackedShows
                .Where(us =>
                    (string.IsNullOrWhiteSpace(us.Show.MediaType) || us.Show.MediaType == "tv")
                    && us.Show.Status != "Ended"
                    && us.Show.Status != "Canceled"
                    && !showsWithDatedUpcoming.Contains(us.Show.Id))
                .Select(us =>
                {
                    var trackedDto = result.TrackedShows.First(t => t.Id == us.Show.Id);
                    var hint = us.Show.ProductionHint;
                    if (string.IsNullOrWhiteSpace(hint))
                    {
                        var regularCount = us.Show.Seasons.Count(sec => sec.SeasonNumber > 0);
                        hint = us.Show.Status switch
                        {
                            "In Production" => "In Production",
                            "Planned" => "Planned",
                            _ => regularCount > 0 ? $"S{regularCount + 1:D2} · TBA" : "Returning Series"
                        };
                    }

                    return new ReturningShowDto
                    {
                        Id = us.Show.Id,
                        Title = us.Show.Name,
                        Cover = us.Show.PosterPath,
                        TmdbStatus = string.IsNullOrWhiteSpace(us.Show.Status) ? "Returning Series" : us.Show.Status,
                        ProductionHint = hint,
                        TotalSeasons = trackedDto.TotalSeasons,
                        WatchedEpisodes = trackedDto.WatchedEpisodes,
                        TotalEpisodes = trackedDto.TotalEpisodes,
                        LastSyncedAt = us.Show.LastSyncedAt
                    };
                })
                .OrderByDescending(r => r.WatchedEpisodes >= r.TotalEpisodes && r.TotalEpisodes > 0)
                .ThenBy(r => r.Title)
                .ToList();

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

    private static (int Season, int Episode) ParseEpisodeCode(string? code)
    {
        if (string.IsNullOrWhiteSpace(code)) return (1, 1);
        var upper = code.ToUpperInvariant();
        var sIdx = upper.IndexOf('S');
        var eIdx = upper.IndexOf('E');
        if (sIdx >= 0 && eIdx > sIdx + 1)
        {
            int.TryParse(upper[(sIdx + 1)..eIdx], out var s);
            int.TryParse(upper[(eIdx + 1)..], out var e);
            return (s > 0 ? s : 1, e > 0 ? e : 1);
        }
        return (1, 1);
    }
}
