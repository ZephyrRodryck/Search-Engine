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

### Local development

```
Browser (Next.js, port 3000)
  |
  v
Express API (port 3001)  ←── apps/api/
  |
  v
SearXNG (Docker, 127.0.0.1:8080)
  |
  v
External Search Providers (DuckDuckGo, Bing, etc.)
```

SearXNG is bound to `127.0.0.1:8080` — not reachable from the network. No auth required locally.

### Production (Render)

```
Browser
  |
  v
Next.js (search-engine-web.onrender.com)
  |
  v
Express API (search-engine-api.onrender.com)
  |  Authorization: Basic api:<SEARXNG_API_KEY>
  v
nginx (search-engine-searxng.onrender.com, $PORT)
  |  (unauthenticated requests → 401)
  v
SearXNG (127.0.0.1:8080, internal to container)
  |
  v
External Search Providers
```

The SearXNG service runs a Python stdlib auth proxy + SearXNG (Granian) in one Docker container. The proxy enforces HTTP Basic Auth on all routes except `/health`. The public internet cannot reach SearXNG's internal Granian server (port 8080) — every request must carry `Authorization: Basic api:<SEARXNG_API_KEY>`.

**Implementation note:** The official SearXNG image (Void Linux + glibc 2.41) has no package manager, so nginx cannot be installed. The auth proxy is a ~100-line Python script using only stdlib (`http.server`, `http.client`, `base64`, `hmac`), running in the existing Python 3.14 venv.

### Docker Compose (local)

```
docker-compose.yml
├── searxng  — SearXNG federated search (127.0.0.1:8080)
└── api      — Express API (port 3001), connects via search-net
```

Both services share the `search-net` bridge network. The API uses `SEARXNG_INTERNAL_URL=http://searxng:8080`.

### render.yaml services

| Service name | Type | Description |
|---|---|---|
| `search-engine-searxng` | Docker web | nginx reverse proxy + SearXNG, Basic Auth protected |
| `search-engine-api` | Node.js web | Express API, proxies to SearXNG with auth |
| `search-engine-web` | Node.js web | Next.js frontend |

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

## SearXNG Docker Build (Local Validation)

Before deploying to Render, verify the Docker image builds and runs correctly on your machine.

```cmd
REM Build from the repo root
docker build -t searxng-test -f infra/searxng/Dockerfile infra/searxng

REM Run with test credentials
docker run -d --name searxng-test ^
  -e PORT=10000 ^
  -e SEARXNG_API_KEY=test-only-secret ^
  -e SEARXNG_SECRET=test-only-secret ^
  -p 10000:10000 searxng-test

REM Check logs (SearXNG startup + proxy listening)
docker logs searxng-test

REM Verify health endpoint (expect 200 ok)
curl -i http://localhost:10000/health

REM Verify unauthenticated access is blocked (expect 401)
curl -i http://localhost:10000/

REM Verify authenticated access passes (expect 200 + SearXNG HTML)
curl -i -u api:test-only-secret http://localhost:10000/

REM Verify authenticated search returns JSON
curl -i -u api:test-only-secret "http://localhost:10000/search?q=test&format=json"

REM Clean up
docker rm -f searxng-test
```

**Expected results:**
- `/health` → 200 (no auth needed)
- `/` without credentials → 401 Unauthorized
- `/` with wrong credentials → 401 Unauthorized
- `/` with valid credentials → 200 (SearXNG HTML)
- `/search?q=test&format=json` with valid credentials → 200 JSON search results

---

## Render Deployment (Free Tier)

### Prerequisites

