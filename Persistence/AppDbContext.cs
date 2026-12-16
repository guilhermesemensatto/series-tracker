using System;
using Domain;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Persistence;

public class AppDbContext(DbContextOptions options) : IdentityDbContext<User>(options)
{
    public required DbSet<Show> Shows { get; set; }
    public required DbSet<Season> Seasons { get; set; }
    public required DbSet<Episode> Episodes { get; set; }
    public required DbSet<UserShow> UserShows { get; set; }
    public required DbSet<UserEpisode> UserEpisodes { get; set; }
    public required DbSet<MediaNote> MediaNotes { get; set; }
    public required DbSet<MediaNoteLike> MediaNoteLikes { get; set; }
    public required DbSet<Photo> Photos { get; set; }
    public required DbSet<UserFollowing> UserFollowings { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<User>()
            .HasIndex(u => u.PublicHandle)
            .IsUnique()
            .HasFilter("PublicHandle <> ''");

        builder.Entity<UserShow>(x => x.HasKey(s => new { s.AppUserId, s.ShowId }));

        builder.Entity<UserShow>()
            .HasOne(x => x.AppUser)
            .WithMany(x => x.UserShows)
            .HasForeignKey(x => x.AppUserId);

        builder.Entity<UserShow>()
            .HasOne(x => x.Show)
            .WithMany(x => x.UserShows)
            .HasForeignKey(x => x.ShowId);

        builder.Entity<UserEpisode>(x => x.HasKey(e => new { e.AppUserId, e.EpisodeId }));

        builder.Entity<UserEpisode>()
            .HasOne(x => x.AppUser)
            .WithMany(x => x.UserEpisodes)
            .HasForeignKey(x => x.AppUserId);

        builder.Entity<UserEpisode>()
            .HasOne(x => x.Episode)
            .WithMany()
            .HasForeignKey(x => x.EpisodeId);

        builder.Entity<MediaNote>(b =>
        {
            b.HasKey(n => n.Id);
            b.Property(n => n.Content).HasMaxLength(2000).IsRequired();
            b.HasIndex(n => new { n.ShowId, n.SeasonNumber, n.EpisodeId });

            b.HasOne(n => n.AppUser)
                .WithMany(u => u.MediaNotes)
                .HasForeignKey(n => n.AppUserId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(n => n.Show)
                .WithMany()
                .HasForeignKey(n => n.ShowId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(n => n.Episode)
                .WithMany()
                .HasForeignKey(n => n.EpisodeId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<MediaNoteLike>(b =>
        {
            b.HasKey(l => new { l.NoteId, l.AppUserId });

            b.HasOne(l => l.Note)
                .WithMany(n => n.Likes)
                .HasForeignKey(l => l.NoteId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(l => l.AppUser)
                .WithMany()
                .HasForeignKey(l => l.AppUserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<UserFollowing>(b =>
        {
            b.HasKey(k => new { k.ObserverId, k.TargetId });

            b.HasOne(o => o.Observer)
                .WithMany(f => f.Followings)
                .HasForeignKey(o => o.ObserverId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(o => o.Target)
                .WithMany(f => f.Followers)
                .HasForeignKey(o => o.TargetId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        var dateTimeConverter = new ValueConverter<DateTime, DateTime>(
            v => v.ToUniversalTime(),
            v => DateTime.SpecifyKind(v, DateTimeKind.Utc)
        );

        foreach (var entityType in builder.Model.GetEntityTypes())
        {
            foreach (var property in entityType.GetProperties())
            {
                if (property.ClrType == typeof(DateTime))
                {
                    property.SetValueConverter(dateTimeConverter);
                }
            }
        }
    }
}
