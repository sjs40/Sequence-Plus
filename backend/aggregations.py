from db import get_connection


COUNT_ORDER = ["0-0", "1-0", "0-1", "2-0", "1-1", "0-2", "3-0", "2-1", "1-2", "3-1", "2-2", "3-2"]


def _build_stand_filter(batter_hand: str) -> tuple[str, list]:
    """Build SQL WHERE clause fragment for batter handedness."""
    if batter_hand in ("L", "R"):
        return "AND stand = ?", [batter_hand]
    return "", []


def get_baseline(pitcher_id: int, batter_hand: str, season: int) -> list[dict]:
    """Baseline pitch mix for pitcher."""
    con = get_connection()
    stand_sql, stand_params = _build_stand_filter(batter_hand)
    params = [pitcher_id, season] + stand_params

    rows = con.execute(f"""
        SELECT
            pitch_type,
            MAX(pitch_name) as pitch_name,
            COUNT(*) as n,
            ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) as pct
        FROM pitches
        WHERE pitcher = ?
          AND YEAR(game_date) = ?
          AND pitch_type IS NOT NULL
          AND pitch_type != ''
          {stand_sql}
        GROUP BY pitch_type
        ORDER BY n DESC
    """, params).fetchall()
    con.close()

    return [
        {
            "pitch_type": r[0],
            "pitch_name": r[1] or r[0],
            "n": r[2],
            "pct": float(r[3]),
            "delta_vs_baseline": None,
        }
        for r in rows
    ]


def get_count_matrix(pitcher_id: int, batter_hand: str, season: int, baseline: list[dict]) -> list[dict]:
    """Pitch mix broken down by count."""
    con = get_connection()
    stand_sql, stand_params = _build_stand_filter(batter_hand)
    params = [pitcher_id, season] + stand_params

    rows = con.execute(f"""
        SELECT
            count,
            pitch_type,
            MAX(pitch_name) as pitch_name,
            COUNT(*) as n,
            ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY count), 1) as pct
        FROM pitches
        WHERE pitcher = ?
          AND YEAR(game_date) = ?
          AND pitch_type IS NOT NULL
          AND pitch_type != ''
          AND count IS NOT NULL
          {stand_sql}
        GROUP BY count, pitch_type
        ORDER BY count, n DESC
    """, params).fetchall()
    con.close()

    baseline_map = {e["pitch_type"]: e["pct"] for e in baseline}

    # Group by count
    count_groups: dict[str, dict] = {}
    count_totals: dict[str, int] = {}
    for r in rows:
        c = r[0]
        if c not in count_groups:
            count_groups[c] = []
            count_totals[c] = 0
        delta = round(float(r[4]) - baseline_map.get(r[1], 0.0), 1)
        count_groups[c].append({
            "pitch_type": r[1],
            "pitch_name": r[2] or r[1],
            "n": r[3],
            "pct": float(r[4]),
            "delta_vs_baseline": delta,
        })
        count_totals[c] = count_totals.get(c, 0) + r[3]

    # Sort by canonical count order
    result = []
    all_counts = list(count_groups.keys())
    ordered = [c for c in COUNT_ORDER if c in all_counts] + [c for c in all_counts if c not in COUNT_ORDER]
    for c in ordered:
        result.append({
            "context": c,
            "n": sum(p["n"] for p in count_groups[c]),
            "pitches": count_groups[c],
        })
    return result


def get_previous_pitch_matrix(pitcher_id: int, batter_hand: str, season: int, baseline: list[dict]) -> list[dict]:
    """Pitch mix by prior pitch sequence key."""
    con = get_connection()
    stand_sql, stand_params = _build_stand_filter(batter_hand)
    params = [pitcher_id, season] + stand_params

    rows = con.execute(f"""
        SELECT
            prior_sequence_key,
            pitch_type,
            MAX(pitch_name) as pitch_name,
            COUNT(*) as n,
            ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY prior_sequence_key), 1) as pct
        FROM pitches
        WHERE pitcher = ?
          AND YEAR(game_date) = ?
          AND pitch_type IS NOT NULL
          AND pitch_type != ''
          AND prior_sequence_key IS NOT NULL
          {stand_sql}
        GROUP BY prior_sequence_key, pitch_type
        ORDER BY prior_sequence_key, n DESC
    """, params).fetchall()
    con.close()

    baseline_map = {e["pitch_type"]: e["pct"] for e in baseline}

    groups: dict[str, list] = {}
    for r in rows:
        key = r[0]
        if key not in groups:
            groups[key] = []
        delta = round(float(r[4]) - baseline_map.get(r[1], 0.0), 1)
        groups[key].append({
            "pitch_type": r[1],
            "pitch_name": r[2] or r[1],
            "n": r[3],
            "pct": float(r[4]),
            "delta_vs_baseline": delta,
        })

    # Sort: First Pitch first, then by total n desc
    result = []
    if "First Pitch" in groups:
        result.append({
            "context": "First Pitch",
            "n": sum(p["n"] for p in groups["First Pitch"]),
            "pitches": groups["First Pitch"],
        })
    for key in sorted([k for k in groups if k != "First Pitch"],
                      key=lambda k: sum(p["n"] for p in groups[k]), reverse=True):
        result.append({
            "context": key,
            "n": sum(p["n"] for p in groups[key]),
            "pitches": groups[key],
        })
    return result


def get_previous_two_pitch_matrix(pitcher_id: int, batter_hand: str, season: int, baseline: list[dict]) -> list[dict]:
    """Pitch mix by prior two-pitch sequence key."""
    con = get_connection()
    stand_sql, stand_params = _build_stand_filter(batter_hand)
    params = [pitcher_id, season] + stand_params

    rows = con.execute(f"""
        SELECT
            prior2_sequence_key,
            pitch_type,
            MAX(pitch_name) as pitch_name,
            COUNT(*) as n,
            ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY prior2_sequence_key), 1) as pct
        FROM pitches
        WHERE pitcher = ?
          AND YEAR(game_date) = ?
          AND pitch_type IS NOT NULL
          AND pitch_type != ''
          AND prior2_sequence_key IS NOT NULL
          AND prior2_sequence_key != 'First Pitch'
          {stand_sql}
        GROUP BY prior2_sequence_key, pitch_type
        ORDER BY prior2_sequence_key, n DESC
    """, params).fetchall()
    con.close()

    baseline_map = {e["pitch_type"]: e["pct"] for e in baseline}

    groups: dict[str, list] = {}
    for r in rows:
        key = r[0]
        if key not in groups:
            groups[key] = []
        delta = round(float(r[4]) - baseline_map.get(r[1], 0.0), 1)
        groups[key].append({
            "pitch_type": r[1],
            "pitch_name": r[2] or r[1],
            "n": r[3],
            "pct": float(r[4]),
            "delta_vs_baseline": delta,
        })

    # Sort by total n desc
    result = sorted(
        [{"context": k, "n": sum(p["n"] for p in groups[k]), "pitches": groups[k]}
         for k in groups],
        key=lambda r: r["n"],
        reverse=True
    )
    return result
