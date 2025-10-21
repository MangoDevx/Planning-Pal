using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PlanningPalBackend.Models;

public static class DbNoteModels
{
    public sealed record Note
    {
        public Guid Id { get; set; }

        [Required]
        public Guid UserId { get; set; }

        public Guid? ColorId { get; set; }

        [MaxLength(160)]
        public string Title { get; set; } = string.Empty;

        [MaxLength(2000)]
        public string Body { get; set; } = string.Empty;

        public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

        public DateTimeOffset? UpdatedAt { get; set; }

        public DateTimeOffset? ExpiresAt { get; set; }

        [ForeignKey(nameof(UserId))]
        public DbAuthModels.User? User { get; set; }

        [ForeignKey(nameof(ColorId))]
        public DbColorModels.Color? Color { get; set; }
    }
}
