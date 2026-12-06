# TaskFlow — Learning Notes

> Key concepts, decisions, and lessons learned during each phase.

---

## Progress Tracker

| Day | Topic | Status |
|-----|-------|--------|
| 1 | Foundations (Express, env, health route) | ✅ Completed |
| 2 | PostgreSQL & schema design | ✅ Completed |
| 3 | Register, bcrypt, Zod, error handling | ✅ Completed |
| 4 | Login, JWT, auth middleware | ✅ Completed |
| 5 | Projects CRUD & multi-tenancy | ✅ Completed |
| 6 | RBAC (Projects & Members) | ✅ Completed |
| 7 | Tasks CRUD, filtering, sorting, pagination | ✅ Completed |
| 8 | Comments, transactions, N+1 | ✅ Completed |
| 9 | File attachments (Multer + Cloudinary) | ✅ Completed |
| 10 | Logging, Swagger, rate limiting, Helmet, CORS | ✅ Completed |
| 11 | Testing (Jest + Supertest) | ✅ Completed |
| 12 | Docker | ✅ Completed |
| 13 | CI/CD & deployment | ✅ Completed |
| 14 | React client, review | ✅ Completed |

---

## Day 7: Tasks CRUD, Filtering, Sorting & Pagination

### Key Concepts & Architectural Decisions
1. **Nested REST Routing:**
   - Tasks are scoped under `/api/v1/projects/:projectId/tasks`.
   - Used `express.Router({ mergeParams: true })` so that child routers inherit `:projectId` from parent routes.
2. **Dynamic SQL Query Construction:**
   - Built modular `WHERE` conditions dynamically while strictly utilizing parameterized placeholders (`$1, $2, ...`) to prevent SQL injection.
   - Whitelisted sort columns to avoid SQL injection via `ORDER BY`.
3. **Offset vs. Keyset Pagination:**
   - Implemented standard offset-based pagination (`LIMIT` and `OFFSET`) paired with a separate `COUNT(*)` query for calculating total pages and items.
4. **Data Isolation & Business Rules:**
   - Ensured assignees must belong to the project before being assigned to a task.
   - Enforced deletion permissions: only project `owner`, `admin`, or the task `creator` can delete a task.

---

## Day 8: Comments, Transactions, N+1 Problem & Query Optimization

### Key Concepts & Architectural Decisions
1. **Deep Nested REST Routing (3 Levels):**
   - Scoped route: `/api/v1/projects/:projectId/tasks/:taskId/comments`.
   - Chained `mergeParams: true` through `projects.routes.js` → `tasks.routes.js` → `comments.routes.js` so innermost route handlers have access to `:projectId`, `:taskId`, and `:commentId`.
2. **Eliminating the N+1 Query Problem:**
   - Instead of fetching $N$ comments and looping to query authors one by one ($N+1$ queries), used an `INNER JOIN users u ON c.user_id = u.id` in a single query.
   - Preserves $O(1)$ database network round-trips regardless of thread length.
3. **Common Table Expression (CTE) for Atomic Insertion + Return:**
   - Used `WITH inserted AS (INSERT INTO comments ... RETURNING ...) SELECT ... FROM inserted JOIN users` to return author metadata (`authorName`, `authorEmail`) immediately upon creation in a single query without an extra round-trip.
4. **IDOR & Multi-Tenant Resource Verification:**
   - Enforced strict hierarchy check: verified task belongs to the project (`task.projectId === projectId`) and comment belongs to the task (`comment.taskId === taskId`).
5. **Ownership vs. Moderation Permissions:**
   - **Edit:** Strictly limited to comment author (`comment.userId === userId`).
   - **Delete:** Allowed for comment author OR project `owner` / `admin` (moderation capability).
6. **Foreign Key Indexing & Query Optimization:**
   - PostgreSQL does NOT automatically create indexes on Foreign Key columns.
   - Added explicit B-Tree indexes on `comments(task_id)`, `tasks(project_id)`, and `tasks(assignee_id)` to prevent sequential table scans ($O(N)$) during foreign key joins.

