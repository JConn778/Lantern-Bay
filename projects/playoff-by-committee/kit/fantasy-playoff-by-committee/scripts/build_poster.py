#!/usr/bin/env python3
"""Build the seeding poster from show.json: one self-contained HTML file, plus a PNG.

    python3 build_poster.py show.json [-o poster.html] [--no-png]

The HTML embeds its fonts, so it opens anywhere and can be sent as a single file.
The PNG (1080 px wide, full height) needs Google Chrome and Node 22+; see SETUP.md.
"""
import argparse
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import KIT, esc, font_faces, load_show, seal  # noqa: E402

TRI_UP = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3l8 13H2z"/></svg>'
TRI_DN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17L2 4h16z"/></svg>'
SPARK = '<path d="M0-1C.1-.22.22-.1 1 0C.22.1.1.22 0 1C-.1.22-.22.1-1 0C-.22-.1-.1-.22 0-1Z"/>'
EXTRA_CSS = """
.nb{white-space:nowrap}
.mini.me{background:var(--plate-me);border:4px solid var(--gold)}
.hero.me{box-shadow:0 0 0 4px var(--gold-hi)}
.bb{display:inline-block;vertical-align:.12em;margin-right:12px;background:var(--gold);color:var(--ground);font-style:normal;font-weight:900;font-size:.72em;letter-spacing:.1em;text-transform:uppercase;padding:3px 12px 4px;border-radius:999px;white-space:nowrap;line-height:1.1}
.qw.lg{margin-top:12px}
.mini .qw.lg{font-size:26px;margin:12px 0 0}.mini .qw.lg i{font-size:22px}
"""


def nb(html):
    """Keep records and scores like 7-6 or 6-5-1 on one line."""
    return re.sub(r"(?<![\w-])(\d+-\d+(?:-\d+)?)(?![\w-])", r'<span class="nb">\1</span>', html)


def chips(t, espn=True, gm="/gm"):
    out = (f'<span class="chip"><i>vs .500+</i><b>{t["vs_winning"]}</b></span>'
           f'<span class="chip"><i>SOS</i><b>{t["sos"]}</b></span>'
           f'<span class="chip"><i>Margin</i><b>{t["margin"]}{gm}</b></span>')
    if espn and t.get("espn_seed"):
        e, s = t["espn_seed"], t["seed"]
        cls, icon = (" up", TRI_UP) if s < e else (" down", TRI_DN) if s > e else ("", "")
        out += f'<span class="chip esp{cls}">{icon}<i>ESPN</i><b>{e}</b></span>'
    return out


def legacy_line(t):
    if not t.get("legacy"):
        return ""
    bb = '<span class="bb">Blue blood</span>' if t.get("tier") == "Blue blood" else ""
    parts = " · ".join(f'<span class="nb">{esc(x)}</span>' for x in t["legacy"].split(" · "))
    return f'<p class="qw lg"><i>Legacy</i>{bb}{parts}</p>'


def plate(t, cls):
    me = " me" if t.get("you") else ""
    return f'''  <article class="plate {cls}{me}">
    <div class="top"><div class="rk">{t["seed"]}</div><h3>{esc(t["name"])}</h3></div>
    <div class="row2"><span class="rec">{t["record"]}</span>
      {chips(t)}</div>
    <p class="qw"><i>Quality wins</i>{esc(t["quality_wins"])}</p>{legacy_line(t)}
    <p class="why">{nb(t["why"])}</p>
  </article>'''


