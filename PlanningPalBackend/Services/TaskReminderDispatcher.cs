using Hangfire;
using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Services;

public interface ITaskReminderDispatcher
{
    Task DeliverReminder(Guid calendarId, Guid taskId, DateTimeOffset scheduledAt, CancellationToken cancellationToken = default);
}

[Queue("reminders")]
public sealed class TaskReminderDispatcher(
    IDbContextFactory<AppDb> dbFactory,
    IPushNotificationService pushNotifications,
    ILogger<TaskReminderDispatcher> logger) : ITaskReminderDispatcher
{
    private readonly IDbContextFactory<AppDb> _dbFactory = dbFactory;
    private readonly IPushNotificationService _pushNotifications = pushNotifications;
    private readonly ILogger<TaskReminderDispatcher> _logger = logger;

    public async Task DeliverReminder(Guid calendarId, Guid taskId, DateTimeOffset scheduledAt, CancellationToken cancellationToken = default)
    {
        await using var db = await _dbFactory.CreateDbContextAsync(cancellationToken);
        var task = await db.CalendarTasks
            .Include(t => t.Calendar)
            .ThenInclude(c => c!.Sessions)
            .SingleOrDefaultAsync(t => t.Id == taskId && t.CalendarId == calendarId, cancellationToken);

        if (task is null || task.Calendar is null)
        {
            _logger.LogWarning("Reminder job {TaskId} missing task or calendar", taskId);
            return;
        }

        try
        {
            await _pushNotifications.SendTaskReminderAsync(task, scheduledAt, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to deliver reminder for task {TaskId}", taskId);
        }

        task.ReminderJobId = null;
        task.ReminderNextFireAt = null;
        await db.SaveChangesAsync(cancellationToken);
    }
}
