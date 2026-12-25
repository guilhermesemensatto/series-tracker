using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Shows;

public class CheckInEpisode
{
    public class Command : IRequest<Result<Unit>>
    {
        public int ShowId { get; set; }
        public int EpisodeId { get; set; }
        public string DateMode { get; set; } = "now"; // "now" | "airDate" | "custom" | "unknownPast"
        public string? CustomDate { get; set; }
        public bool UpdateOnly { get; set; } = false;
        /// <summary>
        /// When null, preserves legacy toggle behavior (used by the web UI).
        /// When true/false, enforces the desired watched state idempotently (used by MCP tools).
        /// </summary>
        public bool? DesiredWatchedState { get; set; }
    }

    public class Handler : IRequestHandler<Command, Result<Unit>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<Unit>> Handle(Command request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var episodeEntity = await _context.Episodes
                .FirstOrDefaultAsync(e => e.Id == request.EpisodeId, cancellationToken);

            if (episodeEntity == null)
                return Result<Unit>.Failure("Episode not found", 404);

            var existingCheckin = await _context.UserEpisodes.FindAsync(user.Id, request.EpisodeId);
            bool markedWatched;

            var (watchedAt, excludeFromTimeline, dateSource) = ResolveWatchDate(
                request.DateMode,
                request.CustomDate,
                episodeEntity.AirDate
            );

            if (request.DesiredWatchedState.HasValue)
            {
                if (request.DesiredWatchedState.Value)
                {
                    if (existingCheckin == null)
                    {
                        _context.UserEpisodes.Add(new UserEpisode
                        {
                            AppUser = user,
                            EpisodeId = request.EpisodeId,
                            WatchedAt = watchedAt,
                            ExcludeFromTimeline = excludeFromTimeline,
                            DateSource = dateSource
                        });
                    }
                    else if (request.UpdateOnly)
                    {
                        existingCheckin.WatchedAt = watchedAt;
                        existingCheckin.ExcludeFromTimeline = excludeFromTimeline;
                        existingCheckin.DateSource = dateSource;
                    }
                    markedWatched = true;
                }
                else
                {
                    if (existingCheckin != null)
                    {
                        _context.UserEpisodes.Remove(existingCheckin);
                    }
                    markedWatched = false;
                }
            }
            else if (existingCheckin != null && !request.UpdateOnly)
            {
                _context.UserEpisodes.Remove(existingCheckin);
                markedWatched = false;
            }
            else if (existingCheckin != null && request.UpdateOnly)
            {
                existingCheckin.WatchedAt = watchedAt;
                existingCheckin.ExcludeFromTimeline = excludeFromTimeline;
                existingCheckin.DateSource = dateSource;
                markedWatched = true;
            }
            else
            {
                _context.UserEpisodes.Add(new UserEpisode
                {
                    AppUser = user,
                    EpisodeId = request.EpisodeId,
                    WatchedAt = watchedAt,
                    ExcludeFromTimeline = excludeFromTimeline,
                    DateSource = dateSource
                });
                markedWatched = true;
            }

            await _context.SaveChangesAsync(cancellationToken);

            // Auto-sync user show status if user hasn't dropped it
            var userShow = await _context.UserShows
                .Include(us => us.Show)
                .ThenInclude(s => s.Seasons)
                .ThenInclude(sec => sec.Episodes)
                .FirstOrDefaultAsync(us => us.AppUserId == user.Id && us.ShowId == request.ShowId, cancellationToken);

            if (userShow != null && userShow.Status != UserShowStatus.Dropped)
            {
                var regular = userShow.Show.Seasons.Where(s => s.SeasonNumber > 0).SelectMany(s => s.Episodes).ToList();
                var primary = regular.Any() ? regular : userShow.Show.Seasons.SelectMany(s => s.Episodes).ToList();
                var primaryIds = primary.Select(e => e.Id).ToHashSet();

                var watchedCount = await _context.UserEpisodes
                    .CountAsync(ue => ue.AppUserId == user.Id && primaryIds.Contains(ue.EpisodeId), cancellationToken);

                if (primary.Count > 0 && watchedCount >= primary.Count)
                {
                    userShow.Status = UserShowStatus.Completed;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
                else if (markedWatched && (userShow.Status == UserShowStatus.PlanToWatch || userShow.Status == UserShowStatus.Paused || userShow.Status == UserShowStatus.Completed))
                {
                    userShow.Status = UserShowStatus.Watching;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
                else if (!markedWatched && watchedCount == 0 && userShow.Status == UserShowStatus.Completed)
                {
                    userShow.Status = UserShowStatus.PlanToWatch;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }
                else if (!markedWatched && userShow.Status == UserShowStatus.Completed)
                {
                    userShow.Status = UserShowStatus.Watching;
                    userShow.UpdatedAt = DateTime.UtcNow;
                }

                await _context.SaveChangesAsync(cancellationToken);
            }

            return Result<Unit>.Success(Unit.Value);
        }

        public static (DateTime WatchedAt, bool ExcludeFromTimeline, string DateSource) ResolveWatchDate(
            string? mode,
            string? customDate,
            DateTime? episodeAirDate
        )
        {
            var normalized = (mode ?? "now").Trim().ToLowerInvariant();
            switch (normalized)
            {
                case "airdate":
                    return (
                        episodeAirDate.HasValue
                            ? DateTime.SpecifyKind(episodeAirDate.Value.Date.AddHours(12), DateTimeKind.Utc)
                            : DateTime.UtcNow,
                        false,
                        "AirDate"
                    );
                case "custom":
                    if (!string.IsNullOrWhiteSpace(customDate) && DateTime.TryParse(customDate, out var parsed))
                    {
                        return (
                            DateTime.SpecifyKind(parsed.Date.AddHours(12), DateTimeKind.Utc),
                            false,
                            "Custom"
                        );
                    }
                    return (DateTime.UtcNow, false, "Exact");
                case "unknownpast":
                    return (
                        episodeAirDate.HasValue
                            ? DateTime.SpecifyKind(episodeAirDate.Value.Date.AddHours(12), DateTimeKind.Utc)
                            : DateTime.UtcNow,
                        true,
                        "UnknownPast"
                    );
                default:
                    return (DateTime.UtcNow, false, "Exact");
            }
        }
    }
}
