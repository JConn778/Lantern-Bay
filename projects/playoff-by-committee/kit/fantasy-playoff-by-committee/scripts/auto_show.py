#!/usr/bin/env python3
"""Seed the league by the rubric and draft every line of show.json, with no TODOs left.

    python3 auto_show.py resume.json [--no-legacy] [--order 4,2,8,...] [--you 6] [-o show.json]

The quick way: a complete show.json from the numbers alone, ready for build_poster.py and
build_video.py. The words are plain and factual. For better writing, have Claude (or you)
rewrite them following reference/writing-guide.md; the numbers stay as they are.

Seeding follows reference/committee-rubric.md, mechanically:
  - Teams with the same record are compared pair by pair: head-to-head, then quality wins,
    then (with league history) legacy in a close call, then common opponents, schedule, margin.
    Each team's rank in its group is how many of those pairs it wins.
  - A team one game behind jumps the team above it only if it won their head-to-head and
    has at least two more quality wins.
  - Legacy decides only a close call: head-to-head even, quality wins within one, and exactly
    one of the two a blue blood.
--order skips the seeding and drafts the words for your order instead.
"""
import argparse
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from new_show import scaffold  # noqa: E402

WORDS = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
         "sixteen seventeen eighteen nineteen twenty").split()


def word(n):
    return WORDS[n] if 0 <= n < len(WORDS) else str(n)


def rec_words(rec):
    parts = [word(int(x)) for x in rec.split("-")]
    return f"{parts[0]} and {parts[1]}" if len(parts) == 2 else f"{parts[0]}, {parts[1]} and {parts[2]}"


def cap(s):
    return s[:1].upper() + s[1:]


def wl(rec):
    w, l, *t = (int(x) for x in rec.split("-"))
    return w, l, (t[0] if t else 0)


class League:
    def __init__(self, r, legacy=True):
        self.r = r
        self.by = {t["id"]: t for t in r["teams"]}
        self.legacy = legacy and any(t.get("legacy") for t in r["teams"])

    def q(self, tid):
        return sum(x["count"] for x in self.by[tid]["quality_wins"])

    def h2h(self, a, b):
        h = self.by[a]["h2h"].get(str(b))
        if not h:
            return 0, None
        w, l, _ = wl(h["record"])
        return w - l, h["record"]

    def common(self, a, b):
        c = self.r["common"].get(f"{min(a, b)}-{max(a, b)}")
        if not c or not c["opponents"]:
            return 0.0, None, None
        ra, rb = c[str(a)], c[str(b)]
        pa = (lambda w, l, t: (w + .5 * t) / max(1, w + l + t))(*wl(ra))
        pb = (lambda w, l, t: (w + .5 * t) / max(1, w + l + t))(*wl(rb))
        return pa - pb, ra, rb

    def blue(self, tid):
        g = self.by[tid].get("legacy") or {}
        return g.get("tier") == "Blue blood"

    def margin(self, tid):
        return float(self.by[tid]["margin"].replace("−", "-").replace("+", ""))

    def decide(self, a, b, legacy=None):
        """Who goes ahead between two teams with the same record, and why: (winner, loser, reason, detail)."""
        legacy = self.legacy if legacy is None else legacy
        net, rec = self.h2h(a, b)
        if net:
            w, l = (a, b) if net > 0 else (b, a)
            return w, l, "h2h", self.h2h(w, l)[1]
        qa, qb = self.q(a), self.q(b)
        if abs(qa - qb) >= 2:
            w, l = (a, b) if qa > qb else (b, a)
            return w, l, "quality", (max(qa, qb), min(qa, qb))
        if legacy and self.blue(a) != self.blue(b):
            w, l = (a, b) if self.blue(a) else (b, a)
            return w, l, "legacy", self.by[w]["legacy"]["titles"]
        if qa != qb:
            w, l = (a, b) if qa > qb else (b, a)
            return w, l, "quality", (max(qa, qb), min(qa, qb))
        d, ra, rb = self.common(a, b)
        if abs(d) > 1e-9:
            w, l = (a, b) if d > 0 else (b, a)
            return w, l, "common", (ra, rb) if w == a else (rb, ra)
        sa, sb = self.by[a]["sos_value"], self.by[b]["sos_value"]
        if abs(sa - sb) >= 0.005:
            w, l = (a, b) if sa > sb else (b, a)
            return w, l, "sos", (self.by[w]["sos"], self.by[l]["sos"])
        ma, mb = self.margin(a), self.margin(b)
        w, l = (a, b) if (ma, -a) >= (mb, -b) else (b, a)
        return w, l, "margin", (self.by[w]["margin"], self.by[l]["margin"])

    def seed(self, legacy=None):
        """Committee order, best first."""
        teams = sorted(self.by.values(), key=lambda t: -t["pct"])
        groups, cur = [], []
        for t in teams:
            if cur and t["pct"] != cur[0]["pct"]:
                groups.append(cur)
                cur = []
            cur.append(t)
        groups.append(cur)
        order = []
        for g in groups:
            ids = [t["id"] for t in g]
            score = {i: 0 for i in ids}
            for x in range(len(ids)):
                for y in range(x + 1, len(ids)):
                    score[self.decide(ids[x], ids[y], legacy)[0]] += 1
            order += sorted(ids, key=lambda i: (-score[i], -self.q(i), -self.margin(i)))
        # one game back can jump the team just above: head-to-head win and two more quality wins
        for k in range(len(order) - 1):
            a, b = order[k], order[k + 1]
            wa, la, _ = wl(self.by[a]["record"])
            wb, lb, _ = wl(self.by[b]["record"])
            if ((wa - wb) + (lb - la)) / 2 == 1 and self.h2h(b, a)[0] > 0 and self.q(b) - self.q(a) >= 2:
                order[k], order[k + 1] = b, a
        return order

    def why_pair(self, a, b):
        """The reason a is ahead of b (a seeded just above b)."""
        if self.by[a]["pct"] != self.by[b]["pct"]:
            if self.by[a]["pct"] < self.by[b]["pct"]:
                return "jump", (self.h2h(a, b)[1], self.q(a), self.q(b))
            return "record", None
        w, _, reason, detail = self.decide(a, b)
        if w == a:
            return reason, detail
        # a is ahead despite losing the pair (a head-to-head circle, or the user's own order):
        # say what a does have
        qa, qb = self.q(a), self.q(b)
        if qa > qb:
            return ("quality_over" if reason == "h2h" else "quality"), (qa, qb)
        if self.margin(a) > self.margin(b):
            return "margin", (self.by[a]["margin"], self.by[b]["margin"])
        return "user", None


