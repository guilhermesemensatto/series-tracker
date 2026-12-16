using System.Text.RegularExpressions;

namespace Application.Core;

public static partial class AnonymousHandleGenerator
{
    private static readonly string[] Adjectives =
    [
        "noir", "velvet", "neon", "cyber", "lunar", "crimson", "midnight", "silver",
        "astral", "prism", "retro", "cobalt", "golden", "quantum", "phantom", "indie",
        "aurora", "obsidian", "electric", "cinema", "cosmic", "solaris", "horizon", "vortex"
    ];

    private static readonly string[] Nouns =
    [
        "cinephile", "director", "critic", "watcher", "voyager", "narrator", "curator",
        "frame", "reel", "marquee", "binge", "screen", "chronicle", "spectator", "storyteller",
        "projector", "lens", "sequel", "pilot", "finale", "archivist", "dreamer"
    ];

    public static string GenerateCandidate()
    {
        var adj = Adjectives[Random.Shared.Next(Adjectives.Length)];
        var noun = Nouns[Random.Shared.Next(Nouns.Length)];
        var num = Random.Shared.Next(1000, 9999);
        return $"{adj}_{noun}_{num}";
    }

    public static string Normalize(string input)
    {
        return input.Trim().TrimStart('@').ToLowerInvariant();
    }

    public static bool IsValid(string handle)
    {
        return !string.IsNullOrWhiteSpace(handle) && HandleRegex().IsMatch(handle);
    }

    [GeneratedRegex("^[a-z0-9_]{3,24}$")]
    private static partial Regex HandleRegex();
}
