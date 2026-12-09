"""Generates index.html + compositions/*.html for the committee rankings show, from show.json.

Run by build_video.py (which also makes the voice files); to re-run by hand after editing
show.json:   python3 gen.py

Blueprint: a TV playoff-rankings show. An LED wall of empty numbered slots fills from the
bottom up, a résumé lower third plays for each team, a ticker runs along the bottom, then a
full-screen bracket, optional semifinal previews, and a "coming up" card. No network or
sponsor marks; teams without a logo get a monogram shield.

The voice is the clock: every beat is timed from the measured length of its narration file
in assets/vo/. Re-voice, re-run, and everything re-times.
"""
import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).parent
COMP = ROOT / "compositions"
COMP.mkdir(exist_ok=True)
for old in COMP.glob("*.html"):
    old.unlink()

SHOW = json.loads((ROOT / "show.json").read_text())
LG = SHOW["league"]
N = len(SHOW["teams"])
P = LG.get("playoff_spots", 4)
WEEK = LG["through_week"]
SHORT = LG["short"]
TEAMS = {t["seed"]: dict(t, bar=t["name"], mgr=t.get("manager") or t["short"], rec=t["record"], q=t["vs_winning"],
                         mar=t["margin"], l2=t["lower_third"]) for t in SHOW["teams"]}
PREVIEWS = SHOW.get("previews") or []

FONTS = "\n".join(
    f"@font-face{{font-family:'Barlow Condensed';font-weight:{w};font-style:normal;font-display:block;"
    f"src:url('assets/fonts/BarlowCondensed-{n}.ttf') format('truetype')}}"
    for w, n in [(500, "Medium"), (600, "SemiBold"), (700, "Bold"), (800, "ExtraBold"), (900, "Black")]
)
VARS = ("--ground:#1a110b;--ground-2:#21150d;--plate:#2b1c12;--gold:#e0ac3f;--gold-hi:#f4cd72;--gold-lo:#a87a24;"
        "--gold-line:rgba(224,172,63,.55);--ivory:#f6ecd9;--tan:#d9c59d;--ink:#1d140c;--wall:#efeae0;--wall-2:#e2dbcd;")


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


# ------------------------------------------------------------------ timing (absolute seconds)
def _dur(k):
    f = ROOT / "assets" / "vo" / f"vo-{k}.wav"
    if not f.exists():
        raise SystemExit(f"Missing narration file {f.name}. Run build_video.py, which voices every line.")
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                                capture_output=True, text=True).stdout.strip())


OUT_SEEDS = list(range(N, P, -1))              # e.g. 8,7,6,5
FIELD_SEEDS = list(range(P - 1, 1, -1))        # e.g. 3,2
PREV_KEYS = [f"prev{p['a']}{p['b']}" for p in PREVIEWS]
VO_KEYS = ["open"] + [str(i) for i in range(N, 0, -1)] + ["bracket"] + PREV_KEYS + ["outro"]
VO_LEN = {k: _dur(k) for k in VO_KEYS}
VO_AT = {"open": 0.5}
GAP = 0.55
OPEN = (0.0, 8.8)
STUDIO_START = 8.4
REVEAL = {}
_t = max(VO_AT["open"] + VO_LEN["open"] + 0.6, STUDIO_START + 2.6)
for _i in OUT_SEEDS:
    REVEAL[_i] = round(_t, 2); VO_AT[str(_i)] = round(_t + 0.1, 2); _t += 0.1 + VO_LEN[str(_i)] + GAP
WHIP_AT = round(_t, 2)                          # camera whips to the field on "Now the field"
VO_AT[str(P)] = round(WHIP_AT + 0.1, 2); REVEAL[P] = round(WHIP_AT + 0.9, 2)
_t = VO_AT[str(P)] + VO_LEN[str(P)] + GAP
for _i in FIELD_SEEDS:
    REVEAL[_i] = round(_t, 2); VO_AT[str(_i)] = round(_t + 0.1, 2); _t += 0.1 + VO_LEN[str(_i)] + GAP
PUSH1_AT = round(_t, 2)
REVEAL[1] = round(PUSH1_AT + 1.2, 2); VO_AT["1"] = round(REVEAL[1] + 0.15, 2)
PULL_AT = round(VO_AT["1"] + VO_LEN["1"] + 0.4, 2)
STUDIO_END = round(PULL_AT + 2.1, 2)
BRACKET = (round(STUDIO_END - 0.1, 2), round(max(8.0, 0.5 + VO_LEN["bracket"] + 0.7), 2))
VO_AT["bracket"] = round(BRACKET[0] + 0.5, 2)
_t = BRACKET[0] + BRACKET[1]
PREV = {}
for _k in PREV_KEYS:
    _d = round(0.9 + VO_LEN[_k] + 0.8, 2)
    PREV[_k] = (round(_t, 2), _d); VO_AT[_k] = round(_t + 0.9, 2); _t += _d
COMING = (round(_t, 2), round(max(7.0, 0.7 + VO_LEN["outro"] + 1.6), 2))
VO_AT["outro"] = round(COMING[0] + 0.7, 2)
TOTAL = round(COMING[0] + COMING[1], 2)


def l3_window(i):
    s = REVEAL[i] + 0.55
    if i == P + 1:
        e = WHIP_AT + 0.1
    elif i == 1:
        e = PULL_AT + 0.4
    else:
        e = REVEAL[i - 1] - 0.25
    return s, round(e - s, 2)


# ------------------------------------------------------------------ wall geometry (wall-local px)
WALL_X, WALL_Y, WALL_W, WALL_H = 140, 64, 1640, 770
COL_X = {"L": 60, "R": 850}
COL_W = 730
ROWS = max(P, N - P)
ROW_TOP = 214
ROW_STEP = min(120, int((WALL_H - ROW_TOP - 56) / ROWS))
ROW_H = round(ROW_STEP * 0.8)
K = ROW_H / 96                                  # 1.0 for 4 rows per column; smaller for bigger leagues
RANK_W, ESP_W = round(88 * max(K, 0.72)), round(64 * max(K, 0.72))
BAR_L = RANK_W + 12 + ESP_W + 12
LINE_TOP = ROW_TOP + (P - 1) * ROW_STEP + ROW_H + max(6, ROW_STEP - ROW_H)


def slot(i):
    col = "L" if i <= P else "R"
    k = (i - 1) if i <= P else (i - P - 1)
    return COL_X[col], ROW_TOP + k * ROW_STEP


def cam_to(cx, cy, s, tx=960, ty=450):
    """GSAP x/y that put absolute point (cx,cy) at (tx,ty) under scale s about (960,540)."""
    return round(tx - (960 + (cx - 960) * s)), round(ty - (540 + (cy - 540) * s))


def seal(uid, size):
    fs = 52 if len(SHORT) <= 4 else max(24, int(52 * 4.4 / len(SHORT)))
    ls = 4 if len(SHORT) <= 4 else 1
    return f'''<svg viewBox="0 0 152 152" width="{size}" height="{size}" role="img" aria-label="{esc(SHORT)} seal">
  <defs><linearGradient id="foil-{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9de92"/><stop offset=".42" stop-color="#c4912f"/><stop offset=".68" stop-color="#f2c868"/><stop offset="1" stop-color="#8f6420"/></linearGradient></defs>
  <circle cx="76" cy="76" r="71" fill="#1a110b" stroke="url(#foil-{uid})" stroke-width="8"/>
  <circle cx="76" cy="76" r="62" fill="none" stroke="url(#foil-{uid})" stroke-width="2"/>
  <circle cx="76" cy="76" r="57" fill="none" stroke="#e0ac3f" stroke-opacity=".4" stroke-width="2"/>
  <text x="76" y="{76 + fs * 0.31:.0f}" text-anchor="middle" font-size="{fs}" font-weight="900" letter-spacing="{ls}" fill="#e0ac3f" font-family="'Barlow Condensed',sans-serif">{esc(SHORT)}</text>
</svg>'''


