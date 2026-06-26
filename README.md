# Sequence+

A professional baseball pitch sequencing analytics dashboard. Analyzes a pitcher's pitch mix by count, previous pitch, and previous two pitches — split by batter handedness.

## Quick Start (Dev Mode)

### 1. Install backend dependencies

Python 3.12 and pip packages are installed automatically in this environment.

```bash
pip install -r backend/requirements.txt
```

### 2. Set environment variables

```bash
export DATA_MODE=dev
export DEV_PITCHER_IDS=669373
```

`DEV_PITCHER_IDS` is a comma-separated list of MLBAM pitcher IDs. Defaults to `669373` (Shane Bieber) if not set.

### 3. Load dev data

```bash
cd backend
python data_pipeline.py load_dev_data
```

This pulls 2026 Statcast data for your DEV_PITCHER_IDS from pybaseball and stores it in DuckDB.

### 4. Start the FastAPI backend

```bash
cd backend
FASTAPI_PORT=8001 DATA_MODE=dev python main.py
```

### 5. Start the Express proxy (routes /api to FastAPI)

```bash
PORT=8080 FASTAPI_PORT=8001 pnpm --filter @workspace/api-server run dev
```

### 6. Start the frontend

```bash
PORT=21473 BASE_PATH=/ pnpm --filter @workspace/sequence-plus run dev
```

Open http://localhost:21473 in your browser.

---

## Data Modes

### Dev Mode (`DATA_MODE=dev`)

- Loads only the pitchers in `DEV_PITCHER_IDS`
- Fast startup
- Uses `python data_pipeline.py load_dev_data`

### Prod Mode (`DATA_MODE=prod`)

- Loads all available 2026 Statcast data
- One-time manual load: `python data_pipeline.py load_full_season`
- Daily incremental update: `python data_pipeline.py update_daily`

**Never run `load_full_season` automatically on startup.** It takes a long time and is meant to be run once manually.

---

## Data Pipeline Commands

```bash
# Load dev pitchers only
python backend/data_pipeline.py load_dev_data

# Load full 2026 season (manual, one-time)
python backend/data_pipeline.py load_full_season

# Append yesterday/today (daily cron)
python backend/data_pipeline.py update_daily
```

---

## Architecture

```
/backend/
  main.py           FastAPI app with /api/pitchers, /api/dashboard, /api/refresh-dev
  db.py             DuckDB connection and schema
  aggregations.py   Pitch mix aggregations (baseline, count matrix, prev pitch, prev 2 pitch)
  data_pipeline.py  Data loading and processing commands
  mock_data.py      Demo data shown when no real data is loaded
  player_lookup.py  Pitcher list from DB
  requirements.txt

/backend/data/
  sequence_plus.duckdb          Pitch-level data store
  statcast_2026_narrow.parquet  Narrow Parquet backup

/artifacts/
  api-server/       Express proxy that forwards /api → FastAPI on port 8001
  sequence-plus/    React + Vite dashboard

/lib/api-spec/openapi.yaml  Source-of-truth API contract
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/healthz | Health check + data status |
| GET | /api/pitchers | List available pitchers |
| GET | /api/dashboard | Full dashboard data |
| POST | /api/refresh-dev | Reload dev data (dev mode only) |

**Dashboard query params:** `pitcher_id`, `batter_hand` (L/R/ALL), `season` (2026)

---

## MLBAM Pitcher IDs (Examples)

| Pitcher | ID |
|---------|-----|
| Shane Bieber | 669373 |
| Corbin Burnes | 605483 |
| Zac Gallen | 592789 |
| Gerrit Cole | 543037 |
| Sandy Alcantara | 645261 |

Find IDs at Baseball Savant or via `pybaseball.playerid_lookup()`.

---

## Demo Data

When no real data is loaded, the app shows mock data labeled clearly in the UI with a "Demo Data" banner. Select any pitcher from the dropdown to see the demo dashboard. Load real data with `python backend/data_pipeline.py load_dev_data` to replace mock data with real Statcast data.
