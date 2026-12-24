"""Round Trip, the stop-the-light ticket game: a drum with a padded rim, sixty lamp sockets
round a printed deck, three player stations between the titles, and a sign on a column
under a dome. The page adds the lamps themselves, because they run.

Pictures: `art_skirt` wraps the drum, `art_deck` lies on top, `art_band` wraps the sign.
Writes arcade/assets/models/ring.glb.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'arcade', 'assets', 'models', 'ring.glb')
reset()
mat('purple', (.045, .015, .19), .42, coat=.3); mat('teal', (.005, .16, .17), .4, coat=.3); mat('black', (.014, .014, .016), .5); mat('vinyl', (.02, .02, .023), .55)
mat('chrome', (.72, .73, .75), .32, 1); mat('steel', (.45, .46, .48), .5, 1); mat('gold', (.75, .5, .08), .32, .3, coat=.3); mat('ticket', (.85, .62, .12), .8); mat('grille', (.03, .03, .035), .6, .4)
for n, c in [('lamp_a', (1, .16, .1)), ('lamp_b', (1, .75, .12)), ('lamp_c', (.12, .75, .3)), ('lamp_beacon', (1, .2, .1))]: mat(n, c, .3)
mat('glass', (.9, .95, 1), .05, alpha=.1)
for n in ['art_skirt', 'art_deck', 'art_band']: mat(n, (.5, .5, .5), .5)

# ----- the drum: a recessed plinth, a printed skirt between two mouldings, a padded rim -----
lathe('plinth', [(.70, 0), (.70, .1), (.745, .115)], 'black')
lathe('foot_mould', [(.74, .10), (.772, .105), (.778, .122), (.772, .14), (.752, .145)], 'black')
lathe('art_skirt', [(.755, .14), (.738, .72)], 'art_skirt', turn=-30)
lathe('top_mould', [(.735, .715), (.756, .718), (.762, .732), (.756, .746), (.74, .75)], 'gold')
lathe('rim', [(.74, .745), (.785, .75), (.812, .768), (.82, .795), (.808, .822), (.78, .836), (.752, .832), (.748, .822)], 'vinyl')
lathe('art_deck', [(.75, .823), (.0001, .823)], 'art_deck', planar=True)
for k in range(3):                                  # joints in the skirt, hidden behind the stations' edges
    for off in (-17, 17):
        a = math.radians(90 + 120 * k + off); rod('strip', (.757 * math.cos(a), .757 * math.sin(a), .145), (.741 * math.cos(a), .741 * math.sin(a), .717), .0065, 'chrome', 8)

# ----- sixty lamp sockets, and a channel either side of them -----
for r in (.553, .647): hoop('channel', r, .0045, (0, 0, .826), 'gold', seg=96, around=6)
for k in range(60):
    a = 2 * math.pi * k / 60; cyl('socket', .0245, .012, (.6 * math.sin(a), .6 * math.cos(a), .828), 'chrome', seg=14, bevel=0)

# ----- three stations: a sloped console on the rim, a button, coin slot, speaker, tickets -----
for s, col in enumerate(['lamp_a', 'lamp_b', 'lamp_c']):
    a = math.radians(90 + 120 * s); hub = bpy.data.objects.new('hub', None); bpy.context.collection.objects.link(hub)
    hub.rotation_euler = (0, 0, a + math.pi / 2)    # local -Y faces the player
    hw = .19
    side = [(-.90, .70), (-.925, .73), (-.925, .80), (-.73, .895), (-.70, .885), (-.70, .72), (-.76, .66)]
    parts = [prism('console', side, -hw, hw, 'teal', .008)]
    slope = math.atan2(.095, .195); cy, cz = -.828, .8475; up = lambda d: (cy - d * math.sin(slope), cz + d * math.cos(slope))
    flat = (slope, 0, 0)
    parts += [box('top_plate', (.34, .17, .006), (0, *up(.003)), 'black', .003, rot=flat)]
    parts += [cyl('collar', .062, .016, (0, *up(.013)), 'chrome', rot=flat, bevel=.004), cyl('button', .05, .02, (0, *up(.026)), col, rot=flat, bevel=.008)]
    d = ball('button_dome', .0495, (0, *up(.034)), col, scale=(1, 1, .28)); d.rotation_euler = flat; parts.append(d)
    for sx in (-1, 1): parts += [cyl('screw', .005, .004, (sx * .155, *up(.007)), 'steel', rot=flat, seg=10), box('coin_plate', (.05, .05, .006), (sx * .115, *up(.008)), 'steel', .002, rot=flat), box('coin_slot', (.005, .032, .004), (sx * .115, *up(.0115)), 'black', 0, rot=flat)]
    # the panel under the console: a speaker, the ticket chute, tickets hanging out of it
    parts += [box('chute_panel', (.30, .016, .36), (0, -.756, .47), 'purple', .004, rot=(-.029, 0, 0)), box('chute', (.12, .02, .05), (0, -.768, .46), 'steel', .003), box('chute_mouth', (.085, .022, .012), (0, -.7695, .458), 'black', .001)]
    parts += [tube('tickets', [(0, -.775, .458), (0, -.80, .452), (0, -.806, .41), (0, -.80, .34), (0, -.806, .27)], .002, 'ticket')]
    for q in range(5): parts.append(box('ticket', (.052, .0016, .036), (0, -.803 - .003 * (q % 2), .438 - q * .038), 'ticket', 0, rot=((-1) ** q * .06, 0, 0)))
    for q in range(5): parts.append(box('speaker_slot', (.16, .004, .006), (0, -.7655, .60 - q * .016), 'grille', .001))
    parts += [cyl('lock', .011, .008, (.115, -.764, .33), 'chrome', axis='Y', seg=16)]
    parent(parts, hub)

# ----- the middle: a stepped base, a fluted column with chrome rings, the sign, a beacon, the dome -----
lathe('base', [(.40, .824), (.40, .838), (.36, .846), (.36, .862), (.17, .885), (.12, .905), (.0001, .905)], 'purple')
hoop('base_ring', .40, .006, (0, 0, .838), 'chrome', seg=72); hoop('base_ring2', .17, .005, (0, 0, .886), 'chrome')
lathe('column', [(.085, .9), (.07, .96), (.062, 1.1), (.066, 1.24), (.085, 1.30)], 'purple', seg=48)
for k in range(12): a = math.pi * k / 6; rod('flute', (.084 * math.cos(a), .084 * math.sin(a), .915), (.068 * math.cos(a), .068 * math.sin(a), 1.25), .005, 'gold', 6)
for z, r in [(.915, .092), (1.02, .072), (1.255, .076)]: hoop('collar', r, .006, (0, 0, z), 'chrome', seg=40)
lathe('sign_under', [(.0001, 1.285), (.17, 1.30), (.215, 1.312)], 'black', seg=64)
lathe('art_band', [(.215, 1.315), (.215, 1.475)], 'art_band', turn=0, seg=96)
lathe('sign_top', [(.217, 1.478), (.17, 1.50), (.075, 1.51), (.0001, 1.51)], 'purple', seg=64)
for z in (1.314, 1.477): hoop('sign_ring', .216, .0075, (0, 0, z), 'chrome', seg=72)
for k in range(24): a = 2 * math.pi * k / 24; ball('sign_lamp', .0085, (.224 * math.cos(a), .224 * math.sin(a), 1.4775), 'lamp_b', seg=8)
cyl('beacon_base', .055, .02, (0, 0, 1.52), 'chrome'); lathe('beacon', [(.045, 1.53), (.045, 1.575), (.032, 1.6), (.0001, 1.608)], 'lamp_beacon', seg=32)
lathe('glass', [(.085 + .415 * math.cos(math.radians(t)), .828 + .352 * math.sin(math.radians(t))) for t in range(0, 91, 6)], 'glass', seg=64); hoop('dome_ring', .502, .009, (0, 0, .832), 'chrome', seg=96); hoop('dome_neck', .086, .007, (0, 0, 1.18), 'chrome', seg=40)

p = finish('ring', OUT, distance=.18)
if p: preview(p, eye=(1.3, -2.5, 1.75), look=(0, 0, .8))
