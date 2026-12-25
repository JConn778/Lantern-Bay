// The drawing kit for the cabinets' games. Everything lands on whole pixels at the board's own
// resolution, with no soft edges: flat colours, dithered skies, dark outlines round the
// characters, the way sprite artists of 1989-96 worked. Figures and faces are built from
// parts, drawn once to a small canvas, outlined, and kept.
import { tileText, tileWidth } from '../tilefont.js';

export const R = Math.round, F = Math.floor, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, out = k => 1 - (1 - clamp(k)) ** 3, back = k => { k = clamp(k); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };
export const rng = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
export const B = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); };
export const T = (g, s, x, y, c = '#fff', al = 'left', st = 'bold', k = 1, c2) => tileText(g, s, x, y, c, st, k, al, c2);
export const TW = tileWidth;
// a colour made lighter (k > 0) or darker (k < 0)
const memo = new Map();
export function sh(c, k) { const key = c + k; if (memo.has(key)) return memo.get(key); const n = parseInt(c.slice(1), 16), f = v => R(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)), s = '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); memo.set(key, s); return s; }

export function disc(g, c, cx, cy, r, ry = r) { g.fillStyle = c; cx = R(cx); cy = R(cy); for (let y = -F(ry); y <= F(ry); y++) { const x = F(r * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + ry * .6)))); g.fillRect(cx - x, cy + y, 2 * x + 1, 1); } }
export function ring(g, c, cx, cy, r, th = 1) { g.fillStyle = c; const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; g.fillRect(R(cx + Math.cos(a) * r - th / 2), R(cy + Math.sin(a) * r - th / 2), th, th); } }
export function line(g, c, x0, y0, x1, y1, th = 1) { g.fillStyle = c; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) g.fillRect(R(lerp(x0, x1, i / n) - (th - 1) / 2), R(lerp(y0, y1, i / n) - (th - 1) / 2), th, th); }
export function poly(g, c, p) { g.fillStyle = c; let a = Infinity, b = -Infinity; for (const [, y] of p) { a = Math.min(a, y); b = Math.max(b, y); } for (let y = R(a); y < R(b); y++) { const xs = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [x0, y0] = p[j], [x1, y1] = p[i], q = y + .5; if (y0 > q !== y1 > q) xs.push(x0 + (q - y0) * (x1 - x0) / (y1 - y0)); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(R(xs[i]), y, Math.max(1, R(xs[i + 1]) - R(xs[i])), 1); } }
// bands of flat colour with a checkered join between each, as a 16-colour sky was done
export function sky(g, cols, x, y, w, h) { w = R(w); h = R(h); g.drawImage(stamp('sky' + cols + w + ',' + h, w, h, q => paintSky(q, cols, 0, 0, w, h), null), R(x), R(y)); }
function paintSky(g, cols, x, y, w, h) { const n = cols.length, b = h / n; cols.forEach((c, i) => B(g, c, x, y + i * b, w, b + 1)); for (let i = 1; i < n; i++) { const yy = R(y + i * b); g.fillStyle = cols[i]; for (let j = 1; j <= 4; j++) for (let q = (j & 1) * (j > 2 ? 2 : 1); q < w; q += j > 2 ? 4 : 2) g.fillRect(x + q, yy - j, 1, 1); } }
// a screen of printed dots, kept once drawn
export const dots = (g, c, x, y, w, h, s = 2) => { w = R(w); h = R(h); g.drawImage(stamp('dots' + [c, w, h, s], w, h, q => { q.fillStyle = c; for (let j = 0; j < h; j++) for (let i = (j % 2) * s / 2; i < w; i += s) q.fillRect(i, j, 1, 1); }, null), R(x), R(y)); };
export function map(g, rows, x, y, pal, s = 1, flip) { x = R(x); y = R(y); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = pal[row[flip ? row.length - 1 - i : i]]; if (c) { g.fillStyle = c; g.fillRect(x + i * s, y + j * s, s, s); } } }); }
// a raised box, as menus and score panels were drawn
export function box(g, x, y, w, h, c, hi = sh(c, .45), lo = sh(c, -.5)) { x = R(x); y = R(y); w = R(w); h = R(h); B(g, '#000', x - 1, y - 1, w + 2, h + 2); B(g, c, x, y, w, h); B(g, hi, x, y, w, 1); B(g, hi, x, y, 1, h); B(g, lo, x, y + h - 1, w, 1); B(g, lo, x + w - 1, y, 1, h); }
export function bubble(g, x, y, w, h, tx, ty, c = '#fff', ink = '#101018') { x = R(x); y = R(y); const bx = clamp(tx, x + 8, x + w - 14), low = ty > y + h / 2; for (const [d, k] of [[1, ink], [0, c]]) { B(g, k, x + 2 - d, y - d, w - 4 + 2 * d, h + 2 * d); B(g, k, x - d, y + 2 - d, w + 2 * d, h - 4 + 2 * d); poly(g, k, low ? [[bx - d, y + h - 1], [bx + 7 + d, y + h - 1], [tx, ty + d]] : [[bx - d, y + 1], [bx + 7 + d, y + 1], [tx, ty - d]]); } }
export const typed = (s, k) => s.slice(0, Math.max(0, F(k)));
export function burst(g, x, y, k, cols = ['#fff', '#ffe23a', '#ff6a1a'], r = 16) { if (k <= 0 || k >= 1) return; for (let i = 0; i < 10; i++) { const a = i * .628 + 1, d = r * out(k), s = 3 * (1 - k) + 1; B(g, cols[i % cols.length], x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d - s / 2, s, s); } if (k < .3) { disc(g, cols[1], x, y, Math.min(13, r * .5)); disc(g, cols[0], x, y, Math.min(8, r * .3)); } }
export function confetti(g, w, h, t, n = 40) { const r = rng(77); for (let i = 0; i < n; i++) { const x = r() * w, v = 40 + r() * 50, y = (r() * h + t * v) % h; B(g, ['#ff3a5a', '#ffe23a', '#3ae08a', '#3ab8ff', '#ff8aff'][i % 5], x + Math.sin(t * 3 + i) * 5, y, F(t * 8 + i) % 2 ? 3 : 1, 2); } }
export const seq = (t, parts) => { for (const [name, len] of parts) { if (t < len) return { name, at: t, k: t / len, len }; t -= len; } const l = parts[parts.length - 1]; return { name: l[0], at: l[1], k: 1, len: l[1] }; };

