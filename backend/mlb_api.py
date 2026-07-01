import datetime
import urllib.request
import json


MLB_BASE = "https://statsapi.mlb.com"


def _fetch(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "SequencePlus/1.0"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode())


def get_today_games() -> list[dict]:
    today = datetime.date.today().strftime("%Y-%m-%d")
    url = f"{MLB_BASE}/api/v1/schedule?sportId=1&date={today}&hydrate=team,linescore,probablePitcher"
    data = _fetch(url)

    games = []
    for date_entry in data.get("dates", []):
        for g in date_entry.get("games", []):
            status_code = g.get("status", {}).get("abstractGameState", "")
            detail_code = g.get("status", {}).get("detailedState", "")

            if status_code == "Live":
                status = "live"
            elif status_code == "Final":
                status = "final"
            else:
                status = "upcoming"

            home = g.get("teams", {}).get("home", {})
            away = g.get("teams", {}).get("away", {})
            home_team_info = home.get("team", {})
            away_team_info = away.get("team", {})

            linescore = g.get("linescore", {})
            inning = linescore.get("currentInning")
            inning_half = linescore.get("inningHalf")
            outs = linescore.get("outs")

            home_score = home.get("score")
            away_score = away.get("score")

            start_time = g.get("gameDate")

            current_pitcher_name = None
            current_pitcher_id = None
            if status == "live":
                defense = linescore.get("defense", {})
                pitcher_info = defense.get("pitcher", {})
                current_pitcher_id = pitcher_info.get("id")
                current_pitcher_name = pitcher_info.get("fullName")

            games.append({
                "game_pk": g.get("gamePk"),
                "status": status,
                "home_team": home_team_info.get("name", ""),
                "home_abbr": home_team_info.get("abbreviation", ""),
                "away_team": away_team_info.get("name", ""),
                "away_abbr": away_team_info.get("abbreviation", ""),
                "home_score": home_score,
                "away_score": away_score,
                "inning": inning,
                "inning_half": inning_half,
                "outs": outs,
                "start_time": start_time,
                "current_pitcher_name": current_pitcher_name,
                "current_pitcher_id": current_pitcher_id,
            })
    return games


