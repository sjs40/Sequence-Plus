"""Mock data for Sequence+ when no real data is loaded."""

MOCK_PITCHERS = [
    {"pitcher_id": 669373, "name": "Shane Bieber"},
    {"pitcher_id": 605483, "name": "Corbin Burnes"},
    {"pitcher_id": 592789, "name": "Zac Gallen"},
]

MOCK_BASELINE = [
    {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 42.3, "n": 512, "delta_vs_baseline": None},
    {"pitch_type": "SL", "pitch_name": "Slider", "pct": 28.7, "n": 347, "delta_vs_baseline": None},
    {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 16.4, "n": 198, "delta_vs_baseline": None},
    {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 12.6, "n": 153, "delta_vs_baseline": None},
]

MOCK_COUNT_MATRIX = [
    {"context": "0-0", "n": 248, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 58.1, "n": 144, "delta_vs_baseline": 15.8},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 22.2, "n": 55, "delta_vs_baseline": -6.5},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 11.3, "n": 28, "delta_vs_baseline": -5.1},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 8.5, "n": 21, "delta_vs_baseline": -4.1},
    ]},
    {"context": "1-0", "n": 121, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 45.5, "n": 55, "delta_vs_baseline": 3.2},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 31.4, "n": 38, "delta_vs_baseline": 2.7},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 14.0, "n": 17, "delta_vs_baseline": -2.4},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 9.1, "n": 11, "delta_vs_baseline": -3.5},
    ]},
    {"context": "0-1", "n": 134, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 38.1, "n": 51, "delta_vs_baseline": -4.2},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 35.1, "n": 47, "delta_vs_baseline": 6.4},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 18.7, "n": 25, "delta_vs_baseline": 2.3},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 8.2, "n": 11, "delta_vs_baseline": -4.4},
    ]},
    {"context": "0-2", "n": 87, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 41.4, "n": 36, "delta_vs_baseline": 12.7},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 25.3, "n": 22, "delta_vs_baseline": 12.7},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 20.7, "n": 18, "delta_vs_baseline": -21.6},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 12.6, "n": 11, "delta_vs_baseline": -3.8},
    ]},
    {"context": "1-1", "n": 108, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 39.8, "n": 43, "delta_vs_baseline": -2.5},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 33.3, "n": 36, "delta_vs_baseline": 4.6},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 16.7, "n": 18, "delta_vs_baseline": 0.3},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 10.2, "n": 11, "delta_vs_baseline": -2.4},
    ]},
    {"context": "2-1", "n": 64, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 46.9, "n": 30, "delta_vs_baseline": 4.6},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 29.7, "n": 19, "delta_vs_baseline": 1.0},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 17.2, "n": 11, "delta_vs_baseline": 0.8},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 6.3, "n": 4, "delta_vs_baseline": -6.3},
    ]},
    {"context": "1-2", "n": 89, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 38.2, "n": 34, "delta_vs_baseline": 9.5},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 30.3, "n": 27, "delta_vs_baseline": -12.0},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 19.1, "n": 17, "delta_vs_baseline": 6.5},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 12.4, "n": 11, "delta_vs_baseline": -4.0},
    ]},
    {"context": "3-2", "n": 42, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 52.4, "n": 22, "delta_vs_baseline": 10.1},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 28.6, "n": 12, "delta_vs_baseline": -0.1},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 11.9, "n": 5, "delta_vs_baseline": -4.5},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 7.1, "n": 3, "delta_vs_baseline": -5.5},
    ]},
]

