# AGENTS.md — SeriesTracker Architecture Map & Operational Protocol

> **Auto-loaded in every new Antigravity conversation.** Single source of truth for the repository layout, fast file routing, architectural invariants, dual-provider EF Core migrations, MCP server guardrails, and Windows/.NET 10 dev workflow. Read this first instead of scanning the repo from scratch.

---

## 1. Product & Runtime Overview

- **What it is:** Full-stack TV series & movie tracker with a 3-horizon release radar, Continue Watching, retroactive watch-date history, on-demand Episode X-Ray (TMDB + Wikidata/Wikipedia + TVMaze + OMDb/IMDb), 3-level anonymous community notes, personalized Discover/Trending/RSS News hub, Apache ECharts analytics, 3 silent-rotating scrollytelling landings, 3 cinematic auth layouts, and a **Remote MCP Server** (15 tools, OAuth 2.1 + PKCE + DCR + PATs) for AI assistants.
- **Production URL:** `https://d22eqzviw4o3jc.cloudfront.net` · Health: `/api/health` · Public AI/MCP showcase: `/ai` · MCP endpoint: `/api/mcp` (also mapped at `/mcp`).
- **Cloud Topology ($0/mo Free Tier, `us-east-1`):**
  - **Amazon CloudFront** (`1 TB/mo` Always Free, HTTPS): routes `/*` -> private **S3** (OAC) and `/api/*` (`CachingDisabled` + `AllViewer`) -> **EC2 `t4g.micro` ARM64** Docker `.NET 10` Alpine (`:8080`, `--memory 512m`).
  - **Neon Serverless PostgreSQL** (`us-east-1`, pooled TLS) for production data + ASP.NET `DataProtectionKeys`.
  - **Cloudinary** (Free Tier) for profile avatars.
  - **GitHub Actions** (`.github/workflows/deploy-aws.yml`): path-aware deploy (`client/**` -> S3 sync + CloudFront `/*`; backend/`Dockerfile` -> `.NET 10 Release` build check -> EC2 container rebuild via **AWS SSM**, port 22 closed).

---

## 2. Architecture & File Map

### Backend — `.NET 10 LTS` (5-Layer Clean Architecture + CQRS)

| Project / Folder | Role | Key Files |
| :--- | :--- | :--- |
| **`Domain/`** | Entities & enums (zero external deps) | `Show.cs`, `Season.cs`, `Episode.cs`, `User.cs`, `UserShow.cs`, `UserShowStatus.cs`, `UserEpisode.cs`, `UserFollowing.cs`, `MediaNote.cs`, `Photo.cs`, `CachedSnapshot.cs`, `NewsArticle.cs`, `McpAuthEntities.cs` (`McpOAuthClient`, `McpAuthorizationCode`, `McpOAuthGrant`, `McpPersonalAccessToken`, `McpSigningKeyRecord`) |
| **`Persistence/`** | Dual-provider EF Core 10 (`SQLite` dev / `PostgreSQL` prod) | `AppDbContext.cs` (SQLite + shared config + UTC `DateTime` converters + `DataProtectionKeys`), `AppDbContextPostgres.cs`, `PostgresConnectionHelper.cs`, `DbInitializer.cs` (dev-only seed `bob@test.com`), `Migrations/` (SQLite), `MigrationsPostgres/` (Postgres) |
| **`Application/`** | MediatR `12.5` CQRS handlers, DTOs, FluentValidation `12`, interfaces | `Core/` (`Result.cs`, `ValidationBehavior.cs`, `AnonymousHandleGenerator.cs`), `Interfaces/` (`ITmdbAccessor`, `ITvMazeScheduleProvider`, `INewsFeedProvider`, `IEpisodeInsightsService`, `IPhotoService`, `IEmailSenderService`, `IUserAccessor`), `Shows/` (Dashboard, Details, Stats, WatchHistory, Search, Showcase, EpisodeInsights, CheckInEpisode/Season, MarkEpisodesUpTo, Status/Rating/Favorite/Dates), `Discover/` (`GetTrending`, `GetRecommendations`, `GetNews`), `Notes/` (`MediaNoteHandlers`), `Profiles/` |
| **`Infrastructure/`** | External providers wrapped with Polly v8 resilience | `TMDB/TmdbAccessor.cs`, `Media/TvMazeScheduleProvider.cs`, `Media/EpisodeInsightsService.cs` (TMDB + Wikidata/Wikipedia + TVMaze + OMDb), `Media/RssNewsFeedProvider.cs` (legal RSS headlines/snippets <=180 chars + SHA-256 dedupe), `Photos/PhotoService.cs`, `Email/EmailSenderService.cs`, `Security/UserAccessor.cs` |
| **`API/`** | Host, REST controllers, Remote MCP server, 4 background workers | `Program.cs` (DI, Identity cookies, Polly v8 resilience, rate limiters, MCP transport, auto-migrate), `Middleware/ExceptionMiddleware.cs`, `Controllers/` (`Account`, `Shows`, `Discover`, `Notes`, `Profiles`, `McpOAuth`, `Health`) |
| **`API/Mcp/`** | Stateless Remote MCP Server (`ModelContextProtocol.AspNetCore` `2.5`) | `McpAuthOptions.cs`, `McpAuthenticationHandler.cs` (`McpBearer` JWT + `st_mcp_` PAT), `McpOAuthService.cs` (RFC 9728/8414/7591 OAuth 2.1 + PKCE S256 + DCR), `McpSigningKeyProvider.cs`, `Tools/` (`LibraryTools`, `CatalogTools`, `ProgressTools`, `NotesTools`, `McpToolHelpers`) — **15 tools total (8 read, 7 non-destructive write)** |
| **`API/Workers/`** | 4 native `.NET 10` `PeriodicTimer` `BackgroundService` workers | `DiscoveryPrewarmerWorker.cs` (6h trending snapshots), `NewsAggregatorWorker.cs` (6h RSS ingest + 14d prune), `CatalogSyncWorker.cs` (12h TMDB+TVMaze sync for active shows), `McpOAuthCleanupWorker.cs` (expired codes/grants prune) |

