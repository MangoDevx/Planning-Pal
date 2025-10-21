using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend;

public sealed class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<DbAuthModels.User> Users => Set<DbAuthModels.User>();
    public DbSet<DbCalendarModels.Calendar> Calendars => Set<DbCalendarModels.Calendar>();
    public DbSet<DbCalendarModels.CalendarTask> CalendarTasks => Set<DbCalendarModels.CalendarTask>();
    public DbSet<DbNoteModels.Note> Notes => Set<DbNoteModels.Note>();
    public DbSet<DbColorModels.Color> Colors => Set<DbColorModels.Color>();
    public DbSet<DbLabelModels.Label> Labels => Set<DbLabelModels.Label>();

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
            e.Property(t => t.Color).HasMaxLength(50);
            e.Property(t => t.LabelName).HasMaxLength(200);
            e.HasOne(t => t.Label)
                .WithMany()
                .HasForeignKey(t => t.LabelId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        b.Entity<DbNoteModels.Note>(e =>
        {
            e.HasKey(n => n.Id);
            e.HasIndex(n => new { n.UserId, n.CreatedAt });
            e.Property(n => n.Title).HasMaxLength(160);
            e.Property(n => n.Body).HasMaxLength(2000);
            e.HasOne(n => n.Color)
                .WithMany()
                .HasForeignKey(n => n.ColorId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        b.Entity<DbColorModels.Color>(e =>
        {
            e.HasKey(c => c.Id);
            e.HasIndex(c => c.Slug).IsUnique();
            e.Property(c => c.Slug).HasMaxLength(40);
            e.Property(c => c.Name).HasMaxLength(80);

            var colors = new[]
            {
                new DbColorModels.Color { Id = Guid.Parse("7BEF02CD-6F80-4AF1-9B5E-4273801B7460"), Slug = "indigo", Name = "Indigo", Hex = "#6366F1", IsDefault = true },
                new DbColorModels.Color { Id = Guid.Parse("0A8D0C9E-6C07-4D84-BA27-A65F0F97A5F9"), Slug = "emerald", Name = "Emerald", Hex = "#34D399", IsDefault = true },
                new DbColorModels.Color { Id = Guid.Parse("D0E93E27-76CB-47C1-85BC-13D51D74C541"), Slug = "rose", Name = "Rose", Hex = "#FB7185", IsDefault = true },
                new DbColorModels.Color { Id = Guid.Parse("CFF34C3B-1DD7-4EC8-B2DD-9A8E717AA9BB"), Slug = "amber", Name = "Amber", Hex = "#FBBF24", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("6A7E3D54-DF63-4B96-B2E1-1CDE1D6B0FF5"), Slug = "violet", Name = "Violet", Hex = "#A78BFA", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("5C6B7F60-816C-4DF0-A1AF-086FE6D85A0A"), Slug = "cyan", Name = "Cyan", Hex = "#22D3EE", IsDefault = false },
            };

            e.HasData(colors);
        });

        b.Entity<DbLabelModels.Label>(e =>
        {
            e.HasKey(l => l.Id);
            e.HasIndex(l => new { l.UserId, l.Name }).IsUnique();
            e.Property(l => l.Name).HasMaxLength(120);
            e.HasOne(l => l.Color)
                .WithMany()
                .HasForeignKey(l => l.ColorId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
