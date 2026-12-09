# File formats

Three files, each made from the one before:

```
league.json  ──resume.py──▶  resume.json + resume.md  ──new_show.py──▶  show.json  ──▶  poster, video
(the games)                  (the committee's numbers)                  (numbers + your words)
```

A full worked example of all three is in `examples/sample-league/`.

## league.json

What happened: the teams and every regular-season game. `fetch_espn.py` writes it for ESPN leagues;
for any other platform, write it yourself.

```json
{
  "league": "Lantern Bay League",
  "season": 2026,
  "source": "ESPN",
  "through_week": 13,
  "playoff_teams": 4,
  "teams": [
    {"id": 1, "name": "Gridiron Gnomes", "abbrev": "GG", "manager": "Riley", "espn_seed": 7}
  ],
  "games": [
    {"week": 1, "home": 1, "home_score": 112.4, "away": 2, "away_score": 98.7}
  ]
}
```

- `id`: any number, unique per team. Games refer to teams by it.
- `manager`: what the league calls them. Optional, but the narration uses it.
- `espn_seed`: the platform's own seed (1 = top). Optional; without it the "vs ESPN" parts compare
  against record, then points for.
- `games`: regular season only, finished games only. Ties are fine (equal scores).
- `history` (optional): past seasons, for legacy. `fetch_espn.py` pulls it; for other platforms,
  write it from the league's history page. Keyed by this season's team `id`, following the
  **manager**, not the team name. Leave out seasons a manager wasn't in the league.

```json
"history": {
  "seasons": [2024, 2025],
  "teams": {
    "7": [
      {"season": 2024, "wins": 10, "losses": 3, "ties": 0, "playoffs": true, "finish": 1},
      {"season": 2025, "wins": 8, "losses": 5, "ties": 0, "playoffs": true, "finish": 3}
    ]
  }
}
```

  `finish` is the final place (1 = champion, 2 = runner-up), or null if unknown. `playoffs` is
  whether they made the playoff bracket.

## resume.json

Written by `resume.py`; don't edit it. Per team: `record`, `pct`, `points_for`, `points_against`,
`margin` (per game), `sos`, `vs_winning` / `vs_losing` (records against teams at or above / below
.500), `quality_wins` (who, and how many times), `h2h` (record and point difference against every
opponent), `streak`, `big_wins`, `big_losses`, `espn_seed`, and, with history, `legacy`: `seasons`,
`titles`, `title_years`, `runner_up`, `playoffs`, all-time `record` and `pct`, `tier` (Blue blood: two or
more titles; Contender: a title or the playoffs in half its seasons; Upstart: neither), `label` ("3×
champ"), `summary` (one line), and `rank` (by brand size). `common` holds each pair's records
against common opponents. `resume.md` is the same thing as tables.

## show.json

Everything the poster and the video draw. `new_show.py` fills in the numbers; every `"TODO: ..."` is
yours to write (see [writing-guide.md](writing-guide.md)).

```jsonc
{
  "league": {
    "name": "Lantern Bay League",
    "short": "LBL",            // 2–5 letters: the seal, the ticker bug, the bracket title
    "season": 2026,
    "through_week": 13,
    "playoff_spots": 4         // the templates draw a 4-team bracket
  },
  "title": "If the CFP Committee Seeded the Lantern Bay League",
  "criteria": ["Strength of schedule", "Head-to-head", "Common opponents", "Résumé", "Eye test"],
  "not_used": "Not wins, points for, or ESPN tiebreakers.",
  "teams": [ /* seed order, 1 first; see below */ ],
  "espn_changes": ["<b>Turtles move up, 5 to 4,</b> and into the field. ..."],
  "footnotes": ["<b>Quality win:</b> ...", "...", "Data: ..."],
  "quote": {"text": "The last spot came down to quality wins: ...", "plate": "On the Turtles–Sack Lunch call"},
  "previews": [],              // optional semifinal previews; see below
  "music": null,               // optional: "music/track.mp3", relative to show.json
  "narration": {
    "voice": "am_michael",
    "speed": 1.0,
    "say": {},                 // optional respellings for the voice: {"Nacua": "Nah-coo-ah"}
    "lines": {"open": "...", "8": "...", "...": "...", "1": "...", "bracket": "...", "outro": "..."}
  }
}
```

`footnotes`, `espn_changes` and the poster copy may use `<b>` for bold. Everything else is plain text.

### A team

```jsonc
{
  "seed": 1,                   // committee seed; teams must be listed 1, 2, 3, ...
  "id": 4,                     // from league.json
  "name": "The Bye Week Blues",
  "short": "Blues",
  "manager": "Morgan",
  "color": "#9e1b32",          // the team's bar colour
  "ink": "#fff",               // text on that colour: "#fff" for dark colours, "#1d140c" for light ones
  "mono": "BW",                // 1–2 letters on the shield when there's no logo
  "logo": null,                // optional: "logos/blues.png", relative to show.json
  "logo_fit": "art",           // "art" (fit inside, for logos) or "photo" (fill and crop, for photos)
  "record": "9-4", "vs_winning": "5-2", "vs_losing": "4-2",
  "sos": ".493", "margin": "+7.3", "espn_seed": 1,
  "quality_wins": "Long Johns ×2, Phantoms, Sack Lunch, Turtles",
  "tier": "Contender",         // legacy fields, from resume.json; all null without league history
  "titles": 1,                 //   "Blue blood" gets a badge on the poster and a tab in the video
  "legacy_label": "1× champ",
  "legacy": "1 title (2025) · 1 runner-up · playoffs 4 of 6 · .603 all-time",
  "why": "Best record and the most quality wins in the league: ...",
  "lower_third": "KEY WINS: LONG JOHNS ×2, PHANTOMS, TURTLES  |  SWEPT BY 5-8 WIZARDS",
  "say": null,                 // optional: how the voice should say this team's name
  "you": false                 // true for the user's own team (highlighted on the poster)
}
```

Numbers are strings so they print exactly as written. If you re-run `resume.py` after a late
stat correction, re-run `new_show.py` into a new file and copy your writing across.

### Semifinal previews (optional)

A "tale of the tape" scene per semifinal, after the bracket. Each needs projected lineups, usually from
ESPN's matchup page (a screenshot from the user is enough to fill this in).

```jsonc
"previews": [{
  "a": 1, "b": 4,                          // the two seeds
  "label": "ESPN projections · Week 14",
  "slots": ["QB", "RB", "RB", "WR", "WR", "TE", "FLEX", "D/ST", "K"],
  "lineups": {
    "1": {"total": "142.7", "rows": [["J. Allen", "BUF · QB", 24.1, ""], ["...", "...", 0.0, "BYE"]]},
    "4": {"total": "117.9", "rows": [["...", "...", 18.3, "Q"]]}
  },
  "notes": [["Swing game", "Bills at Packers", "Sunday night decides it."],
            ["Watch", "Kicker on bye", "One side starts an empty K slot."]]
}]
```

- `rows` line up with `slots`, one per slot: `[player, team · position, projected points, flag]`. The flag
  is a short red tag such as `Q`, `O` or `BYE`, or `""`.
- `notes`: up to two cards, each `[heading, headline, detail]`.
- Each preview needs a narration line `prev<a><b>`, e.g. `prev14`.