def shield(t, size, pid):
    if t.get("logo"):
        fit = "photo" if t.get("logo_fit") == "photo" else "art"
        return (f'<div class="logo {fit}" id="{pid}" style="width:{size}px;height:{size}px">'
                f'<img src="{t["logo"]}" alt="{esc(t["bar"])} logo"></div>')
    fs = int(size * (0.5 if len(t["mono"]) == 1 else 0.4))
    light_bar = t["ink"].lower() not in ("#fff", "#ffffff", "white")
    color = t["ink"] if light_bar else t["color"]
    return (f'<div class="shield" id="{pid}" style="width:{size}px;height:{int(size * 1.08)}px;color:{color}">'
            f'<span style="font-size:{fs}px">{esc(t["mono"])}</span></div>')


SHIELD_CSS = (".shield{flex:none;display:grid;place-items:center;background:#fff;border-radius:12px 12px 50% 50% / 12px 12px 34% 34%;"
              "box-shadow:inset 0 0 0 3px rgba(0,0,0,.12);font-weight:900;letter-spacing:-.02em;line-height:1}"
              ".shield span{transform:translateY(-6%)}"
              ".logo{flex:none;display:grid;place-items:center;background:#fff;border-radius:14%;overflow:hidden;"
              "box-shadow:0 0 0 3px rgba(255,255,255,.9),0 3px 8px rgba(0,0,0,.35)}"
              ".logo img{display:block;width:100%;height:100%}"
              ".logo.photo img{object-fit:cover;object-position:50% 30%}"
              ".logo.art img{object-fit:contain;width:88%;height:88%}")

TRI_UP = '<svg viewBox="0 0 20 20"><path d="M10 3l8 13H2z"/></svg>'
TRI_DN = '<svg viewBox="0 0 20 20"><path d="M10 17L2 4h16z"/></svg>'


def espn_mark(t):
    e = t.get("espn_seed")
    if not e or (t["seed"] > P and e > P):
        return None, None                       # only show the ESPN box where it matters
    mv = "up" if t["seed"] < e else "down" if t["seed"] > e else "eq"
    return str(e), mv


def scene(cid, css, body, js):
    return f'''<template>
  <style>
{FONTS}
    #root{{position:absolute;inset:0;{VARS}font-family:'Barlow Condensed',sans-serif;font-variant-numeric:tabular-nums;color:var(--ivory);-webkit-font-smoothing:antialiased;overflow:hidden}}
    {SHIELD_CSS}
{css}
  </style>
  <div id="root" data-composition-id="{cid}" data-width="1920" data-height="1080">
{body}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
'''


def J(lines):
    return "\n".join("    " + l for l in lines)


def fit(text, width, base, ratio=0.47):
    """Font size that fits text in width px (Barlow Condensed caps), capped at base."""
    return min(base, int(width / (max(1, len(text)) * ratio)))


# ================================================================== open
def open_scene():
    sub = f"If the CFP Committee seeded the {LG['name']}"
    css = f'''
    #op-bg{{position:absolute;inset:0;background:radial-gradient(1100px 700px at 50% 38%,#3a2614 0%,#1a110b 62%,#0e0905 100%)}}
    .op-band{{position:absolute;top:-300px;width:220px;height:1700px;background:linear-gradient(90deg,transparent,rgba(224,172,63,.22),rgba(244,205,114,.42),rgba(224,172,63,.22),transparent);transform-origin:50% 50%}}
    #op-wrap{{position:absolute;inset:0}}
    #op-seal{{position:absolute;left:830px;top:120px;width:260px;height:260px}}
    #op-t1{{position:absolute;left:0;right:0;top:410px;text-align:center;font-weight:900;font-size:200px;line-height:.9;letter-spacing:.02em;text-transform:uppercase}}
    .op-l{{display:inline-block}}
    #op-bar{{position:absolute;left:560px;width:800px;top:612px;height:8px;background:linear-gradient(90deg,#8f6420,#f2c868,#c4912f,#f9de92,#8f6420);border-radius:4px}}
    #op-sub{{position:absolute;left:0;right:0;top:650px;text-align:center;font-weight:800;font-size:{fit(sub, 1700, 58, 0.5)}px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold-hi)}}
    #op-tag{{position:absolute;left:0;right:0;top:740px;text-align:center;font-weight:600;font-size:40px;letter-spacing:.14em;text-transform:uppercase;color:var(--tan)}}
'''
    letters = "".join(f'<span class="op-l">{c if c != " " else "&nbsp;"}</span>' for c in "Committee rankings")
    body = f'''    <div id="op-bg"></div>
    <div class="op-band" id="op-b1"></div><div class="op-band" id="op-b2"></div>
    <div id="op-wrap">
      <div id="op-seal">{seal("op", 260)}</div>
      <h1 id="op-t1">{letters}</h1>
      <div id="op-bar"></div>
      <p id="op-sub">{esc(sub)}</p>
      <p id="op-tag">Week {WEEK} · Final · {N} teams · {P} playoff spots</p>
    </div>
'''
    js = J([
        'tl.fromTo("#op-b1",{x:-400,rotation:18},{x:2300,rotation:18,duration:2.4,ease:"power2.inOut"},0);',
        'tl.fromTo("#op-b2",{x:-700,rotation:18},{x:2100,rotation:18,duration:2.8,ease:"power2.inOut"},0.5);',
        'tl.fromTo("#op-seal",{scale:.8,rotationY:-70,opacity:1},{scale:1,rotationY:0,opacity:1,duration:.9,ease:"expo.out",transformPerspective:1200},0.0);',
        'tl.fromTo(".op-l",{opacity:0,filter:"blur(10px)"},{opacity:1,filter:"blur(0px)",duration:.14,ease:"power3.out",stagger:.045},0.55);',
        'tl.fromTo("#op-bar",{scaleX:0},{scaleX:1,duration:.6,ease:"expo.out"},1.35);',
        'tl.fromTo("#op-sub",{opacity:0,scale:1.12,filter:"blur(8px)"},{opacity:1,scale:1,filter:"blur(0px)",duration:.6,ease:"expo.out"},1.6);',
        'tl.fromTo("#op-tag",{opacity:0,filter:"blur(8px)"},{opacity:1,filter:"blur(0px)",duration:.25,ease:"power3.out"},2.4);',
        f'tl.fromTo("#op-wrap",{{scale:1}},{{scale:1.06,duration:{OPEN[1] - .55 - 2.6:.2f},ease:"none",transformOrigin:"50% 45%"}},2.6);',
        f'tl.to("#op-wrap",{{scale:2.2,opacity:0,filter:"blur(14px)",duration:.4,ease:"power3.in",transformOrigin:"50% 32%"}},{OPEN[1] - .55:.2f});',
        f'tl.to("#op-bg",{{opacity:0,duration:.4,ease:"power2.in"}},{OPEN[1] - .45:.2f});',
    ])
    return scene("open", css, body, js)


