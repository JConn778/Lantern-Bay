#!/usr/bin/env python3
"""Build the rankings-show video project from show.json, and optionally render the MP4.

    python3 build_video.py show.json [--project video] [--render]

What it does, in order (each step is skipped when its output is already up to date):
  1. Copies the HyperFrames template, the fonts, show.json and any team logos into the project.
  2. Copies seven sound effects out of the HyperFrames package (their license allows using them
     in videos, not handing the files out, so they are fetched, never bundled with this kit).
  3. Copies your music track, if show.json names one.
  4. Voices every narration line with Kokoro, the free voice that runs on your computer.
  5. Runs gen.py, which times every scene to the voice.
  6. With --render: runs HyperFrames' check, then renders renders/<name>.mp4.

Needs Node 22+, ffmpeg and the Kokoro voice setup; see SETUP.md.
"""
import argparse
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tarfile
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import KIT, load_show  # noqa: E402

HF = "hyperframes@0.9.19"
SFX = ["pop", "whoosh-short", "whoosh", "whoosh-cinematic", "riser", "impact-bass-1", "impact-bass-2"]


def run(cmd, **kw):
    print("  $", " ".join(str(c) for c in cmd))
    return subprocess.run(cmd, check=True, **kw)


def copy_template(proj):
    tpl = KIT / "templates" / "video"
    for f in tpl.iterdir():
        dst = proj / f.name
        if f.name == "gen.py" or not dst.exists():
            shutil.copy2(f, dst)
    fonts = proj / "assets" / "fonts"
    fonts.mkdir(parents=True, exist_ok=True)
    for f in (KIT / "fonts").glob("*.ttf"):
        if not (fonts / f.name).exists():
            shutil.copy2(f, fonts / f.name)


def copy_logos(show, src_dir, proj):
    out = proj / "assets" / "logos"
    for t in show["teams"]:
        if not t.get("logo"):
            continue
        src = (src_dir / t["logo"]).resolve()
        if not src.exists():
            sys.exit(f"Logo not found for {t['name']}: {src}")
        out.mkdir(parents=True, exist_ok=True)
        dst = out / f"seed-{t['seed']}{src.suffix.lower()}"
        shutil.copy2(src, dst)
        t["logo"] = f"assets/logos/{dst.name}"


def fetch_sfx(proj):
    out = proj / "assets" / "sfx"
    if all((out / f"{n}.mp3").exists() for n in SFX):
        return
    out.mkdir(parents=True, exist_ok=True)
    print("Fetching sound effects from the HyperFrames package...")
    with tempfile.TemporaryDirectory() as tmp:
        r = subprocess.run(["npm", "pack", HF, "--silent"], cwd=tmp, capture_output=True, text=True)
        tgz = next(pathlib.Path(tmp).glob("hyperframes-*.tgz"), None)
        if r.returncode or not tgz:
            print("  Could not download HyperFrames (npm pack failed); the video will have no sound effects.")
            return
        with tarfile.open(tgz) as tar:
            for m in tar.getmembers():
                name = pathlib.PurePosixPath(m.name).name
                if "/media-use/audio/assets/sfx/" in m.name and name[:-4] in SFX and name.endswith(".mp3"):
                    with tar.extractfile(m) as fsrc, open(out / name, "wb") as fdst:
                        shutil.copyfileobj(fsrc, fdst)
    missing = [n for n in SFX if not (out / f"{n}.mp3").exists()]
    if missing:
        print("  Missing from this HyperFrames version:", ", ".join(missing))


def copy_music(show, src_dir, proj):
    music_dir = proj / "assets" / "music"
    for old in music_dir.glob("track.*") if music_dir.exists() else []:
        old.unlink()
    if not show.get("music"):
        print("No music in show.json: the video will have voice and sound effects only.")
        return
    src = (src_dir / show["music"]).resolve()
    if not src.exists():
        sys.exit(f"Music file not found: {src}")
    music_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, music_dir / f"track{src.suffix.lower()}")


