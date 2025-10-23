using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PlanningPalBackend.Migrations
{
    /// <inheritdoc />
    public partial class GuidFix : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_CalendarSessions_CalendarId_UserId",
                table: "CalendarSessions");

            migrationBuilder.AlterColumn<Guid>(
                name: "UserId",
                table: "CalendarSessions",
                type: "TEXT",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "TEXT");

            migrationBuilder.AddColumn<string>(
                name: "Email",
                table: "CalendarSessions",
                type: "TEXT",
                maxLength: 320,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EmailNormalized",
                table: "CalendarSessions",
                type: "TEXT",
                maxLength: 320,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_CalendarSessions_CalendarId_EmailNormalized",
                table: "CalendarSessions",
                columns: new[] { "CalendarId", "EmailNormalized" },
                unique: true,
                filter: "UserId IS NULL AND EmailNormalized IS NOT NULL AND RevokedAt IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_CalendarSessions_CalendarId_UserId",
                table: "CalendarSessions",
                columns: new[] { "CalendarId", "UserId" },
                unique: true,
                filter: "UserId IS NOT NULL AND RevokedAt IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_CalendarSessions_CalendarId_EmailNormalized",
                table: "CalendarSessions");

            migrationBuilder.DropIndex(
                name: "IX_CalendarSessions_CalendarId_UserId",
                table: "CalendarSessions");

            migrationBuilder.DropColumn(
                name: "Email",
                table: "CalendarSessions");

            migrationBuilder.DropColumn(
                name: "EmailNormalized",
                table: "CalendarSessions");

            migrationBuilder.AlterColumn<Guid>(
                name: "UserId",
                table: "CalendarSessions",
                type: "TEXT",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "TEXT",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_CalendarSessions_CalendarId_UserId",
                table: "CalendarSessions",
                columns: new[] { "CalendarId", "UserId" },
                unique: true,
                filter: "RevokedAt IS NULL");
        }
    }
}
