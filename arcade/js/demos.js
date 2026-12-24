// Live demos for the house machines: what a game shows while nobody is playing it. Each is a
// small original game that plays itself, drawn in flat colours at the board's own resolution.
import { tileText } from './tilefont.js';
const R = Math.round, wave = (t, a, b) => (Math.sin(t) * .5 + .5) * (b - a) + a;
const rng = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const block = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); };
function sprite(g, rows, x, y, pal, s = 1) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (pal[row[i]]) block(g, pal[row[i]], x + i * s, y + j * s, s, s); }); }
const hud = (g, w, score, col = '#fff') => { tileText(g, '1UP', 4, 2, '#f44', 'bold'); tileText(g, String(score).padStart(6, '0'), 34, 2, col, 'bold'); tileText(g, 'DEMO', w - 4, 2, '#ff0', 'bold', 1, 'right'); };

// a coast road at dusk, traffic to pass, billboards going by
export function road(g, w, h, t) {
  const hz = R(h * .42), spd = t * 9; ['#2a1a6a', '#5a2a8a', '#b03a7a', '#f0743a', '#ffc24a'].forEach((c, i) => block(g, c, 0, i * hz / 5, w, hz / 5 + 1));
  g.fillStyle = '#fff0a0'; g.beginPath(); g.arc(w * .62, hz - 6, 20, 0, 7); g.fill(); for (let i = 0; i < 14; i++) { const x = ((i * 53 - t * 6) % (w + 60) + w + 60) % (w + 60) - 30; g.fillStyle = '#3a1a5a'; g.beginPath(); g.moveTo(x - 34, hz); g.lineTo(x, hz - 14 - (i * 7) % 16); g.lineTo(x + 34, hz); g.fill(); }
  const bend = z => (Math.sin(t * .35) * 90 + Math.sin(t * .8) * 34) * z * z; // z: 1 at the horizon, 0 at the bumper
  for (let y = hz; y < h; y++) { const p = (y - hz + 1) / (h - hz), z = 1 / p, seg = Math.floor(z * 2.2 + spd) % 2, cx = w / 2 + bend(1 - p), rw = w * .62 * p + 3;
    block(g, seg ? '#1f9a4a' : '#178040', 0, y, w, 1); block(g, seg ? '#e8e8e8' : '#d42a2a', cx - rw * 1.12, y, rw * 2.24, 1); block(g, seg ? '#5a5a66' : '#52525e', cx - rw, y, rw * 2, 1); if (seg) { block(g, '#f4f4f4', cx - rw * .34, y, rw * .03 + 1, 1); block(g, '#f4f4f4', cx + rw * .31, y, rw * .03 + 1, 1); } }
  for (let i = 0; i < 6; i++) { const q = ((i / 6 + t * .16) % 1), p = q * q, y = hz + p * (h - hz), cx = w / 2 + bend(1 - p), side = i % 2 ? 1 : -1, s = p * 1.6 + .08; const x = cx + side * (w * .62 * p + 3) * 1.45;
    if (i % 3 === 2) { block(g, '#4a2a1a', x - 2 * s, y - 40 * s, 4 * s, 40 * s); block(g, '#fff', x - 26 * s, y - 66 * s, 52 * s, 28 * s); block(g, ['#e8286e', '#1c6ad6'][i % 2], x - 23 * s, y - 63 * s, 46 * s, 22 * s); }
    else { block(g, '#6a3a1a', x - 2 * s, y - 46 * s, 4 * s, 46 * s); g.fillStyle = '#1fb85a'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + .2; g.beginPath(); g.moveTo(x, y - 46 * s); g.lineTo(x + Math.cos(a) * 26 * s, y - 46 * s - Math.sin(a) * 12 * s + 6 * s); g.lineTo(x + Math.cos(a) * 20 * s, y - 50 * s - Math.sin(a) * 14 * s); g.fill(); } } }
  const car = (x, y, s, c, d) => { block(g, '#111', x - 21 * s, y - 7 * s, 9 * s, 8 * s); block(g, '#111', x + 12 * s, y - 7 * s, 9 * s, 8 * s); block(g, d, x - 21 * s, y - 14 * s, 42 * s, 10 * s); block(g, c, x - 19 * s, y - 17 * s, 38 * s, 7 * s); block(g, '#1a2440', x - 13 * s, y - 25 * s, 26 * s, 8 * s); block(g, c, x - 11 * s, y - 27 * s, 22 * s, 3 * s); block(g, '#ff3a2a', x - 18 * s, y - 12 * s, 8 * s, 3 * s); block(g, '#ff3a2a', x + 10 * s, y - 12 * s, 8 * s, 3 * s); };
  for (let i = 0; i < 3; i++) { const q = ((i / 3 + t * .07) % 1), p = q * q; if (p > .02 && p < .8) car(w / 2 + bend(1 - p) + [-.55, .5, 0][i] * w * .62 * p, hz + p * (h - hz), p * 1.5, ['#f4c21a', '#2ac0d0', '#f4f4f4'][i], ['#b8860b', '#178898', '#b8b8b8'][i]); }
  car(w / 2 + Math.sin(t * .8) * 26, h - 22, 1.5, '#e8202a', '#a01018'); hud(g, w, Math.floor(t * 1370) % 999999); tileText(g, `${R(wave(t * .6, 168, 214))} MPH`, w - 6, h - 28, '#ff0', 'bold', 1, 'right');
}
const SHIP = ['...w...', '..www..', '..wbw..', '.wwbww.', 'wwrwrww', 'w.r.r.w'], BUG = [['g..g..g', '.ggggg.', 'ggyggyg', '.ggggg.', 'g.g.g.g'], ['.p...p.', 'ppppppp', 'pwppwpp', '.ppppp.', '..p.p..'], ['..o.o..', '.ooooo.', 'ooyoyoo', 'ooooooo', '.o...o.']], PAL = { w: '#f4f4f4', b: '#2a8aff', r: '#ff3a2a', g: '#3ae06a', y: '#ffe23a', p: '#e84ad0', o: '#ff8a1a' };
// a lunch cart defending itself from a swarm
export function swarm(g, w, h, t) {
  block(g, '#0a0428', 0, 0, w, h); const r = rng(7); for (let i = 0; i < 60; i++) { const x = r() * w, s = 1 + Math.floor(r() * 3), y = (r() * h + t * 22 * s) % h; block(g, ['#5a4a9a', '#9a8ae0', '#fff'][s - 1], x, y, 1, s); }
  g.fillStyle = '#3a1070'; g.beginPath(); g.arc(w * .2, h * 1.1, h * .5, 0, 7); g.fill(); g.fillStyle = '#5a1a9a'; g.beginPath(); g.arc(w * .17, h * 1.08, h * .42, 0, 7); g.fill();
  const px = w / 2 + Math.sin(t * 1.3) * w * .3, py = h - 40, sx = Math.sin(t * .9) * 26;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const k = j * 8 + i, dead = (Math.floor(t * 2.2) % 40) > k * 1.25; const x = w / 2 + (i - 3.5) * 25 + sx, y = 26 + j * 19 + Math.sin(t * 2 + i) * 3; if (!dead) sprite(g, BUG[j % 3], x - 7, y, PAL, 2); else if ((t * 2.2) % 40 - k * 1.25 < 1.2) for (let q = 0; q < 8; q++) { const a = q * .785, d = ((t * 2.2) % 40 - k * 1.25) * 14; block(g, q % 2 ? '#ffe23a' : '#ff5a1a', x + Math.cos(a) * d, y + 5 + Math.sin(a) * d, 3, 3); } }
  for (let i = 0; i < 5; i++) { const y = py - ((t * 190 + i * 44) % (py - 10)); block(g, i % 2 ? '#7afcff' : '#fff', px - 10, y, 2, 8); block(g, i % 2 ? '#7afcff' : '#fff', px + 9, y, 2, 8); }
  sprite(g, SHIP, px - 10, py, PAL, 3); if (Math.floor(t * 20) % 2) block(g, '#ff8a1a', px - 3, py + 18, 6, 6); hud(g, w, Math.floor(t * 90) * 50 % 999999);
}
// a submarine over a reef
export function reef(g, w, h, t) {
  ['#0a5ad0', '#0848b0', '#063890', '#042a70'].forEach((c, i) => block(g, c, 0, i * h / 4, w, h / 4 + 1)); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(160,230,255,.12)'; const x = (i * 74 + Math.sin(t * .4 + i) * 16); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 20, 0); g.lineTo(x - 30, h); g.lineTo(x - 70, h); g.fill(); }
  const cor = ['#ff5a7a', '#ff9a3a', '#e84ad0', '#ffe04a']; for (let i = 0; i < 16; i++) { const x = ((i * 41 - t * 30) % (w + 60) + w + 60) % (w + 60) - 30, k = 12 + (i * 17) % 26; for (let q = 0; q < 4; q++) block(g, cor[i % 4], x + q * 6 - 9, h - 16 - k * (q % 2 ? 1 : .65), 4, k); } block(g, '#d8b060', 0, h - 20, w, 20); block(g, '#b88a40', 0, h - 20, w, 3);
  for (let i = 0; i < 9; i++) { const v = 26 + (i % 3) * 16, x = ((i * 67 - t * v) % (w + 40) + w + 40) % (w + 40) - 20, y = 34 + (i * 37) % (h - 90) + Math.sin(t * 2 + i) * 4, c = cor[(i + 1) % 4]; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 9, 5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 7, y); g.lineTo(x + 14, y - 5); g.lineTo(x + 14, y + 5); g.fill(); block(g, '#111', x - 5, y - 2, 2, 2); }
  const sx = w * .28, sy = h * .5 + Math.sin(t * 1.1) * h * .2; g.fillStyle = '#ffd21a'; g.beginPath(); g.ellipse(sx, sy, 30, 14, 0, 0, 7); g.fill(); g.fillStyle = '#d89a0a'; g.beginPath(); g.ellipse(sx, sy + 4, 28, 9, 0, 0, 3.14); g.fill(); block(g, '#ffd21a', sx - 6, sy - 24, 14, 12); block(g, '#e8202a', sx + 1, sy - 32, 3, 9); block(g, '#e8202a', sx + 1, sy - 32, 9, 3);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#103060'; g.beginPath(); g.arc(sx - 14 + i * 14, sy - 1, 5, 0, 7); g.fill(); block(g, '#aee8ff', sx - 16 + i * 14, sy - 4, 3, 3); } block(g, '#c8c8d0', sx - 36, sy - (Math.floor(t * 16) % 2 ? 9 : 4), 4, Math.floor(t * 16) % 2 ? 18 : 8);
  const tx = (t * 150) % (w * .8); block(g, '#f4f4f4', sx + 30 + tx, sy + 6, 14, 4); block(g, '#ff3a2a', sx + 44 + tx, sy + 6, 4, 4); for (let i = 0; i < 14; i++) { g.strokeStyle = '#cfefff'; g.strokeRect(R(sx - 40 - (i * 9) % 60) + .5, R(sy - ((t * 40 + i * 21) % 110)) + .5, 2 + i % 3, 2 + i % 3); } hud(g, w, Math.floor(t * 40) * 25 % 999999);
}
// a wall of bricks coming down
export function bricks(g, w, h, t) {
  block(g, '#101018', 0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) block(g, (x + y) / 16 % 2 ? '#1c1c44' : '#16163a', x, y, 16, 16); const cols = ['#ff3a4a', '#ff8a1a', '#ffe23a', '#3ae06a', '#2ac8ff', '#b05aff'], n = 11, bw = (w - 16) / n, cyc = t % 24;
  for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const k = ((i * 7 + j * 13) % 66) / 66 * 22; if (cyc < k) { const x = 8 + i * bw, y = 26 + j * 12; block(g, cols[j], x, y, bw - 2, 10); block(g, 'rgba(255,255,255,.5)', x, y, bw - 2, 2); block(g, 'rgba(0,0,0,.3)', x, y + 8, bw - 2, 2); } else if (cyc - k < .35) for (let q = 0; q < 4; q++) block(g, cols[j], 8 + i * bw + q * 6, 26 + j * 12 + (cyc - k) * 90 + q * 2, 4, 4); }
  const tri = (x, a) => { x = ((x % (2 * a)) + 2 * a) % (2 * a); return x < a ? x : 2 * a - x; }, bx = 12 + tri(t * 131, w - 24), by = 40 + tri(t * 163, h - 84); for (let q = 3; q > 0; q--) block(g, `rgba(255,255,255,${.12 * (4 - q)})`, 12 + tri((t - q * .025) * 131, w - 24) - 3, 40 + tri((t - q * .025) * 163, h - 84) - 3, 6, 6); block(g, '#fff', bx - 3, by - 3, 7, 7);
  const px = Math.max(30, Math.min(w - 30, bx + Math.sin(t * 3) * 8)); block(g, '#d8d8e8', px - 26, h - 38, 52, 8); block(g, '#ff3a4a', px - 26, h - 38, 9, 8); block(g, '#ff3a4a', px + 17, h - 38, 9, 8); block(g, '#fff', px - 17, h - 38, 34, 2); hud(g, w, Math.floor(cyc * 9) * 110);
}
// a night mail plane over a lit city, loops and searchlights
export function mail(g, w, h, t) {
  ['#120a3a', '#1c1258', '#32187a', '#6a2a8a', '#c04a7a'].forEach((c, i) => block(g, c, 0, i * h * .17, w, h * .17 + 1)); block(g, '#c04a7a', 0, h * .85, w, h * .15); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(w * .78, 44, 17, 0, 7); g.fill(); const r = rng(11); for (let i = 0; i < 40; i++) block(g, '#fff', r() * w, r() * h * .4, 1, 1);
  for (const [sp, c, lo, d] of [[14, '#2a1450', 46, 31], [34, '#0c0820', 26, 44]]) for (let i = 0; i < 16; i++) { const x = ((i * d - t * sp) % (d * 16) + d * 16) % (d * 16) - 40, k = lo + (i * 37) % 52; block(g, c, x, h - 18 - k, d - 5, k + 20); for (let a = 0; a < 3; a++) for (let b = 0; b < k / 11 - 1; b++) if ((a * 5 + b * 3 + i) % 4) block(g, sp > 20 ? '#ffd84a' : '#8a5ac0', x + 5 + a * 9, h - 12 - k + b * 11, 4, 5); }
  g.fillStyle = 'rgba(255,255,200,.16)'; for (const q of [.25, .7]) { const a = -1.57 + Math.sin(t * .8 + q * 9) * .5; g.beginPath(); g.moveTo(w * q, h); g.lineTo(w * q + Math.cos(a - .06) * 260, h + Math.sin(a - .06) * 260); g.lineTo(w * q + Math.cos(a + .06) * 260, h + Math.sin(a + .06) * 260); g.fill(); }
  const x = w * .3, y = h * .42 + Math.sin(t * 1.4) * 30; block(g, '#e8202a', x - 24, y - 4, 46, 10); block(g, '#a01018', x - 24, y + 3, 40, 3); block(g, '#e8202a', x - 30, y - 14, 8, 14); block(g, '#ffd21a', x - 12, y - 14, 30, 4); block(g, '#ffd21a', x - 12, y + 8, 30, 4); block(g, '#fff', x - 8, y - 10, 2, 18); block(g, '#fff', x + 12, y - 10, 2, 18); block(g, '#f0c8a0', x - 2, y - 9, 5, 5); block(g, '#ddd', x + 23, y - (Math.floor(t * 22) % 2 ? 10 : 2), 2, Math.floor(t * 22) % 2 ? 22 : 6);
  for (let i = 0; i < 4; i++) { const q = ((t * .45 + i / 4) % 1), bx = w + 20 - q * (w + 60), by = 40 + (i * 47) % 90; g.fillStyle = ['#3ae06a', '#ff8a1a', '#2ac8ff', '#e84ad0'][i]; g.beginPath(); g.arc(bx, by, 11, 0, 7); g.fill(); block(g, '#fff', bx - 5, by - 6, 3, 4); block(g, '#7a4a1a', bx - 4, by + 14, 8, 6); } hud(g, w, Math.floor(t * 33) * 100 % 999999);
}
export const DEMOS = { road, swarm, reef, bricks, mail };

