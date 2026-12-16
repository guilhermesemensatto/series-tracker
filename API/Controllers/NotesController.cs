using Application.Notes;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

public class SaveNoteRequestDto
{
    public int ShowId { get; set; }
    public int? SeasonNumber { get; set; }
    public int? EpisodeId { get; set; }
    public string Content { get; set; } = string.Empty;
    public bool IsPublic { get; set; } = true;
    public bool ContainsSpoilers { get; set; } = false;
}

public class NotesController : BaseApiController
{
    [HttpGet("show/{showId}")]
    public async Task<IActionResult> GetNotes(
        int showId,
        [FromQuery] string scope = "show",
        [FromQuery] int? seasonNumber = null,
        [FromQuery] int? episodeId = null,
        [FromQuery] string filter = "all"
    )
    {
        return HandleResult(await Mediator.Send(new GetMediaNotes.Query
        {
            ShowId = showId,
            Scope = scope,
            SeasonNumber = seasonNumber,
            EpisodeId = episodeId,
            Filter = filter
        }));
    }

    [HttpPost]
    public async Task<IActionResult> CreateNote([FromBody] SaveNoteRequestDto body)
    {
        return HandleResult(await Mediator.Send(new SaveMediaNote.Command
        {
            ShowId = body.ShowId,
            SeasonNumber = body.SeasonNumber,
            EpisodeId = body.EpisodeId,
            Content = body.Content,
            IsPublic = body.IsPublic,
            ContainsSpoilers = body.ContainsSpoilers
        }));
    }

    [HttpPut("{noteId:guid}")]
    public async Task<IActionResult> UpdateNote(Guid noteId, [FromBody] SaveNoteRequestDto body)
    {
        return HandleResult(await Mediator.Send(new SaveMediaNote.Command
        {
            NoteId = noteId,
            ShowId = body.ShowId,
            SeasonNumber = body.SeasonNumber,
            EpisodeId = body.EpisodeId,
            Content = body.Content,
            IsPublic = body.IsPublic,
            ContainsSpoilers = body.ContainsSpoilers
        }));
    }

    [HttpDelete("{noteId:guid}")]
    public async Task<IActionResult> DeleteNote(Guid noteId)
    {
        return HandleResult(await Mediator.Send(new DeleteMediaNote.Command { NoteId = noteId }));
    }

    [HttpPost("{noteId:guid}/like")]
    public async Task<IActionResult> ToggleLike(Guid noteId)
    {
        return HandleResult(await Mediator.Send(new ToggleMediaNoteLike.Command { NoteId = noteId }));
    }
}