def draft(r, order, legacy=True, you=None, shorts=None):
    L = League(r, legacy)
    show = scaffold(r, order, you=you, shorts=shorts)
    teams = show["teams"]
    by_id = {t["id"]: t for t in teams}
    short = {t["id"]: t["short"] for t in teams}
    mgr = {t["id"]: t["manager"] or t["short"] for t in teams}
    n, p = len(teams), show["league"]["playoff_spots"]
    if not L.legacy:
        for t in teams:
            t.update(tier=None, titles=None, legacy_label=None, legacy=None)
        show["criteria"] = [c for c in show["criteria"] if c != "Legacy"]
        show["footnotes"] = [f for f in show["footnotes"] if not f.startswith("<b>Legacy:")]

    pairs = {k: L.why_pair(order[k - 1], order[k]) for k in range(1, n)}   # k: seed k over seed k+1

    def sweeps(tid):
        out, against = [], []
        for opp, h in r["teams"][[x["id"] for x in r["teams"]].index(tid)]["h2h"].items():
            w, l, _ = wl(h["record"])
            if w >= 2 and not l:
                out.append(short[int(opp)])
            if l >= 2 and not w:
                against.append(short[int(opp)])
        return out, against

    def over(k, spoken=False):
        """Sentence: why seed k is ahead of seed k+1."""
        if k >= n:
            return ""
        a, b = order[k - 1], order[k]
        reason, d = pairs[k]
        B = short[b]
        if reason == "h2h":
            return f"Won the head-to-head with {B}." if spoken else f"Ahead of {B} on head-to-head, {d}."
        if reason == "quality":
            return (f"More quality wins than {B}." if spoken else f"Ahead of {B} on quality wins, {d[0]} to {d[1]}.")
        if reason == "legacy":
            t = word(d) if spoken else str(d)
            return (f"A thinner résumé than {B}, but {t} titles, and on a call this close, the blue blood gets the nod."
                    if spoken else f"A thinner résumé than {B}, but {t} titles. On a call this close, the committee gave the blue blood the benefit of the doubt.")
        if reason == "common":
            return (f"Better against common opponents than {B}." if spoken
                    else f"Ahead of {B} on common opponents, {d[0]} to {d[1]}.")
        if reason == "sos":
            return f"A tougher schedule than {B}." if spoken else f"Ahead of {B} on schedule strength, {d[0]} to {d[1]}."
        if reason == "margin":
            return f"A better scoring margin than {B}." if spoken else f"Ahead of {B} on scoring margin, {d[0]} to {d[1]} a game."
        if reason == "quality_over":
            return (f"More quality wins than {B}, despite losing to them." if spoken
                    else f"Ahead of {B} on quality wins, {d[0]} to {d[1]}, despite losing their head-to-head.")
        if reason == "jump":
            return (f"Jumps {B} despite a worse record: won the head-to-head, with more quality wins."
                    if spoken else f"Jumps {B} despite a worse record: won their head-to-head {d[0]}, with {d[1]} quality wins to {d[2]}.")
        return ""

    def knock(k, spoken=False):
        """Sentence: why seed k isn't higher."""
        tid = order[k - 1]
        if k > 1 and pairs[k - 1][0] == "legacy":
            A = short[order[k - 2]]
            return (f"The better résumé, but no titles to match {A}'s {word(pairs[k - 1][1])}." if spoken
                    else f"The better résumé than {A}, but not the pedigree: {A} have {pairs[k - 1][1]} titles.")
        _, against = sweeps(tid)
        if against:
            x = next(t for t in r["teams"] if short[t["id"]] == against[0])
            rec = f" ({x['record']})" if x["pct"] < 0.5 else ""
            return f"The knock: swept by {against[0]}." if spoken else f"Swept by {against[0]}{rec}."
        bl = r["teams"][[x["id"] for x in r["teams"]].index(tid)]["big_losses"]
        if bl and not spoken:
            return f"Worst loss: by {bl[0]['by']:.1f} to {short[next(x['id'] for x in r['teams'] if x['name'] == bl[0]['opp'])]}."
        return ""

    best = max(t["pct"] for t in r["teams"])
    for t in teams:
        k, tid = t["seed"], t["id"]
        q = L.q(tid)
        if k == 1 and sum(x["pct"] == best for x in r["teams"]) == 1:
            lead = f"Best record in the league at {t['record']}, {t['vs_winning']} against teams at .500 or better."
        else:
            lead = f"{t['record']}, {t['vs_winning']} against teams at .500 or better."
        if q == 0:
            lead = lead[:-1] + ", with no quality wins."
        t["why"] = " ".join(x for x in (lead, over(k), knock(k)) if x)

        keys = [x.strip() for x in t["quality_wins"].split(",")] if q else []
        second = ""
        if k > 1 and pairs[k - 1][0] == "legacy":
            second = "BETTER RÉSUMÉ, OUT ON LEGACY" if k == p + 1 else "BETTER RÉSUMÉ, LESS PEDIGREE"
        elif k < n and pairs[k][0] == "legacy":
            second = f"IN ON {pairs[k][1]} TITLES" if k == p else f"AHEAD ON {pairs[k][1]} TITLES"
        else:
            _, against = sweeps(tid)
            sw, _ = sweeps(tid)
            second = f"SWEPT BY {against[0]}" if against else (f"SWEPT {sw[0]}" if sw else f"{t['vs_winning']} VS .500+")
        first = "KEY WINS: " + ", ".join(keys) if keys else "NO QUALITY WINS"
        while keys and len(first) + len(second) > 66:
            keys.pop()
            first = "KEY WINS: " + ", ".join(keys) if keys else "NO QUALITY WINS"
        t["lower_third"] = (first + "  |  " + second).upper()

    lines = show["narration"]["lines"]
    weeks = show["league"]["through_week"]
    lines["open"] = (f"{cap(word(weeks))} weeks are in the books. {cap(word(n))} teams, {word(p)} spots. This committee seeds by "
                     "résumé: quality wins, head-to-head, schedule, the eye test." + (" And, yes, legacy." if L.legacy else ""))
    for t in teams:
        k, tid = t["seed"], t["id"]
        if k == 1:
            head = f"And number one: {t['name']}."
        elif k == p:
            head = f"Now the field. Number {word(k)}: {t['name']}."
        elif k == p + 1:
            head = f"Number {word(k)}, first team out: {t['name']}."
        else:
            head = f"Number {word(k)}: {t['name']}."
        body = f"{mgr[tid]} goes {rec_words(t['record'])}, {rec_words(t['vs_winning'])} against good teams."
        extra = over(k, True) if k < n and pairs[k][0] not in ("record", "user") else knock(k, True)
        if not extra and k < n:
            extra = knock(k, True)
        lines[str(k)] = " ".join(x for x in (head, body, extra) if x)
    s = {t["seed"]: t for t in teams}
    lines["bracket"] = (f"Your semifinals: {mgr[s[1]['id']]} against {mgr[s[4]['id']]}, one versus four. "
                        f"And {mgr[s[2]['id']]} against {mgr[s[3]['id']]}, two versus three.")
    a_in, b_out = s[p], s[p + 1]
    lines["outro"] = f"Coming up: the committee on the call that will start arguments. {a_in['short']} in, {b_out['short']} out."

    reason, d = pairs[p]
    A, B = a_in["short"], b_out["short"]
    quote = {
        "h2h": lambda: f"{A} won the head-to-head, {d}. That settles the last spot.",
        "quality": lambda: f"The last spot came down to quality wins: {A} {d[0] if d else ''}, {B} {d[1] if d else ''}.",
        "legacy": lambda: f"On résumé alone, it's {B}. But when it's this close, {word(d) if isinstance(d, int) else 'the titles'} titles buy the benefit of the doubt.",
        "common": lambda: f"Head-to-head and quality wins were a wash, so common opponents decided it: {A} {d[0] if d else ''}, {B} {d[1] if d else ''}.",
        "sos": lambda: f"Everything else was even. {A} played the tougher schedule.",
        "margin": lambda: f"Everything else was even. {A} won by more.",
        "record": lambda: f"{A} have the better record, and nothing in {B}'s résumé was enough to jump them.",
        "quality_over": lambda: f"{A} lost to {B} but have more quality wins, {d[0]} to {d[1]}.",
        "jump": lambda: f"{A} beat {B} head-to-head and have the better résumé. One game in the standings wasn't enough to keep them out.",
        "user": lambda: f"{A} over {B}: the committee's call.",
    }[reason]()
    show["quote"] = {"text": quote, "plate": f"On the {A}–{B} call"}

    changes = []
    for t in teams:
        e, k = t.get("espn_seed"), t["seed"]
        if not e or e == k:
            continue
        move = "up" if k < e else "down"
        tail = ", and into the field" if k <= p < e else ", and out of the field" if e <= p < k else ""
        why = over(k) if move == "up" and k < n else knock(k) or over(k)
        changes.append(f"<b>{t['short']} move {move}, {e} to {k}{tail}.</b> {why}".strip())
    show["espn_changes"] = changes

    sos = [x["sos_value"] for x in r["teams"]]
    light = max(sos) - min(sos) < 0.04
    close = {"legacy": "legacy decided it", "h2h": "head-to-head decided it", "quality": "quality wins decided it",
             "common": "common opponents decided it", "sos": "schedule strength decided it", "margin": "scoring margin decided it",
             "record": "record decided it", "quality_over": "quality wins outweighed head-to-head", "jump": "head-to-head and quality wins beat a one-game gap", "user": "it's the committee's call"}[reason]
    show["footnotes"] = [f if not f.startswith("TODO") else
                         (f"SOS runs from {min(x['sos'] for x in r['teams'])} to {max(x['sos'] for x in r['teams'])}, so it "
                          + ("barely separates teams and was weighted lightly. " if light else "carried real weight. ")
                          + f"The closest call is the last spot, {A} over {B}: {close}.")
                         for f in show["footnotes"]]
    return show


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("resume")
    ap.add_argument("--no-legacy", action="store_true", help="seed on this season alone, even with league history")
    ap.add_argument("--order", help="your own order (team ids, seed 1 first); skips the seeding")
    ap.add_argument("--you", type=int, help="your team's id, highlighted on the poster")
    ap.add_argument("-o", "--out", default=None)
    a = ap.parse_args()
    src = pathlib.Path(a.resume)
    r = json.loads(src.read_text())
    L = League(r, not a.no_legacy)
    order = [int(x) for x in a.order.split(",")] if a.order else L.seed()
    try:
        show = draft(r, order, legacy=not a.no_legacy, you=a.you)
    except ValueError as e:
        raise SystemExit(str(e))
    out = pathlib.Path(a.out) if a.out else src.parent / "show.json"
    out.write_text(json.dumps(show, indent=1, ensure_ascii=False))
    for t in show["teams"]:
        print(f"{t['seed']:>2}. {t['name']} ({t['record']}): {t['why']}")
    print(f"\nWrote {out}. Every line is drafted; read them, rewrite any you like, then build.")


if __name__ == "__main__":
    main()
