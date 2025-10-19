using System.Threading.Channels;

namespace PlanningPalBackend.Models;

public sealed class BackgroundTaskQueue() : IBackgroundTaskQueue
{
    private readonly Channel<Func<CancellationToken, Task>> _channel = Channel.CreateUnbounded<Func<CancellationToken, Task>>(
        new UnboundedChannelOptions { SingleReader = true, SingleWriter = false });

    public void Queue(Func<CancellationToken, Task> work)
        => _channel.Writer.TryWrite(work);

    public ValueTask QueueAsync(Func<CancellationToken, Task> work, CancellationToken ct = default)
        => _channel.Writer.WriteAsync(work, ct);

    public ChannelReader<Func<CancellationToken, Task>> Reader => _channel.Reader;
}

public interface IBackgroundTaskQueue
{
    void Queue(Func<CancellationToken, Task> work);
    ValueTask QueueAsync(Func<CancellationToken, Task> work, CancellationToken ct = default);
}