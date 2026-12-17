# The islands

Each project in the bay gets one island. An island shows the idea of the project
as a small scene. It never shows the app itself: no screens, no screenshots, no
interface. Everything is built from scene props in `js/islands/`, at the same
scale (a person is about 0.35 units tall), and each island carries its own light
for dusk and night.

Islands are listed oldest project first. Each takes the next place in the bay
(`PLAN` in `js/terrain.js`): two columns either side of the channel you arrive
along, from the mouth of the bay down to the lantern in its south-east corner.

---

## 1. Scout: The Lookout

**The project.** A search ranking tracker for one website: where it ranks each
week, who sits above it, and what changed.

**The idea.** Keeping watch over where you stand.

**The scene.** A timber fire-lookout tower with a lit hut on top and a
searchlight sweeping the water. Five stacked-stone pillars step down the slope,
numbered one to five, with a flag on number one. A keeper at a brass telescope
trained on the lantern. A surveyor's chart table: a hand-drawn coastline with a
dashed route climbing to five numbered pins. A radio mast with a blinking red
light, a ranger's cabin, a woodpile, a pier and a red dinghy.

**At night.** The tower hut glows, the searchlight beam shows over the water.

**Motion.** The searchlight sweeps, the pennant flutters, the mast light blinks.

*Built: `lookout.js`.*

---

## 2. Survivor Fantasy League: Tribal Council

**The project.** A fantasy league for a group of friends who watch Survivor
together, with a live draft and scores that post the night each episode airs.

**The idea.** The whole league gathered around the fire.

**The scene.** A sand floor. A fire pit ringed by stones, five log benches in a
horseshoe with castaways seated in pairs, and nine tiki torches around them. A
thatched shelter on bamboo posts. A flag for each team. A carved totem with one
coloured band per team and a torch on top, beside a clay voting urn on a bamboo
stand. A small golden idol on a stump. Palms around the rim, a canoe on the beach.

**At night.** The fire and torches carry the island.

**Motion.** Flames flicker, team flags sway.

*Built: `tribal.js`.*

---

## 3. Mutha Flippin: The Flip Yard

**The project.** An inventory app for reselling a thrift haul: every piece
identified, priced from real resale listings, and tracked until it sells.

**The idea.** Buy it, tag it, ship it.

**The scene.** A paved lot. A brick thrift shop with a striped awning, a lit
window full of rails and a THRIFT sign on the roof. Three chrome racks of hung
shirts in mixed colours, some with price tags. A tagging table with folded
stacks and a cash box. A giant $25 price tag leaning by the shop. A two-tone van
with FLIP on the side, rear doors open, half loaded with shipping boxes. A
person carrying a box, a shopper at a rack, a keeper at the table. String lights
on poles over the yard, parking lines, an OPEN sign. Boxes stacked at the end of
the pier waiting for a boat.

**At night.** String lights and the shop window.

**Motion.** None needed; the string lights do the work.

*Built: `flipyard.js`.*

---

## 4. Comic Create: The Trap and the Escape

**The project.** A drawing game for phones. One player draws the first panels
of a comic strip that lands a character in a trap and leaves the last panels
blank. Friends each draw their own way out, so one trap grows many escapes.

**The idea.** One trap, many ways out.

**The scene.** A giant comic strip stands across the island as a row of tall
panel frames on timber legs. The first two panels are inked: a little character
walks along a cliff path, then dangles from a branch above snapping jaws. From
the trap panel the strip forks into three short rows, each a different escape:
one finished (the character flies off holding an umbrella), one half drawn, one
still blank with a giant pencil leaning on it and an artist up a ladder. A
house-sized ink pot with a quill, a puddle of ink spilling from it. Stepping
stones shaped like speech bubbles leading up from the pier. Paper sheets pinned
to a line like washing.

**At night.** Clamp lamps over each panel; the blank panel glows under a work light.

**Motion.** The giant pencil sketches a slow line on the blank panel.

*Built: `comic.js`.*

---

## 5. Stoic Bot: The Stoa on the Hill

**The project.** A tool for thinking a situation through with Stoic philosophy,
where every claim about what the Stoics said is checked, word for word, against
the source text before you see it.

**The idea.** Nothing is said that can't be shown in the source.

**The scene.** The tallest island. On the hilltop, a marble stoa: a long
colonnade of Doric columns under a tiled roof. Behind it, a reading room with
open shelves of scrolls, the whole library of sources. In front, a philosopher
at a stone lectern speaking to two listeners on a bench. Beside the lectern a
large bronze balance: on one pan a stone tablet (the answer), on the other an
open scroll (the passage it came from), sitting level. A scribe at a table with
a magnifying lens, checking a scroll line by line. A marble path winds down to
the shore past cypresses and olive trees.

