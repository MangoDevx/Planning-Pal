using System;
using System.Collections.Generic;
using System.Globalization;
using System.Threading.Tasks;
using brevo_csharp.Api;
using brevo_csharp.Client;
using brevo_csharp.Model;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using PlanningPalBackend.Models;
using Task = System.Threading.Tasks.Task;

namespace PlanningPalBackend.Services;

public interface ICalendarShareEmailService
{
    Task SendInvitationAsync(CalendarShareEmailPayload payload, CancellationToken cancellationToken);
}

public sealed class CalendarShareEmailService(
    TransactionalEmailsApi transactionalEmailsApi,
    IOptions<BrevoOptions> brevoOptions,
    ILogger<CalendarShareEmailService> logger) : ICalendarShareEmailService
{
    private readonly TransactionalEmailsApi _transactionalEmailsApi = transactionalEmailsApi;
    private readonly BrevoOptions _options = brevoOptions.Value;
    private readonly ILogger<CalendarShareEmailService> _logger = logger;
    private const string AppBaseUrl = "https://planningpal.keithrm.com";

    public async Task SendInvitationAsync(CalendarShareEmailPayload payload, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(payload);

        if (string.IsNullOrWhiteSpace(payload.Email))
        {
            _logger.LogWarning("Calendar share invite skipped because target email was empty.");
            return;
        }

        if (string.IsNullOrWhiteSpace(_options.ApiKey))
        {
            _logger.LogWarning("Brevo API key missing. Skipping invite email for {Email}.", payload.Email);
            return;
        }

        var link = BuildLink(payload.RecipientHasAccount, payload.CalendarId, payload.ShareToken);
        if (link is null)
        {
            _logger.LogWarning("Failed to build invite link for calendar {CalendarId}.", payload.CalendarId);
            return;
        }

        var templateId = payload.RecipientHasAccount
            ? _options.RegisteredTemplateId
            : _options.InviteTemplateId;

        if (templateId <= 0)
        {
            _logger.LogWarning("Brevo template id not configured for {Kind} invites.", payload.RecipientHasAccount ? "registered" : "pending");
            return;
        }

        var request = new SendSmtpEmail
        {
            To = new List<SendSmtpEmailTo>
            {
                new(payload.Email, payload.DisplayName ?? payload.Email)
            },
            TemplateId = templateId,
            Params = new Dictionary<string, object>
            {
                ["inviter"] = payload.InviterName,
                ["link"] = link
            }
        };

        if (!string.IsNullOrWhiteSpace(_options.SenderEmail))
        {
            request.Sender = new SendSmtpEmailSender(
                _options.SenderEmail,
                _options.SenderName is { Length: > 0 } senderName ? senderName : _options.SenderEmail);
        }

        try
        {
            cancellationToken.ThrowIfCancellationRequested();
            await _transactionalEmailsApi.SendTransacEmailAsync(request).ConfigureAwait(false);
        }
        catch (ApiException apiException)
        {
            var responseBody = apiException.ErrorContent switch
            {
                null => "<empty>",
                string s => s,
                _ => apiException.ErrorContent.ToString() ?? "<empty>"
            };

            var statusCode = apiException.ErrorCode.ToString(CultureInfo.InvariantCulture);

            Microsoft.Extensions.Logging.LoggerExtensions.LogError(
                _logger,
                apiException,
                "Brevo invite email failed with status {StatusCode} for {Email}. Response: {Body}",
                statusCode,
                payload.Email,
                responseBody);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send Brevo invite email to {Email}.", payload.Email);
        }
    }

    private static string? BuildLink(bool recipientHasAccount, Guid calendarId, string? shareToken)
    {
        if (recipientHasAccount)
        {
            return $"{AppBaseUrl}/calendars/builder?id={calendarId:D}";
        }

        if (string.IsNullOrWhiteSpace(shareToken))
        {
            return null;
        }

        var encodedToken = Uri.EscapeDataString(shareToken);
        return $"{AppBaseUrl}/login?shareToken={encodedToken}";
    }
}
