import math
from db import get_connection


COUNT_ORDER = ["0-0", "1-0", "0-1", "2-0", "1-1", "0-2", "3-0", "2-1", "1-2", "3-1", "2-2", "3-2"]

PITCH_TYPE_ORDER = ["FF", "SI", "FC", "SL", "CU", "KC", "ST", "SV", "CH", "FS", "EP", "CS", "FO"]
OUTCOME_ORDER = ["Called Strike", "Swinging Strike", "Foul", "Ball", "In Play", "HBP", "Other"]

RUNNER_CONFIG_ORDER = ["empty", "1b", "2b", "3b", "1b_2b", "1b_3b", "2b_3b", "loaded"]

_RUNNER_CONFIG_CASE = """
    CASE
        WHEN on_1b IS NULL AND on_2b IS NULL AND on_3b IS NULL THEN 'empty'
        WHEN on_1b IS NOT NULL AND on_2b IS NULL AND on_3b IS NULL THEN '1b'
        WHEN on_1b IS NULL AND on_2b IS NOT NULL AND on_3b IS NULL THEN '2b'
        WHEN on_1b IS NULL AND on_2b IS NULL AND on_3b IS NOT NULL THEN '3b'
        WHEN on_1b IS NOT NULL AND on_2b IS NOT NULL AND on_3b IS NULL THEN '1b_2b'
        WHEN on_1b IS NOT NULL AND on_2b IS NULL AND on_3b IS NOT NULL THEN '1b_3b'
        WHEN on_1b IS NULL AND on_2b IS NOT NULL AND on_3b IS NOT NULL THEN '2b_3b'
        WHEN on_1b IS NOT NULL AND on_2b IS NOT NULL AND on_3b IS NOT NULL THEN 'loaded'
        ELSE 'empty'
    END
"""

_TIER_CASE = """
    CASE
        WHEN (balls=3 AND strikes IN (0,1)) OR (balls=2 AND strikes=0) THEN 'hitter'
        WHEN balls IN (0,1) AND strikes=2 THEN 'pitcher'
        ELSE 'neutral'
    END
"""


def _prev_pitch_sort_key(context: str) -> tuple:
    if context == "First Pitch":
        return (0, 0, 0)
    if " | " in context:
        pitch, outcome = context.split(" | ", 1)
    else:
        pitch, outcome = context, ""
    pt_rank = PITCH_TYPE_ORDER.index(pitch) if pitch in PITCH_TYPE_ORDER else len(PITCH_TYPE_ORDER)
    oc_rank = OUTCOME_ORDER.index(outcome) if outcome in OUTCOME_ORDER else len(OUTCOME_ORDER)
    return (1, pt_rank, oc_rank)


def _build_stand_filter(batter_hand: str) -> tuple[str, list]:
    if batter_hand in ("L", "R"):
        return "AND stand = ?", [batter_hand]
    return "", []


# ---------------------------------------------------------------------------
# Existing aggregations (unchanged)
# ---------------------------------------------------------------------------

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

    result = sorted(
        [{"context": k, "n": sum(p["n"] for p in groups[k]), "pitches": groups[k]}
         for k in groups],
        key=lambda r: _prev_pitch_sort_key(r["context"]),
    )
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

    result = sorted(
        [{"context": k, "n": sum(p["n"] for p in groups[k]), "pitches": groups[k]}
         for k in groups],
        key=lambda r: r["n"],
        reverse=True
    )
    return result


# ---------------------------------------------------------------------------
# Feature 1: Runner Configuration Matrix
# ---------------------------------------------------------------------------

