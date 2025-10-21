using Microsoft.EntityFrameworkCore.Migrations;

namespace PlanningPalBackend.Migrations;

public partial class AddTimeZoneMetadata : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "CreatedByTimeZone",
            table: "Calendars",
            type: "TEXT",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "LastUpdatedByTimeZone",
            table: "Calendars",
            type: "TEXT",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "LastUpdatedByTimeZone",
            table: "CalendarTasks",
            type: "TEXT",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "SourceTimeZone",
            table: "CalendarTasks",
            type: "TEXT",
            maxLength: 100,
            nullable: true);

        migrationBuilder.Sql("""
            UPDATE "Calendars"
            SET "CreatedByTimeZone" = COALESCE("CreatedByTimeZone", 'UTC'),
                "LastUpdatedByTimeZone" = COALESCE("LastUpdatedByTimeZone", 'UTC');
            """);

        migrationBuilder.Sql("""
            UPDATE "CalendarTasks"
            SET "SourceTimeZone" = COALESCE("SourceTimeZone", 'UTC'),
                "LastUpdatedByTimeZone" = COALESCE("LastUpdatedByTimeZone", 'UTC');
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "CreatedByTimeZone",
            table: "Calendars");

        migrationBuilder.DropColumn(
            name: "LastUpdatedByTimeZone",
            table: "Calendars");

        migrationBuilder.DropColumn(
            name: "LastUpdatedByTimeZone",
            table: "CalendarTasks");

        migrationBuilder.DropColumn(
            name: "SourceTimeZone",
            table: "CalendarTasks");
    }
}
