using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PlanningPalBackend.Hubs;

namespace PlanningPalBackend.Services;

public interface ICalendarPresenceTracker
{
    Task<CalendarPresenceSnapshot> AddParticipantAsync(Guid calendarId, CalendarPresenceParticipant participant, string connectionId);

    Task<CalendarPresenceSnapshot?> RemoveParticipantAsync(Guid calendarId, string connectionId);

    Task<IReadOnlyCollection<CalendarPresenceSnapshot>> RemoveConnectionAsync(string connectionId);

    bool IsConnectionParticipant(Guid calendarId, string connectionId);
}
