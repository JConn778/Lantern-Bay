// What stands between a visitor and the bench: the shop stereo and the CD wallet on
// the tool chest. Both are in the photograph; this module knows where they are in it,
// lights the stereo's display, and flies the chosen disc from the wallet into the
// player. The bench only comes on for one record, and which one is for the server
// to say (functions/workbench/record.js): it is not written anywhere in this page.
import { PLATES } from './plates.js';


export async function loadDiscs() {
  return fetch(new URL('../discs.json', import.meta.url), { cache: 'no-cache' }).then(r => r.json());
}
export const artURL = d => (d.art ? new URL('../' + d.art, import.meta.url).href : null);
const loadImg = url => new Promise(res => { if (!url) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });

// a disc's printed side: its picture (a cover, or a photographed burned copy), or plain silver
function discFace(disc, img) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), w = 512, m = w / 2;
  g.save(); g.beginPath(); g.arc(m, m, m - 2, 0, 6.28); g.arc(m, m, 34, 0, 6.28, true); g.clip('evenodd');
  if (img) { g.drawImage(img, 0, 0, w, w); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 0, w, w); }
  else {
    const cg = g.createConicGradient(1, m, m);
    for (let i = 0; i <= 12; i++) cg.addColorStop(i / 12, ['#d9dde2', '#aab1ba', '#eef1f4', '#b9c4d4', '#d8cfe0', '#c3ccd0'][i % 6]);
    g.fillStyle = cg; g.fillRect(0, 0, w, w);
  }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(m, m, m - 3, 0, 6.28); g.stroke();
  g.fillStyle = 'rgba(225,230,235,.6)'; g.beginPath(); g.arc(m, m, 62, 0, 6.28); g.arc(m, m, 34, 0, 6.28, true); g.fill('evenodd');
  return c.toDataURL('image/png');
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
  const cd = document.createElement('img'); cd.className = 'cd'; cd.alt = ''; cd.hidden = true;
  const glow = document.createElement('div'); glow.className = 'wallet-glow';
  // the first four discs of the wallet, laid onto the four showing in the photograph, so the wallet
  // on the tool chest and the one that opens are the same wallet with the same discs in it
  const shown = discs.slice(0, 4).map(() => { const i = document.createElement('img'); i.className = 'chest-disc'; i.alt = ''; return i; });
  layer.append(glow, ...shown, lcd, cd);
  document.getElementById('bench').after(layer);

  let loaded = null, busy = false, hover = null, lcdText = null, flight = null;
  const faces = new Map();
  async function face(disc) {
    if (!faces.has(disc.id)) faces.set(disc.id, discFace(disc, await loadImg(artURL(disc))));
    return faces.get(disc.id);
  }
  function display(text, lit = true) {
    const key = lit ? text : '\0';
    if (key === lcdText) return;
    lcdText = key;
    lcd.classList.toggle('is-lit', lit);
    lcd.innerHTML = lit ? String(text).split('\n').map(r => `<span>${r}</span>`).join('') : '';
  }
  discs.slice(0, 4).forEach(async (d, i) => { shown[i].src = await face(d); });
  display('', false);
  stage.setLid(true, true); // empty, it waits with its lid up

  const tweens = [];
  const tween = (dur, fn) => new Promise(res => { if (calm) { fn(1); res(); } else tweens.push({ t: 0, dur, fn, res }); });
  const wait = s => tween(s, () => {});
  const io = t => t * t * (3 - 2 * t);

  // the disc travels between two points of the close-up; where that is on screen is worked out every frame
  function fly(from, to, dur, { into }) {
    flight = { from, to, k: 0, into };
    cd.hidden = false;
    return tween(dur, t => { flight.k = io(t); });
  }

  // verdict: a promise of whether this is the record
  async function insert(disc, verdict) {
    if (busy) return null;
    busy = true;
    const H = stage.plate.hot;
    if (loaded) await eject({ keepBusy: true });
    cd.src = await face(disc);
    await fly(H.walletAt, H.lid.c, 1.0, { into: true });
    stage.setLid(false); sound.play('clunk');                 // the lid comes down over it
    await wait(0.3);
    cd.hidden = true; flight = null;
    loaded = disc; display('READING'); sound.play('whirr');
    const [right] = await Promise.all([verdict, wait(1.25)]);
    if (right) { display('TRACK 01\nPLAY'); busy = false; return true; }
    display('TRACK 01'); await wait(0.7);
    display('NO SIGNAL\nTO BENCH'); sound.play('wrong');
    await wait(1.4);
    await eject({ keepBusy: true });
    busy = false;
    return false;
  }
  async function eject({ keepBusy } = {}) {
    if (!loaded) return;
    if (!keepBusy) { if (busy) return; busy = true; }
    const H = stage.plate.hot;
    display('OPEN'); sound.play('clunk');
    stage.setLid(true);
    cd.src = await face(loaded);
    await wait(0.3);
    await fly(H.lid.c, H.walletAt, 0.8, { into: false });
    cd.hidden = true; flight = null; loaded = null;
    display('', false);
    if (!keepBusy) busy = false;
  }
  async function preload(disc) { loaded = disc; stage.setLid(false, true); display('TRACK 01\nPLAY'); }

  function update(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); w.fn(w.t); if (w.t >= 1) { tweens.splice(i, 1); w.res(); } }
    const H = stage.plate.hot, near = stage.rig.gate;
    // the display, laid onto its glass in the photograph
    const q = H.lcd.map(([u, v]) => stage.toScreen(u, v, 'gate'));
    lcd.style.transform = quadMatrix(200, 96, q);
    lcd.style.opacity = Math.min(1, 0.35 + near);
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
      el.style.opacity = loaded && discs.indexOf(loaded) === i ? 0 : Math.max(0, Math.min(1, (near - 0.55) * 4)) * 0.92; // the one in the player is not in its sleeve
    });
    if (flight) {
      const k = flight.k, u = flight.from[0] + (flight.to[0] - flight.from[0]) * k, v = flight.from[1] + (flight.to[1] - flight.from[1]) * k;
      const [x, y] = stage.toScreen(u, v, 'gate');
      const lift = Math.sin(k * Math.PI) * unit * 0.12;
      const size = unit * H.lid.r[0] * 2 * 0.86;
      const end = flight.into ? k : 1 - k;                       // 1 at the player
      const squash = 1 - (1 - H.lid.r[1] / H.lid.r[0] * (stage.plate.aspect)) * (0.35 + 0.65 * end);
      cd.style.width = cd.style.height = size + 'px';
      cd.style.transform = `translate(${x}px, ${y - lift}px) translate(-50%, -50%) scale(${1.25 - 0.25 * end}, ${(1.25 - 0.25 * end) * squash}) rotate(${k * 260}deg)`;
      cd.style.opacity = flight.into ? 1 : k > 0.9 ? (1 - k) / 0.1 : 1;
    }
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
    insert, eject, preload, update, pick, display,
    place() {}, setLamp() {}, setKnob() {},
    hover(what) { hover = what; },
    get loaded() { return loaded; }, get busy() { return busy; },
  };
}
