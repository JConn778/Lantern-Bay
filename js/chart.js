// The Tide log: the keeper's chart of the bay, north up. The land, the shallows and
// every island's outline are drawn from the same height field that builds the 3D
// bay, and every mark is placed from the same numbers, so the chart cannot drift
// from the place. Island names are printed; the keeper's own notes are in pencil
// beside the few islands whose names do not say what they are.
//
//   const chart = makeChart(el, { isles, spare, houses, heading });
//   chart.prepare()   samples the height field a little at a time, ahead of need
//   chart.open()      draws it for the size it has now; call again after a resize
import { height, LANTERN, SIGN, APPROACH, RAMP } from './terrain.js';
import { BUOYS, JETTY_X } from './life.js';

const X0 = -222, Z0 = -222, SPAN = 272; // the square of the world the chart shows: the bay and its mouth
const STEP = 0.5, N = SPAN / STEP + 1;  // the height field is sampled every half unit
const LAND = [223, 211, 173], HILL = [203, 189, 146], SEA = [203, 214, 205], SHOAL = [176, 201, 201], INK = [20, 35, 74];
const NS = 'http://www.w3.org/2000/svg', HAND = '16px Mynerve';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function makeChart(el, { isles, spare = [], houses = [], heading }) {
  const sheet = el.querySelector('.chart-sheet'), canvas = el.querySelector('.chart-land'), ink = el.querySelector('.chart-ink'), marks = el.querySelector('.chart-marks');
  const title = el.querySelector('.chart-title');
  let field = null, rows = 0, drawn = 0;

  // ---- the height field, sampled once ----
  function sampleRows(until) {
    field ||= new Float32Array(N * N);
    for (; rows < N && performance.now() < until; rows++) for (let x = 0, i = rows * N, z = Z0 + rows * STEP; x < N; x++) field[i++] = height(X0 + x * STEP, z);
    return rows >= N;
  }
  function prepare() {
    const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
    const more = () => { if (!sampleRows(performance.now() + 8)) idle(more); };
    idle(more);
    document.fonts?.load(HAND); // the keeper's handwriting, so the first unrolling measures the real letters
  }

  // ---- land, shallows and contour lines, shaded a pixel at a time ----
  function drawLand(size) {
    sampleRows(Infinity);
    const P = Math.round(size * Math.min(2, window.devicePixelRatio || 1)), k = (N - 1) / P, w = P / size;
    canvas.width = canvas.height = P;
    const h = new Float32Array(P * P);
    for (let y = 0; y < P; y++) {
      const fz = (y + 0.5) * k, z0 = Math.min(N - 2, fz | 0), tz = fz - z0;
      for (let x = 0; x < P; x++) {
        const fx = (x + 0.5) * k, x0 = Math.min(N - 2, fx | 0), tx = fx - x0, i = z0 * N + x0;
        h[y * P + x] = (field[i] * (1 - tx) + field[i + 1] * tx) * (1 - tz) + (field[i + N] * (1 - tx) + field[i + N + 1] * tx) * tz;
      }
    }
    const ctx = canvas.getContext('2d'), img = ctx.createImageData(P, P), d = img.data;
    // how strongly a line at height `at` marks this pixel: its distance from the line, in pixels, against a width
    const line = (v, g, at, w0, w1) => 1 - smooth(w0 * w, w1 * w, Math.abs(v - at) / g);
    for (let y = 0, i = 0; y < P; y++) {
      for (let x = 0; x < P; x++, i++) {
        const v = h[i], g = Math.hypot(h[x < P - 1 ? i + 1 : i - 1] - v, h[y < P - 1 ? i + P : i - P] - v) + 1e-5;
        // land is the bare paper, darkening as it climbs; the sea is a pale wash, deeper in colour over the shallows
        let r, gr, b, t;
        if (v > 0) { t = Math.min(1, v / 16); r = LAND[0] + (HILL[0] - LAND[0]) * t; gr = LAND[1] + (HILL[1] - LAND[1]) * t; b = LAND[2] + (HILL[2] - LAND[2]) * t; }
        else { t = smooth(-2.9, -0.2, v); r = SEA[0] + (SHOAL[0] - SEA[0]) * t; gr = SEA[1] + (SHOAL[1] - SEA[1]) * t; b = SEA[2] + (SHOAL[2] - SEA[2]) * t; }
        let a = line(v, g, 0, 0.55, 1.3) * 0.86;                                               // the shore
        if (v < 0) a = Math.max(a, Math.max(line(v, g, -1.3, 0.15, 0.8), line(v, g, -2.5, 0.15, 0.8)) * 0.26); // depth lines hugging it
        else if (v > 1.5) a = Math.max(a, line(v, g, 3 * Math.round(v / 3), 0.15, 0.8) * 0.2);                  // the hills, every three units up
        let n = (x * 374761393 + y * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0;
        const grain = ((n >>> 16) & 255) / 255 * 5 - 2.5;                                      // paper tooth
        const p = i * 4;
        d[p] = r + (INK[0] - r) * a + grain; d[p + 1] = gr + (INK[1] - gr) * a + grain; d[p + 2] = b + (INK[2] - b) * a + grain; d[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // ---- everything inked over it ----
  const boxOf = (x, y, w, h) => ({ x0: x, y0: y, x1: x + w, y1: y + h });
  const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const svg = (tag, attrs, parent = ink) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };

  function layout(size) {
    const s = size / SPAN, X = x => (x - X0) * s, Y = z => (z - Z0) * s;
    ink.setAttribute('viewBox', `0 0 ${size} ${size}`);
    ink.replaceChildren();
    marks.replaceChildren();
    const taken = [], soft = []; // boxes nothing else may be written over, and ones better left clear
    const tr = title.getBoundingClientRect(), sr = sheet.getBoundingClientRect();
    taken.push(boxOf(tr.left - sr.left - 6, tr.top - sr.top - 6, tr.width + 12, tr.height + 12));

    // the lantern's light, over the part of the bay the keeper is looking at
    const L = { x: X(LANTERN.x), y: Y(LANTERN.z) }, look = heading?.();
    if (look) {
      const R = 170 * s, a0 = look.yaw - look.half, a1 = look.yaw + look.half, at = a => `${(L.x + Math.sin(a) * R).toFixed(1)} ${(L.y - Math.cos(a) * R).toFixed(1)}`;
      const defs = svg('defs', {}), grad = svg('radialGradient', { id: 'chart-beam', gradientUnits: 'userSpaceOnUse', cx: L.x, cy: L.y, r: R }, defs);
      svg('stop', { offset: 0, 'stop-color': '#ffc27a', 'stop-opacity': 0.5 }, grad); svg('stop', { offset: 1, 'stop-color': '#ffb562', 'stop-opacity': 0 }, grad);
      svg('path', { d: `M${L.x} ${L.y} L${at(a0)} A${R} ${R} 0 0 1 ${at(a1)} Z`, fill: 'url(#chart-beam)' });
    }

    // the way in, the channel buoys, the jetty and the houses
    const way = APPROACH.map(([x, z]) => [X(x), Y(z)]);
    let d = `M${way[0][0].toFixed(1)} ${way[0][1].toFixed(1)}`;
    for (let i = 1; i < way.length - 1; i++) d += ` Q${way[i][0].toFixed(1)} ${way[i][1].toFixed(1)} ${((way[i][0] + way[i + 1][0]) / 2).toFixed(1)} ${((way[i][1] + way[i + 1][1]) / 2).toFixed(1)}`;
    svg('path', { d: d + ` L${way.at(-1)[0].toFixed(1)} ${way.at(-1)[1].toFixed(1)}`, class: 'chart-way' });
    for (let i = 1; i < way.length; i++) for (let j = 0; j < 6; j++) { const x = way[i - 1][0] + (way[i][0] - way[i - 1][0]) * j / 6, y = way[i - 1][1] + (way[i][1] - way[i - 1][1]) * j / 6; soft.push(boxOf(x - 3, y - 3, 6, 6)); }
    for (const [x, z, side] of BUOYS) svg('circle', { cx: X(x), cy: Y(z), r: 2.4 * size / 752, class: side ? 'chart-buoy is-green' : 'chart-buoy' });
    let shore = 32; while (shore > 5 && height(JETTY_X, shore) > 0.05) shore -= 0.25;
    svg('line', { x1: X(JETTY_X), y1: Y(shore + 1.6), x2: X(JETTY_X), y2: Y(shore - 9), class: 'chart-jetty' });
    // the jump ramp at the end of the way in
    const rx = r => X(Math.sin(RAMP.a) * r), ry = r => Y(-Math.cos(RAMP.a) * r);
    svg('line', { x1: rx(RAMP.r0), y1: ry(RAMP.r0), x2: rx(RAMP.r1), y2: ry(RAMP.r1), class: 'chart-jetty chart-ramp' });
    for (let j = 0; j <= 6; j++) { const r = RAMP.r0 + (RAMP.r1 - RAMP.r0) * j / 6; taken.push(boxOf(rx(r) - 9, ry(r) - 9, 18, 18)); }
    const hs = Math.max(1.6, 0.9 * s);
    for (const h of houses) svg('rect', { x: X(h.x) - hs / 2, y: Y(h.z) - hs / 2, width: hs, height: hs, class: 'chart-house' });

    // LANTERN BAY, lettered along the east shore where the letters stand
    const p0 = [X(SIGN.x + Math.cos(SIGN.a0) * SIGN.r), Y(SIGN.z + Math.sin(SIGN.a0) * SIGN.r)], p1 = [X(SIGN.x + Math.cos(SIGN.a1) * SIGN.r), Y(SIGN.z + Math.sin(SIGN.a1) * SIGN.r)];
    svg('path', { id: 'chart-sign-line', d: `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${(SIGN.r * s).toFixed(1)} ${(SIGN.r * s).toFixed(1)} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`, fill: 'none' });
    const word = svg('text', { class: 'chart-sign', 'font-size': (10 * s).toFixed(1), 'aria-hidden': 'true' });
    svg('textPath', { href: '#chart-sign-line', textLength: ((SIGN.a1 - SIGN.a0) * SIGN.r * s).toFixed(1), lengthAdjust: 'spacing' }, word).textContent = 'LANTERN BAY';
    for (let i = 0; i <= 6; i++) { const a = SIGN.a0 + (SIGN.a1 - SIGN.a0) * i / 6; taken.push(boxOf(X(SIGN.x + Math.cos(a) * SIGN.r) - 4, Y(SIGN.z + Math.sin(a) * SIGN.r) - 8 * s, 12 * s, 16 * s)); }

    // north
    const C = { x: X(2), y: Y(-197) }, cr = 20 * size / 752;
    const rose = svg('g', { class: 'chart-rose', transform: `translate(${C.x.toFixed(1)} ${C.y.toFixed(1)})`, 'aria-hidden': 'true' });
    svg('circle', { r: cr }, rose);
    svg('path', { d: `M0 ${-cr - 7} L${cr * 0.22} 0 L0 ${cr + 3} L${-cr * 0.22} 0 Z`, class: 'chart-rose-needle' }, rose);
    svg('path', { d: `M0 ${-cr - 7} L${cr * 0.22} 0 L${-cr * 0.22} 0 Z`, class: 'chart-rose-north' }, rose);
    svg('text', { y: -cr - 11, 'text-anchor': 'middle', 'font-size': (15 * size / 752).toFixed(1) }, rose).textContent = 'N';
    taken.push(boxOf(C.x - cr - 4, C.y - cr - 28, cr * 2 + 8, cr * 2 + 36));

    // the lantern itself
    svg('circle', { cx: L.x, cy: L.y, r: 6.5 * size / 752, class: 'chart-lantern' });
    svg('circle', { cx: L.x, cy: L.y, r: 2.2 * size / 752, class: 'chart-flame' });
    taken.push(boxOf(L.x - 9, L.y - 9, 18, 18));

    // ---- islands: an outline to press, a printed name, and sometimes a pencilled note ----
    const places = [
      ...isles.map(o => ({ ...o, cx: X(o.x), cy: Y(o.z), R: (o.r + 1.6) * s })),
      ...spare.map(o => ({ cx: X(o.x), cy: Y(o.z), R: (o.r + 1.6) * s, note: 'nothing here yet.' })),
      { cx: L.x, cy: L.y, R: 8, note: 'you are here', mark: true },
      { cx: way[1][0] + 4, cy: way[1][1], R: 2, note: 'the way in', mark: true },
    ];
    for (const p of places) if (!p.mark) taken.push(boxOf(p.cx - p.R, p.cy - p.R, p.R * 2, p.R * 2));
    const edge = b => (b.x0 < 20 || b.y0 < 10 || b.x1 > size - 20 || b.y1 > size - 10) ? 1e6 : 0; // the rolls cover the sheet's side edges
    const crowd = b => taken.reduce((sum, t) => sum + overlap(b, t), 0) + soft.reduce((sum, t) => sum + overlap(b, t), 0) * 0.25;
    // how much of a pencil stroke from (x0, y0) to (x1, y1) would run over something written
    const crossed = (x0, y0, x1, y1) => { let n = 0; for (let i = 1; i < 8; i++) { const x = x0 + (x1 - x0) * i / 8, y = y0 + (y1 - y0) * i / 8; if (taken.some(t => x > t.x0 && x < t.x1 && y > t.y0 && y < t.y1)) n++; } return n; };

    for (const p of places) {
      if (!p.slug) continue;
      const a = document.createElement('a');
      a.className = 'isle'; a.href = '#' + p.slug; a.dataset.slug = p.slug;
      a.style.cssText = `left:${p.cx.toFixed(1)}px;top:${p.cy.toFixed(1)}px;--r:${p.R.toFixed(1)}px`;
      a.innerHTML = `<i class="isle-spot"></i><span class="isle-tag"><b>${esc(p.name)}</b>${p.note ? `<em class="isle-note">${esc(p.note)}</em>` : ''}<time datetime="${esc(p.date)}">${day(p.date)}</time></span>`;
      marks.append(a);
      p.el = a; p.tag = a.querySelector('.isle-tag');
    }
    // Names first. A note the keeper has pencilled under a name travels with it, so there is
    // never a doubt whose it is. The islands with the most to fit and the least room choose first.
    const isLand = (x, y) => height(X0 + x / s, Z0 + y / s) > 0;
    const u = size / 752, named = places.filter(p => p.slug);
    named.forEach((p, i) => {
      p.w = p.tag.offsetWidth; p.h = p.tag.offsetHeight;
      p.near = named.reduce((sum, q) => sum + (q !== p && Math.hypot(q.cx - p.cx, q.cy - p.cy) < 48 * s ? 1 : 0), 0) + (p.note ? 3 : 0);
      const pencil = p.tag.querySelector('.isle-note'); if (pencil) pencil.style.rotate = `${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg`;
    });
    // how far a box stands off an island's shore
    const off = (b, q) => Math.hypot(Math.max(b.x0 - q.cx, 0, q.cx - b.x1), Math.max(b.y0 - q.cy, 0, q.cy - b.y1)) - q.R;
    const isles_ = places.filter(q => !q.mark), pad = 8 * u;
    const options = p => {
      const R = p.R, q = R * 0.72, list = [];
      for (const wide of p.note ? [0, 1] : [0]) {
        p.tag.classList.toggle('is-wide', !!wide);
        const w = p.tag.offsetWidth, h = p.tag.offsetHeight;
        for (const out of [3, 10, 20]) {
          const g = out * u, far = (out - 3) * 4;
          for (const [side, dx, dy, bias] of [['below', -w / 2, R + g, 0], ['right', R + g + 2, -h / 2, 20], ['left', -R - g - 2 - w, -h / 2, 20], ['above', -w / 2, -R - g - h, 50],
            ['right', q + g, q, 60], ['left', -q - g - w, q, 60], ['right', q + g, -q - h, 80], ['left', -q - g - w, -q - h, 80]]) {
            const b = boxOf(p.cx + dx, p.cy + dy, w, h), own = off(b, p);
            let stray = 0; // lettering that stands nearer a neighbour reads as the neighbour's
            for (const o of isles_) if (o !== p) stray = Math.max(stray, own + 5 * u - off(b, o));
            const land = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].filter(([x, y]) => isLand(x, y)).length; // and across a shoreline it is harder to read
            list.push({ side, dx, dy, b, wide, fixed: edge(b) + bias + far + (stray > 0 ? 260 + stray * 14 : 0) + (land % 4 ? 70 : 0) });
          }
        }
      }
      return list;
    };
    const order = [...named].sort((a, b) => b.near - a.near);
    order.forEach(p => { p.options = options(p); p.best = null; });
    // each island takes the best place left; then every one gets two more turns to move, now that it can see the rest
    for (let pass = 0; pass < 3; pass++) for (const p of order) {
      const rest = order.filter(o => o !== p && o.best).map(o => o.best.b);
      let best = null;
      for (const c of p.options) {
        const wideB = { x0: c.b.x0 - pad, y0: c.b.y0 - pad, x1: c.b.x1 + pad, y1: c.b.y1 + pad };
        const cost = c.fixed + crowd(c.b) * 3 + rest.reduce((sum, t) => sum + overlap(wideB, t), 0) * 3;
        if (!best || cost < best.cost) best = { ...c, cost };
      }
      p.best = best;
    }
    for (const p of order) {
      p.tag.classList.toggle('is-wide', !!p.best.wide);
      p.tag.style.cssText = `left:${p.best.dx.toFixed(1)}px;top:${p.best.dy.toFixed(1)}px`;
      p.el.dataset.side = p.best.side;
      taken.push(p.best.b);
    }
    // then the keeper's loose remarks, each in the nearest clear patch, tied to its place by a pencil stroke
    const others = places.filter(q => !q.mark);
    let k = 0;
    for (const p of places.filter(q => q.note && !q.slug)) {
      const n = document.createElement('p');
      n.className = 'chart-note'; n.textContent = p.note;
      n.style.rotate = `${[-3, 2, -1.5, 3, -2.5, 1.5][k++ % 6]}deg`;
      marks.append(n);
      const w = n.offsetWidth, h = n.offsetHeight;
      let best = null;
      for (const g of [8, 18, 30, 44, 60, 80, 104]) for (let i = 0; i < 24; i++) {
        const gap = g * size / 752;
        const a = i * Math.PI / 12, ux = Math.cos(a), uy = Math.sin(a), reach = p.R + gap + Math.abs(ux) * w / 2 + Math.abs(uy) * h / 2;
        const b = boxOf(p.cx + ux * reach - w / 2 - 3, p.cy + uy * reach - h / 2 - 2, w + 6, h + 4);
        const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2, own = Math.hypot(mx - p.cx, my - p.cy) - p.R;
        let stray = 0; // a note that sits closer to someone else's island reads as theirs
        for (const q of others) if (q !== p) stray = Math.max(stray, own + 6 - (Math.hypot(mx - q.cx, my - q.cy) - q.R));
        const land = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1], [mx, my], [mx, b.y0], [mx, b.y1]].filter(([x, y]) => isLand(x, y)).length; // written across a shoreline is hard to read
        const cost = crowd(b) * 12 + edge(b) + g * 7 + (stray > 0 ? 500 + stray * 12 : 0) + (land % 7 ? 600 : 0)
          + crossed(p.cx + ux * (p.R + 3), p.cy + uy * (p.R + 3), p.cx + ux * (p.R + gap - 2), p.cy + uy * (p.R + gap - 2)) * 300;
        if (!best || cost < best.cost) best = { b, cost, ux, uy, gap };
      }
      n.style.left = `${(best.b.x0 + 3).toFixed(1)}px`; n.style.top = `${(best.b.y0 + 2).toFixed(1)}px`;
      taken.push(best.b);
      const { ux, uy, gap } = best, from = p.R + 2.5, to = p.R + gap - 2;
      if (to - from > 3) {
        const bow = (k % 2 ? 1 : -1) * Math.min(7, (to - from) * 0.22), mx = p.cx + ux * (from + to) / 2 - uy * bow, my = p.cy + uy * (from + to) / 2 + ux * bow;
        svg('path', { d: `M${(p.cx + ux * to).toFixed(1)} ${(p.cy + uy * to).toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${(p.cx + ux * from).toFixed(1)} ${(p.cy + uy * from).toFixed(1)}`, class: 'chart-tie' });
      }
    }
  }

  return {
    prepare,
    open() {
      const size = Math.round(sheet.clientWidth);
      if (!size) return;
      if (size !== drawn) { drawLand(size); drawn = size; }
      layout(size);
      // set again once the handwriting has arrived, if it was opened before that
      if (document.fonts && !document.fonts.check(HAND)) document.fonts.load(HAND).then(() => { if (drawn === size && sheet.clientWidth) layout(size); }, () => {});
    },
  };
}