**At night.** Bronze braziers on tripods along the colonnade.

**Motion.** The balance settles slowly to level, brazier flames flicker.

*Built: `stoa.js`.*

---

## 6. Faves n' Saves: The Sorting House

**The project.** It finally deals with the reels, videos and code repos you
saved: a short research report on each one, then you sort them into a ranked
To-Do list or a Reference shelf.

**The idea.** Everything you saved washes up, gets looked at, and gets put away.

**The scene.** Bottles with rolled notes drift into a small cove and gather in a
net at the end of a jetty. A keeper hauls them into a weathered sorting hut with
a desk lamp in the window, where a researcher reads a note under a magnifier.
Out of the hut run two paths. One leads to a tall ladder-like board of numbered
pegs, the To-Do list, with notes hung in order from top to bottom. The other
leads to an open-air bookcase with a slate roof, the Reference shelf, its rows
of jars and books neatly labelled. A long red bookmark ribbon flies from the
hut's roof like a pennant.

**At night.** The desk lamp in the hut window and a lantern at the end of the jetty.

**Motion.** Bottles bob in the cove, the bookmark ribbon streams in the wind.

*Built: `sorting.js`.*

---

## 7. Fauxcus: The Focus Group Room

**The project.** A synthetic focus group: describe a concept, cast a room of
personas, watch a moderated session play out, then read the report.

**The idea.** A room of people reacting to your idea while you watch from behind the glass.

**The scene.** A modern single-storey pavilion with one wall of glass. Inside, a
round table with eight seated figures, each a different colour and build, and a
moderator standing at a flip chart. On the table's centre, the concept: a small
glowing box. Behind the room, a darker observation booth through a one-way
mirror, where two observers sit at a desk with notepads. A water cooler, a
plant, a coat stand. Outside, a tidy lawn and a path of square pavers.

**At night.** The meeting room glows warm; the observation booth stays dark.

**Motion.** Around the table, one persona at a time raises a hand.

*Built: `focus.js`.*

---

## 8. FriendBets: The Boardwalk Book

**The project.** Friendly wagers in play credits among five friends on college
football: spreads, totals, exact scores and props, settled from final scores.

**The idea.** A friendly book run on the boardwalk.

**The scene.** A timber boardwalk along the shore. A striped booth with a chalk
odds board showing plain lines (HOME −3.5, O/U 47.5, no team names). A table
stacked with towers of coloured chips. Five friends around a picnic table. A
pickup tailgate with a pop-up canopy and a grill. A goalpost on the sand. A
giant coin on a pedestal for the toss. Pennant bunting along the boardwalk rail.

**At night.** A bulb-lit marquee over the booth and the tailgate lights.

**Motion.** The giant coin flips and lands.

*Built: `boardwalk.js`.*

---

## 9. Chess Coach: The Chess Garden

**The project.** A coach for after the game. It reviews your games with an
engine, but it asks why you played a move before it judges it.

**The idea.** Looking back over a game together.

**The scene.** A giant chessboard set into a garden plaza, pieces mid-game
(the position from a famous public-domain game). On the board, one glowing
arrow shows the better move. At the board's edge a coach and a player stand
side by side, the coach pointing at a piece. Under a pergola, two people at a
café table go over the same position on a small board. A giant chess clock on a
stone plinth. Clipped hedges around the plaza.

**At night.** Lamp posts around the board; the arrow glows.

**Motion.** A piece glides along the arrow and back.

*Built: `chessgarden.js`.*

---

## 10. Fantasy Football Playoff By Committee: The Stadium

**The project.** A playoff seeding for a fantasy football league that weighs
more than the standings, decided like a selection committee.

**The idea.** A season settled by committee, in a stadium.

**The scene.** The bay's largest island. A lit stadium with a striped field
and painted end zones, four light towers, a trophy at the south gate, an
old-school scoreboard (HOME 24, GUEST 21, fourth quarter) and a hand-painted
playoff bracket on a billboard by the beach. Autumn trees around it, a pier.

**At night.** The light towers flood the field.

*Built: `stadium.js`.*

---

## 11. Kickoff Picks: The Halftime Party

**The project.** A phone-first prop-bet game for a big-game watch party: 25
picks per player, groups of friends and family, and a live leaderboard graded
as the answers come in. Started 2026-01-08.

**The idea.** The watch party where everyone is holding a betting slip.

