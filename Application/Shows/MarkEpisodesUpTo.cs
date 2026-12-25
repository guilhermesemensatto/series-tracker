using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class MarkEpisodesUpToResultDto
{
    public int ShowId { get; set; }
    public string ShowName { get; set; } = string.Empty;
    public int TargetSeasonNumber { get; set; }
    public int? TargetEpisodeNumber { get; set; }
    public int NewlyMarkedCount { get; set; }
    public int AlreadyWatchedCount { get; set; }
    public int WatchedEpisodes { get; set; }
    public int TotalEpisodes { get; set; }
    public string UserStatus { get; set; } = string.Empty;
    public string? NextEpisodeCode { get; set; }
    public string? NextEpisodeTitle { get; set; }
}

public class MarkEpisodesUpTo
{
    public class Command : IRequest<Result<MarkEpisodesUpToResultDto>>
    {
        public int ShowId { get; set; }
        public int SeasonNumber { get; set; }
        /// <summary>
        /// Inclusive episode number inside SeasonNumber. When null or &lt;= 0, marks all aired episodes of SeasonNumber.
        /// </summary>
        public int? EpisodeNumber { get; set; }
        public bool IncludePreviousSeasons { get; set; } = true;
        public string DateMode { get; set; } = "unknownPast"; // "now" | "airDate" | "custom" | "unknownPast"
        public string? CustomDate { get; set; }
    }

