using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.DependencyInjection;
using NodaTime;
using PlanningPalBackend.Hubs;
using PlanningPalBackend.Models;
using PlanningPalBackend.Services;

namespace PlanningPalBackend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class CalendarsController(
    IDbContextFactory<AppDb> dbFactory,
    IClock clock,
    IDateTimeZoneProvider timeZoneProvider,
    IHubContext<CalendarHub, ICalendarClient> calendarHub,
    ILogger<CalendarsController> logger,
    IBackgroundTaskQueue taskQueue,
    IServiceProvider serviceProvider) : ControllerBase
{
    private readonly IDbContextFactory<AppDb> _dbFactory = dbFactory;
    private readonly IClock _clock = clock;
    private readonly IDateTimeZoneProvider _timeZoneProvider = timeZoneProvider;
    private readonly IHubContext<CalendarHub, ICalendarClient> _calendarHub = calendarHub;
    private readonly ILogger<CalendarsController> _logger = logger;
    private readonly IBackgroundTaskQueue _taskQueue = taskQueue;
    private readonly IServiceProvider _serviceProvider = serviceProvider;
    private static readonly TimeSpan ShareTokenLifetime = TimeSpan.FromMinutes(30);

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

        var ownedCalendars = await db.Calendars
            .AsNoTracking()
            .Where(c => c.UserId == user.Id)
            .Select(c => new
            {
                Calendar = c,
                TaskCount = c.Tasks.Count
            })
            .ToListAsync(cancellationToken);

        var sharedCalendars = await db.CalendarSessions
            .AsNoTracking()
            .Include(s => s.Calendar)
                .ThenInclude(c => c!.Tasks)
            .Where(s => s.UserId == user.Id && s.RevokedAt == null)
            .ToListAsync(cancellationToken);

        var userIds = new HashSet<Guid> { user.Id };
        foreach (var entry in ownedCalendars)
        {
            userIds.Add(entry.Calendar.UserId);
            if (entry.Calendar.LastUpdatedBy.HasValue)
            {
                userIds.Add(entry.Calendar.LastUpdatedBy.Value);
            }
        }

        foreach (var session in sharedCalendars)
        {
            if (session.Calendar is null)
            {
                continue;
            }

            userIds.Add(session.Calendar.UserId);
            if (session.Calendar.LastUpdatedBy.HasValue)
            {
                userIds.Add(session.Calendar.LastUpdatedBy.Value);
            }
            if (session.UserId.HasValue && session.UserId.Value != Guid.Empty)
            {
                userIds.Add(session.UserId.Value);
            }
            if (session.CreatedByUserId != Guid.Empty)
            {
                userIds.Add(session.CreatedByUserId);
            }
            if (session.RevokedByUserId.HasValue)
            {
                userIds.Add(session.RevokedByUserId.Value);
            }
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var ownedDtos = ownedCalendars
            .Select(c => ClientDtos.ToCalendarDto(
                c.Calendar,
                c.TaskCount,
                includeTasks: false,
                viewerZone: viewerZone,
                viewerUserId: user.Id,
                activeSession: null,
                userLookup: userLookup))
            .ToArray();

        var sharedDtos = sharedCalendars
            .Where(s => s.Calendar is not null)
            .Select(s => ClientDtos.ToCalendarDto(
                s.Calendar!,
                s.Calendar!.Tasks.Count,
                includeTasks: false,
                viewerZone: viewerZone,
                viewerUserId: user.Id,
                activeSession: s,
                userLookup: userLookup))
            .ToArray();

        var payload = new ClientDtos.CalendarListDto(
            user.Id,
            ownedDtos
                .Concat(sharedDtos)
                .OrderByDescending(c => c.IsOwner)
                .ThenByDescending(c => c.IsPriority)
                .ThenBy(c => c.Name, StringComparer.OrdinalIgnoreCase)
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

        DbCalendarModels.CalendarSession? session = null;

        if (calendar is null)
        {
            session = await db.CalendarSessions
                .AsNoTracking()
                .Include(s => s.Calendar)
                    .ThenInclude(c => c!.Tasks)
                .SingleOrDefaultAsync(
                    s => s.CalendarId == id && s.UserId == user.Id && s.RevokedAt == null,
                    cancellationToken);

            if (session?.Calendar is null)
            {
                return NotFound();
            }

            calendar = session.Calendar;
        }

        if (session is not null)
        {
            var nowInstant = _clock.GetCurrentInstant();
            var now = new DateTimeOffset(nowInstant.ToDateTimeUtc(), TimeSpan.Zero);
            await db.CalendarSessions
                .Where(s => s.Id == session.Id)
                .ExecuteUpdateAsync(updates => updates.SetProperty(s => s.LastSeenAt, now), cancellationToken);
            session.LastSeenAt = now;
        }

        var userIds = new HashSet<Guid> { user.Id, calendar.UserId };
        if (calendar.LastUpdatedBy.HasValue)
        {
            userIds.Add(calendar.LastUpdatedBy.Value);
        }

        foreach (var task in calendar.Tasks)
        {
            if (task.LastUpdatedBy.HasValue)
            {
                userIds.Add(task.LastUpdatedBy.Value);
            }
        }

        if (session is not null)
        {
            if (session.UserId.HasValue && session.UserId.Value != Guid.Empty)
            {
                userIds.Add(session.UserId.Value);
            }
            userIds.Add(session.CreatedByUserId);
            if (session.RevokedByUserId.HasValue)
            {
                userIds.Add(session.RevokedByUserId.Value);
            }
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            calendar,
            calendar.Tasks.Count,
            includeTasks: true,
            viewerZone: viewerZone,
            viewerUserId: user.Id,
            activeSession: session,
            userLookup: userLookup);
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

        DbCalendarModels.CalendarSession? session = null;

        if (calendar is null)
        {
            var priorityCandidates = await db.CalendarSessions
                .AsNoTracking()
                .Include(s => s.Calendar)
                    .ThenInclude(c => c!.Tasks)
                .Where(s => s.UserId == user.Id && s.RevokedAt == null && s.Calendar != null && s.Calendar.IsPriority)
                .ToListAsync(cancellationToken);

            session = priorityCandidates
                .Where(s => s.Calendar is not null)
                .OrderByDescending(s => s.Calendar!.UpdatedAt)
                .FirstOrDefault();

            if (session?.Calendar is null)
            {
                return NotFound();
            }

            calendar = session.Calendar;
        }

        if (session is not null)
        {
            var nowInstant = _clock.GetCurrentInstant();
            var now = new DateTimeOffset(nowInstant.ToDateTimeUtc(), TimeSpan.Zero);
            await db.CalendarSessions
                .Where(s => s.Id == session.Id)
                .ExecuteUpdateAsync(updates => updates.SetProperty(s => s.LastSeenAt, now), cancellationToken);
            session.LastSeenAt = now;
        }

        var userIds = new HashSet<Guid> { user.Id, calendar.UserId };
        if (calendar.LastUpdatedBy.HasValue)
        {
            userIds.Add(calendar.LastUpdatedBy.Value);
        }

        foreach (var task in calendar.Tasks)
        {
            if (task.LastUpdatedBy.HasValue)
            {
                userIds.Add(task.LastUpdatedBy.Value);
            }
        }

        if (session is not null)
        {
            if (session.UserId.HasValue && session.UserId.Value != Guid.Empty)
            {
                userIds.Add(session.UserId.Value);
            }
            userIds.Add(session.CreatedByUserId);
            if (session.RevokedByUserId.HasValue)
            {
                userIds.Add(session.RevokedByUserId.Value);
            }
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            calendar,
            calendar.Tasks.Count,
            includeTasks: true,
            viewerZone: viewerZone,
            viewerUserId: user.Id,
            activeSession: session,
            userLookup: userLookup);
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

        var requestedId = request.Id != Guid.Empty ? request.Id : Guid.NewGuid();
        DbCalendarModels.Calendar? calendar = null;
        DbCalendarModels.CalendarSession? activeSession = null;
        var isOwner = true;

        if (requestedId != Guid.Empty)
        {
            calendar = await db.Calendars
                .Include(c => c.Tasks)
                .SingleOrDefaultAsync(c => c.Id == requestedId, cancellationToken);

            if (calendar is not null && calendar.UserId != user.Id)
            {
                isOwner = false;
                activeSession = await db.CalendarSessions
                    .SingleOrDefaultAsync(
                        s => s.CalendarId == calendar.Id && s.UserId == user.Id && s.RevokedAt == null,
                        cancellationToken);

                if (activeSession is null || activeSession.Permission != DbCalendarModels.CalendarPermissionLevel.Editor)
                {
                    return Forbid();
                }
            }
        }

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
        if (isOwner)
        {
            calendar.IsPriority = requestedPriority;
        }
        calendar.UpdatedAt = now;
        calendar.LastUpdatedBy = user.Id;
        calendar.LastUpdatedByTimeZone = uploaderZone.Id;
        if (string.IsNullOrWhiteSpace(calendar.CreatedByTimeZone))
        {
            calendar.CreatedByTimeZone = uploaderZone.Id;
        }

        var calendarOwnerId = calendar.UserId;

        var labels = await db.Labels
            .AsNoTracking()
            .Include(l => l.Color)
            .Where(l => labelIds.Contains(l.Id) && l.UserId == calendarOwnerId)
            .ToDictionaryAsync(l => l.Id, l => l, cancellationToken);

        var existingTasks = isNew
            ? new Dictionary<Guid, DbCalendarModels.CalendarTask>()
            : calendar.Tasks.ToDictionary(t => t.Id);

        var tasksToDeleteExplicit = new List<DbCalendarModels.CalendarTask>();

        foreach (var reqTask in request.Tasks ?? Array.Empty<ClientDtos.CreateCalendarTaskRequest>())
        {
            var taskId = reqTask.Id.HasValue && reqTask.Id.Value != Guid.Empty ? reqTask.Id.Value : Guid.NewGuid();
            var status = (reqTask.Status ?? (reqTask.Id.HasValue ? "updated" : "created")).Trim().ToLowerInvariant();

            DbCalendarModels.CalendarTask? task = null;
            var isExisting = existingTasks.TryGetValue(taskId, out var existingTask);

            if (status is not ("created" or "updated" or "deleted" or "unchanged"))
            {
                status = isExisting ? "updated" : "created";
            }

            if (status == "deleted")
            {
                if (isExisting && existingTask is not null)
                {
                    tasksToDeleteExplicit.Add(existingTask);
                    existingTasks.Remove(taskId);
                }
                continue;
            }

            if (status == "unchanged" && isExisting)
            {
                existingTasks.Remove(taskId);
                continue;
            }

            if (!isExisting || existingTask is null)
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
                task = existingTask;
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

            var normalizedTime = reqTask.Time.ToUniversalTime();
            var normalizedOffset = NormalizeOffset(reqTask.Offset, normalizedTime, taskZone);

            var previousName = task.Name;
            var previousTime = task.Time;
            var previousOffset = task.Offset;
            var previousSourceTimeZone = task.SourceTimeZone;
            var previousLabelId = task.LabelId;
            var previousLabelName = task.LabelName;
            var previousColor = task.Color;
            var previousOptional = task.Optional;
            var previousWeight = task.Weight;

            var changed = !isExisting;

            if (!string.Equals(previousName, name, StringComparison.Ordinal))
            {
                task.Name = name;
                changed = true;
            }

            if (task.Time != normalizedTime)
            {
                task.Time = normalizedTime;
                changed = true;
            }

            if (!string.Equals(previousOffset, normalizedOffset, StringComparison.Ordinal))
            {
                task.Offset = normalizedOffset;
                changed = true;
            }

            if (!string.Equals(previousSourceTimeZone, taskZone.Id, StringComparison.Ordinal))
            {
                task.SourceTimeZone = taskZone.Id;
                changed = true;
            }

            var newLabelId = label?.Id;
            if (previousLabelId != newLabelId)
            {
                task.LabelId = newLabelId;
                changed = true;
            }

            var newLabelName = label?.Name ?? (reqTask.LabelId.HasValue ? previousLabelName : null);
            if (!string.Equals(previousLabelName, newLabelName, StringComparison.Ordinal))
            {
                task.LabelName = newLabelName;
                changed = true;
            }

            if (!string.Equals(previousColor, colorSlug, StringComparison.Ordinal))
            {
                task.Color = colorSlug;
                changed = true;
            }

            if (previousOptional != reqTask.Optional)
            {
                task.Optional = reqTask.Optional;
                changed = true;
            }

            if (previousWeight != reqTask.Weight)
            {
                task.Weight = reqTask.Weight;
                changed = true;
            }

            if (changed)
            {
                task.LastUpdatedBy = user.Id;
                task.LastUpdatedAt = now;
                task.LastUpdatedByTimeZone = uploaderZone.Id;
            }
        }

        if (tasksToDeleteExplicit.Count > 0)
        {
            db.CalendarTasks.RemoveRange(tasksToDeleteExplicit);
        }

        if (existingTasks.Count > 0)
        {
            db.CalendarTasks.RemoveRange(existingTasks.Values);
        }

        if (isOwner && calendar.IsPriority)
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
        var calendarUserIds = new HashSet<Guid> { user.Id, persistedCalendar.UserId };
        if (persistedCalendar.LastUpdatedBy.HasValue)
        {
            calendarUserIds.Add(persistedCalendar.LastUpdatedBy.Value);
        }
        foreach (var task in persistedCalendar.Tasks)
        {
            if (task.LastUpdatedBy.HasValue)
            {
                calendarUserIds.Add(task.LastUpdatedBy.Value);
            }
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => calendarUserIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            persistedCalendar,
            persistedCalendar.Tasks.Count,
            includeTasks: true,
            viewerZone: viewerZone,
            viewerUserId: user.Id,
            activeSession: isOwner ? null : activeSession,
            userLookup: userLookup);

        var broadcastName = !string.IsNullOrWhiteSpace(user.Name)
            ? user.Name
            : (!string.IsNullOrWhiteSpace(user.Email) ? user.Email : "Planner");

        try
        {
            var notification = new CalendarUpdateNotification(
                dto.Id,
                user.Id,
                broadcastName,
                now,
                dto);

            await _calendarHub
                .Clients
                .Group(CalendarHub.GetGroupName(dto.Id))
                .CalendarUpdated(notification);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to broadcast update for calendar {CalendarId}", dto.Id);
        }

        if (isNew)
        {
            return Created($"/api/calendars/{dto.Id}", dto);
        }

        return Ok(dto);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCalendar(Guid id, CancellationToken cancellationToken = default)
    {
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

        var calendar = await db.Calendars
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == user.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var nowInstant = _clock.GetCurrentInstant();
        var now = new DateTimeOffset(nowInstant.ToDateTimeUtc(), TimeSpan.Zero);

        await db.CalendarSessions
            .Where(s => s.CalendarId == id && s.RevokedAt == null)
            .ExecuteUpdateAsync(updates => updates
                .SetProperty(s => s.RevokedAt, now)
                .SetProperty(s => s.RevokedByUserId, user.Id)
                .SetProperty(s => s.ShareToken, (string?)null)
                .SetProperty(s => s.ShareTokenExpiresAt, (DateTimeOffset?)null), cancellationToken);

        db.Calendars.Remove(calendar);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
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
        var userIdsForPriority = new HashSet<Guid> { user.Id, calendar.UserId };
        if (calendar.LastUpdatedBy.HasValue)
        {
            userIdsForPriority.Add(calendar.LastUpdatedBy.Value);
        }
        foreach (var task in calendar.Tasks)
        {
            if (task.LastUpdatedBy.HasValue)
            {
                userIdsForPriority.Add(task.LastUpdatedBy.Value);
            }
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIdsForPriority.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            calendar,
            calendar.Tasks.Count,
            includeTasks: true,
            viewerZone: viewerZone,
            viewerUserId: user.Id,
            userLookup: userLookup);
        return Ok(dto);
    }

    [HttpGet("{id:guid}/shares")]
    public async Task<ActionResult<IReadOnlyCollection<ClientDtos.CalendarShareDto>>> GetCalendarShares(Guid id, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var owner = await db.Users
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (owner is null)
        {
            return Unauthorized();
        }

        var calendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Sessions.Where(s => s.RevokedAt == null))
                .ThenInclude(s => s.User)
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var shares = calendar.Sessions
            .Where(s => s.RevokedAt == null && s.User is not null)
            .Select(s => ClientDtos.ToCalendarShareDto(s, s.User!))
            .OrderBy(s => s.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();

        shares.Insert(0, ClientDtos.ToOwnerShareDto(calendar, owner));

        return Ok(shares);
    }

    [HttpPost("{id:guid}/shares")]
    public async Task<ActionResult<ClientDtos.CalendarShareDto>> CreateCalendarShare(Guid id, [FromBody] ClientDtos.CreateCalendarShareRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Email))
        {
            return BadRequest("Email is required.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        var trimmedEmail = request.Email.Trim();
        var normalizedEmail = trimmedEmail.ToLowerInvariant();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var owner = await db.Users
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (owner is null)
        {
            return Unauthorized();
        }

        var calendar = await db.Calendars
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var targetUser = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == normalizedEmail, cancellationToken);

        DbCalendarModels.CalendarSession? existingSession;

        if (targetUser is null)
        {
            var activeEmailSession = await db.CalendarSessions
                .AsNoTracking()
                .SingleOrDefaultAsync(
                    s => s.CalendarId == calendar.Id
                        && (!s.UserId.HasValue || s.UserId.Value == Guid.Empty)
                        && s.EmailNormalized == normalizedEmail
                        && s.RevokedAt == null,
                    cancellationToken);

            if (activeEmailSession is not null)
            {
                return Conflict("User already has access to this calendar.");
            }

            existingSession = await db.CalendarSessions
                .SingleOrDefaultAsync(
                    s => s.CalendarId == calendar.Id
                        && (!s.UserId.HasValue || s.UserId.Value == Guid.Empty)
                        && s.EmailNormalized == normalizedEmail
                        && s.RevokedAt != null,
                    cancellationToken);
        }
        else
        {
            if (targetUser.Id == owner.Id)
            {
                return BadRequest("Calendar owners already have access.");
            }

            var activeSession = await db.CalendarSessions
                .AsNoTracking()
                .SingleOrDefaultAsync(
                    s => s.CalendarId == calendar.Id
                        && s.UserId == targetUser.Id
                        && s.RevokedAt == null,
                    cancellationToken);

            if (activeSession is not null)
            {
                return Conflict("User already has access to this calendar.");
            }

            existingSession = await db.CalendarSessions
                .SingleOrDefaultAsync(
                    s => s.CalendarId == calendar.Id
                        && s.UserId == targetUser.Id
                        && s.RevokedAt != null,
                    cancellationToken);
        }

        var now = DateTimeOffset.UtcNow;
        var shareToken = Guid.NewGuid().ToString("N");

        DbCalendarModels.CalendarSession session;

        if (existingSession is not null)
        {
            session = existingSession;
            session.Permission = request.Permission;
            session.CreatedAt = now;
            session.CreatedByUserId = owner.Id;
            session.RevokedAt = null;
            session.RevokedByUserId = null;
            session.LastSeenAt = null;
            session.ShareToken = shareToken;
            session.ShareTokenExpiresAt = now.Add(ShareTokenLifetime);
            session.UserId = targetUser?.Id;

            if (targetUser is null)
            {
                session.Email = trimmedEmail;
                session.EmailNormalized = normalizedEmail;
            }
            else
            {
                session.Email = targetUser.Email ?? trimmedEmail;
                session.EmailNormalized = targetUser.Email?.Trim().ToLowerInvariant() ?? normalizedEmail;
            }
        }
        else
        {
            session = new DbCalendarModels.CalendarSession
            {
                Id = Guid.NewGuid(),
                CalendarId = calendar.Id,
                UserId = targetUser?.Id,
                CreatedAt = now,
                CreatedByUserId = owner.Id,
                Permission = request.Permission,
                LastSeenAt = null,
                ShareToken = shareToken,
                ShareTokenExpiresAt = now.Add(ShareTokenLifetime),
                Email = targetUser?.Email ?? trimmedEmail,
                EmailNormalized = targetUser?.Email?.Trim().ToLowerInvariant() ?? normalizedEmail,
            };

            db.CalendarSessions.Add(session);
        }

        await db.SaveChangesAsync(cancellationToken);

        QueueShareInviteEmail(owner, targetUser, trimmedEmail, calendar, session);

        var dto = ClientDtos.ToCalendarShareDto(session, targetUser);
        return CreatedAtAction(nameof(GetCalendarShares), new { id }, dto);
    }

    [HttpPost("{id:guid}/shares/{sessionId:guid}/permission")]
    public async Task<ActionResult<ClientDtos.CalendarShareDto>> UpdateCalendarSharePermission(Guid id, Guid sessionId, [FromBody] ClientDtos.UpdateCalendarSharePermissionRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            return BadRequest("Permission is required.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var owner = await db.Users
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (owner is null)
        {
            return Unauthorized();
        }

        var calendar = await db.Calendars
            .AsNoTracking()
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var session = await db.CalendarSessions
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.Id == sessionId && s.CalendarId == calendar.Id, cancellationToken);

        if (session is null || session.RevokedAt != null)
        {
            return NotFound();
        }

        if (session.UserId == owner.Id)
        {
            return BadRequest("Cannot change the owner's permissions.");
        }

        session.Permission = request.Permission;
        await db.SaveChangesAsync(cancellationToken);

        var shareUser = session.User;

        if (shareUser is null && session.UserId.HasValue)
        {
            shareUser = await db.Users
                .AsNoTracking()
                .SingleAsync(u => u.Id == session.UserId.Value, cancellationToken);
        }

        return Ok(ClientDtos.ToCalendarShareDto(session, shareUser));
    }

    [HttpPost("{id:guid}/shares/{sessionId:guid}/revoke")]
    public async Task<IActionResult> RevokeCalendarShare(Guid id, Guid sessionId, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var owner = await db.Users
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (owner is null)
        {
            return Unauthorized();
        }

        var calendar = await db.Calendars
            .AsNoTracking()
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var session = await db.CalendarSessions
            .SingleOrDefaultAsync(s => s.Id == sessionId && s.CalendarId == calendar.Id, cancellationToken);

        if (session is null || session.RevokedAt != null)
        {
            return NotFound();
        }

        if (session.UserId == owner.Id)
        {
            return BadRequest("Cannot revoke the owner's access.");
        }

        var now = DateTimeOffset.UtcNow;
        session.RevokedAt = now;
        session.RevokedByUserId = owner.Id;
        session.ShareToken = null;
        session.ShareTokenExpiresAt = null;

        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:guid}/leave")]
    public async Task<IActionResult> LeaveSharedCalendar(Guid id, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (user is null)
        {
            return Unauthorized();
        }

        var session = await db.CalendarSessions
            .SingleOrDefaultAsync(s => s.CalendarId == id && s.UserId == user.Id && s.RevokedAt == null, cancellationToken);

        if (session is null)
        {
            return NotFound();
        }

        var now = DateTimeOffset.UtcNow;
        session.RevokedAt = now;
        session.RevokedByUserId = user.Id;
        session.ShareToken = null;
        session.ShareTokenExpiresAt = null;

        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("shares/accept")]
    public async Task<ActionResult<ClientDtos.CalendarShareDto>> AcceptCalendarShare([FromBody] ClientDtos.AcceptCalendarShareRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Token))
        {
            return BadRequest("Token is required.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (user is null)
        {
            return Unauthorized();
        }

        var normalizedToken = request.Token.Trim();

        var session = await db.CalendarSessions
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.ShareToken == normalizedToken, cancellationToken);

        if (session is null || session.RevokedAt != null)
        {
            return NotFound();
        }

        if (session.UserId != user.Id)
        {
            if (!session.UserId.HasValue || session.UserId.Value == Guid.Empty)
            {
                session.UserId = user.Id;
                session.User = user;

                if (!string.IsNullOrWhiteSpace(user.Email))
                {
                    var normalizedUserEmail = user.Email.Trim().ToLowerInvariant();
                    session.Email ??= user.Email;
                    session.EmailNormalized = normalizedUserEmail;
                }
            }
            else
            {
                return Forbid();
            }
        }

        var now = DateTimeOffset.UtcNow;

        if (session.ShareTokenExpiresAt is not null && session.ShareTokenExpiresAt < now)
        {
            return BadRequest("This share link has expired.");
        }

        session.ShareToken = null;
        session.ShareTokenExpiresAt = null;
        session.LastSeenAt = now;

        await db.SaveChangesAsync(cancellationToken);

        return Ok(ClientDtos.ToCalendarShareDto(session, user));
    }

    private void QueueShareInviteEmail(
        DbAuthModels.User inviter,
        DbAuthModels.User? invitee,
        string fallbackEmail,
        DbCalendarModels.Calendar calendar,
        DbCalendarModels.CalendarSession session)
    {
        var email = invitee?.Email ?? session.Email ?? fallbackEmail;
        if (string.IsNullOrWhiteSpace(email))
        {
            _logger.LogDebug(
                "Skipping invite email because email is empty for calendar {CalendarId} (user: {UserId}).",
                calendar.Id,
                invitee?.Id);
            return;
        }

        var recipientHasAccount = session.UserId.HasValue && session.UserId != Guid.Empty;

        if (!recipientHasAccount && string.IsNullOrWhiteSpace(session.ShareToken))
        {
            _logger.LogDebug(
                "Skipping invite email because share token is missing for calendar {CalendarId}.",
                calendar.Id);
            return;
        }

        var payload = new CalendarShareEmailPayload(
            email,
            invitee?.Name ?? session.Email ?? email,
            inviter.Name,
            calendar.Id,
            session.ShareToken ?? string.Empty,
            recipientHasAccount);

        try
        {
            _taskQueue.Queue(async ct =>
            {
                using var scope = _serviceProvider.CreateScope();
                var emailService = scope.ServiceProvider.GetRequiredService<ICalendarShareEmailService>();
                await emailService.SendInvitationAsync(payload, ct);
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to queue calendar invite email for calendar {CalendarId}.", calendar.Id);
        }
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
