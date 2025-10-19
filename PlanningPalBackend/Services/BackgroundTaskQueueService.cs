using System.Threading.Channels;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Services;

public class BackgroundTaskQueueService(
    IBackgroundTaskQueue queue,
    IServiceProvider sp,
    ILogger<BackgroundTaskQueueService> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (queue is not BackgroundTaskQueue btQueue)
            return;

        var reader = btQueue.Reader;
        while (!ct.IsCancellationRequested)
        {
            try
            {
                var job = await reader.ReadAsync(ct);
                using var scope = sp.CreateScope();
                await job(ct);
            }
            catch (Exception ex)
            {
                log.LogError(ex, "Background job failed");
            }
        }
    }
}