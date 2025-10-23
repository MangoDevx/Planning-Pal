namespace PlanningPalBackend.Models;

public sealed class BrevoOptions
{
    public const string SectionName = "Brevo";

    /// <summary>
    /// Brevo transactional API key.
    /// </summary>
    public string? ApiKey { get; set; }

    /// <summary>
    /// Template id used for invited users who already have an account.
    /// </summary>
    public int RegisteredTemplateId { get; set; } = 3;

    /// <summary>
    /// Template id used for invited users who do not have an account yet.
    /// </summary>
    public int InviteTemplateId { get; set; } = 1;

    /// <summary>
    /// Optional sender email override. If omitted, the Brevo template sender is used.
    /// </summary>
    public string? SenderEmail { get; set; }

    /// <summary>
    /// Optional sender name override. Ignored when SenderEmail is empty.
    /// </summary>
    public string? SenderName { get; set; }
}
