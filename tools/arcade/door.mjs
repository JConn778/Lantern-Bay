// Photographs the shut door for the arcade's loading screen. The page shows these two pictures
// from the first moment and fades the live room in over them, so they must be taken from the
// room itself, at the camera the visitor starts from. Run it again when the shopfront changes:
//   bash build.sh && (cd dist && python3 -m http.server 8765 &) && node tools/arcade/door.mjs [http://localhost:8765/arcade/]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8765/arcade/', out = new URL('../../arcade/assets/door/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// wide enough for an ultrawide screen, whose edges a normal one crops; the height always fits exactly
await Promise.all([['wide', 2100, 900], ['tall', 1000, 1001]].map(async ([name, width, height]) => {
  const p = await (await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(560000);
  await p.goto(base + '?q=high'); await p.waitForFunction(() => window.__arcade); await p.addStyleTag({ content: 'main, header, .door-still, .crosshair { visibility: hidden !important } #room { opacity: 1 !important; transition: none !important }' });
  await p.evaluate(() => new Promise(r => { let n = 0; const f = () => (++n > 3 ? r() : requestAnimationFrame(f)); f(); }));
  const png = (await p.screenshot()).toString('base64');
  const webp = await p.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .82).split(',')[1]; }, png);
  writeFileSync(out + name + '.webp', Buffer.from(webp, 'base64')); console.log(name, Math.round(webp.length * .75 / 1024) + ' KB');
}));
await b.close();