# ================================================================== studio (LED wall)
def studio():
    off = STUDIO_START
    k = K
    css = f'''
    #st-bg{{position:absolute;inset:0;background:
      radial-gradient(900px 520px at 12% 8%,rgba(224,172,63,.28),transparent 70%),
      radial-gradient(900px 520px at 88% 8%,rgba(224,172,63,.20),transparent 70%),
      linear-gradient(180deg,#24170e 0%,#1a110b 70%,#100a06 100%)}}
    #st-floor{{position:absolute;left:0;right:0;top:850px;bottom:0;background:linear-gradient(180deg,#3a2716 0%,#1a110b 55%,#0e0905 100%)}}
    #st-floor:before{{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,transparent,rgba(244,205,114,.7),transparent)}}
    #st-cam{{position:absolute;inset:0}}
    .st-pillar{{position:absolute;top:40px;width:46px;height:820px;border-radius:10px;background:linear-gradient(90deg,#8f6420,#f2c868 35%,#c4912f 60%,#f9de92 80%,#8f6420)}}
    #st-wall{{position:absolute;left:{WALL_X}px;top:{WALL_Y}px;width:{WALL_W}px;height:{WALL_H}px;border-radius:18px;
      background:linear-gradient(180deg,var(--wall) 0%,var(--wall-2) 100%);box-shadow:0 30px 70px rgba(0,0,0,.55);color:var(--ink)}}
    #st-wall:after{{content:"";position:absolute;inset:0;border-radius:18px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.025) 0 2px,transparent 2px 4px);pointer-events:none}}
    #st-seal{{position:absolute;left:44px;top:26px;width:112px;height:112px}}
    #st-h1{{position:absolute;left:176px;top:40px;font-weight:900;font-size:76px;letter-spacing:.02em;text-transform:uppercase;line-height:1}}
    #st-h2{{position:absolute;left:180px;top:118px;font-weight:700;font-size:30px;letter-spacing:.14em;text-transform:uppercase;color:#8a6424;white-space:nowrap}}
    #st-wk small{{font-size:30px;letter-spacing:.1em;color:#6d5320}}
    #st-wk{{position:absolute;right:60px;top:46px;font-weight:800;font-size:40px;letter-spacing:.12em;text-transform:uppercase;color:#8a6424;text-align:right;line-height:1.1}}
    .st-col{{position:absolute;top:166px;font-weight:800;font-size:30px;letter-spacing:.14em;text-transform:uppercase;color:#8a6424}}
    .st-col b{{color:var(--ink)}}
    .st-slot{{position:absolute;width:{COL_W}px;height:{ROW_H}px}}
    .st-rank{{position:absolute;left:0;top:0;width:{RANK_W}px;height:{ROW_H}px;border-radius:10px;background:#fff;border:2px solid #d6cdbb;display:grid;place-items:center;font-weight:900;font-size:{round(62 * k)}px;line-height:1}}
    .st-espbox{{position:absolute;left:{RANK_W + 12}px;top:0;width:{ESP_W}px;height:{ROW_H}px;border-radius:10px;background:#f8f5ee;border:2px solid #d6cdbb;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:900;font-size:{round(36 * k)}px;line-height:1}}
    .st-espbox svg{{width:{round(22 * k)}px;height:{round(22 * k)}px}}
    .st-espbox.up svg{{fill:#2f8f4e}}.st-espbox.down svg{{fill:#c0392b}}
    .st-espbox i{{font-style:normal;font-size:{round(30 * k)}px;color:#5e5446}}
    .st-empty{{position:absolute;left:{BAR_L}px;top:0;right:0;height:{ROW_H}px;border-radius:10px;background:#d8d0c1}}
    .st-bar{{position:absolute;left:{BAR_L}px;top:0;right:0;height:{ROW_H}px;border-radius:10px;overflow:hidden;display:flex;align-items:center;gap:{round(20 * k)}px;padding:0 24px 0 14px}}
    .st-bar:before{{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0) 48%,rgba(0,0,0,.14))}}
    .st-name{{position:relative;flex:1;font-weight:900;text-transform:uppercase;line-height:1;letter-spacing:.01em;white-space:nowrap}}
    .st-name small{{display:block;margin-top:{round(5 * k)}px;font-size:{max(14, round(22 * k))}px;font-weight:800;letter-spacing:.16em;opacity:.8}}
    .st-rec{{position:relative;flex:none;white-space:nowrap;font-weight:900;font-size:{round(48 * k)}px;line-height:1}}
    .st-sheen{{position:absolute;top:0;bottom:0;left:0;width:160px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent)}}
    #st-line{{position:absolute;left:{COL_X["L"]}px;width:{COL_W}px;top:{LINE_TOP}px;display:flex;align-items:center;gap:16px;font-weight:800;font-size:28px;letter-spacing:.16em;text-transform:uppercase;color:#8a6424}}
    #st-line i{{flex:1;height:4px;background:#c4912f;border-radius:2px}}
'''
    name_w = COL_W - BAR_L - round(70 * k) - 24 - 14 - round(20 * k) * 2 - round(110 * k)
    slots = []
    for i in range(1, N + 1):
        t = TEAMS[i]
        x, y = slot(i)
        n, mv = espn_mark(t)
        if n:
            ic = TRI_UP if mv == "up" else TRI_DN if mv == "down" else "<i>=</i>"
            esp = f'<div class="st-espbox {mv}" id="st-x{i}"><span>{n}</span>{ic}</div>'
        else:
            esp = f'<div class="st-espbox" id="st-x{i}"><i>—</i></div>'
        nfs = fit(t["bar"], name_w, round(42 * k))
        slots.append(f'''      <div class="st-slot" style="left:{x}px;top:{y}px">
        <div class="st-rank">{i}</div>{esp}<div class="st-empty"></div>
        <div class="st-bar" id="st-b{i}" style="background:{t["color"]};color:{t["ink"]}">{shield(t, round(70 * k), f"st-s{i}")}<div class="st-name" id="st-n{i}" style="font-size:{nfs}px">{esc(t["bar"])}<small>{esc(t["mgr"])}</small></div><div class="st-rec" id="st-r{i}">{t["rec"]}</div><div class="st-sheen" id="st-sh{i}"></div></div>
      </div>''')
    crit = " · ".join("SOS" if c.lower() == "strength of schedule" else c for c in SHOW["criteria"])
    body = f'''    <div id="st-bg"></div><div id="st-floor"></div>
    <div id="st-cam" data-layout-allow-overflow>
      <div class="st-pillar" style="left:72px"></div><div class="st-pillar" style="left:1802px"></div>
      <div id="st-wall">
        <div id="st-seal">{seal("st", 112)}</div>
        <div id="st-h1">Committee rankings</div>
        <div id="st-h2" style="font-size:{fit(crit, 1250, 30, 0.6)}px">{esc(crit)}</div>
        <div id="st-wk">Week {WEEK} · Final<br><small>Small box = ESPN seed</small></div>
        <div class="st-col" style="left:{COL_X["L"]}px"><b>The field</b> · Top {P}</div>
        <div class="st-col" style="left:{COL_X["R"]}px"><b>Out</b> · {P + 1} to {N}</div>
{chr(10).join(slots)}
        <div id="st-line"><i></i><span>Playoff line</span><i></i></div>
      </div>
    </div>
'''
    out_rows = N - P
    out_cy = WALL_Y + ROW_TOP + (min(out_rows, ROWS) - 1) / 2 * ROW_STEP + ROW_H / 2
    field_cy = WALL_Y + ROW_TOP + (P - 1) / 2 * ROW_STEP + ROW_H / 2
    rx, ry = cam_to(WALL_X + COL_X["R"] + COL_W / 2, out_cy, 1.15)
    lx, ly = cam_to(WALL_X + COL_X["L"] + COL_W / 2, field_cy, 1.15)
    s1x, s1y = cam_to(WALL_X + COL_X["L"] + COL_W / 2, WALL_Y + ROW_TOP + ROW_H / 2, 1.42, ty=380)
    js = [
        'tl.fromTo("#st-cam",{scale:1.06,x:0,y:10},{scale:1,x:0,y:0,duration:1.15,ease:"power2.out",transformOrigin:"960px 540px"},0);',
        f'tl.to("#st-cam",{{scale:1.15,x:{rx},y:{ry},duration:1.1,ease:"power2.inOut",transformOrigin:"960px 540px"}},{REVEAL[N] - 1.2 - off:.2f});',
        f'tl.to("#st-cam",{{x:{lx},y:{ly},duration:.55,ease:"power3.inOut"}},{WHIP_AT - off:.2f});',
        f'tl.fromTo("#st-cam",{{filter:"blur(0px)"}},{{filter:"blur(10px)",duration:.27,ease:"power2.in",yoyo:true,repeat:1}},{WHIP_AT - off:.2f});',
        f'tl.to("#st-cam",{{scale:1.42,x:{s1x},y:{s1y},duration:1.0,ease:"power2.inOut"}},{PUSH1_AT - off:.2f});',
        f'tl.to("#st-cam",{{scale:1,x:0,y:0,duration:1.3,ease:"power2.inOut"}},{PULL_AT - off:.2f});',
    ]
    for i, r_abs in REVEAL.items():
        r = r_abs - off
        js += [
            f'tl.fromTo("#st-b{i}",{{clipPath:"inset(0% 100% 0% 0%)"}},{{clipPath:"inset(0% 0% 0% 0%)",duration:.45,ease:"power3.out"}},{r:.2f});',
            f'tl.fromTo("#st-s{i}",{{scale:0}},{{scale:1,duration:.45,ease:"back.out(1.7)"}},{r + .2:.2f});',
            f'tl.fromTo("#st-n{i}",{{opacity:0,filter:"blur(8px)"}},{{opacity:1,filter:"blur(0px)",duration:.2,ease:"power3.out"}},{r + .28:.2f});',
            f'tl.fromTo("#st-r{i}",{{opacity:0,filter:"blur(8px)"}},{{opacity:1,filter:"blur(0px)",duration:.2,ease:"power3.out"}},{r + .42:.2f});',
            f'tl.fromTo("#st-sh{i}",{{x:-200}},{{x:760,duration:.6,ease:"power2.inOut"}},{r + .35:.2f});',
            f'tl.fromTo("#st-x{i}",{{opacity:0,rotationX:90}},{{opacity:1,rotationX:0,duration:.4,ease:"expo.out",transformPerspective:600}},{r + .55:.2f});',
        ]
    js.append(f'tl.fromTo("#st-line",{{clipPath:"inset(0% 100% 0% 0%)"}},{{clipPath:"inset(0% 0% 0% 0%)",duration:.7,ease:"power3.inOut"}},{WHIP_AT + .6 - off:.2f});')
    return scene("studio", css, body, J(js))