// a picture made once and given a dark outline
const kept = new Map();
export function stamp(key, w, h, draw, ink = '#0c0a14') {
  let c = kept.get(key); if (c) return c; if (kept.size > 900) kept.clear();
  const a = document.createElement('canvas'); a.width = w; a.height = h; draw(a.getContext('2d')); c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (ink) { for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(a, x, y); g.globalCompositeOperation = 'source-in'; g.fillStyle = ink; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; } g.drawImage(a, 0, 0); kept.set(key, c); return c;
}
export const put = (g, c, x, y, flip, s = 1) => { x = R(x); y = R(y); if (!flip && s === 1) { g.drawImage(c, x, y); return; } g.save(); g.translate(x + (flip ? c.width * s : 0), y); g.scale(flip ? -s : s, s); g.drawImage(c, 0, 0); g.restore(); };

// a small figure, 36 pixels tall, feet at (x, y). arms and legs are angles in degrees: 0 hangs down, 90 points ahead
const POSE = { stand: [8, -8, 6, -6], cheer: [132, -138, 8, -8], point: [92, -10, 8, -8], up: [138, -12, 8, -8], sit: [40, 30, 85, 80], fall: [130, -130, 40, -40], jump: [126, -60, 50, -30], kick: [-60, 70, 85, -20], hold: [80, 70, 8, -8], think: [128, 30, 4, -4] };
export function guy(g, x, y, o = {}) {
  let p = o.pose || 'stand', f = 0; if (p === 'walk' || p === 'run') f = F((o.t || 0) * (p === 'run' ? 12 : 7)) % 4;
  const key = 'guy' + [p, f, o.skin, o.hair, o.style, o.top, o.legs, o.hat, o.shoe, o.robe, o.num, o.tool].join();
  const c = stamp(key, 56, 56, q => {
    const skin = o.skin || '#e8b088', hair = o.hair || '#3a2010', top = o.top || '#d8302a', legs = o.legs || '#2a3a7a', cx = 28, sw = [[34, -30, 32, -30], [6, -4, 6, -6], [-30, 34, -30, 32], [4, 6, -4, 4]][f];
    const a = p === 'walk' ? sw.map(v => v * .75) : p === 'run' ? sw.map(v => v * 1.35) : POSE[p] || POSE.stand, dy = p === 'sit' ? 8 : (p === 'walk' || p === 'run') && f % 2 ? -1 : 0, hipY = 36 + dy, shY = 23 + dy;
    const end = (x0, y0, deg, l) => [x0 + Math.sin(deg * .01745) * l, y0 + Math.cos(deg * .01745) * l];
    const limb = (x0, y0, deg, l, col, th, tip, tw) => { const [mx, my] = end(x0, y0, deg, l * .5), bend = p === 'run' ? (th > 3 ? -30 : 50) : p === 'sit' && th > 3 ? -80 : 0, [x1, y1] = end(mx, my, deg + bend, l * .5); line(q, col, x0, y0, mx, my, th); line(q, col, mx, my, x1, y1, th); if (tip) B(q, tip, x1 - tw / 2, y1 - 1, tw, 3); return [x1, y1]; };
    limb(cx - 1, shY + 1, a[1], 12, sh(top, -.35), 3, sh(skin, -.2), 3); if (!o.robe) limb(cx - 1, hipY, a[3], 13, sh(legs, -.35), 4, o.shoe || '#201818', 5);
    if (o.robe) { poly(q, top, [[cx - 6, shY - 2], [cx + 5, shY - 2], [cx + 7, hipY + 12], [cx - 8, hipY + 12]]); line(q, sh(top, -.25), cx - 5, shY, cx + 5, hipY + 6, 2); line(q, sh(top, -.25), cx + 1, hipY, cx + 2, hipY + 11, 1); B(q, sh(skin, -.1), cx - 4, hipY + 12, 3, 3); B(q, skin, cx + 2, hipY + 12, 4, 3); }
    else { limb(cx + 1, hipY, a[2], 13, legs, 4, o.shoe || '#2c2020', 5); B(q, top, cx - 5, shY - 2, 11, hipY - shY + 3); B(q, sh(top, .3), cx + 3, shY - 1, 2, hipY - shY); B(q, sh(top, -.3), cx - 5, shY - 1, 2, hipY - shY + 1); B(q, sh(legs, -.3), cx - 5, hipY, 11, 2); if (o.num) { B(q, '#fff', cx, shY + 2, 2, 7); B(q, '#fff', cx - 1, shY + 3, 1, 1); B(q, '#fff', cx - 1, shY + 8, 4, 1); } }
    B(q, sh(skin, -.25), cx - 1, shY - 4, 4, 3); B(q, skin, cx - 4, shY - 13, 10, 10); B(q, sh(skin, .25), cx + 3, shY - 11, 2, 4); B(q, sh(skin, -.25), cx - 4, shY - 5, 9, 1); B(q, '#16101c', cx + 3, shY - 9, 1, 3); B(q, skin, cx + 6, shY - 8, 1, 2); B(q, sh(skin, -.45), cx + 3, shY - 5, 3, 1);
    const st = o.style || 'short'; if (st !== 'bald') { B(q, hair, cx - 5, shY - 15, 10, 4); B(q, hair, cx - 5, shY - 14, 3, st === 'long' ? 13 : 7); B(q, sh(hair, .3), cx - 1, shY - 15, 4, 1); if (st === 'curly') { disc(q, hair, cx - 1, shY - 14, 7, 5); B(q, skin, cx + 1, shY - 10, 5, 6); B(q, '#16101c', cx + 3, shY - 9, 1, 3); } if (st === 'bun') disc(q, hair, cx - 5, shY - 16, 3); if (st === 'beard') { B(q, hair, cx - 1, shY - 5, 7, 4); B(q, hair, cx + 1, shY - 1, 4, 2); } }
    if (o.hat === 'cap') { B(q, o.top2 || top, cx - 5, shY - 16, 10, 4); B(q, sh(top, -.3), cx + 4, shY - 13, 6, 2); } else if (o.hat === 'hard') { disc(q, '#ffc81a', cx, shY - 13, 7, 5); B(q, '#ffc81a', cx - 7, shY - 12, 16, 2); B(q, '#fff0a0', cx - 1, shY - 17, 3, 3); B(q, skin, cx - 4, shY - 10, 10, 2); B(q, '#16101c', cx + 3, shY - 9, 1, 3); } else if (o.hat === 'ranger') { B(q, '#8a5a24', cx - 5, shY - 17, 10, 5); B(q, '#5a3410', cx - 5, shY - 13, 10, 1); B(q, '#a87030', cx - 9, shY - 12, 19, 2); } else if (o.hat === 'helm') { disc(q, top, cx, shY - 9, 8, 7); B(q, sh(top, .4), cx - 2, shY - 15, 4, 2); B(q, skin, cx + 2, shY - 10, 5, 6); B(q, '#d8d8e0', cx + 6, shY - 7, 3, 1); B(q, '#d8d8e0', cx + 6, shY - 4, 3, 1); B(q, '#d8d8e0', cx + 8, shY - 7, 1, 4); B(q, '#16101c', cx + 3, shY - 9, 1, 3); } else if (o.hat === 'band') B(q, o.shoe || '#d8302a', cx - 5, shY - 12, 11, 2); else if (o.hat === 'laurel') for (let i = 0; i < 5; i++) B(q, i % 2 ? '#3a8a2a' : '#6ac84a', cx - 5 + i * 2, shY - 13 - (i % 2), 3, 2);
    const [hx, hy] = limb(cx + 1, shY + 1, a[0], 12, sh(top, .1), 3, skin, 4); if (o.tool === 'hammer') { line(q, '#8a5a24', hx, hy, hx + 5, hy - 7, 2); B(q, '#c8ccd8', hx + 2, hy - 11, 8, 4); } else if (o.tool === 'gun') { B(q, '#ff6a1a', hx, hy - 3, 9, 4); B(q, '#c84a0a', hx + 1, hy, 3, 5); B(q, '#fff', hx + 8, hy - 2, 2, 2); } else if (o.tool === 'clip') { B(q, '#8a5a24', hx - 1, hy - 5, 8, 10); B(q, '#fff', hx, hy - 3, 6, 7); } else if (o.tool === 'glass') { ring(q, '#d8a020', hx + 6, hy - 5, 5, 2); disc(q, '#a8e8ff', hx + 6, hy - 5, 3); line(q, '#6a4010', hx, hy, hx + 3, hy - 2, 2); } else if (o.tool === 'torch') { line(q, '#6a4010', hx, hy + 2, hx + 1, hy - 10, 2); }
  });
  const s = o.s || 1; put(g, c, x - 28 * s, y - 50 * s, o.dir < 0, s);
}

