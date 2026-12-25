using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Persistence.MigrationsPostgres
{
    /// <inheritdoc />
    public partial class AddDiscoveryWorkersAndNewsPostgres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "LastSyncedAt",
                table: "Shows",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NextEpisodeAirDate",
                table: "Shows",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NextEpisodeCode",
                table: "Shows",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ProductionHint",
                table: "Shows",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "CachedSnapshots",
                columns: table => new
                {
                    Key = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    PayloadJson = table.Column<string>(type: "text", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CachedSnapshots", x => x.Key);
                });

            migrationBuilder.CreateTable(
                name: "NewsArticles",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    TitleHash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    Snippet = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                    Publisher = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    Url = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    ImageUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    Language = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    ShowId = table.Column<int>(type: "integer", nullable: true),
                    ShowName = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    Category = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    PublishedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FetchedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NewsArticles", x => x.Id);
                    table.ForeignKey(
                        name: "FK_NewsArticles_Shows_ShowId",
                        column: x => x.ShowId,
                        principalTable: "Shows",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_NewsArticles_Language_PublishedAt",
                table: "NewsArticles",
                columns: new[] { "Language", "PublishedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_NewsArticles_ShowId",
                table: "NewsArticles",
                column: "ShowId");

            migrationBuilder.CreateIndex(
                name: "IX_NewsArticles_TitleHash_Language",
                table: "NewsArticles",
                columns: new[] { "TitleHash", "Language" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CachedSnapshots");

            migrationBuilder.DropTable(
                name: "NewsArticles");

            migrationBuilder.DropColumn(
                name: "LastSyncedAt",
                table: "Shows");

            migrationBuilder.DropColumn(
                name: "NextEpisodeAirDate",
                table: "Shows");

            migrationBuilder.DropColumn(
                name: "NextEpisodeCode",
                table: "Shows");

            migrationBuilder.DropColumn(
                name: "ProductionHint",
                table: "Shows");
        }
    }
}