    public class Handler(AppDbContext context, IUserAccessor userAccessor)
        : IRequestHandler<Command, Result<MarkEpisodesUpToResultDto>>
    {
        public async Task<Result<MarkEpisodesUpToResultDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var user = await userAccessor.GetUserAsync();
            if (user == null) return null!;

            if (request.SeasonNumber <= 0)
                return Result<MarkEpisodesUpToResultDto>.Failure("SeasonNumber must be 1 or greater.", 400);

            var show = await context.Shows
                .Include(s => s.Seasons)
                .ThenInclude(sec => sec.Episodes)
                .FirstOrDefaultAsync(s => s.Id == request.ShowId, cancellationToken);

            if (show == null)
                return Result<MarkEpisodesUpToResultDto>.Failure("Show not found.", 404);

            var userShow = await context.UserShows
                .FirstOrDefaultAsync(us => us.AppUserId == user.Id && us.ShowId == request.ShowId, cancellationToken);

            if (userShow == null)
                return Result<MarkEpisodesUpToResultDto>.Failure("You must add the show to your library first.", 400);

            var targetSeason = show.Seasons.FirstOrDefault(s => s.SeasonNumber == request.SeasonNumber);
            if (targetSeason == null)
                return Result<MarkEpisodesUpToResultDto>.Failure($"Season {request.SeasonNumber} not found for '{show.Name}'.", 404);

            var targetEpisodeNumber = request.EpisodeNumber.HasValue && request.EpisodeNumber.Value > 0
                ? request.EpisodeNumber.Value
                : (int?)null;

            if (targetEpisodeNumber.HasValue &&
                !targetSeason.Episodes.Any(e => e.EpisodeNumber == targetEpisodeNumber.Value))
            {
                return Result<MarkEpisodesUpToResultDto>.Failure(
                    $"Episode S{request.SeasonNumber:D2}E{targetEpisodeNumber.Value:D2} not found for '{show.Name}'.",
                    404);
            }

            var todayUtc = DateTime.UtcNow.Date;
            var regularSeasons = show.Seasons
                .Where(s => s.SeasonNumber > 0)
                .OrderBy(s => s.SeasonNumber)
                .ToList();
            var primarySeasons = regularSeasons.Any()
                ? regularSeasons
                : show.Seasons.OrderBy(s => s.SeasonNumber).ToList();

            var candidateSeasons = primarySeasons.Where(s =>
                request.IncludePreviousSeasons
                    ? s.SeasonNumber <= request.SeasonNumber
                    : s.SeasonNumber == request.SeasonNumber);

            var episodesToMark = new List<(Season Season, Episode Episode)>();
            foreach (var sec in candidateSeasons)
            {
                foreach (var ep in sec.Episodes.OrderBy(e => e.EpisodeNumber))
                {
                    if (sec.SeasonNumber == request.SeasonNumber &&
                        targetEpisodeNumber.HasValue &&
                        ep.EpisodeNumber > targetEpisodeNumber.Value)
                    {
                        continue;
                    }

                    // Allow explicitly targeted episodes even if air date is missing; skip clearly future episodes in batch.
                    var isExplicitTarget = sec.SeasonNumber == request.SeasonNumber &&
                                           targetEpisodeNumber.HasValue &&
                                           ep.EpisodeNumber == targetEpisodeNumber.Value;
                    if (!isExplicitTarget && ep.AirDate.HasValue && ep.AirDate.Value.Date > todayUtc)
                        continue;

                    episodesToMark.Add((sec, ep));
                }
            }

            var allPrimaryEpisodes = primarySeasons
                .SelectMany(s => s.Episodes.OrderBy(e => e.EpisodeNumber).Select(e => (Season: s, Episode: e)))
                .ToList();
            var primaryIds = allPrimaryEpisodes.Select(x => x.Episode.Id).ToHashSet();

            var existingWatchedIds = (await context.UserEpisodes
                .Where(ue => ue.AppUserId == user.Id && primaryIds.Contains(ue.EpisodeId))
                .Select(ue => ue.EpisodeId)
                .ToListAsync(cancellationToken))
                .ToHashSet();

            var newlyMarked = 0;
            var alreadyWatched = 0;

            foreach (var (sec, ep) in episodesToMark)
            {
                if (existingWatchedIds.Contains(ep.Id))
                {
                    alreadyWatched++;
                    continue;
                }

                var (watchedAt, excludeFromTimeline, dateSource) = CheckInEpisode.Handler.ResolveWatchDate(
                    request.DateMode,
                    request.CustomDate,
                    ep.AirDate ?? sec.AirDate
                );

                context.UserEpisodes.Add(new UserEpisode
                {
                    AppUserId = user.Id,
                    EpisodeId = ep.Id,
                    WatchedAt = watchedAt,
                    ExcludeFromTimeline = excludeFromTimeline,
                    DateSource = dateSource
                });

                existingWatchedIds.Add(ep.Id);
                newlyMarked++;
            }

            var totalWatched = existingWatchedIds.Count;
            if (userShow.Status != UserShowStatus.Dropped)
            {
                if (allPrimaryEpisodes.Count > 0 && totalWatched >= allPrimaryEpisodes.Count)
                {
                    userShow.Status = UserShowStatus.Completed;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
                else if (totalWatched > 0)
                {
                    userShow.Status = UserShowStatus.Watching;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
            }

            await context.SaveChangesAsync(cancellationToken);

            var nextUp = allPrimaryEpisodes.FirstOrDefault(x =>
                !existingWatchedIds.Contains(x.Episode.Id) &&
                x.Episode.AirDate.HasValue &&
                x.Episode.AirDate.Value.Date <= todayUtc);

            if (nextUp.Episode == null)
            {
                nextUp = allPrimaryEpisodes.FirstOrDefault(x => !existingWatchedIds.Contains(x.Episode.Id));
            }

            return Result<MarkEpisodesUpToResultDto>.Success(new MarkEpisodesUpToResultDto
            {
                ShowId = show.Id,
                ShowName = show.Name,
                TargetSeasonNumber = request.SeasonNumber,
                TargetEpisodeNumber = targetEpisodeNumber,
                NewlyMarkedCount = newlyMarked,
                AlreadyWatchedCount = alreadyWatched,
                WatchedEpisodes = totalWatched,
                TotalEpisodes = allPrimaryEpisodes.Count,
                UserStatus = userShow.Status.ToString(),
                NextEpisodeCode = nextUp.Episode != null
                    ? $"S{nextUp.Season.SeasonNumber:D2}E{nextUp.Episode.EpisodeNumber:D2}"
                    : null,
                NextEpisodeTitle = nextUp.Episode?.Name
            });
        }
    }
}
