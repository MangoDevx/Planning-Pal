using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using PlanningPalBackend.Models;
using PlanningPalBackend.Services;

namespace PlanningPalBackend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class NotificationsController(
    IDbContextFactory<AppDb> dbFactory,
    IOptions<PushOptions> pushOptions,
    IPushNotificationService pushNotifications,
    IHostEnvironment environment) : ControllerBase
{
    private readonly IDbContextFactory<AppDb> _dbFactory = dbFactory;
    private readonly PushOptions _pushOptions = pushOptions.Value;
    private readonly IPushNotificationService _pushNotifications = pushNotifications;
    private readonly IHostEnvironment _environment = environment;

    [HttpGet("key")]
    [AllowAnonymous]
    public ActionResult<object> GetPublicKey()
    {
        if (string.IsNullOrWhiteSpace(_pushOptions.PublicKey))
        {
            return NotFound();
        }

        return Ok(new { PublicKey = _pushOptions.PublicKey });
    }

    [HttpPost("subscribe")]
    [Authorize]
    public async Task<IActionResult> Subscribe([FromBody] PushSubscriptionRequest request, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_pushOptions.PublicKey) || string.IsNullOrWhiteSpace(_pushOptions.PrivateKey))
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, "Push notifications are not configured.");
        }

        if (request.Keys is null || string.IsNullOrWhiteSpace(request.Endpoint) ||
            string.IsNullOrWhiteSpace(request.Keys.P256dh) || string.IsNullOrWhiteSpace(request.Keys.Auth))
        {
            return BadRequest("Subscription payload is invalid.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        var existing = await db.PushSubscriptions.SingleOrDefaultAsync(s => s.Endpoint == request.Endpoint, cancellationToken);
        if (existing is null)
        {
            existing = new DbNotificationModels.PushSubscription
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                Endpoint = request.Endpoint,
                CreatedAt = DateTimeOffset.UtcNow,
            };
            db.PushSubscriptions.Add(existing);
        }
        else
        {
            existing.UserId = user.Id;
        }

        existing.P256dh = request.Keys.P256dh;
        existing.Auth = request.Keys.Auth;
        existing.Platform = request.Platform?.Trim();
        existing.UserAgent = request.UserAgent?.Trim() ?? Request.Headers["User-Agent"].ToString();
        existing.LastUsedAt = DateTimeOffset.UtcNow;
        existing.ExpirationTime = request.ExpirationTimeUnixMs.HasValue
            ? DateTimeOffset.FromUnixTimeMilliseconds(request.ExpirationTimeUnixMs.Value)
            : null;

        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { Status = "Subscribed" });
    }

    [HttpPost("tasks/{taskId:guid}/test")]
    [Authorize]
    public async Task<IActionResult> SendTestReminder(Guid taskId, [FromBody] TestReminderRequest request, CancellationToken cancellationToken = default)
    {
        if (!_environment.IsDevelopment())
        {
            return Forbid();
        }

        if (request is null || request.CalendarId == Guid.Empty)
        {
            return BadRequest("CalendarId is required.");
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Unauthorized();
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        var calendar = await db.Calendars
            .Include(c => c.Tasks)
            .Include(c => c.Sessions)
            .SingleOrDefaultAsync(c => c.Id == request.CalendarId, cancellationToken);

        if (calendar is null)
        {
            return NotFound();
        }

        var hasEditorAccess = calendar.UserId == user.Id
            || calendar.Sessions.Any(s => s.UserId == user.Id && s.AcceptedAt.HasValue && s.RevokedAt == null);

        if (!hasEditorAccess)
        {
            return Forbid();
        }

        var task = calendar.Tasks.FirstOrDefault(t => t.Id == taskId);
        if (task is null)
        {
            return NotFound();
        }

        await _pushNotifications.SendTaskReminderAsync(task, DateTimeOffset.UtcNow, cancellationToken);
        return Ok(new { Status = "Sent" });
    }
}

public sealed record PushSubscriptionKeysDto(string P256dh, string Auth);

public sealed record PushSubscriptionRequest(
    string Endpoint,
    PushSubscriptionKeysDto? Keys,
    long? ExpirationTimeUnixMs,
    string? Platform,
    string? UserAgent);

public sealed record TestReminderRequest(Guid CalendarId);