---

## Day 9: File Attachments (Multer + Cloudinary)

### Key Concepts & Architectural Decisions
1. **Two-Phase Upload (local → cloud):**
   - Multer writes the incoming multipart file to `server/uploads/` first (`diskStorage`), then the service uploads that local file to Cloudinary.
   - Why not memory storage? Disk keeps large files out of RAM; the trade-off is needing cleanup, which the Cloudinary helper does in a `finally`-style path on both success and failure.
2. **Validate Before You Trust:**
   - MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/gif`, `application/pdf`, `text/plain`) plus a 5 MB `fileSize` limit.
   - Multer's `MulterError` is translated into a 400 `AppError` so upload failures use the same error envelope as the rest of the API.
3. **Compensating Action on Partial Failure:**
   - If the Cloudinary upload succeeds but the database insert fails, the uploaded asset is deleted again. Without this, failed requests would leak orphaned cloud files and storage cost.
4. **Nested Resource Authorization:**
   - Attachments are mounted at `/projects/:projectId/tasks/:taskId/attachments`.
   - Upload/list are available to any project member (the parent tasks router applies `authorize`).
   - Delete is restricted to the uploader, an owner, or an admin.
5. **Storing Metadata, Not Bytes:**
   - The database stores `file_name`, `file_url`, `file_size`, and `mime_type`. The binary lives in Cloudinary; the API returns a URL.
   - Cloudinary `public_id` is derived from the URL at delete time, so the schema does not need an extra column.

### Common Mistakes
- Forgetting to delete the local temp file when the cloud upload fails (fills the disk silently).
- Trusting the client-provided filename (path traversal / weird characters). The upload middleware sanitizes the stored filename.
- Checking only the MIME type; it is client-controlled. Production systems should also sniff file signatures.
- Forgetting that `multer` errors do not go through `asyncHandler` unless wrapped.

---

## Day 10: Logging, Security Headers, Rate Limiting & Swagger

### Key Concepts & Architectural Decisions
1. **Centralized, Validated Config (`src/config/env.js`):**
   - All `process.env` reads now go through one module that fails fast with a readable message listing missing variables.
   - Why: `undefined` secrets produce confusing runtime errors (e.g. `jwt.sign` with an undefined secret) far from the actual misconfiguration.
   - `.env` is loaded once; required values are validated at startup. Tests inject their own values before modules load.
2. **Winston + Morgan:**
   - Winston handles application logs with levels (`info`, `warn`, `error`) and transports.
   - Morgan handles HTTP access logs and writes into Winston through a custom stream, so request logs and app logs share one format/destination.
   - Development: human-readable colored output. Production: one JSON object per line for log aggregators. Tests: logger silenced.
3. **Helmet (security headers):**
   - Sets `Content-Security-Policy`, `X-Content-Type-Options`, `Strict-Transport-Security`, frame protection, etc.
   - CSP is relaxed slightly for Swagger UI's inline assets; tighten it once the React client has a fixed origin.
4. **CORS:**
   - Origins come from `CORS_ORIGIN` (comma-separated or `*`). `credentials: true` is required so the browser sends the refresh cookie.
   - Note: `*` + credentials is invalid in browsers, so the app reflects the request origin when configured with `*`.
5. **Rate Limiting (`express-rate-limit`):**
   - General API limiter: 300 requests / 15 min / IP.
   - Stricter auth limiter: 20 attempts / 15 min / IP on register and login to slow credential stuffing.
   - Skipped in tests, otherwise the suite would trip the counter.
6. **Swagger/OpenAPI 3.0:**
   - Spec lives in `src/docs/swagger.json`, served interactively at `/api-docs` and raw at `/api-docs.json`.
   - Documents every route, request body, response envelope, pagination shape, and the bearer security scheme.
7. **Consistent 404s and Graceful Shutdown:**
   - Unmatched routes go through `notFound` → centralized error handler, so even 404s use `{ success, statusCode, status, message, errors }`.
   - `server.js` handles `SIGTERM`/`SIGINT`: stop accepting connections, close the PostgreSQL pool, force-exit after 10s.

### Bugs Found and Fixed While Completing This Phase
- `GET /api/v1/auth/me` was registered as `POST`; corrected to `GET`.
- Member removal used `DELECT FROM project_members` and referenced undefined variables (`projectId`/`userId` vs `project_id`/`user_id`) — every removal would have 500'd.
- Attachment deletion imported `findProjectMember` from the members repository, where it does not exist; it lives in the projects repository.
- `ValidationError` assumed a Zod error object. The attachment service passes a plain string, so `zodError.issues.map` crashed with a 500. It now supports both.
- Malformed project UUIDs reached PostgreSQL through `authorize()` before validation, producing a 500. Param validation now runs before authorization on the tasks router.

### Common Mistakes
- Logging secrets or full request bodies (passwords, tokens).
- Using `console.log` in production code: no levels, no structure, no destinations.
- Putting the rate limiter after routes, or applying the strict auth limiter to every endpoint.
- Serving Swagger UI with a CSP that blocks its inline scripts (blank page).
- Trusting `req.ip` behind a proxy without configuring `trust proxy`.

### Interview Questions
1. **Why validate env vars at startup instead of where they are used?**
   Fail fast: the process refuses to boot with a clear list of missing values, instead of failing on the first request that happens to need one. It also keeps configuration in one place and makes tests explicit.
2. **Why use both Morgan and Winston?**
   They solve different problems: Morgan formats HTTP access logs, Winston provides leveled application logging and transports. Piping Morgan into Winston avoids two logging pipelines and gives one consistent output format.
3. **What does Helmet actually do?**
   It sets HTTP response headers that instruct browsers to enable protections: CSP, HSTS, `X-Content-Type-Options: nosniff`, frame options, referrer policy. It is not a substitute for input validation or auth.
4. **Fixed-window vs sliding-window rate limiting?**
   Fixed windows are simple and cheap but allow bursts at window boundaries. Sliding windows/logs are smoother but cost more state. For auth endpoints, a strict fixed window plus account-level lockout is usually enough for a student project.
5. **Why serve the OpenAPI spec as a JSON file instead of generating it from code?**
   A checked-in spec is explicit and reviewable, and can be diffed. Generation keeps code and docs closer but adds tooling and annotations. For this size, a static spec is easier to reason about.

---

## Day 11: Testing with Jest + Supertest

### Key Concepts & Architectural Decisions
1. **Integration Tests, Not Mock Tests:**
   - Supertest drives the real Express app (middleware, validation, auth, error handler) and the repositories talk to a real PostgreSQL database.
   - This catches wiring bugs that unit tests with mocked repositories miss — and it did: three real bugs surfaced during this phase.
2. **Separate Test Database:**
   - Tests always use `${DB_NAME}_test` (overridable with `TEST_DB_NAME`). They never touch development data.
   - `tests/globalSetup.js` connects to the `postgres` maintenance database and creates the test database if it does not exist.
3. **Schema Reset vs. Truncate:**
   - Once per test file: drop and recreate the `public` schema, then run the real `database/migrations/init_schema.sql`. This tests the migration file itself.
   - Between tests: `TRUNCATE ... RESTART IDENTITY CASCADE`, which is much cheaper than re-running the schema.
   - `maxWorkers: 1` / `--runInBand` prevents files from resetting the same schema concurrently.
4. **Test Factories (`tests/helpers.js`):**
   - `createUser()` registers and logs in, returning the id, email, password, and access token.
   - `createProject()`, `addMember()`, and `createTask()` wrap the API so tests read as intent, not HTTP plumbing.
   - Unique emails (`Date.now()` + counter) avoid collisions.
5. **Cookie-Based Refresh Testing:**
   - `request.agent(app)` keeps the refresh cookie between requests, which is required to test `/auth/refresh` and logout. For the "refresh token used as bearer" case, the raw `Set-Cookie` header is parsed instead.
6. **Mocking the External Boundary Only:**
   - Cloudinary is mocked with `jest.mock`, because tests must not upload real files or need cloud credentials. The mock also deletes the Multer temp file, mirroring the real helper.
   - Everything inside the app (DB, middleware, auth) stays real.
7. **What the Suite Covers (81 tests):**
   - Auth: register, duplicate email, weak password, strict schema, login, wrong password, `/me`, refresh, logout, refresh-token misuse.
   - Projects: create/list/get/update/delete, owner vs admin vs member vs non-member.
   - Tasks: defaults, assignee membership, filtering, search, sorting, pagination, cross-project 404s, delete permissions.
   - Comments: author metadata, ordering, own-edit rule, owner moderation, cross-task 404s.
   - Members: invite, duplicates, unknown email, role changes, owner protection, self-leave, admin limits.
   - Attachments: upload, missing file, bad MIME, list, uploader delete, cloud cleanup call, cross-task 404.

### How to Run the Tests
```bash
cd server