# ================================================================== lower thirds
def lower_third(i):
    t = TEAMS[i]
    cid = f"l{i}"
    s, d = l3_window(i)
    css = f'''
    #{cid}-tab{{position:absolute;left:120px;top:842px;height:40px;padding:0 20px;display:flex;align-items:center;background:var(--ground);border-radius:8px 8px 0 0;
      font-weight:800;font-size:28px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-hi)}}
    #{cid}-blk{{position:absolute;left:120px;top:882px;width:500px;height:120px;background:{t["color"]};color:{t["ink"]};border-radius:0 0 0 12px;display:flex;align-items:center;gap:14px;padding:0 16px}}
    #{cid}-rk{{flex:none;width:56px;height:56px;border-radius:8px;background:var(--ground);color:var(--gold-hi);font-weight:900;font-size:42px;display:grid;place-items:center}}
    #{cid}-nm{{font-weight:900;font-size:{42 if len(t["name"]) < 20 else 34}px;line-height:.95;text-transform:uppercase;letter-spacing:.01em}}
    #{cid}-nm small{{display:block;margin-top:6px;font-weight:800;font-size:24px;letter-spacing:.14em;opacity:.8}}
    #{cid}-pan{{position:absolute;left:620px;top:882px;width:1180px;height:120px;background:#f6f2ea;color:var(--ink);border-radius:0 12px 12px 0;padding:16px 28px;display:flex;flex-direction:column;justify-content:center;gap:10px}}
    #{cid}-pan p{{font-weight:800;line-height:1;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap}}
    #{cid}-pan p span{{color:#8a6424}}
    #{cid}-bb{{position:absolute;right:120px;top:842px;height:40px;padding:0 20px;display:flex;align-items:center;background:var(--gold);border-radius:8px 8px 0 0;
      font-weight:900;font-size:26px;letter-spacing:.12em;text-transform:uppercase;color:var(--ground);white-space:nowrap}}
'''
    bb = t.get("tier") == "Blue blood"
    bb_text = "Blue blood" + (f' · {t["legacy_label"]}' if t.get("legacy_label") else "")
    l1_plain = (f'RECORD: {t["rec"]}  |  VS .500+: {t["q"]}  |  SOS: {t["sos"]}  |  MARGIN: {t["mar"]}/G'
                + (f'  |  ESPN SEED: {t["espn_seed"]}' if t.get("espn_seed") else ""))
    l1 = (f'<span>RECORD:</span> {t["rec"]}  |  <span>VS .500+:</span> {t["q"]}  |  <span>SOS:</span> {t["sos"]}  |  '
          f'<span>MARGIN:</span> {t["mar"]}/G' + (f'  |  <span>ESPN SEED:</span> {t["espn_seed"]}' if t.get("espn_seed") else ""))
    body = f'''    <div id="{cid}-wrap">
      <div id="{cid}-tab">Committee rankings · Week {WEEK}</div>{f'<div id="{cid}-bb">★ {esc(bb_text)}</div>' if bb else ""}
      <div id="{cid}-blk"><div id="{cid}-rk">{i}</div>{shield(t, 76, cid + "-sh")}<div id="{cid}-nm">{esc(t["name"])}<small>{esc(t["mgr"])}</small></div></div>
      <div id="{cid}-pan"><p id="{cid}-p1" style="font-size:{fit(l1_plain, 1120, 36, 0.43)}px">{l1}</p><p id="{cid}-p2" style="font-size:{fit(t["l2"], 1120, 36, 0.43)}px">{esc(t["l2"])}</p></div>
    </div>
'''
    js = J([
        f'tl.fromTo("#{cid}-tab",{{clipPath:"inset(100% 0% 0% 0%)"}},{{clipPath:"inset(0% 0% 0% 0%)",duration:.3,ease:"power3.out"}},0);',
        f'tl.fromTo("#{cid}-blk",{{clipPath:"inset(0% 0% 100% 0%)"}},{{clipPath:"inset(0% 0% 0% 0%)",duration:.35,ease:"power3.out"}},0.05);',
        f'tl.fromTo("#{cid}-pan",{{clipPath:"inset(0% 100% 0% 0%)"}},{{clipPath:"inset(0% 0% 0% 0%)",duration:.45,ease:"power3.out"}},0.15);',
    ] + ([
        f'tl.fromTo("#{cid}-bb",{{clipPath:"inset(100% 0% 0% 0%)"}},{{clipPath:"inset(0% 0% 0% 0%)",duration:.3,ease:"power3.out"}},0.55);',
    ] if bb else []) + [
        f'tl.fromTo("#{cid}-sh",{{scale:0}},{{scale:1,duration:.4,ease:"back.out(1.7)"}},0.25);',
        f'tl.fromTo("#{cid}-nm",{{opacity:0,filter:"blur(8px)"}},{{opacity:1,filter:"blur(0px)",duration:.2,ease:"power3.out"}},0.3);',
        f'tl.fromTo("#{cid}-p1",{{opacity:0,filter:"blur(8px)"}},{{opacity:1,filter:"blur(0px)",duration:.2,ease:"power3.out"}},0.45);',
        f'tl.fromTo("#{cid}-p2",{{opacity:0,filter:"blur(8px)"}},{{opacity:1,filter:"blur(0px)",duration:.2,ease:"power3.out"}},0.6);',
        f'tl.to("#{cid}-wrap",{{clipPath:"inset(0% 0% 0% 100%)",duration:.25,ease:"power3.in"}},{d - .3:.2f});',
    ])
    return scene(cid, css, body, js), s, d