def get_runner_config_matrix(pitcher_id: int, batter_hand: str, season: int) -> list[dict]:
    """Pitch mix grouped by runner configuration (bases occupied)."""
    con = get_connection()
    stand_sql, stand_params = _build_stand_filter(batter_hand)
    params = [pitcher_id, season] + stand_params

    try:
        rows = con.execute(f"""
            SELECT
                {_RUNNER_CONFIG_CASE} as runner_config,
                pitch_type,
                MAX(pitch_name) as pitch_name,
                COUNT(*) as n,
                ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY {_RUNNER_CONFIG_CASE}), 1) as pct
            FROM pitches
            WHERE pitcher = ?
              AND YEAR(game_date) = ?
              AND pitch_type IS NOT NULL
              AND pitch_type != ''
              {stand_sql}
            GROUP BY {_RUNNER_CONFIG_CASE}, pitch_type
            ORDER BY n DESC
        """, params).fetchall()
    except Exception:
        con.close()
        return []
    con.close()

    groups: dict[str, list] = {}
    for r in rows:
        rc = r[0]
        if rc not in groups:
            groups[rc] = []
        groups[rc].append({
            "pitch_type": r[1],
            "pitch_name": r[2] or r[1],
            "n": r[3],
            "pct": float(r[4]),
        })

    result = []
    all_configs = list(groups.keys())
    ordered = [rc for rc in RUNNER_CONFIG_ORDER if rc in all_configs] + \
              [rc for rc in all_configs if rc not in RUNNER_CONFIG_ORDER]
    for rc in ordered:
        result.append({
            "runner_config": rc,
            "n": sum(p["n"] for p in groups[rc]),
            "pitches": groups[rc],
        })
    return result


# ---------------------------------------------------------------------------
# Feature 2: Count Leverage Tier Mix
# ---------------------------------------------------------------------------

def get_leverage_tier_mix(pitcher_id: int, batter_hand: str, season: int) -> list[dict]:
    """Pitch mix classified into hitter/pitcher/neutral count tiers."""
    con = get_connection()
    stand_sql, stand_params = _build_stand_filter(batter_hand)
    params = [pitcher_id, season] + stand_params

    rows = con.execute(f"""
        SELECT
            {_TIER_CASE} as tier,
            pitch_type,
            MAX(pitch_name) as pitch_name,
            COUNT(*) as n,
            ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY {_TIER_CASE}), 1) as pct
        FROM pitches
        WHERE pitcher = ?
          AND YEAR(game_date) = ?
          AND pitch_type IS NOT NULL
          AND pitch_type != ''
          {stand_sql}
        GROUP BY {_TIER_CASE}, pitch_type
        ORDER BY n DESC
    """, params).fetchall()
    con.close()

    groups: dict[str, list] = {}
    totals: dict[str, int] = {}
    for r in rows:
        tier = r[0]
        if tier not in groups:
            groups[tier] = []
            totals[tier] = 0
        groups[tier].append({
            "pitch_type": r[1],
            "pitch_name": r[2] or r[1],
            "n": r[3],
            "pct": float(r[4]),
        })
        totals[tier] = totals.get(tier, 0) + r[3]

    result = []
    for tier in ["hitter", "pitcher", "neutral"]:
        pitches = groups.get(tier, [])
        result.append({
            "tier": tier,
            "total_n": totals.get(tier, 0),
            "pitches": pitches,
        })
    return result


# ---------------------------------------------------------------------------
# Feature 3: Put-Away Profile (two-strike pitches)
# ---------------------------------------------------------------------------

