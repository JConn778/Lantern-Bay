#!/usr/bin/env python3
"""Start show.json, the one file the poster and the video are built from.

    python3 new_show.py resume.json --order 4,2,3,6,5,8,1,7 [--you 3] [-o show.json]

--order   team ids in committee order, seed 1 first (default: resume.json's starting order)
--you     your own team's id, highlighted on the poster (optional)
--shorts  short names used on the bracket and in copy, e.g. "4=Blues,2=Long Johns" (optional;
          unlisted teams get a guess you can edit in show.json)

Numbers come from resume.json. Everything a person (or Claude) has to write is left as
"TODO: ..." and the builders refuse to run until none are left. See reference/show-schema.md.
"""
import argparse
import json
import pathlib
import re

PALETTE = [  # bar colour, text colour
    ("#9e1b32", "#fff"), ("#1f3a68", "#fff"), ("#d9a43a", "#1d140c"), ("#0f6b74", "#fff"),
    ("#4b2e83", "#fff"), ("#b9501b", "#fff"), ("#22573a", "#fff"), ("#3d434c", "#fff"),
    ("#7a2048", "#fff"), ("#2f5d8a", "#fff"), ("#5b6b1f", "#fff"), ("#6b4423", "#fff"),
]
SMALL = {"the", "a", "an", "of", "and", "&", "da", "de"}


def short_name(name):
    """A first guess at the short name used on the bracket and in narration. Edit it."""
    words = [w for w in re.sub(r"[^\w\s'&-]", "", name).split()]
    while len(words) > 1 and words[0].lower() in SMALL:
        words = words[1:]
    if len(" ".join(words)) <= 13:
        return " ".join(words)
    sig = [w for w in words if w.lower() not in SMALL]
    if len(sig[-1]) >= 5:          # "Field Goal Phantoms" -> "Phantoms"
        return sig[-1]
    two = " ".join(sig[-2:])       # "Sack Lunch Crew" -> "Lunch Crew"
    return two if len(two) <= 14 else sig[-1]


def monogram(name, letters=2):
    words = [w for w in re.sub(r"[^\w\s]", "", name).split() if w.lower() not in SMALL] or name.split()
    return "".join(w[0] for w in words[:letters]).upper() or "?"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("resume")
    ap.add_argument("--order", help="comma-separated team ids, seed 1 first")
    ap.add_argument("--you", type=int, help="your team's id")
    ap.add_argument("--shorts", help='short names, e.g. "4=Blues,2=Long Johns"')
    ap.add_argument("--playoff-spots", type=int, default=4)
    ap.add_argument("-o", "--out", default=None)
    a = ap.parse_args()

    src = pathlib.Path(a.resume)
    r = json.loads(src.read_text())
    order = [int(x) for x in a.order.split(",")] if a.order else r["start_order"]
    shorts = {}
    for pair in (a.shorts.split(",") if a.shorts else []):
        k, v = pair.split("=", 1)
        shorts[int(k)] = v.strip()
    try:
        show = scaffold(r, order, you=a.you, shorts=shorts, spots=a.playoff_spots)
    except ValueError as e:
        raise SystemExit(str(e))
    out = pathlib.Path(a.out) if a.out else src.parent / "show.json"
    out.write_text(json.dumps(show, indent=1, ensure_ascii=False))
    print(f"Wrote {out}. Fill in every TODO, then run build_poster.py and build_video.py.")


