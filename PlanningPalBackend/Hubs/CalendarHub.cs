using System;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using NodaTime;
using PlanningPalBackend.Models;
using PlanningPalBackend.Services;

namespace PlanningPalBackend.Hubs;

[Authorize]
public sealed class CalendarHub(
    IDbContextFactory<AppDb> dbFactory,
    ICalendarPresenceTracker presenceTracker,
    IClock clock,
    ILogger<CalendarHub> logger) : Hub<ICalendarClient>
{
    private readonly IDbContextFactory<AppDb> _dbFactory = dbFactory;
    private readonly ICalendarPresenceTracker _presenceTracker = presenceTracker;
    private readonly IClock _clock = clock;
    private readonly ILogger<CalendarHub> _logger = logger;

    private const string UserCacheKey = "__calendar_user";

    public static string GetGroupName(Guid calendarId) => $"calendar:{calendarId:D}";

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var snapshots = await _presenceTracker.RemoveConnectionAsync(Context.ConnectionId);
        foreach (var snapshot in snapshots)
        {
            await Clients.Group(GetGroupName(snapshot.CalendarId)).PresenceSnapshot(snapshot);
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task JoinCalendar(Guid calendarId)
    {
        var user = await GetCurrentUserAsync();
        var access = await EnsureCalendarAccessAsync(calendarId, user.Id);
        if (!access)
        {
            throw new HubException("Calendar not found.");
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, GetGroupName(calendarId));

        var participant = new CalendarPresenceParticipant(
            user.Id,
            ResolveDisplayName(user),
            user.AvatarUrl);

        var snapshot = await _presenceTracker.AddParticipantAsync(calendarId, participant, Context.ConnectionId);
        _logger.LogInformation("User {UserId} joined calendar {CalendarId}", user.Id, calendarId);
        await Clients.Group(GetGroupName(calendarId)).PresenceSnapshot(snapshot);
    }

    public async Task LeaveCalendar(Guid calendarId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GetGroupName(calendarId));
        var snapshot = await _presenceTracker.RemoveParticipantAsync(calendarId, Context.ConnectionId);
        if (snapshot is not null)
        {
            _logger.LogInformation("User connection {ConnectionId} left calendar {CalendarId}", Context.ConnectionId, calendarId);
            await Clients.Group(GetGroupName(calendarId)).PresenceSnapshot(snapshot);
        }
    }

    public async Task SendChatMessage(Guid calendarId, string content)
    {
        var trimmed = content?.Trim();
        if (string.IsNullOrEmpty(trimmed))
        {
            throw new HubException("Message cannot be empty.");
        }

        if (!_presenceTracker.IsConnectionParticipant(calendarId, Context.ConnectionId))
        {
            throw new HubException("Join the calendar before sending messages.");
        }

        var user = await GetCurrentUserAsync();
        var access = await EnsureCalendarAccessAsync(calendarId, user.Id);
        if (!access)
        {
            throw new HubException("Calendar not found.");
        }

        var sentAt = _clock.GetCurrentInstant().ToDateTimeOffset();

        var payload = new CalendarChatMessage(
            calendarId,
            user.Id,
            ResolveDisplayName(user),
            user.AvatarUrl,
            sentAt,
            trimmed);

        _logger.LogInformation("User {UserId} sent chat message to calendar {CalendarId}", user.Id, calendarId);
        await Clients.Group(GetGroupName(calendarId)).ChatMessageReceived(payload);
    }

    private async Task<DbAuthModels.User> GetCurrentUserAsync()
    {
        if (Context.Items.TryGetValue(UserCacheKey, out var cached) && cached is DbAuthModels.User cachedUser)
        {
            return cachedUser;
        }

        var subject = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            throw new HubException("User context missing.");
        }

        await using var db = await _dbFactory.CreateDbContextAsync();
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.GoogleSubject == subject);
        if (user is null)
        {
            throw new HubException("User account not found.");
        }

        Context.Items[UserCacheKey] = user;
        return user;
    }

    private async Task<bool> EnsureCalendarAccessAsync(Guid calendarId, Guid userId)
    {
        await using var db = await _dbFactory.CreateDbContextAsync();

        var calendar = await db.Calendars
            .AsNoTracking()
            .SingleOrDefaultAsync(c => c.Id == calendarId);

        if (calendar is null)
        {
            return false;
        }

        if (calendar.UserId == userId)
        {
            return true;
        }

        var sessionExists = await db.CalendarSessions
            .AsNoTracking()
            .AnyAsync(s => s.CalendarId == calendarId && s.UserId == userId && s.RevokedAt == null);

        return sessionExists;
    }

    private static string ResolveDisplayName(DbAuthModels.User user)
    {
        if (!string.IsNullOrWhiteSpace(user.Name))
        {
            return user.Name;
        }

        if (!string.IsNullOrWhiteSpace(user.Email))
        {
            return user.Email;
        }

        return "Viewer";
    }
}
