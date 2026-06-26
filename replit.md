# Sequence+

A professional baseball pitch sequencing analytics dashboard. Analyzes a pitcher's pitch mix by count, previous pitch, and previous two pitches — split by batter handedness.

## Run & Operate

- `cd backend && FASTAPI_PORT=8001 DATA_MODE=dev python main.py` — start FastAPI backend (port 8001)
- `PORT=8080 FASTAPI_PORT=8001 pnpm --filter @workspace/api-server run dev` — start Express proxy (port 8080, routes /api to FastAPI)
- `PORT=21473 BASE_PATH=/ pnpm --filter @workspace/sequence-plus run dev` — start Vite frontend (port 21473)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas

## Data Pipeline

```bash
# Set env vars
export DATA_MODE=dev
export DEV_PITCHER_IDS=669373   # comma-separated MLBAM IDs

# Load dev pitcher data
python backend/data_pipeline.py load_dev_data

# Full season load (one-time manual)
python backend/data_pipeline.py load_full_season

# Daily incremental update
python backend/data_pipeline.py update_daily
```

## Stack

- Frontend: React + Vite, TypeScript, Tailwind CSS
- Backend: Python FastAPI (port 8001), proxied via Express (port 8080)
- Database: DuckDB (`backend/data/sequence_plus.duckdb`)
- Data source: pybaseball / MLB Statcast
- API codegen: Orval (from OpenAPI spec at lib/api-spec/openapi.yaml)

## Where things live

- `backend/main.py` — FastAPI app
- `backend/db.py` — DuckDB connection and schema
- `backend/aggregations.py` — pitch mix aggregation logic
- `backend/data_pipeline.py` — data loading commands
- `backend/mock_data.py` — demo data (shown when DB is empty)
- `artifacts/api-server/src/app.ts` — Express proxy to FastAPI
- `artifacts/sequence-plus/src/pages/Dashboard.tsx` — main dashboard UI
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)

## Architecture decisions

- FastAPI runs on port 8001; Express at port 8080 proxies all `/api` requests to it. This keeps the TypeScript monorepo's artifact routing intact while allowing a Python backend.
- Dashboard API responses are cached in memory by `(pitcher_id, batter_hand, season)`. Cache cleared on `/refresh-dev`.
- When DuckDB has no data, mock data is returned transparently — the UI shows a "Demo Data" banner.
- Only narrow columns are stored in DuckDB (15 pitch-level fields + 7 derived). Full Statcast rows are not kept.
- Previous pitch logic is computed per plate appearance using `shift()` within `game_pk + at_bat_number` groups.

## Product

Sequence+ is a pitch sequencing analytics dashboard for scouts, coaches, and analysts. It shows how a pitcher's pitch mix changes based on count, prior pitch type, prior pitch outcome, and the prior two pitches. All views support batter handedness splits and delta vs baseline.

V1 features: Baseline pitch mix, count matrix, previous pitch matrix, previous two pitch matrix, delta vs baseline, sample sizes, mock data mode.

V2 placeholders: Location, Expected vs Actual, Pitch Tunnels, Sequence Tree.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always start FastAPI (`main.py`) before Express proxy — otherwise the proxy returns 502.
- Never run `load_full_season` automatically; it pulls the entire 2026 season from Statcast and takes ~10-20 minutes.
- If changing the OpenAPI spec, run `pnpm --filter @workspace/api-spec run codegen` before building the frontend.
- The `@workspace/db` package (Postgres/Drizzle) is not used — Sequence+ uses DuckDB via Python.
