namespace PlanningPalBackend.Models;

public static class DbAuthModels
{
    public sealed record User
    {
        public Guid Id { get; set; }
        public required string GoogleSubject { get; set; }
        public required string Name { get; set; }
        public string? Email { get; set; }
        public string? AvatarUrl { get; set; }
        public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
        public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
        public DateTimeOffset? LastLoginAt { get; set; }
    }
}