def spoken(show):
    """Narration text with each team's pronunciation ('say') swapped in, for the voice only."""
    lines = dict(show["narration"]["lines"])
    swaps = []
    for t in show["teams"]:
        if t.get("say"):
            swaps += [(t["name"], t["say"]), (t["short"], t["say"])]
    swaps += list((show["narration"].get("say") or {}).items())
    swaps.sort(key=lambda kv: -len(kv[0]))
    for k, v in lines.items():
        for a, b in swaps:
            v = v.replace(a, b)
        lines[k] = " ".join(v.split())
    return lines


def voice(show, proj):
    n = len(show["teams"])
    keys = ["open"] + [str(i) for i in range(n, 0, -1)] + ["bracket"] + \
           [f"prev{p['a']}{p['b']}" for p in show.get("previews") or []] + ["outro"]
    lines = spoken(show)
    missing = [k for k in keys if not lines.get(k)]
    if missing:
        sys.exit("narration.lines is missing: " + ", ".join(missing))
    vo = proj / "assets" / "vo"
    vo.mkdir(parents=True, exist_ok=True)
    v, speed = show["narration"].get("voice", "am_michael"), str(show["narration"].get("speed", 1.0))
    stamp_f = vo / "lines.json"
    stamps = json.loads(stamp_f.read_text()) if stamp_f.exists() else {}
    env = dict(os.environ)
    venv_py = pathlib.Path.home() / ".hyperframes" / "kokoro-venv" / "bin" / "python"
    if "HYPERFRAMES_PYTHON" not in env and venv_py.exists():
        env["HYPERFRAMES_PYTHON"] = str(venv_py)
    for k in keys:
        text = lines[k]
        stamp = hashlib.sha1(f"{v}|{speed}|{text}".encode()).hexdigest()[:12]
        wav = vo / f"vo-{k}.wav"
        if wav.exists() and stamps.get(k, {}).get("stamp") == stamp:
            continue
        txt = vo / f"vo-{k}.txt"
        txt.write_text(text)
        print(f"Voicing {k}...")
        run(["npx", "--yes", HF, "tts", str(txt), "-v", v, "-s", speed, "-o", str(wav)], env=env,
            stdout=subprocess.DEVNULL)
        txt.unlink()
        stamps[k] = {"stamp": stamp, "text": text}
    stamp_f.write_text(json.dumps(stamps, indent=1, ensure_ascii=False))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("show")
    ap.add_argument("--project", default=None, help="video project folder (default: video/ next to show.json)")
    ap.add_argument("--render", action="store_true", help="also check and render the MP4")
    a = ap.parse_args()

    src = pathlib.Path(a.show).resolve()
    show = load_show(src)
    proj = pathlib.Path(a.project).resolve() if a.project else src.parent / "video"
    proj.mkdir(parents=True, exist_ok=True)
    for tool in ("node", "npm", "ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"{tool} is not installed; see SETUP.md.")

    copy_template(proj)
    copy_logos(show, src.parent, proj)
    copy_music(show, src.parent, proj)
    (proj / "show.json").write_text(json.dumps(show, indent=1, ensure_ascii=False))
    fetch_sfx(proj)
    voice(show, proj)
    run([sys.executable, "gen.py"], cwd=proj)

    if a.render:
        chk = subprocess.run(["npx", "--yes", HF, "check"], cwd=proj)
        if chk.returncode:
            print("\nHyperFrames' check flagged something (report above). Known false alarm: contrast on the LED\n"
                  "wall while the camera moves. Rendering anyway; look at the video before sharing it.\n")
        name = (show["league"]["short"] or "league").lower().replace(" ", "-")
        out = proj / "renders" / f"{name}-committee-rankings.mp4"
        out.parent.mkdir(exist_ok=True)
        run(["npx", "--yes", HF, "render", "--output", str(out)], cwd=proj)
        print(f"\nRendered {out}")
    else:
        print(f"\nProject ready in {proj}.\n  Preview:  cd '{proj}' && npx --yes {HF} preview\n"
              f"  Render:   python3 '{pathlib.Path(__file__).resolve()}' '{src}' --render")


if __name__ == "__main__":
    main()
