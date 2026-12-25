using Domain;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Persistence;

public class AppDbContext(DbContextOptions options)
    : IdentityDbContext<User>(options), IDataProtectionKeyContext
{
    public DbSet<Show> Shows { get; set; } = null!;
    public DbSet<Season> Seasons { get; set; } = null!;
    public DbSet<Episode> Episodes { get; set; } = null!;
    public DbSet<UserShow> UserShows { get; set; } = null!;
    public DbSet<UserEpisode> UserEpisodes { get; set; } = null!;
    public DbSet<MediaNote> MediaNotes { get; set; } = null!;
    public DbSet<MediaNoteLike> MediaNoteLikes { get; set; } = null!;
    public DbSet<Photo> Photos { get; set; } = null!;
    public DbSet<UserFollowing> UserFollowings { get; set; } = null!;
    public DbSet<DataProtectionKey> DataProtectionKeys { get; set; } = null!;
    public DbSet<CachedSnapshot> CachedSnapshots { get; set; } = null!;
    public DbSet<NewsArticle> NewsArticles { get; set; } = null!;
    public DbSet<UserMcpToken> UserMcpTokens { get; set; } = null!;
    public DbSet<OAuthClient> OAuthClients { get; set; } = null!;
    public DbSet<OAuthAuthorizationCode> OAuthAuthorizationCodes { get; set; } = null!;
    public DbSet<OAuthGrant> OAuthGrants { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<User>()
            .HasIndex(u => u.PublicHandle)
            .IsUnique()
            .HasFilter("\"PublicHandle\" <> ''");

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

        builder.Entity<CachedSnapshot>(b =>
        {
            b.HasKey(x => x.Key);
            b.Property(x => x.Key).HasMaxLength(120);
            b.Property(x => x.PayloadJson).IsRequired();
        });

        builder.Entity<NewsArticle>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.TitleHash).HasMaxLength(64).IsRequired();
            b.Property(x => x.Title).HasMaxLength(300).IsRequired();
            b.Property(x => x.Snippet).HasMaxLength(400);
            b.Property(x => x.Publisher).HasMaxLength(120).IsRequired();
            b.Property(x => x.Url).HasMaxLength(1000).IsRequired();
            b.Property(x => x.ImageUrl).HasMaxLength(1000);
            b.Property(x => x.Language).HasMaxLength(10).IsRequired();
            b.Property(x => x.ShowName).HasMaxLength(160);
            b.Property(x => x.Category).HasMaxLength(32).IsRequired();

            b.HasIndex(x => new { x.TitleHash, x.Language }).IsUnique();
            b.HasIndex(x => new { x.Language, x.PublishedAt });
            b.HasIndex(x => x.ShowId);

            b.HasOne(x => x.Show)
                .WithMany()
                .HasForeignKey(x => x.ShowId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<UserMcpToken>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(80).IsRequired();
            b.Property(x => x.TokenPrefix).HasMaxLength(24).IsRequired();
            b.Property(x => x.TokenHash).HasMaxLength(64).IsRequired();
            b.Property(x => x.Scopes).HasMaxLength(200).IsRequired();

            b.HasIndex(x => x.TokenHash).IsUnique();
            b.HasIndex(x => x.AppUserId);

            b.HasOne(x => x.AppUser)
                .WithMany(u => u.McpTokens)
                .HasForeignKey(x => x.AppUserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<OAuthClient>(b =>
        {
            b.HasKey(x => x.ClientId);
            b.Property(x => x.ClientId).HasMaxLength(100);
            b.Property(x => x.ClientName).HasMaxLength(150).IsRequired();
            b.Property(x => x.RedirectUrisJson).HasMaxLength(2000).IsRequired();
            b.Property(x => x.TokenEndpointAuthMethod).HasMaxLength(40).IsRequired();
            b.Property(x => x.ClientSecretHash).HasMaxLength(64);
        });

        builder.Entity<OAuthAuthorizationCode>(b =>
        {
            b.HasKey(x => x.CodeHash);
            b.Property(x => x.CodeHash).HasMaxLength(64);
            b.Property(x => x.ClientId).HasMaxLength(100).IsRequired();
            b.Property(x => x.RedirectUri).HasMaxLength(1000).IsRequired();
            b.Property(x => x.CodeChallenge).HasMaxLength(200).IsRequired();
            b.Property(x => x.CodeChallengeMethod).HasMaxLength(16).IsRequired();
            b.Property(x => x.Scopes).HasMaxLength(200).IsRequired();
            b.Property(x => x.Resource).HasMaxLength(500);

            b.HasIndex(x => x.ExpiresAt);

            b.HasOne(x => x.Client)
                .WithMany()
                .HasForeignKey(x => x.ClientId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(x => x.AppUser)
                .WithMany()
                .HasForeignKey(x => x.AppUserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<OAuthGrant>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.ClientId).HasMaxLength(100).IsRequired();
            b.Property(x => x.ClientName).HasMaxLength(150).IsRequired();
            b.Property(x => x.Scopes).HasMaxLength(200).IsRequired();
            b.Property(x => x.Resource).HasMaxLength(500);
            b.Property(x => x.RefreshTokenHash).HasMaxLength(64).IsRequired();

            b.HasIndex(x => x.RefreshTokenHash).IsUnique();
            b.HasIndex(x => new { x.AppUserId, x.RevokedAt });

            b.HasOne(x => x.Client)
                .WithMany()
                .HasForeignKey(x => x.ClientId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(x => x.AppUser)
                .WithMany(u => u.OAuthGrants)
                .HasForeignKey(x => x.AppUserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        var dateTimeConverter = new ValueConverter<DateTime, DateTime>(
            v => NormalizeToUtc(v),
            v => DateTime.SpecifyKind(v, DateTimeKind.Utc)
        );

        var nullableDateTimeConverter = new ValueConverter<DateTime?, DateTime?>(
            v => v.HasValue ? NormalizeToUtc(v.Value) : null,
            v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : null
        );

        foreach (var entityType in builder.Model.GetEntityTypes())
        {
            foreach (var property in entityType.GetProperties())
            {
                if (property.ClrType == typeof(DateTime))
                {
                    property.SetValueConverter(dateTimeConverter);
                }
                else if (property.ClrType == typeof(DateTime?))
                {
                    property.SetValueConverter(nullableDateTimeConverter);
                }
            }
        }
    }

    private static DateTime NormalizeToUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
    };
}