# Requires a running PostgreSQL. DB_* values come from server/.env.
# The test database (TEST_DB_NAME, default taskflow_test) is created
# automatically by tests/globalSetup.js.
npm test
```

If your PostgreSQL user cannot create databases, create it manually once:
```sql
CREATE DATABASE taskflow_test;
```

### Common Mistakes
- Running tests against the development database (destructive schema resets).
- Sharing one database across parallel Jest workers without isolation.
- Mocking the database layer so heavily that SQL, constraints, and joins are never exercised.
- Forgetting to close the pool (`afterAll`) — Jest hangs with open handles.
- Asserting only status codes; assert response shape and the important fields.
- Testing implementation details (private functions) instead of observable HTTP behavior.

### Interview Questions
1. **Integration vs unit tests — why choose integration here?**
   Most risk in this project lives at the boundaries: route mounting, middleware order, validation, SQL, and RBAC. Integration tests exercise all of them together. Unit tests would be faster but would miss the exact bugs this phase found.
2. **Why reset the schema instead of using an in-memory database?**
   PostgreSQL-specific behavior (enums, UUIDs, `ILIKE`, `ON DELETE CASCADE`, CTEs) is part of what we are testing. An in-memory substitute would not validate the real SQL.
3. **How do you keep tests independent?**
   Each file starts from a clean schema; each test starts from empty tables; factories create only the data that test needs. No test depends on another test's leftovers.
4. **What should be mocked?**
   External, slow, or non-deterministic boundaries: cloud storage, email, payment providers, clocks. Keep your own code and database real whenever practical.
5. **Why `--runInBand` for this suite?**
   All files share one test database and reset the `public` schema. Running in parallel would let one file drop tables while another is querying them. A per-worker database would allow parallelism, at the cost of more setup complexity.

---

## Day 12: Docker & Docker Compose

### Key Concepts & Architectural Decisions
1. **Multi-stage build (`server/Dockerfile`):**
   - `deps` installs production dependencies with `npm ci --omit=dev` on `node:22-alpine`; `runtime` copies only `node_modules`, `src`, `database` and the manifest.
   - Manifests are copied before the source, so the dependency layer stays cached until `package-lock.json` changes.
   - Result: devDependencies (Jest, Nodemon) never reach the production image.
2. **Build context is the repository root:**
   - `docker-compose.yml` builds with `context: .` and `dockerfile: server/Dockerfile`.
   - One `.dockerignore` covers the whole monorepo (`.git`, `node_modules`, `client`, `.env*`, `uploads`), which is what keeps the context small when the React client arrives.
3. **Secrets never enter the image:**
   - `.dockerignore` excludes every `.env*`; the image receives config through Compose `env_file` / `-e` at run time.
   - `env.js` still fails fast, so a missing secret surfaces as a readable startup error instead of a 500 later.
4. **Non-root + signal handling:**
   - `USER node`, and `/sbin/tini` is the entrypoint so zombies are reaped and `SIGTERM` reaches Node.
   - `src/server.js` already closes the HTTP server and the PostgreSQL pool on `SIGTERM`, so `docker stop` is graceful instead of a 10-second `SIGKILL`.
5. **Docker `HEALTHCHECK`:**
   - The image fetches `/health` with Node's built-in `fetch` (no `curl` in an alpine Node image) and exits non-zero when the DB ping fails.
   - Compose then reports the container as `healthy`/`unhealthy`, not just `running`.
6. **Compose topology:**
   - `db` uses a named `pgdata` volume plus `server/database/migrations/init_schema.sql` mounted into `/docker-entrypoint-initdb.d`, so the schema exists on the first boot of a fresh volume.
   - `api` gets `DB_HOST=db` (service name = DNS name), and `depends_on: db: condition: service_healthy` prevents the classic "connection refused because PostgreSQL is still starting" race.
   - The schema SQL is idempotent only on an empty volume; it is **not** re-applied on restart, which is exactly the Postgres init behaviour we want.
7. **Why not bake the schema into the API image?**
   - Migrations belong to the database, not the web process. Keeping them in `database/migrations` and mounting them means tests, local dev and Docker all run the same file.
8. **Why `--env-file server/.env` on Compose?**
   - Compose interpolates `${DB_USER}` / `${DB_NAME}` from the CLI env file, while `env_file` hands the whole file to the api container. Two mechanisms, one source of truth.

### Bugs Found and Fixed While Completing This Phase
- `tests/setup.js` appended `_test` to `DB_NAME` on every run. Jest executes `setupFiles` once per test file in a shared worker process, so the second file looked for `taskflow_test_test` and all 81 tests failed. It now remembers the base name once (`BASE_DB_NAME`) and strips a trailing `_test`, making it idempotent.

### How to Run the Stack
```bash
cp server/.env.example server/.env   # fill in secrets
docker compose --env-file server/.env up --build
docker compose --env-file server/.env logs -f api
docker compose --env-file server/.env down -v
```

### Common Mistakes
- Copying `.env` into the image "just for now" (the secret is now in every layer and in the registry).
- Running as root, or using `node` as PID 1 without a signal-forwarding init.
- `COPY . .` with a missing `.dockerignore` — `node_modules` and `.git` bloat the context and can leak history.
- Starting the API before PostgreSQL is ready (`depends_on` alone does not wait for readiness, only for the container to start).
- Re-running the schema file on restart: `CREATE TABLE` fails, or worse, a future `DROP` wipes real data.
- Publishing a `latest` image with no immutable tag, so rollbacks are impossible.

### Interview Questions
1. **Why a multi-stage build here?**
   Build-time tooling and devDependencies stay out of the runtime image. The final layer copies only production `node_modules` and source, so the image is smaller and has a smaller attack surface.
2. **How does the container shut down gracefully?**
   `tini` forwards `SIGTERM`, `server.js` stops accepting connections, closes the pool, then exits; a 10-second timer forces exit if a query hangs. Without the handler, Docker waits 10s and sends `SIGKILL`.
3. **Why is `depends_on: service_healthy` not enough in general?**
   It handles container readiness (the healthcheck), not application readiness. A database can be healthy while a migration is still running, so production setups usually add retries in the app or a dedicated migration step.
4. **What belongs in an image and what does not?**
   Code, dependencies and static assets belong in it. Secrets, `.env` files, `node_modules` from the host, git history and user uploads do not.
5. **Named volume vs bind mount for PostgreSQL?**
   A named volume is managed by Docker, portable and much faster on macOS/Windows. A bind mount is easier to inspect and back up on Linux, but couples the data directory to a host path and permissions.

---

## Day 13: CI/CD with GitHub Actions

### Key Concepts & Architectural Decisions
1. **Two jobs, one dependency edge:**
   - `test` runs `npm ci` + `npm test` against a `postgres:16-alpine` **service container**; `image` needs `test`, so a red suite blocks publishing.
   - The service container supplies the database over `localhost:5432`, and its `--health-cmd` makes GitHub wait before the steps run.
2. **A real database in CI, not a mock:**
   - The suite resets the `public` schema per file and creates `taskflow_test` itself, so CI needs a real PostgreSQL — the same reason the tests are integration-style.
   - Credentials come from job-level `env`, and `tests/setup.js` uses `dotenv` without overwriting existing variables, so CI values win over any local `.env`.
3. **Caching:**
   - `actions/setup-node` caches npm keyed on `server/package-lock.json` (not the root lockfile, which has no dependencies).
   - The image job uses BuildKit's `type=gha` cache, so layers are reused across runs.
4. **The image smoke test:**
   - The suite never boots the container, so a broken `CMD`, a missing file, or a bad `USER` would pass tests and fail in production.
   - The job builds with `load: true`, runs the image with `--network host` against the service database, and polls `/health` for up to 60 seconds. On failure it prints `docker logs`.
5. **Publishing to GHCR:**
   - Docker image references must be lowercase, so the name is computed with `${GITHUB_REPOSITORY,,}` rather than `${{ github.repository }}`.
   - Pushes use the built-in `GITHUB_TOKEN` with `packages: write`; no long-lived registry secret is needed. Pull requests build but do not push.
   - Two tags: immutable `<git-sha>` and moving `latest`. The SHA tag is what makes rollback possible.
6. **Concurrency:**
   - `concurrency: ci-${{ github.ref }}` with `cancel-in-progress: true` cancels superseded runs on the same branch, saving minutes and avoiding a stale `latest` push.
7. **Why the pipeline stops at a published image:**
   - The deploy step lives on the hosting platform (Render/Railway/Fly.io) or a server that pulls the image. The repository ships the artifact; the platform owns the run.

### Common Mistakes
- Building the image before tests pass, so a broken commit still reaches the registry.
- Using `pull_request_target`, which runs untrusted PR code with repository secrets.
- Forgetting `permissions: packages: write`, so the GHCR push fails with a 403.
- Pushing an uppercase image name (Docker rejects it).
- Hard-coding database passwords in workflow YAML instead of using service-container env or secrets.
- Depending on the service being ready without a health check (flaky "connection refused" runs).
- Testing only `localhost` and never checking the built image, which is what actually ships.

### Interview Questions
1. **What does the pipeline verify that the local test run does not?**
   Three things: the dependency install works from a clean environment (`npm ci` on the lockfile), the suite passes against a fresh PostgreSQL, and the image boots and answers `/health`.
2. **Why `npm ci` instead of `npm install` in CI?**
   `npm ci` deletes `node_modules`, installs exactly from the lockfile and fails if the manifest and lockfile disagree — deterministic and faster than `npm install`.
3. **Service containers vs a separate database job with `docker run`?**
   Service containers are managed by the runner: networking, logs and teardown are automatic. A manual `docker run` gives more control (init scripts, volumes) at the cost of cleanup code.
4. **What is the rollback story for this pipeline?**
   Every push publishes a `<git-sha>` tag. A bad deploy is rolled back by running that older tag (or re-running the older workflow), not by rebuilding `latest`.
5. **How would you add real deployment?**
   Add a `deploy` job that needs `image` and only runs on `push` to `main`, authenticated with a platform token or a server SSH key, invoking `docker compose pull && up -d` against the new SHA tag. Keep it behind a GitHub Environment with required reviewers for production.

> Phase checks: this phase was completed end-to-end as requested (two questions are worth revisiting on your own: why secrets must come from the environment, and why the SHA tag is the rollback story).

---

## Day 14: React Client

### What Was Built

A minimal Vite + React 18 client in `client/` that consumes the existing API — no backend changes were needed.

- **Auth:** register, login, logout, session restore through `GET /auth/me`.
- **Projects:** list, create, open, edit (owner/admin), delete (owner).
- **Tasks:** list with status/priority filters, search and pagination; create with assignee and due date; inline status change; full editing and deletion in the task drawer.
- **Comments & attachments:** loaded per task in the drawer; add/delete comments, upload/delete files.
- **Members:** invite by email, change roles (owner only), remove or leave, with the UI reflecting the same RBAC rules as the API.

### Key Concepts & Architectural Decisions
1. **Vite dev proxy instead of CORS in development:**
   - `vite.config.js` proxies `/api` to `localhost:5000`. The browser thinks it is talking to the same origin, so the `httpOnly` refresh cookie is sent normally and the API's CORS config is not exercised locally.
   - In production the client sets `VITE_API_URL` to the API origin, which must also be in `CORS_ORIGIN`; `credentials: 'include'` keeps the cookie working cross-origin.
2. **Access token vs refresh token in the browser:**
   - The access token (15 min) is attached as `Authorization: Bearer`. It is kept in memory and mirrored to `localStorage` only so a page reload does not log the user out.
   - The refresh token stays in an `httpOnly` cookie that JavaScript cannot read, so it is not exposed to XSS. Refresh happens with a plain `fetch(..., { credentials: 'include' })`.
3. **Refresh-once-and-replay (no infinite loops):**
   - `api.js` retries a request once on `401`, after a single in-flight refresh shared by concurrent callers (`refreshInFlight`). Auth mutations (`login`, `register`, `refresh`, `logout`) skip the retry so a bad password cannot loop.
4. **One API wrapper, one error format:**
   - All requests go through `api.get/post/patch/delete/upload`, which unwraps the `{ success, data, message }` envelope and flattens Zod `errors` into one readable message for banners.
   - `FormData` uploads omit `Content-Type` so the browser adds the multipart boundary itself.
5. **RBAC in the UI mirrors the server, it does not replace it:**
   - Buttons are hidden based on `currentUserRole` and ownership, but every endpoint re-checks permissions. Hiding a button is UX, not security.
6. **Route guard + boot screen:**
   - `ProtectedRoute` waits for session restoration before redirecting, preventing a flash of `/login` for users with a valid token.
7. **Drawer instead of a second page for task details:**
   - The task, its comments and its attachments load together with `Promise.all`, and edits merge into the list state so the board stays in sync without a full refetch.

### How to Run
```bash
# terminal 1 — API
cd server && npm run dev

