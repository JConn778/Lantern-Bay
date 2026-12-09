# Lantern Bay

A small static site for hosting projects. No build step.

Live at **https://lanternbay.pages.dev**

## Layout

```
index.html          project gallery (reads projects.json)
projects.json       one entry per project
projects/<slug>/    each project's files, with its own index.html
functions/          Cloudflare Pages functions (video byte ranges for Safari)
deploy.sh           publishes committed files to Cloudflare Pages
```

## Add a project

There are two kinds:

**Sourced projects (the default).** The page lives in the project's own repo, so there is
only ever one version of it. In that repo, add:

```
lantern/lantern.json   slug, title, blurb, tags, date, cover (relative to site/), optional play URL
lantern/site/          the static page, entry index.html, plus the cover image
lantern/build.sh       optional: regenerates site/ from the project's real data
                       (stock bash/python3/node only, no installs, network or secrets)
.github/workflows/lantern.yml   on push to main, sends repository_dispatch "source-updated"
                                to this repo using the LANTERN_DISPATCH_TOKEN secret
```

Then add the repo to `sources.json` here. `build.sh` fetches each source's `main`, runs its
`lantern/build.sh`, copies `lantern/site/` to `projects/<slug>/` and adds it to the gallery.
A repo with no `lantern/` folder on `main` yet is skipped.

**Local projects.** Put the files in `projects/<slug>/` here and add an entry to
`projects.json` by hand (how `playoff-by-committee` works).

Interactive pieces are plain HTML, CSS and JavaScript that run in the visitor's browser,
so they work on any static host. Anything that needs a secret key (Claude, HeyGen, other
paid APIs) belongs behind a server function, never in these files.

## Build and deploy

```bash
bash build.sh                          # assembles dist/ (gitignored)
LANTERN_LOCAL_SRC=~/code bash build.sh # build from local checkouts instead of main
./deploy.sh                            # build, then publish with wrangler
```

`deploy.sh` publishes to the Cloudflare Pages project `lanternbay`. Locally it needs
`npx wrangler login` once. `functions/projects/_middleware.js` answers byte-range requests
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
| `LANTERN_BLOCKLIST` | one word per line that must never be published (names, employer, etc.); the build refuses to publish if any appears. Kept secret because this repo is public. |

Each source repo needs `LANTERN_DISPATCH_TOKEN`: a fine-grained token with
*Contents: read and write* on this repo only (what `repository_dispatch` requires).
Until the Cloudflare secrets exist, the workflow builds but doesn't publish.
