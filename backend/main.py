import os
import sys
import json
import datetime

sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from db import init_db, has_data, get_pitcher_count, get_last_updated, set_last_updated
from player_lookup import get_pitchers as _get_pitchers
from aggregations import (
    get_baseline, get_count_matrix, get_previous_pitch_matrix, get_previous_two_pitch_matrix,
    get_runner_config_matrix, get_leverage_tier_mix, get_putaway_profile, compute_entropy_score,
    compute_blended_prediction, get_batter_pitch_type_profile, get_game_plan_deviation,
)
from mock_data import (
    MOCK_PITCHERS, get_mock_dashboard,
    MOCK_RUNNER_CONFIG_MATRIX, MOCK_LEVERAGE_TIERS, MOCK_PUTAWAY_PROFILE, MOCK_ENTROPY_SCORE,
    MOCK_BLENDED_PREDICTION, MOCK_BATTER_PROFILE, MOCK_GAME_PLAN_DEVIATION, MOCK_TODAY_PITCH_MIX,
)
from mlb_api import get_today_games, get_live_game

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

    pitchers = _get_pitchers()
    pitcher_info = next(
        (p for p in pitchers if p["pitcher_id"] == pitcher_id),
        {"pitcher_id": pitcher_id, "name": str(pitcher_id)},
    )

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


def _mock_live_game() -> dict:
    """Simulated live game: Imanaga vs Judge, count 2-1, top 4th."""
    return {
        "game_pk": 0,
        "status": "Live",
        "home_team": "Chicago Cubs",
        "away_team": "New York Yankees",
        "home_score": 2,
        "away_score": 1,
        "inning": 4,
        "inning_half": "Top",
        "outs": 1,
        "balls": 2,
        "strikes": 1,
        "on_first": True,
        "on_second": False,
        "on_third": False,
        "pitcher_id": 684007,
        "pitcher_name": "Shota Imanaga",
        "batter_id": 592450,
        "batter_name": "Aaron Judge",
        "batter_stand": "R",
        # Season stats (2026 real-ish)
        "pitcher_season_era": 2.91,
        "pitcher_season_ip": 84.1,
        "pitcher_season_k": 97,
        "pitcher_season_bb": 22,
        "pitcher_season_whip": 1.04,
        # Game stats so far
        "pitcher_game_pitches": 62,
        "pitcher_game_k": 4,
        "pitcher_game_bb": 1,
        "pitcher_game_h": 4,
        "pitcher_game_er": 1,
        # Pitch mix thrown today (for game plan deviation)
        "pitcher_game_pitch_mix": MOCK_TODAY_PITCH_MIX,
        # 3 pitches thrown in current at-bat (2 balls + 1 strike = 2-1 count)
        "current_at_bat_pitches": [
            {
                "pitch_type": "FF",
                "description": "Called Strike",
                "px": 0.18,
                "pz": 2.75,
                "pitch_number": 1,
            },
            {
                "pitch_type": "FS",
                "description": "Ball",
                "px": 0.91,
                "pz": 1.62,
                "pitch_number": 2,
            },
            {
                "pitch_type": "ST",
                "description": "Ball",
                "px": -0.88,
                "pz": 2.45,
                "pitch_number": 3,
            },
        ],
    }


@app.get("/games/today")
def games_today():
    """Return today's MLB games, with a pinned test game at the top."""
    test_game = {
        "game_pk": "test",
        "status": "live",
        "home_team": "Chicago Cubs",
        "home_abbr": "CHC",
        "away_team": "New York Yankees",
        "away_abbr": "NYY",
        "home_score": 2,
        "away_score": 1,
        "inning": 4,
        "inning_half": "Top",
        "outs": 1,
        "start_time": None,
        "current_pitcher_name": "Shota Imanaga",
        "current_pitcher_id": 684007,
    }
    try:
        real_games = get_today_games()
    except Exception:
        real_games = []
    return [test_game] + real_games


@app.get("/games/test/live")
def game_test_live():
    """Return simulated live game data for UI testing."""
    return _mock_live_game()


@app.get("/games/test/predictions")
def game_test_predictions(
    pitcher_id: int = Query(default=684007),
    count: str = Query(default=None),
    prev_pitch: str = Query(default=None),
    prev2_pitch: str = Query(default=None),
    batter_hand: str = Query(default=None),
):
    """Return predictions for the test game (delegates to real prediction logic)."""
    return game_predictions(
        game_pk=0,
        pitcher_id=pitcher_id,
        count=count,
        prev_pitch=prev_pitch,
        prev2_pitch=prev2_pitch,
        batter_hand=batter_hand,
    )


