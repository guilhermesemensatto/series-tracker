using System.Net;
using System.Security.Claims;
using System.Threading.RateLimiting;
using API.Mcp;
using API.Middleware;
using API.Workers;
using Application.Core;
using Application.Interfaces;
using Domain;
using FluentValidation;
using Infrastructure.Email;
using Infrastructure.Media;
using Infrastructure.Photos;
using Infrastructure.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Http.Resilience;
using ModelContextProtocol.AspNetCore;
using Persistence;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers(opt =>
{
    var policy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build();
    opt.Filters.Add(new AuthorizeFilter(policy));
});

var dbProvider = builder.Configuration["Database:Provider"] ?? "Sqlite";
var rawConnectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(rawConnectionString) &&
    dbProvider.Equals("Postgres", StringComparison.OrdinalIgnoreCase))
{
    rawConnectionString = builder.Configuration["DATABASE_URL"];
}

var connectionString = !string.IsNullOrWhiteSpace(rawConnectionString)
    ? rawConnectionString
    : throw new InvalidOperationException("ConnectionStrings:DefaultConnection (or DATABASE_URL for Postgres) is not configured.");

if (dbProvider.Equals("Postgres", StringComparison.OrdinalIgnoreCase))
{
    var npgsqlConnectionString = PostgresConnectionHelper.Normalize(connectionString);
    builder.Services.AddDbContext<AppDbContextPostgres>(opt =>
        opt.UseNpgsql(
            npgsqlConnectionString,
            npgsql => npgsql.EnableRetryOnFailure(
                maxRetryCount: 3,
                maxRetryDelay: TimeSpan.FromSeconds(5),
                errorCodesToAdd: null
            )
        )
    );
    builder.Services.AddScoped<AppDbContext>(sp => sp.GetRequiredService<AppDbContextPostgres>());
}
else
{
    builder.Services.AddDbContext<AppDbContext>(opt => opt.UseSqlite(connectionString));
}

builder.Services
    .AddDataProtection()
    .SetApplicationName("SeriesTracker")
    .PersistKeysToDbContext<AppDbContext>();

builder.Services.Configure<ForwardedHeadersOptions>(opt =>
{
    opt.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    opt.KnownIPNetworks.Clear();
    opt.KnownProxies.Clear();
});

builder.Services.AddRateLimiter(opt =>
{
    opt.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    opt.AddPolicy("auth-write", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0,
            }
        )
    );
    opt.AddPolicy("oauth-public", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 30,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0,
            }
        )
    );
    opt.AddPolicy("mcp-tools", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? httpContext.Connection.RemoteIpAddress?.ToString()
                ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 60,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }
        )
    );
});

var allowedOrigins = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
if (configuredOrigins != null)
{
    foreach (var origin in configuredOrigins.Where(o => !string.IsNullOrWhiteSpace(o)))
        allowedOrigins.Add(origin.TrimEnd('/'));
}

var clientAppUrl = builder.Configuration["EmailSettings:ClientAppUrl"];
if (!string.IsNullOrWhiteSpace(clientAppUrl))
    allowedOrigins.Add(clientAppUrl.TrimEnd('/'));

if (builder.Environment.IsDevelopment())
{
    allowedOrigins.Add("https://localhost:3000");
    allowedOrigins.Add("http://localhost:3000");
}

builder.Services.AddCors(opt =>
{
    if (allowedOrigins.Count > 0)
    {
        opt.AddDefaultPolicy(p =>
            p.AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials()
                .WithOrigins([.. allowedOrigins]));
    }

    opt.AddPolicy(McpAuthConstants.PublicCorsPolicy, p =>
        p.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod()
            .WithExposedHeaders("Mcp-Session-Id", "WWW-Authenticate"));
});
builder.Services.AddMemoryCache();
builder.Services.AddMediatR(x =>
{
    x.RegisterServicesFromAssembly(typeof(ValidationBehavior<,>).Assembly);
    x.AddOpenBehavior(typeof(ValidationBehavior<,>));
});

builder.Services.AddScoped<IUserAccessor, UserAccessor>();
builder.Services.AddScoped<IPhotoService, PhotoService>();
builder.Services.AddValidatorsFromAssembly(typeof(ValidationBehavior<,>).Assembly);
builder.Services.AddTransient<ExceptionMiddleware>();

var requireConfirmedEmail = builder.Configuration.GetValue<bool>("EmailSettings:RequireConfirmedEmail", false);

builder.Services.Configure<DataProtectionTokenProviderOptions>(opt =>
{
    opt.TokenLifespan = TimeSpan.FromHours(24);
});