MOCK_PREV_PITCH_MATRIX = [
    {"context": "First Pitch", "n": 248, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 58.1, "n": 144, "delta_vs_baseline": 15.8},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 22.2, "n": 55, "delta_vs_baseline": -6.5},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 11.3, "n": 28, "delta_vs_baseline": -5.1},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 8.5, "n": 21, "delta_vs_baseline": -4.1},
    ]},
    {"context": "FF | Called Strike", "n": 142, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 38.7, "n": 55, "delta_vs_baseline": 10.0},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 31.0, "n": 44, "delta_vs_baseline": -11.3},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 19.0, "n": 27, "delta_vs_baseline": 2.6},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 11.3, "n": 16, "delta_vs_baseline": -1.3},
    ]},
    {"context": "FF | Swinging Strike", "n": 78, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 44.9, "n": 35, "delta_vs_baseline": 16.2},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 26.9, "n": 21, "delta_vs_baseline": 10.5},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 19.2, "n": 15, "delta_vs_baseline": -23.1},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 9.0, "n": 7, "delta_vs_baseline": -3.6},
    ]},
    {"context": "FF | Foul", "n": 95, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 45.3, "n": 43, "delta_vs_baseline": 3.0},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 30.5, "n": 29, "delta_vs_baseline": 1.8},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 14.7, "n": 14, "delta_vs_baseline": 2.1},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 9.5, "n": 9, "delta_vs_baseline": -6.9},
    ]},
    {"context": "SL | Swinging Strike", "n": 61, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 49.2, "n": 30, "delta_vs_baseline": 6.9},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 26.2, "n": 16, "delta_vs_baseline": -2.5},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 16.4, "n": 10, "delta_vs_baseline": 3.8},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 8.2, "n": 5, "delta_vs_baseline": -8.2},
    ]},
    {"context": "FF | Ball", "n": 88, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 47.7, "n": 42, "delta_vs_baseline": 5.4},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 27.3, "n": 24, "delta_vs_baseline": -1.4},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 15.9, "n": 14, "delta_vs_baseline": -0.5},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 9.1, "n": 8, "delta_vs_baseline": -3.5},
    ]},
]

MOCK_PREV_TWO_PITCH_MATRIX = [
    {"context": "FF | Called Strike \u2192 SL | Swinging Strike", "n": 38, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 44.7, "n": 17, "delta_vs_baseline": 2.4},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 28.9, "n": 11, "delta_vs_baseline": 12.5},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 18.4, "n": 7, "delta_vs_baseline": -10.3},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 7.9, "n": 3, "delta_vs_baseline": -4.7},
    ]},
    {"context": "FF | Called Strike \u2192 FF | Called Strike", "n": 44, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 40.9, "n": 18, "delta_vs_baseline": 12.2},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 29.5, "n": 13, "delta_vs_baseline": 16.9},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 18.2, "n": 8, "delta_vs_baseline": 1.8},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 11.4, "n": 5, "delta_vs_baseline": -30.9},
    ]},
    {"context": "FF | Swinging Strike \u2192 SL | Foul", "n": 29, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 51.7, "n": 15, "delta_vs_baseline": 23.0},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 27.6, "n": 8, "delta_vs_baseline": 11.2},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 13.8, "n": 4, "delta_vs_baseline": 1.2},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 6.9, "n": 2, "delta_vs_baseline": -35.4},
    ]},
    {"context": "SL | Called Strike \u2192 FF | Foul", "n": 22, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 45.5, "n": 10, "delta_vs_baseline": 3.2},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 36.4, "n": 8, "delta_vs_baseline": 7.7},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 18.2, "n": 4, "delta_vs_baseline": 1.8},
    ]},
    {"context": "FF | Ball \u2192 FF | Called Strike", "n": 35, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 37.1, "n": 13, "delta_vs_baseline": 8.4},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 34.3, "n": 12, "delta_vs_baseline": -8.0},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 17.1, "n": 6, "delta_vs_baseline": 4.5},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 11.4, "n": 4, "delta_vs_baseline": -5.0},
    ]},
]


MOCK_RUNNER_CONFIG_MATRIX = [
    {"runner_config": "empty", "n": 512, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 44.1, "n": 226},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 27.3, "n": 140},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 16.4, "n": 84},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 12.3, "n": 63},
    ]},
    {"runner_config": "1b", "n": 198, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 49.5, "n": 98},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 24.7, "n": 49},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 15.7, "n": 31},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 10.1, "n": 20},
    ]},
    {"runner_config": "2b", "n": 87, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 39.1, "n": 34},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 32.2, "n": 28},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 16.1, "n": 14},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 12.6, "n": 11},
    ]},
    {"runner_config": "1b_2b", "n": 62, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 51.6, "n": 32},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 22.6, "n": 14},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 16.1, "n": 10},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 9.7, "n": 6},
    ]},
    {"runner_config": "loaded", "n": 28, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 57.1, "n": 16},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 21.4, "n": 6},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 14.3, "n": 4},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 7.1, "n": 2},
    ]},
]