def get_putaway_profile(pitcher_id: int, batter_hand: str, season: int) -> dict:
    """Two-strike pitch tendencies: usage, whiff%, CSW%."""
    con = get_connection()
    stand_sql, stand_params = _build_stand_filter(batter_hand)
    params = [pitcher_id, season] + stand_params

    rows = con.execute(f"""
        SELECT
            pitch_type,
            MAX(pitch_name) as pitch_name,
            COUNT(*) as n,
            ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) as usage_pct,
            ROUND(
                SUM(CASE WHEN description IN (
                    'swinging_strike', 'swinging_strike_blocked', 'missed_bunt', 'swinging_pitchout'
                ) THEN 1 ELSE 0 END) * 100.0 /
                NULLIF(SUM(CASE WHEN description IN (
                    'swinging_strike', 'swinging_strike_blocked', 'missed_bunt', 'swinging_pitchout',
                    'foul', 'foul_tip', 'foul_bunt', 'bunt_foul_tip',
                    'hit_into_play'
                ) THEN 1 ELSE 0 END), 0),
            1) as whiff_pct,
            ROUND(
                SUM(CASE WHEN description IN (
                    'called_strike', 'automatic_strike',
                    'swinging_strike', 'swinging_strike_blocked', 'missed_bunt', 'swinging_pitchout'
                ) THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
            1) as csw_pct
        FROM pitches
        WHERE pitcher = ?
          AND YEAR(game_date) = ?
          AND strikes = 2
          AND pitch_type IS NOT NULL
          AND pitch_type != ''
          {stand_sql}
        GROUP BY pitch_type
        ORDER BY n DESC
    """, params).fetchall()
    con.close()

    total_n = sum(r[2] for r in rows)
    pitches = []
    for r in rows:
        pitches.append({
            "pitch_type": r[0],
            "pitch_name": r[1] or r[0],
            "n": r[2],
            "usage_pct": float(r[3]),
            "whiff_pct": float(r[4]) if r[4] is not None else None,
            "csw_pct": float(r[5]) if r[5] is not None else None,
        })

    return {"total_n": total_n, "pitches": pitches}


# ---------------------------------------------------------------------------
# Feature 4: Pitch Entropy Score
# ---------------------------------------------------------------------------

def compute_entropy_score(pitcher_id: int, batter_hand: str, season: int) -> dict | None:
    """Shannon entropy of pitch type distribution, overall and count-conditional."""
    baseline = get_baseline(pitcher_id, batter_hand, season)
    if not baseline:
        return None

    total = sum(e["n"] for e in baseline)
    if total == 0:
        return None

    probs = [e["n"] / total for e in baseline]
    n_types = len(probs)

    if n_types <= 1:
        return {
            "overall_entropy": 0.0,
            "conditional_entropy": 0.0,
            "label": "Predictable",
        }

    H = -sum(p * math.log2(p) for p in probs if p > 0)
    max_H = math.log2(n_types)
    overall_score = round((H / max_H) * 100, 1)

    # Count-conditional entropy: weighted average across count states
    count_matrix = get_count_matrix(pitcher_id, batter_hand, season, baseline)
    total_pitches = sum(row["n"] for row in count_matrix)

    if total_pitches == 0:
        conditional_score = overall_score
    else:
        weighted_H = 0.0
        for row in count_matrix:
            row_total = row["n"]
            if row_total == 0:
                continue
            row_probs = [p["n"] / row_total for p in row["pitches"] if p["n"] > 0]
            if len(row_probs) <= 1:
                continue
            H_row = -sum(p * math.log2(p) for p in row_probs if p > 0)
            weight = row_total / total_pitches
            weighted_H += weight * (H_row / max_H) * 100
        conditional_score = round(weighted_H, 1)

    label = (
        "Predictable" if conditional_score < 30
        else "Moderate" if conditional_score < 60
        else "Unpredictable"
    )

    return {
        "overall_entropy": overall_score,
        "conditional_entropy": conditional_score,
        "label": label,
    }


# ---------------------------------------------------------------------------
# Feature 5: Blended Next-Pitch Prediction Engine
# ---------------------------------------------------------------------------