# terminal 2 — client
cd client && npm install && npm run dev   # http://localhost:5173
```

Production build: `cd client && npm run build` (output in `client/dist/`, gitignored).

### Common Mistakes
- Storing the refresh token in `localStorage` "because it is easier" — that hands XSS a long-lived credential.
- Showing a login redirect before `/auth/me` finishes, so a refresh looks like a logout.
- Retrying a 401 blindly on the login call, creating a refresh loop.
- Setting `Content-Type: application/json` manually on `FormData` — the multipart boundary is lost and Multer rejects the request.
- Duplicating permission logic only in the UI and assuming it is enforced.
- Building the client into the API Docker image or committing `client/dist`.

### Interview Questions
1. **Why keep the access token in memory?**
   It is short-lived and only needed per request; memory avoids persistence for XSS to read. Mirroring to `localStorage` is a trade-off to survive reloads — a stricter design would keep it in memory only and silently refresh on boot.
2. **How does silent refresh work here?**
   A request gets `401`, the wrapper calls `POST /auth/refresh` with the `httpOnly` cookie, receives a new access token, and replays the original request once. Concurrent 401s share one refresh promise.
3. **Why does the UI hide actions the API already blocks?**
   UX: no dead buttons for members. Security still lives server-side, since anyone can call the API directly.
4. **Why is the dev proxy better than allowing `localhost:5173` in CORS?**
   It keeps cookies same-origin in development and removes a CORS variable from local debugging; production still needs a real `CORS_ORIGIN` because the client is served from another host.
5. **Where would you add state management or caching next?**
   A data library (TanStack Query) for request caching, retries and invalidation, plus a small store for filters — the current `useState` approach is fine at this size but refetches more than necessary.

> Phase check: the client was built against a live API contract and the production bundle builds cleanly. Visual review in a browser is still yours to do (no browser was available in this environment).
