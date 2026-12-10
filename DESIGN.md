---
name: Lantern Bay
description: A miniature bay at blue hour, lit by a giant storm lantern; every project is an island.
colors:
  night: "#0c1838"
  dusk: "#14295c"
  tide: "#1e3f80"
  mist: "#c9d3ea"
  enamel: "#f4f1ea"
  navy: "#14234a"
  navy-2: "#3a4870"
  buoy: "#b52a21"
  flame: "#ffb562"
  lantern-red: "#b8281f"
  brass: "#c9973f"
  sky-mid: "#4069b0"
  horizon-apricot: "#f6a35e"
  water-deep: "#11405c"
  water-shallow: "#2f7480"
typography:
  display:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(56px, 7vw, 96px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(38px, 3.4vw, 52px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "0.01em"
  title:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(26px, 2.5vw, 36px)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.01em"
  label:
    fontFamily: "Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.06em"
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  board: "3px"
  sign: "5px"
spacing:
  gutter: "clamp(20px, 3.4vw, 48px)"
  gutter-compact: "16px"
  sign-pad: "30px 32px 26px"
  sign-pad-compact: "22px 20px 20px"
components:
  name-board:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    rounded: "{rounded.board}"
    padding: "7px 12px 6px"
  name-board-hot:
    backgroundColor: "#ffffff"
    textColor: "{colors.navy}"
  enamel-sign:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sign}"
    padding: "{spacing.sign-pad}"
    width: "min(440px, 38vw)"
  go-button:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.enamel}"
    rounded: "{rounded.board}"
    padding: "14px 18px 13px"
  go-button-hover:
    backgroundColor: "{colors.buoy}"
    textColor: "{colors.enamel}"
  top-link:
    textColor: "{colors.mist}"
  top-link-hover:
    textColor: "{colors.enamel}"
---

# Design System: Lantern Bay

## Overview

**Creative North Star: "The Lit Diorama"**

Lantern Bay is a model-scale landscape seen from the air at blue hour. A giant storm lantern (red enamel, brass fittings) stands on a headland islet and pools amber light over a bay of islands, one island per project, each carrying a hand-built model of what the project is. Dimensional "LANTERN BAY" letters stand on the far shore. The whole page is one full-bleed WebGL scene (Three.js) under a tilt-shift miniature focus; the HTML layer is a thin set of harbor signage floating over it. It is a place, not a list: there is no grid of cover cards.

Density is low and the scene does the talking. Copy is a single lede, a scroll cue, one enamel sign per island stop and a closing tide log. Everything visual is hand-modeled in code or is real project material; there is no generated or stock imagery anywhere.

Motion has one authored moment, the scroll-scrubbed camera flight from the overview to each island, plus the intro ignition (flame comes up, camera settles, letters rise into place, copy fades in). Eases are exponential ease-outs (`expo.out`, `cubic-bezier(.16, 1, .3, 1)`); the camera glides and never snaps. Flame flicker is the only constant motion of the light; water, boat circuits and star twinkle are ambient scene life beneath it.

**Key Characteristics:**
- Full-bleed 3D aerial diorama; curved horizon; tilt-shift miniature blur.
- Blue-hour palette: cobalt sky to a thin apricot horizon, teal water, model-railway greens with rust and gold canopies, lantern amber over everything.
- UI atoms are harbor signage: white enamel boards with navy Big Shoulders lettering and an inset navy keyline.
- One authored motion (scroll flight + ignition), exponential ease-outs, flicker as the constant.
- Projects are islands; adding one never adds a card.

## Colors

A night-to-amber palette: deep cobalt grounds, white enamel signage, and two warm voices, buoy red and lantern flame.

### Primary
- **Lantern Flame** (flame): the light of the world. Glass glow and point lights in the scene; on the HTML layer, the focus ring, text selection and link hover in the tide log. Warm, never used as a fill behind text.
- **Buoy Red** (buoy): channel-marker red. Sides of the 3D letters, one boat hull, the hover state of the primary action and the keyline of a hot name board.

### Secondary
- **Lantern Red** (lantern-red) and **Brass** (brass): the lantern model's painted body and fittings. Scene materials only.

### Tertiary (scene)
- **Sky Mid** (sky-mid), **Horizon Apricot** (horizon-apricot), **Water Deep** (water-deep), **Water Shallow** (water-shallow): the dusk-start values of the sky and water shaders. Each is paired in the scene's PALETTE with a deeper night value and lerped as the camera sails out, so the dusk deepens with scroll.
- Canopies: greens `#4f8a35`, `#5d9a3a`, `#7a8f2e` with autumn rust and gold `#9a3a20`, `#b8441f`, `#d26a24`, `#c9962c`, `#e0a531`; understory greens `#2a5230` to `#3b6b3a`. These live in the tree builder, not as page tokens.

