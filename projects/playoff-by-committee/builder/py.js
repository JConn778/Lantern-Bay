// Runs the kit's own Python scripts in the browser with Pyodide, so the page and the download
// compute exactly the same numbers, seeding, words and poster. Loaded on first use (~5 MB).

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.28.3/full/';
const KIT = new URL('../kit/fantasy-playoff-by-committee/', import.meta.url);
const FILES = [
  'scripts/common.py', 'scripts/resume.py', 'scripts/new_show.py', 'scripts/auto_show.py', 'scripts/build_poster.py',
  'templates/poster.css',
  ...['Medium', 'SemiBold', 'Bold', 'ExtraBold', 'Black'].map(w => `fonts/BarlowCondensed-${w}.ttf`),
];

let ready = null;

function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error('Could not load the Python runtime.'));
    document.head.appendChild(s);
  });
}

/** Start loading (safe to call many times). Resolves to the Pyodide instance. */
export function load() {
  ready ||= (async () => {
    if (!globalThis.loadPyodide) await loadScript(PYODIDE + 'pyodide.js');
    const [py, files] = await Promise.all([
      globalThis.loadPyodide({ indexURL: PYODIDE }),
      Promise.all(FILES.map(async f => {
        const r = await fetch(new URL(f, KIT));
        if (!r.ok) throw new Error(`Missing kit file ${f}`);
        return [f, new Uint8Array(await r.arrayBuffer())];
      })),
    ]);
    for (const dir of ['/kit', '/kit/scripts', '/kit/templates', '/kit/fonts']) py.FS.mkdirTree(dir);
    for (const [f, bytes] of files) py.FS.writeFile('/kit/' + f, bytes);
    py.runPython(`
import sys, json
sys.path.insert(0, "/kit/scripts")
import resume, auto_show, build_poster, common

def _resume(league_json):
    return json.dumps(resume.build(json.loads(league_json)), ensure_ascii=False)

def _seed(resume_json, legacy):
    return json.dumps(auto_show.League(json.loads(resume_json), legacy).seed())

def _draft(resume_json, order_json, legacy, you, shorts_json):
    shorts = {int(k): v for k, v in json.loads(shorts_json).items()}
    show = auto_show.draft(json.loads(resume_json), json.loads(order_json), legacy=legacy,
                           you=(int(you) if you >= 0 else None), shorts=shorts)
    return json.dumps(show, ensure_ascii=False)

def _poster(show_json):
    return build_poster.build(json.loads(show_json))
`);
    return py;
  })();
  ready.catch(() => { ready = null; });   // let a retry start over
  return ready;
}

async function call(name, ...args) {
  const py = await load();
  return py.globals.get(name)(...args);
}

export const resume = async league => JSON.parse(await call('_resume', JSON.stringify(league)));
export const seed = async (r, legacy) => JSON.parse(await call('_seed', JSON.stringify(r), Boolean(legacy)));
export const draft = async (r, order, { legacy = true, you = null, shorts = {} } = {}) =>
  JSON.parse(await call('_draft', JSON.stringify(r), JSON.stringify(order), Boolean(legacy), you == null ? -1 : Number(you), JSON.stringify(shorts)));
export const poster = async show => call('_poster', JSON.stringify(show));
