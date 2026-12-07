# Search Engine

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
Browser
  |
  v
SearXNG (Docker container)   <-- currently the only running component
  |
  v
External Search Providers (Google, Bing, DuckDuckGo, etc.)
```

**Planned architecture (see Milestones below):**

```
Browser
  |
  v
Next.js Frontend
  |
  v
Node.js / Express / TypeScript API
  |
  +---> PostgreSQL (search history, users, bookmarks)
  +---> Redis      (query cache)
  +---> SearXNG    (federated external search, replaceable via SearchProvider interface)
```

---

## Technology Stack

| Component | Technology | Status |
|-----------|-----------|--------|
| External search | SearXNG | Implemented |
| Containerization | Docker Compose | Implemented |
| Frontend | Next.js, React, TypeScript, Tailwind CSS | Planned |
| Backend API | Node.js, Express, TypeScript | Planned |
| Database | PostgreSQL | Planned |
| Cache | Redis | Planned |
| Reverse proxy | Nginx or Caddy | Planned |
| Tunnel | Cloudflare Tunnel | Planned |

---

## Repository Structure

```
Search-Engine/
├── infra/
│   └── searxng/
│       └── config/
│           └── settings.yml     # SearXNG instance configuration
├── docker-compose.yml           # Container orchestration
├── .env                         # Local secrets (git-ignored)
├── .env.example                 # Env variable template (committed)
├── .gitignore
└── README.md
```

Future directories (`apps/web`, `apps/api`) will be added in later milestones.

---

## Prerequisites

- [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/) installed and running
- Git
- Windows PowerShell or Windows Terminal

---

## Windows Setup

**1. Clone the repository**

```powershell
git clone https://github.com/ZephyrRodryck/Search-Engine.git
cd Search-Engine
```

**2. Create your environment file**

```powershell
Copy-Item .env.example .env
```

Open `.env` and replace the placeholder with a real secret:

```powershell
# Generate a secret
python3 -c "import secrets; print(secrets.token_hex(32))"
```

Paste the output as the value of `SEARXNG_SECRET` in `.env`.

**3. Start SearXNG**

```powershell
docker compose up -d
```

**4. Verify it is running**

```powershell
docker compose ps
```

---

## Usage

| Action | Command |
|--------|---------|
| Start SearXNG | `docker compose up -d` |
| Stop SearXNG | `docker compose down` |
| View logs | `docker compose logs -f` |
| Restart | `docker compose restart searxng` |

**Web interface:** http://localhost:8080

**JSON search API:**
```
http://localhost:8080/search?q=test&format=json
```

Confirm the response is valid JSON containing search results.

---

## Troubleshooting

**Container fails to start**
```powershell
docker compose logs searxng
```

**Port 8080 already in use**

Check what is using the port:
```powershell
netstat -aon | findstr :8080
```

**Secret-related errors in logs**

Ensure `.env` exists and contains a valid `SEARXNG_SECRET` value.

---

## Security Considerations

- SearXNG is bound to `127.0.0.1:8080` only — not exposed to the network.
- The `SEARXNG_SECRET` is stored in `.env` which is git-ignored.
- `limiter: false` disables SearXNG's built-in rate limiter; this is acceptable for single-user personal use.
- The instance is marked `public_instance: false`.
- Do not expose port 8080 directly to the internet. A reverse proxy with TLS (Nginx/Caddy + Cloudflare Tunnel) is planned.

---

## Development Milestones

| # | Milestone | Status |
|---|-----------|--------|
| 0 | Secure repository foundation & SearXNG infrastructure | **Complete** |
| 1 | Node.js / Express / TypeScript backend API with SearXNG integration | Planned |
| 2 | Next.js search frontend | Planned |
| 3 | PostgreSQL — search history & schema | Planned |
| 4 | Redis query caching | Planned |
| 5 | Authentication & user accounts | Planned |
| 6 | Custom BM25 ranking | Planned |
| 7 | Document ingestion & inverted index search | Planned |

---

## License

Personal project. Not licensed for redistribution.
