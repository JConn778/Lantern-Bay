// The attract loop: what a cabinet's screen plays while it waits for a coin, run the way
// the machines ran it. Title with the maker's legal lines, a demo (screens captured from the
// real app when the site was built), the high-score table, a tips page, and round again,
// with the credit counter fixed in one corner throughout. Each maker's board has its own
// resolution, drawn at that size and stretched to the 4:3 tube, as on the real hardware.
import { makeCanvas, seeded, wrapLines } from './art.js';
import { drawLogo, MAKERS } from './logo.js';
import { tileText } from './tilefont.js';

const BOARDS = [[400, 254], [384, 224], [320, 224]]; // per maker
const ACTS = [['title', 7], ['demo', 12], ['scores', 6], ['tips', 8]];

export class Attract {
  constructor(project, preset) {
    this.p = project; this.s = preset; this.maker = MAKERS[preset.maker % 3];
    const [bw, bh] = BOARDS[preset.maker % 3];
    this.w = preset.vertical ? 224 : bw; this.h = preset.vertical ? 288 : bh;
    this.canvas = makeCanvas(this.w, this.h); this.g = this.canvas.getContext('2d');
    this.frames = []; this.art = null; this.logo = null;
    const r = seeded(project.slug + 'att'); this.offset = r() * 30; this.coin = 0; this.credits = 0;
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
    if (this.art) { const sc = Math.max(w / this.art.width, h / this.art.height); g.globalAlpha = .5; g.drawImage(this.art, (w - this.art.width * sc) / 2, (h - this.art.height * sc) * .35, this.art.width * sc, this.art.height * sc); g.globalAlpha = 1; }
    drawLogo(g, s.marquee, { x: w * .06, y: h * .2, w: w * .88, h: h * .36 }, s.voice);
    tileText(g, `(C) ${s.year} ${this.maker.full}`, w / 2, h - 50, '#fff', 'plain', 1, 'center');
    tileText(g, 'ALL RIGHTS RESERVED', w / 2, h - 38, '#fff', 'plain', 1, 'center');
    return c;
  }

  draw(t, still) {
    const { g, w, h, s, p } = this; g.imageSmoothingEnabled = false;
    const acts = this.frames.length ? ACTS : ACTS.filter(a => a[0] !== 'demo');
    const total = acts.reduce((a, b) => a + b[1], 0);
    let tt = still ? 0 : (t + this.offset) % total, act = 'title', at = 0;
    for (const [name, len] of acts) { if (tt < len) { act = name; at = tt; break; } tt -= len; }
    const blink = still || Math.floor(t * 60 / 32) % 2 === 0; // whole frames, as on the hardware

    if (act === 'title') {
      this.logo = this.logo || this.titleCard(); g.drawImage(this.logo, 0, 0);
    } else if (act === 'demo') {
      const per = 12 / Math.min(this.frames.length, 4), i = Math.floor(at / per) % this.frames.length, img = this.frames[i];
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const sc = Math.max(w / img.width, h / img.height), dw = img.width * sc, dh = img.height * sc;
      g.drawImage(img, Math.round((w - dw) / 2), Math.round((h - dh) * Math.min(1, (at % per) / per * 1.1) * .0), dw, dh); // each screen holds still: no camera moves
      g.fillStyle = '#000'; g.fillRect(0, 0, w, 12);
      tileText(g, '1UP', 4, 2, '#f44', 'bold'); if (blink) tileText(g, 'INSERT COIN', 36, 2, '#fff', 'bold');
      tileText(g, 'DEMO', w - 4, 2, '#ff0', 'bold', 1, 'right');
    } else if (act === 'scores') {
      g.fillStyle = '#00003a'; g.fillRect(0, 0, w, h);
      tileText(g, 'TODAYS BEST', w / 2, 14, '#ff0', 'prompt', 2, 'center', '#f80');
      this.scores.forEach(([ini, sc], i) => { const y = 46 + i * 18, c = ['#f44', '#fa0', '#ff0', '#8f8', '#8ff', '#aaf', '#f8f', '#fff'][i];
        tileText(g, `${i + 1}`, w / 2 - 92, y, c, 'bold'); tileText(g, ini, w / 2 - 60, y, c, 'bold'); tileText(g, String(sc).padStart(6, '0'), w / 2 + 92, y, c, 'bold', 1, 'right'); });
    } else {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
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
