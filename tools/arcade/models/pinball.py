"""A pinball table: sloped cabinet on four legs, a playfield with real parts under glass,
and a backbox with a recessed backglass, speaker panel and score display.

Picture faces are left as named materials (`art_*`) for the page to fill: the backglass,
the score display, the playfield print and the two cabinet sides. `tint_*` materials are
recoloured per table. Writes arcade/assets/models/pinball.glb.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from kit import *

OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'arcade', 'assets', 'models', 'pinball.glb')
reset()
mat('tint_body', (.06, .08, .25), .45, coat=.3); mat('black', (.015, .015, .018), .45, coat=.2); mat('black_matte', (.02, .02, .022), .8)
mat('chrome', (.82, .83, .85), .18, 1); mat('steel', (.55, .56, .58), .38, 1); mat('rubber', (.02, .02, .02), .7); mat('rubber_red', (.6, .04, .03), .55); mat('rubber_white', (.85, .84, .8), .6)
mat('white', (.86, .85, .8), .35, coat=.4); mat('tint_cap', (.8, .1, .08), .25, coat=.6); mat('tint_plastic', (.9, .65, .1), .3, coat=.5); mat('grille', (.03, .03, .035), .6, .4)
mat('lamp_red', (.4, .02, .01), .3, emit=(1, .12, .05), emit_k=3); mat('lamp_start', (.9, .8, .3), .3, emit=(1, .85, .35), emit_k=2.5); mat('card', (.9, .88, .8), .6)
mat('glass', (.9, .95, 1), .03, alpha=.08)
for n in ['art_backglass', 'art_dmd', 'art_playfield', 'art_sideL', 'art_sideR']: mat(n, (.5, .5, .5), .5)

W, Lh = .57, .66                                   # half the length; the player stands at -Y
FB, FT, BB, BT = .56, .92, .62, 1.08               # heights: front bottom and top, back bottom and top
slope = math.atan2(BT - FT, 2 * Lh)

# ----- cabinet: a wedge, hollowed from the top for the playfield -----
cab = prism('cabinet', [(-Lh, FB), (Lh, BB), (Lh, BT), (-Lh, FT)], -W / 2, W / 2, 'tint_body', .004)
well = prism('well', [(-Lh + .03, FT - .075), (Lh - .03, BT - .075), (Lh - .03, BT + .05), (-Lh + .03, FT + .05)], -W / 2 + .02, W / 2 - .02, 'black_matte', 0); cut(cab, well)
door_cut = box('door_cut', (.27, .02, .3), (0, -Lh, .745), 'black', 0); cut(cab, door_cut)
# side art, a hair proud of each side, and the playfield print on the floor of the well
for sx, n in [(-1, 'art_sideL'), (1, 'art_sideR')]:
    x = sx * (W / 2 + .0008); c = [(x, -Lh + .012, FB + .012), (x, Lh - .012, BB + .012), (x, Lh - .012, BT - .03), (x, -Lh + .012, FT - .03)]
    quad(n, c if sx > 0 else [c[1], c[0], c[3], c[2]], n)

# ----- legs: chrome angle, two bolts each, a levelling foot -----
for sx in (-1, 1):
    for sy, top in ((-1, FB + .26), (1, BB + .26)):
        x, y = sx * (W / 2 + .004), sy * (Lh + .004)
        box('leg_a', (.004, .042, top), (x, y - sy * .021, top / 2), 'chrome', .001); box('leg_b', (.042, .004, top), (x - sx * .021, y, top / 2), 'chrome', .001)
        cyl('foot', .024, .012, (x - sx * .014, y - sy * .014, .006), 'rubber'); cyl('foot_rod', .006, .05, (x - sx * .014, y - sy * .014, .03), 'steel')
        for k in (0, 1): cyl('bolt', .009, .008, (x - sx * .02, y + sy * .004, top - .05 - k * .11), 'chrome', axis='Y', seg=6)

# ----- rails, lockdown bar, glass -----
for sx in (-1, 1): box('rail', (.022, 2 * Lh - .01, .012), (sx * (W / 2 - .008), 0, (FT + BT) / 2 + .003), 'steel', .002, rot=(slope, 0, 0))
box('lockbar', (W + .03, .055, .034), (0, -Lh + .012, FT + .006), 'steel', .012, rot=(slope, 0, 0), segs=4)
gl = quad('glass', [(-W / 2 + .02, -Lh + .04, FT - .004 + .04 * math.tan(slope)), (W / 2 - .02, -Lh + .04, FT - .004 + .04 * math.tan(slope)), (W / 2 - .02, Lh - .03, BT - .012), (-W / 2 + .02, Lh - .03, BT - .012)], 'glass')

# ----- the front: coin door in its recess, start button, plunger; flipper buttons on the sides -----
y0 = -Lh
box('door', (.25, .012, .28), (0, y0 + .004, .745), 'black', .003)
for sx in (-1, 1):
    box('entry', (.06, .008, .092), (sx * .06, y0 - .004, .79), 'steel', .002); slot = box('slotcut', (.005, .02, .03), (sx * .06 + .014, y0 - .008, .805), 'black', 0); 
    box('reject', (.026, .008, .036), (sx * .06 - .01, y0 - .009, .778), 'lamp_red', .002)
    cyl('flip_bezel', .02, .008, (sx * (W / 2 + .003), -Lh + .1, FT - .05), 'chrome', axis='X'); cyl('flip_btn', .013, .014, (sx * (W / 2 + .007), -Lh + .1, FT - .05), 'tint_cap', axis='X')
box('return', (.14, .01, .05), (0, y0 - .003, .66), 'steel', .002); box('return_in', (.12, .012, .034), (0, y0 - .005, .658), 'black_matte', .001)
cyl('lock', .011, .012, (.095, y0 - .004, .745), 'chrome', axis='Y')
cyl('start', .016, .012, (-.215, y0 - .004, FT - .07), 'lamp_start', axis='Y'); cyl('start_ring', .021, .006, (-.215, y0 - .002, FT - .07), 'chrome', axis='Y')
cyl('plunger_house', .02, .03, (.215, y0 - .012, FT - .06), 'steel', axis='Y'); cyl('plunger_rod', .006, .1, (.215, y0 - .07, FT - .06), 'chrome', axis='Y'); cyl('plunger_knob', .017, .03, (.215, y0 - .125, FT - .06), 'black', axis='Y', bevel=.005)

# ----- the playfield and what stands on it. Built flat about the origin, then laid on the slope. -----
pf = bpy.data.objects.new('pf', None); bpy.context.collection.objects.link(pf)
pf.location = (0, 0, (FT + BT) / 2 - .072); pf.rotation_euler = (slope, 0, 0)
PW, PL = W - .045, 2 * Lh - .07
parts = [quad('art_playfield', [(-PW / 2, -PL / 2, 0), (PW / 2, -PL / 2, 0), (PW / 2, PL / 2, 0), (-PW / 2, PL / 2, 0)], 'art_playfield')]
P = lambda *a, **k: parts.append(a[0](*a[1:], **k)) or parts[-1]
P(box, 'apron', (PW, .15, .026), (0, -PL / 2 + .075, .013), 'black', .004)
for sx in (-1, 1): P(box, 'apron_card', (.11, .075, .002), (sx * .13, -PL / 2 + .075, .027), 'card', 0)
P(box, 'shooter_wall', (.006, PL - .34, .028), (PW / 2 - .045, -.14, .014), 'white', .001)
P(ball, 'pinball', .0135, (PW / 2 - .022, -PL / 2 + .17, .0135), 'chrome')
P(box, 'backboard', (PW, .012, .09), (0, PL / 2 - .006, .045), 'black', .002)
for sx in (-1, 1):
    # flipper, its rubber, the slingshot above it and the lane guide beside it
    f = P(box, 'flipper', (.078, .02, .02), (sx * .068, -.39, .012), 'white', .008, rot=(0, 0, -sx * .5), segs=3)
    P(box, 'flipper_rubber', (.082, .024, .008), (sx * .068, -.39, .012), 'rubber_red', .004, rot=(0, 0, -sx * .5))
    P(cyl, 'flipper_pin', .008, .026, (sx * .1, -.372, .013), 'steel')
    tri = [(sx * .13, -.30), (sx * .185, -.15), (sx * .205, -.31)]
    for (px, py) in tri: P(cyl, 'sling_post', .006, .03, (px, py, .015), 'white'); P(cyl, 'sling_cap', .009, .004, (px, py, .032), 'steel')
    P(tube, 'sling_band', [(x, y, .016) for x, y in tri], .0035, 'rubber_white', closed=True)
    P(box, 'sling_plastic', (.07, .15, .003), (sx * .176, -.25, .034), 'tint_plastic', .001, rot=(0, 0, sx * .18))
    P(tube, 'lane_wire', [(sx * .225, -.12, .012), (sx * .228, -.3, .012), (sx * .19, -.38, .012), (sx * .12, -.4, .012)], .003, 'steel')
    P(tube, 'outlane_wire', [(sx * .2, -.33, .012), (sx * .15, -.385, .012)], .003, 'steel')
for (bx, by) in [(-.085, .3), (.075, .345), (-.005, .2)]:
    P(cyl, 'bumper_skirt', .034, .006, (bx, by, .006), 'white'); P(cyl, 'bumper_body', .026, .034, (bx, by, .022), 'white'); P(cyl, 'bumper_ring', .031, .006, (bx, by, .036), 'steel'); P(cyl, 'bumper_cap', .037, .014, (bx, by, .047), 'tint_cap', bevel=.005)
for k in range(4): P(box, 'target', (.024, .005, .03), (-.19 + k * .034, .06 + k * .012, .015), ['tint_cap', 'white'][k % 2], .001, rot=(0, 0, .34))
for (px, py) in [(-.2, .44), (.16, .47), (.0, .49), (-.12, .1), (.14, .12), (.2, .28), (-.215, .25)]:
    P(cyl, 'post', .0055, .03, (px, py, .015), 'white', bevel=0); P(cyl, 'post_rubber', .0085, .008, (px, py, .017), 'rubber', bevel=.003)
for k in range(3): P(box, 'rollover_guide', (.004, .07, .02), (-.06 + k * .06, .5, .01), 'white', .001)
# a wire ramp: two rods rising from the left, round the back, and down the right
ramp = [(-.17, -.05, .012), (-.19, .1, .05), (-.2, .3, .075), (-.14, .5, .08), (0, .55, .08), (.14, .5, .078), (.19, .3, .07), (.185, .05, .05), (.17, -.08, .035)]
for off in (-.012, .012): P(tube, 'ramp_rail', [(x + off * (1 if x < 0 else -1) * 0 + off, y, z) for x, y, z in ramp], .0028, 'steel')
for (x, y, z) in ramp[1:-1:2]: P(tube, 'ramp_tie', [(x - .016, y, z), (x - .014, y, z - .012), (x + .014, y, z - .012), (x + .016, y, z)], .0022, 'steel')
for (x, y, z) in [ramp[2], ramp[4], ramp[6]]: P(cyl, 'ramp_post', .004, z, (x, y, z / 2), 'steel')
parent(parts, pf)

# ----- backbox: neck, box, recessed backglass, speaker panel with the score display -----
BX, BZ0, BZ1, BY0, BY1 = .72, 1.12, 1.87, Lh - .225, Lh + .005
box('neck', (.42, .19, .12), (0, Lh - .12, 1.07), 'tint_body', .004)
head = box('backbox', (BX, BY1 - BY0, BZ1 - BZ0), (0, (BY0 + BY1) / 2, (BZ0 + BZ1) / 2), 'tint_body', .006)
split = BZ0 + .2
cut(head, box('glass_cut', (BX - .05, .03, BZ1 - split - .035), (0, BY0, (split + .01 + BZ1 - .025) / 2), 'black', 0))
cut(head, box('panel_cut', (BX - .05, .02, split - BZ0 - .03), (0, BY0, (BZ0 + .02 + split - .01) / 2), 'black', 0))
gw, gz0, gz1 = BX - .056, split + .013, BZ1 - .028
quad('art_backglass', [(-gw / 2, BY0 + .012, gz0), (gw / 2, BY0 + .012, gz0), (gw / 2, BY0 + .012, gz1), (-gw / 2, BY0 + .012, gz1)], 'art_backglass')
box('lift_channel', (gw, .01, .012), (0, BY0 + .006, gz0 - .003), 'black', .002)
pz = (BZ0 + .02 + split - .01) / 2
box('speaker_panel', (BX - .056, .006, split - BZ0 - .036), (0, BY0 + .009, pz), 'black', .001)
quad('art_dmd', [(-.16, BY0 + .004, pz - .045), (.16, BY0 + .004, pz - .045), (.16, BY0 + .004, pz + .045), (-.16, BY0 + .004, pz + .045)], 'art_dmd')
box('dmd_frame', (.34, .004, .11), (0, BY0 + .0068, pz), 'black_matte', .001)
for sx in (-1, 1):
    cyl('speaker', .058, .006, (sx * .255, BY0 + .005, pz), 'grille', axis='Y'); cyl('speaker_ring', .064, .005, (sx * .255, BY0 + .0065, pz), 'black', axis='Y', bevel=.002)
    for r in (.018, .034, .048): cyl('speaker_rib', r, .003, (sx * .255, BY0 + .0025, pz), 'black_matte', axis='Y', seg=32, bevel=0)
box('topper', (BX + .03, BY1 - BY0 + .03, .02), (0, (BY0 + BY1) / 2, BZ1 + .008), 'black', .004)
for sx in (-1, 1): box('hinge', (.012, .05, .09), (sx * (.21 + .006), Lh - .1, 1.12), 'steel', .002)

# ----- freeze, shade, export -----
objs = freeze()
solid = [o for o in objs if not o['art'] and o.name != 'glass']
body = join(solid, 'pinball')
if '--no-bake' not in sys.argv: bake_ao(body, 1024, 40, .22)
os.makedirs(os.path.dirname(OUT), exist_ok=True); export(OUT)
print('WROTE', os.path.getsize(OUT), 'bytes', 'tris', sum(len(p.vertices) - 2 for p in body.data.polygons))
if '--preview' in sys.argv: preview(sys.argv[sys.argv.index('--preview') + 1])
