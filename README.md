# Search Engine

> **v1.0.0** — First stable release. Full-stack personal search platform with federated web, image, video, and news search, keyboard shortcuts, local search history, knowledge panels, and a production-ready Docker deployment.

A personal search intelligence platform built for learning, portfolio development, and practical use. SearXNG provides federated external web search as infrastructure; all application logic, APIs, ranking, and user experience are custom-built.

---

## Product Vision

The goal is a production-minded personal search platform that demonstrates:

- Full-stack engineering (Next.js + Node.js + TypeScript)
- REST API design and backend architecture
- Database modelling (PostgreSQL)
- Information retrieval algorithms (TF-IDF, BM25, inverted indexes)
- Search infrastructure integration and orchestration
- Caching strategy (Redis)
- Containerization and deployment (Docker, Cloudflare Tunnel)
- Security, performance monitoring, and automated testing

---

## Current Architecture

```
Browser (Next.js frontend, port 3000)
  |
  v
Node.js / Express API (port 3001)   <-- apps/api/
  |
  v
SearXNG (Docker container, port 8080)
  |
  v
External Search Providers (Google, DuckDuckGo, Bing, etc.)
```

### Docker Compose (all services)

```
docker-compose.yml
├── searxng     — SearXNG federated search (port 8080)
└── api         — Express API (port 3001), connects to searxng via search-net
```

Both services share the `search-net` bridge network. The API uses `SEARXNG_INTERNAL_URL=http://searxng:8080` for internal routing.

### Deployment (Render)

`render.yaml` defines two web services:
- `search-engine-api` — Node.js, free tier, `apps/api/`
- `search-engine-web` — Node.js, free tier, `apps/web/`

**Note:** SearXNG requires a Docker service (Render paid plan). On the free tier, point `SEARXNG_INTERNAL_URL` at an externally-hosted SearXNG instance (Fly.io, Railway, or VPS). See `render.yaml` comments.

---

## Technology Stack

| Component | Technology | Status |
|-----------|-----------|--------|
| External search | SearXNG | Implemented |
| Containerization | Docker Compose (searxng + api) | **Implemented** |
| Backend API | Node.js, Express 5, TypeScript | **Implemented** |
| Input validation | Zod 4 | **Implemented** |
| Security headers | helmet | **Implemented** |
| Compression | compression (gzip) | **Implemented** |
| Rate limiting | express-rate-limit | **Implemented** |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4 | **Implemented** |
| Deployment config | render.yaml (Render IaC) | **Implemented** |
| Database | PostgreSQL | Planned |
| Cache | Redis | Planned |
| Reverse proxy | Nginx or Caddy | Planned |
| Tunnel | Cloudflare Tunnel | Planned |

---

## Repository Structure

```
Search-Engine/
├── apps/
│   ├── api/                         # Node.js / Express backend
│   │   ├── src/
│   │   │   ├── config.ts            # Centralised configuration
│   │   │   ├── app.ts               # Express app (no server.listen)
│   │   │   ├── index.ts             # Server entry point
│   │   │   ├── routes/              # HTTP route handlers
│   │   │   ├── providers/           # SearchProvider interface + SearXNGAdapter
│   │   │   ├── services/            # Search orchestration
│   │   │   ├── middleware/          # Validation and error handling
│   │   │   └── types/               # TypeScript interfaces
│   │   ├── tests/                   # Vitest + Supertest + Nock (67 tests)
│   │   └── package.json
│   └── web/                         # Next.js 15 frontend
│       ├── app/                     # App Router pages and layouts
│       │   ├── page.tsx             # Homepage
│       │   └── search/page.tsx      # Search results page
│       ├── components/
│       │   ├── search/              # SearchBar, CategoryTabs, SearchFilters
│       │   └── results/             # ResultCard, NewsCard, VideoCard, ImageResults, InfoBox, Pagination
│       ├── hooks/                   # useSuggestions, useSearchHistory
│       ├── lib/                     # API client, utils
│       ├── types/                   # Frontend type definitions
│       ├── tests/                   # Vitest + RTL (58 tests)
│       └── package.json
├── infra/
│   └── searxng/
│       └── config/
│           └── settings.yml         # SearXNG instance configuration
├── docker-compose.yml               # Container orchestration (searxng + api)
├── render.yaml                      # Render IaC — deploy api + web services
├── .env                             # Local secrets (git-ignored)
├── .env.example                     # Root env variable template
├── .gitignore
└── README.md
```

---

## Prerequisites

- [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/) installed and running
- Node.js 18 or later
- Git
- Windows PowerShell or Windows Terminal

---

## Windows Setup

### Option A — Docker Compose (SearXNG + API together)

Runs SearXNG and the Express API in containers. Frontend still runs locally with hot reload.

```powershell
# From the repository root — first time: set the secret
Copy-Item .env.example .env
# Edit .env and set SEARXNG_SECRET to any random string

# Start SearXNG + API
docker compose up -d --build

# Verify both services are healthy
docker compose ps
```