# ================================================================== ticker
def ticker():
    seg = ('<span class="tk-k">Final standings</span>' +
           "".join(f'<span class="tk-t">{esc(TEAMS[i]["mgr"])} <b>{TEAMS[i]["rec"]}</b></span>' for i in range(1, N + 1)) +
           f'<span class="tk-k">Committee criteria</span><span class="tk-t">{esc(" · ".join(SHOW["criteria"]))}</span>'
           f'<span class="tk-k">Not used</span><span class="tk-t">{esc(SHOW["not_used"].rstrip(".").removeprefix("Not "))}</span>')
    css = '''
    #tk{position:absolute;left:0;right:0;top:1014px;height:66px;background:#0e0905;border-top:3px solid var(--gold);display:flex;align-items:center;overflow:hidden}
    #tk-bug{flex:none;height:100%;padding:0 26px;display:grid;place-items:center;background:var(--gold);color:var(--ground);font-weight:900;font-size:40px;letter-spacing:.1em;z-index:2}
    #tk-view{position:relative;flex:1;height:100%;overflow:hidden}
    #tk-strip{position:absolute;left:0;top:0;height:100%;display:flex;align-items:center;white-space:nowrap}
    .tk-k{font-weight:900;font-size:30px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-hi);margin:0 22px 0 46px}
    .tk-t{font-weight:700;font-size:32px;text-transform:uppercase;letter-spacing:.03em;color:var(--ivory);margin-right:30px}
    .tk-t b{color:var(--gold-hi);font-weight:900}
'''
    body = f'''    <div id="tk"><div id="tk-bug">{esc(SHORT)}</div><div id="tk-view"><div id="tk-strip">{seg * 4}</div></div></div>
'''
    js = J([
        f'tl.fromTo("#tk",{{yPercent:100}},{{yPercent:0,duration:.5,ease:"power3.out"}},{STUDIO_START + .4:.2f});',
        f'tl.fromTo("#tk-strip",{{xPercent:0}},{{xPercent:-50,duration:{TOTAL - STUDIO_START - .4:.1f},ease:"none"}},{STUDIO_START + .4:.2f});',
    ])
    return scene("ticker", css, body, js)


# ================================================================== bracket (full-screen graphic)
def bracket():
    ih = min(88, int((950 - 64 - 18 - 52) / N) - 12)      # list item height
    head = f"{LG['name']} playoff" if len(LG["name"]) <= 16 else f"{SHORT} playoff"
    css = f'''
    #br-bg{{position:absolute;inset:0;background:linear-gradient(180deg,#f1ece2,#e1d9ca)}}
    #br-bg:after{{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.02) 0 2px,transparent 2px 4px)}}
    #br-head{{position:absolute;left:520px;top:44px;height:118px;width:1300px;background:var(--ground);border-radius:16px;display:flex;align-items:center;gap:24px;padding:0 28px}}
    #br-head h2{{font-weight:900;font-size:{fit(head, 860, 76, 0.5)}px;letter-spacing:.03em;text-transform:uppercase;line-height:1;color:var(--ivory);white-space:nowrap}}
    #br-head p{{margin-left:auto;font-weight:800;font-size:30px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-hi);text-align:right;line-height:1.15}}
    #br-list{{position:absolute;left:60px;top:44px;width:420px;height:950px;background:#fbf8f2;border-radius:16px;border:2px solid #d6cdbb;padding:0 0 18px;color:var(--ink)}}
    #br-list h3{{height:64px;background:var(--ground);color:var(--gold-hi);border-radius:14px 14px 0 0;font-weight:900;font-size:34px;letter-spacing:.12em;text-transform:uppercase;display:grid;place-items:center}}
    .br-li{{display:flex;align-items:center;gap:12px;margin:12px 16px 0;height:{ih}px;border-radius:10px;padding:0 14px 0 10px}}
    .br-li b{{font-weight:900;font-size:{round(ih * 0.45)}px;width:34px;text-align:center}}
    .br-li span{{flex:1;font-weight:900;font-size:{round(ih * 0.36)}px;text-transform:uppercase;line-height:1;white-space:nowrap;overflow:hidden}}
    .br-li em{{font-style:normal;font-weight:900;font-size:{round(ih * 0.39)}px}}
    #br-cut{{margin:12px 16px 0;display:flex;align-items:center;gap:12px;font-weight:800;font-size:26px;letter-spacing:.14em;text-transform:uppercase;color:#8a6424}}
    #br-cut i{{flex:1;height:4px;background:#c4912f;border-radius:2px}}
    .br-team{{position:absolute;left:560px;width:560px;height:96px;display:flex;align-items:center;border-radius:12px;overflow:hidden;box-shadow:0 6px 14px rgba(0,0,0,.18)}}
    .br-seed{{flex:none;width:84px;height:100%;background:#fff;color:var(--ink);display:grid;place-items:center;font-weight:900;font-size:58px}}
    .br-bar{{flex:1;height:100%;display:flex;align-items:center;gap:16px;padding:0 20px 0 14px}}
    .br-bar span{{flex:1;font-weight:900;text-transform:uppercase;line-height:1;white-space:nowrap}}
    .br-bar span small{{display:block;margin-top:4px;font-size:20px;font-weight:800;letter-spacing:.16em;opacity:.8}}
    .br-bar em{{flex:none;white-space:nowrap;font-style:normal;font-weight:900;font-size:44px}}
    #br-final{{position:absolute;left:1290px;top:420px;width:520px;height:250px;border-radius:16px;background:var(--ground);border:4px solid var(--gold);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}}
    #br-final b{{font-weight:900;font-size:72px;letter-spacing:.06em;text-transform:uppercase;color:var(--ivory);line-height:1}}
    #br-final span{{font-weight:700;font-size:32px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-hi)}}
    #br-lines{{position:absolute;left:0;top:0;width:1920px;height:1080px}}
    .br-lbl{{position:absolute;left:560px;font-weight:800;font-size:30px;letter-spacing:.14em;text-transform:uppercase;color:#8a6424}}
'''
    items = []
    for i in range(1, N + 1):
        t = TEAMS[i]
        items.append(f'<div class="br-li" id="br-li{i}" style="background:{t["color"]};color:{t["ink"]}"><b>{i}</b><span>{esc(t["mgr"])}</span><em>{t["rec"]}</em></div>')
        if i == P:
            items.append('<div id="br-cut"><i></i>Playoff line<i></i></div>')

    def team(i, top):
        t = TEAMS[i]
        nfs = fit(t["bar"], 290 - 24 * max(0, len(t["rec"]) - 3), 44)
        return (f'<div class="br-team" id="br-t{i}" style="top:{top}px"><div class="br-seed">{i}</div>'
                f'<div class="br-bar" style="background:{t["color"]};color:{t["ink"]}">{shield(t, 64, f"br-s{i}")}'
                f'<span style="font-size:{nfs}px">{esc(t["bar"])}<small>{esc(t["mgr"])}</small></span><em>{t["rec"]}</em></div></div>')
    body = f'''    <div id="br-bg"></div>
    <div id="br-list"><h3>Committee rank</h3>{"".join(items)}</div>
    <div id="br-head">{seal("br", 92)}<h2>{esc(head)}</h2><p>Based on<br>committee rankings</p></div>
    <div class="br-lbl" id="br-l1" style="top:206px">Semifinal · 1 vs 4</div>
    {team(1, 250)}{team(4, 362)}
    <div class="br-lbl" id="br-l2" style="top:596px">Semifinal · 2 vs 3</div>
    {team(2, 640)}{team(3, 752)}
    <svg id="br-lines" viewBox="0 0 1920 1080" aria-hidden="true">
      <path id="br-p1" d="M1120 355 H1205 V545 H1290" fill="none" stroke="#8a6424" stroke-width="5" stroke-linecap="round"/>
      <path id="br-p2" d="M1120 745 H1205 V545" fill="none" stroke="#8a6424" stroke-width="5" stroke-linecap="round"/>
    </svg>
    <div id="br-final"><b>Championship</b><span>Winners of the semifinals</span></div>
'''
    js = J([
        'tl.set("#br-bg",{opacity:1},0);',
        'tl.fromTo("#br-head",{clipPath:"inset(0% 100% 0% 0% round 16px)"},{clipPath:"inset(0% 0% 0% 0% round 16px)",duration:.4,ease:"power3.out"},0.0);',
        'tl.fromTo("#br-list",{clipPath:"inset(0% 0% 100% 0% round 16px)"},{clipPath:"inset(0% 0% 0% 0% round 16px)",duration:.45,ease:"power3.out"},0.05);',
        'tl.fromTo([' + ",".join(f'"#br-li{i}"' for i in range(N, 0, -1)) + f'],{{opacity:0,x:-30}},{{opacity:1,x:0,duration:.3,ease:"expo.out",stagger:{round(0.56 / N, 3)}}},0.55);',
        'tl.fromTo("#br-cut",{opacity:0},{opacity:1,duration:.3},1.0);',
        'tl.to([' + ",".join(f'"#br-li{i}"' for i in range(P + 1, N + 1)) + '],{opacity:.4,duration:.4,ease:"power2.inOut"},1.6);',
        'tl.fromTo("#br-l1",{opacity:0,filter:"blur(8px)"},{opacity:1,filter:"blur(0px)",duration:.2},1.3);',
        'tl.fromTo(["#br-t1","#br-t4"],{clipPath:"inset(0% 100% 0% 0% round 12px)"},{clipPath:"inset(0% 0% 0% 0% round 12px)",duration:.45,ease:"power3.out",stagger:.15},1.4);',
        'tl.fromTo("#br-l2",{opacity:0,filter:"blur(8px)"},{opacity:1,filter:"blur(0px)",duration:.2},2.1);',
        'tl.fromTo(["#br-t2","#br-t3"],{clipPath:"inset(0% 100% 0% 0% round 12px)"},{clipPath:"inset(0% 0% 0% 0% round 12px)",duration:.45,ease:"power3.out",stagger:.15},2.2);',
        'tl.fromTo(["#br-s1","#br-s4","#br-s2","#br-s3"],{scale:0},{scale:1,duration:.4,ease:"back.out(1.7)",stagger:.12},2.5);',
        'tl.fromTo(["#br-p1","#br-p2"],{strokeDasharray:600,strokeDashoffset:600},{strokeDashoffset:0,duration:.7,ease:"power2.inOut",stagger:.1},3.1);',
        'tl.fromTo("#br-final",{clipPath:"inset(0% 0% 0% 100% round 16px)"},{clipPath:"inset(0% 0% 0% 0% round 16px)",duration:.5,ease:"power3.out"},3.7);',
    ])
    return scene("bracket", css, body, js)


