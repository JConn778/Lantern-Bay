---
name: fantasy-playoff-by-committee
description: Seed a fantasy football league the way the College Football Playoff committee would (résumé, quality wins, head-to-head, schedule) instead of by record and points, then make a shareable seeding poster and a narrated TV-style rankings show video. Use when someone wants committee rankings, CFP-style seeding, a playoff seeding poster or a rankings-reveal video for their fantasy league.
---

# Fantasy Football Playoff By Committee

You turn a fantasy league's regular season into two things for the group chat:

1. **A seeding poster**: one tall image (and a self-contained HTML file) that seeds the league like
   the CFP committee, with each team's case, the bracket, what changed versus ESPN, and the full board.
2. **A rankings show**: a ~2-minute 1920x1080 video in the style of a TV playoff-rankings show. An LED
   wall fills from the last seed up, each team gets a résumé lower third and a line of narration, then
   the bracket and a "coming up" card. The narration uses Kokoro, a free voice that runs locally.

Everything flows through one file, **show.json**. The numbers come from scripts; the words (each team's
case, the narration) are yours to write, from the numbers only.

Paths below are relative to this skill's folder (where this file is). Run the scripts with `python3`.
Work in a folder of the user's choosing, not inside this skill's folder.

## Before you start

Run `node --version`, `ffmpeg -version` and `python3 --version`. The poster needs Python 3.9+, Node 22+
and Google Chrome. The video also needs ffmpeg and the Kokoro voice. If anything is missing, walk the
user through [SETUP.md](SETUP.md), one step at a time. The poster works without the video tools.

## 1. Get the season

**ESPN** (the scripts are built for it):

```
python3 scripts/fetch_espn.py --league <id> --season <year> [--through-week <n>] -o league.json
```

It also pulls up to ten past seasons (`--history`, 0 to skip) for the **legacy** factor: each
manager's titles, finals and playoff trips. For other platforms, ask the user whether they want
legacy and, if so, for the league's history page (past champions and final standings).

The league id is the `leagueId=` number in the league's URL. Private leagues need two browser cookies,
`ESPN_S2` and `ESPN_SWID`, in a `.env` file in the working folder (the script's `--help` says where to
find them). **Never ask the user to paste cookies into the chat, and never read, print or copy the
.env file.** Ask them to create it themselves. If the fetch fails with 401, the cookies are missing or stale.

**Sleeper, Yahoo, NFL.com, a spreadsheet, screenshots**: write `league.json` yourself from what the user
gives you. The format is in [reference/show-schema.md](reference/show-schema.md#leaguejson). You need
every regular-season game's two teams and scores. If the user can't give you ESPN's seeds, leave
`espn_seed` out and the scripts fall back to record, then points for.

Then:

```
python3 scripts/resume.py league.json
```

This writes `resume.json` (all the numbers) and `resume.md` (the same, readable). Read `resume.md` in full.

## 2. Seed it like the committee

Follow [reference/committee-rubric.md](reference/committee-rubric.md). In short: start from record, then
let quality wins, head-to-head, common opponents and schedule move teams; points for and ESPN's
tiebreakers are not criteria. Write a one-line reason for every seed, and say plainly where the call is
close. If the league has history, legacy is the **blue-blood factor**: it may break a close call in
favour of the bigger brand, never more, and when it does you say so (the rubric has the limits).

Show the user your proposed order with the reasons **before building anything**, and point out every
place it differs from ESPN. It's their league: if they want to move someone, move them, but say what the
numbers show.

## 3. Start show.json and fill it in

```
python3 scripts/new_show.py resume.json --order <ids, seed 1 first> [--you <their team id>] \
  [--shorts "4=Blues,2=Long Johns"]
```

This writes `show.json` with every number filled and every piece of writing marked `TODO: ...`. Fill
in every TODO, following [reference/writing-guide.md](reference/writing-guide.md). The builders refuse to
run while any TODO is left. Field-by-field details are in
[reference/show-schema.md](reference/show-schema.md#showjson).

Ask the user for (all optional):
- **Quick draft.** `scripts/auto_show.py resume.json` seeds by the rubric and drafts every line with no TODOs. Use it when the person wants it fast, or as a starting point you then check and rewrite.
- **Team colours.** new_show.py picks a palette; swap in real ones if the league has them.
- **Logos**: image files for the teams (`logo`: path relative to show.json). Teams without one get a
  monogram shield.
- **Pronunciations**: team names the voice will say wrong (`say`, a respelling such as `"Too-ah Lagoon"`).
- **Music**: a track they have the rights to use (`music`: path relative to show.json).
- **Semifinal previews**: ESPN's projections for the semifinal matchups (screenshots are fine). See
  `previews` in the schema. Skip them if they don't have projections.

## 4. Build the poster

```
python3 scripts/build_poster.py show.json
```

Writes `poster.html` and `poster.png`. Open the PNG and look at all of it before showing the user:
nothing cut off, no orphaned words, records not split across lines. Fix the words in show.json, not the
HTML, and rebuild.

## 5. Build the show

```
python3 scripts/build_video.py show.json            # sets up video/, voices every line, times every scene
cd video && npx --yes hyperframes@0.9.19 preview    # optional: scrub it in the browser
python3 scripts/build_video.py show.json --render   # renders video/renders/<league>-committee-rankings.mp4
```

The voice is the clock: each scene lasts as long as its narration line. Changing a line and rebuilding
re-voices only that line. Voicing takes a few minutes the first time; rendering takes several minutes, so
run it in the background.

Before handing over the MP4, look at frames: `npx --yes hyperframes@0.9.19 snapshot --at <seconds>` in
`video/`, at the open, a lower third or two, the push into #1, the bracket and the end. HyperFrames'
check flags low contrast on the LED wall while the camera is moving. That's expected; judge the frames.

If the user has the HyperFrames Claude Code plugin, its `/hyperframes` skill is the reference for any
change to `video/gen.py` beyond the text.

## Other formats

The templates draw **6 to 12 teams** and a **4-team bracket** (1 vs 4, 2 vs 3). For anything else:

- **6-team bracket with byes**, or 2 or 8 spots: the poster's bracket section (`build_poster.py`,
  `bracket()`) and the video's `bracket()`, `studio()` (the playoff line and "The field · Top N") and the
  reveal order in `templates/video/gen.py` all assume 4. Change those, then lift the check in
  `scripts/common.py`.
- **More than 12 teams**: the wall's rows shrink to fit; past 12 they get too small to read. Split the
  "Out" column into two, or reveal only the top 12.
- **Not football**: nothing is football-specific except the word "week" and the previews' lineup slots.
- **Vertical video** for phones: the HyperFrames plugin can re-lay out the scenes at 1080x1920.

## Rules

- Every fact in the poster and the show comes from `resume.json` (or projections the user gave you).
  Don't invent stats, stories or trash talk about real people.
- League-mates are real people. Keep the copy about their teams' results.
- Never put ESPN cookies, API keys or the `.env` file into show.json, the poster, the video or a chat.
- Network and sponsor logos (ESPN, CFP) stay out of the graphics.