def compute_blended_prediction(
    pitcher_id: int,
    batter_hand: str,
    season: int,
    count: str | None = None,
    prev_pitch_key: str | None = None,
    prev2_pitch_key: str | None = None,
) -> dict | None:
    """Blend baseline + contextual models into a single weighted prediction."""
    baseline = get_baseline(pitcher_id, batter_hand, season)
    if not baseline:
        return None

    baseline_map = {
        e["pitch_type"]: {"pct": e["pct"], "n": e["n"], "pitch_name": e["pitch_name"] or e["pitch_type"]}
        for e in baseline
    }
    total_baseline_n = sum(e["n"] for e in baseline)

    def reliability(n: int) -> float:
        return min(1.0, n / 75.0)

    # --- Count model ---
    count_pcts: dict[str, float] = {}
    count_n = 0
    if count:
        matrix = get_count_matrix(pitcher_id, batter_hand, season, baseline)
        for row in matrix:
            if row["context"] == count:
                count_n = row["n"]
                for p in row["pitches"]:
                    count_pcts[p["pitch_type"]] = p["pct"]
                break

    # --- Prev pitch model (use "First Pitch" if no prior pitch) ---
    prev_pcts: dict[str, float] = {}
    prev_n = 0
    matrix = get_previous_pitch_matrix(pitcher_id, batter_hand, season, baseline)
    lookup_key = prev_pitch_key if prev_pitch_key else "First Pitch"
    for row in matrix:
        if row["context"] == lookup_key:
            prev_n = row["n"]
            for p in row["pitches"]:
                prev_pcts[p["pitch_type"]] = p["pct"]
            break

    # --- Prev 2-pitch model ---
    prev2_pcts: dict[str, float] = {}
    prev2_n = 0
    if prev2_pitch_key:
        matrix = get_previous_two_pitch_matrix(pitcher_id, batter_hand, season, baseline)
        for row in matrix:
            if row["context"] == prev2_pitch_key:
                prev2_n = row["n"]
                for p in row["pitches"]:
                    prev2_pcts[p["pitch_type"]] = p["pct"]
                break

    # --- Weights ---
    base_w = 0.20
    count_w = 0.25 * reliability(count_n)
    prev_w = 0.25 * reliability(prev_n)
    prev2_w = 0.30 * reliability(prev2_n)

    total_w = base_w + count_w + prev_w + prev2_w
    if total_w == 0:
        return None

    base_wn = base_w / total_w
    count_wn = count_w / total_w
    prev_wn = prev_w / total_w
    prev2_wn = prev2_w / total_w

    # --- Blend ---
    all_types = (
        set(baseline_map.keys())
        | set(count_pcts.keys())
        | set(prev_pcts.keys())
        | set(prev2_pcts.keys())
    )

    blended = []
    for pt in all_types:
        b_pct = baseline_map.get(pt, {}).get("pct", 0.0)
        c_pct = count_pcts.get(pt, 0.0)
        p_pct = prev_pcts.get(pt, 0.0)
        p2_pct = prev2_pcts.get(pt, 0.0)

        final_pct = (
            base_wn * b_pct
            + count_wn * c_pct
            + prev_wn * p_pct
            + prev2_wn * p2_pct
        )

        pitch_name = baseline_map.get(pt, {}).get("pitch_name", pt)
        pp_vs = round(final_pct - b_pct, 1)

        blended.append({
            "pitch_type": pt,
            "pitch_name": pitch_name,
            "pct": round(final_pct, 1),
            "baseline_pct": b_pct,
            "pp_vs_baseline": pp_vs,
            "components": {
                "baseline": {"pct": b_pct, "weight": round(base_wn * 100, 1), "n": total_baseline_n},
                "count": {"pct": c_pct, "weight": round(count_wn * 100, 1), "n": count_n},
                "prev_pitch": {"pct": p_pct, "weight": round(prev_wn * 100, 1), "n": prev_n},
                "prev2_pitch": {"pct": p2_pct, "weight": round(prev2_wn * 100, 1), "n": prev2_n},
            },
        })

    blended.sort(key=lambda x: x["pct"], reverse=True)
    if not blended:
        return None

    top = blended[0]
    second_pct = blended[1]["pct"] if len(blended) > 1 else 0.0
    separation_pp = round(top["pct"] - second_pct, 1)

    # --- Confidence ---
    ctx_items = [
        (count_n, count_w),
        (prev_n, prev_w),
        (prev2_n, prev2_w),
    ]
    active = [(n, w) for n, w in ctx_items if w > 0]
    sample_support = (
        sum(reliability(n) for n, _ in active) / len(active)
        if active else 0.0
    )
    confidence_score = round(0.7 * sample_support + 0.3 * min(1.0, separation_pp / 20.0), 2)

    if confidence_score >= 0.75 and separation_pp >= 8:
        confidence = "High"
    elif confidence_score >= 0.45:
        confidence = "Medium"
    else:
        confidence = "Low"

    # --- Why text ---
    ctx_parts = []
    if count_n > 0:
        ctx_parts.append("count")
    if prev_n > 0:
        ctx_parts.append("previous-pitch context")
    if prev2_n > 0:
        ctx_parts.append("2-pitch history")

    ctx_str = (", supported by " + " and ".join(ctx_parts) + ".") if ctx_parts else "."
    sign = "+" if top["pp_vs_baseline"] >= 0 else ""
    why_short = (
        f"{top['pitch_name']} leads the blend: {top['pct']}%, "
        f"{sign}{top['pp_vs_baseline']} pp vs baseline{ctx_str}"
    )

    for e in blended:
        e["confidence"] = confidence
        e["confidence_score"] = confidence_score
        if e is top:
            e["why_short"] = why_short
        else:
            s = "+" if e["pp_vs_baseline"] >= 0 else ""
            e["why_short"] = f"{e['pitch_name']}: {e['pct']}%, {s}{e['pp_vs_baseline']} pp vs baseline."

    return {
        "blended_model": blended,
        "top_prediction": top,
        "confidence": confidence,
        "confidence_score": confidence_score,
        "separation_pp": separation_pp,
    }


