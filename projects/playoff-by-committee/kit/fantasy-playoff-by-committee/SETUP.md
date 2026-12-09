# Setup

About 15 minutes, once. Everything here is free. Commands are for a Mac; Windows and Linux notes are
at the end.

| You want | You need |
|---|---|
| The numbers (`resume.md`) | Python 3.9+ |
| The poster | + Node 22+, Google Chrome |
| The video | + ffmpeg, Python 3.11, the Kokoro voice |
| Claude to do it all for you | + Claude Code (and, optionally, the HyperFrames plugin) |

## 1. Homebrew

The Mac's package installer. Skip this if `brew --version` already works.

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

## 2. The tools

```bash
brew install node ffmpeg python@3.11
```

Check them: `node --version` should say v22 or later, and `ffmpeg -version` should print a version.
Install [Google Chrome](https://www.google.com/chrome/) if you don't have it; the poster's PNG is taken
with it.

## 3. The voice (for the video)

[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) is a free, open voice model that runs on your
computer, so nothing is sent anywhere and there's nothing to sign up for. HyperFrames looks for it in a
small Python environment of its own:

```bash
python3.11 -m venv ~/.hyperframes/kokoro-venv
```

```bash
~/.hyperframes/kokoro-venv/bin/pip install kokoro-onnx soundfile
```

The first time the video is built, the voice model downloads (a few hundred MB).

## 4. HyperFrames

[HyperFrames](https://hyperframes.heygen.com) turns the show's HTML scenes into an MP4. There's nothing
to install: the scripts run it with `npx`, pinned to version 0.9.19 so the show renders the same way
every time.

## 5. Claude Code (recommended)

With [Claude Code](https://claude.com/claude-code), you hand Claude your league and it runs every step
in this kit for you: pulling the data, seeding, writing, building and checking.

1. Install Claude Code from the link above and sign in.
2. Put this kit where Claude looks for skills:
   ```bash
   mkdir -p ~/.claude/skills && cp -R fantasy-playoff-by-committee ~/.claude/skills/
   ```
3. Optional, for changing the video's design: the HyperFrames plugin. In Claude Code, run
   `/plugin marketplace add heygen-com/hyperframes`, then `/plugin install hyperframes@hyperframes`.
4. Make a folder for your league, open Claude Code in it, and say something like *"Seed my ESPN league
   like the CFP committee and make the poster and the show."*

## 6. Fonts

Barlow Condensed (SIL Open Font License) is in `fonts/`. The poster embeds it and the video project
gets a copy, so there's nothing to install.

## Private ESPN leagues

ESPN only shares a private league's data with a signed-in browser. To let the script read yours, copy
two cookies into a file named `.env` in your league folder:

1. In Chrome, open your league on fantasy.espn.com.
2. View > Developer > Developer Tools, then the Application tab > Cookies > `https://fantasy.espn.com`.
3. Copy the values of `espn_s2` and `SWID` into `.env`:
   ```
   ESPN_S2=AEB...long value...
   ESPN_SWID={1234ABCD-...}
   ```

These cookies are a key to your ESPN account. Keep `.env` on your computer: don't paste it into a chat,
email it, or put it in a shared folder or a git repository. The scripts only read from ESPN.

## Windows and Linux

- **Windows**: install [Node](https://nodejs.org), [Python 3.11](https://www.python.org/downloads/),
  [ffmpeg](https://www.gyan.dev/ffmpeg/builds/) (add its `bin` folder to PATH) and Chrome. Create the
  voice environment with `py -3.11 -m venv %USERPROFILE%\.hyperframes\kokoro-venv`, then run
  `%USERPROFILE%\.hyperframes\kokoro-venv\Scripts\pip install kokoro-onnx soundfile`, and set
  `HYPERFRAMES_PYTHON` to that environment's `Scripts\python.exe`.
- **Linux**: your package manager's `nodejs` (22+), `ffmpeg`, `python3.11` and `chromium` or Chrome.
  If Chrome isn't found, set `CHROME` to its path.
