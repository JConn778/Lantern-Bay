# Lantern Bay

A static portfolio site. No build step.

Live at **https://lanternbay.pages.dev**

The home page is a miniature bay at blue hour, drawn live in WebGL: a giant storm lantern
on the headland lights the water, and every project is an island with a model of what it is.
Scrolling sails the camera from island to island.

## Layout

```
index.html          the bay (reads projects.json)
css/site.css        page styles: signs, name boards, the tide log chart
js/main.js          scroll, intro, name boards, hover, reduced-motion and phone paths
js/bay.js           the Three.js scene: sky, water, lantern, letters, trees, town, boats, post
js/life.js          what makes the bay look lived in: mist, gulls, smoke, buoys, the jetty, rocks, reeds, fireflies, the tall ship at anchor
js/chart.js         the Tide log: the keeper's chart, drawn from the same terrain and island positions as the bay
js/islands.js       island models, one per project kind
js/terrain.js       the plan of the bay: the land's height function, island slots and the way in
js/util.js          noise, seeded random, curved-horizon shader patch
vendor/             Three.js 0.187, GSAP 3.15 (+ScrollTrigger), Lenis 1.3, bundled and minified
assets/fonts/       Big Shoulders and Public Sans (SIL OFL, licences beside them)
assets/data/        letter outlines for the 3D "LANTERN BAY"
assets/sky/         the night sky: star field, moon and cloud bank (generated images, drawn by the sky shader)
assets/models/      the tall ship, as flat-coloured triangles (see tools/glb-to-facets.py)
assets/paper.webp   paper grain laid over the chart
assets/bay-poster.jpg  still render: no-WebGL fallback and link preview image
tools/              not published: glb-to-facets.py turns a textured GLB into the small faceted format the bay loads
projects.json       one entry per project
workbench/          The Workbench: the same projects as holograms on a projection table (its own README)
projects/<slug>/    each project's files, with its own index.html
functions/          Cloudflare Pages functions: the buoy's answer and pass (unlock.js, lib/pass.js),
                    and under projects/, the pass check and video byte ranges for Safari
deploy.sh           publishes committed files to Cloudflare Pages
```

## Add a project

There are two kinds:

**Sourced projects (the default).** The page lives in the project's own repo, so there is
only ever one version of it. In that repo, add:

```
lantern/lantern.json   slug, title, blurb, tags, date, cover (relative to site/), and optionally
                       app: where the app itself starts, relative to site/ ("" = index.html);
                       the island's card then shows "Launch the app"
lantern/site/          the static page, entry index.html, plus the cover image
lantern/functions/     optional: self-contained .js modules (no build step) that answer under
                       /projects/<slug>/ on this site, e.g. api/flight-search.js; a top-level
                       api.js answers all of /projects/<slug>/api/*. They can use only the
                       bindings and secrets set on the Pages project
lantern/build.sh       optional: regenerates site/ from the project's real data
                       (stock bash/python3/node only, no installs, network or secrets)
.github/workflows/lantern.yml   on push to main, sends repository_dispatch "source-updated"
                                to this repo using the LANTERN_DISPATCH_TOKEN secret
```

Then add the repo to `sources.json` here. `build.sh` fetches each source's `main`, runs its
`lantern/build.sh`, copies `lantern/site/` to `projects/<slug>/` and adds it to the gallery.
A repo with no `lantern/` folder on `main` yet is skipped.

Optional `lantern.json` keys for the homepage: `short` (name on the island's board) and
`island` (a model from `js/islands.js`, with asset paths relative to `site/`).

**Local projects** (how `playoff-by-committee` works):

1. Make `projects/<slug>/` with the project's files and an `index.html` front page.
2. Add an entry to `projects.json`: `slug`, `title`, `short` (name on the island's board),
   `blurb`, `cover`, `href`, `tags`, `date`, and optionally `island`.
3. Projects fill the island slots in `js/terrain.js` (`SLOTS`) in date order.
   Without an `island` entry a project gets a wooded islet with a cabin.
4. To give it its own model, add a builder to `KINDS` in `js/islands.js` and set
   `"island": { "kind": "<name>", ... }`. The stadium (`kind: "stadium"`) takes `screen`,
   `video` and `billboard` image paths.
5. Commit; pushing to `main` publishes (see below).

Interactive pieces are plain HTML, CSS and JavaScript that run in the visitor's browser,
so they work on any static host. Anything that needs a secret key belongs behind a server
function, never in these files.

## The Workbench

`/workbench/` is a second way through the same projects: a photographed workshop with a
projection table, where each project stands as a hologram of its island from the bay. It
reads `projects.json` like the bay does, and builds each island from the bay's own code
(`js/islands.js`, `js/islands/`, `js/terrain.js`), so a project or a new kind of island
added to the gallery appears there with nothing else to do, and a change to an island's
model changes its hologram. Everything else it needs is in `workbench/` (see
`workbench/README.md`), apart from one server function, `functions/workbench/record.js`,
and its deploy secret `WORKBENCH_RECORD`.

## Rebuilding the vendored libraries

`vendor/three.min.js` and `vendor/motion.min.js` are esbuild bundles of the npm packages
`three`, `gsap` and `lenis`. To update, bundle entry files that re-export what `js/` imports
(see the top of `js/bay.js` and `js/main.js`) with `esbuild --bundle --format=esm --minify`.

## Build and deploy

```bash
bash build.sh                          # assembles dist/ (gitignored)
LANTERN_LOCAL_SRC=~/code bash build.sh # build from local checkouts instead of main
./deploy.sh                            # build, then publish with wrangler
```

`deploy.sh` publishes to the Cloudflare Pages project `lanternbay`. Locally it needs
`npx wrangler login` once.
The buoy's answer is the repository secret `LANTERN_ANSWER` (Settings, Secrets and
variables, Actions); each deploy copies it into the Pages project, and refuses to
publish if it is missing. Changing it voids every visitor's pass. `functions/projects/_middleware.js` answers byte-range requests
for `.mp4` files, which Safari needs to play video.

### Automatic publishing

`.github/workflows/deploy.yml` publishes on every push to `main` here, whenever a source
repo reports a change, on demand from the Actions tab, and nightly as a backstop. It needs
these repository secrets (Settings → Secrets and variables → Actions):

| Secret | What it is |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare token with *Cloudflare Pages: Edit* |
| `CLOUDFLARE_ACCOUNT_ID` | your Cloudflare account ID |
| `SOURCES_TOKEN` | fine-grained GitHub token, *Contents: read* on the source repos (they're private) |
| `WORKBENCH_RECORD` | the id (from `workbench/discs.json`) of the one record that turns the Workbench's table on. Without it the table stays dark; the bay is unaffected. |
| `LANTERN_BLOCKLIST` | one word per line that must never be published (names, employer, etc.); the build refuses to publish if any appears. An entry matches inside longer words too; write `word:Name` to match only the whole word. Kept secret because this repo is public. |

Each source repo needs `LANTERN_DISPATCH_TOKEN`: a fine-grained token with
*Contents: read and write* on this repo only (what `repository_dispatch` requires).
Until the Cloudflare secrets exist, the workflow builds but doesn't publish.
