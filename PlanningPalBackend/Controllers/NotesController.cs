using System.Collections.Generic;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class NotesController(IDbContextFactory<AppDb> dbFactory) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ClientDtos.NoteDto>>> GetNotes([FromQuery] bool includeExpired = false, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        var now = DateTimeOffset.UtcNow;
        var query = db.Notes
            .AsNoTracking()
            .Where(n => n.UserId == user.Id);

        if (!includeExpired)
        {
            query = query.Where(n => !n.ExpiresAt.HasValue || n.ExpiresAt > now);
        }

        var notes = await query
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync(cancellationToken);

        return Ok(notes.Select(ClientDtos.ToNoteDto));
    }

    [HttpPost]
    public async Task<ActionResult<ClientDtos.NoteDto>> CreateNote([FromBody] ClientDtos.CreateNoteRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            return BadRequest("Request body required.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        var now = DateTimeOffset.UtcNow;
        var note = new DbNoteModels.Note
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Title = (request.Title ?? string.Empty).Trim(),
            Body = (request.Body ?? string.Empty).Trim(),
            CreatedAt = now,
            UpdatedAt = now,
            ExpiresAt = request.ExpiresAt,
        };

        db.Notes.Add(note);
        await db.SaveChangesAsync(cancellationToken);

        var dto = ClientDtos.ToNoteDto(note);
        return Created($"/api/notes/{note.Id}", dto);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ClientDtos.NoteDto>> UpdateNote(Guid id, [FromBody] ClientDtos.UpdateNoteRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            return BadRequest("Request body required.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        var note = await db.Notes.SingleOrDefaultAsync(n => n.Id == id && n.UserId == user.Id, cancellationToken);
        if (note is null)
        {
            return NotFound();
        }

        if (request.Title is not null)
        {
            note.Title = request.Title.Trim();
        }

        if (request.Body is not null)
        {
            note.Body = request.Body.Trim();
        }

        note.ExpiresAt = request.ExpiresAt;
        note.UpdatedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(cancellationToken);

        return Ok(ClientDtos.ToNoteDto(note));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteNote(Guid id, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        var note = await db.Notes.SingleOrDefaultAsync(n => n.Id == id && n.UserId == user.Id, cancellationToken);
        if (note is null)
        {
            return NotFound();
        }

        db.Notes.Remove(note);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
