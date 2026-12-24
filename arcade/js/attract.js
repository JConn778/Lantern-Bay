// The attract loop: what a cabinet's screen plays while it waits for a coin, run the way
// the machines ran it. Title with the maker's legal lines, a demo (screens captured from the
// real app when the site was built), the high-score table, a tips page, and round again,
// with the credit counter fixed in one corner throughout. Each maker's board has its own
// resolution, drawn at that size and stretched to the 4:3 tube, as on the real hardware.
import { makeCanvas, seeded, wrapLines } from './art.js';
import { drawLogo, MAKERS } from './logo.js';
import { tileText } from './tilefont.js';
import { DEMOS } from './demos.js';

const BOARDS = [[400, 254], [384, 224], [320, 224]]; // per maker
const ACTS = [['title', 9], ['demo', 14], ['scores', 5], ['tips', 6]];

export class Attract {
  constructor(project, preset) {
    this.p = project; this.s = preset; this.maker = MAKERS[preset.maker % 3];
    const [bw, bh] = BOARDS[preset.maker % 3];
    this.w = preset.vertical ? 224 : bw; this.h = preset.vertical ? 288 : bh;
    this.canvas = makeCanvas(this.w, this.h); this.g = this.canvas.getContext('2d');
    this.frames = []; this.art = null; this.logo = null;
    const r = seeded(project.slug + 'att'); this.offset = r() * 30; this.play = DEMOS[preset.play]; const inks = [['#3a1ab0', '#5a2ae0', '#ff4a9a', '#ffe23a'], ['#0070a8', '#0098d8', '#3affe0', '#ff8a1a'], ['#8a1a70', '#b8248e', '#ffd21a', '#2ae0ff'], ['#127a34', '#1ca048', '#ffe23a', '#ff4a4a'], ['#a83a08', '#d8540c', '#ffd21a', '#7afcff']]; this.ink = inks[Math.floor(r() * inks.length)]; this.coin = 0; this.credits = 0;
    // the default score table: initials taken from the project's own words, as developers' were
    const words = `${project.title} ${(project.tags || []).join(' ')}`.toUpperCase().replace(/[^A-Z ]/g, '').split(/\s+/).filter(w => w.length > 2);
    this.scores = Array.from({ length: 8 }, (_, i) => [(words[i % Math.max(1, words.length)] || 'AAA').slice(0, 3), Math.round((90 - i * 9 - r() * 6) * 1000 / 50) * 50]);
  }
  addFrame(img) { this.frames.push(img); }
  setArt(img) { this.art = img; this.logo = null; }
  insertCoin(t) { this.coin = t; this.credits++; }

