using System.Collections.Generic;
using System.Linq;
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
public sealed class LabelsController(IDbContextFactory<AppDb> dbFactory) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ClientDtos.LabelDto>>> GetLabels(CancellationToken cancellationToken = default)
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

        var labels = await db.Labels
            .AsNoTracking()
            .Include(l => l.Color)
            .Where(l => l.UserId == user.Id)
            .OrderBy(l => l.Name)
            .ToListAsync(cancellationToken);

        return Ok(labels.Select(ClientDtos.ToLabelDto));
    }

    [HttpPost]
    public async Task<ActionResult<ClientDtos.LabelDto>> CreateLabel([FromBody] ClientDtos.CreateLabelRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            return BadRequest("Request body required.");
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest("Label name is required.");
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

        var trimmedName = request.Name.Trim();
        var exists = await db.Labels.AnyAsync(l => l.UserId == user.Id && l.Name.ToLower() == trimmedName.ToLower(), cancellationToken);
        if (exists)
        {
            return Conflict("A label with that name already exists.");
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

        var label = new DbLabelModels.Label
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            ColorId = color?.Id,
            Name = trimmedName,
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow,
        };

        db.Labels.Add(label);
        await db.SaveChangesAsync(cancellationToken);

        await db.Entry(label).Reference(l => l.Color).LoadAsync(cancellationToken);
        var dto = ClientDtos.ToLabelDto(label);
        return Created($"/api/labels/{label.Id}", dto);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ClientDtos.LabelDto>> UpdateLabel(Guid id, [FromBody] ClientDtos.UpdateLabelRequest request, CancellationToken cancellationToken = default)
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

        var label = await db.Labels.SingleOrDefaultAsync(l => l.Id == id && l.UserId == user.Id, cancellationToken);
        if (label is null)
        {
            return NotFound();
        }

        if (request.Name is not null)
        {
            var trimmed = request.Name.Trim();
            if (string.IsNullOrWhiteSpace(trimmed))
            {
                return BadRequest("Label name cannot be empty.");
            }

            var nameExists = await db.Labels
                .AnyAsync(l => l.UserId == user.Id && l.Id != id && l.Name.ToLower() == trimmed.ToLower(), cancellationToken);
            if (nameExists)
            {
                return Conflict("A label with that name already exists.");
            }

            label.Name = trimmed;
        }

        if (request.RemoveColor)
        {
            label.ColorId = null;
        }
        else if (request.ColorId.HasValue)
        {
            var color = await db.Colors.SingleOrDefaultAsync(c => c.Id == request.ColorId.Value, cancellationToken);
            if (color is null)
            {
                return BadRequest("Selected color is not available.");
            }

            label.ColorId = color.Id;
        }

        label.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        await db.Entry(label).Reference(l => l.Color).LoadAsync(cancellationToken);
        return Ok(ClientDtos.ToLabelDto(label));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteLabel(Guid id, CancellationToken cancellationToken = default)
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

        var label = await db.Labels.SingleOrDefaultAsync(l => l.Id == id && l.UserId == user.Id, cancellationToken);
        if (label is null)
        {
            return NotFound();
        }

        db.Labels.Remove(label);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