# ================================================================== semifinal preview (tale of the tape, optional)
def preview(pv):
    a, b = pv["a"], pv["b"]
    cid = f"prev{a}{b}"
    ta, tb = TEAMS[a], TEAMS[b]
    slots = pv["slots"]
    ra, rb = pv["lineups"][str(a)]["rows"], pv["lineups"][str(b)]["rows"]
    ns = len(slots)
    won = {a: sum(x[2] > y[2] for x, y in zip(ra, rb)), b: sum(y[2] > x[2] for x, y in zip(ra, rb))}
    rh = min(56, int(560 / ns) - 6)
    css = f'''
    #{cid}-bg{{position:absolute;inset:0;background:linear-gradient(180deg,#f1ece2,#e1d9ca)}}
    #{cid}-bg:after{{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.02) 0 2px,transparent 2px 4px)}}
    .mu-head{{position:absolute;left:60px;top:36px;width:1800px;height:112px;background:var(--ground);border-radius:16px;display:flex;align-items:center;gap:22px;padding:0 28px}}
    .mu-head h2{{font-weight:900;font-size:72px;letter-spacing:.03em;text-transform:uppercase;line-height:1;color:var(--ivory)}}
    .mu-head h2 em{{font-style:normal;color:var(--gold-hi)}}
    .mu-head p{{margin-left:auto;font-weight:800;font-size:28px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-hi);text-align:right;line-height:1.2}}
    .mu-card{{position:absolute;top:172px;width:390px;height:822px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 22px 20px;box-shadow:0 10px 24px rgba(0,0,0,.2)}}
    .mu-seed{{position:absolute;left:18px;top:14px;width:70px;height:70px;border-radius:12px;background:#fff;color:var(--ink);display:grid;place-items:center;font-weight:900;font-size:50px;line-height:1}}
    .mu-nm{{margin-top:26px;font-weight:900;text-transform:uppercase;line-height:1;white-space:nowrap;text-align:center}}
    .mu-mgr{{margin-top:10px;font-weight:800;font-size:30px;letter-spacing:.14em;text-transform:uppercase;opacity:.8}}
    .mu-rec{{margin-top:6px;font-weight:800;font-size:36px;letter-spacing:.06em;opacity:.85}}
    .mu-rule{{width:300px;height:3px;margin:26px 0 20px;background:currentColor;opacity:.35;border-radius:2px}}
    .mu-lbl{{font-weight:800;font-size:26px;letter-spacing:.16em;text-transform:uppercase;opacity:.85}}
    .mu-tot{{font-weight:900;font-size:128px;line-height:1;margin-top:4px}}
    .mu-won{{margin-top:18px;font-weight:800;font-size:28px;letter-spacing:.06em;text-transform:uppercase;opacity:.9}}
    .mu-tape{{position:absolute;left:478px;top:172px;width:964px}}
    .mu-tape h3{{height:48px;display:flex;align-items:center;justify-content:center;gap:16px;font-weight:900;font-size:30px;letter-spacing:.16em;text-transform:uppercase;color:#8a6424}}
    .mu-tape h3 i{{flex:1;height:3px;background:#c4912f;border-radius:2px}}
    .mu-row{{display:grid;grid-template-columns:1fr 96px 104px 96px 1fr;align-items:center;gap:10px;height:{rh}px;margin-top:6px;border-radius:10px;background:rgba(255,255,255,.55);padding:0 12px}}
    .mu-p{{display:flex;flex-direction:column;line-height:1;min-width:0}}
    .mu-p.l{{align-items:flex-end;text-align:right}}
    .mu-p b{{font-weight:800;font-size:28px;text-transform:uppercase;color:var(--ink);white-space:nowrap}}
    .mu-p span{{margin-top:2px;font-weight:600;font-size:22px;letter-spacing:.06em;text-transform:uppercase;color:#6b5a44;white-space:nowrap}}
    .mu-p b sup{{font-size:19px;font-weight:900;color:#b3261e;margin:0 4px;vertical-align:top}}
    .mu-v{{height:42px;border-radius:8px;display:grid;place-items:center;font-weight:900;font-size:30px;background:#fff;color:#8c7d68}}
    .mu-pos{{height:42px;border-radius:8px;display:grid;place-items:center;background:var(--ground);color:var(--gold-hi);font-weight:900;font-size:24px;letter-spacing:.08em}}
    .mu-notes{{position:absolute;left:478px;top:800px;width:964px;display:flex;gap:20px}}
    .mu-note{{flex:1 1 0;min-width:0;height:194px;border-radius:14px;background:var(--ground);border:3px solid var(--gold);padding:18px 22px 0;color:var(--ivory)}}
    .mu-note em{{display:block;font-style:normal;font-weight:900;font-size:24px;letter-spacing:.16em;text-transform:uppercase;color:var(--gold-hi)}}
    .mu-note b{{display:block;margin-top:8px;font-weight:900;font-size:34px;line-height:1.05;text-transform:uppercase}}
    .mu-note span{{display:block;margin-top:10px;font-weight:600;font-size:25px;line-height:1.2;color:var(--tan)}}
'''

    def card(i, side):
        t = TEAMS[i]
        x = 60 if side == "l" else 1470
        return (f'<div class="mu-card" id="{cid}-c{side}" style="left:{x}px;background:{t["color"]};color:{t["ink"]}">'
                f'<div class="mu-seed">{i}</div>{shield(t, 230, f"{cid}-lg{side}")}'
                f'<div class="mu-nm" style="font-size:{fit(t["bar"], 340, 54)}px">{esc(t["bar"])}</div><div class="mu-mgr">{esc(t["mgr"])}</div><div class="mu-rec">{t["rec"]}</div>'
                f'<div class="mu-rule"></div><div class="mu-lbl">Projected</div>'
                f'<div class="mu-tot" id="{cid}-t{side}">{pv["lineups"][str(i)]["total"]}</div>'
                f'<div class="mu-won">Wins {won[i]} of {ns} spots</div></div>')

    def pl(r, side):
        flag = f'<sup>{esc(r[3])}</sup>' if r[3] else ""
        nm = f'{esc(r[0])}{flag}' if side == "r" else f'{flag}{esc(r[0])}'
        return f'<div class="mu-p {side}"><b>{nm}</b><span>{esc(r[1])}</span></div>'

    def val(v, win, t, vid):
        st = f' style="background:{t["color"]};color:{t["ink"]}"' if win else ""
        return f'<div class="mu-v" id="{vid}"{st}>{v:.1f}</div>'

    rows = [f'<div class="mu-row" id="{cid}-r{k}">{pl(x, "l")}{val(x[2], x[2] > y[2], ta, f"{cid}-va{k}")}'
            f'<div class="mu-pos">{esc(slots[k])}</div>{val(y[2], y[2] > x[2], tb, f"{cid}-vb{k}")}{pl(y, "r")}</div>'
            for k, (x, y) in enumerate(zip(ra, rb))]
    notes = "".join(f'<div class="mu-note" id="{cid}-n{k}"><em>{esc(h)}</em><b>{l1}</b><span>{l2}</span></div>'
                    for k, (h, l1, l2) in enumerate(pv.get("notes", [])[:2]))
    body = f'''    <div id="{cid}-bg"></div>
    <div class="mu-head" id="{cid}-h">{seal(cid, 84)}<h2>Semifinal preview · <em>{a} vs {b}</em></h2><p>{esc(pv.get("label", "Projections"))}</p></div>
    {card(a, "l")}{card(b, "r")}
    <div class="mu-tape"><h3 id="{cid}-tt"><i></i>Tale of the tape<i></i></h3>{"".join(rows)}</div>
    <div class="mu-notes">{notes}</div>
'''
    row_ids = ",".join(f'"#{cid}-r{k}"' for k in range(ns))
    js = [
        f'tl.set("#{cid}-bg",{{opacity:1}},0);',
        f'tl.fromTo("#{cid}-h",{{clipPath:"inset(0% 100% 0% 0% round 16px)"}},{{clipPath:"inset(0% 0% 0% 0% round 16px)",duration:.4,ease:"power3.out"}},0);',
        f'tl.fromTo("#{cid}-cl",{{xPercent:-115}},{{xPercent:0,duration:.6,ease:"expo.out"}},0.25);',
        f'tl.fromTo("#{cid}-cr",{{xPercent:115}},{{xPercent:0,duration:.6,ease:"expo.out"}},0.35);',
        f'tl.fromTo(["#{cid}-lgl","#{cid}-lgr"],{{scale:0}},{{scale:1,duration:.45,ease:"back.out(1.7)",stagger:.1}},0.7);',
        f'tl.fromTo("#{cid}-tt",{{opacity:0,filter:"blur(8px)"}},{{opacity:1,filter:"blur(0px)",duration:.25}},1.0);',
        f'tl.fromTo([{row_ids}],{{opacity:0,y:14}},{{opacity:1,y:0,duration:.3,ease:"expo.out",stagger:.13}},1.15);',
        f'tl.fromTo(["#{cid}-tl","#{cid}-tr"],{{opacity:0,scale:.7}},{{opacity:1,scale:1,duration:.5,ease:"back.out(1.6)",stagger:.15}},2.6);',
    ]
    for k in range(len(pv.get("notes", [])[:2])):
        js.append(f'tl.fromTo("#{cid}-n{k}",{{clipPath:"inset(0% 100% 0% 0% round 14px)"}},{{clipPath:"inset(0% 0% 0% 0% round 14px)",duration:.45,ease:"power3.out"}},{3.6 + .8 * k:.1f});')
    return scene(cid, css, body, J(js))


