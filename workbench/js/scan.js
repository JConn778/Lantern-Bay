// What a project's hologram is made of: the project itself. The bench opens the
// project's own page, out of sight, reads how its interface is actually laid out
// (every panel, button, line of text and picture, and how deeply each is nested),
// and keeps that as a plan. The hologram is that plan drawn in light, layer by layer.
// Nothing is drawn by hand per project and nothing is stored: each visit reads the
// app as it is that day.
const FONT = '"Chakra Petch", sans-serif';
const LAYERS = 4;

const colour = s => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return { l: 0, a: 0 }; const [r, g, b, a = 1] = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return { l: (0.3 * r + 0.59 * g + 0.11 * b) / 255, a }; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function toCanvas(src, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0, c.width, c.height);
  g.getImageData(0, 0, 1, 1); // throws here, not later, if the picture may not be read
  return c;
}

// read one document's layout into a plan
function capture(win, W, H, skip) {
  const doc = win.document, items = [], shots = [];
  let deepest = 0;
  const range = doc.createRange();
  const clip = r => { const x = Math.max(0, r.left), y = Math.max(0, r.top); return { x, y, w: Math.min(W, r.right) - x, h: Math.min(H, r.bottom) - y }; };
  const seen = r => r.width >= 3 && r.height >= 3 && r.bottom > 2 && r.top < H - 2 && r.right > 2 && r.left < W - 2;

  const visit = (el, d) => {
    if (items.length > 1500) return;
    const tag = el.tagName, cs = win.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05 || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return;
    const r = el.getBoundingClientRect(), vis = seen(r);
    let next = d;
    if (vis) {
      const b = clip(r), whole = b.w * b.h > W * H * 0.9;
      const media = tag === 'IMG' || tag === 'CANVAS' || tag === 'VIDEO' || tag === 'svg' || tag === 'PICTURE';
      if (media) {
        let pic = null;
        try {
          if (tag === 'IMG' && el.complete && el.naturalWidth > 8 && !skip.test(new URL(el.currentSrc || el.src, doc.baseURI).pathname)) pic = toCanvas(el, el.naturalWidth, el.naturalHeight, 900);
          else if (tag === 'CANVAS' && el.width > 8) pic = toCanvas(el, el.width, el.height, 900);
          else if (tag === 'VIDEO' && el.readyState >= 2) pic = toCanvas(el, el.videoWidth, el.videoHeight, 900);
        } catch { pic = null; }
        if (tag !== 'IMG' || pic) items.push({ t: pic ? 'img' : 'box', ...b, d, pic, r: 4, fill: 0.5 });
        if (pic && pic.width >= 320 && r.width * r.height > 26000 && pic.width / pic.height > 0.42 && pic.width / pic.height < 2.6) shots.push(pic);
        deepest = Math.max(deepest, d);
        return;
      }
      const bg = colour(cs.backgroundColor), edge = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' || parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== 'none';
      const control = /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(tag) && (bg.a > 0.04 || edge);
      if (!whole && (bg.a > 0.04 || edge || cs.boxShadow !== 'none' || control)) {
        items.push({ t: 'box', ...b, d, r: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, b.h / 2), fill: bg.a > 0.04 ? 0.35 + 0.65 * Math.abs(bg.l - 0.5) * 2 * bg.a : 0, control });
        deepest = Math.max(deepest, d);
        next = d + 1;
      }
    }
    if ((vis || r.width === 0 || r.height === 0) && tag !== 'SELECT') {
      const size = parseFloat(cs.fontSize);
      if (size >= 9) for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
        range.selectNodeContents(n);
        const rects = [...range.getClientRects()].filter(seen);
        if (!rects.length) continue;
        let words = n.nodeValue.trim().replace(/\s+/g, ' ');
        if (cs.textTransform === 'uppercase') words = words.toUpperCase();
        words = words.split(' ');
        const total = rects.reduce((s, q) => s + q.width, 0) || 1;
        let at = 0;
        rects.slice(0, 14).forEach((q, i) => {
          const take = i === rects.length - 1 ? words.length - at : Math.max(1, Math.round(words.length * q.width / total));
          const s = words.slice(at, at + take).join(' '); at += take;
          if (s) items.push({ t: 'text', ...clip(q), d: next, s, size, bold: +cs.fontWeight >= 600 });
        });
        deepest = Math.max(deepest, next);
      }
      if (/^(INPUT|TEXTAREA)$/.test(tag) && vis && (el.value || el.placeholder)) items.push({ t: 'text', ...clip(r), x: Math.max(0, r.left) + 8, d: next, s: String(el.value || el.placeholder).slice(0, 60), size: Math.min(size, 16), bold: false });
    }
    for (const c of el.children) visit(c, next);
  };
  if (doc.body) visit(doc.body, 0);
  // squeeze however deep the page nests into the hologram's few layers
  const span = Math.max(1, deepest);
  for (const it of items) it.layer = Math.min(LAYERS - 1, Math.round(it.d / span * (LAYERS - 1)));
  return { w: W, h: H, items, shots: shots.sort((a, b) => b.width * b.height - a.width * a.height).slice(0, 5), real: true };
}

