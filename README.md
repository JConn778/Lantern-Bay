# Lantern Bay

A static portfolio site. No build step.

Live at **https://lanternbay.pages.dev**

The home page is a miniature bay at blue hour, drawn live in WebGL: a giant storm lantern
on the headland lights the water, and every project is an island with a model of what it is.
Scrolling sails the camera from island to island.

## Layout

```
index.html          the bay (reads projects.json)
css/site.css        page styles: signs, name boards, tide log
js/main.js          scroll, intro, name boards, hover, reduced-motion and phone paths
js/bay.js           the Three.js scene: sky, water, lantern, letters, trees, town, boats, post
js/islands.js       island models, one per project kind
js/terrain.js       the land's height function and island slots
js/util.js          noise, seeded random, curved-horizon shader patch
vendor/             Three.js 0.187, GSAP 3.15 (+ScrollTrigger), Lenis 1.3, bundled and minified
assets/fonts/       Big Shoulders and Public Sans (SIL OFL, licences beside them)
assets/data/        letter outlines for the 3D "LANTERN BAY"
assets/bay-poster.jpg  still render: no-WebGL fallback and link preview image
projects.json       one entry per project
projects/<slug>/    each project's files, with its own index.html
functions/          Cloudflare Pages functions (video byte ranges for Safari)
deploy.sh           publishes committed files to Cloudflare Pages
```

## Add a project

1. Make `projects/<slug>/` with the project's files and an `index.html` front page.
2. Add an entry to `projects.json`: `slug`, `title`, `short` (name on the island's board),
   `blurb`, `cover`, `href`, `tags`, `date`, and optionally `island`.
3. Projects fill the island slots in `js/terrain.js` (`SLOTS`) in date order.
   Without an `island` entry a project gets a wooded islet with a cabin.
4. To give it its own model, add a builder to `KINDS` in `js/islands.js` and set
   `"island": { "kind": "<name>", ... }`. The stadium (`kind: "stadium"`) takes `screen`,
   `video` and `billboard` image paths.
5. Commit, then run `./deploy.sh` to publish.

Interactive pieces are plain HTML, CSS and JavaScript that run in the visitor's browser,
so they work on any static host. Anything that needs a secret key belongs behind a server
function, never in these files.

## Rebuilding the vendored libraries

`vendor/three.min.js` and `vendor/motion.min.js` are esbuild bundles of the npm packages
`three`, `gsap` and `lenis`. To update, bundle entry files that re-export what `js/` imports
(see the top of `js/bay.js` and `js/main.js`) with `esbuild --bundle --format=esm --minify`.

## Deploy

Cloudflare Pages project `lanternbay`, uploaded directly with wrangler (not connected to
GitHub, so a push alone doesn't publish). Run `npx wrangler login` once, then:

```bash
./deploy.sh
```

It uploads only files committed to git. `functions/projects/_middleware.js` answers
byte-range requests for `.mp4` files, which Safari needs to play video; Pages doesn't do
that for static files on its own.
