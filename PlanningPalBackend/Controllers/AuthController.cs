using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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
    public IActionResult GetUser()
    {
        return Ok(User.Identity?.IsAuthenticated is true
            ? new { name = User.Identity.Name, avatarUrl = User.FindFirst("urn:google:picture")?.Value }
            : null);
    }
}