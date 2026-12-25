<div align="center">

# SeriesTracker

**Full-stack TV series & movie tracker built with .NET 10, React 19, PostgreSQL, and AWS CloudFront/EC2.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-CloudFront_HTTPS-e11d48?style=for-the-badge)](https://d22eqzviw4o3jc.cloudfront.net)
[![Deploy to AWS](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml/badge.svg)](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml)
![.NET 10](https://img.shields.io/badge/.NET-10_LTS-512BD4?style=flat-square)
![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon_Serverless-00E599?style=flat-square&logoColor=black)

**English** · [Português (PT-BR)](README.pt-BR.md)

</div>

---

## Why SeriesTracker Exists

Most media trackers force an inaccurate watch history (marking past seasons counts as "watched today", skewing analytics) and stop at one-line episode blurbs that fail to jog your memory months later.

**SeriesTracker** solves both problems in a single production application:
- **Honest retroactive tracking:** mark episodes or entire seasons with 4 watch-date modes (*Watched now*, *Original air date*, *Custom date*, or *Watched in the past — exclude from timeline*).
- **On-demand Episode X-Ray:** lazy BFF aggregation combining **TMDB** (credits, stills, trailers, external IDs), **Wikidata/Wikipedia** (full plot recap in EN/PT-BR with anti-spoiler shield), **TVMaze** fallback, and optional **OMDb (IMDb ratings)** — cached for 24h in-memory to protect third-party quotas.
- **Anonymous 3-level community notes:** public or private notes at **Series**, **Season**, and **Episode** scope with spoiler blur shields, likes, and auto-generated anonymous `@handles`.
- **Production-ready cloud architecture (\$0/month free tier):** React SPA on S3 + `.NET 10` Docker container on ARM64 EC2 (`t4g.micro`) behind a single CloudFront distribution with same-origin `/api/*` routing and Neon Serverless PostgreSQL.

> **Live App:** https://d22eqzviw4o3jc.cloudfront.net · **Healthcheck:** https://d22eqzviw4o3jc.cloudfront.net/api/health  
> You can create a free account directly on the live site (an anonymous `@handle` is generated automatically).

---

## Interface & Key Flows

![SeriesTracker Dashboard — Cinema Atelier Dark Theme](docs/screenshots/dashboard-dark.png)

<table>
  <tr>
    <td width="50%">
      <strong>Show Details & Retroactive Watch Dates</strong><br/>
      <img src="docs/screenshots/show-details.png" alt="Show Details view with season tracking and retroactive watch date controls" />
    </td>
    <td width="50%">
      <strong>Episode X-Ray (TMDB + Wikipedia + IMDb)</strong><br/>
      <img src="docs/screenshots/episode-xray.png" alt="Episode X-Ray Drawer showing Ozymandias stills and full Wikipedia plot recap" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Analytics & Watch History — Aurora Studio Palette (Apache ECharts)</strong><br/>
      <img src="docs/screenshots/analytics-echarts.png" alt="Statistics page in Aurora Studio Dark theme with modular Apache ECharts Small Multiples" />
    </td>
    <td width="50%">
      <strong>Dual-Cue Light Theme & Bilingual i18n (EN / PT-BR)</strong><br/>
      <img src="docs/screenshots/dashboard-light.png" alt="Dashboard in Cinema Atelier Light theme with Dual-Cue surface calibration" />
    </td>
  </tr>
</table>

---

## Production Architecture

```mermaid
flowchart LR
    User["Browser (Desktop / Mobile)"] --> CF["Amazon CloudFront\n(HTTPS · 1 TB/mo Always Free)"]
    CF -->|"/* (SPA + 403 -> /index.html)"| S3["Amazon S3\n(Private Bucket via OAC · React 19 + Vite 8)"]
    CF -->|"/api/* (Same-Origin Proxy · AllViewer)"| EC2["AWS EC2 t4g.micro (ARM64)\nDocker .NET 10 LTS API (:8080)"]
    EC2 --> Neon["Neon Serverless PostgreSQL\n(EF Core 10 · DataProtectionKeys)"]
    EC2 --> Ext["External Providers\nTMDB · Wikidata/Wikipedia · TVMaze · OMDb · Cloudinary"]
    GH["GitHub Actions\n(Push to main)"] -->|"S3 sync + invalidation"| S3
    GH -->|"Build check + AWS SSM\n(zero open SSH port)"| EC2
```

---

## Engineering Decisions & Trade-offs

| Decision | Why it was made | Trade-off / Future evolution |
| :--- | :--- | :--- |
| **Same-origin `/api/*` proxy in CloudFront** | Keeps ASP.NET Identity auth cookies strictly **first-party** (`HttpOnly; SameSite=Lax; Secure`), avoiding `localStorage` JWT XSS risks and Safari third-party cookie blocking. | Custom `403 -> /index.html` error page is used for S3 SPA fallback instead of overriding `404`, preserving real JSON `404` responses from `/api/*`. |
| **DB-persisted `DataProtectionKeys`** | Stores cookie encryption keys in PostgreSQL (`IDataProtectionKeyContext`) so user sessions survive container rebuilds and EC2 restarts. | For enterprise multi-tenant scale, encrypting the key ring at rest via certificate or AWS KMS is a one-line hardening extension. |
| **AWS SSM deployment (no SSH port)** | GitHub Actions deploys to EC2 via `aws ssm send-command` after verifying `dotnet build -c Release` on GitHub — allowing port `22` to stay completely closed. | Slight ~30–60s in-place container swap during deploys; zero-downtime blue/green would require an ALB or second compute instance. |
| **24h BFF cache + lazy Episode X-Ray** | External APIs (TMDB, Wikipedia, OMDb 1,000 req/day limit) are fetched only on explicit user click and cached per `(show, season, episode, lang)`. | Uses in-process `IMemoryCache` for single-node simplicity; multi-instance scaling would swap to distributed Redis (`IDistributedCache` / Upstash). |
| **Dual DB provider (`SQLite` + `PostgreSQL`)** | Zero-setup offline development with local SQLite (`AppDbContext`), isolated provider-accurate PostgreSQL migrations (`AppDbContextPostgres`) for Neon in production, and native `postgresql://` URI parsing. | Requires generating provider migrations for both contexts on schema changes. |
| **100% Free OSS dependencies (zero CVEs)** | Replaced `AutoMapper` (paid in v15+, CVE `NU1903` in `<=14`) with explicit LINQ projections, pinned `MediatR` to `12.5.0` (last Apache-2.0 release), and upgraded the full stack to `.NET 10 LTS`, `React 19.3`, `Vite 8.4`, and `MUI 9.6`. | Automated xUnit / Playwright test suites in CI are the next planned milestone alongside production transactional email (Brevo/Resend) and custom domain TLS. |

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Backend** | `.NET 10 LTS`, ASP.NET Core Identity, EF Core 10, MediatR `12.5` (CQRS), FluentValidation `12` | Clean Architecture (`API`, `Application`, `Domain`, `Infrastructure`, `Persistence`), rate limiting, healthchecks |
| **Database** | PostgreSQL (`Npgsql 10` on Neon Serverless) · SQLite (local dev) | Relational tracking, UTC-normalized timestamps, DB-backed DataProtection keys |
| **Frontend** | React `19.3`, TypeScript `6`, Vite `8.4` (Rolldown), MUI `9.6`, React Router `8.5`, TanStack Query `5`, Apache ECharts `6`, Lucide | Design-token theme system (`Cinema Atelier` & `Aurora Studio` × Dark/Light calibrated for VA/TN & IPS panels), custom vector `BrandLogo`, EN/PT-BR i18n, tabular numerals |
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

### 2. Start the .NET 10 API (auto-migrates & seeds local SQLite in `Development`)
```bash
cd API
dotnet run --launch-profile https
```
API listens on `https://localhost:5001` (`GET /api/health`).

### 3. Start the React + Vite frontend
```bash
cd client
npm ci
npm run dev
```
App opens at `https://localhost:3000` (Vite proxies `/api/*` to `https://localhost:5001`, mirroring production).

> **Local dev seeded account (Development only — disabled in Production):** `bob@test.com` / `Pa$$w0rd`.

---

## Cloud Deployment & CI/CD

Production deployment is fully automated via **[.github/workflows/deploy-aws.yml](.github/workflows/deploy-aws.yml)** on every push to `main`:
- **Path-aware CI/CD:** `client/**` changes trigger Vite build + S3 hashed-asset sync + CloudFront invalidation (`/*`); backend/Dockerfile changes verify `dotnet build -c Release` before rebuilding the multi-stage ARM64 container (**[Dockerfile](Dockerfile)**) on EC2 via **AWS SSM** (zero open SSH port).
- **Environment template:** see **[.env.production.example](.env.production.example)** for all required runtime variables (PostgreSQL, TMDB, optional OMDb, Cloudinary, SMTP/Brevo).

---

<div align="center">
  <sub>Media metadata provided by <a href="https://www.themoviedb.org/">TMDB</a>, <a href="https://www.wikipedia.org/">Wikipedia</a>, <a href="https://www.tvmaze.com/">TVMaze</a>, and <a href="https://www.omdbapi.com/">OMDb</a>. This product uses the TMDB API but is not endorsed or certified by TMDB.</sub>
</div>
