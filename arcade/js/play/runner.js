// A project nobody has drawn a game for yet: a side-scroller made from its own words. The
// hero runs a course collecting the project's tags and raises a flag with its name.
import { B, T, TW, R, F, sh, disc, poly, sky, box, burst, confetti, guy, clamp, lerp, rng, line } from './pix.js';
const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9 '!?.-]/g, '');
export function runnerFor(project) {
  const seed = [...String(project.slug || project.title)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7) + 1, C = [['#2a6ad8', '#6ab0f0', '#c8e8f8', '#3aa84a', '#8a5a2a'], ['#5a2a9a', '#c85a9a', '#ffc08a', '#7a4ac0', '#3a1c5a'], ['#1c2a5a', '#2a4a8a', '#5a8ac0', '#c8d8e8', '#6a7a9a'], ['#e88a3a', '#f8c06a', '#fff0b8', '#d8a04a', '#8a4a1c']][seed % 4];
  let words = (project.tags || []).map(clean).filter(w => w && w.length < 15); if (words.length < 3) words = words.concat(clean(project.blurb).split(' ').filter(w => w.length > 4 && w.length < 13)); words = words.slice(0, 5); const title = clean(project.short || project.title).slice(0, 18);
  return (g, w, h, t) => {
    const gy = h - 58, end = 17, run = Math.min(t, end), cam = run * 70; sky(g, C.slice(0, 3), 0, 0, w, gy + 2); const r = rng(seed);
    for (const [k, c, b] of [[.15, sh(C[3], -.35), 70], [.4, sh(C[3], -.15), 42]]) for (let i = 0; i < 9; i++) { const sp = w / 5, x = ((i * sp - cam * k) % (sp * 9) + sp * 9) % (sp * 9) - sp; poly(g, c, [[x - sp, gy + 2], [x, gy - b - (i * 37) % 22], [x + sp, gy + 2]]); }
    B(g, C[4], 0, gy, w, h); B(g, C[3], 0, gy, w, 7); B(g, sh(C[3], .35), 0, gy, w, 2); for (let i = 0; i < w / 16 + 2; i++) { const x = i * 16 - cam % 16; B(g, sh(C[4], -.25), x, gy + 12, 14, 9); B(g, sh(C[4], -.25), x + 8, gy + 25, 14, 9); }
    const hx = w * .3, step = (end - 2) / words.length; let hop = 0, got = 0; words.forEach((s, i) => { const at = 1.6 + i * step, x = hx + (at - run) * 70, y = gy - 78, d = at - t; if (Math.abs(d) < .45) hop = Math.sin((.45 - Math.abs(d)) / .45 * 1.57) * 42; if (t > at) { got++; burst(g, hx, y + 8, (t - at) / .6, undefined, 34); return; } if (x > w + 80) return; const bw = TW(s) + 12; box(g, x - bw / 2, y + Math.sin(t * 4 + i) * 3, bw, 18, ['#c8281f', '#1c5ab0', '#28803a', '#8a3ac8', '#c86a0a'][i % 5]); T(g, s, x, y + 6 + Math.sin(t * 4 + i) * 3, '#fff', 'center'); });
    const fx = hx + 34 + (end - run) * 70, won = t > end; if (fx < w + 40) { B(g, '#e8e8f0', fx, gy - 92, 3, 92); const fy = won ? lerp(gy - 34, gy - 88, clamp((t - end) / .8)) : gy - 34; poly(g, '#c8281f', [[fx + 3, fy], [fx + 40, fy + 9], [fx + 3, fy + 20]]); }
    guy(g, hx, gy - hop, { pose: won ? 'cheer' : hop > 4 ? 'jump' : 'run', t, top: ['#e8302a', '#ffd21a', '#28a04a', '#e8368c'][seed % 4], legs: '#24305a', style: ['short', 'long', 'curly', 'bun'][seed % 4], skin: ['#e8b088', '#a86a40', '#6a4028'][seed % 3], s: w < 300 ? 1 : 2 });
    B(g, '#000', 0, 0, w, 14); T(g, `FOUND ${got} OF ${words.length}`, 4, 4, '#ffe23a'); if (won) { T(g, title, w / 2, 34, F(t * 5) % 2 ? '#fff' : '#ffe23a', 'center', 'prompt', TW(title, 2) < w - 10 ? 2 : 1, '#ff8a1a'); confetti(g, w, h, t, 40); }
  };
}
