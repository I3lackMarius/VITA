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
- `GET /transactions?type=income|expense&from=YYYY-MM-DD&to=YYYY-MM-DD&limit=50`
- `GET /summary?range=MTD|YTD|LAST_MONTH`

## Tasks API

Base path: `/api/v1/tasks`

Endpoints:

- `POST /`
- `GET /?completed=true|false&limit=50`
- `PATCH /:id`

## Goals API

Base path: `/api/v1/goals`

Endpoints:

- `POST /`
- `GET /`
- `PATCH /:id`

## Environment variables

Backend:

- `MONGO_URL` (default: `mongodb://mongo:27017/vita`)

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
