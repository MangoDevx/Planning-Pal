using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PlanningPalBackend;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class AuthController(IDbContextFactory<AppDb> dbFactory) : ControllerBase
{
    [HttpGet("login")]
    public IActionResult Login([FromQuery] string returnUrl = "/")
    {
        var props = new AuthenticationProperties { RedirectUri = Url.Action(nameof(PostLogin), new { returnUrl }) };
        return Challenge(props, "Google");
    }

    public IActionResult PostLogin([FromQuery] string returnUrl = "/")
    {
#if DEBUG
        return Redirect($"https://localhost:3000/{returnUrl}");
#else
        return Redirect(returnUrl);
#endif
    }

    [Authorize, HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok();
    }

    [Authorize, HttpGet("user")]
    public async Task<IActionResult> GetUser(CancellationToken cancellationToken)
    {
        if (User.Identity?.IsAuthenticated is not true)
        {
            return Ok(null);
        }

        var subject = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(subject))
        {
            return Ok(null);
        }

        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);
        var user = await db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.GoogleSubject == subject, cancellationToken);

        if (user is null)
        {
            return Ok(null);
        }

        return Ok(new
        {
            id = user.Id,
            name = user.Name,
            avatarUrl = user.AvatarUrl ?? User.FindFirst("urn:google:picture")?.Value,
        });
    }
}
