using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PlanningPalBackend.Models;

public static class DbLabelModels
{
    public sealed record Label
    {
        public Guid Id { get; set; }

        [Required]
        public Guid UserId { get; set; }

        [Required]
        public Guid ColorId { get; set; }

        [Required, MaxLength(120)]
        public string Name { get; set; } = string.Empty;

        public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

        public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

        [ForeignKey(nameof(UserId))]
        public DbAuthModels.User? User { get; set; }

        [ForeignKey(nameof(ColorId))]
        public DbColorModels.Color? Color { get; set; }
    }
}