### Neutral
- **Night** (night): page ground, scrollbar track, and the bottom of the loader.
- **Dusk** (dusk): sky zenith, theme-color, and the canvas/no-WebGL fallback ground.
- **Tide** (tide): loader glow and scrollbar thumb.
- **Mist** (mist): secondary text on dark (top link, scroll cue, tide-log dates and note); hairlines at 35% alpha.
- **Enamel** (enamel): sign and board faces; primary text on dark.
- **Navy** (navy): lettering and keylines on enamel; the primary action's fill.
- **Navy 2** (navy-2): tag line on signs.

### Named Rules
**The Lamplight Rule.** Warmth comes from the lantern. Flame is light (glows, focus, selection, hover on dark), never a surface color for UI panels.

**The Channel Marker Rule.** Red and white belong together as harbor markings: letters, buoys, the hot keyline, the action's hover. Red is never a page background.

## Typography

**Display Font:** Big Shoulders (with Arial Narrow, sans-serif). Variable, self-hosted woff2 subset. The 3D shoreline letters are extruded from its Black / opsz 72 outlines (`assets/data/big-shoulders-black.typeface.json`).
**Body Font:** Public Sans (with system-ui, sans-serif), upright and italic, self-hosted.
Both are SIL OFL; licences ship in `assets/fonts/`.

**Character:** Big Shoulders is condensed, signwriter-industrial lettering, the type of harbor boards and stadium boards; Public Sans is a plain civic text face that stays out of its way.

### Hierarchy
- **Display** (800, clamp(56px, 7vw, 96px), 0.95, uppercase): the tide-log heading.
- **Headline** (800, clamp(38px, 3.4vw, 52px), 0.95, uppercase): project name on an enamel sign; 34px on compact screens.
- **Title** (700, clamp(26px, 2.5vw, 36px), 1.05, max 22ch): the intro lede. Tide-log entries use 700 24px/1.1 uppercase; the wordmark 800 22px, the top link 700 20px, both uppercase.
- **Body** (400, 17px, 1.55): page text; sign blurbs at 16px, max 46ch.
- **Label** (800, 15px, 0.06em, uppercase): floating name boards (13px compact); the primary action is 800 18px at 0.08em.
- **Caption** (500, 14px, 1.3): tide-log dates with tabular figures; sign tags are 14px italic; footer 13px.

### Named Rules
**The Signwriter Rule.** Anything that names a place or an action is Big Shoulders, uppercase, tracked between 0.01em (large) and 0.08em (small). Reading text is Public Sans in sentence case.

## Layout

There is no grid. A fixed full-viewport canvas sits at the bottom of the stack; floating name boards are projected from 3D positions above it; a fixed top bar (wordmark left, "Tide log" right) and the scrolling content ride on top with pointer events only on interactive elements. Page gutter is `clamp(20px, 3.4vw, 48px)`.

Scroll is the timeline. The intro fills one viewport with copy pinned bottom-left over a soft radial scrim. Each project is a stop roughly 260vh tall whose enamel sign is sticky at mid-height on the left (`min(440px, 38vw)`), rising 28px into place as it fades in. The tide log closes the page over a gradient to night, entries in a two-column date/name list with mist hairlines.

Compact screens (max-width 899px or coarse pointer): stops shorten to 220vh, the sign goes full-width and sticks to the bottom (16px inset) so the bay stays visible above it, and the tide log collapses to one column. Phones get the same flight with native scroll (no Lenis), lower pixel ratio (1.35 vs 1.75 cap), fewer trees (2600 vs 5600) and smaller shadow maps.

## Elevation & Depth

Depth belongs to the scene: real lighting, shadows, fog, blue-hour hemisphere light that dims as you sail, and a two-pass tilt-shift blur that keeps a focus band sharp and softens top and bottom into miniature. The HTML layer floats above it with soft, dark-navy drop shadows that read as signs hanging in the air, plus an inset double keyline that reads as enamel edging, not as elevation.

