#!/usr/bin/env node
// Copies the files a project supplies for its own cabinet (side art, marquee art, a tune) to
// dist/arcade/shots/<slug>/, with an index the arcade reads. They are copied because everything
// under /projects/ needs the buoy's pass and the arcade does not have it.
//
//   node tools/arcade/own-files.mjs dist
//
// It never photographs a project's pages. What a cabinet's screen plays is a small game drawn
// for that project (arcade/js/play/), not a picture of the app.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] || 'dist'), out = path.join(dist, 'arcade', 'shots');
const projects = JSON.parse(fs.readFileSync(path.join(dist, 'projects.json'), 'utf8')), index = {};
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const p of projects) {
  const a = p.arcade && typeof p.arcade === 'object' ? p.arcade : {}, base = path.join(dist, 'projects', p.slug), entry = {};
  for (const k of ['sideArt', 'marqueeArt', 'music']) {
    const f = a[k] && path.resolve(base, String(a[k])); if (!f || !f.startsWith(base + path.sep) || !fs.existsSync(f)) continue;
    entry[k] = `${k}${path.extname(f).toLowerCase()}`; fs.mkdirSync(path.join(out, p.slug), { recursive: true }); fs.copyFileSync(f, path.join(out, p.slug, entry[k]));
  }
  if (Object.keys(entry).length) index[p.slug] = entry;
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1));
console.log(`arcade: ${Object.keys(index).length} of ${projects.length} projects supply their own cabinet files`);
