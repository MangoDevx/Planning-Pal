using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace PlanningPalBackend.Migrations
{
    /// <inheritdoc />
    public partial class ColorsUpdate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("0a8d0c9e-6c07-4d84-ba27-a65f0f97a5f9"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("5c6b7f60-816c-4df0-a1af-086fe6d85a0a"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("6a7e3d54-df63-4b96-b2e1-1cde1d6b0ff5"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("7bef02cd-6f80-4af1-9b5e-4273801b7460"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("cff34c3b-1dd7-4ec8-b2dd-9a8e717aa9bb"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("d0e93e27-76cb-47c1-85bc-13d51d74c541"));

            migrationBuilder.InsertData(
                table: "Colors",
                columns: new[] { "Id", "Hex", "IsDefault", "Name", "Slug" },
                values: new object[,]
                {
                    { new Guid("031a9120-dd36-4b1a-bbd7-e2d46185ff62"), "#06B6D4", false, "Cyan", "cyan" },
                    { new Guid("4e273274-af5e-4828-9847-71aca4364a2c"), "#10B981", false, "Green", "green" },
                    { new Guid("69dea73e-da5e-44fb-a0e5-2cafdf04b4d0"), "#EF4444", false, "Red", "red" },
                    { new Guid("8a2788da-740a-446c-b8d4-80ac910df818"), "#FACC15", false, "Yellow", "yellow" },
                    { new Guid("9e4a2faf-145c-4990-96a2-333de37fe56a"), "#3B82F6", true, "Blue", "blue" },
                    { new Guid("bbd16ccc-8897-4cb4-a2d6-21616ebda2b7"), "#F97316", false, "Orange", "orange" },
                    { new Guid("ed8f2d8b-53f1-4991-aa10-de85b06ea979"), "#EC4899", false, "Pink", "pink" },
                    { new Guid("fe2a59b9-88f5-43df-9cf7-3378e796df9f"), "#8B5CF6", false, "Purple", "purple" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("031a9120-dd36-4b1a-bbd7-e2d46185ff62"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("4e273274-af5e-4828-9847-71aca4364a2c"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("69dea73e-da5e-44fb-a0e5-2cafdf04b4d0"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("8a2788da-740a-446c-b8d4-80ac910df818"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("9e4a2faf-145c-4990-96a2-333de37fe56a"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("bbd16ccc-8897-4cb4-a2d6-21616ebda2b7"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("ed8f2d8b-53f1-4991-aa10-de85b06ea979"));

            migrationBuilder.DeleteData(
                table: "Colors",
                keyColumn: "Id",
                keyValue: new Guid("fe2a59b9-88f5-43df-9cf7-3378e796df9f"));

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
        }
    }
}