def espn_chart(teams, p):
    """ESPN order on the left, committee order on the right, a line per team. None if nothing moved."""
    by_seed = {t["seed"]: t for t in teams}
    by_espn = {t["espn_seed"]: t for t in teams if t.get("espn_seed")}
    if len(by_espn) != len(teams):
        return None
    m = p
    while True:
        grow = max([m] + [t["seed"] for k, t in by_espn.items() if k <= m] + [t["espn_seed"] for k, t in by_seed.items() if k <= m])
        if grow == m:
            break
        m = grow
    rows = range(1, m + 1)
    if all(by_seed[k]["espn_seed"] == k for k in rows):
        return None
    step, top = 60, 94
    h = top + (m - 1) * step + 24 + (26 if m > p else 0)
    y = lambda k: top + (k - 1) * step + (26 if m > p and k > p else 0)
    lines, left, right = [], [], []
    for k in rows:
        t = by_espn[k]
        a, b = y(k) - 12, y(t["seed"]) - 12
        if t["seed"] == k:
            lines.append(f'<path d="M300 {a}H528" stroke="#7a5524" stroke-width="3"/>')
        elif t["seed"] < k:
            lines.append(f'<path d="M300 {a}L528 {b}" stroke="#26180c" stroke-width="8"/>')
        else:
            lines.append(f'<path d="M300 {a}L528 {b}" stroke="#7a5524" stroke-width="4" stroke-dasharray="2 9"/>')

    def label(t, k, side):
        nm = esc(t["short"].upper())
        fs = 38 if len(nm) <= 12 else max(24, int(38 * 12 / len(nm)))
        fill = ' fill="#5a3a1a"' if t["seed"] > t["espn_seed"] else ""
        if side == "l":
            return f'<text x="0" y="{y(k)}" font-size="{fs}"{fill}>{k}  {nm}</text>'
        return f'<text x="828" y="{y(k)}" text-anchor="end" font-size="{fs}"{fill}>{nm}  {k}</text>'

    for k in rows:
        left.append(label(by_espn[k], k, "l"))
        right.append(label(by_seed[k], k, "r"))
    cut = ""
    if m > p:
        cy = y(p) + 30
        cut = (f'<g stroke="#7a5524" stroke-width="2"><path d="M150 {cy}H290"/><path d="M538 {cy}H828"/></g>'
               f'<text x="0" y="{cy + 7}" font-size="20" font-weight="800" letter-spacing="3" fill="#7a5524">PLAYOFF LINE</text>')
    moved = [t for t in teams if t["seed"] <= m and t["seed"] != t["espn_seed"]]
    aria = "ESPN seeding versus committee seeding. " + " ".join(
        f'{t["short"]} moves from {t["espn_seed"]} to {t["seed"]}.' for t in moved)
    return f'''<svg viewBox="0 0 828 {h}" role="img" aria-label="{esc(aria)}">
      <g fill="#26180c" font-weight="800" letter-spacing="2" font-size="28"><text x="0" y="28">ESPN SEEDING</text><text x="828" y="28" text-anchor="end">COMMITTEE SEEDING</text></g>
      <g fill="none" stroke-linecap="round">{"".join(lines)}</g>{cut}
      <g font-weight="900" letter-spacing="1" fill="#26180c">{"".join(left)}{"".join(right)}</g>
    </svg>'''


