// Title lettering, built the way period marquee logos were built: a heavy face, slanted or
// arched, then a stack of hard layers. Fill (a banded gradient, not a smooth one), a thin top
// highlight, a dark keyline, a second contour, and a hard offset shadow or a block extrusion.
// Nothing is blurred and nothing glows. See arcade/STYLE.md for where each voice comes from.
export const FACE = {
  grot: '900 italic SIZEpx "Libre Franklin"', grotUp: '900 SIZEpx "Libre Franklin"', comp: 'SIZEpx "Anton"',
  techno: 'SIZEpx "Michroma"', script: 'SIZEpx "Mr Dafoe"', slab: 'SIZEpx "Alfa Slab One"',
  toon: 'SIZEpx "Luckiest Guy"', roman: '900 SIZEpx "Cinzel"', plain: '700 SIZEpx "Arimo"', typed: '700 SIZEpx "Courier Prime"', black: '700 SIZEpx "UnifrakturCook"',
};
const bands = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c], i) => { gr.addColorStop(o, c); if (stops[i + 1] && stops[i + 1][2] === 'hard') gr.addColorStop(Math.max(o, stops[i + 1][0] - .001), c); }); return gr; };
export const FILLS = {
  fire: [[0, '#fff36a'], [.3, '#ffd21f'], [.55, '#ff9a12'], [.8, '#f0420c'], [1, '#b81408']],
  gold: [[0, '#fff6c2'], [.35, '#f2c230'], [.5, '#a86a0c', 'hard'], [.62, '#e0a820'], [1, '#fff0a8']],
  chrome: [[0, '#1f4fb4'], [.3, '#8fc4f2'], [.49, '#f4fbff'], [.5, '#2a1c14', 'hard'], [.62, '#8a623a'], [.85, '#e9c98c'], [1, '#fff8e0']],
  ice: [[0, '#ffffff'], [.45, '#9fe0ff'], [.5, '#2a7fd8', 'hard'], [1, '#12357e']],
  turf: [[0, '#f4ffd0'], [.5, '#b6e63a'], [1, '#2f8a1e']],
  hot: [[0, '#ffd6ec'], [.5, '#ff4fa3'], [1, '#b0105e']],
  cream: [[0, '#fffbe8'], [1, '#f1e2b4']],
  stone: [[0, '#ffe9a0'], [.4, '#e0a92a'], [.55, '#8a5a10', 'hard'], [.7, '#c08a1e'], [1, '#f2d070']],
  redchisel: [[0, '#ff8a6a'], [.48, '#e8281e'], [.5, '#8a0c0c', 'hard'], [1, '#d21a14']],
  steel: [[0, '#f4f8ff'], [.3, '#9fb4d0'], [.5, '#3a4a66', 'hard'], [.7, '#8fa2c0'], [1, '#e9eef8']],
};

// Voices. Every one is a recipe of the same few period moves.
export const VOICES = {
  //            face       caps  skew  track arch  fill      keyline          contour             shadow / extrude
  fire:    { face: 'grot',   skew: .1,  fill: 'fire',   key: ['#1a0a00', .055], contour: ['#ffffff', .03], shadow: ['#000000', .07, .07] },
  chrome:  { face: 'grot',   skew: .16, fill: 'chrome', key: ['#0a0a14', .045], contour: ['#d21a1a', .035], shadow: ['#000000', .06, .06] },
  block:   { face: 'comp',   skew: 0,   fill: '#e8286e', inline: ['#ffffff', .022], key: ['#141c5a', .06], extrude: ['#8a1040', .1] },
  speed:   { face: 'comp',   skew: .22, fill: '#ffe21a', key: ['#000000', .04], shadow: ['#d21a1a', .05, .05], track: .01 },
  techno:  { face: 'techno', skew: 0,   fill: '#ffffff', shadow: ['#e01e1e', .045, .06], track: .04, scaleY: .82 },
  script:  { face: 'script', skew: 0,   tube: ['#e3142a', '#ff8a8a', '#ffffff'], rotate: -.07, lower: true },
  slab:    { face: 'slab',   skew: 0,   fill: 'gold', key: ['#2a1206', .05], contour: ['#c8281f', .04], shadow: ['#000000', .06, .07], arch: .5 },
  varsity: { face: 'slab',   skew: 0,   fill: '#ffffff', key: ['#12306e', .07], contour: ['#f2c230', .04], shadow: ['#000000', .05, .06], arch: .35 },
  toon:    { face: 'toon',   skew: 0,   fill: ['#ffe21a', '#ff5a1f', '#2ad0e8', '#ff4fa3', '#7be03a'], key: ['#000000', .075], shadow: ['#000000', .06, .08], jitter: .07 },
  roman:   { face: 'roman',  skew: 0,   fill: 'gold', key: ['#1c1206', .04], shadow: ['#000000', .04, .05], track: .06 },
  ice:     { face: 'grotUp', skew: 0,   fill: 'ice', key: ['#04123c', .05], contour: ['#ffffff', .03], extrude: ['#06256a', .09] },
  tiles:   { face: 'grotUp', skew: 0,   tiles: ['#12a8a0', '#e3202b', '#f2c21a', '#141414', '#e3202b'], key: ['#000000', .05] },
  routed:  { face: 'slab',   skew: 0,   fill: 'cream', key: ['#3a2410', .05], shadow: ['#1c1006', .04, .05] },                      // letters routed into a painted wooden sign
  stone:   { face: 'comp',   skew: 0,   fill: 'stone', key: ['#1a0f02', .045], extrude: ['#4a2e06', .08], track: .02 },             // carved-block game-show logo
  incised: { face: 'roman',  skew: 0,   fill: '#5a4630', key: ['#f4e6c4', .012], shadow: ['#fff6dc', .012, .014], track: .08 },    // capitals cut into sandstone
  scroll:  { face: 'black',  skew: 0,   fill: '#3a1208', key: ['#f0d9a0', .02], lower: true },                                      // blackletter on a parchment scroll
  chisel:  { face: 'grot',   skew: .12, fill: 'redchisel', key: ['#1a0000', .05], contour: ['#ffd21f', .03], extrude: ['#4a0404', .08] },
  fatserif:{ face: 'slab',   skew: 0,   fill: '#e3202b', key: ['#ffffff', .03], extrude: ['#12246e', .1] },                        // fat red caps on a stacked navy shadow
  steel:   { face: 'slab',   skew: .08, fill: 'steel', key: ['#0a1430', .05], contour: ['#c8141e', .035], shadow: ['#000000', .06, .06] },
};
export const VOICE_NAMES = Object.keys(VOICES);

