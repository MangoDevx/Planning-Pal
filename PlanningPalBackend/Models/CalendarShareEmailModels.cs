namespace PlanningPalBackend.Models;

public sealed record CalendarShareEmailPayload(
    string Email,
    string? DisplayName,
    string InviterName,
    Guid CalendarId,
    string ShareToken,
    bool RecipientHasAccount);
