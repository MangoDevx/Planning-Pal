using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PlanningPalBackend.Models;

public static class DbCalendarModels
{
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

        public Calendar? Calendar { get; set; }

        [ForeignKey(nameof(LabelId))]
        public DbLabelModels.Label? Label { get; set; }
    }
}