Then start the frontend:
```powershell
cd apps/web
npm install
Copy-Item .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3001
npm run dev
```

**SearXNG:** http://localhost:8080  
**API:** http://localhost:3001  
**Frontend:** http://localhost:3000

### Option B — All services locally (development)

#### Step 1 — Start SearXNG only

```powershell
docker compose up searxng -d
```

#### Step 2 — Start the backend API

```powershell
cd apps/api

# First time only
npm install
Copy-Item .env.example .env
# SEARXNG_INTERNAL_URL=http://localhost:8080  (default, matches local SearXNG)

# Start development server (hot reload)
npm run dev
```

**API base URL:** http://localhost:3001

#### Step 3 — Start the frontend

```powershell
cd apps/web

# First time only
npm install
Copy-Item .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:3001

# Start development server
npm run dev
```

**Frontend URL:** http://localhost:3000

---

## Environment Variables

### Root `.env` (SearXNG secret)

| Variable | Required | Description |
|---|---|---|
| `SEARXNG_SECRET` | Yes | SearXNG session secret key |

### `apps/api/.env` (backend API)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | API server port |
| `NODE_ENV` | `development` | Environment |
| `SEARXNG_INTERNAL_URL` | `http://localhost:8080` | SearXNG address (use `http://searxng:8080` in Docker) |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed CORS origin |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window (15 min) |
| `RATE_LIMIT_MAX` | `100` | Requests per window per IP |
| `SEARXNG_TIMEOUT_MS` | `10000` | SearXNG request timeout (ms) |

### `apps/web/.env.local` (frontend)

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Backend API base URL (sent to browser) |
| `API_URL` | *(unset)* | Server-side-only API URL for Server Components (Docker: `http://api:3001`; leave unset in local dev) |

---

## API Endpoints

### `GET /api/health`

Returns API and SearXNG health status.

```json
{
  "status": "ok",
  "searxng": "reachable",
  "latency_ms": 42,
  "version": "1.0.0"
}
```

### `GET /api/search`

| Parameter | Required | Default | Validation |
|---|---|---|---|
| `q` | Yes | — | 1–500 chars |
| `page` | No | `1` | 1–50 |
| `category` | No | `general` | `general`, `images`, `videos`, `news`, `map`, `science` |
| `safe` | No | `1` | `0`, `1`, `2` |
| `time_range` | No | *(any)* | `day`, `week`, `month`, `year` |

```json
{
  "query": "typescript",
  "page": 1,
  "category": "general",
  "results": [
    {
      "title": "TypeScript: JavaScript With Syntax For Types.",
      "url": "https://www.typescriptlang.org/",
      "content": "TypeScript is...",
      "engine": "duckduckgo",
      "score": 0.95,
      "category": "general",
      "published_date": null,
      "img_src": null,
      "thumbnail_src": null,
      "thumbnail": null,
      "duration": null
    }
  ],
  "suggestions": ["typescript tutorial"],
  "answers": [],
  "infoboxes": [],
  "source": "searxng",
  "cached": false
}
```

### `GET /api/suggestions`

| Parameter | Required |
|---|---|
| `q` | Yes |

```json
{
  "query": "typesc",
  "suggestions": ["typescript", "typescript tutorial"]
}
```

### Error responses

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Query cannot be empty or whitespace only",
  "status": 400
}
```

| HTTP Status | Error Code | Cause |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid or missing request parameters |
| 503 | `SEARCH_PROVIDER_UNAVAILABLE` | SearXNG unreachable |
| 503 | `SEARCH_PROVIDER_TIMEOUT` | SearXNG timed out |
| 503 | `SEARCH_PROVIDER_ERROR` | SearXNG returned 5xx |
| 404 | `NOT_FOUND` | Unknown route |
| 429 | `TOO_MANY_REQUESTS` | Rate limit exceeded |

---

## SearXNG

| Action | Command |
|--------|---------|
| Start | `docker compose up -d` |
| Stop | `docker compose down` |
| Logs | `docker compose logs -f` |
| Restart | `docker compose restart searxng` |

**JSON API test:** http://localhost:8080/search?q=test&format=json

---

## Running Tests

### Backend

```powershell
cd apps/api

# Run all tests (67 tests: search, suggestions, health, validation, adapter, security/CORS, images, videos, time_range)
npm test

# Watch mode
npm run test:watch

# Type checking
npm run typecheck

# Production build
npm run build

# Production dependency audit
npm audit --omit=dev
```

### Frontend

```powershell
cd apps/web

# Run all tests (58 tests: API client, hooks, components, gallery, history, filters)
npm test

# Type checking
npm run typecheck

