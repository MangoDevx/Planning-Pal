using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class CalendarsController(IDbContextFactory<AppDb> dbFactory) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ClientDtos.CalendarListDto>> GetCalendars([FromQuery] Guid? id, CancellationToken cancellationToken)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (user is null)
        {
            return Unauthorized();
        }

        IQueryable<DbCalendarModels.Calendar> query = db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .Where(c => c.UserId == user.Id);

        if (id.HasValue)
        {
            query = query.Where(c => c.Id == id.Value);
        }

        var calendars = await query
            .OrderByDescending(c => c.IsPriority)
            .ThenBy(c => c.Name)
            .ToListAsync(cancellationToken);

        var payload = new ClientDtos.CalendarListDto(
            user.Id,
            calendars.Select(ClientDtos.ToCalendarDto).ToArray());

        return Ok(payload);
    }

    [HttpPost]
    public async Task<ActionResult<ClientDtos.CalendarDto>> CreateCalendar([FromBody] ClientDtos.CreateCalendarRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            return BadRequest("Calendar payload is required.");
        }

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

        var colors = await db.Colors
            .AsNoTracking()
            .ToDictionaryAsync(c => c.Slug, c => c, StringComparer.OrdinalIgnoreCase, cancellationToken);

        if (colors.Count == 0)
        {
            return StatusCode(StatusCodes.Status500InternalServerError, "No colors configured.");
        }

        var defaultColorSlug = colors.Values.FirstOrDefault(c => c.IsDefault)?.Slug ?? colors.Values.First().Slug;

        var labelIds = (request.Tasks ?? Array.Empty<ClientDtos.CreateCalendarTaskRequest>())
            .Select(t => t.LabelId)
            .Where(id => id.HasValue)
            .Select(id => id!.Value)
            .Distinct()
            .ToArray();

        var labels = await db.Labels
            .AsNoTracking()
            .Include(l => l.Color)
            .Where(l => labelIds.Contains(l.Id) && l.UserId == user.Id)
            .ToDictionaryAsync(l => l.Id, l => l, cancellationToken);

        var id = request.Id != Guid.Empty ? request.Id : Guid.NewGuid();

        var calendar = new DbCalendarModels.Calendar
        {
            Id = id,
            UserId = user.Id,
            Name = string.IsNullOrWhiteSpace(request.Name) ? "Untitled calendar" : request.Name.Trim(),
            IsPriority = request.IsPriority ?? false,
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow,
        };

        var tasks = new List<DbCalendarModels.CalendarTask>();

        foreach (var reqTask in request.Tasks ?? Array.Empty<ClientDtos.CreateCalendarTaskRequest>())
        {
            var name = string.IsNullOrWhiteSpace(reqTask.Name) ? "Untitled task" : reqTask.Name.Trim();
            var labelId = reqTask.LabelId;
            DbLabelModels.Label? label = null;

            if (labelId.HasValue)
            {
                labels.TryGetValue(labelId.Value, out label);
            }

            string colorSlug;
            if (label is not null && label.Color is not null)
            {
                colorSlug = label.Color.Slug;
            }
            else if (!string.IsNullOrWhiteSpace(reqTask.Color) && colors.TryGetValue(reqTask.Color, out var manualColor))
            {
                colorSlug = manualColor.Slug;
            }
            else
            {
                colorSlug = defaultColorSlug;
            }

            var task = new DbCalendarModels.CalendarTask
            {
                Id = Guid.NewGuid(),
                CalendarId = calendar.Id,
                Name = name,
                Time = reqTask.Time,
                Offset = NormalizeOffset(reqTask.Offset, reqTask.Time),
                LabelId = label?.Id,
                LabelName = label?.Name,
                Color = colorSlug,
                Optional = reqTask.Optional,
                Weight = reqTask.Weight,
                LastUpdatedBy = reqTask.LastUpdatedBy,
                LastUpdatedAt = reqTask.LastUpdatedAt
            };

            tasks.Add(task);
        }

        foreach (var task in tasks)
        {
            calendar.Tasks.Add(task);
        }

        db.Calendars.Add(calendar);
        await db.SaveChangesAsync(cancellationToken);

        var dto = ClientDtos.ToCalendarDto(calendar);
        return Created($"/api/calendars/{dto.Id}", dto);
    }

    private static string? NormalizeOffset(string? rawOffset, DateTimeOffset time)
    {
        if (!string.IsNullOrWhiteSpace(rawOffset))
        {
            return rawOffset;
        }

        var offset = time.Offset;
        if (offset == TimeSpan.Zero)
        {
            return "Z";
        }

        var sign = offset >= TimeSpan.Zero ? "+" : "-";
        var absolute = offset.Duration();
        return $"{sign}{absolute:hh\\:mm}";
    }
}
