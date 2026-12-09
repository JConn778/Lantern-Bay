# Lantern Bay

A small static site for hosting projects. No build step.

## Layout

```
index.html          project gallery (reads projects.json)
projects.json       one entry per project
projects/<slug>/    each project's files, with its own index.html
```

## Add a project

1. Make `projects/<slug>/` and put the project's files in it, with an `index.html` as its front page.
2. Add a `cover.png` there (or any image) for the gallery card.
3. Add an entry to `projects.json`: `slug`, `title`, `blurb`, `cover`, `href`, `tags`, `date`.
4. Commit and push. Cloudflare Pages deploys on every push to `main`.

Interactive pieces are plain HTML, CSS and JavaScript that run in the visitor's browser,
so they work on any static host. Anything that needs a secret key (Claude, HeyGen, other
paid APIs) belongs behind a server function, never in these files.

## Deploy

Cloudflare Pages: no build command, output directory `/`.
