using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddSocialNotesWatchDatesAndHandles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DateSource",
                table: "UserEpisodes",
                type: "TEXT",
                nullable: false,
                defaultValue: "Exact");

            migrationBuilder.AddColumn<bool>(
                name: "ExcludeFromTimeline",
                table: "UserEpisodes",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "PublicHandle",
                table: "AspNetUsers",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "MediaNotes",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    AppUserId = table.Column<string>(type: "TEXT", nullable: false),
                    ShowId = table.Column<int>(type: "INTEGER", nullable: false),
                    SeasonNumber = table.Column<int>(type: "INTEGER", nullable: true),
                    EpisodeId = table.Column<int>(type: "INTEGER", nullable: true),
                    Content = table.Column<string>(type: "TEXT", maxLength: 2000, nullable: false),
                    IsPublic = table.Column<bool>(type: "INTEGER", nullable: false),
                    ContainsSpoilers = table.Column<bool>(type: "INTEGER", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MediaNotes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MediaNotes_AspNetUsers_AppUserId",
                        column: x => x.AppUserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_MediaNotes_Episodes_EpisodeId",
                        column: x => x.EpisodeId,
                        principalTable: "Episodes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_MediaNotes_Shows_ShowId",
                        column: x => x.ShowId,
                        principalTable: "Shows",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "MediaNoteLikes",
                columns: table => new
                {
                    NoteId = table.Column<Guid>(type: "TEXT", nullable: false),
                    AppUserId = table.Column<string>(type: "TEXT", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MediaNoteLikes", x => new { x.NoteId, x.AppUserId });
                    table.ForeignKey(
                        name: "FK_MediaNoteLikes_AspNetUsers_AppUserId",
                        column: x => x.AppUserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_MediaNoteLikes_MediaNotes_NoteId",
                        column: x => x.NoteId,
                        principalTable: "MediaNotes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUsers_PublicHandle",
                table: "AspNetUsers",
                column: "PublicHandle",
                unique: true,
                filter: "PublicHandle <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_MediaNoteLikes_AppUserId",
                table: "MediaNoteLikes",
                column: "AppUserId");

            migrationBuilder.CreateIndex(
                name: "IX_MediaNotes_AppUserId",
                table: "MediaNotes",
                column: "AppUserId");

            migrationBuilder.CreateIndex(
                name: "IX_MediaNotes_EpisodeId",
                table: "MediaNotes",
                column: "EpisodeId");

            migrationBuilder.CreateIndex(
                name: "IX_MediaNotes_ShowId_SeasonNumber_EpisodeId",
                table: "MediaNotes",
                columns: new[] { "ShowId", "SeasonNumber", "EpisodeId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MediaNoteLikes");

            migrationBuilder.DropTable(
                name: "MediaNotes");

            migrationBuilder.DropIndex(
                name: "IX_AspNetUsers_PublicHandle",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "DateSource",
                table: "UserEpisodes");

            migrationBuilder.DropColumn(
                name: "ExcludeFromTimeline",
                table: "UserEpisodes");

            migrationBuilder.DropColumn(
                name: "PublicHandle",
                table: "AspNetUsers");
        }
    }
}
