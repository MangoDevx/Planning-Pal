using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PlanningPalBackend.Migrations
{
    /// <inheritdoc />
    public partial class CalendarUpdatedBy : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "LastUpdatedBy",
                table: "Calendars",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LastUpdatedBy",
                table: "Calendars");
        }
    }
}
