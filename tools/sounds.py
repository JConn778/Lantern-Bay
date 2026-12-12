#!/usr/bin/env python3
"""Prepare the bay's sounds: python3 -I tools/sounds.py <folder of raw mp3s>

Each raw file is named for its sound (sea.mp3, bell.mp3, ...). Every sound is made
mono and brought to an even level. The looping ones are made to loop without a
seam: the tail is blended into the head, and a little of the loop is copied onto
each end so the player can loop well inside the file, clear of the silence an mp3
encoder adds. Writes assets/sound/<name>.mp3 and assets/sound/index.json, which
says where each loop starts and how long it runs.
"""
import json, os, subprocess, sys, tempfile
import numpy as np

RATE = 44100
LOOPS = {'sea', 'shore', 'bell', 'fire', 'ship', 'crickets', 'rush'}
ONCE = {'gulls', 'sink', 'ignite'}
LOUD = {'sea': -22, 'shore': -22, 'bell': -22, 'fire': -22, 'ship': -24, 'crickets': -24, 'rush': -20, 'gulls': -22, 'sink': -18, 'ignite': -18}
FADE, PAD = 1.5, 0.25  # seconds

def load(path):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).copy()

def save(x, path, loud):
    # one steady gain for the whole file (a level that moved would break the loop's seam),
    # to bring its average to the level asked, but never letting a peak past -1 dB
    rms = np.sqrt(np.mean(x ** 2)) or 1e-9
    g = min(10 ** (loud / 20) / rms, 0.89 / (np.max(np.abs(x)) or 1))
    with tempfile.NamedTemporaryFile(suffix='.f32') as f:
        f.write((x * g).astype(np.float32).tobytes()); f.flush()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', f.name,
                        '-ar', str(RATE), '-ac', '1', '-b:a', '80k', path], check=True)

def main(src):
    dest = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sound')
    os.makedirs(dest, exist_ok=True)
    index = {}
    for name in sorted(LOOPS | ONCE):
        path = os.path.join(src, name + '.mp3')
        x = load(path)
        # trim the near-silence at either end
        on = np.flatnonzero(np.abs(x) > 0.002)
        x = x[on[0]:on[-1] + 1]
        if name in LOOPS:
            f = int(FADE * RATE)
            t = np.linspace(0, 1, f, dtype=np.float32)
            head = x[:f] * np.sqrt(t) + x[-f:] * np.sqrt(1 - t)  # equal power
            y = np.concatenate([head, x[f:-f]])
            p = int(PAD * RATE)
            x = np.concatenate([y[-p:], y, y[:p]])
            index[name] = {'pad': p / RATE, 'loop': len(y) / RATE}
        else:
            n = int(0.03 * RATE)
            x[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
        save(x, os.path.join(dest, name + '.mp3'), LOUD[name])
        print(name, round(len(x) / RATE, 2), 's')
    with open(os.path.join(dest, 'index.json'), 'w') as f:
        json.dump(index, f, indent=1)

if __name__ == '__main__':
    main(sys.argv[1])
