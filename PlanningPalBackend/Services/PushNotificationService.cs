using System.Globalization;
using System.Net;
using System.Text.Json;
using Lib.Net.Http.WebPush;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using NodaTime;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Services;

public interface IPushNotificationService
{
    Task SendTaskReminderAsync(DbCalendarModels.CalendarTask task, DateTimeOffset scheduledAt, CancellationToken cancellationToken = default);
}

public sealed class PushNotificationService(
    IDbContextFactory<AppDb> dbFactory,
    PushServiceClient pushClient,
    IOptions<PushOptions> pushOptions,
    IDateTimeZoneProvider timeZones,
    ILogger<PushNotificationService> logger) : IPushNotificationService
{
    private readonly IDbContextFactory<AppDb> _dbFactory = dbFactory;
    private readonly PushServiceClient _pushClient = pushClient;
    private readonly PushOptions _options = pushOptions.Value;
    private readonly IDateTimeZoneProvider _timeZones = timeZones;
    private readonly ILogger<PushNotificationService> _logger = logger;

    public async Task SendTaskReminderAsync(DbCalendarModels.CalendarTask task, DateTimeOffset scheduledAt, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_options.PublicKey) || string.IsNullOrWhiteSpace(_options.PrivateKey))
        {
            _logger.LogInformation("Push notifications disabled; skipping reminder for task {TaskId}", task.Id);
            return;
        }

        if (task.Calendar is null)
        {
            _logger.LogWarning("Task {TaskId} missing calendar reference", task.Id);
            return;
        }

        var recipients = ResolveRecipientUserIds(task.Calendar);
        if (recipients.Count == 0)
        {
            return;
        }

        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);
        var subscriptions = await db.PushSubscriptions
            .Where(s => recipients.Contains(s.UserId))
            .ToListAsync(cancellationToken);

        if (subscriptions.Count == 0)
        {
            return;
        }

        var payload = BuildPayload(task, scheduledAt);

        foreach (var subscription in subscriptions.ToArray())
        {
            cancellationToken.ThrowIfCancellationRequested();
            try
            {
                var pushSubscription = BuildSubscription(subscription);
                var message = BuildMessage(payload);
                await _pushClient.RequestPushMessageDeliveryAsync(pushSubscription, message, cancellationToken);
                subscription.LastUsedAt = DateTimeOffset.UtcNow;
            }
            catch (PushServiceClientException ex) when (ex.StatusCode == HttpStatusCode.Gone || ex.StatusCode == HttpStatusCode.NotFound)
            {
                _logger.LogInformation("Removing expired subscription for user {UserId}", subscription.UserId);
                db.PushSubscriptions.Remove(subscription);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to send reminder notification for task {TaskId}", task.Id);
            }
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private static PushSubscription BuildSubscription(DbNotificationModels.PushSubscription subscription)
    {
        var pushSubscription = new PushSubscription
        {
            Endpoint = subscription.Endpoint,
        };
        pushSubscription.SetKey(PushEncryptionKeyName.P256DH, subscription.P256dh);
        pushSubscription.SetKey(PushEncryptionKeyName.Auth, subscription.Auth);
        return pushSubscription;
    }

    private static PushMessage BuildMessage(string payload)
    {
        return new PushMessage(payload)
        {
            Topic = "task-reminder",
            TimeToLive = 3600,
        };
    }

    private string BuildPayload(DbCalendarModels.CalendarTask task, DateTimeOffset scheduledAt)
    {
        var calendar = task.Calendar!;
        var zone = ResolveZone(task, calendar);
        var instant = Instant.FromDateTimeOffset(task.Time);
        var zoned = instant.InZone(zone);
        var localDateTime = zoned.ToDateTimeOffset().DateTime;
        var eventLabel = localDateTime.ToString("MMM d, yyyy h:mm tt", CultureInfo.InvariantCulture);
        var title = string.IsNullOrWhiteSpace(task.Name) ? "Upcoming task" : task.Name;
        var urlBase = _options.AppBaseUrl?.TrimEnd('/') ?? "https://planning.keithrm.com";
        var targetUrl = $"{urlBase}/dashboard?calendarId={calendar.Id}&taskId={task.Id}";
        var body = $"Scheduled for {eventLabel} ({zone.Id})";

        return JsonSerializer.Serialize(new
        {
            title = $"Reminder: {title}",
            body,
            url = targetUrl,
            calendarId = calendar.Id,
            taskId = task.Id,
            scheduledAt = scheduledAt.ToUniversalTime(),
        });
    }

    private static HashSet<Guid> ResolveRecipientUserIds(DbCalendarModels.Calendar calendar)
    {
        var recipients = new HashSet<Guid> { calendar.UserId };
        if (calendar.Sessions is null)
        {
            return recipients;
        }

        foreach (var session in calendar.Sessions)
        {
            if (session.UserId.HasValue && session.AcceptedAt.HasValue && session.RevokedAt == null)
            {
                recipients.Add(session.UserId.Value);
            }
        }

        return recipients;
    }

    private DateTimeZone ResolveZone(DbCalendarModels.CalendarTask task, DbCalendarModels.Calendar calendar)
    {
        var zoneId = task.SourceTimeZone
            ?? calendar.LastUpdatedByTimeZone
            ?? calendar.CreatedByTimeZone
            ?? "UTC";
        return _timeZones.GetZoneOrNull(zoneId) ?? DateTimeZone.Utc;
    }
}
