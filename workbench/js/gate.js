// What stands between a visitor and the bench: the shop stereo and the CD wallet on
// the tool chest. Both are in the photograph; this module knows where they are in it,
// lights the stereo's display, and plays the film of the chosen disc being set on the
// player's spindle. The bench only comes on for one record, and which one is for the server
// to say (functions/workbench/record.js): it is not written anywhere in this page.
import { discFace } from './disc.js';


export async function loadDiscs() {
  return fetch(new URL('../discs.json', import.meta.url), { cache: 'no-cache' }).then(r => r.json());
}

// the CSS matrix that lays a w-by-h box onto four points of the screen
function quadMatrix(w, h, p) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p; // tl, tr, br, bl
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`;
}
const inPoly = (u, v, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) c = !c; } return c; };

export async function createGate(stage, discs, { sound, calm }) {
  const layer = document.createElement('div'); layer.className = 'gate-layer'; layer.setAttribute('aria-hidden', 'true');
  const lcd = document.createElement('div'); lcd.className = 'lcd';
  const glow = document.createElement('div'); glow.className = 'wallet-glow';
  // the first four discs of the wallet, laid onto the four showing in the photograph, so the wallet
  // on the tool chest and the one that opens are the same wallet with the same discs in it
  const shown = discs.slice(0, 4).map(() => { const i = document.createElement('img'); i.className = 'chest-disc'; i.alt = ''; return i; });
  layer.append(glow, ...shown, lcd);
  document.getElementById('bench').after(layer);

  let loaded = null, busy = false, hover = null, lcdText = null;
  function display(text, lit = true) {
    const key = lit ? text : '\0';
    if (key === lcdText) return;
    lcdText = key;
    lcd.classList.toggle('is-lit', lit);
    lcd.innerHTML = lit ? String(text).split('\n').map(r => `<span>${r}</span>`).join('') : '';
  }
  discs.slice(0, 4).forEach(async (d, i) => { shown[i].src = await discFace(d); });
  display('', false);
  stage.setLid(true, true); // empty, it waits with its lid up

  const tweens = [];
  const tween = (dur, fn) => new Promise(res => { if (calm) { fn(1); res(); } else tweens.push({ t: 0, dur, fn, res }); });
  const wait = s => tween(s, () => {});

  // A disc goes in on film: a hand sets it on the spindle, presses it home and shuts the
  // lid. Where films can't play (or motion is unwelcome) the lid simply shuts.
  async function lidFilm(name, open) {
    const F = stage.plate.film, back = name === 'out';
    const at = t => (back ? F.len - t : t);
    const seen = F && await stage.playFilm(name, { rate: back ? 1.7 : 1.15, cues: [[at(F.seat), () => sound.play('seat')], [at(F.shut), () => sound.play('clunk')]] });
    if (!seen) sound.play('clunk');
    stage.setLid(open, !!seen); stage.endFilm();
    if (!seen) await wait(0.35);
  }

  // verdict: a promise of whether this is the record
  async function insert(disc, verdict) {
    if (busy) return null;
    busy = true;
    if (loaded) await eject({ keepBusy: true });
    display('', false);
    await lidFilm('in', false);
    loaded = disc; display('READING'); sound.play('whirr');
    stage.prepFilm('out');
    const [right] = await Promise.all([verdict, wait(1.25)]);
    if (right) { display('TRACK 01\nPLAY'); busy = false; return true; }
    display('TRACK 01'); await wait(0.6);
    display('NO SIGNAL\nTO BENCH'); sound.play('wrong');
    await wait(1.2);
    await eject({ keepBusy: true });
    busy = false;
    return false;
  }
  async function eject({ keepBusy } = {}) {
    if (!loaded) return;
    if (!keepBusy) { if (busy) return; busy = true; }
    display('OPEN');
    await wait(0.3);
    display('', false);
    await lidFilm('out', true);
    loaded = null;
    if (!keepBusy) busy = false;
  }
  async function preload(disc) { loaded = disc; stage.setLid(false, true); display('TRACK 01\nPLAY'); }

  function update(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); w.fn(w.t); if (w.t >= 1) { tweens.splice(i, 1); w.res(); } }
    const H = stage.plate.hot, near = stage.rig.gate;
    // the display, laid onto its glass in the photograph
    const q = H.lcd.map(([u, v]) => stage.toScreen(u, v, 'gate'));
    lcd.style.transform = quadMatrix(200, 96, q);
    lcd.style.opacity = stage.filming ? 0 : Math.min(1, 0.35 + near);   // nothing is laid over the picture while a hand is moving in it
    // the wallet lifts a little light when pointed at
    const [wx, wy] = stage.toScreen(H.walletAt[0], H.walletAt[1], 'gate');
    const unit = stage.toScreen(1, 0, 'gate')[0] - stage.toScreen(0, 0, 'gate')[0]; // one close-up width, in px
    glow.style.transform = `translate(${wx}px, ${wy}px) translate(-50%, -50%)`;
    glow.style.width = glow.style.height = unit * 0.5 + 'px';
    glow.style.opacity = hover === 'wallet' && near > 0.5 ? 1 : 0;
    const unitV = stage.toScreen(0, 1, 'gate')[1] - stage.toScreen(0, 0, 'gate')[1];
    H.discs.forEach((d, i) => {
      const [x, y] = stage.toScreen(d.c[0], d.c[1], 'gate'), rx = d.r[0] * unit, ry = d.r[1] * unitV;
      const el = shown[i];
      el.style.width = el.style.height = rx * 2 + 'px';
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(1, ${ry / rx}) rotate(${H.turn}deg)`;
      el.style.opacity = Math.max(0, Math.min(1, (near - 0.55) * 4)) * 0.92;
    });
  }

  // what is under a point of the window
  function pick(x, y) {
    if (stage.rig.gate > 0.5) {
      const [u, v] = stage.fromScreen(x, y, 'gate'), H = stage.plate.hot;
      if (Math.hypot(u - H.knob.c[0], (v - H.knob.c[1]) / stage.plate.aspect) < H.knob.r) return 'knob';
      if (inPoly(u, v, H.wallet)) return 'wallet';
      if (u > H.body[0] && u < H.body[1] && v > H.body[2] && v < H.body[3]) return 'stereo';
      return null;
    }
    const [u, v] = stage.fromScreen(x, y, 'bench'), s = stage.plate.stereo;
    return u > s[0] && u < s[1] && v > s[2] && v < s[3] ? 'stereo' : null;
  }

  return {
    insert, eject, preload, update, pick, display, warm: () => stage.prepFilm('in'),
    place() {}, setLamp() {}, setKnob() {},
    hover(what) { hover = what; },
    get loaded() { return loaded; }, get busy() { return busy; },
  };
}
