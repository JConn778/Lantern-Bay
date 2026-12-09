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

1. Make `projects/<slug>/` and put the project's files in it, with an `index.html` as its front page.
2. Add a `cover.png` there (or any image) for the gallery card.
3. Add an entry to `projects.json`: `slug`, `title`, `blurb`, `cover`, `href`, `tags`, `date`.
4. Commit, then run `./deploy.sh` to publish.

Interactive pieces are plain HTML, CSS and JavaScript that run in the visitor's browser,
so they work on any static host. Anything that needs a secret key (Claude, HeyGen, other
paid APIs) belongs behind a server function, never in these files.

## Deploy

Cloudflare Pages project `lanternbay`, uploaded directly with wrangler (not connected to
GitHub, so a push alone doesn't publish). Run `npx wrangler login` once, then:

```bash
./deploy.sh
```

It uploads only files committed to git. `functions/projects/_middleware.js` answers
byte-range requests for `.mp4` files, which Safari needs to play video; Pages doesn't do
that for static files on its own.