# Production build
npm run build
```

---

## Search Features

### Categories

| Category | Description |
|---|---|
| `general` | Web pages (default) |
| `images` | Image gallery with thumbnails (masonry layout, fallback on broken images) |
| `videos` | Video results with thumbnails and duration |
| `news` | News articles with publication date |
| `map` | Map / location results |
| `science` | Academic and scientific results |

### Filters (URL-driven, shareable)

- **Time range** — `day`, `week`, `month`, `year`, or any time (default). Passed as `?time_range=` in the URL.
- **Safe search** — toggle between Safe On (`safe=1`) and Safe Off (`safe=0`). Defaults to on.

### Search History

- Stored in `localStorage` only — never sent to the server or any third party.
- Last 20 searches, deduplicated. Shown in the autocomplete dropdown when the query is empty.
- Cleared per-browser. No server-side collection.

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `/` or `Ctrl+K` | Focus the search input from anywhere |
| `Escape` | Close suggestions / clear focus |
| `↑ / ↓` | Navigate suggestion list |
| `Enter` | Submit selected suggestion |

### Infoboxes

When SearXNG returns structured knowledge panel data (Wikipedia summaries, entity facts), it is displayed above search results with attributes, related links, and an optional image.

### Advanced Operators

SearXNG supports standard operators natively — they are passed through unchanged:

| Operator | Example |
|----------|---------|
| Exact phrase | `"search engine"` |
| Exclude term | `-ads` |
| Site restrict | `site:example.com` |
| File type | `filetype:pdf` |
| Wildcard | `type* script` |

---

## Troubleshooting

**SearXNG container fails to start**
```powershell
docker compose logs searxng
```

**Port 8080 already in use**
```powershell
netstat -aon | findstr :8080
```

**API cannot reach SearXNG**

Ensure SearXNG is running and `SEARXNG_INTERNAL_URL` matches its address. If the API runs inside Docker, set `SEARXNG_INTERNAL_URL=http://searxng:8080`.

**Frontend cannot reach the backend**

Ensure the backend is running on port 3001 and `NEXT_PUBLIC_API_URL=http://localhost:3001` is set in `apps/web/.env.local`.

---

## Privacy

- **Search history is local-only.** Queries are stored in `localStorage` in your browser. They are never sent to the API, to SearXNG, or to any third party.
- **No analytics.** No tracking scripts, cookies, or beacons are included in the frontend.
- **No server-side query logging.** The API proxies queries to SearXNG and returns results; it does not persist queries or results anywhere.
- **SearXNG is self-hosted.** All federated search requests go through your own SearXNG instance. No query data is sent to Anthropic, Google, or any external analytics service.

---

## Security Considerations

- SearXNG is bound to `127.0.0.1:8080` — not accessible from the network.
- The backend proxies all SearXNG calls; the frontend never contacts SearXNG directly.
- Input is validated and sanitised with Zod 4 before reaching any provider.
- Error responses never include stack traces, internal URLs, or secrets.
- Rate limiting is applied to all `/api` routes.
- CORS restricts cross-origin requests to `FRONTEND_URL` only.
- `NEXT_PUBLIC_API_URL` is a public environment variable — do not store secrets in it.
- `API_URL` is server-side only and never sent to the browser — safe for private networking.
- Graceful shutdown (SIGTERM/SIGINT) drains in-flight requests before exiting.
- Production env validation: missing required vars cause `process.exit(1)` at startup, not at request time.

---

## Development Milestones

| # | Milestone | Status |
|---|-----------|--------|
| 0 | Secure repository foundation & SearXNG infrastructure | **Complete** |
| 1 | Node.js / Express / TypeScript backend API | **Complete** |
| 2 | Next.js search frontend | **Complete** |
| 3 | Production hardening, Dockerfiles, Render deployment | **Complete** |
| 4 | Search intelligence (images, videos, filters, history, infoboxes, shortcuts) | **Complete** |
| 5 | Audit, optimize, and prepare for first stable public release (v1.0.0) | **Complete** |
| 6 | PostgreSQL — search history & schema | Planned |
| 7 | Redis query caching | Planned |
| 8 | Authentication & user accounts | Planned |
| 9 | Custom BM25 ranking | Planned |
| 10 | Document ingestion & inverted index search | Planned |

---

## Known Limitations

- `cached: false` is always returned until Redis is introduced in a future milestone.
- Image thumbnails depend on SearXNG engine availability — not all engines return `img_src`/`thumbnail_src`. When unavailable, a placeholder is shown with a note.
- Video thumbnails depend on SearXNG engine availability — YouTube results typically include thumbnails; other engines may not.
- The `map` and `science` categories depend on SearXNG engine availability and may return limited results.
- Pagination shows only Prev/Next — the backend does not return a total result count.
- `searxng/searxng:latest` is unpinned. Pin to a specific tag in production.
- **Frontend dependency vulnerability**: `apps/web` has 2 prod vulnerabilities (1 high, 1 moderate) in PostCSS bundled inside Next.js (versions 9.3.4-canary.0 through 16.3.0). The only available `npm audit fix` requires upgrading to Next.js 16 canary, which is a breaking change. No code-level mitigation exists in Next.js 15. Track the Next.js stable release for the fix.

---

## License

Personal project. Not licensed for redistribution.