function fontOf(v, size) { return FACE[v.face].replace('SIZE', size); }
function measure(g, text, v, size) {
  g.font = fontOf(v, size); const tr = (v.track || 0) * size;
  if (v.tiles) return text.length * size * 1.08;
  return [...text].reduce((w, ch) => w + g.measureText(ch).width + tr, 0) - tr;
}
// one pass over a line: `paint(ch, x)` is called with the canvas positioned for each glyph
function eachGlyph(g, text, v, size, cx, cy, paint) {
  g.font = fontOf(v, size); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const tr = (v.track || 0) * size, total = measure(g, text, v, size);
  let x = -total / 2; const R = v.arch ? total / (2 * Math.sin(Math.min(1.2, v.arch))) : 0;
  [...text].forEach((ch, i) => {
    const w = v.tiles ? size * 1.08 : g.measureText(ch).width, mid = x + w / 2;
    g.save(); g.translate(cx, cy);
    if (v.rotate) g.rotate(v.rotate);
    if (v.skew) g.transform(1, 0, -v.skew, 1, 0, 0);
    if (v.scaleY) g.scale(1, v.scaleY);
    if (R) { const a = mid / R; g.translate(Math.sin(a) * R, R - Math.cos(a) * R); g.rotate(a); g.translate(-w / 2, 0); }
    else g.translate(x, 0);
    if (v.jitter) { const j = Math.sin(i * 12.9898 + text.length) * v.jitter; g.translate(w / 2, 0); g.rotate(j); g.translate(-w / 2, j * size * .6); }
    paint(ch, w, i); g.restore(); x += w + tr;
  });
}