// Nothing a project does while it is being read may be heard: the bench has one sound
// system, and it is the stereo. This takes the speakers away from a page: sound made in
// code is never connected to them, every player in the page is held muted (whatever the
// page sets), and nothing is spoken. The page is not told; to it, all of that worked.
function silence(win) {
  if (!win || win.__benchQuiet) return;
  try {
    win.__benchQuiet = true;
    const node = win.AudioNode && win.AudioNode.prototype;
    if (node) {
      const connect = node.connect;
      node.connect = function (to, ...rest) { return to instanceof win.AudioDestinationNode ? to : connect.call(this, to, ...rest); };
    }
    const media = win.HTMLMediaElement.prototype, was = Object.getOwnPropertyDescriptor(media, 'muted'), said = new win.WeakMap();
    const hold = m => { try { was.set.call(m, true); } catch {} };
    Object.defineProperty(media, 'muted', { configurable: true, enumerable: true, get() { return said.has(this) ? said.get(this) : false; }, set(v) { said.set(this, !!v); hold(this); } });
    const play = media.play;
    media.play = function () { hold(this); return play.call(this); };
    const Sound = win.Audio;
    win.Audio = function (...a) { const m = new Sound(...a); hold(m); return m; };
    win.Audio.prototype = Sound.prototype;
    const make = win.Document.prototype.createElement;
    win.Document.prototype.createElement = function (name, ...rest) { const e = make.call(this, name, ...rest); if (e instanceof win.HTMLMediaElement) hold(e); return e; };
    const sweep = () => { try { win.document.querySelectorAll('audio, video').forEach(hold); } catch {} };
    sweep();
    new win.MutationObserver(sweep).observe(win.document, { childList: true, subtree: true });
    for (const ev of ['play', 'playing', 'loadstart', 'canplay']) win.document.addEventListener(ev, e => { if (e.target instanceof win.HTMLMediaElement) hold(e.target); }, true);
    if (win.speechSynthesis) { win.SpeechSynthesis.prototype.speak = function () {}; try { win.speechSynthesis.cancel(); } catch {} }
  } catch (err) { console.warn('The Workbench: could not quiet a project', err); }
}

// open the project out of sight and read it. Resolves null if it can't be reached.
export async function scanProject(project, site) {
  const target = project.table?.scan ?? project.app ?? project.href;
  if (target == null || !project.href) return null;
  const phone = project.table?.view ? project.table.view === 'phone' : (project.tags || []).some(t => /phone/i.test(t));
  const [W, H] = phone ? [400, 780] : [1280, 800];
  const skip = new RegExp(project.table?.skip || '(^|/)(island|cover)[^/]*\\.(png|jpe?g|webp)$', 'i');
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1; frame.title = '';
  Object.assign(frame.style, { position: 'fixed', left: '-20000px', top: '0', width: W + 'px', height: H + 'px', border: '0', opacity: '0', pointerEvents: 'none' });
  frame.allow = "autoplay 'none'";                                             // and the browser is asked not to let it start sound either
  // the page is quieted the moment it exists, before its own code has run, and again if it moves to another page
  const quiet = () => { try { const w = frame.contentWindow; if (w && w.location.href !== 'about:blank') silence(w); } catch {} };
  const hush = setInterval(quiet, 0);
  frame.addEventListener('load', quiet);
  try {
    frame.src = new URL(target, site).href;
    document.body.append(frame);
    // ready when the page says so, or once its markup has been in for a while (a big video can hold 'load' back for ages)
    let since = 0;
    for (let t = 0; t < 12000; t += 150) {
      await sleep(150);
      let state = 'loading', here = false;
      try { state = frame.contentDocument.readyState; here = frame.contentWindow.location.href !== 'about:blank'; } catch { return null; }
      if (!here) continue;
      if (state === 'complete') break;
      if (state === 'interactive' && (since += 150) > 3500) break;
    }
    const win = frame.contentWindow;
    if (win.location.href === 'about:blank') return null;
    if (!win.location.pathname.includes('/projects/')) return null;           // sent away: this device has no pass
    silence(win);
    // let the app draw itself: either for as long as the project says, or until its page has stopped changing
    if (project.table?.settle != null) await sleep(project.table.settle);
    else await new Promise(res => {
      const t0 = performance.now(); let last = t0;
      const mo = new win.MutationObserver(() => { last = performance.now(); });
      mo.observe(win.document.documentElement, { childList: true, subtree: true, characterData: true });
      const iv = setInterval(() => { const now = performance.now(); if ((now - t0 > 1200 && now - last > 900) || now - t0 > 9000) { clearInterval(iv); mo.disconnect(); res(); } }, 150);
    });
    try { await Promise.race([win.document.fonts.ready, sleep(1500)]); } catch {}
    const plan = capture(win, W, H, skip);
    // the pictures a page shows of its app are often further down than the first screenful
    const have = new Set(), more = [];
    for (const im of win.document.images) {
      let path; try { path = new URL(im.currentSrc || im.src, win.document.baseURI); } catch { continue; }
      if (path.origin !== location.origin || skip.test(path.pathname) || have.has(path.href) || /\.svg$/i.test(path.pathname)) continue;
      have.add(path.href); more.push(path.href);
    }
    const pics = (await Promise.all(more.slice(0, 8).map(u => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = u; setTimeout(() => res(null), 5000); }))))
      .filter(i => i && i.naturalWidth >= 320 && i.naturalWidth / i.naturalHeight > 0.42 && i.naturalWidth / i.naturalHeight < 2.6)
      .map(i => { try { return toCanvas(i, i.naturalWidth, i.naturalHeight, 1100); } catch { return null; } }).filter(Boolean);
    if (pics.length) plan.shots = pics.slice(0, 5);
    // a page that is mostly pictures of the app (not the app itself) is drawn from the pictures
    if (plan.shots.length && plan.items.filter(i => i.t === 'box').length < 12) return picturePlan(plan.shots);
    return plan.items.length >= 3 ? plan : null;
  } catch (err) {
    console.warn('The Workbench: could not read', project.slug, err);
    return null;
  } finally { clearInterval(hush); frame.remove(); }
}

