using Application.Core;
using Application.Interfaces;
using Domain;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Persistence;

namespace Application.Notes;

public class MediaNoteDto
{
    public Guid Id { get; set; }
    public int ShowId { get; set; }
    public int? SeasonNumber { get; set; }
    public int? EpisodeId { get; set; }
    public string Content { get; set; } = string.Empty;
    public bool IsPublic { get; set; }
    public bool ContainsSpoilers { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    // Anonymous community author info (never exposes email)
    public string AuthorHandle { get; set; } = string.Empty;
    public string? AuthorAvatar { get; set; }
    public bool IsOwner { get; set; }
    public int LikeCount { get; set; }
    public bool LikedByMe { get; set; }
}

public class GetMediaNotes
{
    public class Query : IRequest<Result<List<MediaNoteDto>>>
    {
        public int ShowId { get; set; }
        public string Scope { get; set; } = "show"; // "show" | "season" | "episode"
        public int? SeasonNumber { get; set; }
        public int? EpisodeId { get; set; }
        public string Filter { get; set; } = "all"; // "all" | "mine" | "community"
    }

    public class Handler : IRequestHandler<Query, Result<List<MediaNoteDto>>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<List<MediaNoteDto>>> Handle(Query request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var query = _context.MediaNotes
                .Include(n => n.AppUser)
                .Include(n => n.Likes)
                .Where(n => n.ShowId == request.ShowId);

            var scope = (request.Scope ?? "show").Trim().ToLowerInvariant();
            if (scope == "episode" && request.EpisodeId.HasValue)
            {
                query = query.Where(n => n.EpisodeId == request.EpisodeId.Value);
            }
            else if (scope == "season" && request.SeasonNumber.HasValue)
            {
                query = query.Where(n => n.SeasonNumber == request.SeasonNumber.Value && n.EpisodeId == null);
            }
            else
            {
                query = query.Where(n => n.SeasonNumber == null && n.EpisodeId == null);
            }

            var filter = (request.Filter ?? "all").Trim().ToLowerInvariant();
            if (filter == "mine")
            {
                query = query.Where(n => n.AppUserId == user.Id);
            }
            else if (filter == "community")
            {
                query = query.Where(n => n.IsPublic && n.AppUserId != user.Id);
            }
            else
            {
                query = query.Where(n => n.IsPublic || n.AppUserId == user.Id);
            }

            var items = await query
                .OrderByDescending(n => n.AppUserId == user.Id)
                .ThenByDescending(n => n.Likes.Count)
                .ThenByDescending(n => n.CreatedAt)
                .Select(n => new MediaNoteDto
                {
                    Id = n.Id,
                    ShowId = n.ShowId,
                    SeasonNumber = n.SeasonNumber,
                    EpisodeId = n.EpisodeId,
                    Content = n.Content,
                    IsPublic = n.IsPublic,
                    ContainsSpoilers = n.ContainsSpoilers,
                    CreatedAt = n.CreatedAt,
                    UpdatedAt = n.UpdatedAt,
                    AuthorHandle = string.IsNullOrWhiteSpace(n.AppUser.PublicHandle) ? "anon_viewer" : n.AppUser.PublicHandle,
                    AuthorAvatar = n.AppUser.ImageUrl,
                    IsOwner = n.AppUserId == user.Id,
                    LikeCount = n.Likes.Count,
                    LikedByMe = n.Likes.Any(l => l.AppUserId == user.Id)
                })
                .ToListAsync(cancellationToken);

            return Result<List<MediaNoteDto>>.Success(items);
        }
    }
}

public class SaveMediaNote
{
    public class Command : IRequest<Result<MediaNoteDto>>
    {
        public Guid? NoteId { get; set; }
        public int ShowId { get; set; }
        public int? SeasonNumber { get; set; }
        public int? EpisodeId { get; set; }
        public string Content { get; set; } = string.Empty;
        public bool IsPublic { get; set; } = true;
        public bool ContainsSpoilers { get; set; } = false;
    }

