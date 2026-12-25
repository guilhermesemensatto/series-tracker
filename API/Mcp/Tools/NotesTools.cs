using System.ComponentModel;
using Application.Interfaces;
using Application.Notes;
using MediatR;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol;
using ModelContextProtocol.Server;
using Persistence;

namespace API.Mcp.Tools;

[McpServerToolType]
public sealed class NotesTools(
    IMediator mediator,
    AppDbContext db,
    IUserAccessor userAccessor,
    IHttpContextAccessor httpContextAccessor)
{
    [McpServerTool(
        Name = "get_show_notes",
        Title = "Get Show, Season, or Episode Notes",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false)]
    [Description(
        "Reads personal and/or community notes for a tracked series, season, or episode. " +
        "Filter supports 'all', 'mine', or 'community'. Never exposes user emails.")]
    public async Task<string> GetShowNotes(
        [Description("Internal SeriesTracker showId. Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library. Optional if showId is provided.")]
        string? showName = null,
        [Description("Note scope: 'show' (default), 'season', or 'episode'.")]
        string scope = "show",
        [Description("Season number (required when scope='season' or scope='episode').")]
        int? seasonNumber = null,
        [Description("Episode number within seasonNumber (used when scope='episode').")]
        int? episodeNumber = null,
        [Description("Filter: 'all' (default), 'mine', or 'community'.")]
        string filter = "all",
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeRead);

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);
        int? resolvedEpisodeId = null;

        if (string.Equals(scope, "episode", StringComparison.OrdinalIgnoreCase))
        {
            if (!seasonNumber.HasValue || !episodeNumber.HasValue)
                throw new McpException("seasonNumber and episodeNumber are required when scope='episode'.");

            resolvedEpisodeId = await db.Episodes
                .AsNoTracking()
                .Where(e => e.Season.ShowId == resolved.ShowId
                         && e.Season.SeasonNumber == seasonNumber.Value
                         && e.EpisodeNumber == episodeNumber.Value)
                .Select(e => (int?)e.Id)
                .FirstOrDefaultAsync(ct);

            if (!resolvedEpisodeId.HasValue)
                throw new McpException($"Episode S{seasonNumber.Value:D2}E{episodeNumber.Value:D2} not found for '{resolved.ShowName}'.");
        }

        var notes = McpToolHelpers.UnwrapResult(
            await mediator.Send(new GetMediaNotes.Query
            {
                ShowId = resolved.ShowId,
                Scope = scope,
                SeasonNumber = seasonNumber,
                EpisodeId = resolvedEpisodeId,
                Filter = filter
            }, ct),
            "Failed to load notes.");

        var items = notes.Take(25).Select(n => new
        {
            noteId = n.Id,
            content = n.Content,
            isMine = n.IsOwner,
            isPublic = n.IsPublic,
            containsSpoilers = n.ContainsSpoilers,
            authorHandle = n.AuthorHandle,
            likeCount = n.LikeCount,
            createdAt = n.CreatedAt.ToString("yyyy-MM-dd")
        }).ToList();

        return McpToolHelpers.ToJson(new
        {
            showId = resolved.ShowId,
            showName = resolved.ShowName,
            scope,
            seasonNumber,
            episodeNumber,
            count = items.Count,
            notes = items
        });
    }

    [McpServerTool(
        Name = "add_show_note",
        Title = "Add Note to Show, Season, or Episode",
        ReadOnly = false,
        Destructive = false,
        Idempotent = false,
        OpenWorld = false)]
    [Description(
        "Creates a new review/note on a tracked series, season, or episode. " +
        "Defaults to private (isPublic=false) unless the user asks to share it publicly with the community.")]
    public async Task<string> AddShowNote(
        [Description("Note text content (max 2000 characters).")]
        string content,
        [Description("Internal SeriesTracker showId. Optional if showName is provided.")]
        int? showId = null,
        [Description("Title name in the user's library. Optional if showId is provided.")]
        string? showName = null,
        [Description("Optional season number to attach the note to a specific season or episode.")]
        int? seasonNumber = null,
        [Description("Optional episode number (requires seasonNumber) to attach the note to a specific episode.")]
        int? episodeNumber = null,
        [Description("Whether the note is visible publicly to the community (default false for privacy).")]
        bool isPublic = false,
        [Description("Whether the note contains spoilers (default false).")]
        bool containsSpoilers = false,
        CancellationToken ct = default)
    {
        McpToolHelpers.EnsureScope(httpContextAccessor, McpAuthConstants.ScopeWrite);

        var resolved = await McpToolHelpers.ResolveTrackedShowAsync(db, userAccessor, showId, showName, ct);
        int? resolvedEpisodeId = null;

        if (episodeNumber.HasValue)
        {
            if (!seasonNumber.HasValue)
                throw new McpException("seasonNumber is required when attaching a note to an episodeNumber.");

            resolvedEpisodeId = await db.Episodes
                .AsNoTracking()
                .Where(e => e.Season.ShowId == resolved.ShowId
                         && e.Season.SeasonNumber == seasonNumber.Value
                         && e.EpisodeNumber == episodeNumber.Value)
                .Select(e => (int?)e.Id)
                .FirstOrDefaultAsync(ct);

            if (!resolvedEpisodeId.HasValue)
                throw new McpException($"Episode S{seasonNumber.Value:D2}E{episodeNumber.Value:D2} not found for '{resolved.ShowName}'.");
        }

        var created = McpToolHelpers.UnwrapResult(
            await mediator.Send(new SaveMediaNote.Command
            {
                ShowId = resolved.ShowId,
                SeasonNumber = seasonNumber,
                EpisodeId = resolvedEpisodeId,
                Content = content,
                IsPublic = isPublic,
                ContainsSpoilers = containsSpoilers
            }, ct),
            "Failed to save note.");

        return McpToolHelpers.ToJson(new
        {
            noteId = created.Id,
            showId = created.ShowId,
            showName = resolved.ShowName,
            seasonNumber = created.SeasonNumber,
            episodeNumber,
            content = created.Content,
            isPublic = created.IsPublic,
            containsSpoilers = created.ContainsSpoilers,
            createdAt = created.CreatedAt
        });
    }
}
