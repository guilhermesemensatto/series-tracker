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
    public required DbSet<Photo> Photos { get; set; }
    public required DbSet<UserFollowing> UserFollowings { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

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