@app.get("/games/test/game-plan-deviation")
def game_test_deviation(pitcher_id: int = Query(default=684007)):
    """Return game plan deviation for the test game."""
    if not has_data():
        return MOCK_GAME_PLAN_DEVIATION
    try:
        result = get_game_plan_deviation(pitcher_id, 2026, MOCK_TODAY_PITCH_MIX)
        return result
    except Exception:
        return MOCK_GAME_PLAN_DEVIATION


@app.get("/games/{game_pk}/live")
def game_live(game_pk: int):
    """Return live game state for a given game."""
    try:
        return get_live_game(game_pk)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"MLB API error: {str(e)}")


@app.get("/games/{game_pk}/predictions")
def game_predictions(
    game_pk: int,
    pitcher_id: int = Query(...),
    count: str = Query(default=None),
    prev_pitch: str = Query(default=None),
    prev2_pitch: str = Query(default=None),
    batter_hand: str = Query(default=None),
):
    """Return pitch predictions for three models + blended model based on current game state."""
    if not has_data():
        return {
            "count_model": [], "prev_pitch_model": [], "prev2_pitch_model": [],
            "count_model_n": 0, "prev_pitch_model_n": 0, "prev2_pitch_model_n": 0,
            **MOCK_BLENDED_PREDICTION,
        }

    hand = batter_hand if batter_hand in ("L", "R") else "ALL"

    try:
        baseline = get_baseline(pitcher_id, hand, 2026)
        if not baseline and hand != "ALL":
            hand = "ALL"
            baseline = get_baseline(pitcher_id, hand, 2026)
        if not baseline:
            return {
                "count_model": [], "prev_pitch_model": [], "prev2_pitch_model": [],
                "count_model_n": 0, "prev_pitch_model_n": 0, "prev2_pitch_model_n": 0,
            }

        def _to_predictions(matrix_rows: list[dict], context_key: str) -> tuple[list[dict], int]:
            for row in matrix_rows:
                if row["context"] == context_key:
                    return (
                        [
                            {
                                "pitch_type": p["pitch_type"],
                                "pitch_name": p["pitch_name"],
                                "pct": p["pct"],
                            }
                            for p in row["pitches"]
                        ],
                        int(row.get("n", 0)),
                    )
            return [], 0

        count_model: list[dict] = []
        count_model_n: int = 0
        if count:
            matrix = get_count_matrix(pitcher_id, hand, 2026, baseline)
            count_model, count_model_n = _to_predictions(matrix, count)

        prev_pitch_model: list[dict] = []
        prev_pitch_model_n: int = 0
        if prev_pitch:
            matrix = get_previous_pitch_matrix(pitcher_id, hand, 2026, baseline)
            prev_pitch_model, prev_pitch_model_n = _to_predictions(matrix, prev_pitch)
        else:
            matrix = get_previous_pitch_matrix(pitcher_id, hand, 2026, baseline)
            prev_pitch_model, prev_pitch_model_n = _to_predictions(matrix, "First Pitch")

        prev2_pitch_model: list[dict] = []
        prev2_pitch_model_n: int = 0
        if prev2_pitch:
            matrix = get_previous_two_pitch_matrix(pitcher_id, hand, 2026, baseline)
            prev2_pitch_model, prev2_pitch_model_n = _to_predictions(matrix, prev2_pitch)

        # Blended prediction
        blended = compute_blended_prediction(
            pitcher_id=pitcher_id,
            batter_hand=hand,
            season=2026,
            count=count,
            prev_pitch_key=prev_pitch,
            prev2_pitch_key=prev2_pitch,
        )

        result = {
            "count_model": count_model,
            "count_model_n": count_model_n,
            "prev_pitch_model": prev_pitch_model,
            "prev_pitch_model_n": prev_pitch_model_n,
            "prev2_pitch_model": prev2_pitch_model,
            "prev2_pitch_model_n": prev2_pitch_model_n,
        }
        if blended:
            result.update(blended)
        return result

    except Exception:
        return {
            "count_model": [], "prev_pitch_model": [], "prev2_pitch_model": [],
            "count_model_n": 0, "prev_pitch_model_n": 0, "prev2_pitch_model_n": 0,
        }