### Shadow Vocabulary
- **Board** (`box-shadow: inset 0 0 0 2px var(--enamel), inset 0 0 0 3.5px var(--navy), 0 6px 14px -4px rgba(4, 10, 30, 0.55)`): floating name board at rest.
- **Board hot** (`box-shadow: inset 0 0 0 2px #fff, inset 0 0 0 3.5px var(--buoy), 0 12px 22px -6px rgba(4, 10, 30, 0.6)`): hovered or current board; it also lifts 14px and scales 1.08.
- **Sign** (`box-shadow: inset 0 0 0 4px var(--enamel), inset 0 0 0 5.5px var(--navy), 0 24px 50px -18px rgba(3, 8, 28, 0.7), 0 2px 6px rgba(3, 8, 28, 0.25)`): the enamel sign at each stop.

### Named Rules
**The Enamel Edge Rule.** Signage is edged by an inset keyline set in from the face (2px then 1.5px navy on boards, 4px then 1.5px on signs), the way enamel signs are rimmed. Cast shadows stay soft, blurred and navy-tinted.

## Shapes

Corners are barely softened, like pressed metal: 3px on boards and the action button, 5px on signs, 2px on the focus ring. Name boards hang from a thin 2px enamel post that fades downward and lengthens (36px to 50px) when the board lifts. Icons are inline stroked SVG (down arrow on the cue, right arrow on the action), 1.6 to 1.8 stroke. In the scene, forms are lathe-turned (the lantern) and beveled extrusions (letters), all at model scale.

## Components

### Floating Name Board
Tags each island in the scene with its short name. White enamel face, navy uppercase Big Shoulders, inset navy keyline, hung on a post. Hover or the current stop turns it pure white with a buoy-red keyline, lifts 14px and scales 1.08 over 0.5s on the ease-out. Boards fade out together via a single opacity variable as the camera leaves the overview.

### Enamel Sign
One per island stop: project name (headline), blurb, italic tags, and one action. Enamel face, navy text, inset keyline, soft cast shadow. Enters with an `expo.out` rise of 28px scrubbed to scroll, exits with a quick fade; pointer events switch off below 20% opacity.

### Buttons
- **Shape:** pressed-metal corners (3px).
- **Primary ("Open the project"):** navy fill, enamel uppercase Big Shoulders 800 18px tracked 0.08em, padding 14px 18px 13px, trailing stroked arrow.
- **Hover / Focus:** fill turns buoy red over 0.25s; arrow slides 4px right on the ease-out. Focus is the global 2px flame outline, offset 3px.
- One action per sign. There is no secondary button.

### Navigation
Fixed top bar, transparent over the scene. Wordmark "Lantern Bay" (enamel, 800 22px uppercase) links to the top; "Tide log" (mist, 700 20px uppercase) turns enamel on hover. Same on compact screens, wordmark at 19px.

### Tide Log
The closing index: a large uppercase heading, an ordered list of date and project name divided by mist hairlines (35% alpha), names turning flame on hover, an italic note, then a small footer.

### The Bay (signature)
The WebGL scene itself. Adding a project is an entry in `projects.json`; it takes the next island slot (`SLOTS` in `js/terrain.js`) in date order, and gets its own model by registering a builder in `KINDS` in `js/islands.js` (the football project's stadium is the first; without one, a project gets a wooded islet with a cabin). Raster provenance: `assets/bay-poster.jpg` is a still render of this live scene (the end of the arrival, as the lantern and the letters come into view; UI hidden), captured with headless Chromium via Playwright at 1600x900 on 2026-12-10 from this repo's code; it is the no-WebGL fallback and og:image. The stadium's screen and billboard rasters (`show-poster.jpg`, `cover.jpg`, `show.mp4`) are the football project's own demo assets.

## Do's and Don'ts

### Do:
- **Do** give every new project an island and a model of what it is, registered through `KINDS`; never a card.
- **Do** set place names and actions in uppercase Big Shoulders on white enamel with navy lettering and an inset keyline.
- **Do** keep motion to the authored flight and ignition, with exponential ease-outs (`cubic-bezier(.16, 1, .3, 1)` / `expo.out`) and a camera that glides.
- **Do** honor reduced motion: cut the camera between stops, freeze water, boats and flame, drop UI transitions.
- **Do** keep every raster either a render of this scene or real project material, with its provenance recorded here.
- **Do** brand the site "Lantern Bay" only, and keep design notes (PRODUCT.md, DESIGN.md, `.impeccable/`) out of the deploy so the served site carries no trace of AI tooling.

### Don't:
- **Don't** add generated or stock imagery anywhere.
- **Don't** lay projects out as a grid of cover cards.
- **Don't** add constant motion beyond the flame's flicker and the scene's ambient water, boats and stars; no looping UI animation (the loader's breathing text is the only exception, and it stops under reduced motion).
- **Don't** use flame or buoy red as a panel or page background.
- **Don't** put a personal name on the site until the owner decides.
