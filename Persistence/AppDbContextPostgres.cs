using Microsoft.EntityFrameworkCore;

namespace Persistence;

/// <summary>
/// PostgreSQL-specific DbContext deriving from AppDbContext so EF Core maintains
/// separate provider-accurate migrations (Persistence.MigrationsPostgres) alongside local SQLite migrations.
/// Named with the Postgres suffix intentionally so `--context AppDbContext` never matches this type.
/// </summary>
public class AppDbContextPostgres(DbContextOptions<AppDbContextPostgres> options)
    : AppDbContext(options);
