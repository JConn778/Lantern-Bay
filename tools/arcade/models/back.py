"""The back of the room: the prize counter, the prize wall behind it, the change machine and
the air hockey table.

    python3 tools/arcade/models/back.py [counter prizewall change hockey trinkets] [--preview DIR]

`art_*` faces and `tint_*` colours are filled in by the page (arcade/js/back.js), which also
fills the wall's shelves. A part named `move_` stays separate so the page can move it.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../arcade/assets/models'))

def paints(*arts):
    reset(); mat('tint_lam', (.30, .02, .05), .38, coat=.4); mat('trim', (.75, .06, .05), .35, coat=.4); mat('black', (.014, .014, .016), .5); mat('rubber', (.02, .02, .022), .8); mat('chrome', (.72, .73, .76), .22, 1); mat('steel', (.46, .47, .50), .42, .95); mat('alu', (.62, .63, .66), .34, .9); mat('hole', (.002, .002, .002), 1)
    mat('white', (.82, .80, .74), .5); mat('cream', (.62, .57, .46), .5); mat('grey', (.16, .16, .18), .5); mat('wood', (.36, .19, .08), .38, coat=.5)
    for n, c in (('c_red', (.72, .03, .02)), ('c_yellow', (.86, .52, .03)), ('c_blue', (.03, .16, .62)), ('c_green', (.04, .42, .10)), ('c_pink', (.78, .06, .30)), ('c_orange', (.85, .20, .02))): mat(n, c, .3, coat=.5)
    mat('lamp_warm', (1, .92, .76), .3); mat('lamp_green', (.1, 1, .3), .3); mat('lamp_red', (1, .1, .05), .3); mat('glass', (.9, .95, 1), .04, alpha=.08)
    for a in arts: mat('art_' + a, (.5, .5, .5), .5)
front = lambda n, x0, x1, y, z0, z1, m: quad(n, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], m)
COL = ['c_red', 'c_yellow', 'c_blue', 'c_green', 'c_pink', 'c_orange']

# ---------- the small things in the case, each about a hand wide ----------
def t_yoyo(c, d):
    r = [lathe('yo', [(.0004, 0), (.022, 0), (.026, .004), (.026, .009), (.008, .012), (.008, .015), (.026, .018), (.026, .023), (.022, .027), (.0004, .027)], c, 24)]; return r + [cyl('hub', .010, .002, (0, 0, .0278), d, bevel=0)]
def t_top(c, d): return [lathe('top', [(.0004, 0), (.004, .006), (.024, .026), (.026, .034), (.016, .040), (.005, .043), (.004, .060), (.0004, .061)], c, 24), hoop('band', .0255, .0022, (0, 0, .031), d, 24, 5)]
def t_car(c, d):
    o = [box('car', (.032, .066, .013), (0, 0, .013), c, .004, segs=3), box('cab', (.026, .030, .012), (0, .004, .024), 'black', .005, segs=3), box('roof', (.022, .022, .003), (0, .004, .0305), c, .001)]
    return o + [cyl('w', .0085, .036, (0, y, .0085), 'rubber', axis='X', seg=14) for y in (-.020, .021)]
def t_dice(c, d):
    o = []
    for x, y, z, r in ((-.014, 0, .0125, .3), (.017, .006, .0125, 1.0), (.002, -.002, .037, .6)): o.append(box('die', (.025, .025, .025), (x, y, z), c, .004, rot=(0, 0, r), segs=3))
    return o
def t_whistle(c, d): return [cyl('w', .014, .017, (0, 0, .0145), c, axis='X', seg=20), box('m', (.017, .030, .010), (0, -.022, .022), c, .002), hoop('r', .007, .0014, (0, .018, .020), 'chrome', 16, 5, rot=(0, math.radians(90), 0))]
def t_shades(c, d): return [hoop('l', .017, .0034, (-.021, 0, .020), c, 20, 6, rot=(math.radians(80), 0, 0)), hoop('l', .017, .0034, (.021, 0, .020), c, 20, 6, rot=(math.radians(80), 0, 0)), cyl('g', .016, .002, (-.021, 0, .020), 'black', rot=(math.radians(80), 0, 0), seg=18, bevel=0), cyl('g', .016, .002, (.021, 0, .020), 'black', rot=(math.radians(80), 0, 0), seg=18, bevel=0), box('arm', (.003, .055, .004), (-.040, .027, .026), c, .001), box('arm', (.003, .055, .004), (.040, .027, .026), c, .001)]
def t_spring(c, d):
    n = 44; return [tube('spring', [(.017 * math.cos(k * .9), .017 * math.sin(k * .9), .003 + k * .001) for k in range(n)], .0014, c, seg=4)]
def t_ball(c, d): return [ball('b', .018, (0, 0, .018), c, seg=18), hoop('s', .0181, .0012, (0, 0, .018), d, 20, 4, rot=(.6, .3, 0))]
def t_duck(c, d): return [ball('body', .023, (0, .004, .019), 'c_yellow', (1, 1.25, .82), 18), ball('head', .0145, (0, -.012, .044), 'c_yellow', seg=16), ball('beak', .0065, (0, -.027, .042), 'c_orange', (1.2, 1, .5), 10), ball('eye', .0022, (-.008, -.022, .049), 'black', seg=8), ball('eye', .0022, (.008, -.022, .049), 'black', seg=8), ball('tail', .008, (0, .030, .030), 'c_yellow', (1, 1, 1.3), 10)]
def t_rings(c, d): return [o for k in range(3) for o in (hoop('ring', .009, .0018, ((k - 1) * .023, 0, .012), 'chrome', 16, 5, rot=(math.radians(90), 0, 0)), ball('gem', .0062, ((k - 1) * .023, 0, .0235), COL[k * 2 % 6], seg=10))]
TOYS = [t_yoyo, t_top, t_car, t_dice, t_whistle, t_shades, t_spring, t_ball, t_duck, t_rings]

def trinkets():
    """One of each small prize. The page lays them out in the case and gives each its colour."""
    import kit
    paints(); mat('tint_fur', (.8, .8, .8), .3, coat=.5); done = []
    for f in TOYS:
        f('tint_fur', 'white'); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); new = []
        for o in [o for o in bpy.context.scene.objects if o not in done]: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); new.append((o, bpy.data.objects.new(o.name, me)))
        for o, q in new: bpy.data.objects.remove(o, do_unlink=True); bpy.context.collection.objects.link(q)
        done.append(join([q for _, q in new], f.__name__[2:]))
    path = f'{A}/trinkets.glb'; bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False); print('WROTE trinkets', os.path.getsize(path), 'tris', sum(len(p.vertices) - 2 for o in done for p in o.data.polygons))

def counter():
    paints('tag', 'case', 'keys', 'till'); W, D = 1.45, .33; mat('case', (.82, .80, .74), .5)
    box('plinth', (2 * W - .08, .56, .10), (0, .02, .05), 'black', .004); box('kick', (2 * W - .07, .004, .085), (0, -.262, .052), 'steel', .001)
    box('lower', (2 * W, 2 * D, .23), (0, 0, .215), 'tint_lam', .010, segs=3); box('stripe', (2 * W + .006, 2 * D + .006, .034), (0, 0, .215), 'trim', .004)
    # the case: three glazed bays; the fourth is solid, under the till
    X0, X1, Z0, Z1 = -W + .02, .70, .335, .930; n = 3; bay = (X1 - X0) / n
    box('floor', (X1 - X0, 2 * D - .03, .012), ((X0 + X1) / 2, 0, Z0), 'case', .002); box('rear', (X1 - X0, .012, Z1 - Z0), ((X0 + X1) / 2, D - .03, (Z0 + Z1) / 2), 'case', 0); box('solid', (W - X1, 2 * D, Z1 - Z0 + .01), ((W + X1) / 2, 0, (Z0 + Z1) / 2), 'tint_lam', .006); front('case_art', X1 + .05, W - .04, -D - .0012, .43, .86, 'art_case')
    box('endcap', (.022, 2 * D, Z1 - Z0 + .01), (-W + .011, 0, (Z0 + Z1) / 2), 'tint_lam', .004)
    for i in range(n + 1): x = X0 + i * bay; box('post', (.022, .022, Z1 - Z0), (x + (.011 if i == 0 else -.011 if i == n else 0), -D + .011, (Z0 + Z1) / 2), 'chrome', .004, segs=3)
    for z, h in ((Z0 + .008, .024), (Z1 - .008, .024)): box('sill', (X1 - X0, .024, h), ((X0 + X1) / 2, -D + .012, z), 'chrome', .004, segs=3)
    front('glass', X0 + .01, X1 - .01, -D + .004, Z0 + .02, Z1 - .02, 'glass'); shelf = .645; box('shelf', (X1 - X0 - .03, .40, .008), ((X0 + X1) / 2, .08, shelf), 'case', .001); box('strip', (X1 - X0 - .06, .022, .014), ((X0 + X1) / 2, -D + .040, Z1 - .024), 'lamp_warm', .003)
    for z, y in ((Z0 + .026, -D + .035), (shelf + .012, -.124)): quad('tags', [(X0 + .03, y, z - .018), (X1 - .03, y, z - .018), (X1 - .03, y + .008, z + .018), (X0 + .03, y + .008, z + .018)], 'art_tag')
    # the top: wood-edged laminate, glass over the bays
    box('top', (2 * W + .06, 2 * D + .06, .044), (0, 0, .958), 'wood', .014, segs=4); box('topband', (2 * W + .066, 2 * D + .066, .010), (0, 0, .958), 'chrome', .003); T = .980
    # the till: an electronic register with its drawer, keys, display on a neck and a curl of paper
    tx, ty = 1.06, .04; box('drawer', (.42, .42, .105), (tx, ty, T + .054), 'cream', .008, segs=3); box('gap', (.385, .004, .076), (tx, ty - .2100, T + .050), 'black', 0); box('face', (.378, .010, .070), (tx, ty - .213, T + .050), 'cream', .004); cyl('dlock', .009, .008, (tx, ty - .220, T + .066), 'chrome', axis='Y')
    prism('register', [(ty - .185, T + .108), (ty - .185, T + .132), (ty + .010, T + .205), (ty + .035, T + .262), (ty + .175, T + .262), (ty + .175, T + .108)], tx - .195, tx + .195, 'cream', .010); sl = math.atan2(.073, .195); up = lambda y: T + .132 + (y - ty + .185) * math.tan(sl)
    for r in range(4):
        for k in range(8):
            y = ty - .152 + r * .040; box('key', (.027, .026, .014), (tx - .140 + k * .036 + (.012 if k > 4 else 0), y, up(y) + .006), 'c_red' if k == 7 and r < 2 else 'c_green' if k == 7 else 'grey' if k > 4 else 'white', .004, rot=(sl, 0, 0))
    box('win', (.18, .004, .040), (tx - .07, ty + .0225, T + .236), 'black', .001, rot=(-.41, 0, 0)); box('slot', (.075, .030, .004), (tx + .12, ty + .10, T + .2635), 'black', .001); tube('paper', [(tx + .12, ty + .10 + .0, T + .262), (tx + .12, ty + .096, T + .300), (tx + .12, ty + .070, T + .322), (tx + .12, ty + .046, T + .306)], .003, 'white')
    cyl('neck', .012, .13, (tx - .10, ty + .13, T + .32), 'cream'); box('pole', (.19, .055, .068), (tx - .10, ty + .13, T + .405), 'cream', .010, segs=3); front('till_art', tx - .183, tx - .017, ty + .1015, T + .382, T + .428, 'art_till')
    # beside it: a bell, a spool of tickets, a stand of lollipops
    bx = .74; lathe('bellbase', [(.040, 0), (.040, .008), (.032, .012), (.0004, .012)], 'black', 28).location = (bx, -.17, T); lathe('bell', [(.036, .014), (.035, .026), (.027, .040), (.012, .047), (.0004, .048)], 'chrome', 32).location = (bx, -.17, T); cyl('ding', .005, .012, (bx, -.17, T + .053), 'chrome')
    sx = .52; cyl('spool', .098, .046, (sx, .10, T + .108), 'c_orange', axis='X', seg=48, bevel=.002); cyl('core', .030, .050, (sx, .10, T + .108), 'cream', axis='X'); [box('arm', (.006, .030, .120), (sx + a * .032, .10, T + .058), 'steel', .002) for a in (-1, 1)]; box('foot', (.080, .16, .006), (sx, .08, T + .003), 'steel', .002); box('tail', (.044, .075, .0012), (sx, -.035, T + .010), 'c_orange', 0, rot=(.10, 0, 0))
    lx = -1.24; cyl('stand', .062, .050, (lx, .08, T + .025), 'c_blue', bevel=.006)
    for i in range(22): a = i * 2.4; r = .052 * math.sqrt(i / 22); x, y = lx + r * math.cos(a), .08 + r * math.sin(a); o = (r * math.cos(a) * .9, r * math.sin(a) * .9); h = T + .13 + (i * 7 % 5) * .008; rod('stick', (x, y, T + .045), (x + o[0], y + o[1], h), .0019, 'white', 5); ball('pop', .0135, (x + o[0], y + o[1], h + .009), COL[i % 6], seg=12)
    return 'counter', (1.3, -2.6, 1.7), (0, 0, .62), .14, 1024, (900, 620)

def prizewall():
    paints(); W, Z0, Z1 = 1.49, .68, 2.44; bm = bmesh.new()
    prof = []; z = Z0
    while z < Z1 - .01: prof += [(0, z), (0, z + .062), (.010, z + .064), (.010, z + .070), (0, z + .072)]; z += .0735
    pts = [(-y, zz) for y, zz in prof] ; prism('slat', [(.0 + .012 - y, zz) for y, zz in prof] + [(.030, Z1), (.030, Z0)], -W, W, 'white', 0).data.set_sharp_from_angle(angle=.4)
    for sx in (-1, 1): box('edge', (.026, .30, Z1 - Z0 + .04), (sx * (W + .013), -.118, (Z0 + Z1) / 2), 'tint_lam', .006, segs=3)
    for j in range(5):
        z = .84 + j * .34; box('shelf', (2 * W, .275, .016), (0, -.126, z), 'white', .003); box('lip', (2 * W, .008, .034), (0, -.266, z + .006), 'c_red' if j % 2 else 'c_blue', .002); box('tube', (2 * W - .08, .016, .012), (0, -.246, z - .015), 'lamp_warm', .003)
        for k in range(5): x = -W + .10 + k * (2 * W - .2) / 4; prism('bracket', [(0, z - .010), (-.20, z - .010), (-.20, z - .020), (0, z - .085)], x - .003, x + .003, 'chrome', 0)
    return 'prizewall', (1.2, -2.9, 1.7), (0, 0, 1.5), .16, 1024, (800, 620)

def change():
    paints('head', 'panel', 'bill', 'plate'); W, D, Z0, Z1 = .31, .22, .06, 1.69
    box('plinth', (2 * W - .06, 2 * D - .06, .06), (0, 0, .03), 'black', .003); body = box('body', (2 * W, 2 * D, Z1 - Z0), (0, 0, (Z0 + Z1) / 2), 'steel', .016, segs=4); Y = -D
    cut(body, box('cupcut', (.27, .16, .17), (0, Y, .47), 'black', .03)); cut(body, box('headcut', (.52, .06, .20), (0, Y, 1.545), 'black', 0)); 
    # the lit header behind a frame
    front('head', -.255, .255, Y + .012, 1.45, 1.64, 'art_head')
    for z in (1.442, 1.648): box('hf', (.55, .014, .018), (0, Y - .003, z), 'chrome', .004, segs=3)
    for sx in (-1, 1): box('hf', (.018, .014, .224), (sx * .266, Y - .003, 1.545), 'chrome', .004, segs=3)
    # the door: its seam, hinge, lock and handle
    for a, b in (((2 * W - .05, .003, .004), (0, Y - .0002, 1.41)), ((2 * W - .05, .003, .004), (0, Y - .0002, .235)), ((.004, .003, 1.175), (-W + .025, Y - .0002, .8225)), ((.004, .003, 1.175), (W - .025, Y - .0002, .8225))): box('seam', a, b, 'hole', 0)
    cyl('hinge', .007, 1.15, (-W + .012, Y - .003, .8225), 'steel'); [cyl('kn', .0076, .002, (-W + .012, Y - .003, .30 + k * .105), 'hole', bevel=0) for k in range(11)]
    lathe('esc', [(.034, 0), (.034, .004), (.030, .008), (.0004, .008)], 'chrome', 32).matrix_basis = Matrix.Translation((.225, Y, .80)) @ Matrix.Rotation(math.radians(90), 4, 'X'); box('tee', (.062, .012, .014), (.225, Y - .020, .80), 'chrome', .005, segs=3); cyl('teepost', .008, .018, (.225, Y - .012, .80), 'chrome', axis='Y'); cyl('lock', .0075, .004, (.225, Y - .027, .80), 'steel', axis='Y'); box('kw', (.002, .002, .008), (.225, Y - .0295, .80), 'hole', 0)
    front('panel', -.235, .235, Y - .0015, 1.11, 1.385, 'art_panel')
    # the bill acceptor: a moulded black snout with a lit mouth
    box('mount', (.215, .010, .185), (0, Y - .004, .955), 'black', .004); prism('snout', [(Y - .006, .885), (Y - .046, .900), (Y - .058, .930), (Y - .058, .948), (Y - .030, .962), (Y - .006, 1.030)], -.075, .075, 'black', .007); box('mouth', (.092, .030, .007), (0, Y - .050, .9425), 'hole', 0); front('bill', -.066, .066, Y - .0115, .975, 1.036, 'art_bill')
    for i in range(3): box('arrow', (.012, .004, .004), (-.030 + i * .030, Y - .0585, .922), 'lamp_green', .001)
    for sx in (-1, 1):
        for sz in (-1, 1): ball('bolt', .006, (sx * .095, Y - .009, .955 + sz * .080), 'chrome', (1, .5, 1), 12)
    # the cup: a rolled lip round the recess and a sloped pan
    for z in (.383, .557): box('lipz', (.300, .022, .016), (0, Y - .006, z), 'chrome', .006, segs=3)
    for sx in (-1, 1): box('lipx', (.016, .022, .190), (sx * .143, Y - .006, .47), 'chrome', .006, segs=3)
    prism('pan', [(Y - .022, .392), (Y - .026, .428), (Y - .020, .428), (Y - .012, .404), (Y + .078, .440), (Y + .078, .388)], -.134, .134, 'chrome', .003); box('chute', (.10, .010, .045), (0, Y + .074, .520), 'hole', 0)
    for i, (x, y, r) in enumerate([(-.06, .010, .3), (-.03, .022, 1.2), (.018, .008, .2), (.052, .026, .9), (.075, .012, 1.7)]): cyl('token', .0125, .0022, (x, Y + y, .4135 + y * .40 + i % 2 * .003), 'c_yellow', rot=(.38, r * .1, r), seg=20, bevel=.0005)
    # louvres and the maker's plate
    for sx in (-1, 1):
        for i in range(8): prism('vent', [(-.09, 1.30 - i * .028), (.09, 1.30 - i * .028), (.09, 1.312 - i * .028), (-.09, 1.312 - i * .028)], *sorted((sx * W, sx * (W + .005))), 'steel', .002)
    front('plate', -.225, -.085, Y - .0015, .255, .290, 'art_plate')
    return 'change', (1.0, -2.4, 1.4), (0, 0, .86), .16, 1024, (560, 820)

def hockey():
    paints('field', 'side', 'score'); W, L = .61, 1.12; top = .812
    # two pedestals on levelling feet, a deep apron that leans in below, and a rounded rail
    for sy in (-1, 1):
        prism('ped', [(sy * .72 - .19, .05), (sy * .72 + .19, .05), (sy * .72 + .15, .58), (sy * .72 - .15, .58)], -.40, .40, 'black', .012); box('foot', (.86, .44, .05), (0, sy * .72, .045), 'black', .008); box('footband', (.866, .446, .010), (0, sy * .72, .045), 'chrome', .002)
        for sx in (-1, 1): cyl('level', .022, .02, (sx * .36, sy * .72 + .15, .010), 'chrome'); cyl('level', .022, .02, (sx * .36, sy * .72 - .15, .010), 'chrome')
    bm = bmesh.new(); ring = lambda w, l, r, z: [bm.verts.new((sx * (w - r) + r * math.cos(a), sy * (l - r) + r * math.sin(a), z)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + k * 15) for k in range(7)]]
    rings = [ring(W - .10, L - .10, .08, .545), ring(W - .075, L - .075, .09, .56), ring(W - .006, L - .006, .12, .785), ring(W - .006, L - .006, .12, .80)]; n = len(rings[0]); bm.faces.new(rings[0][::-1])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    import kit; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); kit._finish(bm, 'apron', 'tint_lam', 0)
    def loop(name, prof, m, r=.12):                                      # a moulding run round the table, corners and all; prof: (out from the edge, z)
        b2 = bmesh.new(); path = [(sx * (W - r) , sy * (L - r), math.radians(a0 + k * 15)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for k in range(7)]; rr = [[b2.verts.new((x + (r + o) * math.cos(a), y + (r + o) * math.sin(a), z)) for o, z in prof] for x, y, a in path]; q = len(prof)
        for i in range(len(rr)):
            for j in range(q): b2.faces.new((rr[i][j], rr[(i + 1) % len(rr)][j], rr[(i + 1) % len(rr)][(j + 1) % q], rr[i][(j + 1) % q]))
        bmesh.ops.recalc_face_normals(b2, faces=b2.faces); o = kit._finish(b2, name, m, .004, 2); return o
    loop('rail', [(-.085, .806), (-.085, .848), (-.074, .862), (-.030, .872), (-.004, .866), (.010, .846), (.010, .806), (0, .796), (-.07, .796)], 'alu'); loop('bump', [(.008, .690), (.020, .697), (.020, .723), (.008, .730), (-.03, .73), (-.03, .69)], 'trim'); loop('strip', [(-.0862, .815), (-.0905, .819), (-.0905, .838), (-.0862, .842)], 'rubber')
    quad('field', [(-W + .07, -L + .07, top), (W - .07, -L + .07, top), (W - .07, L - .07, top), (-W + .07, L - .07, top)], 'art_field')
    for sy in (-1, 1):
        box('goal', (.34, .012, .030), (0, sy * (L - .0895), .8285), 'hole', 0); box('goalframe', (.37, .010, .006), (0, sy * (L - .091), .8465), 'chrome', .002); ty = sy * (L - .012)
        box('tray', (.40, .085, .012), (0, sy * (L + .020), .615), 'black', .003); box('traylip', (.40, .010, .040), (0, sy * (L + .060), .632), 'black', .003); box('return', (.32, .010, .055), (0, sy * (L - .058), .650), 'hole', 0)
    lean = lambda z: .006 + (.785 - z) / .225 * .069
    for sx in (-1, 1): z0, z1 = .575, .682; a, b = W - lean(z0) + .0016, W - lean(z1) + .0016; c = [(sx * a, -.92, z0), (sx * a, .92, z0), (sx * b, .92, z1), (sx * b, -.92, z1)]; quad('side', c if sx > 0 else [c[1], c[0], c[3], c[2]], 'art_side')
    # coin door on the near end's pedestal, start buttons on the rail
    box('door', (.20, .010, .26), (0, -.905, .32), 'steel', .004, rot=(.075, 0, 0)); [box('entry', (.040, .010, .070), (x, -.915, .36), 'chrome', .003, rot=(.075, 0, 0)) for x in (-.05, .05)]; [box('sl', (.004, .004, .034), (x, -.9215, .365), 'hole', 0, rot=(.075, 0, 0)) for x in (-.05, .05)]; box('ret', (.11, .010, .05), (0, -.913, .245), 'black', .003, rot=(.075, 0, 0))
    # the gantry: one bent post on the far side, reaching over with the score and a lamp
    P = [(W + .035, 0, .60), (W + .035, 0, 1.55), (W + .030, 0, 1.80), (W - .05, 0, 1.955), (W - .22, 0, 2.00), (-.30, 0, 2.00)]
    for dy in (-.045, .045): tube('gantry', [(x, y + dy, z) for x, y, z in P], .017, 'chrome')
    box('clamp', (.06, .18, .12), (W + .02, 0, .66), 'black', .006); box('scorebox', (.62, .17, .24), (0, 0, 1.905), 'tint_lam', .022, segs=4); box('scoretop', (.64, .19, .020), (0, 0, 2.030), 'chrome', .006, segs=3); box('lampbox', (.86, .13, .040), (0, 0, 1.765), 'black', .010, segs=3); box('lamp', (.80, .09, .008), (0, 0, 1.744), 'lamp_warm', .002)
    for sy in (-1, 1): y = sy * .0865; c = [(-.28, y, 1.805), (.28, y, 1.805), (.28, y, 2.005), (-.28, y, 2.005)]; quad('score', c if sy < 0 else [c[1], c[0], c[3], c[2]], 'art_score')
    # mallets and the puck, which floats
    for x, y, m in ((-.20, -.80, 'c_green'), (.24, .78, 'c_orange')):
        lathe('mallet', [(.0004, .002), (.046, .002), (.050, .006), (.050, .022), (.046, .027), (.040, .027), (.034, .016), (.020, .016), (.0165, .024), (.0150, .050), (.0185, .062), (.0165, .073), (.008, .078), (.0004, .0785)], m, 40).location = (x, y, top); hoop('felt', .044, .0024, (x, y, top + .0024), 'white', 36, 5)
    lathe('move_puck', [(.0004, .001), (.037, .001), (.040, .003), (.040, .008), (.037, .010), (.027, .010), (.025, .0085), (.0004, .0085)], 'c_red', 40).location = (0, 0, top)
    return 'hockey', (2.0, -2.5, 2.0), (0, 0, .95), .18, 1024, (900, 700)

if __name__ == '__main__':
    pv = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    for n in [a for a in sys.argv[1:] if not a.startswith('--') and a != pv] or ['counter', 'prizewall', 'change', 'hockey', 'trinkets']:
        if n == 'trinkets': trinkets(); continue
        name, eye, look, dist, px, size = globals()[n](); finish(name, f'{A}/{name}.glb', bake=px, samples=32, distance=dist)
        if pv: preview(f'{pv}/{n}.png', eye=eye, look=look, size=size, samples=24)