def scaffold(r, order, you=None, shorts=None, spots=4):
    """show.json as a dict: every number filled, every piece of writing a TODO."""
    by = {t["id"]: t for t in r["teams"]}
    if sorted(order) != sorted(by):
        raise ValueError(f"The order must list every team id exactly once: {sorted(by)}")
    if spots != 4:
        raise ValueError("The templates draw a 4-team bracket. For another format, see SKILL.md, 'Other formats'.")
    shorts = {**{tid: short_name(by[tid]["name"]) for tid in order}, **(shorts or {})}
    teams = []
    for seed, tid in enumerate(order, 1):
        t = by[tid]
        color, ink = PALETTE[(seed - 1) % len(PALETTE)]
        qw = ", ".join(shorts[q["id"]] + (f" ×{q['count']}" if q["count"] > 1 else "") for q in t["quality_wins"])
        teams.append({
            "seed": seed, "id": tid,
            "name": t["name"], "short": shorts[tid], "manager": t["manager"],
            "color": color, "ink": ink, "mono": monogram(t["name"]),
            "logo": None, "logo_fit": "art",
            "record": t["record"], "vs_winning": t["vs_winning"], "vs_losing": t["vs_losing"],
            "sos": t["sos"], "margin": t["margin"], "espn_seed": t["espn_seed"],
            "quality_wins": qw or "None",
            "tier": (t.get("legacy") or {}).get("tier"),
            "titles": (t.get("legacy") or {}).get("titles"),
            "legacy_label": (t.get("legacy") or {}).get("label"),
            "legacy": (t.get("legacy") or {}).get("summary"),
            "why": "TODO: one or two sentences on why this seed (cite head-to-head, quality wins, common opponents).",
            "lower_third": "TODO: one ALL-CAPS line for the video, e.g. KEY WINS: X, Y ×2  |  LOST TWICE TO Z",
            "say": None,
            "you": tid == you,
        })

    n, p = len(teams), spots
    lines = {"open": f"TODO: about 25 words. {r['through_week']} weeks in the books, {n} teams, {p} spots, and how this committee seeds."}
    for t in reversed(teams):
        lines[str(t["seed"])] = f"TODO: about 35 words. 'Number {t['seed']}: {t['name']}.' then the résumé in plain speech."
    lines["bracket"] = f"TODO: name both semifinals: 1 versus {p}, 2 versus 3."
    lines["outro"] = "TODO: 'Coming up: the committee on ...' the call people will argue about."

    has_legacy = any(t.get("legacy") for t in r["teams"])
    league = r.get("league") or "League"
    show = {
        "league": {"name": league, "short": monogram(league, 4) if len(league) > 8 else league.upper(),
                   "season": r.get("season"), "through_week": r["through_week"], "playoff_spots": p},
        "title": f"If the CFP Committee Seeded the {league}",
        "criteria": ["Strength of schedule", "Head-to-head", "Common opponents", "Résumé", "Eye test"] + (["Legacy"] if has_legacy else []),
        "not_used": "Not wins, points for, or ESPN tiebreakers.",
        "teams": teams,
        "espn_changes": ["TODO: one line per team the committee moved from its ESPN seed, e.g. <b>X moves up, 4 to 3.</b> Why it matters."],
        "footnotes": [
            "<b>Quality win:</b> a win over a team that finished .500 or better. <b>SOS:</b> opponents' win percentage, excluding games against the team itself. <b>Margin:</b> average points for minus against, per game (gm).",
            "TODO: one or two sentences on how the committee weighed things, and the closest call.",
        ] + ([
            f"<b>Legacy:</b> titles, finals and playoff trips over {len(r['history_seasons'])} past seasons ({r['history_seasons'][0]}-{r['history_seasons'][-1]}). "
            "<b>Blue blood:</b> two or more titles. Like the real committee, it gives brand names the benefit of the doubt in a close call, never more.",
        ] if has_legacy and r.get("history_seasons") else []) + [
            f"Data: {r.get('league')} {r.get('season')} schedules and standings, weeks 1 to {r['through_week']}.",
        ],
        "quote": {"text": "TODO: the committee's one-line explanation of its closest call.", "plate": "TODO: On the X–Y call"},
        "narration": {"voice": "am_michael", "speed": 1.0, "lines": lines},
        "previews": [],
        "music": None,
    }
    return show


if __name__ == "__main__":
    main()