// a screenshot, taken apart by eye rather than by structure: the picture itself, the
// lines in it, and the brightest things in it, each on its own layer
function picturePlan(shots) {
  const pic = shots[0], w = pic.width, h = pic.height;
  const src = pic.getContext('2d').getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = (0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2]) / 255;
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const lines = mk(), brights = mk();
  const lg = lines.getContext('2d'), bg = brights.getContext('2d'), li = lg.createImageData(w, h), bi = bg.createImageData(w, h);
  let mean = 0; for (let i = 0; i < w * h; i += 7) mean += lum[i]; mean /= (w * h / 7);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = lum[i + 1] - lum[i - 1] + 0.5 * (lum[i + 1 - w] - lum[i - 1 - w] + lum[i + 1 + w] - lum[i - 1 + w]);
    const gy = lum[i + w] - lum[i - w] + 0.5 * (lum[i + w - 1] - lum[i - w - 1] + lum[i + w + 1] - lum[i - w + 1]);
    const e = Math.min(1, Math.hypot(gx, gy) * 3.2);
    li.data[i * 4] = 170; li.data[i * 4 + 1] = 232; li.data[i * 4 + 2] = 255; li.data[i * 4 + 3] = e > 0.16 ? e * 255 : 0;
    // whatever stands out from the page's own ground: light things on a dark app, dark things on a light one
    const pop = Math.max(0, Math.abs(lum[i] - mean) - 0.34) * 2.4;
    bi.data[i * 4] = 225; bi.data[i * 4 + 1] = 246; bi.data[i * 4 + 2] = 255; bi.data[i * 4 + 3] = Math.min(1, pop) * 120;
  }
  lg.putImageData(li, 0, 0); bg.putImageData(bi, 0, 0);
  const full = { x: 0, y: 0, w, h };
  return { w, h, real: true, shots, items: [{ t: 'img', ...full, layer: 1, pic, soft: true }, { t: 'raw', ...full, layer: 2, pic: lines }, { t: 'raw', ...full, layer: 3, pic: brights }] };
}

