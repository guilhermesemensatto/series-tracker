using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddRatingAndMediaType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<double>(
                name: "Rating",
                table: "UserShows",
                type: "REAL",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MediaType",
                table: "Shows",
                type: "TEXT",
                nullable: false,
                defaultValue: "tv");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Rating",
                table: "UserShows");

            migrationBuilder.DropColumn(
                name: "MediaType",
                table: "Shows");
        }
    }
}
