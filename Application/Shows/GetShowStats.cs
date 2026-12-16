using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class ShowStatsDto
{
    public int TotalTracked { get; set; }
    public int SeriesCount { get; set; }
    public int MoviesCount { get; set; }
    public int TotalWatchedEpisodes { get; set; }
    public int TotalWatchedMinutes { get; set; }
    public double AverageRating { get; set; }
    public int RatedCount { get; set; }
    public int CurrentStreakDays { get; set; }
    public int LongestStreakDays { get; set; }
    public int ExcludedFromTimelineCount { get; set; }
    public List<NamedCountDto> StatusBreakdown { get; set; } = new();
    public List<NamedCountDto> GenreBreakdown { get; set; } = new();
    public List<ActivityPointDto> DailyActivity { get; set; } = new();
    public List<RatingBucketDto> RatingDistribution { get; set; } = new();
}

public class NamedCountDto
{
    public string Name { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class ActivityPointDto
{
    public string Date { get; set; } = string.Empty; // yyyy-MM-dd
    public int Episodes { get; set; }
    public int Minutes { get; set; }
}

public class RatingBucketDto
{
    public double Rating { get; set; }
    public int Count { get; set; }
}

public class GetShowStats
{
    public class Query : IRequest<Result<ShowStatsDto>>
    {
    }

    public class Handler : IRequestHandler<Query, Result<ShowStatsDto>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<ShowStatsDto>> Handle(Query request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var trackedShows = await _context.UserShows
                .Include(us => us.Show)
                .ThenInclude(s => s.Seasons)
                .ThenInclude(sec => sec.Episodes)
                .Where(us => us.AppUserId == user.Id)
                .ToListAsync(cancellationToken);

            var userEpisodes = await _context.UserEpisodes
                .Include(ue => ue.Episode)
                .ThenInclude(e => e.Season)
                .ThenInclude(sec => sec.Show)
                .Where(ue => ue.AppUserId == user.Id)
                .ToListAsync(cancellationToken);

            var watchedIds = userEpisodes.Select(ue => ue.EpisodeId).ToHashSet();

            var statusCounts = new Dictionary<string, int>
            {
                [nameof(UserShowStatus.Watching)] = 0,
                [nameof(UserShowStatus.PlanToWatch)] = 0,
                [nameof(UserShowStatus.Completed)] = 0,
                [nameof(UserShowStatus.Paused)] = 0,
                [nameof(UserShowStatus.Dropped)] = 0
            };

            var genreCounts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

            foreach (var us in trackedShows)
            {
                var regular = us.Show.Seasons.Where(sec => sec.SeasonNumber > 0).SelectMany(sec => sec.Episodes).ToList();
                var primary = regular.Any() ? regular : us.Show.Seasons.SelectMany(sec => sec.Episodes).ToList();
                var watched = primary.Count(e => watchedIds.Contains(e.Id));
                var status = GetDashboard.ResolveEffectiveStatus(us, watched, primary.Count).ToString();
                statusCounts[status] = statusCounts.GetValueOrDefault(status) + 1;

                foreach (var genre in GetDashboard.SplitCsv(us.Show.Genres))
                {
                    genreCounts[genre] = genreCounts.GetValueOrDefault(genre) + 1;
                }
            }

            var totalMinutes = userEpisodes.Sum(ue =>
                ue.Episode.Runtime > 0
                    ? ue.Episode.Runtime
                    : GetDashboard.ParseRunTimeMinutes(ue.Episode.Season.Show.RunTime));

            var ratedShows = trackedShows.Where(us => us.Rating.HasValue).ToList();
            var timelineEpisodes = userEpisodes.Where(ue => !ue.ExcludeFromTimeline).ToList();

            var dailyActivity = timelineEpisodes
                .GroupBy(ue => ue.WatchedAt.Date)
                .OrderBy(g => g.Key)
                .Select(g => new ActivityPointDto
                {
                    Date = g.Key.ToString("yyyy-MM-dd"),
                    Episodes = g.Count(),
                    Minutes = g.Sum(ue =>
                        ue.Episode.Runtime > 0
                            ? ue.Episode.Runtime
                            : GetDashboard.ParseRunTimeMinutes(ue.Episode.Season.Show.RunTime))
                })
                .ToList();

            var uniqueDays = timelineEpisodes.Select(ue => ue.WatchedAt.Date).Distinct().OrderBy(d => d).ToList();
            int longestStreak = 0;
            int runningStreak = 0;
            for (int i = 0; i < uniqueDays.Count; i++)
            {
                if (i == 0 || (uniqueDays[i] - uniqueDays[i - 1]).Days == 1)
                    runningStreak++;
                else
                    runningStreak = 1;

                if (runningStreak > longestStreak)
                    longestStreak = runningStreak;
            }

            var ratingBuckets = Enumerable.Range(1, 5)
                .Select(star => new RatingBucketDto
                {
                    Rating = star,
                    Count = ratedShows.Count(us => Math.Round(us.Rating!.Value, MidpointRounding.AwayFromZero) == star)
                })
                .ToList();

            var dto = new ShowStatsDto
            {
                TotalTracked = trackedShows.Count,
                SeriesCount = trackedShows.Count(us => us.Show.MediaType != "movie"),
                MoviesCount = trackedShows.Count(us => us.Show.MediaType == "movie"),
                TotalWatchedEpisodes = userEpisodes.Count,
                TotalWatchedMinutes = totalMinutes,
                AverageRating = ratedShows.Any() ? Math.Round(ratedShows.Average(us => us.Rating!.Value), 2) : 0,
                RatedCount = ratedShows.Count,
                CurrentStreakDays = GetDashboard.ComputeCurrentStreakDays(timelineEpisodes.Select(ue => ue.WatchedAt)),
                LongestStreakDays = longestStreak,
                ExcludedFromTimelineCount = userEpisodes.Count(ue => ue.ExcludeFromTimeline),
                StatusBreakdown = statusCounts.Select(kv => new NamedCountDto { Name = kv.Key, Count = kv.Value }).ToList(),
                GenreBreakdown = genreCounts.OrderByDescending(kv => kv.Value).Take(10)
                    .Select(kv => new NamedCountDto { Name = kv.Key, Count = kv.Value }).ToList(),
                DailyActivity = dailyActivity,
                RatingDistribution = ratingBuckets
            };

            return Result<ShowStatsDto>.Success(dto);
        }
    }
}
