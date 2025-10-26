using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PlanningPalBackend.Migrations
{
    /// <inheritdoc />
    public partial class CalendarSessionPriorityColumnHotfix : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsPriority",
                table: "CalendarSessions",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsPriority",
                table: "CalendarSessions");
        }
    }
}