# ================================================================== coming up / the committee
def coming():
    q = SHOW["quote"]
    text = "“" + q["text"].strip("“”\"") + "”"
    words = text.split()
    qfs = 50 if len(text) < 90 else 44 if len(text) < 120 else 38
    css = f'''
    #cu-bg{{position:absolute;inset:0;background:radial-gradient(1000px 600px at 50% 30%,#3a2614,#1a110b 65%,#0e0905)}}
    #cu-wall{{position:absolute;left:300px;top:60px;width:1320px;height:840px;border-radius:18px;background:linear-gradient(180deg,var(--wall),var(--wall-2));box-shadow:0 30px 70px rgba(0,0,0,.55)}}
    #cu-h{{position:absolute;left:0;right:0;top:34px;text-align:center;font-weight:900;font-size:96px;letter-spacing:.04em;text-transform:uppercase;color:var(--ink);line-height:1}}
    #cu-screen{{position:absolute;left:160px;top:170px;width:1000px;height:470px;border-radius:14px;background:radial-gradient(700px 400px at 50% 40%,#3a2614,#1a110b 70%);border:4px solid #c4912f;overflow:hidden}}
    #cu-seal{{position:absolute;left:60px;top:95px;width:280px;height:280px}}
    #cu-q{{position:absolute;left:390px;top:50px;width:570px;height:370px;display:flex;flex-wrap:wrap;align-content:center;column-gap:.25em;font-weight:700;font-size:{qfs}px;line-height:1.12;color:var(--ivory)}}
    .cu-w{{color:rgba(246,236,217,.16)}}
    #cu-plate{{position:absolute;left:330px;top:670px;width:660px;border-radius:10px;overflow:hidden;text-align:center}}
    #cu-plate b{{display:block;background:var(--ground);color:var(--ivory);font-weight:900;font-size:58px;letter-spacing:.06em;text-transform:uppercase;padding:10px 0 12px;line-height:1}}
    #cu-plate span{{display:block;background:var(--gold);color:var(--ground);font-weight:800;font-size:{fit(q["plate"], 620, 30, 0.6)}px;letter-spacing:.14em;text-transform:uppercase;padding:6px 0 8px}}
'''
    qw = "".join(f'<span class="cu-w">{esc(w)}</span>' for w in words)
    body = f'''    <div id="cu-bg"></div>
    <div id="cu-wall">
      <div id="cu-h">Coming up</div>
      <div id="cu-screen"><div id="cu-seal">{seal("cu", 280)}</div><p id="cu-q">{qw}</p></div>
      <div id="cu-plate"><b>The committee</b><span>{esc(q["plate"])}</span></div>
    </div>
'''
    step = round(min(0.12, max(0.05, (COMING[1] - 3.0) / max(1, len(words)))), 3)
    js = J([
        'tl.fromTo("#cu-wall",{scale:1.12,opacity:0},{scale:1,opacity:1,duration:.6,ease:"expo.out"},0);',
        'tl.fromTo("#cu-h",{opacity:0,scale:1.12,filter:"blur(8px)"},{opacity:1,scale:1,filter:"blur(0px)",duration:.6,ease:"expo.out"},0.2);',
        'tl.fromTo("#cu-screen",{clipPath:"inset(50% 0% 50% 0% round 14px)"},{clipPath:"inset(0% 0% 0% 0% round 14px)",duration:.5,ease:"power3.out"},0.5);',
        'tl.fromTo("#cu-seal",{scale:.6,opacity:0},{scale:1,opacity:1,duration:.6,ease:"back.out(1.5)"},0.8);',
        f'tl.to("#cu-q .cu-w",{{color:"#f6ecd9",duration:.12,ease:"none",stagger:{step}}},1.1);',
        'tl.fromTo("#cu-plate",{clipPath:"inset(0% 100% 0% 0% round 10px)"},{clipPath:"inset(0% 0% 0% 0% round 10px)",duration:.45,ease:"power3.out"},1.4);',
    ])
    return scene("coming", css, body, js)


