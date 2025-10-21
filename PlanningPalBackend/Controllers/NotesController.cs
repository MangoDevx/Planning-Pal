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
    public async Task<ActionResult<IEnumerable<ClientDtos.NoteDto>>> GetNotes(CancellationToken cancellationToken = default)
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

        var notes = await db.Notes
            .AsNoTracking()
            .Where(n => n.UserId == user.Id)
            .Include(n => n.Color)
            .ToListAsync(cancellationToken);

        var now = DateTimeOffset.UtcNow;
        var visible = notes
            .Where(n => !n.ExpiresAt.HasValue || n.ExpiresAt.Value > now)
            .OrderByDescending(n => n.CreatedAt)
            .ToList();

        return Ok(visible.Select(ClientDtos.ToNoteDto));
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

        DbColorModels.Color? color = null;
        if (request.ColorId.HasValue)
        {
            color = await db.Colors.SingleOrDefaultAsync(c => c.Id == request.ColorId.Value, cancellationToken);
            if (color is null)
            {
                return BadRequest("Selected color is not available.");
            }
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
            ColorId = color?.Id,
        };

        db.Notes.Add(note);
        await db.SaveChangesAsync(cancellationToken);

        await db.Entry(note).Reference(n => n.Color).LoadAsync(cancellationToken);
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

        var note = await db.Notes.Include(n => n.Color).SingleOrDefaultAsync(n => n.Id == id && n.UserId == user.Id, cancellationToken);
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

        if (request.RemoveColor)
        {
            note.ColorId = null;
        }
        else if (request.ColorId.HasValue)
        {
            var color = await db.Colors.SingleOrDefaultAsync(c => c.Id == request.ColorId.Value, cancellationToken);
            if (color is null)
            {
                return BadRequest("Selected color is not available.");
            }
            note.ColorId = color.Id;
        }

        note.UpdatedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(cancellationToken);

        await db.Entry(note).Reference(n => n.Color).LoadAsync(cancellationToken);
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
