"""
Data pipeline for Sequence+.

Commands:
  python data_pipeline.py load_dev_data     - Load dev pitcher data
  python data_pipeline.py load_full_season  - Load full 2026 season (manual only)
  python data_pipeline.py update_daily      - Append yesterday/today data
"""
import os
import sys
import datetime
import pandas as pd
import pybaseball
from db import get_connection, init_db, set_last_updated, DB_PATH, PARQUET_PATH


KEEP_COLS = [
    "game_date", "game_pk", "pitcher", "player_name", "batter",
    "stand", "p_throws", "balls", "strikes", "pitch_type", "pitch_name",
    "description", "events", "at_bat_number", "pitch_number",
    "on_1b", "on_2b", "on_3b",
]


OUTCOME_MAP = {
    "called_strike": "Called Strike",
    "swinging_strike": "Swinging Strike",
    "swinging_strike_blocked": "Swinging Strike",
    "foul": "Foul",
    "foul_tip": "Foul",
    "foul_bunt": "Foul",
    "ball": "Ball",
    "blocked_ball": "Ball",
    "pitchout": "Ball",
    "hit_into_play": "In Play",
    "hit_by_pitch": "HBP",
}


def normalize_description(desc: str) -> str:
    if pd.isna(desc):
        return "Other"
    return OUTCOME_MAP.get(str(desc).lower(), "Other")


def process_df(df: pd.DataFrame) -> pd.DataFrame:
    """Clean, narrow, and derive columns for a raw statcast DataFrame."""
    if df is None or df.empty:
        return pd.DataFrame()

    # Keep only available columns
    available = [c for c in KEEP_COLS if c in df.columns]
    df = df[available].copy()

    # Sort
    sort_cols = [c for c in ["game_date", "game_pk", "at_bat_number", "pitch_number"] if c in df.columns]
    df = df.sort_values(sort_cols).reset_index(drop=True)

    # Count column
    if "balls" in df.columns and "strikes" in df.columns:
        df["count"] = df["balls"].astype(str) + "-" + df["strikes"].astype(str)
    else:
        df["count"] = None

    # Normalize description to friendly outcome
    if "description" in df.columns:
        df["description_norm"] = df["description"].apply(normalize_description)
    else:
        df["description_norm"] = "Other"

    # Previous pitch logic within each plate appearance
    group_keys = [c for c in ["game_pk", "at_bat_number"] if c in df.columns]
    if group_keys and "pitch_type" in df.columns:
        df["prior_pitch_type"] = df.groupby(group_keys)["pitch_type"].shift(1)
        df["prior_pitch_description"] = df.groupby(group_keys)["description_norm"].shift(1)
        df["prior2_pitch_type"] = df.groupby(group_keys)["pitch_type"].shift(2)
        df["prior2_pitch_description"] = df.groupby(group_keys)["description_norm"].shift(2)
    else:
        df["prior_pitch_type"] = None
        df["prior_pitch_description"] = None
        df["prior2_pitch_type"] = None
        df["prior2_pitch_description"] = None

    # Sequence keys
    def make_prior_key(row):
        if pd.isna(row.get("prior_pitch_type")):
            return "First Pitch"
        return f"{row['prior_pitch_type']} | {row.get('prior_pitch_description', 'Other')}"

    def make_prior2_key(row):
        if pd.isna(row.get("prior2_pitch_type")):
            return "First Pitch"
        p2 = f"{row['prior2_pitch_type']} | {row.get('prior2_pitch_description', 'Other')}"
        p1 = f"{row.get('prior_pitch_type', '?')} | {row.get('prior_pitch_description', 'Other')}"
        return f"{p2} \u2192 {p1}"

    df["prior_sequence_key"] = df.apply(make_prior_key, axis=1)
    df["prior2_sequence_key"] = df.apply(make_prior2_key, axis=True)

    # Drop helper column
    df = df.drop(columns=["description_norm"], errors="ignore")

    # Ensure required columns exist with None if missing
    for col in KEEP_COLS + ["count", "prior_pitch_type", "prior_pitch_description",
                             "prior2_pitch_type", "prior2_pitch_description",
                             "prior_sequence_key", "prior2_sequence_key"]:
        if col not in df.columns:
            df[col] = None

    return df