  titleCard() { // drawn once, at board resolution, then reused: a title screen is a fixed bitmap
    const { w, h, s } = this, c = makeCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    if (this.art) { const sc = Math.max(w / this.art.width, h / this.art.height); g.globalAlpha = .86; g.drawImage(this.art, (w - this.art.width * sc) / 2, (h - this.art.height * sc) * .35, this.art.width * sc, this.art.height * sc); g.globalAlpha = 1; }
    else { for (let y = 0; y < h; y += 8) { g.fillStyle = y / 8 % 2 ? this.ink[0] : this.ink[1]; g.fillRect(0, y, w, 8); } }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, h * .17, w, h * .42); g.fillStyle = this.ink[2]; g.fillRect(0, h * .17 - 3, w, 3); g.fillRect(0, h * .59, w, 3); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, h - 54, w, 28);
    drawLogo(g, s.marquee, { x: w * .06, y: h * .2, w: w * .88, h: h * .36 }, s.voice);
    tileText(g, `(C) ${s.year} ${this.maker.full}`, w / 2, h - 50, '#fff', 'plain', 1, 'center');
    tileText(g, 'ALL RIGHTS RESERVED', w / 2, h - 38, '#fff', 'plain', 1, 'center');
    return c;
  }

  draw(t, still) {
    const { g, w, h, s, p } = this; g.imageSmoothingEnabled = false;
    const acts = this.play ? [['title', 4], ['demo', 16], ['scores', 5], ['demo', 14]] : this.frames.length ? ACTS : ACTS.filter(a => a[0] !== 'demo');
    const chase = (y0, y1) => { for (let i = 0, n = 0, q = Math.floor(t * 9); i < w; i += 8, n++) { g.fillStyle = (n + q) % 4 < 2 ? this.ink[2] : this.ink[3]; g.fillRect(i + 2, y0, 4, 4); g.fillRect(w - i - 6, y1, 4, 4); } }; // lamps running round the edge
    const field = () => { const k = 16, o = still ? 0 : Math.floor(t * 14) % (2 * k); for (let y = -2 * k; y < h; y += k) for (let x = -2 * k; x < w + k; x += k) { g.fillStyle = ((x + y) / k & 1) ? this.ink[0] : this.ink[1]; g.fillRect(x + o, y + o, k, k); } };
    const total = acts.reduce((a, b) => a + b[1], 0);
    let tt = still ? 0 : (t + this.offset) % total, act = 'title', at = 0;
    for (const [name, len] of acts) { if (tt < len) { act = name; at = tt; break; } tt -= len; }
    const blink = still || Math.floor(t * 60 / 32) % 2 === 0; // whole frames, as on the hardware

    if (act === 'title') {
      this.logo = this.logo || this.titleCard(); g.drawImage(this.logo, 0, 0); chase(3, h - 20);
    } else if (act === 'demo' && this.play) { this.play(g, w, h, still ? 3 : t + this.offset); if (blink) tileText(g, 'INSERT COIN', w / 2, h - 26, '#fff', 'bold', 1, 'center');
    } else if (act === 'demo') {
      const per = 12 / Math.min(this.frames.length, 4), i = Math.floor(at / per) % this.frames.length, img = this.frames[i];
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const sc = Math.max(w / img.width, h / img.height), dw = img.width * sc, dh = img.height * sc;
      g.drawImage(img, Math.round((w - dw) / 2), Math.round((h - dh) * Math.min(1, (at % per) / per * 1.1) * .0), dw, dh); // each screen holds still: no camera moves
      g.globalCompositeOperation = 'lighten'; g.fillStyle = this.ink[0]; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; // a dark app turns the board's own colour: no black boxes
      g.fillStyle = '#000'; g.fillRect(0, 0, w, 12);
      tileText(g, '1UP', 4, 2, '#f44', 'bold'); if (blink) tileText(g, 'INSERT COIN', 36, 2, '#fff', 'bold');
      tileText(g, 'DEMO', w - 4, 2, '#ff0', 'bold', 1, 'right');
    } else if (act === 'scores') {
      field(); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(w / 2 - 106, 38, 212, h - 62); chase(3, h - 20);
      tileText(g, 'TODAYS BEST', w / 2, 14, '#ff0', 'prompt', 2, 'center', '#f80');
      this.scores.forEach(([ini, sc], i) => { const y = 46 + i * 18, c = ['#f44', '#fa0', '#ff0', '#8f8', '#8ff', '#aaf', '#f8f', '#fff'][i];
        tileText(g, `${i + 1}`, w / 2 - 92, y, c, 'bold'); tileText(g, ini, w / 2 - 60, y, c, 'bold'); tileText(g, String(sc).padStart(6, '0'), w / 2 + 92, y, c, 'bold', 1, 'right'); });
    } else {
      field(); g.fillStyle = 'rgba(0,0,30,.6)'; g.fillRect(6, 34, w - 12, h - 56); chase(3, h - 20);
      tileText(g, 'HOW TO PLAY', w / 2, 12, '#0ff', 'prompt', 2, 'center', '#08f');
      const cols = Math.floor((w - 24) / 8), words = String(p.blurb || '').toUpperCase().replace(/[^A-Z0-9 .,!?'\-:\/()$&+%]/g, '').split(/\s+/), lines = []; let line = '';
      for (const wd of words) { if ((line + ' ' + wd).trim().length > cols) { lines.push(line); line = wd; } else line = (line + ' ' + wd).trim(); } if (line) lines.push(line);
      const shown = Math.floor(at * 30); let used = 0;
      lines.slice(0, Math.floor((h - 70) / 12)).forEach((l, i) => { const part = l.slice(0, Math.max(0, shown - used)); used += l.length; if (part) tileText(g, part, 12, 40 + i * 12, '#fff', 'plain'); });
    }
    // the credit counter never moves
    const fresh = this.coin && t - this.coin < 3;
    g.fillStyle = '#000'; g.fillRect(0, h - 14, w, 14);
    if (this.credits) { if (blink || fresh) tileText(g, 'PRESS START', w / 2, h - 11, '#8f8', 'bold', 1, 'center'); }
    else if (blink && act !== 'demo') w < 300 ? tileText(g, 'INSERT COIN', 4, h - 11, '#fff', 'bold') : tileText(g, 'INSERT COIN', w / 2, h - 11, '#fff', 'bold', 1, 'center'); // an upright tube is too narrow to centre it beside the counter
    tileText(g, `CREDITS ${this.credits}`, w - 4, h - 11, '#ff0', 'bold', 1, 'right');
  }
}
