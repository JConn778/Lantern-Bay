#!/usr/bin/env python3
"""Pull an ESPN fantasy football league's regular season into league.json.

    python3 fetch_espn.py --league 123456 --season 2026 [--through-week 13] [--history 10] [-o league.json]

It also pulls up to --history past seasons (default 10, 0 to skip): each manager's record,
playoff trips and finish, matched to this season's teams by owner. resume.py turns that into
the "legacy" numbers behind the blue-blood factor.

Public leagues need nothing else. Private leagues need two cookies from a browser that is
signed in to ESPN. Put them in a file named .env in the folder you run this from (or export
them as environment variables). Never paste them into a chat or a file you share:

    ESPN_S2=...        # the espn_s2 cookie
    ESPN_SWID={...}    # the SWID cookie, braces included

To find them in Chrome: open your league on fantasy.espn.com, then View > Developer >
Developer Tools > Application > Cookies > https://fantasy.espn.com.

Uses only the Python standard library. Read-only: it never changes anything on ESPN.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request

BASE = "https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Accept": "application/json",
    "x-fantasy-source": "kona",
    "x-fantasy-platform": "kona-PROD",
}


def load_dotenv(path=".env"):
    """Read ESPN_S2 / ESPN_SWID from a local .env file, if there is one. Values are never printed."""
    try:
        lines = open(path).read().splitlines()
    except OSError:
        return
    for line in lines:
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k, v = k.strip().removeprefix("export ").strip(), v.strip().strip("'\"")
        if k in ("ESPN_S2", "ESPN_SWID") and v and not os.environ.get(k):
            os.environ[k] = v


def fetch(url):
    """GET a URL from ESPN's API. Returns parsed JSON, or raises EspnError with a plain message."""
    headers = dict(HEADERS)
    s2, swid = os.environ.get("ESPN_S2"), os.environ.get("ESPN_SWID")
    if s2 and swid:
        headers["Cookie"] = f"espn_s2={s2}; SWID={swid}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read().decode()
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise EspnError("ESPN refused the request. The league is private: set ESPN_S2 and ESPN_SWID "
                            "(see the top of this file), or ask the commissioner to make it public.", e.code)
        raise EspnError(f"ESPN returned HTTP {e.code}.", e.code)
    try:
        return json.loads(body)
    except json.JSONDecodeError:
        raise EspnError("ESPN sent a web page instead of data. Your cookies have probably expired: "
                        "sign in to fantasy.espn.com again and copy fresh espn_s2 and SWID values.")


class EspnError(Exception):
    def __init__(self, msg, code=None):
        super().__init__(msg)
        self.code = code


def views(vs):
    return "&".join(f"view={v}" for v in vs)


def get(league, season, vs):
    try:
        return fetch(f"{BASE}/seasons/{season}/segments/0/leagues/{league}?" + views(vs))
    except EspnError as e:
        sys.exit(str(e))


def get_past(league, season, vs):
    """A finished season. Recent ones live at the normal address; older ones (before about 2018)
    only at leagueHistory, which answers with a one-item list. None if ESPN has nothing."""
    try:
        return fetch(f"{BASE}/seasons/{season}/segments/0/leagues/{league}?" + views(vs))
    except EspnError as e:
        if e.code in (401, 403) and not (os.environ.get("ESPN_S2") and os.environ.get("ESPN_SWID")):
            raise
    try:
        d = fetch(f"{BASE}/leagueHistory/{league}?seasonId={season}&" + views(vs))
    except EspnError:
        return None
    return d[0] if isinstance(d, list) and d else (d if isinstance(d, dict) and d.get("teams") else None)