def upsert_df(df: pd.DataFrame):
    """Upsert a processed DataFrame into DuckDB."""
    if df.empty:
        print("No data to upsert.")
        return

    con = get_connection()

    # Create temp table
    con.execute("CREATE OR REPLACE TEMP TABLE staging AS SELECT * FROM df")

    # Upsert via delete + insert
    con.execute("""
        DELETE FROM pitches
        WHERE (game_pk, at_bat_number, pitch_number, pitcher) IN (
            SELECT game_pk, at_bat_number, pitch_number, pitcher FROM staging
        )
    """)
    con.execute("""
        INSERT INTO pitches SELECT
            game_date, game_pk, pitcher, player_name, batter,
            stand, p_throws, balls, strikes, pitch_type, pitch_name,
            description, events, at_bat_number, pitch_number,
            count, prior_pitch_type, prior_pitch_description,
            prior2_pitch_type, prior2_pitch_description,
            prior_sequence_key, prior2_sequence_key,
            on_1b, on_2b, on_3b
        FROM staging
    """)
    count = con.execute("SELECT COUNT(*) FROM pitches").fetchone()[0]
    con.close()
    print(f"DB now has {count:,} pitches.")


def save_parquet(df: pd.DataFrame):
    """Save the full narrow dataset to Parquet."""
    if not df.empty:
        df.to_parquet(str(PARQUET_PATH), index=False)
        print(f"Saved {len(df):,} rows to {PARQUET_PATH}")


def load_dev_data():
    """Load data for DEV_PITCHER_IDS."""
    pybaseball.cache.enable()
    ids_env = os.environ.get("DEV_PITCHER_IDS", "669373")
    pitcher_ids = [int(x.strip()) for x in ids_env.split(",") if x.strip()]
    print(f"Loading dev data for pitchers: {pitcher_ids}")

    init_db()
    all_dfs = []
    for pid in pitcher_ids:
        print(f"  Fetching pitcher {pid}...")
        try:
            raw = pybaseball.statcast_pitcher("2026-01-01", "2026-12-31", player_id=pid)
            if raw is not None and not raw.empty:
                processed = process_df(raw)
                all_dfs.append(processed)
                print(f"    Got {len(raw):,} raw rows -> {len(processed):,} processed")
            else:
                print(f"    No data returned for pitcher {pid}")
        except Exception as e:
            print(f"    Error fetching pitcher {pid}: {e}")

    if all_dfs:
        combined = pd.concat(all_dfs, ignore_index=True)
        upsert_df(combined)
        save_parquet(combined)
        ts = datetime.datetime.utcnow().isoformat()
        set_last_updated(ts)
        print(f"Dev data load complete. Last updated: {ts}")
    else:
        print("No data loaded.")


def load_full_season():
    """Load full 2026 season data. Manual only — do not run automatically."""
    pybaseball.cache.enable()
    print("Loading FULL 2026 season data. This will take a while...")
    init_db()

    start = "2026-03-01"
    end = datetime.date.today().isoformat()

    try:
        raw = pybaseball.statcast(start_dt=start, end_dt=end)
        if raw is None or raw.empty:
            print("No data returned.")
            return
        print(f"Got {len(raw):,} raw rows")
        processed = process_df(raw)
        upsert_df(processed)
        save_parquet(processed)
        ts = datetime.datetime.utcnow().isoformat()
        set_last_updated(ts)
        print(f"Full season load complete. Last updated: {ts}")
    except Exception as e:
        print(f"Error: {e}")
        raise


def update_daily():
    """Append yesterday and today's data (incremental update)."""
    pybaseball.cache.enable()
    today = datetime.date.today()
    yesterday = today - datetime.timedelta(days=1)
    print(f"Updating daily data: {yesterday} to {today}")

    init_db()
    try:
        raw = pybaseball.statcast(start_dt=str(yesterday), end_dt=str(today))
        if raw is None or raw.empty:
            print("No new data.")
            return
        print(f"Got {len(raw):,} raw rows")
        processed = process_df(raw)
        upsert_df(processed)
        ts = datetime.datetime.utcnow().isoformat()
        set_last_updated(ts)
        print(f"Daily update complete. Last updated: {ts}")
    except Exception as e:
        print(f"Error: {e}")
        raise


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else None
    if cmd == "load_dev_data":
        load_dev_data()
    elif cmd == "load_full_season":
        load_full_season()
    elif cmd == "update_daily":
        update_daily()
    else:
        print("Usage: python data_pipeline.py [load_dev_data|load_full_season|update_daily]")
        sys.exit(1)
