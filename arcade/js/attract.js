// The attract loop: what a cabinet's screen plays while it waits for a coin.
// Three acts on repeat: the title card, a demo reel of the real app (screens captured
// when the site was built), and how to play (the project's own blurb and tags).
import { FONT, drawPattern, drawIcon, seeded, wrapLines, makeCanvas } from './art.js';

const ACTS = [['title', 6], ['demo', 12], ['howto', 8]];

export class Attract {
  constructor(project, preset) {
    this.p = project; this.s = preset;
    this.w = preset.vertical ? 288 : 384; this.h = preset.vertical ? 384 : 288;
    this.canvas = makeCanvas(this.w, this.h);
    this.g = this.canvas.getContext('2d');
    this.frames = []; this.offset = seeded(project.slug + 'att')() * 20;
    this.bg = makeCanvas(this.w, this.h);
    drawPattern(this.bg.getContext('2d'), preset.pattern, this.w, this.h, preset.colors, seeded(preset.seed + 'screen'));
    this.coin = 0; this.credits = 0;
  }
  addFrame(img) { this.frames.push(img); }
  insertCoin(t) { this.coin = t; this.credits++; }

  draw(t, still) {
    const { g, w, h, s, p } = this, px = FONT.pixel;
    g.imageSmoothingEnabled = false;
    const acts = this.frames.length ? ACTS : [ACTS[0], ACTS[2]];
    const total = acts.reduce((a, b) => a + b[1], 0);
    let tt = still ? 0 : (t + this.offset) % total, act = acts[0][0], at = 0;
    for (const [name, len] of acts) { if (tt < len) { act = name; at = tt; break; } tt -= len; }
    const title = (s.marquee || p.title).toUpperCase();
    const blink = still || Math.floor(t * 2) % 2 === 0;
    const text = (str, x, y, size, col, align = 'center', shadow = '#000') => { g.font = `${size}px ${px}`; g.textAlign = align; g.textBaseline = 'middle'; if (shadow) { g.fillStyle = shadow; g.fillText(str, x + Math.max(1, size / 8), y + Math.max(1, size / 8)); } g.fillStyle = col; g.fillText(str, x, y); };

    if (act === 'title') {
      g.drawImage(this.bg, 0, 0); g.fillStyle = 'rgba(4,2,14,.55)'; g.fillRect(0, 0, w, h);
      // stars streaming past
      const r = seeded(p.slug + 'stars'); g.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) { const x = r() * w, sp = 10 + r() * 50, y = (r() * h + t * sp) % h; g.fillRect(x | 0, y | 0, sp > 40 ? 2 : 1, sp > 40 ? 2 : 1); }
      const bob = still ? 0 : Math.sin(t * 2.2) * 4, drop = Math.min(1, at / .7);
      drawIcon(g, s.motif, w / 2, h * .3 + bob - (1 - drop) * h * .5, h * .15, s.colors[1], '#000', s.letter);
      g.font = `20px ${px}`; let size = 20; const lines = wrapLines(g, title, w - 30);
      while (size > 10 && lines.some(l => { g.font = `${size}px ${px}`; return g.measureText(l).width > w - 24; })) size -= 2;
      lines.slice(0, 3).forEach((l, i) => {
        const y = h * .56 + i * (size + 8), hue = still ? 50 : (t * 90 + i * 40) % 360;
        text(l, w / 2, y, size, `hsl(${hue} 100% 62%)`, 'center', s.colors[1]);
      });
      text((p.tags || []).slice(0, 2).join('  ').toUpperCase().slice(0, 34), w / 2, h * .56 + Math.min(3, lines.length) * (size + 8) + 4, 7, '#fff');
    } else if (act === 'demo') {
      const per = 12 / Math.min(this.frames.length, 4), i = Math.floor(at / per) % this.frames.length, img = this.frames[i], k = (at % per) / per;
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true;
      // slow push in on each screen, as if someone were playing
      const sc = Math.max(w / img.width, h / img.height) * (1 + k * .08), dw = img.width * sc, dh = img.height * sc;
      g.drawImage(img, (w - dw) / 2, (h - dh) * (.5 - (i % 2 ? -1 : 1) * k * .25 + .0), dw, dh);
      g.imageSmoothingEnabled = false;
      if (k < .08) { g.fillStyle = `rgba(255,255,255,${1 - k / .08})`; g.fillRect(0, 0, w, h); }
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, w, 18);
      text(title.slice(0, 22), 6, 10, 8, s.colors[2] === '#111111' ? '#fff' : s.colors[2], 'left'); if (blink) text('DEMO', w - 6, 10, 8, '#ff2a3c', 'right');
    } else {
      g.fillStyle = '#05030f'; g.fillRect(0, 0, w, h);
      g.strokeStyle = s.colors[1]; g.lineWidth = 2; g.strokeRect(6.5, 6.5, w - 13, h - 13);
      text('HOW TO PLAY', w / 2, 28, 14, s.colors[1] === '#111111' ? '#fff' : s.colors[1]);
      g.font = `10px ${px}`; const lines = wrapLines(g, (p.blurb || '').toUpperCase(), w - 32), n = Math.floor(at * 42); let used = 0;
      const maxLines = Math.floor((h - 116) / 16);
      lines.slice(0, maxLines).forEach((l, i) => { const show = l.slice(0, Math.max(0, n - used)); used += l.length; if (show) text(show, 16, 52 + i * 16, 10, '#e8f1ff', 'left', null); });
      (p.tags || []).slice(0, 3).forEach((tag, i) => text('* ' + tag.toUpperCase().slice(0, 26), 16, h - 64 + i * 13, 8, ['#f7f01c', '#19e3ff', '#4dff6a'][i], 'left', null));
    }
    // the line every cabinet shares
    g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, h - 22, w, 22);
    const fresh = t - this.coin < 2.5 && this.coin;
    if (fresh) text('GOOD LUCK!', w / 2, h - 10, 9, '#4dff6a');
    else if (blink) text(Math.floor(t / 4) % 2 ? 'PRESS START' : 'INSERT COIN', w / 2, h - 10, 9, '#fff');
    text('CREDIT ' + String(this.credits).padStart(2, '0'), w - 5, h - 10, 6, '#f7f01c', 'right', null);
  }
}
