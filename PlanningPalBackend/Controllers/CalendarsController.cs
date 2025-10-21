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
    [HttpGet("list")]
    public async Task<ActionResult<ClientDtos.CalendarListDto>> GetUserCalendarList(CancellationToken cancellationToken = default)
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

        var calendars = await db.Calendars
            .AsNoTracking()
            .Where(c => c.UserId == user.Id)
            .OrderByDescending(c => c.IsPriority)
            .ThenBy(c => c.Name)
            .Select(c => new
            {
                Calendar = c,
                TaskCount = c.Tasks.Count
            })
            .ToListAsync(cancellationToken);

        var payload = new ClientDtos.CalendarListDto(
            user.Id,
            calendars
                .Select(c => ClientDtos.ToCalendarDto(c.Calendar, c.TaskCount, includeTasks: false))
                .ToArray());

        return Ok(payload);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ClientDtos.CalendarDto>> GetUserCalendarById(Guid id, CancellationToken cancellationToken = default)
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

        var calendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == user.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var dto = ClientDtos.ToCalendarDto(calendar, calendar.Tasks.Count, includeTasks: true);
        return Ok(dto);
    }

    [HttpGet("priority")]
    public async Task<ActionResult<ClientDtos.CalendarDto>> GetUserPriorityCalendar(CancellationToken cancellationToken = default)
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

        var calendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .SingleOrDefaultAsync(c => c.UserId == user.Id && c.IsPriority, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var dto = ClientDtos.ToCalendarDto(calendar, calendar.Tasks.Count, includeTasks: true);
        return Ok(dto);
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

        var requestedId = request.Id != Guid.Empty ? request.Id : Guid.NewGuid();

        var calendar = await db.Calendars
            .SingleOrDefaultAsync(c => c.Id == requestedId && c.UserId == user.Id, cancellationToken);

        var now = DateTimeOffset.UtcNow;
        var isNew = calendar is null;
        if (calendar is null)
        {
            calendar = new DbCalendarModels.Calendar
            {
                Id = requestedId,
                UserId = user.Id,
                CreatedAt = now,
                UpdatedAt = now,
                LastUpdatedBy = user.Id,
            };
            db.Calendars.Add(calendar);
        }

        calendar.Name = string.IsNullOrWhiteSpace(request.Name) ? "Untitled calendar" : request.Name.Trim();
        var requestedPriority = request.IsPriority ?? calendar.IsPriority;
        calendar.IsPriority = requestedPriority;
        calendar.UpdatedAt = now;
        calendar.LastUpdatedBy = user.Id;

        var existingTasks = isNew
            ? new Dictionary<Guid, DbCalendarModels.CalendarTask>()
            : await db.CalendarTasks
                .Where(t => t.CalendarId == calendar.Id)
                .ToDictionaryAsync(t => t.Id, cancellationToken);

        foreach (var reqTask in request.Tasks ?? Array.Empty<ClientDtos.CreateCalendarTaskRequest>())
        {
            var taskId = reqTask.Id.HasValue && reqTask.Id.Value != Guid.Empty ? reqTask.Id.Value : Guid.NewGuid();

            DbCalendarModels.CalendarTask task;
            if (!existingTasks.TryGetValue(taskId, out task!))
            {
                task = new DbCalendarModels.CalendarTask
                {
                    Id = taskId,
                    CalendarId = calendar.Id,
                };
                db.CalendarTasks.Add(task);
            }
            else
            {
                existingTasks.Remove(taskId);
            }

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

            task.Name = name;
            task.Time = reqTask.Time;
            task.Offset = NormalizeOffset(reqTask.Offset, reqTask.Time);
            task.LabelId = label?.Id;
            task.LabelName = label?.Name;
            task.Color = colorSlug;
            task.Optional = reqTask.Optional;
            task.Weight = reqTask.Weight;
            task.LastUpdatedBy = user.Id;
            task.LastUpdatedAt = now;
        }

        if (existingTasks.Count > 0)
        {
            db.CalendarTasks.RemoveRange(existingTasks.Values);
        }

        if (calendar.IsPriority)
        {
            await db.Calendars
                .Where(c => c.UserId == user.Id && c.Id != calendar.Id && c.IsPriority)
                .ExecuteUpdateAsync(updates => updates
                    .SetProperty(c => c.IsPriority, false)
                    .SetProperty(c => c.UpdatedAt, now)
                    .SetProperty(c => c.LastUpdatedBy, user.Id), cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);

        var persistedCalendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .SingleAsync(c => c.Id == calendar.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(persistedCalendar, persistedCalendar.Tasks.Count, includeTasks: true);
        if (isNew)
        {
            return Created($"/api/calendars/{dto.Id}", dto);
        }

        return Ok(dto);
    }

    [HttpPost("priority")]
    public async Task<ActionResult<ClientDtos.CalendarDto>> SetPriority([FromBody] ClientDtos.SetPriorityRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null || request.CalendarId == Guid.Empty)
        {
            return BadRequest("Calendar id is required.");
        }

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

        var calendar = await db.Calendars
            .Include(c => c.Tasks)
            .SingleOrDefaultAsync(c => c.Id == request.CalendarId && c.UserId == user.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var now = DateTimeOffset.UtcNow;

        if (request.IsPriority)
        {
            await db.Calendars
                .Where(c => c.UserId == user.Id && c.Id != calendar.Id && c.IsPriority)
                .ExecuteUpdateAsync(updates => updates
                    .SetProperty(c => c.IsPriority, false)
                    .SetProperty(c => c.UpdatedAt, now)
                    .SetProperty(c => c.LastUpdatedBy, user.Id), cancellationToken);
        }

        calendar.IsPriority = request.IsPriority;
        calendar.UpdatedAt = now;
        calendar.LastUpdatedBy = user.Id;

        await db.SaveChangesAsync(cancellationToken);

        var dto = ClientDtos.ToCalendarDto(calendar, calendar.Tasks.Count, includeTasks: true);
        return Ok(dto);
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
