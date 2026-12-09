# Fantasy Football Playoff By Committee

What if your fantasy league were seeded the way the College Football Playoff committee does it, with
résumés, quality wins and head-to-head instead of record and points for? And, like the real committee,
with a soft spot for the blue bloods: league history (past titles and playoff trips) gets the brand
names the benefit of the doubt in a close call. This kit seeds your league that way and makes two
things for the group chat:

- **A seeding poster**: each team's case, the bracket, what changed versus ESPN, and the full board,
  as one tall image.
- **A rankings show**: a two-minute TV-style video. An LED wall fills from the bottom seed up, each team
  gets a résumé graphic and a line of narration from a free voice that runs on your computer, then
  the bracket.

It's the kit behind the Fantasy Football Playoff By Committee project on [Lantern Bay](https://lanternbay.pages.dev/projects/playoff-by-committee/). The sample in
`examples/sample-league/` is a made-up eight-team league, start to finish.

## Three ways to use it

1. **Claude Code (recommended).** Install the kit as a skill (SETUP.md, step 5) and ask Claude to seed
   your league. It runs every step below and checks its own work.
2. **claude.ai, no installs.** Attach the zip to a chat and follow [PROMPTS.md](PROMPTS.md). You get
   the seeding and the poster; the video needs your computer.
3. **By hand.** The scripts are plain Python. See below.

## By hand

After [SETUP.md](SETUP.md):

```bash
python3 scripts/fetch_espn.py --league 123456 --season 2026 -o league.json   # or write league.json yourself
```

```bash
python3 scripts/resume.py league.json            # → resume.json + resume.md
```

Read `resume.md`, decide the order (see [reference/committee-rubric.md](reference/committee-rubric.md)), then:

```bash
python3 scripts/new_show.py resume.json --order 4,2,8,6,7,3,1,5 --you 6   # team ids, seed 1 first
```

Fill in every `TODO` in `show.json` ([reference/writing-guide.md](reference/writing-guide.md)).

In a hurry? `auto_show.py` does both of those steps for you: it seeds by the rubric and drafts every line from the numbers (the same thing the website's Build it page does). Rewrite any of the words, then build:

```bash
python3 scripts/auto_show.py resume.json --you 6     # or --order 4,2,8,... to keep your own order; --no-legacy
```

Then:

```bash
python3 scripts/build_poster.py show.json        # → poster.html + poster.png
```

```bash
python3 scripts/build_video.py show.json --render   # → video/renders/<league>-committee-rankings.mp4
```

## What's inside

```
SKILL.md        Claude Code's instructions (also the best overview of the whole process)
SETUP.md        installing the tools, once
PROMPTS.md      the claude.ai version
scripts/        fetch_espn, resume, new_show, build_poster, build_video
templates/      the poster's CSS and the HyperFrames video project
reference/      the committee rubric, the writing guide, every file format
fonts/          Barlow Condensed (SIL Open Font License)
examples/       a made-up league, from league.json to show.json
```

## Credits and licenses

- Fonts: [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) by Jeremy Tribby, SIL
  Open Font License (`fonts/OFL.txt`).
- Video: [HyperFrames](https://hyperframes.heygen.com). Sound effects are copied from the HyperFrames
  package when you build, not shipped here.
- Voice: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0, running locally.
- Not affiliated with ESPN, the College Football Playoff or HyperFrames. No ESPN or CFP marks are used.
