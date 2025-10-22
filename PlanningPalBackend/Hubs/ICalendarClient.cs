using System.Collections.Generic;
using System.Threading.Tasks;

namespace PlanningPalBackend.Hubs;

public interface ICalendarClient
{
    Task PresenceSnapshot(CalendarPresenceSnapshot snapshot);

    Task ChatMessageReceived(CalendarChatMessage message);

    Task ChatHistoryLoaded(IReadOnlyCollection<CalendarChatMessage> messages);

    Task CalendarUpdated(CalendarUpdateNotification notification);
}