# ---------------------------------------------------------------------------
# Feature 6: Batter Pitch-Type Profile
# ---------------------------------------------------------------------------

def get_batter_pitch_type_profile(batter_id: int, season: int) -> dict:
    """Aggregate batter performance by pitch type from the pitches table."""
    con = get_connection()

    try:
        existing_cols = {row[1] for row in con.execute("PRAGMA table_info(pitches)").fetchall()}
        has_woba = "estimated_woba_using_speedangle" in existing_cols
        has_run_val = "delta_run_exp" in existing_cols

        woba_expr = (
            "ROUND(AVG(CASE WHEN estimated_woba_using_speedangle IS NOT NULL "
            "THEN estimated_woba_using_speedangle END), 3)"
            if has_woba else "NULL::DOUBLE"
        )
        run_val_expr = (
            "CASE WHEN COUNT(*) >= 10 THEN ROUND(SUM(CASE WHEN delta_run_exp IS NOT NULL "
            "THEN delta_run_exp ELSE 0 END) / COUNT(*) * 100, 2) ELSE NULL::DOUBLE END"
            if has_run_val else "NULL::DOUBLE"
        )

        rows = con.execute(f"""
            SELECT
                pitch_type,
                MAX(pitch_name) as pitch_name,
                COUNT(*) as n,
                ROUND(
                    SUM(CASE WHEN description IN (
                        'swinging_strike', 'swinging_strike_blocked', 'missed_bunt', 'swinging_pitchout'
                    ) THEN 1 ELSE 0 END) * 100.0 /
                    NULLIF(SUM(CASE WHEN description IN (
                        'swinging_strike', 'swinging_strike_blocked', 'missed_bunt', 'swinging_pitchout',
                        'foul', 'foul_tip', 'foul_bunt', 'bunt_foul_tip', 'hit_into_play'
                    ) THEN 1 ELSE 0 END), 0),
                1) as whiff_rate,
                {woba_expr} as woba,
                {run_val_expr} as run_value_per_100
            FROM pitches
            WHERE batter = ?
              AND YEAR(game_date) = ?
              AND pitch_type IS NOT NULL
              AND pitch_type != ''
            GROUP BY pitch_type
            ORDER BY n DESC
        """, [batter_id, season]).fetchall()
    except Exception:
        con.close()
        return {"batter_id": batter_id, "batter_name": None, "season": season, "pitch_type_profile": []}

    con.close()

    profile = []
    for r in rows:
        profile.append({
            "pitch_type": r[0],
            "pitch_name": r[1] or r[0],
            "n": r[2],
            "whiff_rate": float(r[3]) if r[3] is not None else None,
            "chase_rate": None,
            "zone_rate": None,
            "woba": float(r[4]) if r[4] is not None else None,
            "run_value_per_100": float(r[5]) if r[5] is not None else None,
        })

    return {
        "batter_id": batter_id,
        "batter_name": None,
        "season": season,
        "pitch_type_profile": profile,
    }