def history(league, current_teams, seasons):
    """Past seasons, per current team, matched by owner (team names change, managers don't)."""
    owner_to_id = {}
    for t in current_teams:
        for oid in t.get("owners") or []:
            owner_to_id.setdefault(oid, t["id"])
    out, got = {}, []
    for season in sorted(seasons, reverse=True):
        try:
            d = get_past(league, season, ["mTeam", "mSettings"])
        except EspnError as e:
            print(f"History stopped at {season}: {e}", file=sys.stderr)
            break
        if not d or not d.get("teams"):
            print(f"No data from ESPN for {season}; skipped.", file=sys.stderr)
            continue
        spots = (d.get("settings", {}).get("scheduleSettings", {}) or {}).get("playoffTeamCount") or 0
        found = False
        for t in d["teams"]:
            tid = next((owner_to_id[o] for o in (t.get("owners") or []) if o in owner_to_id), None)
            if tid is None:
                continue   # a manager who has left the league
            rec = (t.get("record") or {}).get("overall") or {}
            w, l, ti = rec.get("wins", 0), rec.get("losses", 0), rec.get("ties", 0)
            if not (w or l or ti):
                continue
            seed = t.get("playoffSeed") or 0
            finish = t.get("rankCalculatedFinal") or t.get("rankFinal") or None
            out.setdefault(str(tid), []).append({
                "season": season, "wins": w, "losses": l, "ties": ti,
                "playoffs": bool(spots and seed and seed <= spots),
                "finish": finish,
            })
            found = True
        if found:
            got.append(season)
    for rows in out.values():
        rows.sort(key=lambda r: r["season"])
    return {"seasons": sorted(got), "teams": out}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--league", required=True, help="league id (the leagueId= number in your league's URL)")
    ap.add_argument("--season", required=True, type=int)
    ap.add_argument("--through-week", type=int, help="last week to include (default: last finished regular-season week)")
    ap.add_argument("--history", type=int, default=10, help="past seasons to pull for legacy (default 10, 0 to skip)")
    ap.add_argument("-o", "--out", default="league.json")
    a = ap.parse_args()

    load_dotenv()
    d = get(a.league, a.season, ["mSettings", "mTeam", "mMatchup"])
    settings = d.get("settings", {})
    sched_settings = settings.get("scheduleSettings", {})
    reg_weeks = sched_settings.get("matchupPeriodCount") or 99

    members = {m.get("id"): m for m in d.get("members", [])}

    def manager(t):
        for oid in t.get("owners", []) or []:
            m = members.get(oid) or {}
            first = (m.get("firstName") or "").strip()
            if first:
                return first.title() if first.isupper() or first.islower() else first
            if m.get("displayName"):
                return m["displayName"]
        return ""

    teams = []
    for t in d.get("teams", []):
        name = t.get("name") or f'{t.get("location", "")} {t.get("nickname", "")}'.strip()
        teams.append({
            "id": t["id"],
            "name": " ".join(name.split()),
            "abbrev": t.get("abbrev", ""),
            "manager": manager(t),
            "espn_seed": t.get("playoffSeed") or None,
            "owners": t.get("owners") or [],   # used to match past seasons; not written out
        })

    games = []
    for m in d.get("schedule", []):
        wk = m.get("matchupPeriodId")
        if not wk or wk > reg_weeks or m.get("winner") in (None, "UNDECIDED"):
            continue
        if a.through_week and wk > a.through_week:
            continue
        home, away = m.get("home"), m.get("away")
        if not home or not away:   # bye
            continue
        games.append({
            "week": wk,
            "home": home["teamId"], "home_score": round(home.get("totalPoints", 0.0), 2),
            "away": away["teamId"], "away_score": round(away.get("totalPoints", 0.0), 2),
        })
    games.sort(key=lambda g: (g["week"], g["home"]))
    if not games:
        sys.exit("No finished regular-season games yet.")

    past = []
    if a.history > 0:
        prev = (d.get("status") or {}).get("previousSeasons") or list(range(a.season - 1, a.season - 1 - a.history, -1))
        past = sorted((y for y in prev if y < a.season), reverse=True)[:a.history]
    hist = history(a.league, teams, past) if past else None
    for t in teams:
        t.pop("owners", None)

    out = {
        "league": settings.get("name") or f"League {a.league}",
        "season": a.season,
        "source": "ESPN",
        "through_week": max(g["week"] for g in games),
        "playoff_teams": sched_settings.get("playoffTeamCount"),
        "teams": sorted(teams, key=lambda t: t["id"]),
        "games": games,
    }
    if hist and hist["seasons"]:
        out["history"] = hist
    if a.through_week:
        # ESPN's playoffSeed reflects the live standings, not the week asked for.
        out["note"] = "espn_seed is ESPN's current seeding, which may be later than through_week."
    with open(a.out, "w") as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    hs = out.get("history", {}).get("seasons", [])
    print(f"Wrote {a.out}: {len(teams)} teams, {len(games)} games, weeks 1-{out['through_week']}"
          + (f", history {hs[0]}-{hs[-1]} ({len(hs)} seasons)." if hs else ", no league history."))


if __name__ == "__main__":
    main()
