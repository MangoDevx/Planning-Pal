using Microsoft.EntityFrameworkCore;
using PlanningPalBackend.Models;

namespace PlanningPalBackend;

public sealed class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<DbAuthModels.User> Users { get; set; } = null!;
    public DbSet<DbCalendarModels.Calendar> Calendars { get; set; } = null!;
    public DbSet<DbCalendarModels.CalendarTask> CalendarTasks { get; set; } = null!;
    public DbSet<DbCalendarModels.CalendarSession> CalendarSessions { get; set; } = null!;
    public DbSet<DbCalendarModels.CalendarChatMessage> CalendarChatMessages { get; set; } = null!;
    public DbSet<DbNoteModels.Note> Notes { get; set; } = null!;
    public DbSet<DbColorModels.Color> Colors { get; set; } = null!;
    public DbSet<DbLabelModels.Label> Labels { get; set; } = null!;
    public DbSet<DbNotificationModels.PushSubscription> PushSubscriptions { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<DbAuthModels.User>(e =>
        {
            e.HasIndex(x => x.GoogleSubject).IsUnique();
            e.HasIndex(x => x.Email).IsUnique().HasFilter($"{nameof(DbAuthModels.User.Email)} IS NOT NULL");
        });

        b.Entity<DbCalendarModels.Calendar>(e =>
        {
            e.HasKey(c => c.Id);
            e.HasIndex(c => new { c.UserId, c.IsPriority });
            e.HasMany(c => c.Tasks)
                .WithOne(t => t.Calendar!)
                .HasForeignKey(t => t.CalendarId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasMany(c => c.Sessions)
                .WithOne(s => s.Calendar!)
                .HasForeignKey(s => s.CalendarId)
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

        b.Entity<DbCalendarModels.CalendarSession>(e =>
        {
            e.HasKey(s => s.Id);
            e.HasIndex(s => new { s.CalendarId, s.UserId })
                .IsUnique()
                .HasFilter($"{nameof(DbCalendarModels.CalendarSession.UserId)} IS NOT NULL AND {nameof(DbCalendarModels.CalendarSession.RevokedAt)} IS NULL");
            e.HasIndex(s => new { s.CalendarId, s.EmailNormalized })
                .IsUnique()
                .HasFilter($"{nameof(DbCalendarModels.CalendarSession.UserId)} IS NULL AND {nameof(DbCalendarModels.CalendarSession.EmailNormalized)} IS NOT NULL AND {nameof(DbCalendarModels.CalendarSession.RevokedAt)} IS NULL");
            e.HasIndex(s => s.ShareToken)
                .IsUnique()
                .HasFilter($"{nameof(DbCalendarModels.CalendarSession.ShareToken)} IS NOT NULL");
            e.Property(s => s.ShareToken).HasMaxLength(200);
            e.Property(s => s.Email).HasMaxLength(320);
            e.Property(s => s.EmailNormalized).HasMaxLength(320);
            e.Property(s => s.Permission)
                .HasConversion<int>();
            e.HasOne(s => s.User)
                .WithMany()
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired(false);
            e.HasOne(s => s.CreatedByUser)
                .WithMany()
                .HasForeignKey(s => s.CreatedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.RevokedByUser)
                .WithMany()
                .HasForeignKey(s => s.RevokedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<DbCalendarModels.CalendarChatMessage>(e =>
        {
            e.HasKey(m => m.Id);
            e.HasIndex(m => new { m.CalendarId, m.SentAt });
            e.Property(m => m.UserName).HasMaxLength(200);
            e.Property(m => m.AvatarUrl).HasMaxLength(500);
            e.Property(m => m.Content).HasMaxLength(1000);
            e.Property(m => m.SentAt)
                .HasConversion(
                    v => v.ToUnixTimeMilliseconds(),
                    v => DateTimeOffset.FromUnixTimeMilliseconds(v))
                .HasColumnType("INTEGER");
            e.HasOne(m => m.Calendar)
                .WithMany()
                .HasForeignKey(m => m.CalendarId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(m => m.User)
                .WithMany()
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.Cascade);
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
                new DbColorModels.Color { Id = Guid.Parse("69DEA73E-DA5E-44FB-A0E5-2CAFDF04B4D0"), Slug = "red",    Name = "Red",    Hex = "#EF4444", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("9E4A2FAF-145C-4990-96A2-333DE37FE56A"), Slug = "blue",   Name = "Blue",   Hex = "#3B82F6", IsDefault = true },
                new DbColorModels.Color { Id = Guid.Parse("FE2A59B9-88F5-43DF-9CF7-3378E796DF9F"), Slug = "purple", Name = "Purple", Hex = "#8B5CF6", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("4E273274-AF5E-4828-9847-71ACA4364A2C"), Slug = "green",  Name = "Green",  Hex = "#10B981", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("8A2788DA-740A-446C-B8D4-80AC910DF818"), Slug = "yellow", Name = "Yellow", Hex = "#FACC15", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("BBD16CCC-8897-4CB4-A2D6-21616EBDA2B7"), Slug = "orange", Name = "Orange", Hex = "#F97316", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("ED8F2D8B-53F1-4991-AA10-DE85B06EA979"), Slug = "pink",   Name = "Pink",   Hex = "#EC4899", IsDefault = false },
                new DbColorModels.Color { Id = Guid.Parse("031A9120-DD36-4B1A-BBD7-E2D46185FF62"), Slug = "cyan",   Name = "Cyan",   Hex = "#06B6D4", IsDefault = false },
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

        b.Entity<DbNotificationModels.PushSubscription>(e =>
        {
            e.HasKey(s => s.Id);
            e.HasIndex(s => s.Endpoint).IsUnique();
            e.Property(s => s.Endpoint).HasMaxLength(2048);
            e.Property(s => s.P256dh).HasMaxLength(256);
            e.Property(s => s.Auth).HasMaxLength(256);
            e.Property(s => s.UserAgent).HasMaxLength(512);
            e.Property(s => s.Platform).HasMaxLength(160);
            e.HasOne(s => s.User)
                .WithMany()
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
