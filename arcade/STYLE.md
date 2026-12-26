# Quarter Past Midnight: art direction

The arcade is set in an American mall game room, with machines dated 1988 to 1997. Every
surface is designed from period sources. The research behind this file is a catalogue of
555 real treatments (159 cabinet treatments, 202 wider commercial styles, 104 lettering
entries, 90 on-screen conventions), built from roughly 450 period flyers, photographs and
scans that were actually viewed. Sources are given as URLs to the real artefact each
decision leans on. Real titles are references only; nothing real is reproduced.

## Rules every cabinet follows

1. **The title logo is the cabinet.** It fills 50 to 80 percent of the marquee and is built
   in hard layers: banded gradient or flat fill, thin top highlight, dark keyline, second
   contour, hard offset shadow or block extrusion. No blur, no glow. (`js/logo.js`)
2. **A maker's house mark and a legal line are always present**: marquee corner, apron,
   title screen. Three fictional makers: QPM Amusements Inc., Twelve-15 Electronics Corp.,
   Midnite Mfg. Co.
3. **The body is one flat colour, usually black.** The front is plain with a black
   wrinkle-finish coin door. T-moulding is black, red or yellow only.
4. **Side art takes one of three real forms**: a decal on the upper part with bare cabinet
   below (to about 1992), a full-height side (dedicated cabinets, 1992 to 1997), or nothing
   at all (conversion kits).
5. **The medium follows the year.** Painted airbrush, gouache and inked comic art, 1988-91;
   staged and digitised photography, 1990-95; pre-rendered computer graphics, 1994-97.
6. **One palette phase per cabinet.** 1988-91: fluorescent pink, yellow and lime on black or
   royal blue, plus primaries. 1992-94: teal and purple. 1993-97: earth tones and
   "heritage", with a late acid green and purple.
7. **Printed, then used.** Art is shown as print (visible halftone, slight misregistration,
   gloss) and carries wear where hands and shoes go, not evenly.
8. **Pixels stay on the screen.** No pixel lettering on anything printed, moulded or lit.
9. **Plain matter is set in a Helvetica-style grotesque** (Arimo): instruction cards, plates,
   labels. Packaging-style crowding is right: corner banners, seals, small print.

Never: neon grids and sunsets, pink-and-cyan as a default, glows on outlines, flat
minimalist logos, lowercase wide-tracked wordmarks, LED strips, one house style for all.

## The cabinets

Each is one real period style, chosen so that no two share a first source, and each carries
its project's subject. "Voice" names a recipe in `js/logo.js`.

