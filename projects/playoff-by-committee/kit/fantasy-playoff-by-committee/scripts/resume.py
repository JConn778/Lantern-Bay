#!/usr/bin/env python3
"""Turn league.json into the numbers a committee looks at: resume.json + resume.md.

    python3 resume.py league.json [--out-dir .]

For every team: record, record against teams at .500 or better ("quality" games),
strength of schedule, scoring margin, head-to-head with every opponent, current streak,
biggest losses, and ESPN's seed. For every pair of teams: their records against common
opponents. Standard library only.

Definitions (they also go in the poster's footnote):
  Quality win  a win over a team that finished .500 or better.
  SOS          opponents' win percentage, leaving out their games against the team itself,
               counted once per game played (play someone twice, they count twice).
  Margin       average points for minus points against, per game.

If league.json has "history" (past seasons, from fetch_espn.py or written by hand), each team
also gets "legacy": seasons, titles, runner-up finishes, playoff trips, all-time record, and a
tier. This is the blue-blood factor: brand names the committee gives the benefit of the doubt.
  Blue blood   two or more titles.
  Contender    a title, or the playoffs in at least half its seasons.
  Upstart      neither (including teams with no history yet).
"""
import argparse
import itertools
import json
import pathlib
from collections import defaultdict


def rec_str(w, l, t=0):
    return f"{w}-{l}" + (f"-{t}" if t else "")


def pct(w, l, t=0):
    g = w + l + t
    return (w + 0.5 * t) / g if g else 0.0


def pct_str(p):
    s = f"{p:.3f}"
    return s[1:] if s.startswith("0") else s


def signed(x, nd=1):
    s = f"{abs(x):.{nd}f}"
    return ("+" if x > 0 else "−" if x < 0 else "") + s


def legacy(rows):
    """Legacy numbers from a team's past seasons (oldest first). None if there are none."""
    if not rows:
        return None
    w = sum(r.get("wins", 0) for r in rows)
    l = sum(r.get("losses", 0) for r in rows)
    ti = sum(r.get("ties", 0) for r in rows)
    titles = [r["season"] for r in rows if r.get("finish") == 1]
    seconds = [r["season"] for r in rows if r.get("finish") == 2]
    trips = sum(bool(r.get("playoffs")) for r in rows)
    n = len(rows)
    if len(titles) >= 2:
        tier = "Blue blood"
    elif titles or trips * 2 >= n:
        tier = "Contender"
    else:
        tier = "Upstart"
    bits = []
    if titles:
        bits.append(f"{len(titles)} title{'s' if len(titles) > 1 else ''} ({', '.join(map(str, titles))})")
    if seconds:
        bits.append(f"{len(seconds)} runner-up")
    bits.append(f"playoffs {trips} of {n}")
    bits.append(f"{pct_str(pct(w, l, ti))} all-time")
    return {
        "seasons": n, "first": rows[0]["season"], "titles": len(titles), "title_years": titles,
        "runner_up": len(seconds), "playoffs": trips, "record": rec_str(w, l, ti),
        "pct": round(pct(w, l, ti), 4), "tier": tier,
        "label": (f"{len(titles)}× champ" if titles else "No titles"),
        "summary": " · ".join(bits),
        # rough size of the brand, for sorting: titles count most, then finals, then playoff trips
        "points": round(3 * len(titles) + 1.5 * len(seconds) + trips, 1),
    }


