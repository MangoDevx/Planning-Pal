using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PlanningPalBackend.Models;

public static class DbCalendarModels
{
    public enum CalendarPermissionLevel
    {
        Viewer = 0,
        Editor = 1,
    }

    public sealed record Calendar
    {
        public Guid Id { get; set; }

        [Required]
        public Guid UserId { get; set; }

        [MaxLength(200)]
        public string Name { get; set; } = "Untitled calendar";

        public bool IsPriority { get; set; }

        public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

        public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

        public Guid? LastUpdatedBy { get; set; }

        [MaxLength(100)]
        public string? CreatedByTimeZone { get; set; }

        [MaxLength(100)]
        public string? LastUpdatedByTimeZone { get; set; }

        public ICollection<CalendarTask> Tasks { get; set; } = new List<CalendarTask>();
        public ICollection<CalendarSession> Sessions { get; set; } = new List<CalendarSession>();

        [ForeignKey(nameof(UserId))]
        public DbAuthModels.User? User { get; set; }
    }

    public sealed record CalendarTask
    {
        public Guid Id { get; set; }

        [Required]
        public Guid CalendarId { get; set; }

        [MaxLength(240)]
        public string Name { get; set; } = string.Empty;

        public DateTimeOffset Time { get; set; }

        [MaxLength(10)]
        public string? Offset { get; set; }

        [MaxLength(100)]
        public string? SourceTimeZone { get; set; }

        public Guid? LabelId { get; set; }

        [MaxLength(200)]
        public string? LabelName { get; set; }

        [MaxLength(50)]
        public string? Color { get; set; }

        public bool? Optional { get; set; }

        public double? Weight { get; set; }

        public Guid? LastUpdatedBy { get; set; }

        public DateTimeOffset? LastUpdatedAt { get; set; }

        [MaxLength(100)]
        public string? LastUpdatedByTimeZone { get; set; }

        public int? ReminderLeadDays { get; set; }

        public int? ReminderTimeOfDayMinutes { get; set; }

        public DateTimeOffset? ReminderNextFireAt { get; set; }

        [MaxLength(100)]
        public string? ReminderJobId { get; set; }

        public Calendar? Calendar { get; set; }

        [ForeignKey(nameof(LabelId))]
        public DbLabelModels.Label? Label { get; set; }
    }

    public sealed record CalendarSession
    {
        public Guid Id { get; set; }

        [Required]
        public Guid CalendarId { get; set; }

        public Guid? UserId { get; set; }

        [Required]
        public Guid CreatedByUserId { get; set; }

        [MaxLength(320)]
        public string? Email { get; set; }

        [MaxLength(320)]
        public string? EmailNormalized { get; set; }

        public CalendarPermissionLevel Permission { get; set; } = CalendarPermissionLevel.Viewer;

        public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

        public DateTimeOffset? LastSeenAt { get; set; }

        public DateTimeOffset? AcceptedAt { get; set; }

        public DateTimeOffset? RevokedAt { get; set; }

        public Guid? RevokedByUserId { get; set; }

        public bool IsPriority { get; set; }

        [MaxLength(200)]
        public string? ShareToken { get; set; }

        public DateTimeOffset? ShareTokenExpiresAt { get; set; }

        public Calendar? Calendar { get; set; }

        [ForeignKey(nameof(UserId))]
        public DbAuthModels.User? User { get; set; }

        [ForeignKey(nameof(CreatedByUserId))]
        public DbAuthModels.User? CreatedByUser { get; set; }

        [ForeignKey(nameof(RevokedByUserId))]
        public DbAuthModels.User? RevokedByUser { get; set; }
    }

    public sealed record CalendarChatMessage
    {
        public Guid Id { get; set; }

        [Required]
        public Guid CalendarId { get; set; }

        [Required]
        public Guid UserId { get; set; }

        [Required]
        [MaxLength(200)]
        public string UserName { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? AvatarUrl { get; set; }

        [Required]
        [MaxLength(1000)]
        public string Content { get; set; } = string.Empty;

        public DateTimeOffset SentAt { get; set; } = DateTimeOffset.UtcNow;

        public Calendar? Calendar { get; set; }

        [ForeignKey(nameof(UserId))]
        public DbAuthModels.User? User { get; set; }
    }
}
