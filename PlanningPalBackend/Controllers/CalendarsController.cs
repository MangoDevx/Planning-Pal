using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NodaTime;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class CalendarsController(
    IDbContextFactory<AppDb> dbFactory,
    IClock clock,
    IDateTimeZoneProvider timeZoneProvider) : ControllerBase
{
    private readonly IDbContextFactory<AppDb> _dbFactory = dbFactory;
    private readonly IClock _clock = clock;
    private readonly IDateTimeZoneProvider _timeZoneProvider = timeZoneProvider;

    [HttpGet("list")]
    public async Task<ActionResult<ClientDtos.CalendarListDto>> GetUserCalendarList(CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (user is null)
        {
            return Unauthorized();
        }

        var viewerZone = ResolveViewerZone();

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
                .Select(c => ClientDtos.ToCalendarDto(c.Calendar, c.TaskCount, includeTasks: false, viewerZone: viewerZone))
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

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (user is null)
        {
            return Unauthorized();
        }

        var viewerZone = ResolveViewerZone();

        var calendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == user.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var dto = ClientDtos.ToCalendarDto(calendar, calendar.Tasks.Count, includeTasks: true, viewerZone: viewerZone);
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

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (user is null)
        {
            return Unauthorized();
        }

        var viewerZone = ResolveViewerZone();

        var calendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .SingleOrDefaultAsync(c => c.UserId == user.Id && c.IsPriority, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var dto = ClientDtos.ToCalendarDto(calendar, calendar.Tasks.Count, includeTasks: true, viewerZone: viewerZone);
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

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);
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

        var uploaderZone = ResolveUploaderZone(request.TimeZone);
        var nowInstant = _clock.GetCurrentInstant();
        var now = new DateTimeOffset(nowInstant.ToDateTimeUtc(), TimeSpan.Zero);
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
                CreatedByTimeZone = uploaderZone.Id,
                LastUpdatedByTimeZone = uploaderZone.Id,
            };
            db.Calendars.Add(calendar);
        }

        calendar.Name = string.IsNullOrWhiteSpace(request.Name) ? "Untitled calendar" : request.Name.Trim();
        var requestedPriority = request.IsPriority ?? calendar.IsPriority;
        calendar.IsPriority = requestedPriority;
        calendar.UpdatedAt = now;
        calendar.LastUpdatedBy = user.Id;
        calendar.LastUpdatedByTimeZone = uploaderZone.Id;
        if (string.IsNullOrWhiteSpace(calendar.CreatedByTimeZone))
        {
            calendar.CreatedByTimeZone = uploaderZone.Id;
        }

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
            var taskZone = ResolveUploaderZone(reqTask.TimeZone);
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
            var normalizedTime = reqTask.Time.ToUniversalTime();
            task.Time = normalizedTime;
            task.Offset = NormalizeOffset(reqTask.Offset, normalizedTime, taskZone);
            task.SourceTimeZone = taskZone.Id;
            task.LabelId = label?.Id;
            task.LabelName = label?.Name;
            task.Color = colorSlug;
            task.Optional = reqTask.Optional;
            task.Weight = reqTask.Weight;
            task.LastUpdatedBy = user.Id;
            task.LastUpdatedAt = now;
            task.LastUpdatedByTimeZone = uploaderZone.Id;
            if (string.IsNullOrWhiteSpace(task.SourceTimeZone))
            {
                task.SourceTimeZone = taskZone.Id;
            }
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

        var viewerZone = ResolveViewerZone();
        var dto = ClientDtos.ToCalendarDto(persistedCalendar, persistedCalendar.Tasks.Count, includeTasks: true, viewerZone: viewerZone);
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

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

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

        var uploaderZone = ResolveUploaderZone(null).Id;
        var nowInstant = _clock.GetCurrentInstant();
        var now = new DateTimeOffset(nowInstant.ToDateTimeUtc(), TimeSpan.Zero);

        if (request.IsPriority)
        {
            await db.Calendars
                .Where(c => c.UserId == user.Id && c.Id != calendar.Id && c.IsPriority)
                .ExecuteUpdateAsync(updates => updates
                    .SetProperty(c => c.IsPriority, false)
                    .SetProperty(c => c.UpdatedAt, now)
                    .SetProperty(c => c.LastUpdatedBy, user.Id)
                    .SetProperty(c => c.LastUpdatedByTimeZone, uploaderZone), cancellationToken);
        }

        calendar.IsPriority = request.IsPriority;
        calendar.UpdatedAt = now;
        calendar.LastUpdatedBy = user.Id;
        calendar.LastUpdatedByTimeZone = uploaderZone;

        await db.SaveChangesAsync(cancellationToken);

        var viewerZone = ResolveViewerZone();
        var dto = ClientDtos.ToCalendarDto(calendar, calendar.Tasks.Count, includeTasks: true, viewerZone: viewerZone);
        return Ok(dto);
    }

    private DateTimeZone ResolveViewerZone()
    {
        if (TryResolveTimeZone(GetRequestedTimeZoneId(), out var zone))
        {
            return zone;
        }

        return DateTimeZone.Utc;
    }

    private DateTimeZone ResolveUploaderZone(string? providedTimeZone)
    {
        if (TryResolveTimeZone(providedTimeZone, out var zone))
        {
            return zone;
        }

        return ResolveViewerZone();
    }

    private bool TryResolveTimeZone(string? timeZoneId, out DateTimeZone zone)
    {
        if (!string.IsNullOrWhiteSpace(timeZoneId))
        {
            var trimmed = timeZoneId.Trim();
            var resolved = _timeZoneProvider.GetZoneOrNull(trimmed);
            if (resolved is not null)
            {
                zone = resolved;
                return true;
            }
        }

        zone = DateTimeZone.Utc;
        return false;
    }

    private string? GetRequestedTimeZoneId()
    {
        if (Request.Query.TryGetValue("tz", out var queryTz) && queryTz.Count > 0)
        {
            var fromQuery = queryTz.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromQuery))
            {
                return fromQuery;
            }
        }

        if (Request.Headers.TryGetValue("Time-Zone", out var headerTz) && headerTz.Count > 0)
        {
            var fromHeader = headerTz.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromHeader))
            {
                return fromHeader;
            }
        }

        if (Request.Headers.TryGetValue("X-Timezone", out var altHeader) && altHeader.Count > 0)
        {
            var fromHeader = altHeader.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromHeader))
            {
                return fromHeader;
            }
        }

        if (Request.Headers.TryGetValue("Timezone", out var legacyHeader) && legacyHeader.Count > 0)
        {
            var fromHeader = legacyHeader.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromHeader))
            {
                return fromHeader;
            }
        }

        return null;
    }

    private static string? NormalizeOffset(string? rawOffset, DateTimeOffset time, DateTimeZone zone)
    {
        if (!string.IsNullOrWhiteSpace(rawOffset))
        {
            return rawOffset;
        }

        var instant = Instant.FromDateTimeOffset(time);
        var offset = zone.GetUtcOffset(instant);
        if (offset == Offset.Zero)
        {
            return "Z";
        }

        var offsetSpan = offset.ToTimeSpan();
        var sign = offsetSpan >= TimeSpan.Zero ? "+" : "-";
        var absolute = offsetSpan.Duration();
        return $"{sign}{absolute:hh\\:mm}";
    }
}