def build(show):
    lg, teams = show["league"], show["teams"]
    p = lg.get("playoff_spots", 4)
    by = {t["seed"]: t for t in teams}
    short = lg["short"]

    def side(s):
        t = by[s]
        me = " me" if t.get("you") else ""
        return f'<div class="side{me}"><div class="rk">{s}</div><b>{esc(t["name"])}</b></div>'

    chart = espn_chart(teams, p)
    changes = ""
    notes = "".join(f"<p>{nb(n)}</p>" for n in show.get("espn_changes", []))
    if chart or notes:   # no chart when the field matches ESPN's; the notes still say what moved below it
        changes = f'''
  <h2>What changes vs ESPN</h2>
  <section class="gold">
    {chart or ""}
    {notes}
  </section>'''

    minis = "".join(
        f'''
    <article class="mini{' me' if t.get('you') else ''}"><div class="top"><div class="rk">{t["seed"]}</div><h3>{esc(t["name"])}</h3></div><div class="row2"><span class="rec">{t["record"]}</span>{chips(t, espn=False, gm="")}</div>
      {legacy_line(t)}<p>{nb(t["why"])}</p></article>''' for t in teams[p:])

    titles = any(t.get("titles") is not None for t in teams)
    ncol = 8 if titles else 7
    rows = []
    for t in teams:
        cls = " ".join(c for c in ("in" if t["seed"] <= p else "", "mine" if t.get("you") else "") if c)
        rows.append(f'      <tr{f" class={chr(34)}{cls}{chr(34)}" if cls else ""}><td>{t["seed"]}</td><td>{esc(t["name"])}</td>'
                    f'<td class="rc">{t["record"]}</td><td>{t["vs_winning"]}</td><td>{t["vs_losing"]}</td><td>{t["sos"]}</td><td>{t["margin"]}</td>'
                    + (f'<td>{t.get("titles") or 0}</td>' if titles else "") + '</tr>')
        if t["seed"] == p:
            rows.append(f'      <tr class="cut"><td colspan="{ncol}"><div class="cutline">Playoff line</div></td></tr>')

    wk = lg["through_week"]
    sparks = "".join(f'<svg class="sp" style="left:{x}px;top:{y}px;width:{s}px;height:{s}px" viewBox="-1 -1 2 2" aria-hidden="true">{SPARK}</svg>'
                     for x, y, s in [(62, 222, 46), (20, 196, 22), (858, 196, 32), (900, 266, 16)])
    css = (KIT / "templates" / "poster.css").read_text() + EXTRA_CSS
    feet = "".join(f"<p>{nb(f)}</p>" for f in show.get("footnotes", []))
    seal_svg = seal(short, "m").replace("<svg ", '<svg class="seal" ', 1)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080">
<title>{esc(show["title"])}</title>
<style>
{font_faces(embed=True)}
{css}
</style>
</head>
<body>
<main class="board">
  {seal_svg}
  {sparks}
  <h1>{esc(show["title"])}</h1>
  <div class="weeks"><span>Final standings</span><div class="rule"></div><div class="sq" aria-label="Weeks 1 to {wk} played">{"<b></b>" * wk}</div><div class="rule"></div><span>Playoff seeding</span></div>
  <div class="crit">{"".join(f"<span>{esc(c)}</span>" for c in show["criteria"])}</div>
  <p class="not">{esc(show["not_used"])}</p>

  <h2>The field</h2>
{plate(by[1], "hero")}
{plate(by[2], "second")}
  <div class="duo">
{plate(by[3], "")}
{plate(by[4], "")}
  </div>

  <h2>The bracket</h2>
  <section class="mu">
    <h3>Semifinal · 1 vs 4</h3>
    <div class="pair">{side(1)}<div class="vs">VS</div>{side(4)}</div>
  </section>
  <section class="mu">
    <h3>Semifinal · 2 vs 3</h3>
    <div class="pair">{side(2)}<div class="vs">VS</div>{side(3)}</div>
  </section>
  <div class="link"></div>
  <div class="final"><b>Championship</b><span>Winners of the two semifinals</span></div>
{changes}

  <h2>Out of the field</h2>
  <div class="grid2">{minis}
  </div>

  <h2>The full board</h2>
  <table>
    <thead><tr><th>Seed</th><th>Team</th><th>W-L</th><th>vs .500+</th><th>vs &lt;.500</th><th>SOS</th><th>Margin</th>{"<th>Titles</th>" if titles else ""}</tr></thead>
    <tbody>
{chr(10).join(rows)}
    </tbody>
  </table>

  <div class="foot">
    {feet}
  </div>
  <div class="sign">{esc(short)} · {lg.get("season", "")}</div>
</main>
</body>
</html>
'''


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("show")
    ap.add_argument("-o", "--out", default=None)
    ap.add_argument("--no-png", action="store_true")
    a = ap.parse_args()
    src = pathlib.Path(a.show)
    out = pathlib.Path(a.out) if a.out else src.parent / "poster.html"
    out.write_text(build(load_show(src)))
    print(f"Wrote {out}")
    if not a.no_png:
        png = out.with_suffix(".png")
        r = subprocess.run(["node", str(KIT / "scripts" / "screenshot.mjs"), str(out.resolve()), str(png), "1080"])
        if r.returncode:
            print("PNG skipped (needs Chrome and Node 22+). The HTML is ready.", file=sys.stderr)


if __name__ == "__main__":
    main()
