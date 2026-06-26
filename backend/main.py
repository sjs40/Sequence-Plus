import os
import sys
import datetime

sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from db import init_db, has_data, get_pitcher_count, get_last_updated, set_last_updated
from player_lookup import get_pitchers as _get_pitchers
from aggregations import get_baseline, get_count_matrix, get_previous_pitch_matrix, get_previous_two_pitch_matrix
from mock_data import MOCK_PITCHERS, get_mock_dashboard

DATA_MODE = os.environ.get("DATA_MODE", "dev").lower()

app = FastAPI(title="Sequence+ API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory response cache: keyed by (pitcher_id, batter_hand, season)
_cache: dict[tuple, dict] = {}


def _cache_key(pitcher_id: int, batter_hand: str, season: int) -> tuple:
    return (pitcher_id, batter_hand, season)


def _invalidate_cache():
    global _cache
    _cache = {}


@app.on_event("startup")
def on_startup():
    try:
        init_db()
    except Exception as e:
        print(f"DB init warning: {e}")


@app.get("/healthz")
def health_check():
    data_exists = has_data()
    count = get_pitcher_count()
    return {
        "status": "ok",
        "data_mode": DATA_MODE,
        "has_data": data_exists,
        "pitcher_count": count,
    }


@app.get("/pitchers")
def get_pitchers_endpoint():
    """Return pitchers available in the database, or mock pitchers if no data."""
    if has_data():
        return _get_pitchers()
    return MOCK_PITCHERS


@app.get("/dashboard")
def get_dashboard(
    pitcher_id: int = Query(...),
    batter_hand: str = Query(default="ALL"),
    season: int = Query(default=2026),
):
    if batter_hand not in ("L", "R", "ALL"):
        raise HTTPException(status_code=400, detail="batter_hand must be L, R, or ALL")

    key = _cache_key(pitcher_id, batter_hand, season)
    if key in _cache:
        return _cache[key]

    if not has_data():
        # Return mock data prominently labeled
        data = get_mock_dashboard(pitcher_id, batter_hand, season)
        _cache[key] = data
        return data

    # Real data path
    baseline = get_baseline(pitcher_id, batter_hand, season)
    if not baseline:
        raise HTTPException(status_code=404, detail="Pitcher not found or no data for filters")

    count_matrix = get_count_matrix(pitcher_id, batter_hand, season, baseline)
    prev_pitch = get_previous_pitch_matrix(pitcher_id, batter_hand, season, baseline)
    prev_two = get_previous_two_pitch_matrix(pitcher_id, batter_hand, season, baseline)

    total_pitches = sum(e["n"] for e in baseline)

    # Fetch pitcher name
    pitchers = _get_pitchers()
    pitcher_info = next((p for p in pitchers if p["pitcher_id"] == pitcher_id), {"pitcher_id": pitcher_id, "name": str(pitcher_id)})

    result = {
        "pitcher": pitcher_info,
        "filters": {"batter_hand": batter_hand, "season": season},
        "baseline": baseline,
        "count_matrix": count_matrix,
        "previous_pitch_matrix": prev_pitch,
        "previous_two_pitch_matrix": prev_two,
        "meta": {
            "last_updated": get_last_updated(),
            "total_pitches": total_pitches,
            "is_mock": False,
            "data_mode": DATA_MODE,
        },
    }
    _cache[key] = result
    return result


@app.post("/refresh-dev")
def refresh_dev():
    """Reload dev data and rebuild the database. Dev mode only."""
    if DATA_MODE != "dev":
        raise HTTPException(status_code=403, detail="Refresh only available in dev mode")

    _invalidate_cache()

    try:
        # Import and run the data pipeline
        from data_pipeline import load_dev_data
        load_dev_data()
        ts = get_last_updated()
        return {
            "success": True,
            "message": "Dev data refreshed successfully",
            "last_updated": ts,
            "pitchers_loaded": get_pitcher_count(),
        }
    except Exception as e:
        return {
            "success": False,
            "message": f"Refresh failed: {str(e)}",
            "last_updated": None,
            "pitchers_loaded": 0,
        }


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("FASTAPI_PORT", "8001"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
