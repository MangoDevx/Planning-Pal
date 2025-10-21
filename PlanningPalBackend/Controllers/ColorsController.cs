using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class ColorsController(IDbContextFactory<AppDb> dbFactory) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ClientDtos.ColorDto>>> GetColors(CancellationToken cancellationToken = default)
    {
        await using var db = await dbFactory.CreateDbContextAsync(cancellationToken);
        var colors = await db.Colors
            .AsNoTracking()
            .OrderBy(c => c.IsDefault ? 0 : 1)
            .ThenBy(c => c.Name)
            .ToListAsync(cancellationToken);

        return Ok(colors.Select(ClientDtos.ToColorDto));
    }
}