    public class Handler : IRequestHandler<Command, Result<MediaNoteDto>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<MediaNoteDto>> Handle(Command request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var content = (request.Content ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(content))
                return Result<MediaNoteDto>.Failure("Note content cannot be empty.", 400);

            if (content.Length > 2000)
                return Result<MediaNoteDto>.Failure("Note content must be 2000 characters or fewer.", 400);

            MediaNote note;
            if (request.NoteId.HasValue)
            {
                var existing = await _context.MediaNotes
                    .Include(n => n.Likes)
                    .FirstOrDefaultAsync(n => n.Id == request.NoteId.Value && n.AppUserId == user.Id, cancellationToken);

                if (existing == null)
                    return Result<MediaNoteDto>.Failure("Note not found or not authorized.", 404);

                existing.Content = content;
                existing.IsPublic = request.IsPublic;
                existing.ContainsSpoilers = request.ContainsSpoilers;
                existing.UpdatedAt = DateTime.UtcNow;
                note = existing;
            }
            else
            {
                var showExists = await _context.Shows.AnyAsync(s => s.Id == request.ShowId, cancellationToken);
                if (!showExists)
                    return Result<MediaNoteDto>.Failure("Show not found.", 404);

                note = new MediaNote
                {
                    AppUserId = user.Id,
                    ShowId = request.ShowId,
                    SeasonNumber = request.SeasonNumber,
                    EpisodeId = request.EpisodeId,
                    Content = content,
                    IsPublic = request.IsPublic,
                    ContainsSpoilers = request.ContainsSpoilers,
                    CreatedAt = DateTime.UtcNow
                };
                _context.MediaNotes.Add(note);
            }

            await _context.SaveChangesAsync(cancellationToken);

            return Result<MediaNoteDto>.Success(new MediaNoteDto
            {
                Id = note.Id,
                ShowId = note.ShowId,
                SeasonNumber = note.SeasonNumber,
                EpisodeId = note.EpisodeId,
                Content = note.Content,
                IsPublic = note.IsPublic,
                ContainsSpoilers = note.ContainsSpoilers,
                CreatedAt = note.CreatedAt,
                UpdatedAt = note.UpdatedAt,
                AuthorHandle = string.IsNullOrWhiteSpace(user.PublicHandle) ? "anon_viewer" : user.PublicHandle,
                AuthorAvatar = user.ImageUrl,
                IsOwner = true,
                LikeCount = note.Likes.Count,
                LikedByMe = note.Likes.Any(l => l.AppUserId == user.Id)
            });
        }
    }
}

public class DeleteMediaNote
{
    public class Command : IRequest<Result<Unit>>
    {
        public Guid NoteId { get; set; }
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

            var note = await _context.MediaNotes
                .FirstOrDefaultAsync(n => n.Id == request.NoteId && n.AppUserId == user.Id, cancellationToken);

            if (note == null)
                return Result<Unit>.Failure("Note not found.", 404);

            _context.MediaNotes.Remove(note);
            await _context.SaveChangesAsync(cancellationToken);
            return Result<Unit>.Success(Unit.Value);
        }
    }
}

public class ToggleMediaNoteLike
{
    public class LikeResultDto
    {
        public int LikeCount { get; set; }
        public bool LikedByMe { get; set; }
    }

    public class Command : IRequest<Result<LikeResultDto>>
    {
        public Guid NoteId { get; set; }
    }

    public class Handler : IRequestHandler<Command, Result<LikeResultDto>>
    {
        private readonly AppDbContext _context;
        private readonly IUserAccessor _userAccessor;

        public Handler(AppDbContext context, IUserAccessor userAccessor)
        {
            _context = context;
            _userAccessor = userAccessor;
        }

        public async Task<Result<LikeResultDto>> Handle(Command request, CancellationToken cancellationToken)
        {
            var user = await _userAccessor.GetUserAsync();
            if (user == null) return null!;

            var note = await _context.MediaNotes
                .Include(n => n.Likes)
                .FirstOrDefaultAsync(n => n.Id == request.NoteId && (n.IsPublic || n.AppUserId == user.Id), cancellationToken);

            if (note == null)
                return Result<LikeResultDto>.Failure("Note not found.", 404);

            var existingLike = note.Likes.FirstOrDefault(l => l.AppUserId == user.Id);
            bool likedByMe;
            if (existingLike != null)
            {
                _context.MediaNoteLikes.Remove(existingLike);
                likedByMe = false;
            }
            else
            {
                _context.MediaNoteLikes.Add(new MediaNoteLike
                {
                    NoteId = note.Id,
                    AppUserId = user.Id,
                    CreatedAt = DateTime.UtcNow
                });
                likedByMe = true;
            }

            await _context.SaveChangesAsync(cancellationToken);
            var count = await _context.MediaNoteLikes.CountAsync(l => l.NoteId == note.Id, cancellationToken);

            return Result<LikeResultDto>.Success(new LikeResultDto
            {
                LikeCount = count,
                LikedByMe = likedByMe
            });
        }
    }
}
