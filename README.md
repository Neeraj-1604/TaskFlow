# TaskFlow

A role-based task management REST API built on the **PERN stack** (PostgreSQL,
Express, Node.js) with JWT auth, project-level RBAC, nested resources, file
attachments on Cloudinary, structured logging, OpenAPI docs, integration tests,
and a containerized deployment path.

## Stack

| Layer | Choice |
|-------|--------|
| Runtime | Node.js 22 (`server/Dockerfile`) |
| HTTP | Express 4 |
| Database | PostgreSQL 16 (`pg` pool, hand-written SQL) |
| Auth | JWT access + refresh tokens, bcrypt, httpOnly refresh cookie |
| Validation | Zod |
| Uploads | Multer (5 MB limit, MIME allowlist) → Cloudinary |
| Logging | Winston (app) + Morgan (HTTP access) |
| Docs | OpenAPI 3.0 served by Swagger UI |
| Tests | Jest + Supertest against a real PostgreSQL database |
| CI/CD | GitHub Actions → tests, image build, GHCR publish |
| Client | React 18 + Vite, React Router, plain CSS |

## Features

- **Auth** — register, login, refresh, logout, `GET /me`; bcrypt hashing, refresh tokens in httpOnly cookies, strict Zod schemas.
- **Projects** — CRUD, multi-tenant isolation, membership management.
- **RBAC** — `owner` / `admin` / `member`, enforced by composable `authenticate` + `authorize(...roles)` middleware.
- **Tasks** — CRUD under `/projects/:projectId/tasks` with filtering, search, whitelisted sorting and offset pagination.
- **Comments** — nested under tasks, single-query author joins (no N+1), author-edit and owner/admin moderation rules.
- **Attachments** — upload, list, delete; temp file cleanup and compensating delete on partial failure.
- **Operations** — Helmet, CORS, rate limiting, `/health` DB ping, graceful shutdown, fail-fast env validation.
- **Web client** — register/login with silent token refresh, project list and creation, task board with filters/search/pagination, inline status changes, a task drawer for comments and attachments, and member management with role-aware controls.

## Quick start (Docker)

```bash
cp server/.env.example server/.env
# Fill in ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET and Cloudinary values.
# The DB_* values are reused by the Compose stack.

docker compose --env-file server/.env up --build
```

- API: <http://localhost:5000>
- Health: <http://localhost:5000/health>
- Swagger UI: <http://localhost:5000/api-docs>
- Raw spec: <http://localhost:5000/api-docs.json>

Compose starts PostgreSQL 16, applies `server/database/migrations/init_schema.sql`
the first time the `pgdata` volume is empty, and waits for both health checks
before reporting the stack as up.

Useful commands:

```bash
docker compose --env-file server/.env logs -f api   # follow API logs
docker compose --env-file server/.env down         # stop (data kept)
docker compose --env-file server/.env down -v      # stop and delete the data
```

## Local development

```bash
cd server
npm install
cp .env.example .env     # then edit
npm run dev              # nodemon on http://localhost:5000
```

In a second terminal, run the React client:

```bash
cd client
npm install
npm run dev              # Vite on http://localhost:5173
```

The client calls `/api/v1` on its own origin and `vite.config.js` proxies that
to `http://localhost:5000` in development, so the httpOnly refresh cookie stays
same-origin. For a deployed client, set `VITE_API_URL` to the full API base URL
(for example `https://taskflow-api.example.com/api/v1`); the API origin must be
listed in `CORS_ORIGIN`.

Requires a running PostgreSQL instance. Apply the schema with the migration
runner (idempotent, safe to re-run):

```bash
npm run migrate
```

Or, without the Node runner:

```bash
psql -U <user> -d <db> -f database/migrations/init_schema.sql
```

## Tests

```bash
cd server
npm test
```

The suite is integration-style: Supertest drives the real Express app and the
repositories talk to a real PostgreSQL database. It creates and uses a separate
`${DB_NAME}_test` database (override with `TEST_DB_NAME`), drops and recreates
the `public` schema per test file, and never touches development data. Cloudinary
is the only mocked boundary.

## CI/CD

`.github/workflows/ci.yml` runs on every push and pull request to `main` and
`backend`:

1. **Test** — spins up a `postgres:16-alpine` service container and runs
   `npm ci && npm test` in `server/`.
2. **Docker image** — builds `server/Dockerfile`, boots the built image against
   the same PostgreSQL service and waits for `/health` (tests never start the
   container, so this is the only check that the image actually runs), then
   publishes to GHCR on push:

   ```
   ghcr.io/<owner>/<repo>/api:<git-sha>
   ghcr.io/<owner>/<repo>/api:latest
   ```

## Deployment

The pipeline ships an image, not a running host. To deploy:

