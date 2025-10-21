using System.ComponentModel.DataAnnotations;

namespace PlanningPalBackend.Models;

public static class DbColorModels
{
    public sealed record Color
    {
        public Guid Id { get; set; }

        [Required, MaxLength(40)]
        public string Slug { get; set; } = string.Empty;

        [Required, MaxLength(80)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(9)]
        public string Hex { get; set; } = "#FFFFFF";

        public bool IsDefault { get; set; }
    }
}
