// Canvas work: fitting a cabinet's printed side art to its panel, laying out its marquee,
// and the screens' title-card graphics.
import * as THREE from '../../vendor/three.min.js';
import { drawLogo, MAKERS, legalLine } from './logo.js';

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
  } else if (p.side === 'stripe') { // screen-printed stripes and the title, the cheap loud side of a kit-era machine
    const [a, b, d] = p.inks; g.save(); g.translate(W / 2, H * .42); g.rotate(-.62); [[a, -210, 120], [b, -80, 52], [d, -18, 96], [a, 88, 34], [b, 134, 84]].forEach(([col, y, k]) => { g.fillStyle = col; g.fillRect(-W * 1.6, y, W * 3.2, k); }); g.restore();
    for (let i = 0; i < 9; i++) { const x = 40 + r() * (W - 80), y = 60 + r() * 500, k = 14 + r() * 26; g.fillStyle = [b, d, a][i % 3]; g.strokeStyle = '#0a0a0c'; g.lineWidth = 5; g.beginPath(); if (i % 3 === 0) g.arc(x, y, k, 0, 7); else if (i % 3 === 1) { g.moveTo(x, y - k); g.lineTo(x + k, y + k); g.lineTo(x - k, y + k); g.closePath(); } else g.rect(x - k, y - k * .4, k * 2, k * .8); g.stroke(); g.fill(); }
    g.save(); g.translate(W / 2, 600); g.rotate(-.12); drawLogo(g, p.marquee, { x: -210, y: -110, w: 420, h: 220 }, p.voice); g.restore(); m.draw(g, 40, 930, 30); g.font = '700 8px "Arimo"'; g.fillStyle = '#e8e4d8'; g.textAlign = 'left'; g.fillText(legalLine(m, p.year), 40, 984);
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
    else if (p.inks) { g.fillStyle = p.body; g.fillRect(0, 0, W, H); [[p.inks[0], 0, 150], [p.inks[1], 150, 60], [p.inks[2], 210, 90], [p.inks[2], 760, 80], [p.inks[1], 840, 60], [p.inks[0], 900, 200]].forEach(([col, x, k]) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + 60, 0); g.lineTo(x + k + 60, 0); g.lineTo(x + k - 60, H); g.lineTo(x - 60, H); g.fill(); }); }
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

// Control panel overlay: fine granite speckle under clear Lexan, with a legend by each control.
const DECK = { upright: .66, deluxe: .96, lowboy: .8, podium: .7, darts: .7 };
export function panelArt(p) {
  const c = makeCanvas(1024, 512), g = c.getContext('2d'), r = seeded(p.seed + 'cpo'), w = DECK[p.form] || .66, span = (w - .038) / 2 - .09, at = x => 512 + x / w * 1024;
  g.fillStyle = '#1b1b1f'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9000; i++) { const v = r(), s = 1 + r() * 2.4; g.fillStyle = v < .5 ? 'rgba(0,0,0,.5)' : v < .9 ? 'rgba(120,120,130,.4)' : 'rgba(190,190,198,.5)'; g.fillRect(r() * 1024, r() * 512, s, s); }
  const words = { stick: [['PLAYER 1', -span * .78], ['PLAYER 2', span * .78]], trackball: [['ROLL', 0], ['SELECT', -span * .62], ['START', span * .62]], buzzers: ['A', 'B', 'C', 'D'].map((l, i) => [l, (i - 1.5) * span * .55]), spinner: [['TURN', -span * .4], ['SELECT', span * .1], ['BACK', span * .4], ['START', span * .7]], keys: [['TYPE HERE', 0]] }[p.controls] || [];
  g.fillStyle = '#cfcbbf'; g.font = '700 20px "Arimo"'; g.textAlign = 'center'; for (const [l, x] of words) g.fillText(l, at(x), p.controls === 'keys' ? 420 : 390);
  // where palms rest, the pebbled face has gone shiny
  for (const x of [256, 768]) { const gr = g.createRadialGradient(x, 400, 8, x, 400, 180); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 180, 220, 360, 292); }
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

export function glow(color) {
  const c = makeCanvas(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
}
