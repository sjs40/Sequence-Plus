from db import get_connection


def get_pitchers() -> list[dict]:
    """Return list of pitchers available in the DB."""
    try:
        con = get_connection()
        rows = con.execute("""
            SELECT DISTINCT pitcher as pitcher_id, player_name as name
            FROM pitches
            ORDER BY player_name
        """).fetchall()
        con.close()
        return [{"pitcher_id": r[0], "name": r[1]} for r in rows]
    except Exception:
        return []
