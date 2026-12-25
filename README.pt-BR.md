<div align="center">

# SeriesTracker

**Aplicação full-stack de acompanhamento de séries e filmes com Remote MCP Server (OAuth 2.1), construída em .NET 10, React 19, PostgreSQL e AWS CloudFront/EC2 (\$0/mês no Free Tier).**

[![Demo ao Vivo](https://img.shields.io/badge/Demo_ao_Vivo-CloudFront_HTTPS-e11d48?style=for-the-badge)](https://d22eqzviw4o3jc.cloudfront.net)
[![AI & MCP Showcase](https://img.shields.io/badge/MCP_Server-15_Tools_%C2%B7_OAuth_2.1-0d9488?style=for-the-badge)](https://d22eqzviw4o3jc.cloudfront.net/ai)
[![Deploy to AWS](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml/badge.svg)](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml)
![.NET 10](https://img.shields.io/badge/.NET-10_LTS-512BD4?style=flat-square)
![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon_Serverless-00E599?style=flat-square&logoColor=black)

[English](README.md) · **Português (PT-BR)**

</div>

---

## Por que criei o SeriesTracker

Acompanhar várias séries ao mesmo tempo transforma o que deveria ser lazer em ruído mental — tentando lembrar quando sai o próximo episódio, se uma temporada renovada já tem data ou o que aconteceu antes da última pausa.

O **SeriesTracker** nasceu de uma dor pessoal para tirar esse peso da cabeça e evoluiu para uma plataforma resiliente e pronta para IA em produção, rodando a **\$0/mês** na AWS:

- **Radar em 3 Horizontes & Continue Assistindo:** acompanha datas exatas de estreia (sincronização cruzada **TMDB + TVMaze**), séries **Confirmadas & Em Produção** aguardando data oficial e séries finalizadas — somados à faixa **Continue Assistindo** com check-in em 1 clique.
- **Hub `Explorar` & Notícias RSS Legais (`/explore`):** motor *"Você Deve Gostar"* calibrado pelos seus favoritos, notas `>= 4★` e gênero exato por título; vitrine *Em Alta* (`Hoje / Esta Semana`) pré-aquecida em banco; e *Notícias & Renovações* via RSS público com prioridade para as suas séries, atribuição integral aos veículos e **Bulkhead UI**.
- **Remote MCP Server para Assistentes de IA (`/api/mcp` · `/ai`):** servidor **Model Context Protocol** *stateless* em `.NET 10` com **15 tools** autenticadas via **OAuth 2.1 + PKCE + Dynamic Client Registration** e Personal Access Tokens — permitindo que **Claude, ChatGPT, Antigravity ou Cursor** consultem sua biblioteca, recomendem o que assistir hoje, marquem episódios/temporadas e salvem anotações com segurança.
- **Raio-X de Episódio, Histórico Fiel & Anotações em 3 Níveis:** agregador sob demanda (**TMDB** + **Wikidata/Wikipédia** com escudo anti-spoiler + **OMDb/IMDb** opcional), 4 modos de data retroativa para maratonas antigas nunca distorcerem suas estatísticas e notas privadas ou públicas anônimas (`@handle`) por **Série**, **Temporada** e **Episódio**.
- **3 Landing Pages em Rotação A/B/n Silenciosa & 3 Telas de Auth:** três variantes de scrollytelling (`Motion`, `GSAP ScrollTrigger` e `Playground Interativo`) com vitrine dinâmica `3+3` do TMDB, simulador interativo de IA/MCP e 3 layouts cinematográficos de login/cadastro.

> **Aplicação no ar:** https://d22eqzviw4o3jc.cloudfront.net · **Playground Público MCP:** https://d22eqzviw4o3jc.cloudfront.net/ai · **Healthcheck:** https://d22eqzviw4o3jc.cloudfront.net/api/health  
> **Teste as variantes rotativas diretamente:** Landing [`?variant=a`](https://d22eqzviw4o3jc.cloudfront.net/?variant=a) · [`?variant=b`](https://d22eqzviw4o3jc.cloudfront.net/?variant=b) · [`?variant=c`](https://d22eqzviw4o3jc.cloudfront.net/?variant=c) | Auth [`?authVariant=1`](https://d22eqzviw4o3jc.cloudfront.net/login?authVariant=1) · [`?authVariant=2`](https://d22eqzviw4o3jc.cloudfront.net/login?authVariant=2) · [`?authVariant=3`](https://d22eqzviw4o3jc.cloudfront.net/login?authVariant=3)

---

## Interface & Principais Fluxos

![Dashboard do SeriesTracker — Radar em 3 Horizontes & Continue Assistindo (Cinema Atelier Dark)](docs/screenshots/dashboard-dark.png)

<table>
  <tr>
    <td width="50%">
      <strong>3 Landing Pages Scrollytelling Rotativas (<code>/?variant=a|b|c</code>)</strong><br/>
      <img src="docs/screenshots/landing-scrollytelling.png" alt="Landing page scrollytelling com vitrine dinâmica 3+3 do TMDB e acesso ao AI Assistants" />
    </td>
    <td width="50%">
      <strong>Remote MCP Server & Simulador Interativo de IA (<code>/ai</code>)</strong><br/>
      <img src="docs/screenshots/ai-mcp-showcase.png" alt="Página pública de Assistentes de IA com endpoint MCP, simulador ao vivo e catálogo de 15 tools" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Hub Explorar: Você Deve Gostar, Em Alta & Notícias RSS (<code>/explore</code>)</strong><br/>
      <img src="docs/screenshots/explore-hub.png" alt="Página Explorar com recomendações personalizadas, motivos transparentes e títulos em alta" />
    </td>
    <td width="50%">
      <strong>Raio-X do Episódio (TMDB + Wikipédia + OMDb/IMDb)</strong><br/>
      <img src="docs/screenshots/episode-xray.png" alt="Drawer de Raio-X do episódio Ozymandias com fotos e resumo completo da Wikipédia" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Estatísticas & Histórico — Aurora Studio (Apache ECharts 6)</strong><br/>
      <img src="docs/screenshots/analytics-echarts.png" alt="Página de estatísticas na paleta Aurora Studio Dark com Small Multiples em Apache ECharts" />
    </td>
    <td width="50%">
      <strong>Tema Claro Dual-Cue & Idiomas (PT-BR / EN)</strong><br/>
      <img src="docs/screenshots/dashboard-light.png" alt="Dashboard no tema claro Cinema Atelier com calibração Dual-Cue e radar em 3 horizontes" />
    </td>
  </tr>
</table>

<details>
<summary><strong>Mais telas:</strong> Login Poster Wall Animado (<code>/login?authVariant=3</code>) & Detalhes da Série com Datas Retroativas</summary>
<br/>
<table>
  <tr>
    <td width="50%">
      <strong>Auth Cinematográfico Poster Wall (<code>?authVariant=3</code>)</strong><br/>
      <img src="docs/screenshots/auth-poster-wall.png" alt="Modal de login em vidro sobre parede contínua e animada de pôsteres TMDB" />
    </td>
    <td width="50%">
      <strong>Detalhes da Obra & 4 Modos de Data Retroativa</strong><br/>
      <img src="docs/screenshots/show-details.png" alt="Tela de detalhes da série com controle de temporadas, anotações e datas retroativas" />
    </td>
  </tr>
</table>
</details>

---

## Assistentes de IA & Remote MCP Server (`/api/mcp`)

O SeriesTracker embute um **servidor MCP remoto *stateless* (Streamable HTTP)** (`ModelContextProtocol.AspNetCore 2.5`) direto na API `.NET 10`. Clientes compatíveis (**Antigravity, Claude, ChatGPT, Mistral Vibe, Cursor/VS Code**) conectam via **OAuth 2.1 + PKCE (S256) + Dynamic Client Registration** (`RFC 9728 / 8414 / 7591`) ou **Personal Access Tokens** (`st_mcp_`), com rate limiting dedicado de `60 req/min`.

### O que você pode pedir ao seu Assistente de IA

| Comando em Linguagem Natural | Fluxo de Tools MCP Executado |
| :--- | :--- |
| *"Dia longo — o que devo assistir hoje à noite das séries que já comecei, e o que sai essa semana?"* | `get_up_next` |
| *"Adicione The Bear na minha biblioteca e marque tudo até S02E05 como assistido no passado para não distorcer meu streak."* | `search_catalog` → `add_to_library` → `mark_episodes_up_to(dateMode="unknownPast")` |
| *"Quantas horas já assisti, quais meus gêneros favoritos e que série nova combina comigo?"* | `get_watch_stats` → `get_recommendations` |
| *"Salve uma anotação privada com aviso de spoiler em Breaking Bad S05E14 e dê nota 5 estrelas."* | `add_show_note(isPublic=false, containsSpoilers=true)` → `rate_or_favorite_show` |

### 15 Tools com Escopos Granulares & Guardrails de Segurança

| Categoria | Escopo | Tools |
| :--- | :--- | :--- |
| **Biblioteca, Agenda & Métricas (4)** | `mcp:read` | `get_my_library`, `get_up_next`, `get_show_progress`, `get_watch_stats` |
| **Catálogo, Descoberta & Notas (4)** | `mcp:read` | `search_catalog`, `get_trending`, `get_recommendations`, `get_show_notes` |
| **Escritas Seguras e Idempotentes (7)** | `mcp:write` | `add_to_library`, `mark_episode_watched`, `mark_season_watched`, `mark_episodes_up_to`, `update_show_status`, `rate_or_favorite_show`, `add_show_note` |

> **Guardrails Arquiteturais:** Todas as tools delegam para os mesmos handlers MediatR CQRS do app web com anotações MCP explícitas (`ReadOnly`, `Idempotent`, `Destructive=false`). **Ações destrutivas (`RemoveUserShow`) e dados pessoais sensíveis (e-mail, seguidores, tokens) são arquiteturalmente excluídos** do servidor MCP, e novas notas são privadas por padrão (`isPublic=false`). Teste o simulador sem precisar criar conta em https://d22eqzviw4o3jc.cloudfront.net/ai.

---

## Arquitetura em Produção

```mermaid
flowchart LR
    User["Navegador (Desktop / Mobile)"] --> CF["Amazon CloudFront\n(HTTPS · 1 TB/mês Always Free)"]
    AI["Assistentes de IA\n(Antigravity · Claude · ChatGPT · Cursor)"] -->|"OAuth 2.1 + PKCE / PAT\nStreamable HTTP (/api/mcp)"| CF
    CF -->|"/* (SPA + 403 -> /index.html)"| S3["Amazon S3\n(OAC Privado · React 19 + Vite 8)"]
    CF -->|"/api/* (Same-Origin · AllViewer)"| EC2["AWS EC2 t4g.micro (ARM64 · 512 MB)\nAPI .NET 10 · MCP Stateless · 4 Workers · Polly v8"]
    EC2 --> Neon["Neon Serverless PostgreSQL\n(EF Core 10 · DataProtectionKeys · Cache SWR · OAuth)"]
    EC2 --> Ext["Provedores Externos (HttpClients Resilientes)\nTMDB · TVMaze · Wikidata/Wikipédia · OMDb · RSS · Cloudinary"]
    GH["GitHub Actions\n(Push na main)"] -->|"S3 sync + invalidação /*"| S3
    GH -->|"Build Release + AWS SSM\n(sem porta SSH aberta)"| EC2
```

---

## Decisões de Engenharia & Trade-offs

| Decisão | Motivação | Trade-off / Evolução futura |
| :--- | :--- | :--- |
| **Proxy *same-origin* `/api/*` no CloudFront** | Mantém cookies do ASP.NET Identity estritamente **first-party** (`HttpOnly; SameSite=Lax; Secure`), evitando XSS com JWT em `localStorage` e bloqueios no Safari. | Usa resposta personalizada apenas para `403 -> /index.html` no S3 privado (sem sobrescrever `404`), preservando erros `404` reais em JSON da API. |
| **MCP Server *stateless* + OAuth 2.1 embutido** | Reutiliza os handlers MediatR, banco e container único para entregar integração remota completa com IAs (`/api/mcp` e `/api/.well-known/*`) a custo adicional zero. | Rotas com prefixo duplo funcionam de imediato sob `/api/*` no CloudFront, com suporte pronto para behaviors dedicados `/mcp*` e `/.well-known/*` no futuro. |
| **Polly v8 + 4 Workers + Cache SWR** | Desacopla a UX de instabilidades externas via `Microsoft.Extensions.Http.Resilience` (retry com jitter + circuit breaker), 4 workers `PeriodicTimer` (sync TMDB+TVMaze, pré-aquecimento Trending, RSS legal, limpeza OAuth), `CachedSnapshots` no banco e Bulkhead UI. | Lotes curtos (`<= 12` séries) e intervalos `>= 6h` mantêm o container abaixo de `512 MB` e permitem *scale-to-zero* no Neon; em escala multi-nó, migra-se o cache para Redis (`IDistributedCache`). |
| **`DataProtectionKeys` no banco + Dual DB** | Desenvolvimento offline imediato com SQLite (`AppDbContext`) + migrations fiéis para PostgreSQL (`AppDbContextPostgres`) no Neon, com chaves de cookies e assinatura MCP persistidas no banco entre deploys. | Alterações de schema exigem gerar migrations para ambos os contextos; em escala corporativa, criptografar as chaves em repouso com AWS KMS. |
| **Experimentos A/B/n silenciosos de Landing & Auth** | 3 landing pages scrollytelling com *lazy loading* (`Motion`, `GSAP ScrollTrigger`, `Playground Interativo`) e 3 layouts de Auth alternam silenciosamente via `localStorage` sem inflar o bundle inicial, alimentados pela API cacheada `3+3` do TMDB. | Overrides por URL (`?variant=a\|b\|c`, `?authVariant=1\|2\|3`) permitem inspecionar cada variante diretamente em demos e entrevistas. |
| **Deploy via AWS SSM (sem SSH) & 100% OSS** | GitHub Actions valida `dotnet build -c Release` e implanta via `aws ssm send-command` com porta `22` fechada. `AutoMapper` foi removido (licença paga/CVE) em favor de projeções LINQ; `MediatR` fixado na `12.5.0` (Apache-2.0). | Rebuild in-place leva ~30–60s; próximos marcos planejados: testes automatizados (xUnit + Playwright) no CI, e-mail transacional via Brevo/Resend e domínio próprio TLS. |

---

## Stack Tecnológica

| Camada | Tecnologias | Papel |
| :--- | :--- | :--- |
| **Backend & IA** | `.NET 10 LTS`, ASP.NET Core Identity, EF Core 10, MediatR `12.5` (CQRS), FluentValidation `12`, `Microsoft.Extensions.Http.Resilience` (Polly v8), `ModelContextProtocol.AspNetCore 2.5` | Clean Architecture em 5 camadas (`API`, `Application`, `Domain`, `Infrastructure`, `Persistence`), 4 background workers, Remote MCP Server + OAuth 2.1 e rate limiting nativo |
| **Banco de Dados** | PostgreSQL (`Npgsql 10` no Neon Serverless) · SQLite (dev local) | Rastreamento relacional, datas UTC, `DataProtectionKeys`, `CachedSnapshots` SWR, `NewsArticles` deduplicados via SHA-256 e entidades OAuth/PAT |
| **Front-end** | React `19.3`, TypeScript `6`, Vite `8.4` (Rolldown), MUI `9.6`, React Router `8.5`, TanStack Query `5`, Motion `15`, GSAP `3.15`, Apache ECharts `6`, Lucide | Design System Dual-Cue (`Cinema Atelier` & `Aurora Studio` × Dark/Light calibrado para VA/TN e IPS), Bulkhead UI, `BrandLogo` vetorial, i18n PT-BR/EN e números tabulares |
| **Cloud & CI/CD** | AWS CloudFront, S3 (OAC), EC2 `t4g.micro` (ARM64), Docker Alpine, AWS SSM, GitHub Actions | Produção a \$0/mês no Free Tier com deploy seletivo por pasta |

---

## Como Rodar Localmente

### Pré-requisitos
- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js 22+ ou 24+](https://nodejs.org/)
- Token gratuito da [TMDB API](https://www.themoviedb.org/settings/api) *(opcionais: [OMDb API Key](https://www.omdbapi.com/apikey.aspx) para notas do IMDb e [Cloudinary](https://cloudinary.com/) para avatares)*

### 1. Configurar segredos locais (fora do Git via `dotnet user-secrets`)
```bash
dotnet user-secrets set "TmdbSettings:ApiKey" "SEU_TOKEN_TMDB" --project API/API.csproj

# Opcionais (notas do IMDb e upload de avatares)
dotnet user-secrets set "OmdbSettings:ApiKey" "SUA_CHAVE_OMDB" --project API/API.csproj
dotnet user-secrets set "CloudinarySettings:CloudName" "SEU_CLOUD_NAME" --project API/API.csproj
dotnet user-secrets set "CloudinarySettings:ApiKey" "SUA_API_KEY" --project API/API.csproj
dotnet user-secrets set "CloudinarySettings:ApiSecret" "SEU_API_SECRET" --project API/API.csproj
```

### 2. Iniciar a API `.NET 10` (aplica migrations SQLite, seed local e inicia os workers)
```bash
cd API
dotnet run --launch-profile https
```
A API escuta em `https://localhost:5001` (`GET /api/health` · MCP em `/api/mcp`).

### 3. Iniciar o front-end React + Vite
```bash
cd client
npm ci
npm run dev
```
Acesse em `https://localhost:3000` (o Vite faz proxy de `/api/*`, `/mcp` e `/.well-known/*` para `https://localhost:5001`, replicando produção).

> **Usuário demo local (`Development` apenas — desativado em Produção):** `bob@test.com` / `Pa$$w0rd`.

---

## Deploy em Nuvem & Mapa AI-Native do Repositório

- **CI/CD Automatizado ([.github/workflows/deploy-aws.yml](.github/workflows/deploy-aws.yml)):** alterações em `client/**` rodam lint + build Vite + sync com cache imutável no S3 + invalidação `/*` no CloudFront; alterações em backend/`Dockerfile` validam `dotnet build -c Release` antes de reconstruir o container ARM64 (**[Dockerfile](Dockerfile)**) na EC2 via **AWS SSM**.
- **Modelo de Variáveis:** consulte **[.env.production.example](.env.production.example)** para todas as variáveis de produção (Neon PostgreSQL, TMDB, OMDb, Cloudinary, SMTP/Brevo e `McpAuth`).
- **Índice AI-Native ([AGENTS.md](AGENTS.md)):** mapa arquitetural, tabela de roteamento rápido de arquivos, comandos de migrations dual-provider e invariantes de segurança auto-carregados por agentes de código modernos (Antigravity, Claude Code, Cursor, Codex).

---

<div align="center">
  <sub>Metadados de mídia fornecidos por <a href="https://www.themoviedb.org/">TMDB</a>, <a href="https://www.wikipedia.org/">Wikipedia</a>, <a href="https://www.tvmaze.com/">TVMaze</a>, <a href="https://www.omdbapi.com/">OMDb</a> e feeds RSS públicos com atribuição integral. Este produto utiliza a API do TMDB, mas não é endossado ou certificado pelo TMDB.</sub>
</div>