builder
    .Services.AddIdentityApiEndpoints<User>(opt =>
    {
        opt.User.RequireUniqueEmail = true;
        opt.SignIn.RequireConfirmedEmail = requireConfirmedEmail;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.Configure<McpAuthOptions>(
    builder.Configuration.GetSection(McpAuthOptions.SectionName));
builder.Services.AddSingleton<McpSigningKeyProvider>();
builder.Services.AddScoped<McpOAuthService>();

builder.Services
    .AddAuthentication()
    .AddScheme<McpAuthenticationSchemeOptions, McpAuthenticationHandler>(
        McpAuthConstants.AuthenticationScheme,
        _ => { });

builder.Services.AddAuthorizationBuilder()
    .AddPolicy(McpAuthConstants.AuthorizationPolicy, policy =>
    {
        policy.AddAuthenticationSchemes(McpAuthConstants.AuthenticationScheme);
        policy.RequireAuthenticatedUser();
    });

builder.Services
    .AddMcpServer(options =>
    {
        options.ServerInfo = new()
        {
            Name = "SeriesTracker",
            Version = "1.0.0"
        };
        options.ServerInstructions =
            "SeriesTracker MCP lets AI assistants inspect the user's TV series and movie library, suggest what to watch next, " +
            "check upcoming releases and viewing stats, search TMDB, discover trending/recommended titles, read and create notes, " +
            "add titles to the library, mark individual episodes, seasons, or episode ranges as watched, and update statuses, ratings, or favorites. " +
            "Deleting titles from the library or reading private account details (like email or followers) is intentionally unsupported.";
    })
    .WithHttpTransport(opt =>
    {
        opt.SessionMode = HttpServerSessionMode.Stateless;
    })
    .WithToolsFromAssembly();

builder.Services.ConfigureApplicationCookie(opt =>
{
    opt.Cookie.Name = "SeriesTracker.Auth";
    opt.Cookie.HttpOnly = true;
    opt.Cookie.SameSite = SameSiteMode.Lax;
    opt.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
    opt.SlidingExpiration = true;
    opt.ExpireTimeSpan = TimeSpan.FromDays(14);
});

builder.Services.Configure<Infrastructure.TMDB.TmdbSettings>(
    builder.Configuration.GetSection("TmdbSettings"));
builder.Services.Configure<OmdbSettings>(
    builder.Configuration.GetSection("OmdbSettings"));
builder.Services.Configure<EmailSettings>(
    builder.Configuration.GetSection("EmailSettings"));

static void ConfigureExternalResilience(HttpStandardResilienceOptions options)
{
    options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(6);
    options.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(14);
    options.Retry.MaxRetryAttempts = 2;
    options.Retry.Delay = TimeSpan.FromMilliseconds(400);
    options.Retry.UseJitter = true;
    options.CircuitBreaker.SamplingDuration = TimeSpan.FromSeconds(30);
    options.CircuitBreaker.FailureRatio = 0.5;
    options.CircuitBreaker.MinimumThroughput = 4;
    options.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(30);
}

static SocketsHttpHandler CreateExternalHttpHandler() => new()
{
    AutomaticDecompression = DecompressionMethods.All,
};

builder.Services.AddHttpClient<ITmdbAccessor, Infrastructure.TMDB.TmdbAccessor>()
    .ConfigurePrimaryHttpMessageHandler(CreateExternalHttpHandler)
    .AddStandardResilienceHandler(ConfigureExternalResilience);
builder.Services.AddHttpClient<ITvMazeScheduleProvider, TvMazeScheduleProvider>()
    .ConfigurePrimaryHttpMessageHandler(CreateExternalHttpHandler)
    .AddStandardResilienceHandler(ConfigureExternalResilience);
builder.Services.AddHttpClient<INewsFeedProvider, RssNewsFeedProvider>()
    .ConfigurePrimaryHttpMessageHandler(CreateExternalHttpHandler)
    .AddStandardResilienceHandler(ConfigureExternalResilience);
builder.Services.AddHttpClient<IEpisodeInsightsService, EpisodeInsightsService>()
    .ConfigurePrimaryHttpMessageHandler(CreateExternalHttpHandler)
    .AddStandardResilienceHandler(ConfigureExternalResilience);
builder.Services.AddHttpClient<IEmailSenderService, EmailSenderService>()
    .ConfigurePrimaryHttpMessageHandler(CreateExternalHttpHandler)
    .AddStandardResilienceHandler(ConfigureExternalResilience);

// Background workers (zero extra infrastructure cost; fits inside single ARM64 container)
builder.Services.AddHostedService<DiscoveryPrewarmerWorker>();
builder.Services.AddHostedService<NewsAggregatorWorker>();
builder.Services.AddHostedService<CatalogSyncWorker>();
builder.Services.AddHostedService<McpOAuthCleanupWorker>();

builder.Services.Configure<CloudinarySettings>(
    builder.Configuration.GetSection("CloudinarySettings"));

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseForwardedHeaders();
app.UseMiddleware<ExceptionMiddleware>();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapGroup("api").MapIdentityApi<User>(); // api login

app.MapMcp("/mcp")
    .RequireCors(McpAuthConstants.PublicCorsPolicy)
    .RequireAuthorization(McpAuthConstants.AuthorizationPolicy)
    .RequireRateLimiting("mcp-tools");

app.MapMcp("/api/mcp")
    .RequireCors(McpAuthConstants.PublicCorsPolicy)
    .RequireAuthorization(McpAuthConstants.AuthorizationPolicy)
    .RequireRateLimiting("mcp-tools");

using var scope = app.Services.CreateScope();
var services = scope.ServiceProvider;

try
{
    var context = services.GetRequiredService<AppDbContext>();
    await context.Database.MigrateAsync();

    if (app.Environment.IsDevelopment())
    {
        var userManager = services.GetRequiredService<UserManager<User>>();
        await DbInitializer.SeedData(context, userManager);
    }
}
catch (Exception ex)
{
    var logger = services.GetRequiredService<ILogger<Program>>();
    logger.LogError(ex, "An error occurred during migration");
}

app.Run();
