using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend;

public sealed class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<DbAuthModels.User> Users => Set<DbAuthModels.User>();
    public DbSet<DbCalendarModels.Calendar> Calendars => Set<DbCalendarModels.Calendar>();
    public DbSet<DbCalendarModels.CalendarTask> CalendarTasks => Set<DbCalendarModels.CalendarTask>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<DbAuthModels.User>(e =>
        {
            e.HasIndex(x => x.GoogleSubject).IsUnique();
        });

        b.Entity<DbCalendarModels.Calendar>(e =>
        {
            e.HasKey(c => c.Id);
            e.HasIndex(c => new { c.UserId, c.IsPriority });
            e.HasMany(c => c.Tasks)
                .WithOne(t => t.Calendar!)
                .HasForeignKey(t => t.CalendarId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<DbCalendarModels.CalendarTask>(e =>
        {
            e.HasKey(t => t.Id);
            e.HasIndex(t => new { t.CalendarId, t.Time });
        });
    }
}