MOCK_LEVERAGE_TIERS = [
    {"tier": "hitter", "total_n": 198, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 56.6, "n": 112},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 22.2, "n": 44},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 14.6, "n": 29},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 6.6, "n": 13},
    ]},
    {"tier": "pitcher", "total_n": 312, "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 38.5, "n": 120},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 22.8, "n": 71},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 24.7, "n": 77},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 14.1, "n": 44},
    ]},
    {"tier": "neutral", "total_n": 700, "pitches": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "pct": 41.3, "n": 289},
        {"pitch_type": "SL", "pitch_name": "Slider", "pct": 28.6, "n": 200},
        {"pitch_type": "CH", "pitch_name": "Changeup", "pct": 17.3, "n": 121},
        {"pitch_type": "CU", "pitch_name": "Curveball", "pct": 12.9, "n": 90},
    ]},
]

MOCK_PUTAWAY_PROFILE = {
    "total_n": 347,
    "pitches": [
        {"pitch_type": "SL", "pitch_name": "Slider", "n": 138, "usage_pct": 39.8,
         "whiff_pct": 38.4, "csw_pct": 44.2},
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "n": 89, "usage_pct": 25.6,
         "whiff_pct": 21.3, "csw_pct": 32.6},
        {"pitch_type": "CU", "pitch_name": "Curveball", "n": 72, "usage_pct": 20.7,
         "whiff_pct": 34.7, "csw_pct": 40.3},
        {"pitch_type": "CH", "pitch_name": "Changeup", "n": 48, "usage_pct": 13.8,
         "whiff_pct": 44.1, "csw_pct": 37.5},
    ],
}

MOCK_ENTROPY_SCORE = {
    "overall_entropy": 82.4,
    "conditional_entropy": 47.3,
    "label": "Moderate",
}

# ---------------------------------------------------------------------------
# Blended prediction mock (Imanaga, count 2-1, prev ST|Ball)
# ---------------------------------------------------------------------------

_MOCK_BLENDED_TOP = {
    "pitch_type": "FS",
    "pitch_name": "Split-Finger",
    "pct": 39.2,
    "baseline_pct": 41.8,
    "pp_vs_baseline": -2.6,
    "confidence": "Medium",
    "confidence_score": 0.61,
    "why_short": "Split-Finger leads the blend: 39.2%, -2.6 pp vs baseline, supported by count and previous-pitch context.",
    "components": {
        "baseline": {"pct": 41.8, "weight": 20.0, "n": 467},
        "count": {"pct": 38.5, "weight": 25.0, "n": 61},
        "prev_pitch": {"pct": 36.4, "weight": 25.0, "n": 88},
        "prev2_pitch": {"pct": 0.0, "weight": 0.0, "n": 0},
    },
}

MOCK_BLENDED_PREDICTION = {
    "blended_model": [
        _MOCK_BLENDED_TOP,
        {
            "pitch_type": "FF",
            "pitch_name": "4-Seam Fastball",
            "pct": 37.4,
            "baseline_pct": 41.3,
            "pp_vs_baseline": -3.9,
            "confidence": "Medium",
            "confidence_score": 0.61,
            "why_short": "4-Seam Fastball: 37.4%, -3.9 pp vs baseline.",
            "components": {
                "baseline": {"pct": 41.3, "weight": 20.0, "n": 467},
                "count": {"pct": 43.5, "weight": 25.0, "n": 61},
                "prev_pitch": {"pct": 29.5, "weight": 25.0, "n": 88},
                "prev2_pitch": {"pct": 0.0, "weight": 0.0, "n": 0},
            },
        },
        {
            "pitch_type": "ST",
            "pitch_name": "Sweeper",
            "pct": 17.8,
            "baseline_pct": 14.3,
            "pp_vs_baseline": 3.5,
            "confidence": "Medium",
            "confidence_score": 0.61,
            "why_short": "Sweeper: 17.8%, +3.5 pp vs baseline.",
            "components": {
                "baseline": {"pct": 14.3, "weight": 20.0, "n": 467},
                "count": {"pct": 13.1, "weight": 25.0, "n": 61},
                "prev_pitch": {"pct": 22.7, "weight": 25.0, "n": 88},
                "prev2_pitch": {"pct": 0.0, "weight": 0.0, "n": 0},
            },
        },
        {
            "pitch_type": "SI",
            "pitch_name": "Sinker",
            "pct": 3.7,
            "baseline_pct": 1.7,
            "pp_vs_baseline": 2.0,
            "confidence": "Medium",
            "confidence_score": 0.61,
            "why_short": "Sinker: 3.7%, +2.0 pp vs baseline.",
            "components": {
                "baseline": {"pct": 1.7, "weight": 20.0, "n": 467},
                "count": {"pct": 4.9, "weight": 25.0, "n": 61},
                "prev_pitch": {"pct": 3.4, "weight": 25.0, "n": 88},
                "prev2_pitch": {"pct": 0.0, "weight": 0.0, "n": 0},
            },
        },
    ],
    "top_prediction": _MOCK_BLENDED_TOP,
    "confidence": "Medium",
    "confidence_score": 0.61,
    "separation_pp": 1.8,
}

