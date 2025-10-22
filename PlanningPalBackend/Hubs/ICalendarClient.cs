using System.Threading.Tasks;

namespace PlanningPalBackend.Hubs;

public interface ICalendarClient
{
    Task PresenceSnapshot(CalendarPresenceSnapshot snapshot);

    Task ChatMessageReceived(CalendarChatMessage message);

    Task CalendarUpdated(CalendarUpdateNotification notification);
}
