using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Internal;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Services;

public sealed class UserService(IDbContextFactory<AppDb> dbFactory) : IUserService
{
    public async Task AddUserFromClaimsAsync(ClaimsPrincipal p)
    {
        await using var db = await dbFactory.CreateDbContextAsync();

        var googleId = p.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException("Missing sub/id");
        ArgumentNullException.ThrowIfNull(googleId);
        var photo = p.Claims.FirstOrDefault(c => c.Type is "urn:google:picture")?.Value ?? null;
        var name = p.FindFirstValue(ClaimTypes.Name);
        ArgumentNullException.ThrowIfNull(name);
        var email = p.FindFirstValue(ClaimTypes.Email);

        var user = await db.Users.SingleOrDefaultAsync(u => u.GoogleSubject.Equals(googleId));

        if (user is null)
        {
            var newUser = new DbAuthModels.User()
            {
                GoogleSubject = googleId,
                Name = name,
                Email = email,
                CreatedAt = DateTimeOffset.UtcNow,
                LastLoginAt = DateTimeOffset.UtcNow,
                UpdatedAt = DateTimeOffset.UtcNow,
                AvatarUrl = photo,
            };

            db.Users.Add(newUser);
        }
        else
        {
            user.LastLoginAt = DateTimeOffset.UtcNow;
            user.AvatarUrl = photo;
            user.Email = email ?? user.Email;
        }

        await db.SaveChangesAsync();
    }
}

public interface IUserService
{
    Task AddUserFromClaimsAsync(ClaimsPrincipal principal);
}