// a head and shoulders, 56 wide by 60 tall, top left at (x, y). mood: smile, frown, shock, sly, plain; talk opens the mouth
export function face(g, x, y, o = {}) {
  const talk = o.talk && F((o.t || 0) * 9) % 3 > 0, blink = ((o.t || 0) + (o.seed || 0) * 1.7) % 3.1 < .12, key = 'face' + [o.skin, o.hair, o.style, o.top, o.mood, talk, blink, o.specs, o.beard, o.hat, o.tie, o.ear, o.robot].join();
  const c = stamp(key, 60, 64, q => {
    const skin = o.skin || '#e8b088', hair = o.hair || '#3a2010', top = o.top || '#2a4a9a', lo = sh(skin, -.22), hi = sh(skin, .28), m = o.mood || 'plain', st = o.style || 'short';
    if (o.robot) { const c1 = skin; poly(q, top, [[8, 62], [14, 50], [46, 50], [52, 62]]); B(q, '#5a6070', 24, 44, 12, 8); B(q, c1, 13, 14, 34, 31); B(q, sh(c1, .4), 13, 14, 34, 3); B(q, sh(c1, .25), 13, 14, 3, 31); B(q, sh(c1, -.35), 44, 17, 3, 28); B(q, sh(c1, -.35), 13, 42, 34, 3); B(q, '#101420', 17, 20, 26, 11); const e = o.eye || '#3affe0'; if (blink) { B(q, e, 20, 25, 7, 1); B(q, e, 33, 25, 7, 1); } else { B(q, e, 20, m === 'frown' ? 24 : 22, 7, m === 'frown' ? 4 : 7); B(q, e, 33, m === 'frown' ? 24 : 22, 7, m === 'frown' ? 4 : 7); B(q, '#fff', 21, 23, 2, 2); B(q, '#fff', 34, 23, 2, 2); } B(q, '#101420', 20, 35, 20, talk ? 6 : 4); for (let i = 0; i < 5; i++) B(q, talk ? '#ffe23a' : sh(c1, -.1), 21 + i * 4, 36, 2, talk ? 4 : 2); B(q, '#8a90a0', 29, 6, 2, 8); disc(q, o.lamp || '#ff3a2a', 30, 5, 3); B(q, '#8a90a0', 9, 24, 4, 9); B(q, '#8a90a0', 47, 24, 4, 9); return; }
    poly(q, top, [[2, 63], [6, 54], [20, 49], [40, 49], [54, 54], [58, 63]]); poly(q, sh(top, -.3), [[40, 50], [54, 54], [58, 63], [46, 63]]); B(q, lo, 24, 42, 13, 9); if (o.tie) { poly(q, '#fff', [[22, 49], [38, 49], [30, 60]]); poly(q, o.tie, [[28, 50], [33, 50], [34, 63], [27, 63]]); } else poly(q, lo, [[23, 49], [38, 49], [30, 55]]);
    if (st === 'long') { B(q, hair, 9, 16, 42, 36); disc(q, hair, 30, 18, 21, 15); } if (st === 'curly') { disc(q, hair, 30, 18, 23, 17); for (const [a, b] of [[10, 26], [50, 26], [12, 12], [48, 12], [30, 4]]) disc(q, hair, a, b, 6); }
    disc(q, skin, 30, 26, 16, 19); B(q, skin, 15, 20, 31, 12); disc(q, lo, 35, 40, 8, 4); disc(q, skin, 30, 36, 11, 8); B(q, hi, 19, 28, 5, 3); B(q, lo, 43, 20, 3, 16); B(q, lo, 12, 25, 4, 7); B(q, skin, 45, 25, 4, 7); if (o.ear) B(q, '#ffe23a', 46, 32, 2, 3);
    if (st !== 'bald') { disc(q, hair, 30, 13, 17, 9); B(q, hair, 13, 13, 5, st === 'short' ? 11 : 15); B(q, hair, 43, 13, 5, st === 'short' ? 11 : 15); B(q, sh(hair, .3), 22, 7, 12, 2); B(q, sh(hair, .3), 19, 10, 5, 1); if (st === 'side') poly(q, hair, [[16, 12], [46, 10], [44, 20], [30, 15], [16, 20]]); if (st === 'bun') disc(q, hair, 30, 3, 7, 5); if (st === 'flat') B(q, hair, 14, 2, 33, 12); if (st === 'mohawk') { B(q, skin, 13, 12, 12, 9); B(q, skin, 36, 12, 12, 9); B(q, hair, 25, 0, 11, 15); } } else { B(q, hi, 24, 11, 9, 2); B(q, hair, 13, 22, 3, 8); B(q, hair, 45, 22, 3, 8); }
    const by = m === 'shock' ? 17 : 19; if (m === 'frown') { line(q, sh(hair, -.3), 19, 18, 26, 21, 2); line(q, sh(hair, -.3), 34, 21, 41, 18, 2); } else if (m === 'sly') { line(q, sh(hair, -.3), 19, 20, 26, 20, 2); line(q, sh(hair, -.3), 34, 19, 41, 16, 2); } else { B(q, sh(hair, -.3), 19, by, 8, 2); B(q, sh(hair, -.3), 34, by, 8, 2); }
    for (const ex of [20, 35]) { if (blink) { B(q, lo, ex, 26, 6, 1); continue; } const eh = m === 'shock' ? 7 : m === 'sly' ? 3 : 5; B(q, '#fff', ex, 23, 6, eh); B(q, o.iris || '#24408a', ex + 2, 23, 3, eh); B(q, '#0c0a14', ex + 3, 24, 2, Math.min(3, eh - 1)); }
    B(q, lo, 30, 26, 3, 7); B(q, lo, 28, 32, 6, 2); const lip = sh(skin, -.45);
    if (o.beard) { disc(q, o.beard, 30, 41, 13, 7); B(q, o.beard, 16, 30, 4, 10); B(q, o.beard, 41, 30, 4, 10); B(q, o.beard, 24, 34, 13, 2); }
    if (talk || m === 'shock') { disc(q, '#5a1018', 30, 39, m === 'shock' ? 4 : 5, 3); B(q, '#fff', 27, 36, 7, 1); B(q, '#e0506a', 28, 41, 5, 1); } else if (m === 'smile') { B(q, '#5a1018', 23, 37, 15, 1); B(q, '#fff', 24, 38, 13, 2); B(q, '#5a1018', 25, 40, 11, 1); } else if (m === 'frown') { B(q, lip, 25, 38, 11, 1); B(q, lip, 23, 39, 3, 1); B(q, lip, 35, 39, 3, 1); } else if (m === 'sly') { B(q, lip, 25, 38, 9, 1); B(q, lip, 34, 37, 4, 1); } else B(q, lip, 25, 38, 11, 1);
    if (o.specs) { for (const ex of [18, 33]) { B(q, o.specs, ex, 21, 11, 1); B(q, o.specs, ex, 29, 11, 1); B(q, o.specs, ex, 21, 1, 9); B(q, o.specs, ex + 10, 21, 1, 9); } B(q, o.specs, 29, 24, 4, 1); }
    if (o.hat === 'cap') { const hc = o.cap || '#c8281f'; disc(q, hc, 30, 12, 19, 11); B(q, sh(hc, .35), 24, 3, 9, 2); B(q, skin, 14, 18, 33, 3); B(q, sh(hc, -.3), 8, 15, 44, 4); disc(q, '#fff', 30, 9, 4); } else if (o.hat === 'laurel') for (let i = 0; i < 9; i++) { disc(q, i % 2 ? '#4a9a34' : '#7ad05a', 13 + i * 4.3, 12 - Math.sin(i / 8 * 3.14) * 5, 3, 2); } else if (o.hat === 'band') { B(q, o.cap || '#ff6a1a', 13, 13, 35, 5); B(q, sh(o.cap || '#ff6a1a', .4), 13, 13, 35, 1); }
  });
  put(g, c, x, y, o.dir < 0, o.s || 1);
}
// a football, tilted
export function ball(g, x, y, r = 5, spin = 0) { const v = Math.abs(Math.cos(spin)); disc(g, '#3a1808', x, y, r + 1, r * (.62 + .3 * v) + 1); disc(g, '#9a4a1c', x, y, r, r * (.62 + .3 * v)); B(g, '#c87038', x - r * .5, y - r * .4, r * .7, 1); B(g, '#fff', x - 1.5, y, 3, 1); }
export function star(g, c, x, y, r) { const p = []; for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.5708, q = i % 2 ? r * .42 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(g, c, p); }
export const arrow = (g, c, x, y) => poly(g, c, [[x, y], [x + 7, y + 4], [x, y + 8]]);