# ================================================================== sound (HyperFrames' bundled SFX; peaks land ~1 frame after picture)
PEAK = {"pop": 0.12, "whoosh": 0.16, "whoosh-short": 0.16, "whoosh-cinematic": 2.50, "riser": 3.47, "impact-bass-1": 0.073, "impact-bass-2": 0.022}
LEN = {"pop": 0.72, "whoosh": 0.575, "whoosh-short": 0.575, "whoosh-cinematic": 3.0, "riser": 3.6, "impact-bass-1": 2.1, "impact-bass-2": 2.5}


def sfx_cues():
    if not (ROOT / "assets" / "sfx" / "pop.mp3").exists():
        print("No sound effects in assets/sfx (build_video.py copies them from HyperFrames); continuing without.")
        return []
    cues = [("impact-bass-2", 0.033, .3), ("whoosh-cinematic", STUDIO_START, .6), ("whoosh-short", REVEAL[N] - .65, .55)]
    for i, r in REVEAL.items():
        cues.append(("pop", r + .33, 1.0))
    cues += [("whoosh", WHIP_AT + .3, .7), ("riser", REVEAL[1] + .03, .7), ("impact-bass-1", REVEAL[1] + .05, .35),
             ("whoosh-short", PULL_AT + .55, .5), ("whoosh", BRACKET[0] + .05, .6), ("pop", BRACKET[0] + 2.62, .8),
             ("pop", BRACKET[0] + 3.85, .8), ("whoosh-short", COMING[0] + .1, .55)]
    for s, _ in PREV.values():
        cues += [("whoosh", s + .05, .6), ("pop", s + 2.62, .7)]
    tags = []
    for n, (name, hit, vol) in enumerate(cues):
        start = round(max(0.0, hit + 1 / 30 - PEAK[name]), 3)
        fade = ' data-fade-out="0.15"' if name == "riser" else ""
        tags.append(f'      <audio id="sfx{n:02d}" class="clip" src="assets/sfx/{name}.mp3" data-start="{start}" data-duration="{LEN[name]}" '
                    f'data-volume="{vol}" data-track-index="{10 + n}"{fade}></audio>')
    return tags


# ================================================================== voice + music bed (ffmpeg, deterministic)
def music_src():
    for ext in ("mp3", "wav", "m4a", "aac", "flac", "ogg"):
        f = ROOT / "assets" / "music" / f"track.{ext}"
        if f.exists():
            return f
    return None


def make_audio():
    """Loudness-normalise each VO line to −16 LUFS. If assets/music/track.* exists, build a bed that
    loops it (crossfaded) to TOTAL, sits ~11 dB down, and ducks further under the voice."""
    norm = ROOT / "assets" / "vo" / "norm"
    norm.mkdir(exist_ok=True)
    for k in VO_LEN:
        src, dst = ROOT / "assets" / "vo" / f"vo-{k}.wav", norm / f"vo-{k}.wav"
        if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                            "-ar", "48000", str(dst)], check=True)
    music = music_src()
    if not music:
        return False
    keys = list(VO_LEN)
    ins = ["-stream_loop", "-1", "-i", str(music)]
    for k in keys:
        ins += ["-i", str(norm / f"vo-{k}.wav")]
    vo = "".join(f"[{n + 1}:a]aresample=48000,adelay={int(VO_AT[k] * 1000)}:all=1[v{n}];" for n, k in enumerate(keys))
    fc = (f"[0:a]aresample=48000,atrim=0:{TOTAL},volume=-11dB,"
          f"afade=t=in:d=0.2,afade=t=out:st={TOTAL - 3.5:.2f}:d=3.5[m];"
          f"{vo}{''.join(f'[v{n}]' for n in range(len(keys)))}amix=inputs={len(keys)}:normalize=0,apad[g];"
          f"[m][g]sidechaincompress=threshold=0.02:ratio=5:attack=40:release=600[out]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", fc, "-map", "[out]", "-t", str(TOTAL),
                    "-c:a", "libmp3lame", "-b:a", "192k", str(ROOT / "assets" / "music" / "bed.mp3")], check=True)
    return True


def audio_tags(has_music):
    tags = []
    if has_music:
        tags.append(f'      <audio id="music" class="clip" src="assets/music/bed.mp3" data-start="0" data-duration="{TOTAL}" '
                    f'data-volume="1" data-track-index="5"></audio>')
    for n, k in enumerate(VO_LEN):
        tags.append(f'      <audio id="vo-{k}" class="clip" src="assets/vo/norm/vo-{k}.wav" data-start="{VO_AT[k]}" '
                    f'data-duration="{VO_LEN[k]:.2f}" data-volume="1" data-track-index="{6 + (n % 2)}"></audio>')
    return tags


# ================================================================== index
def host(cid, start, dur, z, track):
    return (f'      <div id="{cid}" data-composition-id="{cid}" data-composition-src="compositions/{cid}.html" '
            f'data-start="{start}" data-duration="{dur}" data-track-index="{track}" data-track-kind="graphics" '
            f'data-width="1920" data-height="1080" style="z-index:{z}"></div>')


def build():
    hosts = []
    (COMP / "open.html").write_text(open_scene())
    hosts.append(host("open", OPEN[0], OPEN[1], 3, 0))
    (COMP / "studio.html").write_text(studio())
    hosts.append(host("studio", STUDIO_START, round(STUDIO_END - STUDIO_START, 2), 1, 1))
    for i in range(N, 0, -1):
        html, s, d = lower_third(i)
        (COMP / f"l{i}.html").write_text(html)
        hosts.append(host(f"l{i}", round(s, 2), d, 4, 2))
    (COMP / "bracket.html").write_text(bracket())
    hosts.append(host("bracket", BRACKET[0], BRACKET[1], 2, 3))
    for pv in PREVIEWS:
        cid = f"prev{pv['a']}{pv['b']}"
        (COMP / f"{cid}.html").write_text(preview(pv))
        s, d = PREV[cid]
        hosts.append(host(cid, s, d, 2, 3))
    (COMP / "coming.html").write_text(coming())
    hosts.append(host("coming", COMING[0], COMING[1], 2, 3))
    (COMP / "ticker.html").write_text(ticker())
    hosts.append(host("ticker", 0, TOTAL, 6, 4))
    hosts += audio_tags(make_audio())
    hosts += sfx_cues()
    (ROOT / "index.html").write_text(f'''<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ margin:0; width:1920px; height:1080px; overflow:hidden; background:#1a110b; }}
      #root {{ position:relative; width:100%; height:100%; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1920" data-height="1080">
{chr(10).join(hosts)}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
''')
    print(f"generated {len(list(COMP.glob('*.html')))} scenes, {TOTAL:.1f} s")


build()
