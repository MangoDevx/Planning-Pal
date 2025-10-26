using System.Collections.Generic;
using System.Linq;
using NodaTime;

namespace PlanningPalBackend.Models;

public static class ClientDtos
{
    public sealed record UserDto(Guid Id, string Email, string Name, string? AvatarUrl = null);

    public sealed record CalendarTaskDto(
        Guid Id,
        string Name,
        DateTimeOffset Time,
        string? Offset,
        Guid? LabelId,
        string? LabelName,
        string? Color,
        bool? Optional,
        double? Weight,
        Guid? LastUpdatedBy,
        DateTimeOffset? LastUpdatedAt,
        string? SourceTimeZone,
        string? ResolvedTimeZone,
        DateTimeOffset TimeUtc,
        string? LastUpdatedByTimeZone,
        string? LastUpdatedByName,
        string? Status,
        int? ReminderLeadDays,
        int? ReminderTimeOfDayMinutes,
        DateTimeOffset? ReminderNextFireAtUtc);

    public sealed record CalendarDto(
        Guid Id,
        Guid UserId,
        string Name,
        bool IsPriority,
        DateTimeOffset UpdatedAt,
        Guid? LastUpdatedBy,
        string? LastUpdatedByName,
        string ResolvedTimeZone,
        int TaskCount,
        IReadOnlyCollection<CalendarTaskDto> Tasks,
        bool IsOwner,
        Guid? SessionId,
        DbCalendarModels.CalendarPermissionLevel AccessLevel);

    public sealed record CreateCalendarRequest(
        Guid Id,
        string? Name,
        bool? IsPriority,
        string? TimeZone,
        IReadOnlyCollection<CreateCalendarTaskRequest>? Tasks);

    public sealed record CreateCalendarTaskRequest(
        Guid? Id,
        string Name,
        DateTimeOffset Time,
        string? Offset,
        string? TimeZone,
        Guid? LabelId,
        string? Color,
        bool? Optional,
        double? Weight,
        Guid? LastUpdatedBy,
        DateTimeOffset? LastUpdatedAt,
        string? Status,
        int? ReminderLeadDays,
        int? ReminderTimeOfDayMinutes);

    public sealed record SetPriorityRequest(Guid CalendarId, bool IsPriority, Guid? SessionId = null);

    public sealed record CalendarListDto(
        Guid UserID,
        IReadOnlyCollection<CalendarDto> Calendars,
        IReadOnlyCollection<CalendarInviteDto> Invites);

    public sealed record NoteDto(
        Guid Id,
        Guid UserId,
        string Title,
        string Body,
        DateTimeOffset CreatedAt,
        DateTimeOffset? UpdatedAt,
        DateTimeOffset? ExpiresAt,
        Guid? ColorId,
        string? ColorSlug,
        string? ColorName,
        string? ColorHex);

    public sealed record CreateNoteRequest(
        string Title,
        string Body,
        DateTimeOffset? ExpiresAt,
        Guid? ColorId);

    public sealed record UpdateNoteRequest(
        string? Title,
        string? Body,
        DateTimeOffset? ExpiresAt,
        Guid? ColorId,
        bool RemoveColor = false);

    public sealed record ColorDto(Guid Id, string Slug, string Name, string Hex, bool IsDefault);

    public sealed record LabelDto(Guid Id, Guid UserId, string Name, Guid? ColorId, string? ColorSlug, string? ColorName, string? ColorHex);

    public sealed record CreateLabelRequest(string Name, Guid? ColorId);

    public sealed record UpdateLabelRequest(string? Name, Guid? ColorId, bool RemoveColor = false);

    public sealed record CalendarShareDto(
        Guid Id,
        Guid CalendarId,
        Guid? UserId,
        bool IsOwner,
        string? Email,
        string Name,
        string? AvatarUrl,
        DbCalendarModels.CalendarPermissionLevel Permission,
        DateTimeOffset CreatedAt,
        DateTimeOffset? LastSeenAt,
        string? ShareToken,
        DateTimeOffset? ShareTokenExpiresAt,
        DateTimeOffset? RevokedAt,
        Guid? RevokedByUserId,
        string Status);

    public sealed record CalendarInviteDto(
        Guid SessionId,
        Guid CalendarId,
        string CalendarName,
        string OwnerName,
        string? OwnerEmail,
        DbCalendarModels.CalendarPermissionLevel Permission,
        DateTimeOffset CreatedAt,
        DateTimeOffset? ExpiresAt);

    public sealed record CreateCalendarShareRequest(string Email, DbCalendarModels.CalendarPermissionLevel Permission);

    public sealed record UpdateCalendarSharePermissionRequest(DbCalendarModels.CalendarPermissionLevel Permission);

    public sealed record AcceptCalendarShareRequest(string Token);

