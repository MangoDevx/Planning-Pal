using System;
using System.Collections.Generic;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Hubs;

public sealed record CalendarPresenceParticipant(Guid UserId, string Name, string? AvatarUrl);

public sealed record CalendarPresenceSnapshot(Guid CalendarId, IReadOnlyCollection<CalendarPresenceParticipant> Participants);

public sealed record CalendarChatMessage(
    Guid CalendarId,
    Guid UserId,
    string UserName,
    string? AvatarUrl,
    DateTimeOffset SentAt,
    string Content);

public sealed record CalendarUpdateNotification(
    Guid CalendarId,
    Guid UpdatedBy,
    string? UpdatedByName,
    DateTimeOffset UpdatedAt,
    ClientDtos.CalendarDto Calendar);
