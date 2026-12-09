# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Friends of the owner, opening a link someone sent them, on a phone or a laptop. They want to see what's been built, poke at it, and maybe try it for their own group. (Confirmed 2026-12-09: "Friends, for fun.")

## Product Purpose

Lantern Bay is the owner's portfolio: one home for the things they build, each with its own page where friends can try it. Success is a friend opening the link, getting the idea at a glance, and wandering into a project.

## Positioning

The site is a place, not a list. Lantern Bay is a bay lit by a giant lantern instead of a lighthouse, and every project is an island in it with an illustration of what the project is.

## Capabilities and Constraints

- Static site on Cloudflare Pages (`lanternbay`), no build step; `./deploy.sh` uploads git-tracked files. Pushes don't auto-deploy.
- Projects are listed in `projects.json` (`slug`, `title`, `blurb`, `cover`, `href`, `tags`, `date`); each lives in `projects/<slug>/` with its own `index.html`.
- No secrets, API keys or the owner's email in the repo. Anything needing a key goes behind a server function.
- The owner hasn't decided whether a personal name appears; until they do, the site is branded Lantern Bay only.

## Brand Commitments

- Name: Lantern Bay.
- Concept (owner-pinned): a massive lantern, not a lighthouse, illuminating an entire bay; projects are islands, each with an illustration that represents it.
- Art reference (owner-pinned): the aerial miniature-diorama look of the Big Ten Conference's network spot: curved horizon, model-scale landscape, dimensional letters standing in the land.
- "Zero trace of AI": no generated imagery, no default AI-site tells. Everything visual is hand-modeled or real project material.

## Evidence on Hand

- Fantasy Football Playoff By Committee: `projects/playoff-by-committee/` with `demo/cover.jpg`, `demo/poster.png`, `demo/show-poster.jpg`, `demo/show.mp4`, an interactive builder and a downloadable kit.
- More projects will come from the owner's other work; none are on the site yet. Don't invent them.

## Product Principles

1. The work leads: every island is a real project, and every project gets an island.
2. Make it worth sending: a friend should want to forward the link.
3. Plain human words. No taglines, no claims, no metrics.
4. Works on a phone; the full show is for desktop.
