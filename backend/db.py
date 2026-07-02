import os
import duckdb
from pathlib import Path

DATA_DIR = Path(__file__).parent.parent / "backend" / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = DATA_DIR / "sequence_plus.duckdb"
PARQUET_PATH = DATA_DIR / "statcast_2026_narrow.parquet"


def get_connection() -> duckdb.DuckDBPyConnection:
    """Get a new DuckDB connection."""
    return duckdb.connect(str(DB_PATH))


def init_db():
    """Initialize the DuckDB schema."""
    con = get_connection()
    con.execute("""
        CREATE TABLE IF NOT EXISTS pitches (
            game_date DATE,
            game_pk BIGINT,
            pitcher BIGINT,
            player_name VARCHAR,
            batter BIGINT,
            stand VARCHAR,
            p_throws VARCHAR,
            balls INTEGER,
            strikes INTEGER,
            pitch_type VARCHAR,
            pitch_name VARCHAR,
            description VARCHAR,
            events VARCHAR,
            at_bat_number INTEGER,
            pitch_number INTEGER,
            count VARCHAR,
            prior_pitch_type VARCHAR,
            prior_pitch_description VARCHAR,
            prior2_pitch_type VARCHAR,
            prior2_pitch_description VARCHAR,
            prior_sequence_key VARCHAR,
            prior2_sequence_key VARCHAR,
            on_1b BIGINT,
            on_2b BIGINT,
            on_3b BIGINT,
            plate_x DOUBLE,
            plate_z DOUBLE,
            zone INTEGER,
            launch_speed DOUBLE,
            launch_angle DOUBLE,
            estimated_woba_using_speedangle DOUBLE,
            woba_value DOUBLE,
            delta_run_exp DOUBLE,
            PRIMARY KEY (game_pk, at_bat_number, pitch_number, pitcher)
        )
    """)
    # Migrate: add new columns if they don't exist yet (existing DBs)
    existing = {row[1] for row in con.execute("PRAGMA table_info(pitches)").fetchall()}
    new_cols = [
        ("on_1b", "BIGINT"),
        ("on_2b", "BIGINT"),
        ("on_3b", "BIGINT"),
        ("plate_x", "DOUBLE"),
        ("plate_z", "DOUBLE"),
        ("zone", "INTEGER"),
        ("launch_speed", "DOUBLE"),
        ("launch_angle", "DOUBLE"),
        ("estimated_woba_using_speedangle", "DOUBLE"),
        ("woba_value", "DOUBLE"),
        ("delta_run_exp", "DOUBLE"),
    ]
    for col, dtype in new_cols:
        if col not in existing:
            con.execute(f"ALTER TABLE pitches ADD COLUMN {col} {dtype}")
    con.execute("""
        CREATE TABLE IF NOT EXISTS meta (
            key VARCHAR PRIMARY KEY,
            value VARCHAR
        )
    """)
    con.close()


def has_data() -> bool:
    """Check if the database has any pitch data."""
    try:
        con = get_connection()
        result = con.execute("SELECT COUNT(*) FROM pitches").fetchone()
        con.close()
        return result[0] > 0
    except Exception:
        return False


def get_pitcher_count() -> int:
    """Get number of distinct pitchers in the DB."""
    try:
        con = get_connection()
        result = con.execute("SELECT COUNT(DISTINCT pitcher) FROM pitches").fetchone()
        con.close()
        return result[0]
    except Exception:
        return 0


def get_last_updated() -> str | None:
    """Get last updated timestamp from meta table."""
    try:
        con = get_connection()
        result = con.execute("SELECT value FROM meta WHERE key = 'last_updated'").fetchone()
        con.close()
        return result[0] if result else None
    except Exception:
        return None


def set_last_updated(ts: str):
    """Set last updated timestamp in meta table."""
    con = get_connection()
    con.execute("""
        INSERT OR REPLACE INTO meta (key, value) VALUES ('last_updated', ?)
    """, [ts])
    con.close()