def build(league):
    teams = {t["id"]: t for t in league["teams"]}
    upto = league.get("through_week") or 99
    games = [g for g in league["games"] if g["week"] <= upto]

    log = defaultdict(list)   # team -> [(week, opp, pf, pa)]
    for g in games:
        log[g["home"]].append((g["week"], g["away"], g["home_score"], g["away_score"]))
        log[g["away"]].append((g["week"], g["home"], g["away_score"], g["home_score"]))

    def wlt(rows):
        w = sum(pf > pa for _, _, pf, pa in rows)
        l = sum(pf < pa for _, _, pf, pa in rows)
        return w, l, len(rows) - w - l

    overall = {tid: wlt(log[tid]) for tid in teams}
    winning = {tid for tid in teams if pct(*overall[tid]) >= 0.5}

    hist = (league.get("history") or {}).get("teams") or {}
    out = []
    for tid, t in teams.items():
        rows = sorted(log[tid])
        w, l, ti = overall[tid]
        g = len(rows)
        pf = sum(r[2] for r in rows)
        pa = sum(r[3] for r in rows)

        # SOS: each opponent's record without its games against this team, once per game played
        sw = sg = 0.0
        for _, opp, _, _ in rows:
            ow, ol, ot = wlt([r for r in log[opp] if r[1] != tid])
            sw += ow + 0.5 * ot
            sg += ow + ol + ot
        sos = sw / sg if sg else 0.0

        q = [r for r in rows if r[1] in winning]
        nq = [r for r in rows if r[1] not in winning]
        qwins = defaultdict(int)
        for _, opp, a, b in q:
            if a > b:
                qwins[opp] += 1

        h2h = {}
        for opp in sorted({r[1] for r in rows}):
            rr = [r for r in rows if r[1] == opp]
            hw, hl, ht = wlt(rr)
            h2h[str(opp)] = {"record": rec_str(hw, hl, ht), "diff": round(sum(a - b for _, _, a, b in rr), 2),
                             "games": [{"week": wk, "for": a, "against": b} for wk, _, a, b in rr]}

        streak, kind = 0, None
        for _, _, a, b in reversed(rows):
            k = "W" if a > b else "L" if a < b else "T"
            if kind in (None, k):
                kind, streak = k, streak + 1
            else:
                break

        losses = sorted((r for r in rows if r[2] < r[3]), key=lambda r: r[2] - r[3])
        wins = sorted((r for r in rows if r[2] > r[3]), key=lambda r: r[3] - r[2])
        out.append({
            "id": tid,
            "name": t["name"],
            "manager": t.get("manager", ""),
            "record": rec_str(w, l, ti), "wins": w, "losses": l, "ties": ti, "pct": round(pct(w, l, ti), 4),
            "points_for": round(pf, 2), "points_against": round(pa, 2),
            "margin": signed((pf - pa) / g if g else 0), "diff": signed(pf - pa),
            "sos": pct_str(sos), "sos_value": round(sos, 4),
            "vs_winning": rec_str(*wlt(q)), "vs_losing": rec_str(*wlt(nq)),
            "quality_wins": [{"id": o, "name": teams[o]["name"], "count": c} for o, c in sorted(qwins.items(), key=lambda kv: -kv[1])],
            "h2h": h2h,
            "streak": f"{kind}{streak}" if kind else "",
            "big_losses": [{"week": wk, "opp": teams[o]["name"], "by": round(b - a, 2)} for wk, o, a, b in losses[:3]],
            "big_wins": [{"week": wk, "opp": teams[o]["name"], "by": round(a - b, 2)} for wk, o, a, b in wins[:3]],
            "espn_seed": t.get("espn_seed"),
            "legacy": legacy(hist.get(str(tid))) if hist else None,
        })

    # ESPN seed fallback: win percentage, then points for
    if not all(x["espn_seed"] for x in out):
        for i, x in enumerate(sorted(out, key=lambda x: (-x["pct"], -x["points_for"])), 1):
            x["espn_seed"] = i
        espn_note = "ESPN seed computed here from record, then points for (league.json had none)."
    else:
        espn_note = "ESPN seed taken from ESPN."

    # common opponents for every pair
    common = {}
    for a, b in itertools.combinations(sorted(teams), 2):
        opps = ({r[1] for r in log[a]} & {r[1] for r in log[b]}) - {a, b}
        ra = wlt([r for r in log[a] if r[1] in opps])
        rb = wlt([r for r in log[b] if r[1] in opps])
        common[f"{a}-{b}"] = {"opponents": len(opps), str(a): rec_str(*ra), str(b): rec_str(*rb)}

    def qpct(x):
        w, l, *t = map(int, x["vs_winning"].split("-"))
        return pct(w, l, t[0] if t else 0)

    start = sorted(out, key=lambda x: (-x["pct"], -qpct(x), -x["points_for"] + x["points_against"]))
    seasons = (league.get("history") or {}).get("seasons") or []
    if hist:
        for x in out:   # teams with no past seasons are new to the league
            x["legacy"] = x["legacy"] or {"seasons": 0, "first": None, "titles": 0, "title_years": [], "runner_up": 0,
                                          "playoffs": 0, "record": "0-0", "pct": 0.0, "tier": "Upstart",
                                          "label": "New", "summary": "first season", "points": 0}
        ranked = sorted(out, key=lambda x: (-x["legacy"]["points"], -x["legacy"]["pct"]))
        for i, x in enumerate(ranked, 1):
            x["legacy"]["rank"] = i
    return {
        "history_seasons": seasons,
        "league": league.get("league"), "season": league.get("season"),
        "through_week": max((g["week"] for g in games), default=0),
        "playoff_teams": league.get("playoff_teams"),
        "winning_teams": sorted(winning),
        "espn_note": espn_note,
        "start_order": [x["id"] for x in start],
        "teams": sorted(out, key=lambda x: x["id"]),
        "common": common,
    }