def get_live_game(game_pk: int) -> dict:
    url = f"{MLB_BASE}/api/v1.1/game/{game_pk}/feed/live"
    data = _fetch(url)

    game_data = data.get("gameData", {})
    live_data = data.get("liveData", {})

    teams = game_data.get("teams", {})
    home_team = teams.get("home", {}).get("name", "")
    away_team = teams.get("away", {}).get("name", "")

    status = game_data.get("status", {}).get("abstractGameState", "")

    linescore = live_data.get("linescore", {})
    home_score = linescore.get("teams", {}).get("home", {}).get("runs", 0)
    away_score = linescore.get("teams", {}).get("away", {}).get("runs", 0)
    inning = linescore.get("currentInning", 1)
    inning_half = linescore.get("inningHalf", "Top")
    outs = linescore.get("outs", 0)
    balls = linescore.get("balls", 0)
    strikes = linescore.get("strikes", 0)

    offense = linescore.get("offense", {})
    on_first = bool(offense.get("first"))
    on_second = bool(offense.get("second"))
    on_third = bool(offense.get("third"))

    defense = linescore.get("defense", {})
    pitcher_info = defense.get("pitcher", {})
    pitcher_id = pitcher_info.get("id")
    pitcher_name = pitcher_info.get("fullName")

    batter_info = offense.get("batter", {})
    batter_id = batter_info.get("id")
    batter_name = batter_info.get("fullName")

    plays = live_data.get("plays", {})
    current_play = plays.get("currentPlay", {})
    play_events = current_play.get("playEvents", [])

    # Batter handedness: from matchup.batSide (most reliable for current AB)
    batter_stand = current_play.get("matchup", {}).get("batSide", {}).get("code")
    if not batter_stand and batter_id:
        players = game_data.get("players", {})
        player = players.get(f"ID{batter_id}", {})
        batter_stand = player.get("batSide", {}).get("code")

    current_at_bat_pitches = []
    for event in play_events:
        if event.get("isPitch"):
            pitch_data = event.get("pitchData", {})
            coords = pitch_data.get("coordinates", {})
            details = event.get("details", {})
            pitch_type_info = details.get("type", {})
            current_at_bat_pitches.append({
                "pitch_type": pitch_type_info.get("code"),
                "description": details.get("description"),
                "px": coords.get("pX"),
                "pz": coords.get("pZ"),
                "pitch_number": event.get("pitchNumber", len(current_at_bat_pitches) + 1),
            })

    pitcher_game_stats = _get_pitcher_game_stats(live_data, pitcher_id)
    pitcher_season_stats = _get_pitcher_season_stats(game_pk, pitcher_id)

    return {
        "game_pk": game_pk,
        "status": status,
        "home_team": home_team,
        "away_team": away_team,
        "home_score": home_score,
        "away_score": away_score,
        "inning": inning,
        "inning_half": inning_half,
        "outs": outs,
        "balls": balls,
        "strikes": strikes,
        "on_first": on_first,
        "on_second": on_second,
        "on_third": on_third,
        "pitcher_id": pitcher_id,
        "pitcher_name": pitcher_name,
        "batter_name": batter_name,
        "batter_stand": batter_stand,
        "pitcher_season_era": pitcher_season_stats.get("era"),
        "pitcher_season_ip": pitcher_season_stats.get("ip"),
        "pitcher_season_k": pitcher_season_stats.get("k"),
        "pitcher_season_bb": pitcher_season_stats.get("bb"),
        "pitcher_season_whip": pitcher_season_stats.get("whip"),
        "pitcher_game_pitches": pitcher_game_stats.get("pitches"),
        "pitcher_game_k": pitcher_game_stats.get("k"),
        "pitcher_game_bb": pitcher_game_stats.get("bb"),
        "pitcher_game_h": pitcher_game_stats.get("h"),
        "pitcher_game_er": pitcher_game_stats.get("er"),
        "current_at_bat_pitches": current_at_bat_pitches,
    }


def _get_pitcher_game_stats(live_data: dict, pitcher_id: int | None) -> dict:
    if not pitcher_id:
        return {}
    try:
        boxscore = live_data.get("boxscore", {})
        for side in ("home", "away"):
            players = boxscore.get("teams", {}).get(side, {}).get("players", {})
            key = f"ID{pitcher_id}"
            if key in players:
                stats = players[key].get("stats", {}).get("pitching", {})
                ip_str = stats.get("inningsPitched", "0.0")
                return {
                    "pitches": stats.get("numberOfPitches"),
                    "k": stats.get("strikeOuts"),
                    "bb": stats.get("baseOnBalls"),
                    "h": stats.get("hits"),
                    "er": stats.get("earnedRuns"),
                }
    except Exception:
        pass
    return {}


def _get_pitcher_season_stats(game_pk: int, pitcher_id: int | None) -> dict:
    if not pitcher_id:
        return {}
    try:
        current_year = datetime.date.today().year
        url = f"{MLB_BASE}/api/v1/people/{pitcher_id}/stats?stats=season&group=pitching&season={current_year}"
        data = _fetch(url)
        for stat_group in data.get("stats", []):
            splits = stat_group.get("splits", [])
            if splits:
                stats = splits[0].get("stat", {})
                era = stats.get("era")
                ip = stats.get("inningsPitched")
                k = stats.get("strikeOuts")
                bb = stats.get("baseOnBalls")
                whip = stats.get("whip")
                return {
                    "era": float(era) if era else None,
                    "ip": float(ip) if ip else None,
                    "k": int(k) if k else None,
                    "bb": int(bb) if bb else None,
                    "whip": float(whip) if whip else None,
                }
    except Exception:
        pass
    return {}