- GitHub account with this repository pushed
- [Render account](https://render.com) (free tier)
- Python 3 on your local machine (for secret generation only)

### Step 1 — Generate secrets

Run these locally. Never commit the values.

```powershell
# SearXNG session secret (64-char hex)
python3 -c "import secrets; print(secrets.token_hex(32))"

# SearXNG API key — shared between the SearXNG service and the API (URL-safe, 32 bytes)
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

Keep both values. You will enter them in the Render dashboard.

### Step 2 — Connect the repository

1. Log in to [Render](https://render.com).
2. Click **New → Blueprint**.
3. Connect your GitHub account and select `ZephyrRodryck/Search-Engine`.
4. Render reads `render.yaml` and shows three services. Click **Apply**.

### Step 3 — Set environment variables

After Render creates the services, set all `sync: false` variables in the dashboard for each service. Go to each service → **Environment**.

#### `search-engine-searxng`

| Variable | Value |
|---|---|
| `SEARXNG_SECRET` | The 64-char hex secret from Step 1 |
| `SEARXNG_API_KEY` | The URL-safe key from Step 1 |
| `SEARXNG_BASE_URL` | `https://search-engine-searxng.onrender.com/` |

#### `search-engine-api`

| Variable | Value |
|---|---|
| `SEARXNG_INTERNAL_URL` | `https://search-engine-searxng.onrender.com` |
| `SEARXNG_API_KEY` | Same URL-safe key as above |
| `FRONTEND_URL` | `https://search-engine-web.onrender.com` |

#### `search-engine-web`

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://search-engine-api.onrender.com` |
| `API_URL` | `https://search-engine-api.onrender.com` |

### Step 4 — Deployment order

Deploy in this order to avoid failed health checks during first boot:

1. **search-engine-searxng** — Wait for it to reach `Live` status.
2. **search-engine-api** — Wait for it to reach `Live` status.
3. **search-engine-web** — Deploys last; depends on the API URL being set.

Trigger each deploy manually from the Render dashboard if `autoDeploy` hasn't fired.

### Step 5 — Verify each service

```
# 1. SearXNG health (unauthenticated /health endpoint in nginx)
curl https://search-engine-searxng.onrender.com/health
# Expected: ok

# 2. SearXNG — confirm Basic Auth is enforced
curl https://search-engine-searxng.onrender.com/search?q=test&format=json
# Expected: 401 Unauthorized

# 3. API health check
curl https://search-engine-api.onrender.com/api/health
# Expected: {"status":"ok","searxng":"reachable",...}

# 4. Full search
curl "https://search-engine-api.onrender.com/api/search?q=typescript"
# Expected: {"query":"typescript","results":[...]}

# 5. Frontend
# Open https://search-engine-web.onrender.com in a browser and run a search.
```

### Cold-start expectations

Render free services sleep after ~15 minutes of inactivity. The first request after sleep:

- SearXNG wakes in ~30–60 seconds.
- The API wakes in ~10–20 seconds (but waits for SearXNG to be healthy).
- The frontend wakes in ~5–10 seconds.

The first search after a long idle period may time out or return a "Search provider is unavailable" error. This is expected. Reload the page and search again — services stay warm for subsequent requests.

---

## Environment Variables

### Root `.env` (local docker-compose)

| Variable | Required | Description |
|---|---|---|
| `SEARXNG_SECRET` | Yes | SearXNG session secret key |
| `SEARXNG_API_KEY` | No | Basic Auth password for SearXNG gateway (optional locally; leave empty) |

### SearXNG Docker service (production only — `infra/searxng/`)

| Variable | Required | Description |
|---|---|---|
| `SEARXNG_SECRET` | Yes | SearXNG session secret key |
| `SEARXNG_API_KEY` | Yes | Basic Auth password for nginx gateway (must match API service) |
| `SEARXNG_BASE_URL` | Yes | Full public URL of the SearXNG service, e.g. `https://search-engine-searxng.onrender.com/` |

### `apps/api/.env` (backend API)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | API server port |
| `NODE_ENV` | `development` | Environment |
| `SEARXNG_INTERNAL_URL` | `http://localhost:8080` | SearXNG address (use `http://searxng:8080` in Docker; production: full HTTPS URL) |
| `SEARXNG_API_KEY` | *(empty)* | Basic Auth password for SearXNG gateway. Leave empty for local dev. Required in production. |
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

**Render: API returns "Search provider is unavailable" after a long idle period**

Render free services sleep after ~15 minutes of inactivity. Wait 30–60 seconds and retry — this is expected cold-start behaviour.

**Render: API health check shows SearXNG unreachable**

Check that `SEARXNG_INTERNAL_URL` points to the correct SearXNG service URL and that `SEARXNG_API_KEY` is set identically in both the `search-engine-api` and `search-engine-searxng` services.

**Render: SearXNG health check fails during first deploy**

The Docker build includes nginx + SearXNG startup. The first boot can take 60–90 seconds. Render retries the health check; wait for it to settle before concluding it has failed.

**Render: SearXNG returns 401 Unauthorized**

`SEARXNG_API_KEY` on the API service does not match the value set on the SearXNG service. Update both to the same value and redeploy the API.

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
- `searxng/searxng:latest` is unpinned in the Dockerfile. Pin to a specific tag (e.g. `searxng/searxng:2024.11.2`) once a stable release is confirmed.
- Render free services sleep after ~15 minutes of inactivity. The first request after sleep may take 30–60 seconds or return a "Search provider is unavailable" error. Subsequent requests are fast.
- There is no automatic wake-up mechanism. The first search after a long idle period is the cold-start request.
- **Frontend dependency vulnerability**: `apps/web` has 2 prod vulnerabilities (1 high, 1 moderate) in PostCSS bundled inside Next.js (versions 9.3.4-canary.0 through 16.3.0). The only available `npm audit fix` requires upgrading to Next.js 16 canary, which is a breaking change. No code-level mitigation exists in Next.js 15. Track the Next.js stable release for the fix.

---

## License

Personal project. Not licensed for redistribution.
