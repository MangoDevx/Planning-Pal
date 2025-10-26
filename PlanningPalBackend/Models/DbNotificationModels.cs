using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PlanningPalBackend.Models;

public static class DbNotificationModels
{
    public sealed record PushSubscription
    {
        public Guid Id { get; set; }

        [Required]
        public Guid UserId { get; set; }

        [Required]
        [MaxLength(2048)]
        public string Endpoint { get; set; } = string.Empty;

        [Required]
        [MaxLength(256)]
        public string P256dh { get; set; } = string.Empty;

        [Required]
        [MaxLength(256)]
        public string Auth { get; set; } = string.Empty;

        [MaxLength(512)]
        public string? UserAgent { get; set; }

        [MaxLength(160)]
        public string? Platform { get; set; }

        public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

        public DateTimeOffset? LastUsedAt { get; set; }

        public DateTimeOffset? ExpirationTime { get; set; }

        [ForeignKey(nameof(UserId))]
        public DbAuthModels.User? User { get; set; }
    }
}
