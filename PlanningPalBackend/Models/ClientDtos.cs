using System.Collections.Generic;
using System.Linq;

namespace PlanningPalBackend.Models;

public static class ClientDtos
{
    public sealed record UserDto(Guid Id, string Email, string Name, string? AvatarUrl = null);

    public sealed record CalendarTaskDto(
        Guid Id,
        string Name,
        DateTimeOffset Time,
        string? Offset,
        string? Label,
        string? Color,
        bool? Optional,
        double? Weight,
        string? LastUpdatedBy,
        DateTimeOffset? LastUpdatedAt);

    public sealed record CalendarDto(
        Guid Id,
        Guid UserId,
        string Name,
        bool IsPriority,
        IReadOnlyCollection<CalendarTaskDto> Tasks);

    public sealed record CreateCalendarRequest(
        Guid Id,
        string? Name,
        bool? IsPriority,
        IReadOnlyCollection<CreateCalendarTaskRequest>? Tasks);

    public sealed record CreateCalendarTaskRequest(
        string Name,
        DateTimeOffset Time,
        string? Offset,
        string? Label,
        string? Color,
        bool? Optional,
        double? Weight,
        string? LastUpdatedBy,
        DateTimeOffset? LastUpdatedAt);

    public sealed record CalendarListDto(Guid UserID, IReadOnlyCollection<CalendarDto> Calendars);

    public sealed record NoteDto(
        Guid Id,
        Guid UserId,
        string Title,
        string Body,
        DateTimeOffset CreatedAt,
        DateTimeOffset? UpdatedAt,
        DateTimeOffset? ExpiresAt);

    public sealed record CreateNoteRequest(
        string Title,
        string Body,
        DateTimeOffset? ExpiresAt);

    public sealed record UpdateNoteRequest(
        string? Title,
        string? Body,
        DateTimeOffset? ExpiresAt);

    public static CalendarDto ToCalendarDto(DbCalendarModels.Calendar calendar)
    {
        var tasks = calendar.Tasks
            .OrderBy(t => t.Time)
            .Select(t => new CalendarTaskDto(
                t.Id,
                t.Name,
                t.Time,
                t.Offset,
                t.Label,
                t.Color,
                t.Optional,
                t.Weight,
                t.LastUpdatedBy,
                t.LastUpdatedAt))
            .ToArray();

        return new CalendarDto(
            calendar.Id,
            calendar.UserId,
            calendar.Name,
            calendar.IsPriority,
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
            note.ExpiresAt);
    }
}
