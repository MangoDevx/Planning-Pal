namespace PlanningPalBackend.Models;

public sealed class PushOptions
{
    public const string SectionName = "PushNotifications";

    public string Subject { get; set; } = "mailto:noreply@planningpal.app";

    public string PublicKey { get; set; } = string.Empty;

    public string PrivateKey { get; set; } = string.Empty;

    public string AppBaseUrl { get; set; } = "https://planning.keithrm.com";

    public int MaxParallelDeliveries { get; set; } = 4;
}