# ---------------------------------------------------------------------------
# Batter pitch-type profile mock (Aaron Judge, batter_id=592450)
# ---------------------------------------------------------------------------

MOCK_BATTER_PROFILE = {
    "batter_id": 592450,
    "batter_name": "Aaron Judge",
    "season": 2026,
    "pitch_type_profile": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "n": 312,
         "whiff_rate": 18.2, "chase_rate": None, "zone_rate": None, "woba": 0.431, "run_value_per_100": 2.8},
        {"pitch_type": "FS", "pitch_name": "Split-Finger", "n": 198,
         "whiff_rate": 34.1, "chase_rate": None, "zone_rate": None, "woba": 0.312, "run_value_per_100": -1.4},
        {"pitch_type": "ST", "pitch_name": "Sweeper", "n": 144,
         "whiff_rate": 28.4, "chase_rate": None, "zone_rate": None, "woba": 0.289, "run_value_per_100": -0.9},
        {"pitch_type": "SI", "pitch_name": "Sinker", "n": 47,
         "whiff_rate": 11.8, "chase_rate": None, "zone_rate": None, "woba": 0.358, "run_value_per_100": 1.1},
    ],
}

# ---------------------------------------------------------------------------
# Game plan deviation mock (Imanaga today: more Sweeper, fewer Fastball)
# ---------------------------------------------------------------------------

MOCK_GAME_PLAN_DEVIATION = {
    "pitcher_id": 684007,
    "total_today": 62,
    "waiting": False,
    "headline": "More Sweeper, fewer 4-Seam Fastball than usual.",
    "rows": [
        {"pitch_type": "FF", "pitch_name": "4-Seam Fastball",
         "today_pct": 25.8, "season_pct": 41.3, "pp_diff": -15.5, "today_n": 16, "season_n": 193},
        {"pitch_type": "ST", "pitch_name": "Sweeper",
         "today_pct": 25.8, "season_pct": 14.3, "pp_diff": 11.5, "today_n": 16, "season_n": 67},
        {"pitch_type": "FS", "pitch_name": "Split-Finger",
         "today_pct": 41.9, "season_pct": 41.8, "pp_diff": 0.1, "today_n": 26, "season_n": 195},
        {"pitch_type": "SI", "pitch_name": "Sinker",
         "today_pct": 6.5, "season_pct": 1.7, "pp_diff": 4.8, "today_n": 4, "season_n": 8},
    ],
}

# Today's game pitch mix for the mock live game
MOCK_TODAY_PITCH_MIX = [
    {"pitch_type": "FS", "pitch_name": "Split-Finger", "n": 26},
    {"pitch_type": "FF", "pitch_name": "4-Seam Fastball", "n": 16},
    {"pitch_type": "ST", "pitch_name": "Sweeper", "n": 16},
    {"pitch_type": "SI", "pitch_name": "Sinker", "n": 4},
]


def get_mock_dashboard(pitcher_id: int, batter_hand: str, season: int) -> dict:
    """Return mock dashboard data for a given pitcher."""
    pitcher = next((p for p in MOCK_PITCHERS if p["pitcher_id"] == pitcher_id), MOCK_PITCHERS[0])
    return {
        "pitcher": pitcher,
        "filters": {"batter_hand": batter_hand, "season": season},
        "baseline": MOCK_BASELINE,
        "count_matrix": MOCK_COUNT_MATRIX,
        "previous_pitch_matrix": MOCK_PREV_PITCH_MATRIX,
        "previous_two_pitch_matrix": MOCK_PREV_TWO_PITCH_MATRIX,
        "meta": {
            "last_updated": None,
            "total_pitches": 1210,
            "is_mock": True,
            "data_mode": "mock",
        },
    }