### Frontend — `React 19.3` + `TypeScript 6` + `Vite 8.4` + `MUI 9.6`

| Folder | Role | Key Files |
| :--- | :--- | :--- |
| **`client/src/styles/` & `app/theme/`** | Dual-Cue Design System (VA/TN + IPS calibrated) | `styles/tokens.css`, `app/theme/themeContext.tsx` (`Cinema Atelier` & `Aurora Studio` × `Dark`/`Light`), `app/layout/styles.css` |
| **`client/src/app/`** | Shell, routing, bilingual i18n, shared components | `router/Routes.tsx`, `router/RequireAuth.tsx`, `i18n/i18nContext.tsx` (`AppLanguage = 'pt-BR' \| 'en'`), `layout/NavBar.tsx`, `layout/UserMenu.tsx`, `layout/ThemeLanguageControls.tsx`, `shared/components/BrandLogo.tsx` |
| **`client/src/features/home/`** | 3 silent-rotating scrollytelling landings (`/?variant=a\|b\|c`) | `HomePage.tsx`, `variants/LandingOptionA.tsx` (Motion), `LandingOptionB.tsx` (GSAP ScrollTrigger), `LandingOptionC.tsx` (Interactive Playground), `components/AiAssistantDemoWidget.tsx`, `HeroAiStrip.tsx`, `InteractiveMiniWidgets.tsx`, `hooks/useDynamicShowcase.ts` (3 anchors + 3 trending), `data/landingShowcaseData.ts` |
| **`client/src/features/account/`** | Auth + 3 silent-rotating cinematic layouts (`?authVariant=1\|2\|3`) | `LoginForm.tsx`, `RegisterForm.tsx`, `VerifyEmailPage.tsx`, `auth-layouts/AuthShowcaseShell.tsx`, `AuthSplitCinema.tsx`, `AuthFullGlass.tsx`, `AuthPosterWall.tsx` |
| **`client/src/features/shows/`** | Library dashboard, 3-horizon radar, details, X-Ray, notes | `Dashboard.tsx`, `components/ContinueWatchingStrip.tsx`, `DashboardSidebar.tsx`, `DashboardKpiStrip.tsx`, `DashboardFilters.tsx`, `PosterCard.tsx`, `QuickAddModal.tsx`, `ShowDetails.tsx`, `components/EpisodeInsightsViewer.tsx`, `MediaNotesPanel.tsx`, `WatchDateMenu.tsx` |
| **`client/src/features/discover/`** | Personalized Discovery & RSS News hub (`/explore`) | `ExplorePage.tsx` (Bulkhead UI: 3 independent TanStack queries) |
| **`client/src/features/ai/`** | Public MCP showcase, simulator, OAuth consent & PATs (`/ai`, `/oauth/authorize`) | `AiAssistantsPage.tsx`, `OAuthAuthorizePage.tsx` |
| **`client/src/features/stats/` & `profiles/`** | Apache ECharts 6 analytics (`/stats`) & profile (`/profiles/:id`) | `stats/StatsPage.tsx`, `stats/EChartBox.tsx`, `profiles/ProfilePage.tsx` |
| **`client/src/lib/`** | API client, types, hooks, schemas, MobX UI store | `api/agent.ts`, `types/shows.ts`, `types/index.d.ts`, `hooks/useAccount.ts`, `hooks/useProfile.ts`, `stores/uiStore.ts` |

