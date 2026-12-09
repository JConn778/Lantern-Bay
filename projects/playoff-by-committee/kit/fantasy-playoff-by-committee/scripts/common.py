"""Shared helpers for the builders: loading show.json, checking it, the seal, fonts."""
import base64
import json
import pathlib
import sys

KIT = pathlib.Path(__file__).resolve().parent.parent
FONT_WEIGHTS = [(500, "Medium"), (600, "SemiBold"), (700, "Bold"), (800, "ExtraBold"), (900, "Black")]


def load_show(path):
    path = pathlib.Path(path)
    show = json.loads(path.read_text())
    todo = []

    def walk(x, where):
        if isinstance(x, str) and x.strip().upper().startswith("TODO"):
            todo.append(where)
        elif isinstance(x, dict):
            for k, v in x.items():
                walk(v, f"{where}.{k}")
        elif isinstance(x, list):
            for i, v in enumerate(x):
                walk(v, f"{where}[{i}]")

    walk(show, "show")
    if todo:
        sys.exit("show.json still has TODOs to fill in:\n  " + "\n  ".join(todo))
    teams = show["teams"]
    if [t["seed"] for t in teams] != list(range(1, len(teams) + 1)):
        sys.exit("show.json teams must be listed in seed order 1, 2, 3, ...")
    if show["league"].get("playoff_spots", 4) != 4:
        sys.exit("The templates draw a 4-team bracket (see SKILL.md, 'Other formats').")
    if not 6 <= len(teams) <= 12:
        sys.exit("The templates fit leagues of 6 to 12 teams.")
    return show


def font_faces(embed=True, rel="assets/fonts"):
    """@font-face rules for Barlow Condensed: base64-embedded, or pointing at copied files."""
    out = []
    for w, n in FONT_WEIGHTS:
        f = KIT / "fonts" / f"BarlowCondensed-{n}.ttf"
        src = (f"data:font/ttf;base64,{base64.b64encode(f.read_bytes()).decode()}" if embed
               else f"{rel}/BarlowCondensed-{n}.ttf")
        out.append(f"@font-face{{font-family:'Barlow Condensed';font-weight:{w};font-style:normal;"
                   f"font-display:block;src:url('{src}') format('truetype')}}")
    return "\n".join(out)


def seal(short, uid, size=None):
    """The league seal: gold foil ring with the league's short name."""
    fs = 52 if len(short) <= 4 else max(24, int(52 * 4.4 / len(short)))
    ls = 4 if len(short) <= 4 else 1
    dims = f' width="{size}" height="{size}"' if size else ""
    return (f'<svg viewBox="0 0 152 152"{dims} role="img" aria-label="{short} seal">'
            f'<defs><linearGradient id="foil-{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9de92"/>'
            f'<stop offset=".42" stop-color="#c4912f"/><stop offset=".68" stop-color="#f2c868"/><stop offset="1" stop-color="#8f6420"/>'
            f'</linearGradient></defs>'
            f'<circle cx="76" cy="76" r="71" fill="#1a110b" stroke="url(#foil-{uid})" stroke-width="8"/>'
            f'<circle cx="76" cy="76" r="62" fill="none" stroke="url(#foil-{uid})" stroke-width="2"/>'
            f'<circle cx="76" cy="76" r="57" fill="none" stroke="#e0ac3f" stroke-opacity=".4" stroke-width="2"/>'
            f'<text x="76" y="{76 + fs * 0.31:.0f}" text-anchor="middle" font-size="{fs}" font-weight="900" letter-spacing="{ls}" '
            f'fill="#e0ac3f" font-family="\'Barlow Condensed\',sans-serif">{short}</text></svg>')


def esc(s):
    """Escape plain text for HTML. Fields documented as allowing <b> are passed through as-is."""
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))
