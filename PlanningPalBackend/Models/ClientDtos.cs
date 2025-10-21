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
        string? LastUpdatedByTimeZone);

    public sealed record CalendarDto(
        Guid Id,
        Guid UserId,
        string Name,
        bool IsPriority,
        DateTimeOffset UpdatedAt,
        Guid? LastUpdatedBy,
        string ResolvedTimeZone,
        int TaskCount,
        IReadOnlyCollection<CalendarTaskDto> Tasks);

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
        DateTimeOffset? LastUpdatedAt);

    public sealed record SetPriorityRequest(Guid CalendarId, bool IsPriority);

    public sealed record CalendarListDto(Guid UserID, IReadOnlyCollection<CalendarDto> Calendars);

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

    public static CalendarDto ToCalendarDto(
        DbCalendarModels.Calendar calendar,
        int taskCount,
        bool includeTasks,
        IEnumerable<DbCalendarModels.CalendarTask>? tasksOverride = null,
        DateTimeZone? viewerZone = null)
    {
        var tasksSource = includeTasks ? (tasksOverride ?? calendar.Tasks) : Array.Empty<DbCalendarModels.CalendarTask>();
        var zone = viewerZone ?? DateTimeZone.Utc;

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
                    t.LastUpdatedByTimeZone);
            })
            .ToArray();

        return new CalendarDto(
            calendar.Id,
            calendar.UserId,
            calendar.Name,
            calendar.IsPriority,
            calendar.UpdatedAt,
            calendar.LastUpdatedBy,
            zone.Id,
            taskCount,
            tasks);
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
}
