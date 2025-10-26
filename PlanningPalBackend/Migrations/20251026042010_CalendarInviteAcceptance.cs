using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PlanningPalBackend.Migrations
{
    /// <inheritdoc />
    public partial class CalendarInviteAcceptance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "AcceptedAt",
                table: "CalendarSessions",
                type: "TEXT",
                nullable: true);

            migrationBuilder.Sql(
                """
                UPDATE "CalendarSessions"
                SET "AcceptedAt" = COALESCE("AcceptedAt", "CreatedAt")
                WHERE "UserId" IS NOT NULL
                  AND "UserId" <> '00000000-0000-0000-0000-000000000000'
                  AND "RevokedAt" IS NULL;
                """
            );
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AcceptedAt",
                table: "CalendarSessions");
        }
    }
}
