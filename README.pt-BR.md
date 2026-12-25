<div align="center">

# SeriesTracker

**Aplicação full-stack de acompanhamento de séries e filmes em .NET 10, React 19, PostgreSQL e AWS CloudFront/EC2.**

[![Demo ao Vivo](https://img.shields.io/badge/Demo_ao_Vivo-CloudFront_HTTPS-e11d48?style=for-the-badge)](https://d22eqzviw4o3jc.cloudfront.net)
[![Deploy to AWS](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml/badge.svg)](https://github.com/guilhermesemensatto/series-tracker/actions/workflows/deploy-aws.yml)
![.NET 10](https://img.shields.io/badge/.NET-10_LTS-512BD4?style=flat-square)
![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon_Serverless-00E599?style=flat-square&logoColor=black)

[English](README.md) · **Português (PT-BR)**

</div>

---

## Por que criei o SeriesTracker

Acompanhar várias séries ao mesmo tempo transforma o que deveria ser lazer em ruído mental — tentando lembrar quando sai o próximo episódio, se uma temporada já acabou ou o que aconteceu antes da última pausa.

O **SeriesTracker** nasceu de uma dor pessoal para tirar esse peso da cabeça: reunir em um só lugar as séries em andamento e já concluídas, acompanhar datas de estreia e finais de temporada de relance e organizar suas ideias antes do próximo lançamento. Com o uso real no dia a dia, o projeto evoluiu para uma plataforma completa em produção:

- **Radar de Lançamentos & Organização:** biblioteca unificada de séries e filmes com progresso em tempo real, painel lateral de próximos episódios, acompanhamento de séries finalizadas e filtros rápidos — tudo o que um fã precisa de relance.
- **Raio-X de Episódio & Histórico Fiel:** enriquecimento sob demanda no BFF (**TMDB** + **Wikidata/Wikipédia** com enredo completo e escudo anti-spoiler + **OMDb/IMDb** opcional, com cache de 24h) combinado a 4 modos de data retroativa (*Agora*, *Data de lançamento original*, *Personalizada* ou *No passado — fora da linha do tempo*), para marcar temporadas antigas sem distorcer suas estatísticas.
- **Anotações & Comunidade em 3 Níveis:** notas pessoais ou públicas por **Série**, **Temporada** e **Episódio**, com desfoque anti-spoiler, curtidas e `@handle` anônimo gerado automaticamente — organizando suas ideias e conectando fãs com privacidade.
- **Arquitetura Real na AWS (\$0/mês no Free Tier):** front-end React 19 no S3 privado + API `.NET 10` em Docker ARM64 (`t4g.micro`) atrás de uma única distribuição CloudFront com proxy *same-origin* `/api/*` e banco Neon Serverless PostgreSQL.

> **Aplicação no ar:** https://d22eqzviw4o3jc.cloudfront.net · **Healthcheck:** https://d22eqzviw4o3jc.cloudfront.net/api/health  
> Você pode criar uma conta gratuitamente direto no site (o `@handle` anônimo é gerado automaticamente).

---

## Interface & Principais Fluxos

![Dashboard do SeriesTracker — Tema Cinema Atelier Dark](docs/screenshots/dashboard-dark.png)

<table>
  <tr>
    <td width="50%">
      <strong>Detalhes da Obra & Datas Retroativas</strong><br/>
      <img src="docs/screenshots/show-details.png" alt="Tela de detalhes da série com controle de temporadas e datas retroativas" />
    </td>
    <td width="50%">
      <strong>Raio-X do Episódio (TMDB + Wikipédia + IMDb)</strong><br/>
      <img src="docs/screenshots/episode-xray.png" alt="Drawer de Raio-X do episódio Ozymandias com fotos e resumo completo da Wikipédia" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Estatísticas & Histórico — Paleta Aurora Studio (Apache ECharts)</strong><br/>
      <img src="docs/screenshots/analytics-echarts.png" alt="Página de estatísticas na paleta Aurora Studio Dark com Small Multiples em Apache ECharts" />
    </td>
    <td width="50%">
      <strong>Tema Claro Dual-Cue & Idiomas (PT-BR / EN)</strong><br/>
      <img src="docs/screenshots/dashboard-light.png" alt="Dashboard no tema claro Cinema Atelier com calibração Dual-Cue" />
    </td>
  </tr>
</table>

---

## Arquitetura em Produção

```mermaid
flowchart LR
    User["Navegador (Desktop / Mobile)"] --> CF["Amazon CloudFront\n(HTTPS · 1 TB/mês Always Free)"]
    CF -->|"/* (SPA + 403 -> /index.html)"| S3["Amazon S3\n(Bucket privado via OAC · React 19 + Vite 8)"]
    CF -->|"/api/* (Proxy Same-Origin · AllViewer)"| EC2["AWS EC2 t4g.micro (ARM64)\nDocker .NET 10 LTS API (:8080)"]
    EC2 --> Neon["Neon Serverless PostgreSQL\n(EF Core 10 · DataProtectionKeys)"]
    EC2 --> Ext["Provedores Externos\nTMDB · Wikidata/Wikipédia · TVMaze · OMDb · Cloudinary"]
    GH["GitHub Actions\n(Push na main)"] -->|"S3 sync + invalidação"| S3
    GH -->|"Validação build + AWS SSM\n(sem porta SSH aberta)"| EC2
```

---

## Decisões de Engenharia & Trade-offs

| Decisão | Motivação | Trade-off / Evolução futura |
| :--- | :--- | :--- |
| **Proxy *same-origin* `/api/*` no CloudFront** | Mantém os cookies de autenticação do ASP.NET Identity estritamente **first-party** (`HttpOnly; SameSite=Lax; Secure`), evitando risco de XSS com JWT em `localStorage` e bloqueios de cookies *third-party* no Safari. | Usa resposta personalizada apenas para `403 -> /index.html` no S3 privado (sem sobrescrever `404`), preservando erros `404` reais em JSON da API. |
| **`DataProtectionKeys` persistidas no PostgreSQL** | Salva as chaves de criptografia de cookie no banco (`IDataProtectionKeyContext`) para que usuários não sejam deslogados a cada deploy ou reinício do container. | Em escala corporativa, criptografar as chaves em repouso com certificado ou AWS KMS é um ajuste pontual. |
| **Deploy via AWS SSM (sem SSH aberto)** | O GitHub Actions valida `dotnet build -c Release` antes de tocar na produção e envia o rebuild via `aws ssm send-command`, mantendo a porta `22` fechada. | Reinício in-place leva ~30–60s; zero-downtime blue/green exigiria ALB ou segunda instância. |
| **Cache 24h no BFF + Raio-X sob demanda** | Evita consultas em lote ao abrir uma série e protege cotas externas (ex.: OMDb 1.000 req/dia), armazenando cada `(série, temporada, episódio, idioma)` em cache. | `IMemoryCache` atende perfeitamente 1 instância; ao escalar horizontalmente, troca-se para Redis distribuído (`IDistributedCache` / Upstash). |
| **Suporte dual (`SQLite` local + `PostgreSQL` prod)** | Desenvolvimento offline sem fricção com SQLite (`AppDbContext`), migrations dedicadas para PostgreSQL (`AppDbContextPostgres`) no Neon e suporte nativo a URI `postgresql://`. | Exige gerar migrations para ambos os contextos quando o modelo de dados mudar. |
| **Stack 100% OSS gratuita e sem CVEs** | `AutoMapper` foi removido (licença paga na v15+ e CVE `NU1903` na `<=14`) em favor de projeções LINQ diretas; `MediatR` fixado na `12.5.0` (Apache-2.0); stack atualizada para `.NET 10 LTS`, `React 19.3`, `Vite 8.4` e `MUI 9.6`. | Próximos marcos planejados: suíte de testes automatizados (xUnit + Playwright) no CI, envio transacional via Brevo/Resend e domínio customizado no CloudFront. |

---

## Stack Tecnológica

| Camada | Tecnologias | Papel |
| :--- | :--- | :--- |
| **Backend** | `.NET 10 LTS`, ASP.NET Core Identity, EF Core 10, MediatR `12.5` (CQRS), FluentValidation `12` | Clean Architecture (`API`, `Application`, `Domain`, `Infrastructure`, `Persistence`), rate limiting nativo e `/api/health` |
| **Banco de Dados** | PostgreSQL (`Npgsql 10` no Neon Serverless) · SQLite (dev local) | Rastreamento relacional, datas normalizadas em UTC e persistência de chaves `DataProtection` |
| **Front-end** | React `19.3`, TypeScript `6`, Vite `8.4` (Rolldown), MUI `9.6`, React Router `8.5`, TanStack Query `5`, Apache ECharts `6`, Lucide | Design System em tokens (`Cinema Atelier` & `Aurora Studio` × Dark/Light calibradas para monitores VA/TN e IPS), `BrandLogo` vetorial, i18n PT-BR/EN e números tabulares |
| **Cloud & CI/CD** | AWS CloudFront, S3 (OAC), EC2 `t4g.micro` (ARM64), Docker Alpine, AWS SSM, GitHub Actions | Infraestrutura em produção a \$0/mês com deploy seletivo por pasta |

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

### 2. Iniciar a API `.NET 10` (aplica migrations e seed local no SQLite em `Development`)
```bash
cd API
dotnet run --launch-profile https
```
A API escuta em `https://localhost:5001` (`GET /api/health`).

### 3. Iniciar o front-end React + Vite
```bash
cd client
npm ci
npm run dev
```
Acesse em `https://localhost:3000` (o Vite faz proxy de `/api/*` para `https://localhost:5001`, replicando produção).

> **Usuário demo local (apenas em `Development` — desativado em Produção):** `bob@test.com` / `Pa$$w0rd`.

---

## Deploy em Nuvem & CI/CD

O deploy em produção é 100% automatizado via **[.github/workflows/deploy-aws.yml](.github/workflows/deploy-aws.yml)** a cada push na `main`:
- **CI/CD seletivo por pasta:** alterações em `client/**` disparam build Vite + sync com cache imutável no S3 + invalidação do CloudFront (`/*`); alterações de backend/`Dockerfile` validam `dotnet build -c Release` antes de reconstruir a imagem multi-stage ARM64 (**[Dockerfile](Dockerfile)**) na EC2 via **AWS SSM** (sem porta SSH aberta).
- **Modelo de variáveis:** consulte **[.env.production.example](.env.production.example)** para todas as variáveis de ambiente de produção (PostgreSQL, TMDB, OMDb opcional, Cloudinary e SMTP/Brevo).

---

<div align="center">
  <sub>Metadados de mídia fornecidos por <a href="https://www.themoviedb.org/">TMDB</a>, <a href="https://www.wikipedia.org/">Wikipedia</a>, <a href="https://www.tvmaze.com/">TVMaze</a> e <a href="https://www.omdbapi.com/">OMDb</a>. Este produto utiliza a API do TMDB, mas não é endossado ou certificado pelo TMDB.</sub>
</div>
