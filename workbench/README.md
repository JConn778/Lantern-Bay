# The Workbench

A second way to browse the projects in this gallery: a workshop at night, a projection
table, and each project standing on it as a hologram you can pick up, turn, pull apart,
throw away and open.

Served at `/workbench/`. Plain HTML, CSS and JavaScript modules; no build step.

## How it stays in step with the projects

- **The list** is `../projects.json`, the same file the bay reads. A project added to the
  gallery is on the table the next time the page loads. Nothing here names a project.
- **Each hologram is the project's island from the bay.** The bay builds every project
  an island with a model on it that says what the project is (`../js/islands/`). The
  table builds the same island from the same code (`js/island.js`) and takes it apart
  into what a projector would draw: every edge as a line of light, every surface as a
  faint plane, the land as contour rings. A new kind of island added to the bay is a
  hologram here with no step taken; a project with no island of its own gets the bay's
  plain wooded islet. Pulling a hologram apart separates the model into its parts.
- No project's page is opened by the table, so no project can be seen or heard here
  until a visitor launches it.

### Optional setting

A project can add a `table` key to its `lantern/lantern.json` (or to its entry in
`projects.json`):

| key | what it does |
|---|---|
| `accent` | a colour for its hologram instead of the table's blue |

## The stereo

The table is off when a visitor arrives. What they see is a shop stereo and a CD wallet,
and nothing on screen says what to do. The table comes on for one record.

- The wallet's discs are `discs.json`; their pictures are in `discs/`. A disc with
  `"burned": true` is a photographed home-burned copy rather than a cover. Either way
  the picture is printed on a disc drawn in `js/disc.js`: hole, clear hub, mirror band,
  print, clear rim.
- The wallet that opens (`js/wallet.js`) is a photograph of the same wallet that lies on
  the tool chest, two sleeves to a page; its first four discs are the four showing on
  the chest. Its pages turn: a page is a leaf hinged on the spine, printed on both
  sides, that bends as it goes over. It turns with the buttons, the arrow and page
  keys, or by taking hold of a page and pulling it across. On a narrow screen the
  wallet lies on its side and a page turns up and over.
- The stereo waits with its lid up (`plates/gate-*-open.jpg`). A chosen disc goes in on
  film (`plates/disc-in-*.mp4`, `.webm`): a hand sets it on the spindle, presses it home
  and shuts the lid. `disc-out-*` is the same film backwards, for a disc handed back.
  Each film starts and ends on exactly the still it replaces. The disc in the film is
  a plain one whichever record was chosen. With reduced motion the lid just shuts.
- When the right record goes in, the record plays, and the Sound button comes on so
  there is a way to stop it. It is the only music here: the page's own sounds are
  clicks, slides and the table's hum.
- The record is one of three files in `record/`, by the visitor's clock: `morning.mp3`,
  `afternoon.mp3`, `evening.mp3`. Each is the whole of the music with two things mixed
  into it: a spoken greeting over the count-in, its last word ending as the guitar comes
  in, and from twenty seconds the music eased down to a quarter of its level. They are
  mixed ahead of time, and played by a plain audio player that nothing else touches,
  because a phone silences a page's own sound system with its ring switch and will not
  let a page turn a player down.
- To change the music or a greeting, replace the source in `../tools/workbench/record/`
  and run `../tools/workbench/make-record.sh` (it needs ffmpeg; the settings are at its
  top). If the guitar comes in at a different moment, set `RIFF_AT` in `js/main.js` too.
- Twenty seconds in, the table's own noise comes up as the record steps back.
- A device that left the right record in comes back to a lit table, and the record
  starts at its first tap, click or key (a browser allows no sound before that).
- Which record is right is not in this folder or anywhere in the repository. The page
  asks `functions/workbench/record.js`, which compares the choice with the deploy secret
  `WORKBENCH_RECORD` (a disc id). The right record also gives the device the same pass the
  bay's buoy gives, so the project apps open for it.
- A device that left the right record playing comes back to a lit table. Clicking the
  stereo (or *Eject the disc* in the Projects list) turns it off again.

## Layout

```
index.html, bench.css
js/main.js      the page: data, the table's layout, grabbing, throwing, the bin, keys
js/stage.js     shows the photograph, keeps a camera that matches it, draws light over it
js/plates.js    each photograph's camera, safe area and hotspots
js/island.js    builds a project's island from the bay's code and turns it into lines and planes of light
js/holo.js      one hologram: its lines, surfaces, reflection, assembly, pulling apart and dissolve
js/gate.js      the stereo: its display, the films of a disc going in and out, what is clickable
js/wallet.js    the open CD wallet: its pages, turning them, taking a disc out
js/disc.js      draws a compact disc from a cover or a photographed blank
js/sound.js     the page's own sounds (no music) and the spoken voice (the browser's own)
js/hands.js     opt-in webcam hand tracking; the picture never leaves the device
plates/         the photographs: bench off, bench on, the stereo, the open wallet; and the films of the stereo
discs.json, discs/
record/         the record, in its three versions (made by ../tools/workbench/make-record.sh)
fonts/, vendor/ bundled type and the hand tracker, with their licences (NOTICE.md)
```

### The photographs and their cameras

The room is a set of stills. `js/plates.js` holds, for each, a camera solved from the four
corners of the table's glass, so the table plane in the 3D scene lies on the table in the
picture. To replace a plate: keep the same framing, or find the glass corners in the new
picture (as fractions of its width and height) and solve for the camera position, look
point and table depth that project the table's corners onto them.

## Using it without a mouse

Every project is in the **Projects** list (also the page's skip link), which opens any of
them, lists the keys, resets the table and ejects the disc. At the stereo, a keyboard
finds a wallet button that only shows itself when focused. Reduced motion is honoured,
and without WebGL the page is a plain list.
