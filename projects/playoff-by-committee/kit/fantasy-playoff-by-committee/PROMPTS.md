# Using this kit on claude.ai (no installs)

On [claude.ai](https://claude.ai) Claude can run this kit's Python scripts in its own sandbox, so you can
get the **seeding and the poster** without installing anything. The **video** needs your computer
(ffmpeg, the voice, the renderer); for that, use Claude Code (see SETUP.md).

Turn on **Code execution and file creation** in claude.ai's Settings > Capabilities first.

## 1. Hand over the kit and your season

Start a new chat, attach `fantasy-playoff-by-committee.zip`, and attach your season in whatever form you have:

- **Easiest:** a `league.json` you made with `fetch_espn.py` on your computer (SETUP.md has the command).
- **Or screenshots:** your league's final standings, plus every week's scoreboard (or each team's
  schedule page with scores). Claude needs every game's two teams and both scores.
- **Or a spreadsheet** with one row per game: week, team, score, opponent, opponent's score.
- **Optional, for the blue-blood factor:** your league's history: past champions and each season's
  final standings (ESPN's League History page; screenshots work). Skip it for pure performance.

Then paste:

> Unzip fantasy-playoff-by-committee.zip and read SKILL.md and everything in reference/. You're running the
> Fantasy Football Playoff By Committee kit for my fantasy league. You can't reach ESPN or render video from here, so:
> build league.json from what I attached, including "history" if I sent past seasons (ask me if any
> game is missing or unclear), run resume.py,
> and show me resume.md. My league has [N] teams and [4] playoff spots. ESPN's seeds were: [1. Team,
> 2. Team, ...]. My team is [name].

Check the records in `resume.md` against your league's standings before going on. If one is off, a
game was misread.

## 2. Seed it

> Seed the league like the CFP committee, following reference/committee-rubric.md. Give me the order
> with a one-line reason for each team, and point out every place it differs from ESPN and why.
> Tell me which call is the closest.

Push back if you disagree with a call. Ask what the numbers say about the two teams.

## 3. Write it and build the poster

> Run new_show.py with that order, then fill in every TODO in show.json, following
> reference/writing-guide.md. Use only facts from resume.json. Then run build_poster.py with --no-png
> and give me poster.html to download.

Optional extras to ask for in the same message: real team colours ("Blues are navy and gold"),
short names people actually use, or a different title.

`poster.html` is one self-contained file: open it in any browser. To get an image for the group chat,
take a full-page screenshot (in Chrome: Developer Tools > Cmd-Shift-P > "Capture full size screenshot").

## 4. Keep show.json

> Give me show.json to download.

That file is the whole show. To make the video later, put it in a folder on your computer and run
`build_video.py` (or hand it to Claude Code), and the narration you already wrote gets voiced and timed.

## Tips

- If Claude says the zip is too large, attach only `scripts/`, `templates/`, `fonts/`, `reference/` and
  `SKILL.md`.
- Never paste ESPN cookies or a `.env` file into the chat. If your league is private, make league.json
  on your computer instead.
- Your league-mates are real people. Keep it about their teams' results.
