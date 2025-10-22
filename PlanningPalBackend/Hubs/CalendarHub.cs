using System;
using System.Collections.Generic;
using System.Linq;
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

    private const int MaxChatHistory = 200;
    private const int MaxChatContentLength = 1000;
    private const int MaxAvatarLength = 500;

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

        var history = await LoadChatHistoryAsync(calendarId);
        if (history.Count > 0)
        {
            await Clients.Caller.ChatHistoryLoaded(history);
        }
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
        var displayName = ResolveDisplayName(user);
        var normalizedContent = trimmed.Length > MaxChatContentLength ? trimmed[..MaxChatContentLength] : trimmed;
        var avatarUrl = user.AvatarUrl;
        if (!string.IsNullOrEmpty(avatarUrl) && avatarUrl.Length > MaxAvatarLength)
        {
            avatarUrl = avatarUrl[..MaxAvatarLength];
        }

        await using var db = await _dbFactory.CreateDbContextAsync();
        var entity = new DbCalendarModels.CalendarChatMessage
        {
            Id = Guid.NewGuid(),
            CalendarId = calendarId,
            UserId = user.Id,
            UserName = displayName,
            AvatarUrl = avatarUrl,
            Content = normalizedContent,
            SentAt = sentAt,
        };

        db.CalendarChatMessages.Add(entity);

        try
        {
            await db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to persist chat message for calendar {CalendarId}", calendarId);
            throw new HubException("Unable to save chat message.");
        }

        var payload = ToChatMessage(entity);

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

    private async Task<IReadOnlyList<CalendarChatMessage>> LoadChatHistoryAsync(Guid calendarId)
    {
        await using var db = await _dbFactory.CreateDbContextAsync();

        var history = await db.CalendarChatMessages
            .AsNoTracking()
            .Where(m => m.CalendarId == calendarId)
            .OrderBy(m => m.SentAt)
            .Take(MaxChatHistory)
            .ToListAsync();

        if (history.Count == 0)
        {
            return Array.Empty<CalendarChatMessage>();
        }

        var payload = new CalendarChatMessage[history.Count];
        for (var i = 0; i < history.Count; i++)
        {
            payload[i] = ToChatMessage(history[i]);
        }

        return payload;
    }

    private static CalendarChatMessage ToChatMessage(DbCalendarModels.CalendarChatMessage entity)
    {
        return new CalendarChatMessage(
            entity.CalendarId,
            entity.UserId,
            entity.UserName,
            entity.AvatarUrl,
            entity.SentAt,
            entity.Content);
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