---

## 3. Fast Routing ("Where to Look First")

| Task / Area | Read First (2–4 files max) |
| :--- | :--- |
| **Dashboard / 3-Horizon Radar / Continue Watching** | `Application/Shows/GetDashboard.cs`, `Application/Shows/DashboardDto.cs`, `client/src/features/shows/Dashboard.tsx`, `client/src/features/shows/components/DashboardSidebar.tsx` |
| **Explore (`/explore`), Trending, Recommendations, News** | `API/Controllers/DiscoverController.cs`, `Application/Discover/Get*.cs`, `client/src/features/discover/ExplorePage.tsx` |
| **Background Workers & Resilience (Polly v8)** | `API/Program.cs` (`ConfigureExternalResilience`), `API/Workers/*.cs`, `Infrastructure/Media/TvMazeScheduleProvider.cs`, `Infrastructure/Media/RssNewsFeedProvider.cs` |
| **Remote MCP Server, 15 Tools, OAuth 2.1, PATs, `/ai`** | `API/Mcp/Tools/*.cs`, `API/Controllers/McpOAuthController.cs`, `API/Mcp/McpOAuthService.cs`, `client/src/features/ai/AiAssistantsPage.tsx` |
| **Episode X-Ray, Retroactive Dates, 3-Level Notes** | `Application/Shows/GetEpisodeInsights.cs`, `Infrastructure/Media/EpisodeInsightsService.cs`, `Application/Notes/MediaNoteHandlers.cs`, `client/src/features/shows/ShowDetails.tsx` |
| **Landings (A/B/C), Showcase API, Auth Layouts (1/2/3)** | `Application/Shows/GetShowcase.cs`, `client/src/features/home/HomePage.tsx`, `client/src/features/home/variants/LandingOption*.tsx`, `client/src/features/account/auth-layouts/AuthShowcaseShell.tsx` |
| **Themes, Dual-Cue Tokens, Bilingual i18n** | `client/src/styles/tokens.css`, `client/src/app/theme/themeContext.tsx`, `client/src/app/i18n/i18nContext.tsx` |
| **Database Schema / Migrations** | `Domain/*.cs`, `Persistence/AppDbContext.cs`, `Persistence/AppDbContextPostgres.cs` |
| **CI/CD & Production Container** | `.github/workflows/deploy-aws.yml`, `Dockerfile`, `.env.production.example` *(private AWS runbook: local gitignored `docs/private/DEPLOY_AWS.md`)* |

---

## 4. Critical Invariants & Resolved Pitfalls

1. **Windows `.NET 10 SDK` & Shell Rules:**
   - Local `.NET 10` SDK lives at `$env:USERPROFILE\.dotnet` (system `PATH` may still point to `.NET 9`). Always prefix dotnet calls in PowerShell 5.1 with:
     ```powershell
     $env:DOTNET_ROOT = "$env:USERPROFILE\.dotnet"; $env:PATH = "$env:USERPROFILE\.dotnet;$env:PATH"
     ```
   - Shell is **Windows PowerShell 5.1**: use `;` + `$LASTEXITCODE` checks instead of `&&`/`||`.
   - For non-interactive `git push` on Windows GCM: `$env:GIT_TERMINAL_PROMPT = "0"; $env:GCM_INTERACTIVE = "never"`.
2. **Dual-Provider EF Core 10 Migrations (STRICT):**
   - **NEVER** add `IDesignTimeDbContextFactory<AppDbContextPostgres>` — it breaks `dotnet ef` targeting SQLite.
   - Whenever changing `Domain/` or `Persistence/`, generate **BOTH** migrations:
     ```powershell
     # 1. SQLite migration
     & "$env:USERPROFILE\.dotnet\dotnet.exe" ef migrations add <Name> -p Persistence -s API --context AppDbContext -o Migrations
     # 2. PostgreSQL migration
     & "$env:USERPROFILE\.dotnet\dotnet.exe" ef migrations add <Name>Postgres -p Persistence -s API --context AppDbContextPostgres -o MigrationsPostgres -- --Database:Provider=Postgres --ConnectionStrings:DefaultConnection="Host=localhost;Database=seriestracker;Username=postgres;Password=postgres"
     ```
   - `Program.cs` runs `context.Database.MigrateAsync()` automatically on boot for both providers.
