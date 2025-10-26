using Hangfire;
using NodaTime;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Services;

public interface ITaskReminderScheduler
{
    Task SyncCalendarAsync(DbCalendarModels.Calendar calendar, CancellationToken cancellationToken = default);
    Task CancelJobsAsync(IEnumerable<string> jobIds, CancellationToken cancellationToken = default);
    Task CancelJobAsync(string? jobId, CancellationToken cancellationToken = default);
}

public sealed class TaskReminderScheduler(
    IBackgroundJobClient jobs,
    IClock clock,
    IDateTimeZoneProvider timeZones,
    ILogger<TaskReminderScheduler> logger) : ITaskReminderScheduler
{
    private readonly IBackgroundJobClient _jobs = jobs;
    private readonly IClock _clock = clock;
    private readonly IDateTimeZoneProvider _timeZones = timeZones;
    private readonly ILogger<TaskReminderScheduler> _logger = logger;

    public async Task SyncCalendarAsync(DbCalendarModels.Calendar calendar, CancellationToken cancellationToken = default)
    {
        if (calendar.Tasks is null || calendar.Tasks.Count == 0)
        {
            return;
        }

        foreach (var task in calendar.Tasks)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await SyncTaskAsync(calendar, task, cancellationToken);
        }
    }

    public async Task CancelJobsAsync(IEnumerable<string> jobIds, CancellationToken cancellationToken = default)
    {
        foreach (var jobId in jobIds)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await CancelJobAsync(jobId, cancellationToken);
        }
    }

    public Task CancelJobAsync(string? jobId, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(jobId))
        {
            return Task.CompletedTask;
        }

        try
        {
            _jobs.Delete(jobId);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to delete reminder job {JobId}", jobId);
        }

        return Task.CompletedTask;
    }

    private async Task SyncTaskAsync(DbCalendarModels.Calendar calendar, DbCalendarModels.CalendarTask task, CancellationToken cancellationToken)
    {
        if (!task.ReminderLeadDays.HasValue || !task.ReminderTimeOfDayMinutes.HasValue)
        {
            await ClearReminderAsync(task, cancellationToken);
            return;
        }

        var leadDays = task.ReminderLeadDays.Value;
        var timeOfDayMinutes = task.ReminderTimeOfDayMinutes.Value;

        if (leadDays is < 0 or > 30 || timeOfDayMinutes is < 0 or >= 24 * 60)
        {
            await ClearReminderAsync(task, cancellationToken);
            return;
        }

        var now = _clock.GetCurrentInstant();
        var taskInstant = Instant.FromDateTimeOffset(task.Time);
        if (taskInstant <= now)
        {
            await ClearReminderAsync(task, cancellationToken);
            return;
        }

        var zone = ResolveZone(task, calendar);
        var reminderInstant = ComputeReminderInstant(taskInstant, zone, leadDays, timeOfDayMinutes);
        if (reminderInstant is null)
        {
            await ClearReminderAsync(task, cancellationToken);
            return;
        }

        var targetInstant = reminderInstant.Value <= now
            ? now.Plus(Duration.FromSeconds(5))
            : reminderInstant.Value;
        var targetOffset = targetInstant.ToDateTimeOffset();

        if (task.ReminderNextFireAt.HasValue && task.ReminderJobId is not null)
        {
            var previous = Instant.FromDateTimeOffset(task.ReminderNextFireAt.Value);
            if (previous == targetInstant)
            {
                return;
            }
        }

        await ClearReminderAsync(task, cancellationToken);

        try
        {
            var jobId = _jobs.Schedule<ITaskReminderDispatcher>(
                dispatcher => dispatcher.DeliverReminder(task.CalendarId, task.Id, targetOffset, CancellationToken.None),
                targetOffset);
            task.ReminderJobId = jobId;
            task.ReminderNextFireAt = targetOffset;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to schedule reminder for task {TaskId}", task.Id);
            await ClearReminderAsync(task, cancellationToken);
        }
    }

    private async Task ClearReminderAsync(DbCalendarModels.CalendarTask task, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(task.ReminderJobId))
        {
            await CancelJobAsync(task.ReminderJobId, cancellationToken);
        }

        task.ReminderJobId = null;
        task.ReminderNextFireAt = null;
    }

    private DateTimeZone ResolveZone(DbCalendarModels.CalendarTask task, DbCalendarModels.Calendar calendar)
    {
        var zoneId = task.SourceTimeZone
            ?? calendar.LastUpdatedByTimeZone
            ?? calendar.CreatedByTimeZone
            ?? "UTC";
        return _timeZones.GetZoneOrNull(zoneId) ?? DateTimeZone.Utc;
    }

    private static Instant? ComputeReminderInstant(Instant taskInstant, DateTimeZone zone, int leadDays, int minutes)
    {
        var taskZoned = taskInstant.InZone(zone);
        var reminderDate = taskZoned.Date.PlusDays(-leadDays);
        var timeOfDay = LocalTime.FromMinutesSinceMidnight(minutes);
        var reminderLocal = reminderDate.At(timeOfDay);
        var zoned = zone.AtLeniently(reminderLocal);
        return zoned.ToInstant();
    }
}