    public static CalendarDto ToCalendarDto(
        DbCalendarModels.Calendar calendar,
        int taskCount,
        bool includeTasks,
        IEnumerable<DbCalendarModels.CalendarTask>? tasksOverride = null,
        DateTimeZone? viewerZone = null,
        Guid? viewerUserId = null,
        DbCalendarModels.CalendarSession? activeSession = null,
        IReadOnlyDictionary<Guid, DbAuthModels.User>? userLookup = null)
    {
        var tasksSource = includeTasks ? (tasksOverride ?? calendar.Tasks) : Array.Empty<DbCalendarModels.CalendarTask>();
        var zone = viewerZone ?? DateTimeZone.Utc;

        string? ResolveUserName(Guid? id)
        {
            if (!id.HasValue || userLookup is null)
            {
                return null;
            }

            return userLookup.TryGetValue(id.Value, out var record) ? record.Name : null;
        }

        var tasks = tasksSource
            .OrderBy(t => t.Time)
            .Select(t =>
            {
                var utc = NormalizeUtc(t.Time);
                var instant = Instant.FromDateTimeOffset(utc);
                var zoned = instant.InZone(zone);

                return new CalendarTaskDto(
                    t.Id,
                    t.Name,
                    zoned.ToDateTimeOffset(),
                    FormatOffset(zoned.Offset),
                    t.LabelId,
                    t.LabelName,
                    t.Color,
                    t.Optional,
                    t.Weight,
                    t.LastUpdatedBy,
                    t.LastUpdatedAt?.ToUniversalTime(),
                    t.SourceTimeZone,
                    zone.Id,
                    utc,
                    t.LastUpdatedByTimeZone,
                    ResolveUserName(t.LastUpdatedBy),
                    "unchanged",
                    t.ReminderLeadDays,
                    t.ReminderTimeOfDayMinutes,
                    t.ReminderNextFireAt?.ToUniversalTime());
            })
            .ToArray();

        var isOwner = viewerUserId.HasValue && calendar.UserId == viewerUserId.Value;
        var accessLevel = isOwner
            ? DbCalendarModels.CalendarPermissionLevel.Editor
            : activeSession?.Permission ?? DbCalendarModels.CalendarPermissionLevel.Viewer;
        var lastUpdatedByName = ResolveUserName(calendar.LastUpdatedBy);
        var isPriority = isOwner
            ? calendar.IsPriority
            : (activeSession?.IsPriority ?? calendar.IsPriority);

        return new CalendarDto(
            calendar.Id,
            calendar.UserId,
            calendar.Name,
            isPriority,
            calendar.UpdatedAt,
            calendar.LastUpdatedBy,
            lastUpdatedByName,
            zone.Id,
            taskCount,
            tasks,
            isOwner,
            activeSession?.Id,
            accessLevel);
    }

    public static NoteDto ToNoteDto(DbNoteModels.Note note)
    {
        return new NoteDto(
            note.Id,
            note.UserId,
            note.Title,
            note.Body,
            note.CreatedAt,
            note.UpdatedAt,
            note.ExpiresAt,
            note.ColorId,
            note.Color?.Slug,
            note.Color?.Name,
            note.Color?.Hex);
    }

    public static ColorDto ToColorDto(DbColorModels.Color color) =>
        new(color.Id, color.Slug, color.Name, color.Hex, color.IsDefault);

    public static LabelDto ToLabelDto(DbLabelModels.Label label) =>
        new(
            label.Id,
            label.UserId,
            label.Name,
            label.ColorId,
            label.Color?.Slug,
            label.Color?.Name,
            label.Color?.Hex);

    private static DateTimeOffset NormalizeUtc(DateTimeOffset time)
    {
        var utc = time.ToUniversalTime();
        return new DateTimeOffset(utc.UtcDateTime, TimeSpan.Zero);
    }

    private static string? FormatOffset(Offset offset)
    {
        if (offset == Offset.Zero)
        {
            return "Z";
        }

        return offset.ToString("+HH:mm", null);
    }

    public static CalendarShareDto ToCalendarShareDto(
        DbCalendarModels.CalendarSession session,
        DbAuthModels.User? user)
    {
        var status = session.AcceptedAt.HasValue ? "accepted" : "pending";
        var email = user?.Email ?? session.Email;
        var name = user?.Name;
        if (string.IsNullOrWhiteSpace(name))
        {
            name = email ?? "Pending invite";
        }

        return new CalendarShareDto(
            session.Id,
            session.CalendarId,
            session.UserId,
            false,
            email,
            name,
            user?.AvatarUrl,
            session.Permission,
            session.CreatedAt,
            session.LastSeenAt,
            session.ShareToken,
            session.ShareTokenExpiresAt,
            session.RevokedAt,
            session.RevokedByUserId,
            status);
    }

    public static CalendarInviteDto ToCalendarInviteDto(
        DbCalendarModels.CalendarSession session,
        DbCalendarModels.Calendar calendar,
        DbAuthModels.User owner)
    {
        var ownerName = string.IsNullOrWhiteSpace(owner.Name)
            ? (string.IsNullOrWhiteSpace(owner.Email) ? "Planner" : owner.Email)
            : owner.Name;

        return new CalendarInviteDto(
            session.Id,
            calendar.Id,
            calendar.Name,
            ownerName,
            owner.Email,
            session.Permission,
            session.CreatedAt,
            session.ShareTokenExpiresAt);
    }

    public static CalendarShareDto ToOwnerShareDto(
        DbCalendarModels.Calendar calendar,
        DbAuthModels.User owner)
    {
        return new CalendarShareDto(
            Guid.Empty,
            calendar.Id,
            owner.Id,
            true,
            owner.Email,
            owner.Name,
            owner.AvatarUrl,
            DbCalendarModels.CalendarPermissionLevel.Editor,
            calendar.CreatedAt,
            null,
            null,
            null,
            null,
            null,
            "owner");
    }
}