```bash
docker pull ghcr.io/<owner>/<repo>/api:latest

# 1. Apply the schema to the managed database first (idempotent).
docker run --rm --env-file server/.env \
  -e DB_HOST=<managed-postgres-host> \
  ghcr.io/<owner>/<repo>/api:latest node database/migrate.js

# 2. Start the API.
docker run -d --name taskflow-api -p 5000:5000 \
  --env-file server/.env \
  -e DB_HOST=<managed-postgres-host> \
  ghcr.io/<owner>/<repo>/api:latest
```

On a managed platform that accepts a Dockerfile (Render, Railway, Fly.io), point
it at `server/Dockerfile` with the repository root as build context and set the
same environment variables. `npm run migrate` (or the one-off container above)
replaces the Compose entrypoint hook, which only fires on an empty volume.

### Production checklist

- **`CORS_ORIGIN` must list exact origins.** The server refuses to boot in
  production with `*`, since credentialed CORS would otherwise reflect any site:
  `CORS_ORIGIN=https://app.example.com` (no trailing slash, no path).
- **`TRUST_PROXY`** defaults to `1` in production, which is right for one managed
  host or nginx in front of the API. Set `TRUST_PROXY=false` when the container
  is exposed directly, or the hop count when there are more proxies. Getting this
  wrong silently makes every user share one rate-limit bucket.
- **Pick the cookie topology.** `COOKIE_SAME_SITE=strict` (default) requires the
  client and API to be same-site — for example the client on `app.example.com`
  and the API on `app.example.com/api`. If the client is on a different site
  (Vercel + Render), set `COOKIE_SAME_SITE=none`; browsers then only deliver the
  refresh cookie over HTTPS, which production enforces with `Secure`.
- **HTTPS is required** in production: the refresh cookie is `Secure`, and
  `SameSite=None` is ignored without it.
- **Use a non-superuser database role** on managed Postgres; it only needs
  owner rights on the app database (the Compose container creates a superuser
  for convenience, which is not what you want in production).
- **The client ships separately.** The API image excludes `client/`; build it
  with `npm run build` in `client/` and serve `client/dist` from static hosting,
  setting `VITE_API_URL` to the API base URL (`https://api.example.com/api/v1`)
  and listing that origin in `CORS_ORIGIN`. Set `VITE_API_URL` at build time —
  Vite inlines it.

## Environment variables

| Variable | Required | Notes |
|----------|----------|-------|
| `PORT` | no | Defaults to `5000`. |
| `NODE_ENV` | no | `development` by default; `production` in the image. |
| `CORS_ORIGIN` | no | Comma-separated origins or `*` (local only; production refuses `*`). |
| `TRUST_PROXY` | no | Proxy hop count or Express preset. Defaults to `1` in production, `false` otherwise. |
| `COOKIE_SAME_SITE` | no | `strict` (default), `lax`, or `none` for a cross-site client. |
| `COOKIE_DOMAIN` | no | Host-only by default; set to e.g. `.example.com` to share across subdomains. |
| `LOG_LEVEL` | no | Winston level, defaults to `info`. |
| `DB_HOST` / `DB_PORT` | yes / no | Port defaults to `5432`. `db` inside Compose. |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | yes | |
| `TEST_DB_NAME` | no | Defaults to `${DB_NAME}_test`. |
| `ACCESS_TOKEN_SECRET` | yes | |
| `ACCESS_EXPIRES_IN` | no | Defaults to `15m`. |
| `REFRESH_TOKEN_SECRET` | yes | |
| `REFRESH_EXPIRES_IN` | no | Defaults to `7d`. |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | for uploads | |
| `API_PORT` | no | Host port for the Compose API, defaults to `5000`. |

The server validates required variables at startup and refuses to boot with a
readable list of what is missing.

## Project structure

```
.
├── docker-compose.yml          # PostgreSQL + API
├── .github/workflows/ci.yml    # tests, image build, GHCR publish
├── server/
│   ├── Dockerfile
│   ├── database/
│   │   ├── migrate.js          # idempotent migration runner (npm run migrate)
│   │   └── migrations/         # init_schema.sql
│   ├── src/
│   │   ├── app.js              # Express app (no listen)
│   │   ├── server.js           # listen + graceful shutdown
│   │   ├── config/             # env, db, logger, morgan, swagger, cloudinary
│   │   ├── features/           # auth, projects, members, tasks, comments, attachments
│   │   ├── middleware/         # authenticate, authorize, validate, limits, errors
│   │   └── docs/swagger.json
│   └── tests/                  # Jest + Supertest suite
└── client/                     # React client (Vite)
    ├── index.html
    ├── vite.config.js          # dev proxy /api → localhost:5000
    └── src/
        ├── lib/                # api wrapper, auth context, shared helpers
        ├── components/         # layout, route guard, task drawer
        └── pages/              # login, register, projects, project detail
```
