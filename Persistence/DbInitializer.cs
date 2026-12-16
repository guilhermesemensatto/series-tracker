using Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Persistence;

public class DbInitializer
{
    public static async Task SeedData(AppDbContext context, UserManager<User> userManager)
    {
        var defaultUsers = new List<(string DisplayName, string Email, string Handle)>
        {
            ("Bob", "bob@test.com", "neon_cinephile_1042"),
            ("Tom", "tom@test.com", "noir_director_3819"),
            ("Jane", "jane@test.com", "velvet_critic_7520"),
        };

        if (!userManager.Users.Any())
        {
            foreach (var item in defaultUsers)
            {
                var user = new User
                {
                    DisplayName = item.DisplayName,
                    UserName = item.Email,
                    Email = item.Email,
                    PublicHandle = item.Handle,
                    EmailConfirmed = true
                };
                await userManager.CreateAsync(user, "Pa$$w0rd");
            }
        }
        else
        {
            // Backfill anonymous public handles for any pre-existing users
            var existingUsers = await context.Users.ToListAsync();
            var usedHandles = existingUsers
                .Where(u => !string.IsNullOrWhiteSpace(u.PublicHandle))
                .Select(u => u.PublicHandle)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var presetMap = defaultUsers.ToDictionary(x => x.Email, x => x.Handle, StringComparer.OrdinalIgnoreCase);
            bool modified = false;

            foreach (var u in existingUsers)
            {
                if (string.IsNullOrWhiteSpace(u.PublicHandle))
                {
                    string candidate;
                    if (u.Email != null && presetMap.TryGetValue(u.Email, out var preset) && !usedHandles.Contains(preset))
                    {
                        candidate = preset;
                    }
                    else
                    {
                        do
                        {
                            candidate = $"cyber_watcher_{Random.Shared.Next(1000, 9999)}";
                        } while (usedHandles.Contains(candidate));
                    }

                    u.PublicHandle = candidate;
                    usedHandles.Add(candidate);
                    modified = true;
                }

                if (u.Email != null && presetMap.ContainsKey(u.Email) && !u.EmailConfirmed)
                {
                    u.EmailConfirmed = true;
                    modified = true;
                }
            }

            if (modified)
                await context.SaveChangesAsync();
        }

        // Seed initial community notes for existing demo shows if none exist yet
        if (!await context.MediaNotes.AnyAsync())
        {
            var tom = await context.Users.FirstOrDefaultAsync(u => u.Email == "tom@test.com");
            var jane = await context.Users.FirstOrDefaultAsync(u => u.Email == "jane@test.com");

            if (tom != null && jane != null)
            {
                var notes = new List<MediaNote>();

                var westworld = await context.Shows
                    .Include(s => s.Seasons).ThenInclude(sec => sec.Episodes)
                    .FirstOrDefaultAsync(s => s.Id == 63247);

                if (westworld != null)
                {
                    notes.Add(new MediaNote
                    {
                        AppUserId = tom.Id,
                        ShowId = westworld.Id,
                        Content = "A primeira temporada continua sendo uma das melhores construções de ficção científica da TV moderna — trilha sonora absurda do Ramin Djawadi.",
                        IsPublic = true,
                        ContainsSpoilers = false,
                        CreatedAt = DateTime.UtcNow.AddDays(-5)
                    });

                    notes.Add(new MediaNote
                    {
                        AppUserId = jane.Id,
                        ShowId = westworld.Id,
                        SeasonNumber = 1,
                        Content = "O quebra-cabeça das linhas temporais só fecha no episódio final da temporada, vale demais prestar atenção nos diálogos do Ford com o Bernard.",
                        IsPublic = true,
                        ContainsSpoilers = true,
                        CreatedAt = DateTime.UtcNow.AddDays(-3)
                    });

                    var wwS1E1 = westworld.Seasons
                        .FirstOrDefault(s => s.SeasonNumber == 1)?.Episodes
                        .FirstOrDefault(e => e.EpisodeNumber == 1);

                    if (wwS1E1 != null)
                    {
                        notes.Add(new MediaNote
                        {
                            AppUserId = jane.Id,
                            ShowId = westworld.Id,
                            SeasonNumber = 1,
                            EpisodeId = wwS1E1.Id,
                            Content = "A cena de abertura com a mosca e o diálogo de diagnóstico da Dolores já entrega toda a tensão filosófica da série nos primeiros 5 minutos.",
                            IsPublic = true,
                            ContainsSpoilers = false,
                            CreatedAt = DateTime.UtcNow.AddDays(-2)
                        });
                    }
                }

                var breakingBad = await context.Shows
                    .Include(s => s.Seasons).ThenInclude(sec => sec.Episodes)
                    .FirstOrDefaultAsync(s => s.Id == 1396);

                if (breakingBad != null)
                {
                    notes.Add(new MediaNote
                    {
                        AppUserId = tom.Id,
                        ShowId = breakingBad.Id,
                        Content = "Obra-prima de roteiro. Cada temporada eleva as consequências morais sem nunca perder coerência de personagem.",
                        IsPublic = true,
                        ContainsSpoilers = false,
                        CreatedAt = DateTime.UtcNow.AddDays(-4)
                    });

                    var bbS5E14 = breakingBad.Seasons
                        .FirstOrDefault(s => s.SeasonNumber == 5)?.Episodes
                        .FirstOrDefault(e => e.EpisodeNumber == 14);

                    if (bbS5E14 != null)
                    {
                        notes.Add(new MediaNote
                        {
                            AppUserId = tom.Id,
                            ShowId = breakingBad.Id,
                            SeasonNumber = 5,
                            EpisodeId = bbS5E14.Id,
                            Content = "Ozymandias é televisão em estado puro: a ligação do Walt para a Skyler protegendo ela enquanto a polícia ouve arrepia toda vez que revejo.",
                            IsPublic = true,
                            ContainsSpoilers = true,
                            CreatedAt = DateTime.UtcNow.AddDays(-1)
                        });
                    }
                }

                if (notes.Any())
                {
                    context.MediaNotes.AddRange(notes);
                    await context.SaveChangesAsync();
                }
            }
        }
    }
}
