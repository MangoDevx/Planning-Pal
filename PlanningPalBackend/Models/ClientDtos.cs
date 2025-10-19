namespace PlanningPalBackend.Models;

public static class ClientDtos
{
    public sealed record UserDto(Guid Id, string Email, string Name, string? AvatarUrl = null);
}