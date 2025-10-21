using System.Linq;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class CalendarsController(IDbContextFactory<AppDb> dbFactory) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<ClientDtos.CalendarDto>> CreateCalendar([FromBody] ClientDtos.CreateCalendarRequest request)
    {
        if (request is null)
        {
            return BadRequest("Calendar payload is required.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await dbFactory.CreateDbContextAsync();
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.GoogleSubject == subject);
        if (user is null)
        {
            return Unauthorized();
        }

        var id = request.Id != Guid.Empty ? request.Id : Guid.NewGuid();

        var calendar = new DbCalendarModels.Calendar
        {
            Id = id,
            UserId = user.Id,
            Name = string.IsNullOrWhiteSpace(request.Name) ? "Untitled calendar" : request.Name.Trim(),
            IsPriority = request.IsPriority ?? false,
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow,
        };

        var tasks = (request.Tasks ?? Array.Empty<ClientDtos.CreateCalendarTaskRequest>())
            .Select(t => new DbCalendarModels.CalendarTask
            {
                Id = Guid.NewGuid(),
                CalendarId = calendar.Id,
                Name = string.IsNullOrWhiteSpace(t.Name) ? "Untitled task" : t.Name.Trim(),
                Time = t.Time,
                Offset = NormalizeOffset(t.Offset, t.Time),
                Label = t.Label,
                Color = t.Color,
                Optional = t.Optional,
                Weight = t.Weight,
                LastUpdatedBy = t.LastUpdatedBy,
                LastUpdatedAt = t.LastUpdatedAt
            })
            .ToList();

        foreach (var task in tasks)
        {
            calendar.Tasks.Add(task);
        }

        db.Calendars.Add(calendar);
        await db.SaveChangesAsync();

        var dto = ClientDtos.ToCalendarDto(calendar);
        return Created($"/api/calendars/{dto.Id}", dto);
    }

    private static string? NormalizeOffset(string? rawOffset, DateTimeOffset time)
    {
        if (!string.IsNullOrWhiteSpace(rawOffset))
        {
            return rawOffset;
        }

        var offset = time.Offset;
        if (offset == TimeSpan.Zero)
        {
            return "Z";
        }

        var sign = offset >= TimeSpan.Zero ? "+" : "-";
        var absolute = offset.Duration();
        return $"{sign}{absolute:hh\\:mm}";
    }
}
