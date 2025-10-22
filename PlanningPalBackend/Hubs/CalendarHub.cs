using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace PlanningPalBackend.Hubs;

[Authorize]
public sealed class CalendarHub : Hub<ICalendarClient>
{
    public static string GetGroupName(Guid calendarId) => $"calendar:{calendarId:D}";
}
