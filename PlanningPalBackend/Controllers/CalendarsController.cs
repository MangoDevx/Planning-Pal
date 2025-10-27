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
    IServiceProvider serviceProvider,
    ITaskReminderScheduler reminderScheduler) : ControllerBase
{
    private readonly IDbContextFactory<AppDb> _dbFactory = dbFactory;
    private readonly IClock _clock = clock;
    private readonly IDateTimeZoneProvider _timeZoneProvider = timeZoneProvider;
    private readonly IHubContext<CalendarHub, ICalendarClient> _calendarHub = calendarHub;
    private readonly ILogger<CalendarsController> _logger = logger;
    private readonly IBackgroundTaskQueue _taskQueue = taskQueue;
    private readonly IServiceProvider _serviceProvider = serviceProvider;
    private readonly ITaskReminderScheduler _reminderScheduler = reminderScheduler;
    private static readonly TimeSpan ShareTokenLifetime = TimeSpan.FromMinutes(30);

    [HttpGet("list")]
    public async Task<ActionResult<ClientDtos.CalendarListDto>> GetUserCalendarList(CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var viewerZone = ResolveViewerZone();

        var ownedCalendars = await db.Calendars
            .AsNoTracking()
            .Where(c => c.UserId == user.Id)
            .Select(c => new { Calendar = c, TaskCount = c.Tasks.Count })
            .ToListAsync(cancellationToken);

        var sharedCalendars = await db.CalendarSessions
            .AsNoTracking()
            .Include(s => s.Calendar)
            .ThenInclude(c => c!.Tasks)
            .Where(s => s.UserId == user.Id && s.RevokedAt == null && s.AcceptedAt != null)
            .ToListAsync(cancellationToken);

        var pendingInvites = await db.CalendarSessions
            .AsNoTracking()
            .Include(s => s.Calendar)
            .ThenInclude(c => c!.User)
            .Where(s => s.UserId == user.Id && s.RevokedAt == null && s.AcceptedAt == null)
            .ToListAsync(cancellationToken);

        var userIds = new HashSet<Guid> { user.Id };
        foreach (var entry in ownedCalendars)
        {
            userIds.Add(entry.Calendar.UserId);
            if (entry.Calendar.LastUpdatedBy.HasValue) userIds.Add(entry.Calendar.LastUpdatedBy.Value);
        }

        foreach (var session in sharedCalendars)
        {
            if (session.Calendar is null) continue;
            userIds.Add(session.Calendar.UserId);
            if (session.Calendar.LastUpdatedBy.HasValue) userIds.Add(session.Calendar.LastUpdatedBy.Value);
            if (session.UserId.HasValue && session.UserId.Value != Guid.Empty) userIds.Add(session.UserId.Value);
            if (session.CreatedByUserId != Guid.Empty) userIds.Add(session.CreatedByUserId);
            if (session.RevokedByUserId.HasValue) userIds.Add(session.RevokedByUserId.Value);
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var ownedDtos = ownedCalendars
            .Select(c => ClientDtos.ToCalendarDto(
                c.Calendar, c.TaskCount, includeTasks: false,
                tasksOverride: null, viewerZone: viewerZone,
                viewerUserId: user.Id, activeSession: null, userLookup: userLookup))
            .ToArray();

        var sharedDtos = sharedCalendars
            .Where(s => s.Calendar is not null)
            .Select(s => ClientDtos.ToCalendarDto(
                s.Calendar!, s.Calendar!.Tasks.Count, includeTasks: false,
                tasksOverride: null, viewerZone: viewerZone,
                viewerUserId: user.Id, activeSession: s, userLookup: userLookup))
            .ToArray();

        var inviteDtos = pendingInvites
            .Where(i => i.Calendar is not null && i.Calendar!.User is not null)
            .Select(i => ClientDtos.ToCalendarInviteDto(i, i.Calendar!, i.Calendar!.User!))
            .OrderBy(i => i.CalendarName, StringComparer.OrdinalIgnoreCase)
            .ToArray();

        var payload = new ClientDtos.CalendarListDto(
            user.Id,
            ownedDtos
                .Concat(sharedDtos)
                .OrderByDescending(c => c.IsOwner)
                .ThenByDescending(c => c.IsPriority)
                .ThenBy(c => c.Name, StringComparer.OrdinalIgnoreCase)
                .ToArray(),
            inviteDtos);

        return Ok(payload);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ClientDtos.CalendarDto>> GetUserCalendarById(Guid id, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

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
                    s => s.CalendarId == id && s.UserId == user.Id && s.RevokedAt == null && s.AcceptedAt != null,
                    cancellationToken);

            if (session?.Calendar is null) return NotFound();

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
        if (calendar.LastUpdatedBy.HasValue) userIds.Add(calendar.LastUpdatedBy.Value);
        foreach (var task in calendar.Tasks) if (task.LastUpdatedBy.HasValue) userIds.Add(task.LastUpdatedBy.Value);

        if (session is not null)
        {
            if (session.UserId.HasValue && session.UserId.Value != Guid.Empty) userIds.Add(session.UserId.Value);
            userIds.Add(session.CreatedByUserId);
            if (session.RevokedByUserId.HasValue) userIds.Add(session.RevokedByUserId.Value);
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            calendar, calendar.Tasks.Count, includeTasks: true,
            tasksOverride: null, viewerZone: viewerZone,
            viewerUserId: user.Id, activeSession: session, userLookup: userLookup);

        return Ok(dto);
    }

    [HttpGet("priority")]
    public async Task<ActionResult<ClientDtos.CalendarDto>> GetUserPriorityCalendar(CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var viewerZone = ResolveViewerZone();

        var calendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .SingleOrDefaultAsync(c => c.UserId == user.Id && c.IsPriority, cancellationToken);

        DbCalendarModels.CalendarSession? session = null;

        if (calendar is null)
        {
            var prioritySessions = await db.CalendarSessions
                .AsNoTracking()
                .Include(s => s.Calendar)
                .ThenInclude(c => c!.Tasks)
                .Where(s => s.UserId == user.Id && s.RevokedAt == null && s.AcceptedAt != null && s.IsPriority)
                .ToListAsync(cancellationToken);

            session = prioritySessions
                .OrderByDescending(s => s.Calendar!.UpdatedAt)
                .FirstOrDefault();

            if (session?.Calendar is null)
            {
                var ownerPrioritySessions = await db.CalendarSessions
                    .AsNoTracking()
                    .Include(s => s.Calendar)
                    .ThenInclude(c => c!.Tasks)
                    .Where(s => s.UserId == user.Id && s.RevokedAt == null && s.AcceptedAt != null && s.Calendar != null && s.Calendar.IsPriority)
                    .ToListAsync(cancellationToken);

                session = ownerPrioritySessions
                    .OrderByDescending(s => s.Calendar!.UpdatedAt)
                    .FirstOrDefault();
            }

            if (session?.Calendar is null) return NotFound();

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
        if (calendar.LastUpdatedBy.HasValue) userIds.Add(calendar.LastUpdatedBy.Value);
        foreach (var task in calendar.Tasks) if (task.LastUpdatedBy.HasValue) userIds.Add(task.LastUpdatedBy.Value);

        if (session is not null)
        {
            if (session.UserId.HasValue && session.UserId.Value != Guid.Empty) userIds.Add(session.UserId.Value);
            userIds.Add(session.CreatedByUserId);
            if (session.RevokedByUserId.HasValue) userIds.Add(session.RevokedByUserId.Value);
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            calendar, calendar.Tasks.Count, includeTasks: true,
            tasksOverride: null, viewerZone: viewerZone,
            viewerUserId: user.Id, activeSession: session, userLookup: userLookup);

        return Ok(dto);
    }

    [HttpPost]
    public async Task<ActionResult<ClientDtos.CalendarDto>> CreateCalendar([FromBody] ClientDtos.CreateCalendarRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request is null) return BadRequest("Calendar payload is required.");

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var colors = await db.Colors
            .AsNoTracking()
            .ToDictionaryAsync(c => c.Slug, c => c, StringComparer.OrdinalIgnoreCase, cancellationToken);
        if (colors.Count == 0) return StatusCode(StatusCodes.Status500InternalServerError, "No colors configured.");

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
                    .SingleOrDefaultAsync(s => s.CalendarId == calendar.Id && s.UserId == user.Id && s.RevokedAt == null && s.AcceptedAt != null, cancellationToken);
                if (activeSession is null || activeSession.Permission != DbCalendarModels.CalendarPermissionLevel.Editor) return Forbid();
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
        if (isOwner) calendar.IsPriority = requestedPriority;

        calendar.UpdatedAt = now;
        calendar.LastUpdatedBy = user.Id;
        calendar.LastUpdatedByTimeZone = uploaderZone.Id;
        if (string.IsNullOrWhiteSpace(calendar.CreatedByTimeZone)) calendar.CreatedByTimeZone = uploaderZone.Id;

        var calendarOwnerId = calendar.UserId;

        var labels = await db.Labels
            .AsNoTracking()
            .Include(l => l.Color)
            .Where(l => labelIds.Contains(l.Id) && l.UserId == calendarOwnerId)
            .ToDictionaryAsync(l => l.Id, l => l, cancellationToken);

        var existingTasks = isNew ? new Dictionary<Guid, DbCalendarModels.CalendarTask>() : calendar.Tasks.ToDictionary(t => t.Id);
        var tasksToDeleteExplicit = new List<DbCalendarModels.CalendarTask>();
        var reminderJobsToCancel = new List<string>();
        var remindersDirty = false;

        foreach (var reqTask in request.Tasks ?? Array.Empty<ClientDtos.CreateCalendarTaskRequest>())
        {
            var taskId = reqTask.Id.HasValue && reqTask.Id.Value != Guid.Empty ? reqTask.Id.Value : Guid.NewGuid();
            var status = (reqTask.Status ?? (reqTask.Id.HasValue ? "updated" : "created")).Trim().ToLowerInvariant();

            DbCalendarModels.CalendarTask? task = null;
            var isExisting = existingTasks.TryGetValue(taskId, out var existingTask);

            if (status is not ("created" or "updated" or "deleted" or "unchanged")) status = isExisting ? "updated" : "created";

            if (status == "deleted")
            {
                if (isExisting && existingTask is not null)
                {
                    if (!string.IsNullOrWhiteSpace(existingTask.ReminderJobId))
                    {
                        reminderJobsToCancel.Add(existingTask.ReminderJobId);
                    }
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
                task = new DbCalendarModels.CalendarTask { Id = taskId, CalendarId = calendar.Id };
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
            if (labelId.HasValue) labels.TryGetValue(labelId.Value, out label);

            string colorSlug;
            if (label is not null && label.Color is not null) colorSlug = label.Color.Slug;
            else if (!string.IsNullOrWhiteSpace(reqTask.Color) && colors.TryGetValue(reqTask.Color, out var manualColor)) colorSlug = manualColor.Slug;
            else colorSlug = defaultColorSlug;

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

            if (!string.Equals(previousName, name, StringComparison.Ordinal)) { task.Name = name; changed = true; }
            if (task.Time != normalizedTime) { task.Time = normalizedTime; changed = true; }
            if (!string.Equals(previousOffset, normalizedOffset, StringComparison.Ordinal)) { task.Offset = normalizedOffset; changed = true; }
            if (!string.Equals(previousSourceTimeZone, taskZone.Id, StringComparison.Ordinal)) { task.SourceTimeZone = taskZone.Id; changed = true; }

            var newLabelId = label?.Id;
            if (previousLabelId != newLabelId) { task.LabelId = newLabelId; changed = true; }

            var newLabelName = label?.Name ?? (reqTask.LabelId.HasValue ? previousLabelName : null);
            if (!string.Equals(previousLabelName, newLabelName, StringComparison.Ordinal)) { task.LabelName = newLabelName; changed = true; }

            if (!string.Equals(previousColor, colorSlug, StringComparison.Ordinal)) { task.Color = colorSlug; changed = true; }
            if (previousOptional != reqTask.Optional) { task.Optional = reqTask.Optional; changed = true; }
            if (previousWeight != reqTask.Weight) { task.Weight = reqTask.Weight; changed = true; }

            var normalizedLeadDays = NormalizeReminderLeadDays(reqTask.ReminderLeadDays);
            var normalizedReminderMinutes = NormalizeReminderMinutes(reqTask.ReminderTimeOfDayMinutes);
            if (task.ReminderLeadDays != normalizedLeadDays || task.ReminderTimeOfDayMinutes != normalizedReminderMinutes)
            {
                if (!string.IsNullOrWhiteSpace(task.ReminderJobId))
                {
                    reminderJobsToCancel.Add(task.ReminderJobId);
                }

                task.ReminderLeadDays = normalizedLeadDays;
                task.ReminderTimeOfDayMinutes = normalizedReminderMinutes;
                task.ReminderNextFireAt = null;
                changed = true;
                remindersDirty = true;
            }

            if (changed)
            {
                task.LastUpdatedBy = user.Id;
                task.LastUpdatedAt = now;
                task.LastUpdatedByTimeZone = uploaderZone.Id;
            }
        }

        if (tasksToDeleteExplicit.Count > 0) db.CalendarTasks.RemoveRange(tasksToDeleteExplicit);
        if (existingTasks.Count > 0)
        {
            foreach (var leftover in existingTasks.Values)
            {
                if (!string.IsNullOrWhiteSpace(leftover.ReminderJobId))
                {
                    reminderJobsToCancel.Add(leftover.ReminderJobId);
                }
            }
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

            await db.CalendarSessions
                .Where(s => s.UserId == user.Id && s.IsPriority)
                .ExecuteUpdateAsync(updates => updates
                    .SetProperty(s => s.IsPriority, false), cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);

        if (reminderJobsToCancel.Count > 0 || remindersDirty)
        {
            QueueReminderSync(calendar.Id, reminderJobsToCancel);
        }

        var persistedCalendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Tasks)
            .SingleAsync(c => c.Id == calendar.Id, cancellationToken);

        var viewerZone = ResolveViewerZone();
        var calendarUserIds = new HashSet<Guid> { user.Id, persistedCalendar.UserId };
        if (persistedCalendar.LastUpdatedBy.HasValue) calendarUserIds.Add(persistedCalendar.LastUpdatedBy.Value);
        foreach (var task in persistedCalendar.Tasks) if (task.LastUpdatedBy.HasValue) calendarUserIds.Add(task.LastUpdatedBy.Value);

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => calendarUserIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            persistedCalendar, persistedCalendar.Tasks.Count, includeTasks: true,
            tasksOverride: null, viewerZone: viewerZone,
            viewerUserId: user.Id, activeSession: isOwner ? null : activeSession, userLookup: userLookup);

        var broadcastName = !string.IsNullOrWhiteSpace(user.Name) ? user.Name : (!string.IsNullOrWhiteSpace(user.Email) ? user.Email : "Planner");

        try
        {
            var notification = new CalendarUpdateNotification(dto.Id, user.Id, broadcastName, now, dto);
            await _calendarHub.Clients.Group(CalendarHub.GetGroupName(dto.Id)).CalendarUpdated(notification);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to broadcast update for calendar {CalendarId}", dto.Id);
        }

        if (isNew) return Created($"/api/calendars/{dto.Id}", dto);
        return Ok(dto);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCalendar(Guid id, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var calendar = await db.Calendars.SingleOrDefaultAsync(c => c.Id == id && c.UserId == user.Id, cancellationToken);
        if (calendar is null) return NotFound();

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
    public async Task<ActionResult<ClientDtos.CalendarDto>> SetPriority([FromBody] ClientDtos.SetPriorityRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request is null || request.CalendarId == Guid.Empty) return BadRequest("Calendar id is required.");

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var calendar = await db.Calendars
            .Include(c => c.Tasks)
            .SingleOrDefaultAsync(c => c.Id == request.CalendarId, cancellationToken);
        if (calendar is null) return NotFound();

        var isOwner = calendar.UserId == user.Id;
        DbCalendarModels.CalendarSession? session = null;

        if (!isOwner)
        {
            if (request.SessionId.HasValue)
            {
                session = await db.CalendarSessions
                    .SingleOrDefaultAsync(s =>
                        s.Id == request.SessionId.Value &&
                        s.CalendarId == calendar.Id &&
                        s.RevokedAt == null &&
                        s.AcceptedAt != null,
                        cancellationToken);
            }

            if (session is null)
            {
                session = await db.CalendarSessions
                    .SingleOrDefaultAsync(s =>
                        s.CalendarId == calendar.Id &&
                        s.UserId == user.Id &&
                        s.RevokedAt == null &&
                        s.AcceptedAt != null,
                        cancellationToken);
            }

            if (session is null || session.UserId != user.Id)
            {
                return NotFound();
            }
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

            var currentSessionId = session?.Id;
            await db.CalendarSessions
                .Where(s => s.UserId == user.Id && s.IsPriority && (!currentSessionId.HasValue || s.Id != currentSessionId.Value))
                .ExecuteUpdateAsync(updates => updates
                    .SetProperty(s => s.IsPriority, false), cancellationToken);
        }

        if (isOwner)
        {
            calendar.IsPriority = request.IsPriority;
            calendar.UpdatedAt = now;
            calendar.LastUpdatedBy = user.Id;
            calendar.LastUpdatedByTimeZone = uploaderZone;
        }
        else if (session is not null)
        {
            session.IsPriority = request.IsPriority;
        }

        await db.SaveChangesAsync(cancellationToken);

        var viewerZone = ResolveViewerZone();
        var userIdsForPriority = new HashSet<Guid> { user.Id, calendar.UserId };
        if (calendar.LastUpdatedBy.HasValue) userIdsForPriority.Add(calendar.LastUpdatedBy.Value);
        foreach (var task in calendar.Tasks) if (task.LastUpdatedBy.HasValue) userIdsForPriority.Add(task.LastUpdatedBy.Value);

        if (session is not null)
        {
            if (session.UserId.HasValue && session.UserId.Value != Guid.Empty) userIdsForPriority.Add(session.UserId.Value);
            userIdsForPriority.Add(session.CreatedByUserId);
            if (session.RevokedByUserId.HasValue) userIdsForPriority.Add(session.RevokedByUserId.Value);
        }

        var userLookup = await db.Users
            .AsNoTracking()
            .Where(u => userIdsForPriority.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var dto = ClientDtos.ToCalendarDto(
            calendar, calendar.Tasks.Count, includeTasks: true,
            tasksOverride: null, viewerZone: viewerZone,
            viewerUserId: user.Id, activeSession: session, userLookup: userLookup);

        return Ok(dto);
    }

    [HttpGet("{id:guid}/shares")]
    public async Task<ActionResult<IReadOnlyCollection<ClientDtos.CalendarShareDto>>> GetCalendarShares(Guid id,
        CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var owner = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (owner is null) return Unauthorized();

        var calendar = await db.Calendars
            .AsNoTracking()
            .Include(c => c.Sessions.Where(s => s.RevokedAt == null))
            .ThenInclude(s => s.User)
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, cancellationToken);
        if (calendar is null) return NotFound();

        var shares = calendar.Sessions
            .Where(s => s.RevokedAt == null)
            .Select(s => ClientDtos.ToCalendarShareDto(s, s.User))
            .OrderBy(s => s.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();

        shares.Insert(0, ClientDtos.ToOwnerShareDto(calendar, owner));
        return Ok(shares);
    }

    [HttpPost("{id:guid}/shares")]
    public async Task<ActionResult<ClientDtos.CalendarShareDto>> CreateCalendarShare(
        Guid id,
        [FromBody] ClientDtos.CreateCalendarShareRequest request,
        CancellationToken ct = default)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Email)) return BadRequest("Email is required.");

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        var trimmedEmail = request.Email.Trim();
        var normalizedEmail = trimmedEmail.ToLowerInvariant();

        await using var db = await _dbFactory.CreateDbContextAsync(ct);

        var owner = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, ct);
        if (owner is null) return Unauthorized();

        var calendar = await db.Calendars.SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, ct);
        if (calendar is null) return NotFound();

        if (!string.IsNullOrWhiteSpace(owner.Email) &&
            string.Equals(owner.Email.Trim(), normalizedEmail, StringComparison.OrdinalIgnoreCase))
            return BadRequest("Calendar owners already have access.");

        var targetUser = await db.Users.SingleOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == normalizedEmail, ct);

        var now = DateTimeOffset.UtcNow;
        var token = Guid.NewGuid().ToString("N");

        DbCalendarModels.CalendarSession session;

        if (targetUser is null)
        {
            var activeInvite = await db.CalendarSessions
                .AsNoTracking()
                .FirstOrDefaultAsync(s =>
                    s.CalendarId == calendar.Id &&
                    (s.UserId == null || s.UserId == Guid.Empty) &&
                    s.EmailNormalized == normalizedEmail &&
                    s.RevokedAt == null, ct);

            if (activeInvite is not null) return Conflict("A pending invite already exists for this calendar.");

            session = new DbCalendarModels.CalendarSession
            {
                Id = Guid.NewGuid(),
                CalendarId = calendar.Id,
                UserId = null,
                CreatedAt = now,
                CreatedByUserId = owner.Id,
                Permission = request.Permission,
                LastSeenAt = null,
                ShareToken = token,
                ShareTokenExpiresAt = now.Add(ShareTokenLifetime),
                Email = trimmedEmail,
                EmailNormalized = normalizedEmail
            };

            db.CalendarSessions.Add(session);
            await db.SaveChangesAsync(ct);

            QueueShareInviteEmail(owner, null, trimmedEmail, calendar, session);
            var dto = ClientDtos.ToCalendarShareDto(session, null);
            return CreatedAtAction(nameof(GetCalendarShares), new { id }, dto);
        }
        else
        {
            if (targetUser.Id == owner.Id) return BadRequest("Calendar owners already have access.");

            var activeShare = await db.CalendarSessions
                .AsNoTracking()
                .FirstOrDefaultAsync(s =>
                    s.CalendarId == calendar.Id &&
                    s.UserId == targetUser.Id &&
                    s.RevokedAt == null, ct);

            if (activeShare is not null) return Conflict("User already has access to this calendar.");

            session = new DbCalendarModels.CalendarSession
            {
                Id = Guid.NewGuid(),
                CalendarId = calendar.Id,
                UserId = targetUser.Id,
                CreatedAt = now,
                CreatedByUserId = owner.Id,
                Permission = request.Permission,
                LastSeenAt = null,
                ShareToken = token,
                ShareTokenExpiresAt = now.Add(ShareTokenLifetime),
                Email = targetUser.Email ?? trimmedEmail,
                EmailNormalized = (targetUser.Email ?? trimmedEmail).Trim().ToLowerInvariant()
            };

            db.CalendarSessions.Add(session);
            await db.SaveChangesAsync(ct);

            QueueShareInviteEmail(owner, targetUser, trimmedEmail, calendar, session);
            var dto = ClientDtos.ToCalendarShareDto(session, targetUser);
            return CreatedAtAction(nameof(GetCalendarShares), new { id }, dto);
        }
    }

    [HttpPost("{id:guid}/shares/{sessionId:guid}/permission")]
    public async Task<ActionResult<ClientDtos.CalendarShareDto>> UpdateCalendarSharePermission(Guid id, Guid sessionId,
        [FromBody] ClientDtos.UpdateCalendarSharePermissionRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null) return BadRequest("Permission is required.");

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var owner = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (owner is null) return Unauthorized();

        var calendar = await db.Calendars
            .AsNoTracking()
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, cancellationToken);
        if (calendar is null) return NotFound();

        var session = await db.CalendarSessions
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.Id == sessionId && s.CalendarId == calendar.Id, cancellationToken);
        if (session is null || session.RevokedAt != null) return NotFound();

        if (session.UserId == owner.Id) return BadRequest("Cannot change the owner's permissions.");

        session.Permission = request.Permission;
        await db.SaveChangesAsync(cancellationToken);

        var shareUser = session.User;
        if (shareUser is null && session.UserId.HasValue)
        {
            shareUser = await db.Users.AsNoTracking().SingleAsync(u => u.Id == session.UserId.Value, cancellationToken);
        }

        return Ok(ClientDtos.ToCalendarShareDto(session, shareUser));
    }

    [HttpPost("{id:guid}/shares/{sessionId:guid}/revoke")]
    public async Task<IActionResult> RevokeCalendarShare(Guid id, Guid sessionId, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var owner = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (owner is null) return Unauthorized();

        var calendar = await db.Calendars
            .AsNoTracking()
            .SingleOrDefaultAsync(c => c.Id == id && c.UserId == owner.Id, cancellationToken);
        if (calendar is null) return NotFound();

        var session = await db.CalendarSessions
            .SingleOrDefaultAsync(s => s.Id == sessionId && s.CalendarId == calendar.Id, cancellationToken);
        if (session is null || session.RevokedAt != null) return NotFound();

        if (session.UserId == owner.Id) return BadRequest("Cannot revoke the owner's access.");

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
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var session = await db.CalendarSessions
            .SingleOrDefaultAsync(s => s.CalendarId == id && s.UserId == user.Id && s.RevokedAt == null && s.AcceptedAt != null, cancellationToken);
        if (session is null) return NotFound();

        var now = DateTimeOffset.UtcNow;
        session.RevokedAt = now;
        session.RevokedByUserId = user.Id;
        session.ShareToken = null;
        session.ShareTokenExpiresAt = null;

        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("invites/{sessionId:guid}/accept")]
    public async Task<ActionResult<ClientDtos.CalendarShareDto>> AcceptCalendarInvite(Guid sessionId, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var session = await db.CalendarSessions
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.Id == sessionId && s.UserId == user.Id && s.RevokedAt == null, cancellationToken);
        if (session is null) return NotFound();
        if (session.AcceptedAt.HasValue) return BadRequest("Invite already accepted.");

        var now = DateTimeOffset.UtcNow;
        session.AcceptedAt = now;
        session.LastSeenAt = now;
        session.ShareToken = null;
        session.ShareTokenExpiresAt = null;

        await db.SaveChangesAsync(cancellationToken);
        return Ok(ClientDtos.ToCalendarShareDto(session, user));
    }

    [HttpPost("invites/{sessionId:guid}/decline")]
    public async Task<IActionResult> DeclineCalendarInvite(Guid sessionId, CancellationToken cancellationToken = default)
    {
        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var session = await db.CalendarSessions
            .SingleOrDefaultAsync(s => s.Id == sessionId && s.UserId == user.Id && s.RevokedAt == null, cancellationToken);
        if (session is null) return NotFound();
        if (session.AcceptedAt.HasValue) return BadRequest("Invite already accepted.");

        var now = DateTimeOffset.UtcNow;
        session.RevokedAt = now;
        session.RevokedByUserId = user.Id;
        session.ShareToken = null;
        session.ShareTokenExpiresAt = null;

        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("shares/accept")]
    public async Task<ActionResult<ClientDtos.CalendarShareDto>> AcceptCalendarShare([FromBody] ClientDtos.AcceptCalendarShareRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Token)) return BadRequest("Token is required.");

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);

        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null) return Unauthorized();

        var normalizedToken = request.Token.Trim();

        var session = await db.CalendarSessions
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.ShareToken == normalizedToken, cancellationToken);
        if (session is null || session.RevokedAt != null) return NotFound();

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

        if (session.ShareTokenExpiresAt is not null && session.ShareTokenExpiresAt < now) return BadRequest("This share link has expired.");

        session.ShareToken = null;
        session.ShareTokenExpiresAt = null;
        if (!session.AcceptedAt.HasValue)
        {
            session.AcceptedAt = now;
        }
        session.LastSeenAt = now;

        await db.SaveChangesAsync(cancellationToken);

        return Ok(ClientDtos.ToCalendarShareDto(session, user));
    }

    [AllowAnonymous]
    [HttpGet("shares/accept/link")]
    public IActionResult BeginAcceptLink([FromQuery] string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return BadRequest("Token is required.");
        if (User.Identity?.IsAuthenticated is true) return Redirect(Url.Action(nameof(AfterLoginAccept), new { token })!);

        var props = new Microsoft.AspNetCore.Authentication.AuthenticationProperties
        {
            RedirectUri = Url.Action(nameof(AfterLoginAccept), new { token })
        };

        return Challenge(props, "Google");
    }

    [Authorize]
    [HttpGet("shares/accept/after-login")]
    public async Task<IActionResult> AfterLoginAccept([FromQuery] string token, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(token)) return BadRequest("Token is required.");

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject)) return Unauthorized();

        await using var db = await _dbFactory.CreateDbContextAsync(ct);
        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, ct);
        if (user is null) return Unauthorized();

        var normalized = token.Trim();
        var session = await db.CalendarSessions.AsNoTracking().SingleOrDefaultAsync(s => s.ShareToken == normalized, ct);
        if (session is null || session.RevokedAt != null) return NotFound();

        var now = DateTimeOffset.UtcNow;
        if (session.ShareTokenExpiresAt is not null && session.ShareTokenExpiresAt < now) return BadRequest("This share link has expired.");

        var userId = user.Id;
        var email = user.Email;
        var emailNormalized = string.IsNullOrWhiteSpace(email) ? null : email.Trim().ToLowerInvariant();

        if (!session.UserId.HasValue || session.UserId == Guid.Empty || session.UserId != userId)
        {
            await db.CalendarSessions
                .Where(s => s.Id == session.Id)
                .ExecuteUpdateAsync(updates => updates
                    .SetProperty(s => s.UserId, userId)
                    .SetProperty(s => s.Email, s => s.Email ?? email)
                    .SetProperty(s => s.EmailNormalized, s => s.EmailNormalized ?? emailNormalized)
                    .SetProperty(s => s.AcceptedAt, now)
                    .SetProperty(s => s.LastSeenAt, now)
                    .SetProperty(s => s.ShareToken, (string?)null)
                    .SetProperty(s => s.ShareTokenExpiresAt, (DateTimeOffset?)null), ct);
        }
        else
        {
            await db.CalendarSessions
                .Where(s => s.Id == session.Id)
                .ExecuteUpdateAsync(updates => updates
                    .SetProperty(s => s.AcceptedAt, s => s.AcceptedAt ?? now)
                    .SetProperty(s => s.LastSeenAt, now)
                    .SetProperty(s => s.ShareToken, (string?)null)
                    .SetProperty(s => s.ShareTokenExpiresAt, (DateTimeOffset?)null), ct);
        }

        return Redirect($"/calendars/builder?id={session.CalendarId:D}");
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
            _logger.LogDebug("Skipping invite email because email is empty for calendar {CalendarId} (user: {UserId}).", calendar.Id, invitee?.Id);
            return;
        }

        var recipientHasAccount = session.UserId.HasValue && session.UserId != Guid.Empty;

        if (!recipientHasAccount && string.IsNullOrWhiteSpace(session.ShareToken))
        {
            _logger.LogDebug("Skipping invite email because share token is missing for calendar {CalendarId}.", calendar.Id);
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
        if (TryResolveTimeZone(GetRequestedTimeZoneId(), out var zone)) return zone;
        return DateTimeZone.Utc;
    }

    private DateTimeZone ResolveUploaderZone(string? providedTimeZone)
    {
        if (TryResolveTimeZone(providedTimeZone, out var zone)) return zone;
        return ResolveViewerZone();
    }

    private bool TryResolveTimeZone(string? timeZoneId, out DateTimeZone zone)
    {
        if (!string.IsNullOrWhiteSpace(timeZoneId))
        {
            var trimmed = timeZoneId.Trim();
            var resolved = _timeZoneProvider.GetZoneOrNull(trimmed);
            if (resolved is not null) { zone = resolved; return true; }
        }
        zone = DateTimeZone.Utc;
        return false;
    }

    private string? GetRequestedTimeZoneId()
    {
        if (Request.Query.TryGetValue("tz", out var queryTz) && queryTz.Count > 0)
        {
            var fromQuery = queryTz.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromQuery)) return fromQuery;
        }

        if (Request.Headers.TryGetValue("Time-Zone", out var headerTz) && headerTz.Count > 0)
        {
            var fromHeader = headerTz.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromHeader)) return fromHeader;
        }

        if (Request.Headers.TryGetValue("X-Timezone", out var altHeader) && altHeader.Count > 0)
        {
            var fromHeader = altHeader.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromHeader)) return fromHeader;
        }

        if (Request.Headers.TryGetValue("Timezone", out var legacyHeader) && legacyHeader.Count > 0)
        {
            var fromHeader = legacyHeader.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(fromHeader)) return fromHeader;
        }

        return null;
    }

    private static string? NormalizeOffset(string? rawOffset, DateTimeOffset time, DateTimeZone zone)
    {
        if (!string.IsNullOrWhiteSpace(rawOffset)) return rawOffset;

        var instant = Instant.FromDateTimeOffset(time);
        var offset = zone.GetUtcOffset(instant);
        if (offset == Offset.Zero) return "Z";

        var offsetSpan = offset.ToTimeSpan();
        var sign = offsetSpan >= TimeSpan.Zero ? "+" : "-";
        var absolute = offsetSpan.Duration();
        return $"{sign}{absolute:hh\\:mm}";
    }

    private static int? NormalizeReminderLeadDays(int? value)
        => value is >= 0 and <= 30 ? value : null;

    private static int? NormalizeReminderMinutes(int? value)
        => value is >= 0 and < 24 * 60 ? value : null;

    private void QueueReminderSync(Guid calendarId, IReadOnlyCollection<string> reminderJobsToCancel)
    {
        var jobIds = reminderJobsToCancel?.Count > 0
            ? reminderJobsToCancel.ToArray()
            : Array.Empty<string>();

        _taskQueue.Queue(async ct =>
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var scheduler = scope.ServiceProvider.GetRequiredService<ITaskReminderScheduler>();
                var db = scope.ServiceProvider.GetRequiredService<AppDb>();

                if (jobIds.Length > 0)
                {
                    await scheduler.CancelJobsAsync(jobIds, ct);
                }

                var calendar = await db.Calendars
                    .Include(c => c.Tasks)
                    .SingleOrDefaultAsync(c => c.Id == calendarId, ct);

                if (calendar is null)
                {
                    return;
                }

                await scheduler.SyncCalendarAsync(calendar, ct);
                await db.SaveChangesAsync(ct);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to sync reminder jobs for calendar {CalendarId}", calendarId);
            }
        });
    }
}
