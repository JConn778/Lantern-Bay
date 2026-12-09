---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Home: the bay

Scope: `index.html`, the Lantern Bay home. Visitor mode: Experience — the bay itself is the work's front door.

Audience: friends opening a shared link. Job: see what's been built, pick an island, go ashore (open the project page).

## Direction contract

THESIS: Lantern Bay is a miniature diorama seen from the air at blue hour: a giant storm lantern (red enamel, brass fittings, like the classic hurricane lantern) on its own headland islet lights a bay of islands, one island per project, each carrying a model of what the project is. It refuses the gallery grid of cover cards.

OWN-WORLD: Blue-hour sky (deep cobalt to a thin apricot horizon), teal-blue water, saturated model-railway greens with autumn rust and gold canopies, sand rims, warm lantern-amber light pooling on every surface. Dimensional "LANTERN BAY" letters stand on the far shore in channel-marker red and white. UI atoms are harbor name boards: white enamel, navy lettering in Big Shoulders, Public Sans for reading text.

STORY: Visitors see the whole lit bay and read it as a place; scrolling sails the camera island to island; each stop says what the project is and offers one action, open the project.

FIRST VIEWPORT: Full-bleed WebGL aerial view; curved horizon in the top third; red-and-white letters standing on the far shore; the lantern on a headland right of centre, about 45% of viewport height, glowing; islands in the foreground, each tagged by a floating name board; bottom-left a small line of copy and a scroll cue.

FORM: owner-pinned direction (lantern instead of lighthouse, project islands, Big Ten diorama reference); not from the ordered list. seed: none (unavailable)

Signature interaction: scroll-scrubbed camera flight (GSAP ScrollTrigger) from the overview to each island under a tilt-shift miniature focus, the lantern igniting on arrival and the dusk deepening as you sail. Motion grammar: slow exponential ease-outs, a camera that glides and never snaps, and flame flicker as the only constant motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Whether the owner's name appears anywhere (currently: no).
- Islands for future projects reuse the generic islet until each gets its own model.