// Draws `text` (one or two lines) centred in the box, as large as fits.
export function drawLogo(g, text, box, voiceName, opts = {}) {
  const v = { ...(VOICES[voiceName] || VOICES.fire), ...opts };
  const str = v.lower ? text.replace(/\b(\w)(\w*)/g, (m, a, b) => a.toUpperCase() + b.toLowerCase()) : text.toUpperCase();
  const words = str.split(' ');
  let lines = [str];
  if (words.length > 1 && str.length > (v.face === 'comp' ? 16 : 11)) { let best = 1, d = 1e9; for (let i = 1; i < words.length; i++) { const k = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (k < d) { d = k; best = i; } } lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')]; }
  const pad = 1.22, lh = v.face === 'script' ? 1.0 : .92;
  let size = Math.floor(box.h / (lines.length * lh * (v.arch ? 1.35 : 1.12)));
  while (size > 10 && Math.max(...lines.map(l => measure(g, l, v, size))) * pad + (v.skew || 0) * size > box.w) size -= 2;
  const cx = box.x + box.w / 2, capH = size * (v.face === 'script' ? .62 : .72) * (v.scaleY || 1);
  g.lineJoin = 'round'; g.miterLimit = 2;
  lines.forEach((line, li) => {
    const cy = box.y + box.h / 2 + (li - (lines.length - 1) / 2) * size * lh + capH / 2 - (v.arch ? size * .1 : 0);
    const pass = paint => eachGlyph(g, line, v, size, cx, cy, paint);
    const off = (dx, dy, paint) => { g.save(); g.translate(dx * size, dy * size); pass(paint); g.restore(); };
    const keyW = v.key ? v.key[1] * size * 2 : 0, conW = v.contour ? v.contour[1] * size * 2 : 0;
    if (v.tube) { // an illustrated neon tube: three strokes, widest first
      v.tube.forEach((c, i) => pass(ch => { g.lineWidth = size * [.12, .065, .022][i]; g.strokeStyle = c; g.strokeText(ch, 0, 0); })); return;
    }
    if (v.tiles) { // one bevelled block per letter
      pass((ch, w, i) => { const s = size * .98, c = v.tiles[i % v.tiles.length]; if (ch === ' ') return;
        g.fillStyle = '#000'; g.fillRect(-s * .03 + s * .06, -s * .86 + s * .06, s, s); g.fillStyle = c; g.fillRect(0, -s * .86, s, s);
        g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(0, -s * .86); g.lineTo(s, -s * .86); g.lineTo(s * .9, -s * .76); g.lineTo(s * .1, -s * .76); g.lineTo(s * .1, s * .04); g.lineTo(0, s * .14); g.fill();
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(s, s * .14); g.lineTo(s, -s * .86); g.lineTo(s * .9, -s * .76); g.lineTo(s * .9, s * .04); g.lineTo(s * .1, s * .04); g.lineTo(0, s * .14); g.fill();
        g.font = fontOf(v, size * .72); g.textAlign = 'center'; g.lineWidth = keyW * .5; g.strokeStyle = v.key[0]; g.strokeText(ch, s / 2, -s * .12); g.fillStyle = '#fff'; g.fillText(ch, s / 2, -s * .12); });
      return;
    }
    const outline = (c, wdt) => paint0 => { g.lineWidth = wdt; g.strokeStyle = c; g.strokeText(paint0, 0, 0); };
    if (v.extrude) for (let k = 14; k >= 1; k--) off(v.extrude[1] * k / 14, v.extrude[1] * k / 14, ch => { g.lineWidth = keyW + conW; g.strokeStyle = g.fillStyle = v.extrude[0]; g.strokeText(ch, 0, 0); g.fillText(ch, 0, 0); });
    if (v.shadow) off(v.shadow[1], v.shadow[2], ch => { g.lineWidth = keyW + conW; g.strokeStyle = g.fillStyle = v.shadow[0]; g.strokeText(ch, 0, 0); g.fillText(ch, 0, 0); });
    if (v.contour) pass(outline(v.contour[0], keyW + conW));
    if (v.key) pass(outline(v.key[0], keyW));
    pass((ch, w, i) => {
      g.fillStyle = Array.isArray(v.fill) && typeof v.fill[0] === 'string' ? v.fill[i % v.fill.length] : FILLS[v.fill] ? bands(g, -size * .74, size * .02, FILLS[v.fill]) : v.fill;
      g.fillText(ch, 0, 0);
      if (FILLS[v.fill]) { g.save(); g.beginPath(); g.rect(-size, -size, w + size * 2, size * .36); g.clip(); g.lineWidth = size * .012; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(ch, 0, size * .012); g.restore(); } // the thin top highlight
      if (v.inline) { g.lineWidth = v.inline[1] * size; g.strokeStyle = v.inline[0]; g.save(); g.scale(.94, .94); g.translate(w * .03, -size * .02); g.strokeText(ch, 0, 0); g.restore(); }
    });
  });
  return size;
}

// The fictional manufacturers. Every period cabinet carried its maker's house mark, the same
// one on the marquee corner, the apron and the title screen, and a line of legal small print.
export const MAKERS = [
  { name: 'QPM', full: 'QPM AMUSEMENTS INC.', city: 'CHICAGO, IL', draw(g, x, y, h) { const w = h * 2.1; g.save(); g.translate(x, y); g.fillStyle = '#c8141e'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); g.lineWidth = h * .06; g.strokeStyle = '#fff'; g.stroke(); g.font = `900 italic ${h * .6}px "Libre Franklin"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('QPM', w / 2, h * .54); g.restore(); return w; } },
  { name: 'TWELVE-15', full: 'TWELVE-15 ELECTRONICS CORP.', city: 'SUNNYVALE, CA', draw(g, x, y, h) { g.save(); g.translate(x, y); g.font = `${h * .5}px "Michroma"`; const w = g.measureText('TWELVE-15').width + h * .5; g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e6fe0'; g.fillRect(0, 0, w, h * .12); g.fillRect(0, h * .88, w, h * .12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('TWELVE-15', w / 2, h * .53); g.restore(); return w; } },
  { name: 'MIDNITE', full: 'MIDNITE MFG. CO.', city: 'ELK GROVE, IL', draw(g, x, y, h) { g.save(); g.translate(x, y); g.font = `${h * .56}px "Alfa Slab One"`; const w = g.measureText('MIDNITE').width + h * .7; g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(h * .3, 0); g.lineTo(w, 0); g.lineTo(w - h * .3, h); g.lineTo(0, h); g.closePath(); g.fill(); g.lineWidth = h * .07; g.strokeStyle = '#0a0a0c'; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0a0a0c'; g.fillText('MIDNITE', w / 2, h * .56); g.restore(); return w; } },
];
export const legalLine = (maker, year) => `\u00a9 ${year} ${maker.full}  ALL RIGHTS RESERVED.  PRINTED IN U.S.A.`;