3. **Movie ID Offset:** Movies share the `Shows` table with TV series using `AddUserShow.MovieIdOffset = 100_000_000` (`internalShowId = 100_000_000 + tmdbMovieId`). Always convert between raw TMDB ID and internal `ShowId` consistently.
4. **100% Free OSS Stack & Zero CVEs:**
   - **NEVER** add paid/commercial libraries (`AutoMapper` v15+ removed -> use direct LINQ projections; `MediatR` MUST stay pinned at `12.5.0`, last Apache-2.0 release).
   - Approved free resilience/MCP packages: `Microsoft.Extensions.Http.Resilience` (Polly v8, MIT), `ModelContextProtocol.AspNetCore` (MIT).
5. **CloudFront Same-Origin Auth & MCP Routing:**
   - Auth uses first-party cookies (`SeriesTracker.Auth`, `HttpOnly; SameSite=Lax; Secure`) + DB-persisted `DataProtectionKeys` — never move auth to `localStorage` JWTs.
   - CloudFront SPA fallback maps **only `403 -> /index.html` (HTTP 200)** — **never** override `404` so `/api/*` JSON 404 responses stay intact.
   - MCP endpoint is mapped at both `/api/mcp` (works out of the box behind CloudFront `/api/*`) and `/mcp`; OAuth metadata endpoints also expose both `/api/.well-known/*` and `/.well-known/*`.
6. **MCP Security Guardrails:**
   - Never expose destructive delete tools (`RemoveUserShow`) or private PII (`Email`, followers, raw auth tokens) through `API/Mcp/Tools/*`.
   - Every tool MUST check `McpToolHelpers.EnsureScope(...)` (`mcp:read` or `mcp:write`) and annotate `ReadOnly`/`Destructive`/`Idempotent`/`OpenWorld`.
7. **Frontend UI/UX & i18n Standards:**
   - **Zero OS emojis** in UI — use `lucide-react` icons only.
   - `tabular-nums` on all numeric metrics, progress counters, ratings, and dates.
   - `AppLanguage` is `'pt-BR' | 'en'` (not `'pt'`). Every user-facing string belongs in `client/src/app/i18n/i18nContext.tsx`.
   - Respect Dual-Cue 3-plane surface tokens (`--surface-canvas`, `--surface-card`, `--surface-subblock`, `--border-structural`) and verify both Dark & Light contrast.
   - Keep `NavBar` link text labels hidden below `md` (`display: { xs: 'none', md: 'inline' }`) to avoid tablet-width overlaps.
8. **EC2 512 MB RAM & Neon Serverless Discipline:**
   - Background workers (`API/Workers/`) must keep batch sizes small (`<= 12` items/cycle) and intervals `>= 6h` so Neon scales to zero and the ARM64 container stays safely under `--memory 512m`.
   - Legal RSS rule: store only headline, short stripped snippet (`<= 180` chars), publisher name, and outbound link — never scrape or republish full article bodies.
9. **Git & Secret Hygiene (CRITICAL):**
   - **NEVER** run `git add .` — the workspace may hold unrelated local user files and gitignored private artifacts (`docs/private/`, `.env.local`, `.neon`, `*.pem`, `API/reactivities.db*`). Always stage explicit paths (`API`, `Application`, `Domain`, `Infrastructure`, `Persistence`, `client`, `docs/screenshots`, `README*.md`, `AGENTS.md`).
   - **NEVER** commit secrets, tokens, connection strings, or AWS account/instance/bucket IDs.

---

## 5. Standard Commands

```powershell
# Backend Release build (mirrors CI gate)
$env:DOTNET_ROOT = "$env:USERPROFILE\.dotnet"; $env:PATH = "$env:USERPROFILE\.dotnet;$env:PATH"
& "$env:USERPROFILE\.dotnet\dotnet.exe" build SeriesTracker.sln -c Release --nologo

# Run local API (https://localhost:5001, SQLite auto-migrated + dev seed bob@test.com / Pa$$w0rd)
Set-Location API; & "$env:USERPROFILE\.dotnet\dotnet.exe" run --launch-profile https

# Frontend lint + TypeScript check + Vite 8 production build
Set-Location client; npm run lint; if ($LASTEXITCODE -eq 0) { npm run build }

# Run local frontend (https://localhost:3000, proxies /api/* -> https://localhost:5001)
Set-Location client; npm run dev
```

---

## 6. Maintenance Protocol

Whenever a future task adds or removes a **Controller**, **Domain entity**, **EF migration**, **Background Worker**, **MCP Tool**, **Frontend route/feature**, or **CI/CD invariant**, update the corresponding row in this `AGENTS.md` in the same commit so the auto-loaded context never drifts from the codebase.
