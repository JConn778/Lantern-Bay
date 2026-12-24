// Canvas work: fitting a cabinet's printed side art to its panel, laying out its marquee,
// the screens' title-card graphics, and the lettering of the neon signs.
import * as THREE from '../../vendor/three.min.js';
import { drawLogo, MAKERS, legalLine } from './logo.js';

export const NEON = {
  pink: '#ff2fa8', cyan: '#19e3ff', yellow: '#f7f01c', green: '#4dff6a',
  violet: '#8a4dff', orange: '#ff7a1a', red: '#ff2a3c', white: '#f4f6ff',
};
const NEONS = Object.values(NEON).slice(0, 7);

export function seeded(str) {
  let h = 1779033703 ^ String(str).length;
  for (let i = 0; i < String(str).length; i++) { h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function toTexture(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
export const FONT = { display: '"Anton", sans-serif', pixel: '"Courier Prime", monospace', neon: '"Mr Dafoe", cursive', plain: '"Arimo", sans-serif' };

// ---------- icons: one per kind of project, drawn in a box from -1 to 1 ----------
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const ICONS = {
  knight(g) { poly(g, [[-.55, .9], [.65, .9], [.6, .62], [.38, .5], [.5, .05], [.3, -.5], [.02, -.82], [-.08, -.6], [-.3, -.62], [-.72, -.05], [-.6, .12], [-.2, 0], [-.42, .5], [-.55, .62]]); },
  dart(g) {
    poly(g, [[.95, -.95], [.5, -.72], [.72, -.5]]);
    g.moveTo(.62, -.68); g.lineTo(-.4, .34); g.lineTo(-.34, .4); g.lineTo(.68, -.62); g.closePath();
    g.moveTo(-.4, .34); g.lineTo(-.95, .5); g.lineTo(-.62, .62); g.lineTo(-.5, .95); g.lineTo(-.34, .4); g.closePath();
  },
  football(g) { g.beginPath(); g.ellipse(0, 0, .95, .56, -.5, 0, 7); g.closePath(); },
  torch(g) {
    poly(g, [[-.16, .95], [.16, .95], [.28, .05], [-.28, .05]]);
    g.moveTo(0, -.98); g.bezierCurveTo(.7, -.4, .5, .02, 0, 0); g.bezierCurveTo(-.55, .02, -.6, -.35, -.2, -.6); g.bezierCurveTo(-.2, -.4, .1, -.5, 0, -.98); g.closePath();
  },
  magnifier(g) {
    g.beginPath(); g.arc(-.2, -.2, .62, 0, 7); g.moveTo(.18, -.2); g.arc(-.2, -.2, .38, 0, 7, true);
    g.moveTo(.22, .34); g.lineTo(.34, .22); g.lineTo(.95, .8); g.lineTo(.8, .95); g.closePath();
  },
  house(g) { poly(g, [[0, -.95], [.95, -.1], [.68, -.1], [.68, .9], [.2, .9], [.2, .3], [-.2, .3], [-.2, .9], [-.68, .9], [-.68, -.1], [-.95, -.1]]); },
  burst(g) { const p = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? .55 : (i % 4 ? .98 : .82); p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(g, p); },
  briefcase(g) { g.beginPath(); g.rect(-.9, -.35, 1.8, 1.15); g.rect(-.35, -.7, .7, .22); g.rect(-.35, -.7, .14, .36); g.rect(.21, -.7, .14, .36); },
  columns(g) { poly(g, [[0, -.95], [.95, -.45], [-.95, -.45]]); g.rect(-.85, -.36, 1.7, .14); for (const x of [-.7, -.14, .42]) g.rect(x, -.16, .28, .86); g.rect(-.95, .74, 1.9, .2); },
  pricetag(g) { poly(g, [[-.2, -.95], [.6, -.95], [.6, .1], [-.3, .98], [-.98, .3]]); g.moveTo(.42, -.62); g.arc(.28, -.62, .14, 0, 7, true); },
  star(g) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? .42 : 1; p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(g, p); },
  ticket(g) { g.beginPath(); g.moveTo(-.95, -.5); g.lineTo(.95, -.5); g.lineTo(.95, -.16); g.arc(.95, 0, .16, -Math.PI / 2, Math.PI / 2, true); g.lineTo(.95, .5); g.lineTo(-.95, .5); g.lineTo(-.95, .16); g.arc(-.95, 0, .16, Math.PI / 2, -Math.PI / 2, true); g.closePath(); },
  bubbles(g) {
    g.beginPath(); g.ellipse(-.25, -.3, .7, .5, 0, 0, 7); g.closePath(); poly2(g, [[-.6, .05], [-.75, .5], [-.25, .15]]);
    g.moveTo(.95, .45); g.ellipse(.4, .45, .55, .38, 0, 0, 7); poly2(g, [[.6, .7], [.8, .98], [.3, .8]]);
  },
  trophy(g) {
    poly(g, [[-.5, -.9], [.5, -.9], [.42, -.1], [.12, .25], [.12, .6], [.45, .6], [.45, .9], [-.45, .9], [-.45, .6], [-.12, .6], [-.12, .25], [-.42, -.1]]);
    g.moveTo(.5, -.75); g.bezierCurveTo(1.05, -.75, .95, -.05, .4, -.1); g.lineTo(.42, -.25); g.bezierCurveTo(.75, -.25, .78, -.6, .5, -.6); g.closePath();
    g.moveTo(-.5, -.75); g.bezierCurveTo(-1.05, -.75, -.95, -.05, -.4, -.1); g.lineTo(-.42, -.25); g.bezierCurveTo(-.75, -.25, -.78, -.6, -.5, -.6); g.closePath();
  },
  bolt(g) { poly(g, [[.25, -.98], [-.6, .12], [-.08, .12], [-.3, .98], [.62, -.2], [.08, -.2]]); },
};
function poly2(g, pts) { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }

export function drawIcon(g, name, cx, cy, s, fill, stroke, letter) {
  g.save(); g.translate(cx, cy);
  if (ICONS[name]) {
    g.scale(s, s); g.beginPath(); ICONS[name](g);
    g.lineJoin = 'round'; g.lineWidth = .2; g.strokeStyle = stroke; g.stroke();
    g.fillStyle = fill; g.fill('evenodd');
    if (name === 'football') { g.rotate(-.5); g.fillStyle = stroke; g.fillRect(-.4, -.05, .8, .1); for (let i = -2; i <= 2; i++) g.fillRect(i * .16 - .03, -.17, .06, .34); }
  } else {
    letter = name && name.length === 1 ? name : letter;
    g.font = `${s * 1.9}px ${FONT.display}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = s * .22; g.strokeStyle = stroke; g.strokeText(letter || '?', 0, s * .08);
    g.fillStyle = fill; g.fillText(letter || '?', 0, s * .08);
  }
  g.restore();
}
export const ICON_NAMES = Object.keys(ICONS);

// ---------- patterns: the 90s laminate behind the art ----------
const PATTERNS = {
  stripes(g, w, h, c) { g.save(); g.translate(w / 2, h / 2); g.rotate(-.5); const b = w * .14; for (let i = -12; i < 12; i++) { g.fillStyle = [c[1], c[2], c[0]][((i % 3) + 3) % 3]; g.fillRect(-w * 2, i * b, w * 4, b + 1); } g.restore(); },
  bolts(g, w, h, c, r) { for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? c[1] : c[2]; g.lineWidth = w * (.02 + r() * .03); g.lineJoin = 'miter'; g.beginPath(); let x = r() * w, y = -20; g.moveTo(x, y); while (y < h + 20) { y += h * (.06 + r() * .08); x += (r() - .5) * w * .4; g.lineTo(x, y); } g.stroke(); } },
  grid(g, w, h, c) {
    const hz = h * .58; const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[2]); g.fillStyle = gr; g.fillRect(0, 0, w, hz);
    g.fillStyle = c[1]; g.beginPath(); g.arc(w / 2, hz, w * .3, Math.PI, 0); g.fill();
    g.fillStyle = c[0]; for (let i = 1; i < 6; i++) g.fillRect(0, hz - i * i * w * .012, w, i * 1.6 + 2);
    g.strokeStyle = c[1]; g.lineWidth = Math.max(2, w * .006);
    for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(w / 2 + i * w * .03, hz); g.lineTo(w / 2 + i * w * .32, h); g.stroke(); }
    for (let i = 0; i < 9; i++) { const y = hz + (h - hz) * Math.pow(i / 9, 1.8); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  },
  checker(g, w, h, c) { const s = w / 6; for (let y = 0; y * s < h; y++) for (let x = 0; x < 6; x++) { g.fillStyle = (x + y) % 2 ? c[1] : c[0]; g.fillRect(x * s, y * s, s + 1, s + 1); } },
  confetti(g, w, h, c, r) { for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = w * (.03 + r() * .05); g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = g.strokeStyle = [c[1], c[2], NEON.white][i % 3]; g.lineWidth = s * .28; const k = i % 4; if (k === 0) { poly(g, [[-s, s], [s, s], [0, -s]]); g.stroke(); } else if (k === 1) { g.beginPath(); for (let j = 0; j <= 12; j++) g.lineTo((j / 12 - .5) * s * 3, Math.sin(j * 1.6) * s * .5); g.stroke(); } else if (k === 2) { g.beginPath(); g.arc(0, 0, s * .6, 0, 7); g.fill(); } else g.fillRect(-s, -s * .2, s * 2, s * .4); g.restore(); } },
  flames(g, w, h, c, r) { for (let l = 0; l < 3; l++) { g.fillStyle = [c[1], c[2], NEON.yellow][l]; g.beginPath(); g.moveTo(0, h); const n = 7; for (let i = 0; i <= n; i++) { const x = (i / n) * w, top = h * (.25 + l * .2 + r() * .25); g.bezierCurveTo(x - w / n * .2, h * .8, x - w / n * .7, top + h * .2, x - w / n * .5, top); g.bezierCurveTo(x - w / n * .3, top + h * .3, x, h * .7, x, h * (.7 + l * .08)); } g.lineTo(w, h); g.closePath(); g.fill(); } },
  waves(g, w, h, c) { for (let i = 0; i < 14; i++) { g.fillStyle = [c[1], c[0], c[2]][i % 3]; g.beginPath(); const y0 = (i / 12) * h; g.moveTo(0, h); g.lineTo(0, y0); for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x / w * 9 + i * 1.3) * h * .025); g.lineTo(w, h); g.closePath(); g.fill(); } },
  halftone(g, w, h, c) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c[1]); gr.addColorStop(1, c[0]); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = c[2]; const s = w / 16; for (let y = 0; y * s < h + s; y++) for (let x = 0; x < 17; x++) { const k = 1 - (x / 16 + y * s / h) / 2; g.beginPath(); g.arc(x * s + (y % 2 ? s / 2 : 0), y * s, s * .5 * Math.max(.05, k), 0, 7); g.fill(); } },
  stars(g, w, h, c, r) { for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, s = w * (.015 + r() * .06); g.fillStyle = [c[1], c[2], NEON.white][i % 3]; g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); } },
};
export const PATTERN_NAMES = Object.keys(PATTERNS);
export function drawPattern(g, name, w, h, colors, rnd) {
  g.fillStyle = colors[0]; g.fillRect(0, 0, w, h);
  (PATTERNS[name] || PATTERNS.confetti)(g, w, h, colors, rnd);
}

function fitText(g, text, maxW, size, font) {
  let s = size; g.font = `${s}px ${font}`;
  while (g.measureText(text).width > maxW && s > 8) { s -= 2; g.font = `${s}px ${font}`; }
  return s;
}
export function wrapLines(g, text, maxW) {
  const out = []; let line = '';
  for (const word of String(text).split(/\s+/)) {
    const t = line ? line + ' ' + word : word;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

// ---------- cabinet art ----------
// Composes what was printed for a cabinet from its artwork (assets/art/<slug>.jpg, or the
// project's own) and its lettering: side panel, marquee, bezel card and control panel.
// Layouts follow the three real side-art forms and the marquee conventions in STYLE.md.

const cover = (g, img, x, y, w, h, fy = .5) => { const s = Math.max(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - dw) / 2, y + (h - dh) * fy, dw, dh); g.restore(); };
function woodgrain(g, w, h, r) { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#5a3a1e'); gr.addColorStop(.5, '#6e4826'); gr.addColorStop(1, '#55361a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,16,6,.35)'; for (let i = 0; i < 90; i++) { g.lineWidth = .6 + r() * 1.6; g.beginPath(); let x = r() * w; g.moveTo(x, 0); for (let y = 0; y <= h; y += 40) { x += (r() - .5) * 6; g.lineTo(x, y); } g.stroke(); } }
function plate(g, p, x, y, w, h) { // what the title sits on, where it needs something
  if (p.plate === 'scroll') { g.fillStyle = '#e9d6a0'; g.beginPath(); g.moveTo(x + w * .04, y); g.lineTo(x + w * .96, y); g.quadraticCurveTo(x + w * 1.02, y + h / 2, x + w * .96, y + h); g.lineTo(x + w * .04, y + h); g.quadraticCurveTo(x - w * .02, y + h / 2, x + w * .04, y); g.fill(); g.lineWidth = Math.max(2, h * .03); g.strokeStyle = '#5a3a12'; g.stroke(); }
  else if (p.plate === 'sign') { g.fillStyle = '#4a2e14'; g.beginPath(); g.moveTo(x + w * .05, y); g.lineTo(x + w * .95, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill(); g.lineWidth = Math.max(2, h * .04); g.strokeStyle = '#2a1808'; g.stroke(); }
  else if (p.plate) { g.fillStyle = p.plate; g.fillRect(x, y, w, h); g.fillStyle = '#0a0a0c'; g.fillRect(x, y, w, Math.max(2, h * .035)); g.fillRect(x, y + h - Math.max(2, h * .035), w, Math.max(2, h * .035)); }
}
function wear(g, r, w, h) { // scuffs low down where shoes go, a few scratches at hip height
  g.globalAlpha = .18; g.fillStyle = '#000'; for (let i = 0; i < 50; i++) g.fillRect(r() * w, h * .91 + r() * h * .09, 20 + r() * 90, 1 + r() * 5);
  g.globalAlpha = .12; g.strokeStyle = '#fff'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { const x = r() * w, y = h * (.45 + r() * .3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 70, y + (r() - .5) * 20); g.stroke(); }
  g.globalAlpha = 1;
}

export function sidePanel(p, img) {
  const W = 512, H = 1024, c = makeCanvas(W, H), g = c.getContext('2d'), r = seeded(p.seed + 'side'), m = MAKERS[p.maker % 3];
  if (p.body === 'wood') woodgrain(g, W, H, r); else { g.fillStyle = p.body; g.fillRect(0, 0, W, H); }
  const light = p.body !== 'wood' && parseInt(p.body.slice(1, 3), 16) + parseInt(p.body.slice(3, 5), 16) > 300;
  if (img && p.side === 'full') { // a dedicated cabinet: art from top to bottom, title on a printed band
    cover(g, img, 0, 0, W, H, .3);
    if (p.plate) plate(g, p, 0, 620, W, 170);
    drawLogo(g, p.marquee, { x: 24, y: 632, w: W - 48, h: 146 }, p.voice);
    g.fillStyle = '#0a0a0c'; g.fillRect(0, 930, W, 94); m.draw(g, 28, 948, 34);
    g.font = '700 9px "Arimo"'; g.fillStyle = '#d8d8d8'; g.textAlign = 'left'; g.fillText(legalLine(m, p.year), 28, 1004);
  } else if (img && p.side === 'decal') { // a decal on the upper side, bare cabinet below
    const x = 96, y = 150, w = 320, h = 427;
    g.fillStyle = '#0a0a0c'; g.fillRect(x - 6, y - 6, w + 12, h + 12); cover(g, img, x, y, w, h);
    if (p.plate) plate(g, p, x - 6, y + h + 22, w + 12, 108);
    drawLogo(g, p.marquee, { x: x, y: y + h + 28, w: w, h: 96 }, p.voice);
    m.draw(g, x, y + h + 150, 26);
    g.font = '700 7px "Arimo"'; g.fillStyle = light ? '#222' : '#bdbdbd'; g.textAlign = 'left'; g.fillText(legalLine(m, p.year), x, y + h + 196);
  } else { // a conversion kit: nothing printed, only what the operator stuck on
    g.save(); g.translate(300, 640); g.rotate(-.03); g.fillStyle = '#d8d4c4'; g.fillRect(0, 0, 120, 44); g.fillStyle = '#111'; g.font = '700 9px "Arimo"'; g.textAlign = 'left'; g.fillText('PROPERTY OF', 8, 14); g.font = '700 13px "Courier Prime"'; g.fillText('No. ' + String(1000 + Math.floor(r() * 8999)), 8, 34); g.restore();
  }
  wear(g, r, W, H);
  return toTexture(c);
}

// The marquee: art bleeding off every edge, the title across the middle, the maker's mark in
// a corner, a line of legal small print, and the fall-off of the single tube behind it.
export function marqueeArt(p, img, own) {
  const W = 1024, H = 256, c = makeCanvas(W, H), g = c.getContext('2d'), m = MAKERS[p.maker % 3];
  if (own) cover(g, own, 0, 0, W, H);
  else {
    if (img && p.side !== 'none') { const sh = img.width * H / W; g.drawImage(img, 0, Math.min(img.height - sh, img.height * (p.band ?? .3)), img.width, sh, 0, 0, W, H); }
    else { g.fillStyle = p.field || '#12246e'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 9; i++) g.fillRect(0, 20 + i * 26, W, 3); }
    if (p.plate) plate(g, p, 170, 40, 684, 168);
    drawLogo(g, p.marquee, { x: 190, y: 46, w: 644, h: 156 }, p.voice, p.ink ? { shadow: [p.ink, .045, .06] } : {});
    m.draw(g, 22, 20, 44);
    g.font = '700 11px "Arimo"'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; const l = legalLine(m, p.year); g.strokeText(l, W / 2, 244); g.fillStyle = '#fff'; g.fillText(l, W / 2, 244);
  }
  const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(0,0,0,.42)'); lg.addColorStop(.22, 'rgba(0,0,0,0)'); lg.addColorStop(.78, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
  const vg = g.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(0,0,0,.22)'); vg.addColorStop(.35, 'rgba(0,0,0,0)'); vg.addColorStop(.65, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#000'; g.lineWidth = 10; g.strokeRect(0, 0, W, H);
  return toTexture(c);
}

// The instruction card under the glass: small boxed blocks, black on yellow, plain grotesque.
export function bezelCard(p, project) {
  const W = 768, H = 128, c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, W, H);
  const blocks = [['HOW TO PLAY', (project.tags || []).slice(0, 2).join('. ').toUpperCase() || 'ONE OR TWO PLAYERS'], ['TO START', 'INSERT COIN. PRESS START BUTTON.'], ['NOTICE', 'FOR AMUSEMENT ONLY. NO CASH VALUE.']];
  blocks.forEach(([h, t], i) => { const x = 14 + i * 250, w = 240; g.fillStyle = '#f2d21a'; g.fillRect(x, 16, w, 96); g.strokeStyle = '#0a0a0c'; g.lineWidth = 3; g.strokeRect(x + 5, 21, w - 10, 86);
    g.fillStyle = '#0a0a0c'; g.textAlign = 'left'; g.font = '700 15px "Arimo"'; g.fillText(h, x + 14, 44); g.font = '700 11px "Arimo"'; wrapLines(g, t, w - 28).slice(0, 4).forEach((l, k) => g.fillText(l, x + 14, 62 + k * 14)); });
  return toTexture(c);
}

// Control panel overlay: granite speckle under clear Lexan, with small player legends.
export function panelArt(p) {
  const c = makeCanvas(512, 256), g = c.getContext('2d'), r = seeded(p.seed + 'cpo');
  g.fillStyle = '#2c2c32'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 5200; i++) { const v = r(); g.fillStyle = v < .5 ? 'rgba(0,0,0,.55)' : v < .85 ? 'rgba(160,160,170,.5)' : 'rgba(240,240,245,.7)'; g.fillRect(r() * 512, r() * 256, 1 + r() * 2.2, 1 + r() * 2.2); }
  g.fillStyle = '#e9e6dc'; g.font = '700 10px "Arimo"'; g.textAlign = 'center';
  g.fillText('PLAYER 1', 128, 236); g.fillText('PLAYER 2', 384, 236); g.fillText('1 PLAYER START', 200, 30); g.fillText('2 PLAYER START', 312, 30);
  // where palms rest, the pebbled face has gone shiny
  for (const x of [128, 384]) { const gr = g.createRadialGradient(x, 200, 4, x, 200, 90); gr.addColorStop(0, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 90, 110, 180, 146); }
  return toTexture(c);
}

export function dartboard(p) {
  const c = makeCanvas(512, 512), g = c.getContext('2d'); g.translate(256, 256);
  g.fillStyle = '#08070c'; g.beginPath(); g.arc(0, 0, 255, 0, 7); g.fill();
  const ring = (r0, r1, a, b) => { for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.arc(0, 0, r1, (i - .5) * Math.PI / 10, (i + .5) * Math.PI / 10); g.arc(0, 0, r0, (i + .5) * Math.PI / 10, (i - .5) * Math.PI / 10, true); g.fill(); } };
  ring(0, 215, '#101018', '#e9e1c6'); ring(200, 215, '#c01a1a', '#1c7a3a'); ring(118, 132, '#c01a1a', '#1c7a3a');
  g.fillStyle = '#1c7a3a'; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); g.fillStyle = '#c01a1a'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill();
  return toTexture(c);
}

// A sign's worth of glowing glass: text or a drawing, with the halo baked in.
export function neonSign(text, color, opts = {}) {
  const size = opts.size || 150, font = opts.font || FONT.neon;
  const m = makeCanvas(8, 8).getContext('2d'); m.font = `${size}px ${font}`;
  const lines = String(text).split('\n'), w = Math.ceil(Math.max(...lines.map(l => m.measureText(l).width))) + size, h = Math.ceil(lines.length * size * 1.15 + size * .7);
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.15;
    g.shadowColor = color; g.fillStyle = color;
    for (const b of [size * .32, size * .14, size * .05]) { g.shadowBlur = b; g.fillText(l, w / 2, y); }
    g.shadowBlur = 0; g.globalAlpha = opts.font ? .35 : .75; g.fillStyle = '#fff'; g.fillText(l, w / 2, y); g.globalAlpha = 1;
  });
  return { canvas: c, aspect: w / h };
}

// The clock over the door, stopped where the place gets its name.
export function neonClock() {
  const S = 512, c = makeCanvas(S, S), g = c.getContext('2d'); g.translate(S / 2, S / 2); g.lineCap = 'round';
  const tube = (col, w, draw) => { g.strokeStyle = col; g.shadowColor = col; for (const b of [46, 18, 6]) { g.shadowBlur = b; g.lineWidth = w; g.beginPath(); draw(); g.stroke(); } g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = w * .35; g.beginPath(); draw(); g.stroke(); };
  tube(NEON.pink, 14, () => g.arc(0, 0, 200, 0, Math.PI * 2));
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; tube(NEON.cyan, 8, () => { g.moveTo(Math.sin(a) * 160, -Math.cos(a) * 160); g.lineTo(Math.sin(a) * 178, -Math.cos(a) * 178); }); }
  tube(NEON.yellow, 14, () => { g.moveTo(0, 0); g.lineTo(Math.sin(.13) * 92, -Math.cos(.13) * 92); }); // hour hand, just past twelve
  tube(NEON.yellow, 10, () => { g.moveTo(0, 0); g.lineTo(140, 0); });                                // minute hand on the three
  return c;
}

export function glow(color) {
  const c = makeCanvas(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
}

export function labelPlate(lines, bg, fg, w = 512, h = 512, font = FONT.display) {
  const c = makeCanvas(w, h), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  lines.forEach(([t, y, s]) => { fitText(g, t, w * .86, s, font); g.fillText(t, w / 2, y); });
  return { canvas: c, g };
}
