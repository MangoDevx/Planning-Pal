using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend;

public sealed class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<DbAuthModels.User> Users => Set<DbAuthModels.User>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<DbAuthModels.User>(e =>
        {
            e.HasIndex(x => x.GoogleSubject).IsUnique();
        });
    }
}