| Project | Year, maker | Period style it is built from | What carries the project | Cabinet | Voice |
|---|---|---|---|---|---|
| Scout | 1995, Midnite | National-forest fire-prevention signs: painted plywood, routed wood, a slotted fire-danger panel. Forest brown, cream, kelly green, red. [source](https://live.staticflickr.com/4429/36571829030_b6ffc5bbc3_b.jpg) | The danger-rating panel becomes a rank gauge, 1 to 5; a lookout tower in gouache | Dark green laminate, decal on the upper side | `routed` |
| Survivor Fantasy League | 1993, QPM | Kids' game-show temple sets and a 1993 toy line: gold on black, red-to-orange fade behind a black jungle silhouette, a roundel badge. [source](https://live.staticflickr.com/2225/32013533773_40dd78f424_b.jpg) | Torches and a carved idol in the roundel; team-colour bands | Black, full-height side | `stone` |
| Mutha-Flippin | 1991, Twelve-15 | The mail-order wish-book: studio product grids, letter-keyed items on coloured sweeps, bold prices. [source](https://live.staticflickr.com/5523/11501186544_f0fac6571c_b.jpg) | The grid is the inventory: thrift pieces photographed, keyed and priced | Royal blue laminate, full-height side | `block` |
| Stoic-bot | 1991, Twelve-15 | Strategy-game box of 1991: a photographed sculpted stone relief with engraved Roman capitals, sandstone and pale sky blue. [source](https://en.wikipedia.org/wiki/Civilization_(video_game)) | A relief of a seated philosopher with scrolls | Black countertop on a pedestal, decal | `incised` |
| Playoff By Committee | 1994, QPM | Colour-block team pullovers: nylon panels, sewn tackle-twill arched wordmark, sleeve stripes. [source](https://live.staticflickr.com/65535/54537883274_1d71bef79b_b.jpg) | A stitched arched wordmark; a committee ranking as a sewn-on patch | Black showcase cabinet, full-height side in photographed nylon | `varsity` |
| Chess Coach | 1989, Midnite | Fantasy chess and quest boxes: an oil-style painting of pieces duelling on the board, blackletter title on a scroll, cobalt, crimson, gold. [source](https://en.wikipedia.org/wiki/Battle_Chess) | A knight and a queen mid-move; the coach as a robed figure behind | Black sit-down cabinet, decal | `scroll` |
| FriendBets | 1990, QPM | A 1988 pinball flyer: long-exposure carnival photography on black, light trails, a chiselled red logo, yellow italic caps between double rules. [source](https://flyers.arcade-museum.com/pinballs/show/7034) | The boardwalk at night; ticket rolls | Black, full-height photographic side | `chisel` |
| Fauxcus | 1990, Twelve-15 | The face-grid guessing game: rows of painted caricature portrait cards in flip frames; red, royal blue, yellow. [source](https://live.staticflickr.com/5125/5340484571_6a16762325_b.jpg) | The focus group is the grid of faces | Red laminate, decal | `fatserif` |
| Faves n' Saves | 1990, Midnite | Designer school binders: airbrush on vinyl, abstract shapes on a diagonal; fire red, sky blue, palm green, lavender. [source](https://live.staticflickr.com/4769/38915643004_2abf07afa6_b.jpg) | Binder pockets and tabs as the sorted collections | Lavender laminate, full-height side | `ice` |
| Inkscape | 1990, QPM | Pre-digital comic books: inked line art, hand-separated flat colour, coarse dots on newsprint. | Torn panels, an empty last panel, a pen | White laminate, yellow T-moulding, decal | `toon` |
| Mark Tank | 1995, Twelve-15 | A real 1994 operator sales sheet: two inks plus a photo, a bullet list, a hot-pink novelty face and a wide techno tagline on powder blue. [source](https://flyers.arcade-museum.com/arcades/show/8236) | The cabinet pitches itself to the operator | Bare black conversion kit: marquee and bezel card only | `techno` |
| Trivi-YA! | 1990, Midnite | A party-game box of the time: a cut-paper head spilling squiggles on a textured box; red, black, yellow, teal. [source](https://live.staticflickr.com/3511/3207483222_9658bb02de_b.jpg) | The head spills question cards | Woodgrain bar-top on a pedestal | `tiles` |
| DART | 1993, QPM | A 1993 airline timetable: two colours, fine pinstripes over a dotted route map, serif small caps; navy, royal blue, yellow route dots. [source](https://live.staticflickr.com/3664/3376913921_267f16c561_b.jpg) | Route dots converge where the dart lands | Black electronic-darts cabinet | `speed` |
| Hearth | 1992, Twelve-15 | Home how-to manuals: a royal blue and gold cloth-look cover, a framed photo, numbered step drawings with fine leader lines. [source](https://archive.org/details/popularmechanics0000unse_b6n2) | A cutaway house with numbered call-outs | Black, decal | `roman` |
| Kickoff Picks | 1996, QPM | Mid-90s sports cabinets and broadcast graphics: an action-photo grid, pebbled-leather printed sides, a diagonal corner banner, bevelled slab caps, chiselled metal. [source](https://flyers.arcade-museum.com/videogames/show/2899) | Goalposts and a pick sheet; no league or team marks | Black showcase cabinet, full-height leather-texture side | `chrome` |

A project with no entry here gets a bare black conversion-kit cabinet: a marquee lettered
in one of the voices (picked from its slug) on a plain colour field, a bezel instruction
card, and no side art. That is what most real machines of the decade were.

## What a project can set

Under `arcade` in its `lantern.json` (or its entry in `projects.json`): `form`, `body`
(laminate colour), `voice`, `maker`, `year`, `marquee` (the words), `sideArt`, `marqueeArt`,
`music`. Image and audio paths are relative to the project's `site/`.

## What the screens play

**Never a screenshot, of a project or of the bay. The owner decided that.** Each project has a small
arcade game drawn for it in `js/play/`, which plays itself and acts out what the project does:

| Project | Its game |
| --- | --- |
| Chess Coach | A real opening goes wrong; the coach stops play, asks what you were after, shows the fork, takes the move back |
| Trivi-YA! | A quiz show: three podiums, a buzzer, the right answer lights up |
| Mark Tank | A pitch to five robot investors, offers and walk-outs against the clock, then five years on |
| Playoff By Committee | Five members vote teams up and down the board, then the four seeds are revealed |
| Kickoff Picks | Prop picks lock, the kick goes up, the leaderboard shuffles |
| FriendBets | Five friends place credits, the last drive plays out, the bets settle |
| Survivor Fantasy League | A draft on the shot clock, a balance-beam challenge for points, a torch goes out |
| Scout | A climb up the search ranking, week by week, with one setback |
| Mutha-Flippin | Thrift finds get a tag, comps and a price, then sell |
| Home Harmony Hub | One house, four jobs, each with time, cost and value |
| DART | Limits shrink the map, a dart lands, a plane goes |
| Faves n' Saves | Saved things fall, get a report, and are sorted into to-do or shelf |
| Stoic-bot | Worries arrive; quotes are checked, a fake one is thrown out, and calm goes up |
| Inkscape | A comic lands its hero in a trap; three friends draw three ways out |
| Fauxcus | Six opinions on a news toaster, then the report |

They share one drawing kit (`js/play/pix.js`): whole pixels, flat colours, dithered skies, dark
outlines. A project with no game yet gets a side-scroller made from its own tags and title
(`js/play/runner.js`). To give it a proper one, add a function to `js/play/` and list it in
`js/play/index.js`: it is called with the canvas, its size, and seconds into a 20 second loop.

## The room

Built from a separate pass over dated photographs of American arcades, pizza theatres,
rinks and fairground halls of 1988-1997 (about 66 usable period photos). What it has, and
what in the photos it rests on:

| Part | What is built | Evidence |
| --- | --- | --- |
| Entrance | An open mall shopfront: a coloured bulkhead, individual lit letters, a white trim line and red stripe, a pier with the hours, closed by a rolling aluminium grille. Mall tile and a lay-in ceiling outside, every third light on. | A 1986-91 chain's shopfronts; a 1992 mall concourse. |
| Machines | Projects stand apart along both walls and back to back in an island down the middle, so the floor is two aisles, not one open space. They are numbered as one loop: down the left wall, up the island, down its other face, up the right wall. Nobody sits. | The owner's direction. Period photos show rows against walls with machines touching; the island and the spacing are from memory of the era, not from a photo seen. |
| House games | Not projects; they open nothing. Three pinball tables, two basketball lanes, a stop-the-light ticket game, four claw cranes, two sit-down racers, three ball-roll alleys, and upright cabinets running five made-up games that really play themselves (`js/demos.js`). Uprights are added until no wall is bare. All names are made up. | Pinball rows by the mid-90s (one photo); ticket games in blue, purple and red cabinets (1993 and 1997 catalogues). Basketball lanes, cranes, racers and alleys are not in any photo seen: they are here because the owner wanted the room full. |
| Floor | Printed nylon carpet: a dark ground with a sparse scatter of small dulled-colour marks. It does not glow. | **Not evidenced.** The floors visible before 1998 are concrete, plain carpet, tile. The owner chose to keep a patterned carpet knowing this. |
| Walls | Charcoal ribbed wall carpet to rail height, flat blue paint above, one red stripe with a white pinline, painted plywood shapes over the machines, pennant strings across the ceiling. | A 1994 game hall (carpet-textured wall covering); stripes on bulkheads at one mid-90s venue. The shapes and pennants are the owner's direction (full and vibrant). |
| Ceiling and light | Dark lay-in ceiling, the old fluorescent panels switched off, two runs of track spots with some coloured gels, neon in a different colour on each wall, two bent-tube shapes, and a mirror ball turning over the floor with coloured pin spots on it. No blacklight. | A 1997 mall arcade had a black ceiling, one neon strip and spots. Everything brighter than that is the owner's direction: the evidenced version felt sterile to them. |
| Back of the room | A glass-fronted prize counter with small prizes priced in tickets, an electronic till, a ticket spool and a bell; a slotted wall of plush, balls and boxed toys under a lit PRIZES sign; a letter-board price list; and a steel change machine. All toy names are made up. | One 1990-93 photo of a hanging sign and a staffed change point. The prize wall, price board and change machine are not in any photo seen. |
| Air hockey | One table, made-up name Polar Glide, a rounded metal rail, goal slots, and a score gantry on one bent post so it does not block the prizes. The puck drifts on its own while the air is on. | One mid-90s venue had a table with an overhead score; the details are from memory of the era. |
| Gumball machines | Three on one stand by the way in. | Not in any photo seen. |

Signs of use rather than people: stools left at an angle, cups, tickets on the floor, balloons.
**There are no people in the room. The owner decided that**; do not add figures or crowd voices.

Left out because the photos do not show them: framed posters, murals, wet-floor signs,
checkerboard floors.

Surfaces (carpet, wall carpet, mall tile, ceiling tile, coin door, speaker grille) are
generated photographs, processed here to tile without a seam. The three pinball backglasses
are generated the same way as the cabinet prints: as a photograph of a physical piece of
period artwork (a printed glass, a transparency, a pasted-up board), never as an
"illustration in a style", which is what makes a picture read as machine-made. Every object is built from
plain shapes in `js/room.js`, in `js/cabinet.js` or in Blender, and every word in the room is set in type by the page, so no
generated image carries lettering or a three-dimensional form.

## Accessibility

See `ACCESSIBILITY.md` for the audit. When adding to the room: anything that opens or does something
needs a way to it from the floor guide, anything that moves must hold still when `calm` is set, and
blinking text changes at most two and a half times a second.

## How it is drawn

The 1990s is in what the room contains; the picture itself is drawn the way a 2026 page can:

- **Shadows** from every track spot, drawn once and kept, because nothing in the room moves.
- **Contact shading** (ambient occlusion) where surfaces meet, and four samples a pixel for clean edges.
- **Scanned materials.** The carpet's pile, the wall carpet, the terrazzo in the mall, the painted plaster, the neighbours' roller shutters and the wood are photographed surfaces from Poly Haven (public domain), each with its own relief and sheen (`assets/room/SOURCES.md`). The printed carpet pattern is dyed into the scanned pile. The ceiling tile and laminate still use relief made here.
- **Machines built in Blender.** The project cabinets and the house games are modelled in Blender, not assembled in the page. The cabinets have sides cut to a rounded profile with plastic edging, a slotted speaker panel, a marquee held by screwed metal angles, a bolted control deck, and a coin door with two mechs, a lock and a hinge. The pinball tables have legs with levelling feet, a coin door in a real recess, and bumpers, flippers and wire ramps standing on the playfield under glass. The stop-the-light game has a padded rim, sixty lamp sockets, three sloped stations with tickets hanging out, and a fluted column under a dome. The basketball lanes have a felted ball return, seamed balls, a tube-steel cage and a cord net on a sprung rim. Each carries a baked picture of where its parts shade each other. The scripts are in `tools/arcade/models/`; the page fills in the pictures, colours and lamps.
- **No sparkle.** A lit edge thinner than a pixel is caught by some pixels and missed by the next, and shows as a row of white dots. Where a surface turns sharply within one pixel its light is held down. Lamps and screens are not touched.
- **No knife edges.** Every block has a small radius; cabinet corners are turned on a curve, and the monitor sits in a well behind a sloped surround.
- **Light in the air** under each spot, a reflection in the polished mall floor, and reflections taken from head height among the machines.
- **Light from the machines.** Every marquee, screen, pinball backglass and neon tube is treated as a small lit panel, and the light they all throw on the floor, ceiling and walls is worked out on the visitor's graphics card when the page loads (`js/glow.js`). A view of the room from above says how tall everything is, so machines block light that would pass through them. It follows what is on each screen, needs no offline step, and a new cabinet is included automatically. It is an approximation: light does not bounce a second time, and the machines themselves are not lit by their neighbours.
- **A governor.** If a machine cannot hold a steady picture it gives up effects one at a time (contact shading, shadows, sharpness, the floor reflection and beams, bloom). Phones start without shadows or contact shading. `?q=high` and `?q=low` pin it.

## Not yet verified by eye

Print-dot detail and physical materials were judged from flyers at small size, not from
close-up scans. Most room photos were read from contact sheets at about 640 px, so small
detail in them is uncertain, and no photo shows the floor of a dark mid-90s mall arcade.
- **Moving dots from the mirror ball** (`js/ball.js`) are worked out where they land, on carpet, walls, ceiling and machines. They hold still for reduced motion.
- **The door is there at once.** The page opens on two still pictures of the shut shopfront, taken from the room itself (`tools/arcade/door.mjs`), and the live room fades in over them. Take them again if the shopfront, or what shows through the grille, changes much. Surfaces are prepared on the graphics card before the first frame, once each.
- **Joined-up meshes.** Still parts that share a material are merged after loading (`js/fuse.js`), so a much fuller room costs little more to draw.

## Sound

Each project plays its tune from where it stands, up to four at once. Pinball, basketball, the
stop-the-light game and the alleys each have a recorded loop that comes from their corner
(`assets/sound/`, generated effects). The change machine drops tokens.
