#!/usr/bin/env node
// Records what each cabinet's screen plays: opens every project's page from the built
// site in headless Chrome and saves a few screens to dist/arcade/shots/<slug>/.
// Run by build.sh on every build, so the loops change whenever an app does.
//
//   node tools/arcade/capture.mjs dist
//
// No packages to install: it speaks to Chrome directly (Node 22's WebSocket). It looks for
// CHROME_BIN, then the Chrome that GitHub's runners ship, then a Playwright Chromium.
// With no Chrome, or if a page fails, it says so and leaves that cabinet on its title card:
// a capture problem never fails the build.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execSync } from 'node:child_process';

const dist = path.resolve(process.argv[2] || 'dist');
const out = path.join(dist, 'arcade', 'shots');
const projects = JSON.parse(fs.readFileSync(path.join(dist, 'projects.json'), 'utf8'));
const MAX_FRAMES = 4, PAGE_MS = 12000, RUN_MS = 5 * 60 * 1000, started = Date.now();
// scroll the page on by most of a screen; if the page itself doesn't scroll, its tallest scrolling panel
const SCROLL = `(() => { const y = scrollY; scrollBy(0, innerHeight * .85); if (scrollY - y > 40) return scrollY - y;
  let best = null, room = 40; for (const el of document.querySelectorAll('*')) { const r = el.scrollHeight - el.clientHeight; if (r > room && /auto|scroll/.test(getComputedStyle(el).overflowY)) { best = el; room = r; } }
  if (!best) return 0; const t = best.scrollTop; best.scrollTop += innerHeight * .85; return best.scrollTop - t; })()`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function findChrome() {
  const tries = [process.env.CHROME_BIN, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', '/opt/pw-browsers/chromium'];
  for (const dir of ['/opt/pw-browsers', path.join(os.homedir(), '.cache/ms-playwright')]) {
    try { for (const d of fs.readdirSync(dir)) if (/^chromium-\d+$/.test(d)) tries.push(path.join(dir, d, 'chrome-linux', 'chrome'), path.join(dir, d, 'chrome-linux64', 'chrome')); } catch {}
  }
  for (const t of tries) {
    if (!t) continue;
    try { if (t.includes('/')) { if (fs.statSync(t).isFile()) return t; } else return execSync(`command -v ${t}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
  }
  return null;
}

// the built site, served as it will be published (minus the server functions)
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', woff2: 'font/woff2', woff: 'font/woff', mp4: 'video/mp4', webm: 'video/webm', ico: 'image/x-icon', txt: 'text/plain', wasm: 'application/wasm' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(dist, p);
  if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
  try { if (fs.statSync(file).isDirectory()) { if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }).end(); return; } file = path.join(file, 'index.html'); } } catch {}
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream' }).end(buf);
  });
});

async function main() {
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const index = {};
  const write = () => fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1));

  // files a project names in its own "arcade" settings are copied beside the captures,
  // because everything under /projects/ needs the buoy's pass and the arcade does not have it
  const own = (slug, rel) => { const base = path.join(dist, 'projects', slug), f = path.resolve(base, String(rel)); return f.startsWith(base + path.sep) && fs.existsSync(f) ? f : null; };
  for (const p of projects) {
    const a = p.arcade && typeof p.arcade === 'object' ? p.arcade : {}, entry = { frames: [], rev: p.rev || '' };
    const dir = path.join(out, p.slug); fs.mkdirSync(dir, { recursive: true });
    (Array.isArray(a.screens) ? a.screens : []).slice(0, 6).forEach((rel, i) => { const f = own(p.slug, rel); if (f) { const name = `own-${i + 1}${path.extname(f).toLowerCase()}`; fs.copyFileSync(f, path.join(dir, name)); entry.frames.push(name); } });
    for (const k of ['sideArt', 'marqueeArt', 'music']) { const f = a[k] && own(p.slug, a[k]); if (f) { entry[k] = `${k}${path.extname(f).toLowerCase()}`; fs.copyFileSync(f, path.join(dir, entry[k])); } }
    index[p.slug] = entry;
  }
  write();

  const chrome = findChrome();
  if (!chrome) { console.log('::warning::arcade: no Chrome found, so no screens were captured; cabinets will show their title cards'); return; }
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'arcade-chrome-'));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-sandbox', '--no-first-run', '--hide-scrollbars', '--mute-audio', '--disable-background-networking', '--force-prefers-reduced-motion', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((res, rej) => { let buf = ''; proc.stderr.on('data', d => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) res(m[1]); }); proc.on('exit', () => rej(new Error('Chrome exited early'))); setTimeout(() => rej(new Error('Chrome did not start')), 20000); });
  const ws = new WebSocket(wsUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('could not reach Chrome')); });
  let id = 0; const waiting = new Map(), events = [];
  ws.onmessage = m => { const j = JSON.parse(m.data); if (j.id && waiting.has(j.id)) { const [res, rej] = waiting.get(j.id); waiting.delete(j.id); j.error ? rej(new Error(j.error.message)) : res(j.result); } else if (j.method) events.forEach(f => f(j)); };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const n = ++id; waiting.set(n, [res, rej]); ws.send(JSON.stringify({ id: n, method, params, sessionId })); setTimeout(() => { if (waiting.delete(n)) rej(new Error(method + ' timed out')); }, PAGE_MS + 5000); });

  try {
    for (const p of projects) {
      if (Date.now() - started > RUN_MS) { console.log('::warning::arcade: out of time, remaining cabinets keep their title cards'); break; }
      const start = p.app ?? p.href;
      if (!start || /^https?:/.test(start)) continue;
      const file = path.join(dist, start); if (!fs.existsSync(file.endsWith('/') || !path.extname(file) ? path.join(file, 'index.html') : file)) continue;
      const words = `${p.title} ${(p.tags || []).join(' ')}`.toLowerCase(), a = p.arcade || {};
      const tall = a.vertical ?? (/phone|mobile/.test(words) && (p.island || {}).kind !== 'dartmap' && a.form !== 'darts');
      const vp = tall ? { width: 420, height: 560, deviceScaleFactor: 480 / 420, mobile: true } : { width: 800, height: 600, deviceScaleFactor: .8, mobile: false };
      let sessionId, targetId; const got = [];
      try {
        ({ targetId } = await send('Target.createTarget', { url: 'about:blank' }));
        ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
        await send('Page.enable', {}, sessionId);
        await send('Emulation.setDeviceMetricsOverride', vp, sessionId);
        const pages = [start, ...(p.href && p.href !== start ? [p.href] : [])];
        for (const url of pages) {
          if (got.length >= MAX_FRAMES) break;
          const loaded = new Promise(res => { const f = j => { if (j.sessionId === sessionId && j.method === 'Page.loadEventFired') { events.splice(events.indexOf(f), 1); res(); } }; events.push(f); setTimeout(res, PAGE_MS); });
          await send('Page.navigate', { url: `${origin}/${url}` }, sessionId); await loaded; await sleep(1400);
          for (let n = 0; n < (url === start ? MAX_FRAMES : 1) && got.length < MAX_FRAMES; n++) {
            const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72 }, sessionId);
            if (!got.includes(data)) got.push(data);
            const { result } = await send('Runtime.evaluate', { expression: SCROLL, returnByValue: true }, sessionId);
            if (!(result.value > 40)) break; await sleep(450);
          }
        }
      } catch (e) { console.log(`::warning::arcade: ${p.slug}: ${e.message}`); }
      if (targetId) await send('Target.closeTarget', { targetId }).catch(() => {});
      const dir = path.join(out, p.slug);
      got.forEach((b64, i) => { fs.writeFileSync(path.join(dir, `${i + 1}.jpg`), Buffer.from(b64, 'base64')); index[p.slug].frames.push(`${i + 1}.jpg`); });
      write();
      console.log(`arcade: ${p.slug}: ${got.length} screen${got.length === 1 ? '' : 's'}`);
    }
  } finally {
    ws.close(); proc.kill('SIGKILL'); server.close(); await sleep(200);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}
main().then(() => process.exit(0), e => { console.log(`::warning::arcade: capture stopped: ${e.message}`); process.exit(0); });
