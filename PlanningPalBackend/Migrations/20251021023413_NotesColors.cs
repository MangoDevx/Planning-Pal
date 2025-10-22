using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PlanningPalBackend.Migrations
{
    /// <inheritdoc />
    public partial class NotesColors : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ColorId",
                table: "Notes",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Notes_ColorId",
                table: "Notes",
                column: "ColorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Notes_Colors_ColorId",
                table: "Notes",
                column: "ColorId",
                principalTable: "Colors",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Notes_Colors_ColorId",
                table: "Notes");

            migrationBuilder.DropIndex(
                name: "IX_Notes_ColorId",
                table: "Notes");

            migrationBuilder.DropColumn(
                name: "ColorId",
                table: "Notes");
        }
    }
}
