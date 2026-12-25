using System;
using Microsoft.AspNetCore.Identity;

namespace Domain;

public class User : IdentityUser
{
    public string? DisplayName { get; set; }
    public string PublicHandle { get; set; } = string.Empty;
    public string? Bio { get; set; }
    public string? ImageUrl { get; set; }

    //nav properties
    public ICollection<UserShow> UserShows { get; set; } = [];
    public ICollection<UserEpisode> UserEpisodes { get; set; } = [];
    public ICollection<MediaNote> MediaNotes { get; set; } = [];
    public ICollection<Photo> Photos { get; set; } = [];
    public ICollection<UserFollowing> Followings { get; set; } = [];
    public ICollection<UserFollowing> Followers { get; set; } = [];
    public ICollection<UserMcpToken> McpTokens { get; set; } = [];
    public ICollection<OAuthGrant> OAuthGrants { get; set; } = [];
}
