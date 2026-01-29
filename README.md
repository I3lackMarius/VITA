# VITA

Backend + telemetry monorepo for the VITA project.

## What's included

- **Backend API** (Node.js/Express + MongoDB)
- **Shared package** for common types/constants
- **Telemetry package** (OpenTelemetry SDK + Prometheus exporter)
- **Docker Compose** for local development

## Quick start (Docker)

From the repo root:

```powershell
# rebuild everything and start

docker compose down -v
docker compose up --build
```

Services:

- **Backend**: http://localhost:3001
- **MongoDB**: mongodb://localhost:27017
- **Frontend**: placeholder container (exits immediately)

Health check:

```powershell
Invoke-RestMethod http://localhost:3001/health
```

## Dashboard API

Base path: `/api/v1/dashboard`

Response format:

```json
{ "ok": true, "data": { ... } }
```

```json
{ "ok": false, "error": { "message": "..." } }
```

Authentication:

- If `API_KEY` is set, pass it via `x-api-key` header (or `Authorization: Bearer <key>`).

Endpoints:

- `GET /status`
- `GET /finance-snapshot?range=MTD|YTD`
- `GET /tasks-focus`
- `GET /goal-progress`
- `GET /personal-state`
- `GET /system-insights?window=7`
- `GET /homepage?range=MTD&window=7`

Example:

```powershell
Invoke-RestMethod http://localhost:3001/api/v1/dashboard/finance-snapshot
```

## Personal API

Base path: `/api/v1/personal`

Endpoints:

- `GET /state`
- `POST /checkins`
- `GET /habits`
- `POST /habits`
- `POST /habits/:id/logs`

Example:

```powershell
Invoke-RestMethod http://localhost:3001/api/v1/personal/state
```

## Finance API

Base path: `/api/v1/finance`

Endpoints:

- `POST /transactions`
- `GET /transactions?type=income|expense&category=food&from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&limit=50&sort=desc`
- `GET /summary?range=MTD|YTD|LAST_MONTH`

## Tasks API

Base path: `/api/v1/tasks`

Endpoints:

- `POST /`
- `GET /?completed=true|false&search=budget&dueFrom=YYYY-MM-DD&dueTo=YYYY-MM-DD&page=1&limit=50`
- `PATCH /:id`

## Goals API

Base path: `/api/v1/goals`

Endpoints:

- `POST /`
- `GET /?category=finanza&page=1&limit=50`
- `PATCH /:id`

## Alerts API

Base path: `/api/v1/alerts`

Endpoints:

- `GET /?status=active|resolved&page=1&limit=50`
- `PATCH /:id/resolve`

## Environment variables

Backend:

- `MONGO_URL` (default: `mongodb://mongo:27017/vita`)
- `API_KEY` (optional, protects /api/v1/* when set)
- `ALERT_FINANCE_RATIO` (default: 1.05)
- `ALERT_TASKS_OVERDUE_THRESHOLD` (default: 1)
- `ALERT_SYSTEM_ERROR_THRESHOLD` (default: 1)
- `ALERT_PERSONAL_CHECKIN_GRACE_DAYS` (default: 0)

Telemetry (optional):

- `OTEL_EXPORTER_OTLP_ENDPOINT` (default: `http://tempo:4318/v1/traces`)
- `OTEL_METRICS_EXPORTER_PORT` (default: `9464`)

## Dev notes

- The backend runs in **dev mode** via `nodemon` + `ts-node` when started by Docker Compose.
- The telemetry package is installed during Docker build so the backend can import it directly.
- There is no root `package.json`; install dependencies per-package if you want to run without Docker.

## Useful commands

```powershell
# View backend logs

docker compose logs -f backend

# Stop and remove everything

docker compose down -v
```

## Project structure

```
apps/
  backend/
packages/
  shared/
  telemetry/
```
## Frontend (Next.js)

The frontend lives in `apps/frontend` and consumes the dashboard endpoints.

Run with Docker:

```powershell
docker compose up --build
```

Or locally:

```powershell
cd apps/frontend
npm install
npm run dev
```

Environment:

- `API_BASE_URL` (default: `http://localhost:3001`)