// the machines themselves: made-up games, on the same makers' boards as the rest
const M = (title, play, voice, body, inks, tmold, maker, year, controls = 'stick') => ({ project: { slug: 'house-' + title.toLowerCase().replace(/ /g, '-'), title, blurb: '', tags: [] }, preset: { form: 'upright', year, maker, body, tmold, side: 'stripe', inks, voice, field: inks[0], plate: null, controls, marquee: title, vertical: false, seed: title, play } });
export const HOUSE_CABS = [
  M('LASER LUNCH', 'swarm', 'fire', '#2a1060', ['#e8368c', '#ffd21a', '#1fb8c8'], 'yellow', 0, 1991), M('REEF RAIDER', 'reef', 'ice', '#0a4a9a', ['#ffd21a', '#ff5a3a', '#2ac8d8'], 'yellow', 1, 1990), M('TURBO DETOUR', 'road', 'speed', '#b81d18', ['#ffd21a', '#f4efe2', '#16161a'], 'black', 2, 1993, 'spinner'),
  M('BRICKYARD BLITZ', 'bricks', 'block', '#0b0b0d', ['#ff5a1a', '#ffe23a', '#2ac8ff'], 'red', 1, 1989, 'spinner'), M('NIGHT MAIL', 'mail', 'chrome', '#3a1470', ['#ff5a8a', '#ffd24a', '#2a1a5a'], 'red', 0, 1992),
];