// until a project has been read (or if it can't be): a plan made from what the
// gallery says about it, so it still has something of its own on the bench
export function placeholder(project) {
  const phone = (project.tags || []).some(t => /phone/i.test(t));
  const [W, H] = phone ? [400, 780] : [1280, 800], m = phone ? 28 : 70;
  const items = [{ t: 'box', x: m, y: m, w: W - m * 2, h: H - m * 2, layer: 0, r: 10, fill: 0.2 }];
  const c = document.createElement('canvas').getContext('2d');
  const wrap = (text, size, x, y, w, layer, bold) => {
    c.font = `${bold ? 600 : 500} ${size}px ${FONT}`;
    let row = ''; const rows = [];
    for (const word of String(text).split(' ')) { if (c.measureText(row + ' ' + word).width > w && row) { rows.push(row); row = word; } else row = row ? row + ' ' + word : word; }
    rows.push(row);
    rows.slice(0, 9).forEach((s, i) => items.push({ t: 'text', x, y: y + i * size * 1.3, w, h: size * 1.2, layer, s, size, bold }));
    return y + Math.min(9, rows.length) * size * 1.3;
  };
  let y = wrap(project.title, phone ? 40 : 76, m * 1.6, m * 1.9, W - m * 3.2, 3, true) + (phone ? 14 : 26);
  let x = m * 1.6;
  for (const tag of project.tags || []) {
    c.font = `500 ${phone ? 17 : 24}px ${FONT}`;
    const w = c.measureText(tag).width + 28;
    if (x + w > W - m * 1.6) { x = m * 1.6; y += phone ? 40 : 54; }
    items.push({ t: 'box', x, y, w, h: phone ? 30 : 40, layer: 1, r: 6, fill: 0.5, control: true }, { t: 'text', x: x + 14, y: y + (phone ? 6 : 8), w: w - 28, h: 24, layer: 2, s: tag, size: phone ? 17 : 24, bold: false });
    x += w + 12;
  }
  wrap(project.blurb || '', phone ? 19 : 28, m * 1.6, y + (phone ? 60 : 84), W - m * 3.2, 2, false);
  return { w: W, h: H, items, shots: [], real: false };
}

// ---------- a plan, drawn as light ----------
function rounded(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }

// one canvas per layer; px is the width to draw at
export function drawLayers(plan, px) {
  const k = px / plan.w, out = [];
  for (let L = 0; L < LAYERS; L++) {
    const c = document.createElement('canvas'); c.width = Math.round(px); c.height = Math.round(plan.h * k);
    const g = c.getContext('2d');
    if (L === 0) { // the back layer carries the outline of the screen itself
      g.strokeStyle = 'rgba(110, 210, 255, 0.5)'; g.lineWidth = Math.max(1, 2 * k); rounded(g, 1, 1, c.width - 2, c.height - 2, 14 * k); g.stroke();
      g.fillStyle = 'rgba(40, 140, 220, 0.14)'; g.fill();
    }
    for (const it of plan.items) {
      if (it.layer !== L) continue;
      const x = it.x * k, y = it.y * k, w = it.w * k, h = it.h * k;
      if (it.t === 'box') {
        rounded(g, x + 0.5, y + 0.5, Math.max(1, w - 1), Math.max(1, h - 1), (it.r || 0) * k);
        if (it.fill) { g.fillStyle = `rgba(60, 170, 255, ${(it.control ? 0.34 : 0.15) * it.fill})`; g.fill(); }
        g.strokeStyle = it.control ? 'rgba(190, 238, 255, 0.95)' : 'rgba(120, 215, 255, 0.7)'; g.lineWidth = Math.max(1, 1.6 * k); g.stroke();
      } else if (it.t === 'raw') {
        g.drawImage(it.pic, x, y, w, h);
      } else if (it.t === 'img') {
        g.save(); rounded(g, x, y, w, h, 4 * k); g.clip();
        g.globalAlpha = it.soft ? 0.42 : 0.9; g.drawImage(it.pic, x, y, w, h);
        g.globalAlpha = 1; g.globalCompositeOperation = 'color'; g.fillStyle = '#35b4ff'; g.fillRect(x, y, w, h); // its own light and dark, in the bench's one colour
        g.globalCompositeOperation = 'source-over';
        g.restore();
        g.strokeStyle = 'rgba(170, 232, 255, 0.8)'; g.lineWidth = Math.max(1, 1.3 * k); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      } else {
        const size = Math.max(5, it.size * k);
        g.font = `${it.bold ? 600 : 500} ${size}px ${FONT}`; g.textBaseline = 'middle';
        g.fillStyle = it.bold ? 'rgba(240, 251, 255, 1)' : 'rgba(205, 241, 255, 0.96)';
        if (size < 5.6) g.fillRect(x, y + h * 0.4, Math.max(2, w), Math.max(1, h * 0.22)); // too small to read: a bar where the line is
        else g.fillText(it.s, x, y + h / 2, Math.max(4, w));
      }
    }
    out.push(c);
  }
  return out;
}

// every layer in one picture, and crops of it: what the floating screens show when a
// project's page has no pictures of its own
export function drawFlat(plan, px, crop = [0, 0, 1, 1]) {
  const layers = drawLayers(plan, px / crop[2]);
  const c = document.createElement('canvas'); c.width = Math.round(px); c.height = Math.round(layers[0].height * crop[3]);
  const g = c.getContext('2d');
  g.fillStyle = '#02101c'; g.fillRect(0, 0, c.width, c.height);
  for (const l of layers) g.drawImage(l, -crop[0] * l.width, -crop[1] * l.height);
  return c;
}

export { LAYERS };
