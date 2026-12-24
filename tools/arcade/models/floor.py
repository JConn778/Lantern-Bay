"""Machines that fill the floor: a claw crane, a sit-down racer, an alley roller, and the
plush toys that go in the crane and on the prize wall.

    python3 tools/arcade/models/floor.py [crane racer alley plush] [--preview DIR]

`art_*` faces and `tint_*` colours are filled in by the page. Writes arcade/assets/models/.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'arcade', 'assets', 'models')

def paints(arts):
    reset(); mat('tint_lam', (.4, .02, .02), .4, coat=.3); mat('black', (.014, .014, .016), .5); mat('vinyl', (.022, .022, .026), .5, coat=.2); mat('chrome', (.72, .73, .75), .3, 1); mat('steel', (.45, .46, .48), .48, 1); mat('white', (.8, .78, .72), .5)
    mat('red', (.6, .03, .02), .3, coat=.5); mat('yellow', (.8, .5, .04), .3, coat=.5); mat('tint_seat', (.5, .03, .02), .45, coat=.2); mat('felt', (.05, .012, .1), .95); mat('wood', (.42, .24, .10), .4, coat=.5); mat('balls', (.36, .17, .06), .35, coat=.6)
    mat('lamp_red', (1, .12, .05), .3); mat('lamp_warm', (1, .9, .7), .3); mat('lamp_a', (1, .2, .5), .3); mat('lamp_b', (.2, .8, 1), .3); mat('glass', (.9, .95, 1), .04, alpha=.08); mat('net', (.5, .5, .5), .5)
    for n in arts: mat(n, (.5, .5, .5), .5)
def coin_door(y, z, x=0, w=.225, h=.285):
    box('door', (w, .012, h), (x, y, z), 'black', .003)
    for sx in (-1, 1): box('entry', (.056, .008, .09), (x + sx * .054, y - .008, z + .045), 'steel', .002); box('slot', (.005, .004, .032), (x + sx * .054 + .013, y - .013, z + .065), 'black', 0); box('reject', (.024, .008, .034), (x + sx * .054 - .009, y - .013, z + .032), 'lamp_red', .002)
    box('return', (.12, .01, .046), (x, y - .007, z - .08), 'steel', .002); box('return_in', (.1, .012, .03), (x, y - .009, z - .082), 'black', .001)
def front(name, x0, x1, y, z0, z1, m): return quad(name, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], m)
def bulbs(pts, a='lamp_a', b='lamp_warm', r=.011):
    for i, p in enumerate(pts): ball('bulb', r, p, a if i % 2 else b, seg=8)

def crane():
    paints(['art_marquee', 'art_front', 'art_side']); W, Y, H = .45, .44, 1.98
    base = box('base', (2 * W, 2 * Y, .80), (0, 0, .46), 'tint_lam', .012); box('plinth', (2 * W - .05, 2 * Y - .05, .07), (0, 0, .035), 'black', .004)
    cut(base, box('chute_cut', (.26, .22, .22), (-W + .19, -Y, .34), 'black', 0)); front('art_front', -W + .03, W - .03, -Y - .0012, .53, .80, 'art_front')
    box('flap', (.25, .006, .15), (-W + .19, -Y + .025, .355), 'glass', .002, rot=(-.15, 0, 0)); box('chute_trim', (.285, .012, .02), (-W + .19, -Y - .002, .455), 'chrome', .003); coin_door(-Y + .002, .31, x=.17)
    for sx in (-1, 1): x = sx * (W + .0012); c = [(x, -Y + .02, .12), (x, Y - .02, .12), (x, Y - .02, .82), (x, -Y + .02, .82)]; quad('art_side', c if sx > 0 else [c[1], c[0], c[3], c[2]], 'art_side')
    # the control shelf
    prism('shelf', [(-Y - .17, .87), (-Y - .17, .905), (-Y + .02, .955), (-Y + .02, .84)], -W, W, 'tint_lam', .008); sl = math.atan2(.05, .19)
    cyl('joy_base', .036, .01, (-.12, -Y - .075, .936), 'black', rot=(sl, 0, 0)); rod('joy', (-.12, -Y - .075, .935), (-.12, -Y - .09, 1.025), .0055, 'chrome'); ball('joy_top', .021, (-.12, -Y - .092, 1.035), 'red'); cyl('grab_ring', .035, .012, (.13, -Y - .075, .937), 'chrome', rot=(sl, 0, 0)); cyl('grab', .027, .024, (.13, -Y - .076, .944), 'lamp_red', rot=(sl, 0, 0), bevel=.006)
    # the glass house, its corner posts, the lit ceiling and the header
    for sx in (-1, 1):
        for sy in (-1, 1): box('post', (.035, .035, .86), (sx * (W - .018), sy * (Y - .018), 1.29), 'chrome', .006)
    box('back', (2 * W - .03, .012, .86), (0, Y - .012, 1.29), 'lamp_b', 0); box('bed', (2 * W - .04, 2 * Y - .04, .02), (0, 0, .87), 'felt', 0); box('well', (.27, .27, .16), (-W + .16, -Y + .16, .945), 'glass', .002)
    front('glass', -W + .035, W - .035, -Y + .008, .87, 1.71, 'glass')
    for sx in (-1, 1): x = sx * (W - .008); quad('glass', [(x, -Y + .035, .87), (x, Y - .035, .87), (x, Y - .035, 1.71), (x, -Y + .035, 1.71)], 'glass')
    box('head', (2 * W + .02, 2 * Y + .02, .27), (0, 0, 1.845), 'tint_lam', .014); front('art_marquee', -W + .03, W - .03, -Y - .0125, 1.735, 1.955, 'art_marquee')
    for y in (-.25, .1): box('strip', (2 * W - .12, .03, .015), (0, y, 1.70), 'lamp_warm', .004)
    bulbs([(-W - .0 + i * (2 * W / 11), -Y - .017, 1.722) for i in range(12)] + [(-W + i * (2 * W / 11), -Y - .017, 1.970) for i in range(12)])
    # gantry and claw
    for sx in (-1, 1): rod('rail', (sx * (W - .07), -Y + .04, 1.665), (sx * (W - .07), Y - .04, 1.665), .008, 'chrome')
    o = [box('bar', (2 * W - .12, .03, .022), (0, .05, 1.65), 'steel', .003), box('move_trolley', (.11, .11, .06), (.05, .05, 1.63), 'black', .008), cyl('move_can', .035, .07, (.05, .05, 1.56), 'red', bevel=.008), rod('move_cord', (.05, .05, 1.36), (.05, .05, 1.56), .004, 'steel'), cyl('move_hub', .04, .045, (.05, .05, 1.345), 'chrome', bevel=.008)]
    for q in range(3):
        a = q * 2 * math.pi / 3 + .4; c, s = math.cos(a), math.sin(a); pts = [(.03, 1.34), (.085, 1.32), (.115, 1.26), (.095, 1.19), (.045, 1.155)]
        for (r0, z0), (r1, z1) in zip(pts, pts[1:]): rod('move_finger', (.05 + r0 * c, .05 + r0 * s, z0), (.05 + r1 * c, .05 + r1 * s, z1), .0065, 'chrome', 8)
    return 'crane', (1.5, -2.7, 1.7), (0, 0, 1.0), .25

def racer():
    paints(['art_marquee', 'art_screen', 'art_side']); W = .43
    # the cabinet the driver faces
    prism('hull', [(-.02, .05), (-.02, .56), (-.20, .76), (-.20, .84), (.06, .93), (.18, 1.46), (-.06, 1.52), (-.06, 1.80), (.52, 1.80), (.62, 1.6), (.62, .05)], -W, W, 'tint_lam', .012)
    for sx in (-1, 1):
        x = sx * (W + .0012); c = [(x, .0, .10), (x, .60, .10), (x, .60, 1.74), (x, .0, 1.74)]; pts = [(x, .0, .10), (x, .60, .10), (x, .60, 1.58), (x, .19, 1.45)]; quad('art_side', pts if sx > 0 else [pts[1], pts[0], pts[3], pts[2]], 'art_side')
    n = (-.976, .22); quad('art_screen', [(-.335, .060, .955), (.335, .060, .955), (.335, .1665, 1.425), (-.335, .1665, 1.425)], 'art_screen')
    for z0, y0, z1, y1 in ((.93, .052, .955, .058), (1.425, .160, 1.45, .166)): box('bezel', (2 * W - .06, .03, .03), (0, (y0 + y1) / 2 + .002, (z0 + z1) / 2), 'black', .004, rot=(-.22, 0, 0))
    for sx in (-1, 1): box('bezel', (.055, .02, .52), (sx * .365, .112, 1.19), 'black', .004, rot=(-.226, 0, 0))
    front('art_marquee', -W + .03, W - .03, -.0615, 1.555, 1.775, 'art_marquee'); bulbs([(-W + .02 + i * ((2 * W - .04) / 13), -.066, 1.54) for i in range(14)] + [(-W + .02 + i * ((2 * W - .04) / 13), -.066, 1.79) for i in range(14)])
    # dash, wheel, shifter, start
    hub = bpy.data.objects.new('hub', None); bpy.context.collection.objects.link(hub); hub.location = (0, -.27, .86); hub.rotation_euler = (math.radians(62), 0, 0)
    ps = [hoop('rim', .155, .015, (0, 0, 0), 'vinyl', seg=40, around=10), cyl('boss', .045, .035, (0, 0, -.006), 'black', bevel=.008), cyl('badge', .026, .006, (0, 0, .014), 'yellow')]
    for a in (math.pi, 0, -math.pi / 2): ps.append(rod('spoke', (.03 * math.cos(a), .03 * math.sin(a), 0), (.148 * math.cos(a), .148 * math.sin(a), 0), .011, 'steel', 8))
    parent(ps, hub); rod('column', (0, -.26, .855), (0, -.12, .80), .028, 'black', 14); rod('stick', (.27, -.14, .80), (.27, -.17, .95), .008, 'chrome'); ball('knob', .024, (.27, -.172, .96), 'black'); cyl('start', .02, .015, (-.27, -.13, .855), 'lamp_red', rot=(.33, 0, 0)); coin_door(-.024, .34)
    # base plate, pedals, seat
    box('sled', (.70, 1.45, .06), (0, -.62, .03), 'black', .012)
    for x, w in ((.10, .05), (-.05, .08)): box('pedal', (w, .015, .13), (x, -.12, .16), 'steel', .004, rot=(-.5, 0, 0))
    prism('seat_base', [(-1.18, .06), (-1.12, .30), (-.72, .33), (-.68, .06)], -.20, .20, 'black', .01); sp = [(-.62, .37), (-.70, .335), (-1.02, .33), (-1.12, .40), (-1.22, .74), (-1.27, 1.06), (-1.34, 1.05), (-1.32, .74), (-1.22, .33), (-1.08, .27), (-.66, .29)]
    prism('seat', sp, -.23, .23, 'tint_seat' if 'tint_seat' in kit.MATS else 'red', .022)
    for sx in (-1, 1): prism('bolster', [(-.70, .33), (-.70, .40), (-1.0, .43), (-1.12, .52), (-1.20, .84), (-1.30, .84), (-1.28, .50), (-1.10, .32)], sx * .235 - .03, sx * .235 + .03, 'vinyl', .014)
    cyl('head', .07, .24, (0, -1.275, 1.03), 'vinyl', axis='X', bevel=.03)
    return 'racer', (1.9, -2.9, 1.6), (0, -.3, .85), .3

def alley():
    paints(['art_marquee', 'art_score', 'art_front']); W = .37; F = -1.50
    box('kick', (2 * W - .03, 2.95, .07), (0, .0, .035), 'black', .004); prism('body', [(F, .07), (F, .62), (F + .07, .70), (.35, .80), (.45, .80), (.45, .07)], -W, W, 'tint_lam', .008); front('art_front', -W + .02, W - .02, F - .0012, .36, .61, 'art_front'); coin_door(F - .004, .21, w=.2, h=.25)
    # the lane, gutters and the hump
    lane = [(F + .30, .735)] + [(F + .30 + t, .735 + .055 * t) for t in (.5, 1.0, 1.35)]; hump = [(lane[-1][0] + .30 * q, lane[-1][1] + .16 * q * q) for q in (.25, .5, .75, 1.0)]
    prof = lane + hump; prism('lane', prof + [(hump[-1][0], .70), (F + .30, .70)], -.255, .255, 'wood', .003)
    for sx in (-1, 1):
        prism('side', [(F + .04, .62), (F + .04, .80), (F + .30, .84), (.35, .97), (1.44, 1.05), (1.44, .07), (.4, .07)], sx * (W - .015) - .014, sx * (W - .015) + .014, 'tint_lam', .006); rod('rail', (sx * (W - .015), F + .05, .815), (sx * (W - .015), .35, .985), .014, 'vinyl', 10)
    # the ball rack beside the lane
    box('rack', (.10, .62, .05), (W - .085, F + .42, .755), 'black', .01)
    for i in range(6): ball('ball', .036, (W - .085, F + .17 + i * .078, .797 + .003 * i), 'balls', seg=16)
    for i in range(2): ball('ball', .036, (-.06 + .1 * i, F + .36 + .5 * i, .775 + .028 * i), 'balls', seg=16)
    # the target: a tilted board with rings of padded rail
    hub = bpy.data.objects.new('hub', None); bpy.context.collection.objects.link(hub); hub.location = (0, .98, 1.27); hub.rotation_euler = (math.radians(47), 0, 0)
    ps = [box('board', (2 * W - .06, 1.0, .02), (0, 0, -.03), 'felt', .002)]
    for r, y, m in ((.31, -.06, 'white'), (.215, -.02, 'white'), (.135, .06, 'white'), (.062, .11, 'red'), (.055, .30, 'yellow'), (.05, .40, 'red')): ps += [lathe('ring', [(r, -.03), (r, .055), (r + .008, .06), (r + .014, .055), (r + .014, -.03)], m, seg=40)]; ps[-1].location = (0, y, 0)
    for r, y in ((.045, .11), (.04, .30), (.036, .40)): ps.append(cyl('hole', r, .004, (0, y, -.018), 'black', bevel=0))
    parent(ps, hub)
    for sx in (-1, 1):
        x = sx * (W - .012); rod('pole', (x, .42, .95), (x, .42, 1.92), .012, 'steel', 10); quad('net', [(x, .42, .97), (x, 1.38, 1.04), (x, 1.38, 1.9), (x, .42, 1.9)], 'net')
    box('back', (2 * W, .05, 1.9), (0, 1.43, 1.0), 'black', .006); prism('hood', [(.80, 1.86), (.74, 2.20), (1.46, 2.20), (1.46, 1.86)], -W, W, 'tint_lam', .01)
    n = lambda t: .80 - .06 * t - .0018; quad('art_marquee', [(-W + .03, n(.42), 1.86 + .34 * .42), (W - .03, n(.42), 1.86 + .34 * .42), (W - .03, n(.96), 1.86 + .34 * .96), (-W + .03, n(.96), 1.86 + .34 * .96)], 'art_marquee'); quad('art_score', [(-W + .03, n(.04), 1.86 + .34 * .04), (W - .03, n(.04), 1.86 + .34 * .04), (W - .03, n(.36), 1.86 + .34 * .36), (-W + .03, n(.36), 1.86 + .34 * .36)], 'art_score')
    box('under', (2 * W - .1, .3, .012), (0, 1.0, 1.853), 'lamp_warm', .002); cyl('beacon', .05, .09, (0, .95, 2.245), 'lamp_red', r2=.036, bevel=.012); bulbs([(-W + .015 + i * ((2 * W - .03) / 11), .735, 2.205) for i in range(12)])
    return 'alley', (1.7, -3.4, 2.1), (0, 0, 1.1), .3

def plush():
    """Four toys in a row, one mesh each. The page scatters copies of them."""
    paints([]); mat('tint_fur', (.6, .3, .1), 1.0); mat('pale', (.85, .78, .66), 1.0); random.seed(4); made = []
    def fur(o, k=.0012):
        o.data = o.data.copy()
        for v in o.data.vertices: v.co += v.normal * random.uniform(-k, k)
        return o
    def toy(name, x, parts):
        os_ = [fur(ball('b', r, (x + p[0], p[1], p[2]), m, scale=s, seg=16)) if m in ('tint_fur', 'pale') else ball('b', r, (x + p[0], p[1], p[2]), m, scale=s, seg=10) for r, p, s, m in parts]; made.append((name, x, os_))
    eye = lambda dx, y, z, r=.009: [(r, (sx * dx, y, z), (1, 1, 1), 'black') for sx in (-1, 1)]; T, L = 'tint_fur', 'pale'
    toy('bear', 0, [(.075, (0, 0, .075), (1, .9, 1.05), T), (.05, (0, -.032, .075), (1, .8, 1.1), L), (.062, (0, -.008, .185), (1.05, .95, .95), T), (.026, (0, -.058, .172), (1.1, .9, .8), L), (.009, (0, -.081, .180), (1.2, .8, .8), 'black')] + [(.024, (sx * .047, 0, .235), (1, .6, 1), T) for sx in (-1, 1)] + [(.027, (sx * .078, -.028, .105), (.85, 1.3, 1.2), T) for sx in (-1, 1)] + [(.034, (sx * .05, -.072, .032), (1, 1.4, 1), T) for sx in (-1, 1)] + [(.018, (sx * .05, -.115, .034), (1, .5, 1), L) for sx in (-1, 1)] + eye(.022, -.064, .198))
    toy('rabbit', .5, [(.068, (0, 0, .07), (1, .9, 1.1), T), (.044, (0, -.032, .07), (1, .8, 1.1), L), (.055, (0, -.006, .175), (1, .95, 1), T), (.02, (0, -.052, .162), (1.2, .8, .8), L)] + [(.022, (sx * .024, .004, .265), (.8, .5, 2.6), T) for sx in (-1, 1)] + [(.036, (sx * .048, -.065, .03), (.9, 1.6, .8), T) for sx in (-1, 1)] + [(.023, (sx * .068, -.03, .10), (.8, 1.2, 1.3), T) for sx in (-1, 1)] + eye(.02, -.056, .188))
    toy('squid', 1.0, [(.085, (0, 0, .125), (1, 1, 1.1), T), (.02, (0, -.082, .108), (1.4, .5, .5), 'red')] + [(.02, (sx * .032, -.076, .145), (1, .5, 1.2), L) for sx in (-1, 1)] + eye(.032, -.088, .142, .011) + [(.024, (.075 * math.cos(q * math.pi / 4 + .4), .075 * math.sin(q * math.pi / 4 + .4), .026), (1, 1, 1.2), T) for q in range(8)])
    toy('chick', 1.5, [(.08, (0, 0, .08), (1, 1, 1), T), (.056, (0, -.012, .178), (1, 1, .95), T), (.016, (0, -.07, .172), (1.1, 1.4, .6), 'yellow'), (.012, (0, 0, .237), (.6, 1, 1.6), T)] + [(.034, (sx * .078, .01, .095), (.4, 1.1, .9), T) for sx in (-1, 1)] + [(.018, (sx * .03, -.055, .008), (1, 1.6, .5), 'yellow') for sx in (-1, 1)] + eye(.022, -.06, .192))
    dg = bpy.context.evaluated_depsgraph_get(); keep = []
    for name, x, os_ in made:
        for o in os_: bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); me.transform(Matrix.Translation((-x, 0, 0))); n = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(n); keep.append((name, n)); bpy.data.objects.remove(o, do_unlink=True)
    for name in ('bear', 'rabbit', 'squid', 'chick'): join([o for n, o in keep if n == name], name)
    os.makedirs(A, exist_ok=True); p = f'{A}/plush.glb'; bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False); print('WROTE plush', os.path.getsize(p), {o.name: len(o.data.polygons) for o in bpy.context.scene.objects})
    if '--preview' in sys.argv:
        for i, o in enumerate(bpy.context.scene.objects): o.location.x = (i - 1.5) * .28
        preview(sys.argv[sys.argv.index('--preview') + 1] + '/plush.png', eye=(.2, -1.2, .45), look=(0, 0, .12), size=(700, 400), samples=20)

if __name__ == '__main__':
    pv = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    for n in [a for a in sys.argv[1:] if not a.startswith('--') and a != pv] or ['crane', 'racer', 'alley', 'plush']:
        if n == 'plush': plush(); continue
        name, eye, look, dist = globals()[n](); finish(name, f'{A}/{name}.glb', bake=1024, samples=32, distance=dist)
        if pv: preview(f'{pv}/{n}.png', eye=eye, look=look, size=(620, 620), samples=20)