# ---------------------------------------------------------------------------
# Feature 7: Game Plan Deviation
# ---------------------------------------------------------------------------

def get_game_plan_deviation(
    pitcher_id: int,
    season: int,
    today_pitches: list[dict],
) -> dict:
    """Compare today's pitch mix to the pitcher's season baseline."""
    baseline = get_baseline(pitcher_id, "ALL", season)
    if not baseline:
        return {"pitcher_id": pitcher_id, "total_today": 0, "rows": [], "headline": None, "waiting": False}

    baseline_map = {
        e["pitch_type"]: {"pct": e["pct"], "n": e["n"], "pitch_name": e["pitch_name"] or e["pitch_type"]}
        for e in baseline
    }
    total_today = sum(p.get("n", 0) for p in today_pitches)

    if total_today < 15:
        return {
            "pitcher_id": pitcher_id,
            "total_today": total_today,
            "rows": [],
            "headline": None,
            "waiting": True,
        }

    rows = []
    seen_types: set[str] = set()

    for p in today_pitches:
        pt = p.get("pitch_type", "")
        if not pt:
            continue
        seen_types.add(pt)
        n_today = p.get("n", 0)
        today_pct = round(n_today / total_today * 100, 1)
        season_info = baseline_map.get(pt, {"pct": 0.0, "n": 0, "pitch_name": pt})
        season_pct = season_info["pct"]
        pp_diff = round(today_pct - season_pct, 1)
        rows.append({
            "pitch_type": pt,
            "pitch_name": p.get("pitch_name") or season_info.get("pitch_name") or pt,
            "today_pct": today_pct,
            "season_pct": season_pct,
            "pp_diff": pp_diff,
            "today_n": n_today,
            "season_n": season_info["n"],
        })

    # Add season pitches not thrown today
    for e in baseline:
        if e["pitch_type"] not in seen_types:
            rows.append({
                "pitch_type": e["pitch_type"],
                "pitch_name": e["pitch_name"] or e["pitch_type"],
                "today_pct": 0.0,
                "season_pct": e["pct"],
                "pp_diff": round(-e["pct"], 1),
                "today_n": 0,
                "season_n": e["n"],
            })

    rows.sort(key=lambda x: abs(x["pp_diff"]), reverse=True)

    # Build headline
    flagged = [r for r in rows if abs(r["pp_diff"]) >= 8]
    if flagged:
        more = [r for r in flagged if r["pp_diff"] > 0]
        less = [r for r in flagged if r["pp_diff"] < 0]
        parts = []
        if more:
            parts.append("More " + "/".join(r["pitch_name"] for r in more[:2]))
        if less:
            parts.append("fewer " + "/".join(r["pitch_name"] for r in less[:2]))
        headline = (", ".join(parts) + " than usual.") if parts else None
    else:
        headline = "Pitch mix tracking close to season average."

    return {
        "pitcher_id": pitcher_id,
        "total_today": total_today,
        "rows": rows,
        "headline": headline,
        "waiting": False,
    }