@app.get("/games/{game_pk}/game-plan-deviation")
def game_deviation(
    game_pk: int,
    pitcher_id: int = Query(...),
    today_mix: str = Query(default=None),
):
    """Return how today's pitch mix deviates from the pitcher's season baseline."""
    if not has_data():
        return MOCK_GAME_PLAN_DEVIATION
    try:
        if today_mix:
            today_pitches = json.loads(today_mix)
        else:
            today_pitches = []
        result = get_game_plan_deviation(pitcher_id, 2026, today_pitches)
        return result
    except Exception:
        return MOCK_GAME_PLAN_DEVIATION


@app.get("/batters/{batter_id}/pitch-profile")
def batter_pitch_profile(
    batter_id: int,
    season: int = Query(default=2026),
    batter_name: str = Query(default=None),
):
    """Return batter pitch-type profile from the pitches table."""
    if not has_data():
        return MOCK_BATTER_PROFILE
    try:
        result = get_batter_pitch_type_profile(batter_id, season)
        # If no data in DB, fall back to mock for known test batter
        if not result["pitch_type_profile"]:
            if batter_id == 592450:  # Aaron Judge
                return MOCK_BATTER_PROFILE
            return result
        # Populate batter_name from query param if provided
        if batter_name and not result.get("batter_name"):
            result["batter_name"] = batter_name
        return result
    except Exception:
        return MOCK_BATTER_PROFILE


@app.get("/runner-config-matrix")
def runner_config_matrix_endpoint(
    pitcher_id: int = Query(...),
    batter_hand: str = Query(default="ALL"),
    season: int = Query(default=2026),
):
    """Return pitch mix grouped by runner configuration."""
    if batter_hand not in ("L", "R", "ALL"):
        raise HTTPException(status_code=400, detail="batter_hand must be L, R, or ALL")
    if not has_data():
        return MOCK_RUNNER_CONFIG_MATRIX
    try:
        return get_runner_config_matrix(pitcher_id, batter_hand, season)
    except Exception:
        return MOCK_RUNNER_CONFIG_MATRIX


@app.get("/leverage-tiers")
def leverage_tiers_endpoint(
    pitcher_id: int = Query(...),
    batter_hand: str = Query(default="ALL"),
    season: int = Query(default=2026),
):
    """Return pitch mix broken down by count leverage tier (hitter/pitcher/neutral)."""
    if batter_hand not in ("L", "R", "ALL"):
        raise HTTPException(status_code=400, detail="batter_hand must be L, R, or ALL")
    if not has_data():
        return MOCK_LEVERAGE_TIERS
    try:
        return get_leverage_tier_mix(pitcher_id, batter_hand, season)
    except Exception:
        return MOCK_LEVERAGE_TIERS


@app.get("/putaway-profile")
def putaway_profile_endpoint(
    pitcher_id: int = Query(...),
    batter_hand: str = Query(default="ALL"),
    season: int = Query(default=2026),
):
    """Return two-strike pitch tendencies (usage, whiff%, CSW%)."""
    if batter_hand not in ("L", "R", "ALL"):
        raise HTTPException(status_code=400, detail="batter_hand must be L, R, or ALL")
    if not has_data():
        return MOCK_PUTAWAY_PROFILE
    try:
        result = get_putaway_profile(pitcher_id, batter_hand, season)
        if result["total_n"] == 0:
            return MOCK_PUTAWAY_PROFILE
        return result
    except Exception:
        return MOCK_PUTAWAY_PROFILE


@app.get("/entropy-score")
def entropy_score_endpoint(
    pitcher_id: int = Query(...),
    batter_hand: str = Query(default="ALL"),
    season: int = Query(default=2026),
):
    """Return pitch entropy score (predictability metric)."""
    if batter_hand not in ("L", "R", "ALL"):
        raise HTTPException(status_code=400, detail="batter_hand must be L, R, or ALL")
    if not has_data():
        return MOCK_ENTROPY_SCORE
    try:
        result = compute_entropy_score(pitcher_id, batter_hand, season)
        if result is None:
            return MOCK_ENTROPY_SCORE
        return result
    except Exception:
        return MOCK_ENTROPY_SCORE


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("FASTAPI_PORT", "8001"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