**The scene.** A night beach party in deep purple, orange and gold. An outdoor
stage with a lit arch and speaker stacks, empty of performers. A huge paper
betting slip unrolled down a frame like a banner, with rows of round pick
pills, some ticked. Three party tables, each under its own colour of pennants,
one per group. A tall leaderboard tower of glowing bars. A cooler, a grill and
a row of folding chairs facing the stage.

**At night.** The stage arch and spotlights, string lights over the tables, the
leaderboard bars.

**Motion.** Spotlights sweep the sky and the leaderboard bars reshuffle.

*Built.*

---

## 12. Home Harmony Hub: The House Half Done

**The project.** A planner for home projects: describe a room or a yard and get
a forecast of time, cost, DIY versus hiring a pro and the value it adds, then
rank every project, keep an inspiration board and ask a consultant chat for
help. Started 2026-03-20.

**The idea.** A home caught halfway through its makeover.

**The scene.** A cottage split down the middle: one half finished and warm, the
other in scaffolding with bare studs. A blueprint table out front with
dimension lines and a lamp. An inspiration board on an easel with pinned
photos and a fan of paint swatches. A garden half landscaped, with fresh sod,
a wheelbarrow and a young tree. A signpost with three arrows marked High,
Medium and Low. A homeowner and a contractor holding a tape measure between
them.

**At night.** Warm windows in the finished half, a work light on the
scaffold, the blueprint lamp.

**Motion.** A small hoist lifts a bundle of roof tiles up the scaffold and
lowers it again.

*Built.*

---

## 13. Wanderlust Weaver: The Dart and the Map

**The project.** A spontaneous trip picker: set strict limits (from where,
budget, dates, flight time, distance, what must be nearby), then throw a dart
and it picks one destination that fits, with real flights and things to do.
Started 2026-04-20.

**The idea.** Throwing a dart at a map, with rules.

**The scene.** A giant world map laid flat as a plaza (simple continents, no
labels). A dart standing in it with a red pin beside it. A split-flap
departures board on posts. Brass compass rings around the map marking the
distance limit. A stack of suitcases and a traveller with a backpack. A
seaplane tied up at the pier.

**At night.** The departures board glows, lamps around the map's edge, the
pin's light.

**Motion.** The dart arcs out, lands somewhere new on the map and the pin pops
up; the departures board flips.

*Built.*

---

## 14. Trivi-YA!: Trivia Night

**The project.** A trivia round builder: give it a topic, shape the question
types, difficulty and length, edit every question and its sources, then play
it on the couch, solo or in teams, with forgiving answer checking and a
scoreboard. Started 2026-05-06.

**The idea.** Trivia night on a living-room stage.

**The scene.** An open-air living room on a stage: a big couch facing a large
question board, two team podiums with buzzers and flip score counters, a host
lectern with a fanned deck of question cards. A giant mixing-desk fader marked
from 0.1 to 10 for difficulty. A tall hourglass timer. Players on the couch,
one leaning forward with an answer.

**At night.** The question board glows, buzzer lights on the podiums, a floor
lamp by the couch.

**Motion.** A buzzer lights, the score counter flips and the top question card
turns over.

*Built.*

---

## 15. Mark Tank: The Mansion in the Woods

**The project.** A pitch game: pitch a business to five AI investors, haggle
against the clock, then take a deal or walk away, and see where the company
stands five years on. In Spot the Fraud, an AI founder does the pitching and
the players decide whether to invest. Started 2026-12-10.

**The idea.** The investors' house, where the pitch is made.

**Where.** Not an island. It stands on the mainland behind the lantern, in the
woods at seven o'clock from where the keeper first looks out (bearing 155°,
about 48 out), on a levelled clearing with a gap in the trees toward the
lantern so the keeper can see it.

**The scene.** A modern mansion of stone, glass and dark timber among the trees,
with a pool and a helicopter on the lawn. On the terrace, five empty leather
chairs in an arc face one brass mark, a briefcase left on it, and an easel
holds a chart that climbs. A gravel drive runs from the forecourt, past a dark
car, between two gate lamps and away into the trees. No people, no faces and
no show branding: the investors are only their empty chairs.

**At night.** The glass front and the upper windows glow, a spotlight on a stand
lights the mark, the pool, helipad and gate lamps shine.

**Motion.** None; it is a still house in still woods.

**Launching.** The game runs only on the keeper's own computer (`local` in
`projects.json`). Its card shows "Launch the app" only in a browser that has
opened the bay once with `?home`; `?away` takes the mark off again. Visitors
see the card with no button.

*Built: `mansion.js`.*
