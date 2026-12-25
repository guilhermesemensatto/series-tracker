<div align="center">

# SeriesTracker

**Full-stack TV series & movie tracker with a Remote MCP Server (OAuth 2.1), built on .NET 10, React 19, PostgreSQL, and AWS CloudFront/EC2 (\$0/mo Free Tier).**

[![Live Demo](https://img.shields.io/badge/Live_Demo-CloudFront_HTTPS-e11d48?style=for-the-badge)](https://d22eqzviw4o3jc.cloudfront.net)
[![AI & MCP Showcase](https://img.shields.io/badge/MCP_Server-15_Tools_%C2%B7_OAuth_2.1-0d9488?style=for-the-badge)](https://d22eqzviw4o3jc.cloudfront.net/ai)
[![Deploy to AWS](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml/badge.svg)](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml)
![.NET 10](https://img.shields.io/badge/.NET-10_LTS-512BD4?style=flat-square)
![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon_Serverless-00E599?style=flat-square&logoColor=black)

**English** · [Português (PT-BR)](README.pt-BR.md)

</div>

---

## Why I Built SeriesTracker

Following several shows at once turns something that should be relaxing into quiet mental clutter — wondering when the next episode drops, whether a returning season has a date yet, or what even happened before the last hiatus.

**SeriesTracker** started as a personal hub to take that off my mind and grew into a resilient, AI-ready production platform running at **\$0/month** on AWS:

- **3-Horizon Release Radar & Continue Watching:** tracks exact upcoming air dates (**TMDB + TVMaze** cross-sync), **Confirmed & In Production** shows awaiting premiere dates, and ended series — paired with a 1-click **Continue Watching** strip above your library.
- **Personalized Explore Hub & Legal RSS News (`/explore`):** *"Picked For You"* taste engine built from favorites, `>= 4★` ratings, and per-title matching genres; pre-warmed daily/weekly *Trending*; and show-prioritized *News & Renewals* aggregated via public RSS with full publisher attribution and a fault-isolated **Bulkhead UI**.
- **Remote MCP Server for AI Assistants (`/api/mcp` · `/ai`):** stateless `.NET 10` **Model Context Protocol** server exposing **15 scoped tools** secured with **OAuth 2.1 + PKCE + Dynamic Client Registration** and Personal Access Tokens — letting **Claude, ChatGPT, Antigravity, or Cursor** inspect your queue, recommend what to watch, log episodes/seasons, and save notes safely.
- **Episode X-Ray, Honest History & 3-Level Notes:** on-demand BFF enrichment (**TMDB** stills/credits + **Wikidata/Wikipedia** recaps with spoiler shield + optional **OMDb/IMDb** ratings), 4 retroactive watch-date modes so past binges never skew analytics, and private/public anonymous `@handle` community notes by **Series**, **Season**, or **Episode**.
- **Silent A/B/n Scrollytelling Landings & Cinematic Auth:** 3 rotating scrollytelling landing variants (`Motion`, `GSAP ScrollTrigger`, and `Interactive Playground`) with a live `3+3` TMDB showcase, interactive MCP simulator, and 3 rotating cinematic login/register layouts.

> **Live App:** https://d22eqzviw4o3jc.cloudfront.net · **Public MCP Playground:** https://d22eqzviw4o3jc.cloudfront.net/ai · **Healthcheck:** https://d22eqzviw4o3jc.cloudfront.net/api/health  
> **Preview rotating variants directly:** Landing [`?variant=a`](https://d22eqzviw4o3jc.cloudfront.net/?variant=a) · [`?variant=b`](https://d22eqzviw4o3jc.cloudfront.net/?variant=b) · [`?variant=c`](https://d22eqzviw4o3jc.cloudfront.net/?variant=c) | Auth [`?authVariant=1`](https://d22eqzviw4o3jc.cloudfront.net/login?authVariant=1) · [`?authVariant=2`](https://d22eqzviw4o3jc.cloudfront.net/login?authVariant=2) · [`?authVariant=3`](https://d22eqzviw4o3jc.cloudfront.net/login?authVariant=3)

---

## Interface & Key Flows

![SeriesTracker Dashboard — 3-Horizon Release Radar & Continue Watching (Cinema Atelier Dark)](docs/screenshots/dashboard-dark.png)

<table>
  <tr>
    <td width="50%">
      <strong>3 Rotating Scrollytelling Landings (<code>/?variant=a|b|c</code>)</strong><br/>
      <img src="docs/screenshots/landing-scrollytelling.png" alt="Scrollytelling landing page with live 3+3 TMDB showcase and AI Assistants entry" />
    </td>
    <td width="50%">
      <strong>Remote MCP Server & Live AI Simulator (<code>/ai</code>)</strong><br/>
      <img src="docs/screenshots/ai-mcp-showcase.png" alt="Public AI Assistants page featuring Streamable HTTP MCP endpoint, interactive simulator, and 15-tool catalog" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Explore Hub: Picked For You, Trending & RSS News (<code>/explore</code>)</strong><br/>
      <img src="docs/screenshots/explore-hub.png" alt="Explore page with personalized recommendations, transparent taste reasons, and trending titles" />
    </td>
    <td width="50%">
      <strong>Episode X-Ray (TMDB + Wikipedia + OMDb/IMDb)</strong><br/>
      <img src="docs/screenshots/episode-xray.png" alt="Episode X-Ray Drawer showing Ozymandias stills and full Wikipedia plot recap" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Analytics & Watch History — Aurora Studio (Apache ECharts 6)</strong><br/>
      <img src="docs/screenshots/analytics-echarts.png" alt="Statistics page in Aurora Studio Dark theme with modular Apache ECharts Small Multiples" />
    </td>
    <td width="50%">
      <strong>Dual-Cue Light Theme & Bilingual i18n (EN / PT-BR)</strong><br/>
      <img src="docs/screenshots/dashboard-light.png" alt="Dashboard in Cinema Atelier Light theme with Dual-Cue surface calibration and 3-horizon radar" />
    </td>
  </tr>
</table>

<details>
<summary><strong>More views:</strong> Animated Auth Poster Wall (<code>/login?authVariant=3</code>) & Show Details with Retroactive Watch Dates</summary>
<br/>
<table>
  <tr>
    <td width="50%">
      <strong>Cinematic Auth Poster Wall (<code>?authVariant=3</code>)</strong><br/>
      <img src="docs/screenshots/auth-poster-wall.png" alt="Glass sign-in modal over continuously scrolling TMDB poster wall" />
    </td>
    <td width="50%">
      <strong>Show Details & 4 Retroactive Watch-Date Modes</strong><br/>
      <img src="docs/screenshots/show-details.png" alt="Show Details view with season tracking, notes, and retroactive watch date controls" />
    </td>
  </tr>
</table>
</details>

---

## AI Assistants & Remote MCP Server (`/api/mcp`)

SeriesTracker hosts a native, **stateless Streamable HTTP MCP server** (`ModelContextProtocol.AspNetCore 2.5`) directly inside the `.NET 10` API. Compatible clients (**Antigravity, Claude, ChatGPT, Mistral Vibe, Cursor/VS Code**) connect via **OAuth 2.1 + PKCE (S256) + Dynamic Client Registration** (`RFC 9728 / 8414 / 7591`) or scoped **Personal Access Tokens** (`st_mcp_`), rate-limited at `60 req/min`.

### What You Can Ask Your AI Assistant

| Natural-Language Prompt | MCP Tool Chain Executed |
| :--- | :--- |
| *"Long day — what should I watch tonight from shows I already started, and what drops this week?"* | `get_up_next` |
| *"Add The Bear to my library and mark everything up to S02E05 as watched in the past so my streak stays clean."* | `search_catalog` → `add_to_library` → `mark_episodes_up_to(dateMode="unknownPast")` |
| *"How many hours have I watched, what are my top genres, and what new show fits my taste?"* | `get_watch_stats` → `get_recommendations` |
| *"Save a private spoiler-tagged note on Breaking Bad S05E14 and rate the show 5 stars."* | `add_show_note(isPublic=false, containsSpoilers=true)` → `rate_or_favorite_show` |

### 15 Scoped Tools & Architectural Security Guardrails

| Category | Scope | Tools |
| :--- | :--- | :--- |
| **Library, Schedule & Stats (4)** | `mcp:read` | `get_my_library`, `get_up_next`, `get_show_progress`, `get_watch_stats` |
| **Catalog, Discovery & Notes (4)** | `mcp:read` | `search_catalog`, `get_trending`, `get_recommendations`, `get_show_notes` |
| **Safe Idempotent Writes (7)** | `mcp:write` | `add_to_library`, `mark_episode_watched`, `mark_season_watched`, `mark_episodes_up_to`, `update_show_status`, `rate_or_favorite_show`, `add_show_note` |

> **Built-in Guardrails:** Every tool delegates to the same MediatR CQRS handlers as the web app with explicit MCP annotations (`ReadOnly`, `Idempotent`, `Destructive=false`). **Destructive deletion (`RemoveUserShow`) and private PII (email, followers, raw tokens) are architecturally excluded** from the MCP surface, and notes default to `isPublic=false`. Try the interactive simulator without signing in at https://d22eqzviw4o3jc.cloudfront.net/ai.

---

## Production Architecture

```mermaid
flowchart LR
    User["Browser (Desktop / Mobile)"] --> CF["Amazon CloudFront\n(HTTPS · 1 TB/mo Always Free)"]
    AI["AI Assistants\n(Antigravity · Claude · ChatGPT · Cursor)"] -->|"OAuth 2.1 + PKCE / PAT\nStreamable HTTP (/api/mcp)"| CF
    CF -->|"/* (SPA + 403 -> /index.html)"| S3["Amazon S3\n(Private OAC · React 19 + Vite 8)"]
    CF -->|"/api/* (Same-Origin · AllViewer)"| EC2["AWS EC2 t4g.micro (ARM64 · 512 MB)\n.NET 10 API · Stateless MCP · 4 Workers · Polly v8"]
    EC2 --> Neon["Neon Serverless PostgreSQL\n(EF Core 10 · DataProtectionKeys · SWR Cache · OAuth)"]
    EC2 --> Ext["External Providers (Resilient HttpClients)\nTMDB · TVMaze · Wikidata/Wikipedia · OMDb · RSS · Cloudinary"]
    GH["GitHub Actions\n(Push to main)"] -->|"S3 sync + /* invalidation"| S3
    GH -->|"Release build + AWS SSM\n(zero open SSH port)"| EC2
```

---

## Engineering Decisions & Trade-offs

| Decision | Why it was made | Trade-off / Future evolution |
| :--- | :--- | :--- |
| **Same-origin `/api/*` proxy in CloudFront** | Keeps ASP.NET Identity auth cookies strictly **first-party** (`HttpOnly; SameSite=Lax; Secure`), avoiding `localStorage` JWT XSS risks and Safari third-party cookie blocking. | Custom `403 -> /index.html` error response handles S3 SPA routing without overriding `404`, preserving real JSON `404` responses from `/api/*`. |
| **Stateless MCP Server + OAuth 2.1 in-process** | Reuses existing MediatR handlers, EF Core context, and single-container budget to deliver full remote AI integration (`/api/mcp` + `/api/.well-known/*`) with zero extra cloud cost. | Dual-prefix routes allow immediate CloudFront `/api/*` compatibility today, with optional `/mcp` + `/.well-known/*` root behaviors ready when needed. |
| **Polly v8 + 4 Background Workers + SWR Cache** | Decouples UX from upstream latency/outages via `Microsoft.Extensions.Http.Resilience` (retries + jitter + circuit breaker), 4 `PeriodicTimer` workers (catalog TMDB+TVMaze sync, trending prewarm, legal RSS ingest, OAuth cleanup), DB-backed `CachedSnapshots`, and Bulkhead UI. | Small batch caps (`<= 12` shows) and `>= 6h` intervals keep RAM under `512 MB` and let Neon scale to zero; multi-node scale would move caches to Redis (`IDistributedCache`). |
| **DB-persisted `DataProtectionKeys` + Dual DB** | Zero-setup local SQLite (`AppDbContext`) + provider-accurate PostgreSQL migrations (`AppDbContextPostgres`) on Neon, with cookie encryption & MCP signing keys persisted in DB so sessions survive container rebuilds. | Schema changes require generating migrations for both contexts; enterprise deployments can wrap keys at rest with AWS KMS. |
| **Silent A/B/n Landing & Auth Experimentation** | 3 lazy-loaded scrollytelling landings (`Motion`, `GSAP ScrollTrigger`, `Interactive Playground`) and 3 cinematic auth shells rotate silently via `localStorage` without bloating initial bundles, backed by a cached `3+3` TMDB showcase API. | Query overrides (`?variant=a\|b\|c`, `?authVariant=1\|2\|3`) make every design variant directly inspectable for demos and product testing. |
| **AWS SSM deploy (no SSH) & 100% Free OSS** | GitHub Actions validates `dotnet build -c Release` and deploys via `aws ssm send-command` with port `22` closed. Removed paid/vulnerable `AutoMapper` (using explicit LINQ projections) and pinned `MediatR` to `12.5.0` (Apache-2.0). | In-place container swap takes ~30–60s; next milestones are automated xUnit/Playwright CI suites, Brevo/Resend transactional email, and custom domain TLS. |

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Backend & AI** | `.NET 10 LTS`, ASP.NET Core Identity, EF Core 10, MediatR `12.5` (CQRS), FluentValidation `12`, `Microsoft.Extensions.Http.Resilience` (Polly v8), `ModelContextProtocol.AspNetCore 2.5` | 5-layer Clean Architecture (`API`, `Application`, `Domain`, `Infrastructure`, `Persistence`), 4 background workers, Stateless Remote MCP + OAuth 2.1, native rate limiting |
| **Database** | PostgreSQL (`Npgsql 10` on Neon Serverless) · SQLite (local dev) | Relational tracking, UTC-normalized timestamps, `DataProtectionKeys`, SWR `CachedSnapshots`, SHA-256 deduplicated `NewsArticles`, OAuth/PAT stores |
| **Frontend** | React `19.3`, TypeScript `6`, Vite `8.4` (Rolldown), MUI `9.6`, React Router `8.5`, TanStack Query `5`, Motion `15`, GSAP `3.15`, Apache ECharts `6`, Lucide | Dual-Cue design tokens (`Cinema Atelier` & `Aurora Studio` × Dark/Light calibrated for VA/TN & IPS panels), Bulkhead UI, custom vector `BrandLogo`, EN/PT-BR i18n, tabular numerals |
| **Cloud & CI/CD** | AWS CloudFront, S3 (OAC), EC2 `t4g.micro` (ARM64), Docker Alpine, AWS SSM, GitHub Actions | \$0/month free-tier production stack with path-aware CI/CD |

---

## Running Locally

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js 22+ or 24+](https://nodejs.org/)
- Free [TMDB API Read Access Token](https://www.themoviedb.org/settings/api) *(optional: [OMDb API Key](https://www.omdbapi.com/apikey.aspx) for IMDb ratings and [Cloudinary](https://cloudinary.com/) for avatar uploads)*

### 1. Configure local secrets (stored outside Git via `dotnet user-secrets`)
```bash
dotnet user-secrets set "TmdbSettings:ApiKey" "YOUR_TMDB_BEARER_TOKEN" --project API/API.csproj

# Optional (IMDb ratings & profile avatar uploads)
dotnet user-secrets set "OmdbSettings:ApiKey" "YOUR_OMDB_KEY" --project API/API.csproj
dotnet user-secrets set "CloudinarySettings:CloudName" "YOUR_CLOUD_NAME" --project API/API.csproj
dotnet user-secrets set "CloudinarySettings:ApiKey" "YOUR_API_KEY" --project API/API.csproj
dotnet user-secrets set "CloudinarySettings:ApiSecret" "YOUR_API_SECRET" --project API/API.csproj
```

### 2. Start the .NET 10 API (auto-migrates SQLite, seeds dev account & starts background workers)
```bash
cd API
dotnet run --launch-profile https
```
API listens on `https://localhost:5001` (`GET /api/health` · MCP at `/api/mcp`).

### 3. Start the React + Vite frontend
```bash
cd client
npm ci
npm run dev
```
App opens at `https://localhost:3000` (Vite proxies `/api/*`, `/mcp`, and `/.well-known/*` to `https://localhost:5001`, mirroring production).

> **Local dev seeded account (`Development` only — disabled in Production):** `bob@test.com` / `Pa$$w0rd`.

---

## Cloud Deployment & AI-Native Repo Map

- **Automated CI/CD ([.github/workflows/deploy-aws.yml](.github/workflows/deploy-aws.yml)):** `client/**` changes run lint + Vite build + S3 hashed-asset sync + CloudFront `/*` invalidation; backend/`Dockerfile` changes verify `dotnet build -c Release` before rebuilding the ARM64 container (**[Dockerfile](Dockerfile)**) on EC2 via **AWS SSM**.
- **Environment Template:** see **[.env.production.example](.env.production.example)** for all runtime variables (Neon PostgreSQL, TMDB, OMDb, Cloudinary, SMTP/Brevo, and `McpAuth`).
- **AI-Native Codebase Index ([AGENTS.md](AGENTS.md)):** root architecture map, fast file-routing table, dual-provider migration commands, and security invariants auto-loaded by modern AI coding agents (Antigravity, Claude Code, Cursor, Codex).

---

<div align="center">
  <sub>Media metadata provided by <a href="https://www.themoviedb.org/">TMDB</a>, <a href="https://www.wikipedia.org/">Wikipedia</a>, <a href="https://www.tvmaze.com/">TVMaze</a>, <a href="https://www.omdbapi.com/">OMDb</a>, and attributed public RSS feeds. This product uses the TMDB API but is not endorsed or certified by TMDB.</sub>
</div>
