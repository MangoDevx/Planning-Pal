using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Threading;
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
    private readonly PushOptions _options = pushOptions.Value;

    public async Task SendTaskReminderAsync(DbCalendarModels.CalendarTask task, DateTimeOffset scheduledAt, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_options.PublicKey) || string.IsNullOrWhiteSpace(_options.PrivateKey))
        {
            logger.LogInformation("Push notifications disabled; skipping reminder for task {TaskId}", task.Id);
            return;
        }

        if (task.Calendar is null)
        {
            logger.LogWarning("Task {TaskId} missing calendar reference", task.Id);
            return;
        }

        var recipients = ResolveRecipientUserIds(task.Calendar);
        if (recipients.Count == 0)
        {
            return;
        }

        var subscriptionSnapshots = await LoadSubscriptionsAsync(recipients, cancellationToken);
        if (subscriptionSnapshots.Count == 0)
        {
            return;
        }

        var payload = BuildPayload(task, scheduledAt);
        var delivery = await DeliverInParallelAsync(task, payload, subscriptionSnapshots, cancellationToken);
        if (!delivery.HasChanges)
        {
            return;
        }

        await PersistDeliveryResultsAsync(delivery, cancellationToken);
    }

    private async Task<IReadOnlyList<SubscriptionSnapshot>> LoadSubscriptionsAsync(HashSet<Guid> recipients, CancellationToken cancellationToken)
    {
        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);
        var subscriptions = await db.PushSubscriptions
            .Where(s => recipients.Contains(s.UserId))
            .Select(s => new SubscriptionSnapshot(s.Id, s.UserId, s.Endpoint, s.P256dh, s.Auth))
            .ToListAsync(cancellationToken);

        return subscriptions;
    }

    private async Task PersistDeliveryResultsAsync(DeliveryResult delivery, CancellationToken cancellationToken)
    {
        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);
        var now = DateTimeOffset.UtcNow;

        if (delivery.SuccessfulSubscriptionIds.Count > 0)
        {
            var successfulIds = delivery.SuccessfulSubscriptionIds.ToArray();
            await db.PushSubscriptions
                .Where(s => successfulIds.Contains(s.Id))
                .ExecuteUpdateAsync(updates => updates.SetProperty(s => s.LastUsedAt, _ => now), cancellationToken);
        }

        if (delivery.ExpiredSubscriptionIds.Count > 0)
        {
            var expiredIds = delivery.ExpiredSubscriptionIds.ToArray();
            await db.PushSubscriptions
                .Where(s => expiredIds.Contains(s.Id))
                .ExecuteDeleteAsync(cancellationToken);
        }
    }

    private async Task<DeliveryResult> DeliverInParallelAsync(DbCalendarModels.CalendarTask task, string payload, IReadOnlyList<SubscriptionSnapshot> subscriptions, CancellationToken cancellationToken)
    {
        var successes = new ConcurrentBag<Guid>();
        var expired = new ConcurrentBag<Guid>();
        var parallelism = ResolveParallelism(subscriptions.Count);
        using var throttler = new SemaphoreSlim(parallelism);

        var sendTasks = subscriptions.Select(subscription => SendWithThrottleAsync(task.Id, payload, subscription, throttler, successes, expired, cancellationToken));
        await Task.WhenAll(sendTasks);

        return new DeliveryResult(successes.ToArray(), expired.ToArray());
    }

    private int ResolveParallelism(int subscriptionCount)
    {
        var configured = _options.MaxParallelDeliveries;
        var baseline = configured > 0 ? configured : Environment.ProcessorCount;
        return Math.Max(1, Math.Min(subscriptionCount, baseline));
    }

    private async Task SendWithThrottleAsync(
        Guid taskId,
        string payload,
        SubscriptionSnapshot subscription,
        SemaphoreSlim throttler,
        ConcurrentBag<Guid> successes,
        ConcurrentBag<Guid> expired,
        CancellationToken cancellationToken)
    {
        await throttler.WaitAsync(cancellationToken);
        try
        {
            cancellationToken.ThrowIfCancellationRequested();
            var pushSubscription = BuildSubscription(subscription);
            var message = BuildMessage(payload);
            await pushClient.RequestPushMessageDeliveryAsync(pushSubscription, message, cancellationToken);
            successes.Add(subscription.Id);
        }
        catch (PushServiceClientException ex) when (ex.StatusCode == HttpStatusCode.Gone || ex.StatusCode == HttpStatusCode.NotFound)
        {
            logger.LogInformation("Removing expired subscription for user {UserId}", subscription.UserId);
            expired.Add(subscription.Id);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to send reminder notification for task {TaskId}", taskId);
        }
        finally
        {
            throttler.Release();
        }
    }

    private static PushSubscription BuildSubscription(SubscriptionSnapshot subscription)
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
        return timeZones.GetZoneOrNull(zoneId) ?? DateTimeZone.Utc;
    }

    private sealed record SubscriptionSnapshot(Guid Id, Guid UserId, string Endpoint, string P256dh, string Auth);

    private sealed record DeliveryResult(IReadOnlyCollection<Guid> SuccessfulSubscriptionIds, IReadOnlyCollection<Guid> ExpiredSubscriptionIds)
    {
        public bool HasChanges => SuccessfulSubscriptionIds.Count > 0 || ExpiredSubscriptionIds.Count > 0;
    }
}