def markdown(r):
    by = {t["id"]: t for t in r["teams"]}
    lines = [f"# Résumés: {r['league']} {r['season']}, weeks 1-{r['through_week']}", "",
             "Starting order (record, then record vs .500+, then margin). The committee's order is a judgment call; see reference/committee-rubric.md.", "",
             "| # | Team | Mgr | W-L | vs .500+ | vs <.500 | SOS | Margin/g | Diff | Streak | ESPN | Quality wins |",
             "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for i, tid in enumerate(r["start_order"], 1):
        t = by[tid]
        qw = ", ".join(q["name"] + (f" ×{q['count']}" if q["count"] > 1 else "") for q in t["quality_wins"]) or "none"
        lines.append(f"| {i} | {t['name']} | {t['manager']} | {t['record']} | {t['vs_winning']} | {t['vs_losing']} | {t['sos']} | "
                     f"{t['margin']} | {t['diff']} | {t['streak']} | {t['espn_seed']} | {qw} |")
    lines += ["", f"{r['espn_note']} Teams at .500 or better: " + ", ".join(by[i]["name"] for i in r["winning_teams"]) + ".", "",
              "## Head-to-head (row team's record vs column team, point diff)", ""]
    ids = r["start_order"]
    lines.append("| | " + " | ".join(by[i]["name"][:14] for i in ids) + " |")
    lines.append("|---" * (len(ids) + 1) + "|")
    for a in ids:
        cells = []
        for b in ids:
            h = by[a]["h2h"].get(str(b))
            cells.append("—" if a == b else (f"{h['record']} ({signed(h['diff'])})" if h else "·"))
        lines.append(f"| {by[a]['name'][:14]} | " + " | ".join(cells) + " |")
    lines += ["", "## Common opponents (pairs next to each other in the starting order)", ""]
    for a, b in zip(ids, ids[1:]):
        k = f"{min(a, b)}-{max(a, b)}"
        c = r["common"][k]
        lines.append(f"- {by[a]['name']} {c[str(a)]} vs {by[b]['name']} {c[str(b)]} ({c['opponents']} common opponents)")
    if r.get("history_seasons"):
        hs = r["history_seasons"]
        lines += ["", f"## Legacy: the blue-blood factor ({hs[0]}-{hs[-1]}, {len(hs)} past seasons)", "",
                  "Not part of the starting order. Blue blood = two or more titles; Contender = a title or the playoffs in half its seasons; Upstart = neither. See reference/committee-rubric.md for how much it may count.", "",
                  "| Legacy rank | Team | Tier | Seasons | Titles | Runner-up | Playoffs | All-time |",
                  "|---|---|---|---|---|---|---|---|"]
        for t in sorted(r["teams"], key=lambda t: t["legacy"]["rank"]):
            g = t["legacy"]
            yrs = f" ({', '.join(map(str, g['title_years']))})" if g["title_years"] else ""
            lines.append(f"| {g['rank']} | {t['name']} | {g['tier']} | {g['seasons']} | {g['titles']}{yrs} | {g['runner_up']} | "
                         f"{g['playoffs']} of {g['seasons']} | {g['record']} ({pct_str(g['pct'])}) |")
    lines += ["", "## Biggest losses", ""]
    for tid in ids:
        t = by[tid]
        bl = ", ".join(f"wk {x['week']} by {x['by']:.1f} to {x['opp']}" for x in t["big_losses"]) or "none"
        lines.append(f"- {t['name']}: {bl}")
    return "\n".join(lines) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("league")
    ap.add_argument("--out-dir", default=None, help="default: next to league.json")
    a = ap.parse_args()
    src = pathlib.Path(a.league)
    out_dir = pathlib.Path(a.out_dir) if a.out_dir else src.parent
    r = build(json.loads(src.read_text()))
    (out_dir / "resume.json").write_text(json.dumps(r, indent=1, ensure_ascii=False))
    md = markdown(r)
    (out_dir / "resume.md").write_text(md)
    print(md)


if __name__ == "__main__":
    main()
