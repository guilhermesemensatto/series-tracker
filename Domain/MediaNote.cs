using System;

namespace Domain;

public class MediaNote
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string AppUserId { get; set; } = null!;
    public User AppUser { get; set; } = null!;

    public int ShowId { get; set; }
    public Show Show { get; set; } = null!;

    // Null SeasonNumber & Null EpisodeId => Show/Movie-level note
    // SeasonNumber set & Null EpisodeId => Season-level note
    // SeasonNumber set & EpisodeId set => Episode-level note
    public int? SeasonNumber { get; set; }
    public int? EpisodeId { get; set; }
    public Episode? Episode { get; set; }

    public string Content { get; set; } = string.Empty;
    public bool IsPublic { get; set; } = true;
    public bool ContainsSpoilers { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public ICollection<MediaNoteLike> Likes { get; set; } = new List<MediaNoteLike>();
}

public class MediaNoteLike
{
    public Guid NoteId { get; set; }
    public MediaNote Note { get; set; } = null!;

    public string AppUserId { get; set; } = null!;
    public User AppUser { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
