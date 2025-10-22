using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace PlanningPalBackend.Migrations
{
    /// <inheritdoc />
    public partial class LabelsAndColors : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "Label",
                table: "CalendarTasks",
                newName: "LabelName");

            migrationBuilder.AddColumn<Guid>(
                name: "LabelId",
                table: "CalendarTasks",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Colors",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    Slug = table.Column<string>(type: "TEXT", maxLength: 40, nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 80, nullable: false),
                    Hex = table.Column<string>(type: "TEXT", maxLength: 9, nullable: false),
                    IsDefault = table.Column<bool>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Colors", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Labels",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    ColorId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 120, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Labels", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Labels_Colors_ColorId",
                        column: x => x.ColorId,
                        principalTable: "Colors",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Labels_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "Colors",
                columns: new[] { "Id", "Hex", "IsDefault", "Name", "Slug" },
                values: new object[,]
                {
                    { new Guid("0a8d0c9e-6c07-4d84-ba27-a65f0f97a5f9"), "#34D399", true, "Emerald", "emerald" },
                    { new Guid("5c6b7f60-816c-4df0-a1af-086fe6d85a0a"), "#22D3EE", false, "Cyan", "cyan" },
                    { new Guid("6a7e3d54-df63-4b96-b2e1-1cde1d6b0ff5"), "#A78BFA", false, "Violet", "violet" },
                    { new Guid("7bef02cd-6f80-4af1-9b5e-4273801b7460"), "#6366F1", true, "Indigo", "indigo" },
                    { new Guid("cff34c3b-1dd7-4ec8-b2dd-9a8e717aa9bb"), "#FBBF24", false, "Amber", "amber" },
                    { new Guid("d0e93e27-76cb-47c1-85bc-13d51d74c541"), "#FB7185", true, "Rose", "rose" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_CalendarTasks_LabelId",
                table: "CalendarTasks",
                column: "LabelId");

            migrationBuilder.CreateIndex(
                name: "IX_Colors_Slug",
                table: "Colors",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Labels_ColorId",
                table: "Labels",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_Labels_UserId_Name",
                table: "Labels",
                columns: new[] { "UserId", "Name" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_CalendarTasks_Labels_LabelId",
                table: "CalendarTasks",
                column: "LabelId",
                principalTable: "Labels",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_CalendarTasks_Labels_LabelId",
                table: "CalendarTasks");

            migrationBuilder.DropTable(
                name: "Labels");

            migrationBuilder.DropTable(
                name: "Colors");

            migrationBuilder.DropIndex(
                name: "IX_CalendarTasks_LabelId",
                table: "CalendarTasks");

            migrationBuilder.DropColumn(
                name: "LabelId",
                table: "CalendarTasks");

            migrationBuilder.RenameColumn(
                name: "LabelName",
                table: "CalendarTasks",
                newName: "Label");
        }
    }
}
