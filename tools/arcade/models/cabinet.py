"""The project cabinets, one model for each shape: upright, deluxe, lowboy, podium, darts.

Made the way the real ones were. Two laminate sides are cut to a curved profile and edged in
plastic moulding; the body sits between them a little back from their edges, with a well cut
in it for the monitor; a slotted speaker panel hangs under a backlit marquee held by metal
angles; a thick control deck overhangs the front; and a steel coin door has two mechs, a lock
and a full-height hinge. The monitor's moulded surround is made in the page, because it
depends on which way up a project's screen is. `controls.glb` holds the joystick, button,
trackball, spinner, key and buzzer that the page sets out on each deck.

The profiles must match FORMS in arcade/js/cabinet.js: (depth toward the player, height).
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../arcade/assets/models')); T, IN = .019, .012

FORMS = {   # r: how far each corner of the side panels is rounded
    'upright': dict(w=.66, pts=[(-.42, 0), (.3, 0), (.3, .8), (.44, .88), (.44, .94), (.1, 1.02), (.0, 1.56), (.3, 1.63), (.3, 1.86), (-.26, 1.92), (-.42, 1.76)], r=[0, 0, .07, .022, .022, .05, .09, .03, .05, .08, .10], panel=4, screen=5, marquee=7, front=.3),
    'deluxe': dict(w=.96, pts=[(-.5, 0), (.34, 0), (.34, .82), (.52, .9), (.52, .97), (.12, 1.06), (.0, 1.72), (.36, 1.8), (.36, 2.06), (-.3, 2.12), (-.5, 1.96)], r=[0, 0, .09, .025, .025, .06, .11, .035, .06, .09, .12], panel=4, screen=5, marquee=7, front=.34),
    'lowboy': dict(w=.8, pts=[(-.5, 0), (.34, 0), (.34, .6), (.48, .68), (.48, .73), (.16, .8), (-.22, 1.24), (-.22, 1.3), (-.22, 1.56), (-.5, 1.56)], r=[0, 0, .07, .022, .022, .05, .03, 0, .05, .06], panel=4, screen=5, marquee=7, front=.34),
    'podium': dict(w=.7, pts=[(-.34, 0), (.26, 0), (.26, .1), (.12, .16), (.12, .84), (.4, .92), (.4, .98), (.06, 1.07), (-.04, 1.52), (.14, 1.57), (.14, 1.78), (-.34, 1.78)], r=[0, 0, .02, .06, .09, .022, .022, .05, .06, .02, .04, .06], panel=6, screen=7, marquee=9, front=.12),
    'darts': dict(w=.7, pts=[(-.3, 0), (.2, 0), (.2, .86), (.32, .92), (.32, .97), (.2, 1.0), (.2, 2.06), (.25, 2.08), (.25, 2.3), (-.3, 2.3)], r=[0, 0, .05, .02, .02, .02, 0, .012, .03, .04], panel=4, screen=5, marquee=7, front=.2, screen_at=1.86, screen_h=.42, board=1.42),
}

def paints():
    reset()
    mat('tint_lam', (.2, .2, .22), .42, coat=.25); mat('tint_trim', (.05, .05, .055), .3, coat=.5)
    mat('black', (.012, .012, .014), .5); mat('crinkle', (.02, .02, .022), .7, .4); mat('steel', (.42, .43, .45), .4, .9); mat('chrome', (.72, .73, .76), .18, 1.0); mat('hole', (.002, .002, .002), 1.0); mat('red', (.5, .02, .015), .3, coat=.4)
    for a in ('marquee', 'side', 'deck', 'reject', 'board'): mat('art_' + a, (.5, .5, .5), .5)

def rounded(pts, radii, seg=7):
    """The outline with each corner turned on its own radius."""
    out, n = [], len(pts)
    for i, p in enumerate(pts):
        r = radii[i]; p = Vector(p); a, b = Vector(pts[i - 1]) - p, Vector(pts[(i + 1) % n]) - p
        if not r: out.append(tuple(p)); continue
        half = a.angle(b) / 2; t = min(r / math.tan(half), .46 * a.length, .46 * b.length); r = t * math.tan(half); a.normalize(); b.normalize()
        if math.pi - 2 * half < .02: out.append(tuple(p)); continue
        c = p + (a + b).normalized() * (r / math.sin(half)); s, e = p + a * t - c, p + b * t - c; turn = math.atan2(s.x * e.y - s.y * e.x, s.dot(e)); k = max(2, round(seg * abs(turn) / (math.pi / 2)) + 1)
        for q in range(k + 1): g = turn * q / k; out.append((c.x + s.x * math.cos(g) - s.y * math.sin(g), c.y + s.x * math.sin(g) + s.y * math.cos(g)))
    return out

def inset(pts, d):
    """The outline moved in from its own edges; the edge on the floor stays put."""
    n = len(pts); area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])); s = 1 if area > 0 else -1; L = []
    for a, b in zip(pts, pts[1:] + pts[:1]): dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); k = 0 if a[1] == 0 and b[1] == 0 else d; L.append((a[0] - dy / l * k * s, a[1] + dx / l * k * s, dx, dy))
    out = []
    for i in range(n):
        a, b = L[i - 1], L[i]; den = a[2] * b[3] - a[3] * b[2]
        if abs(den) < 1e-9: out.append((b[0], b[1])); continue
        t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / den; out.append((a[0] + a[2] * t, a[1] + a[3] * t))
    return out
yz = lambda pts: [(-d, h) for d, h in pts]

class Edge:
    """A place on the cabinet's front: x across, y up along the slope, z out of it."""
    def __init__(s, pts, i):
        a, b = Vector(pts[i]), Vector(pts[i + 1]); t = (b - a).normalized(); s.len = (b - a).length; c = (a + b) / 2; s.a, s.t, s.n = a, t, Vector((t.y, -t.x))
        s.M = Matrix(((1, 0, 0, 0), (0, -t.x, -s.n.x, -c.x), (0, t.y, s.n.y, c.y), (0, 0, 0, 1)))
    def put(s, o, x=0, y=0, z=0, rot=None): o.matrix_world = s.M @ Matrix.Translation((x, y, z)) @ (rot or Matrix()); return o
    def face(s, name, w, h, z, m, y=0): return quad(name, [tuple(s.M @ Vector(c)) for c in ((-w / 2, y - h / 2, z), (w / 2, y - h / 2, z), (w / 2, y + h / 2, z), (-w / 2, y + h / 2, z))], m)
    def dome(s, r, x, y, z, m='chrome'): return s.put(ball('bolt', r, (0, 0, 0), m, seg=10), x, y, z, Matrix.Diagonal((1, 1, .45, 1)))

def moulding(outline, x0, x1):
    """Plastic edging pressed into the side panel's edge: a strip with a rounded back."""
    n, J = len(outline), 6; bm = bmesh.new(); rows = []
    for i in range(n):
        p, a, b = Vector(outline[i]), Vector(outline[i - 1]), Vector(outline[(i + 1) % n]); u, v = (p - a).normalized(), (b - p).normalized(); m = Vector((u.y + v.y, -(u.x + v.x))); m = m.normalized() / max(.5, m.normalized().dot(Vector((u.y, -u.x))))
        rows.append([bm.verts.new((x0 - .0008 + (x1 - x0 + .0016) * j / J, -(p.x + m.x * o), max(.001, p.y + m.y * o))) for j in range(J + 1) for o in [-.0015 if j in (0, J) else .0008 + .0032 * math.sin(math.pi * j / J)]])
    for i in range(n):
        if outline[i][1] == 0 and outline[(i + 1) % n][1] == 0: continue      # nothing along the floor
        for j in range(J): bm.faces.new((rows[i][j], rows[i][j + 1], rows[(i + 1) % n][j + 1], rows[(i + 1) % n][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return _finish_(bm, 'moulding', 'tint_trim')
def _finish_(bm, name, material):
    import kit; return kit._finish(bm, name, material, 0)

def crisp(o, deg=25):
    """Flat faces stay flat: shade smoothly round the turned corners only."""
    o.data.set_sharp_from_angle(angle=math.radians(deg)); o.modifiers['normals'].keep_sharp = True; return o

def side_art(outline, pts, x, flip):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, -d, h)) for d, h in outline]); uv = bm.loops.layers.uv.new('UVMap'); d0, d1, top = min(p[0] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts)
    for l in f.loops: u = (d1 + l.vert.co.y) / (d1 - d0); l[uv].uv = (1 - u if flip else u, l.vert.co.z / top)
    f.normal_update()
    if (f.normal.x > 0) != (x > 0): f.normal_flip()
    me = bpy.data.meshes.new('side'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('side', me); bpy.context.collection.objects.link(o); o.data.materials.append(MATS['art_side'])

def coin_door(E, w, y):
    """On the flat front: `y` is the middle of the door, measured along the edge from its centre."""
    h = w * 1.22; put = lambda o, x, yy, z, rot=None: E.put(o, x, y + yy, z, rot)
    put(box('frame', (w + .044, h + .044, .010), (0, 0, 0), 'crinkle', .003), 0, 0, .004); put(box('gap', (w + .006, h + .006, .004), (0, 0, 0), 'hole', 0), 0, 0, .0085); put(box('door', (w, h, .012), (0, 0, 0), 'crinkle', .004, segs=3), 0, 0, .012)
    for sx in (-1, 1):
        for sy in (-1, 1): E.dome(.0075, sx * (w / 2 + .012), y + sy * (h / 2 + .012), .009, 'black')
    E.put(cyl('hinge', .0055, h - .02, (0, 0, 0), 'black'), -w / 2 - .003, y, .017, Matrix.Rotation(math.radians(90), 4, 'X'))
    for k in range(1, 7): E.put(cyl('knuckle', .0060, .002, (0, 0, 0), 'hole', bevel=0), -w / 2 - .003, y + (k / 7 - .5) * (h - .02), .017, Matrix.Rotation(math.radians(90), 4, 'X'))
    z = .018
    for sx in (-1, 1):
        x, yy = sx * w * .235, h * .19; bz = box('mech', (.094, .158, .011), (0, 0, 0), 'steel', .003, segs=3); put(bz, x, yy, z + .004)
        put(box('well', (.050, .070, .004), (0, 0, 0), 'hole', 0), x - .014, yy - .026, z + .0085); put(box('button', (.040, .060, .010), (0, 0, 0), 'red', .003, segs=3), x - .014, yy - .026, z + .012)
        E.face('reject', .034, .054, z + .01735, 'art_reject', y + yy - .026).location.x = 0
        bpy.context.scene.objects[-1].matrix_world = Matrix.Translation((x - .014, 0, 0)) @ bpy.context.scene.objects[-1].matrix_world
        put(box('entry', (.026, .052, .010), (0, 0, 0), 'chrome', .004, segs=3), x + .026, yy + .038, z + .011); put(box('slot', (.0036, .032, .002), (0, 0, 0), 'hole', 0), x + .026, yy + .038, z + .0156)
        put(box('plate', (.044, .020, .002), (0, 0, 0), 'black', .0008), x - .014, yy + .046, z + .010)
        for a in (-1, 1): E.dome(.0035, x + a * .039, y + yy + .071, z + .0095); E.dome(.0035, x + a * .039, y + yy - .071, z + .0095)
    ry = -h * .31; put(box('return_rim', (w * .60, .094, .008), (0, 0, 0), 'steel', .003, segs=3), 0, ry, z + .003); put(box('pocket', (w * .52, .066, .003), (0, 0, 0), 'hole', 0), 0, ry, z + .0068)
    put(box('flap', (w * .51, .050, .003), (0, 0, 0), 'steel', .001), 0, ry + .008, z + .011, Matrix.Rotation(math.radians(-14), 4, 'X')); put(cyl('pin', .003, w * .53, (0, 0, 0), 'chrome'), 0, ry + .032, z + .0085, Matrix.Rotation(math.radians(90), 4, 'Y'))
    lx, ly = w * .40, -h * .10; put(cyl('lock_ring', .0165, .004, (0, 0, 0), 'steel'), lx, ly, z + .001); put(cyl('lock', .0115, .012, (0, 0, 0), 'chrome'), lx, ly, z + .004); put(box('key', (.0028, .011, .002), (0, 0, 0), 'hole', 0), lx, ly, z + .0098)

def speaker(E, w):
    """A steel plate with two patches of slots over the speakers."""
    if E.len < .12: return
    h = min(E.len - .05, .16); plate = box('speaker', (w - .05, h, .004), (0, 0, 0), 'black', 0); bm = bmesh.new()
    for sx in (-1, 1):
        for i in range(9):
            for sy in (-1, 1): bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((sx * (w * .27) + (i - 4) * .0125, sy * h * .19, 0)) @ Matrix.Diagonal((.0055, h * .32, .03, 1)))
    me = bpy.data.meshes.new('slots'); bm.to_mesh(me); bm.free(); me.materials.append(MATS['black']); c = bpy.data.objects.new('slots', me); bpy.context.collection.objects.link(c); c.parent = plate; cut(plate, c)
    E.put(plate, 0, 0, .004); E.put(box('dark', (w - .06, h - .01, .002), (0, 0, 0), 'hole', 0), 0, 0, .0004)
    for sx in (-1, 1):
        for sy in (-1, 1): E.dome(.0045, sx * (w / 2 - .034), sy * (h / 2 - .009), .006)

def cabinet(name):
    paints(); F = FORMS[name]; w, pts = F['w'], F['pts']; wi = w - 2 * T; line = rounded(pts, F['r']); P = inset(pts, IN); S = F['screen']
    for sx in (-1, 1):
        a, b = sorted((sx * w / 2, sx * (w / 2 - T))); crisp(prism('side', yz(line), a, b, 'tint_lam', 0)); moulding(line, a, b); side_art(line, pts, sx * (w / 2 + .0007), sx < 0)
    # the body, with the monitor's well cut into its outline
    e = Edge(P, S); mid = (F['screen_at'] - (P[S][1] + P[S + 1][1]) / 2) / e.t.y if 'screen_at' in F else 0; bh = F['screen_h'] if 'screen_h' in F else e.len - .014; c = e.len / 2 + mid; at = lambda s, d: tuple(e.a + e.t * s - e.n * d)
    keep = [0 if i in (0, 1, S, S + 1, F['marquee'], F['marquee'] + 1, F['panel']) else r * .8 for i, r in enumerate(F['r'])]
    Q = P[:S + 1] + [at(c - bh / 2, 0), at(c - bh / 2, .075), at(c + bh / 2, .075), at(c + bh / 2, 0)] + P[S + 1:]; crisp(prism('body', yz(rounded(Q, keep[:S + 1] + [0] * 4 + keep[S + 1:])), -wi / 2 - .001, wi / 2 + .001, 'tint_lam', 0))
    # the marquee: a printed sheet, clear plastic, and the angles that hold them
    m = Edge(P, F['marquee']); m.face('marquee', wi - .006, m.len - .034, .003, 'art_marquee')
    for sy in (-1, 1):
        m.put(box('angle', (wi, .022, .010), (0, 0, 0), 'black', .0025, segs=3), 0, sy * (m.len / 2 - .011), .005); m.put(box('lip', (wi, .004, .016), (0, 0, 0), 'black', .0012), 0, sy * (m.len / 2 - .002), .006)
        for k in (-1, 0, 1): m.dome(.0048, k * (wi / 2 - .05), sy * (m.len / 2 - .012), .010)
    if F['marquee'] > S + 1: speaker(Edge(P, F['marquee'] - 1), wi)
    # the control deck: a thick board wrapped in laminate, printed on top, bolted through
    d = Edge(P, F['panel']); L = d.len + .030; DK = .034; y0, y1 = -.012 - L / 2, -.012 + L / 2; r = .012
    prof = [(y1, -DK), (y1, 0), (y0 + r, 0)] + [(y0 + r - r * math.sin(q), -r + r * math.cos(q)) for q in (math.pi / 8 * k for k in range(1, 5))] + [(y0, -DK + .004), (y0 + .004, -DK)]
    bm = bmesh.new(); a = [bm.verts.new((-w / 2 - .003, y, z)) for y, z in prof]; b = [bm.verts.new((w / 2 + .003, y, z)) for y, z in prof]; bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(len(prof)): j = (i + 1) % len(prof); bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); d.put(crisp(_finish_(bm, 'deck', 'black')), 0, 0, DK - .012); up = DK - .012
    d.face('deck_art', w - .006, L - .020, up + .0006, 'art_deck', y=-.008); d.put(box('deck_edge', (w + .0065, .003, .016), (0, 0, 0), 'tint_trim', .0012), 0, y0 - .0002, up - DK * .52)
    for sx in (-1, 1):
        for y in (y0 + .034, y1 - .022): d.dome(.0078, sx * (w / 2 - .020), y, up + .0006, 'black')
        for k in range(2):                                              # the bolts that hold it, through the sides
            q = d.M @ Vector((0, -.05 + k * .10, -.045)); o = ball('side_bolt', .0085, (0, 0, 0), 'black', seg=10); o.matrix_world = Matrix.Translation((sx * (w / 2 + .001), q.y, q.z)) @ Matrix.Diagonal((.42, 1, 1, 1))
    # the front: coin door, kick plate, catches under the deck
    if F['front'] > .15:
        f = Edge(P, 1); cw = min(.34, wi - .14); coin_door(f, cw, .135 + cw * .61 - f.len / 2); f.put(box('kick', (wi - .002, .088, .0018), (0, 0, 0), 'steel', .0005), 0, .045 - f.len / 2, .001)
        for sx in (-1, 1):
            for yy in (.018, .072): f.dome(.0042, sx * (wi / 2 - .02), yy - f.len / 2, .002)
    if 'board' in F:                                                    # electronic darts: a catch ring, a segmented face, wire between the beds
        f = Edge(P, S); y = (F['board'] - (P[S][1] + P[S + 1][1]) / 2); R = .25 / 256
        f.put(lathe('catch', [(.250, 0), (.262, .004), (.268, .022), (.262, .034), (.252, .036), (.246, .030), (.244, .012)], 'black', 72), 0, y, 0); bm = bmesh.new(); n = 72; f0 = bm.faces.new([bm.verts.new((.25 * math.cos(2 * math.pi * k / n), .25 * math.sin(2 * math.pi * k / n), 0)) for k in range(n)]); uv = bm.loops.layers.uv.new('UVMap')
        for l in f0.loops: l[uv].uv = (l.vert.co.x / .5 + .5, l.vert.co.y / .5 + .5)
        me = bpy.data.meshes.new('board'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('board', me); bpy.context.collection.objects.link(o); o.data.materials.append(MATS['art_board']); f.put(o, 0, y, .014)
        for rr in (215, 200, 132, 118, 26, 11): f.put(hoop('wire', rr * R, .0011, (0, 0, 0), 'chrome', 60, 5), 0, y, .0155)
        for k in range(20): a = (k + .5) * math.pi / 10; o = rod('spoke', (26 * R * math.cos(a), 26 * R * math.sin(a), 0), (215 * R * math.cos(a), 215 * R * math.sin(a), 0), .0010, 'chrome', 5); o.matrix_world = f.M @ Matrix.Translation((0, y, .0155)) @ o.matrix_basis
    bpy.context.view_layer.update(); print('SCREEN', name, 'depth .075', 'height', round(bh, 4))

def controls():
    """Everything you put a hand on. Each is its own object, standing up from the deck at the origin."""
    reset(); mat('tint_ctl', (.6, .05, .04), .2, coat=.6); mat('chrome', (.72, .73, .76), .16, 1.0); mat('steel', (.42, .43, .45), .4, .9); mat('black', (.012, .012, .014), .4, coat=.2)
    done = []
    def group(name): bpy.context.view_layer.update(); objs = [o for o in freeze_new(done)]; done.append(join(objs, name))
    cyl('washer', .030, .003, (0, 0, .0015), 'black', bevel=.0012); lathe('boot', [(.016, .003), (.014, .008), (.0095, .012), (.006, .015)], 'black', 28); cyl('shaft', .0047, .066, (0, 0, .042), 'chrome'); lathe('collar', [(.0047, .066), (.0075, .067), (.0075, .074), (.0047, .076)], 'chrome', 20); ball('knob', .0185, (0, 0, .090), 'tint_ctl', seg=30); group('stick')
    for name, r, h in (('button', .0150, .0085), ('buzzer', .032, .017)):
        lathe('ring', [(r * 1.42, 0), (r * 1.42, .0022), (r * 1.36, .0048), (r * 1.16, .0062), (r * 1.06, .0052), (r * 1.05, .001)], 'tint_ctl' if name == 'button' else 'chrome', 40)
        prof = [(r, .001), (r, h), (r * .95, h + .0016), (r * .86, h + .0018), (r * .6, h + .0006), (r * .3, h - .0002), (.0004, h - .0004)] if name == 'button' else [(r, .001), (r, h * .55), (r * .94, h * .8), (r * .74, h), (r * .4, h * 1.12), (.0004, h * 1.16)]
        lathe('cap', prof, 'tint_ctl', 40); group(name)
    lathe('plate', [(.064, 0), (.064, .0022), (.061, .0034), (.047, .0040), (.0452, .0030), (.0448, -.002)], 'steel', 56); ball('ball', .0445, (0, 0, .004), 'tint_ctl', seg=44)
    for k in range(6): a = k * math.pi / 3 + .3; ball('screw', .0032, (.0555 * math.cos(a), .0555 * math.sin(a), .0036), 'chrome', (1, 1, .4), 10)
    group('trackball')
    n = 60; bm = bmesh.new(); rings = [[bm.verts.new(((rr * (1 if k % 2 else .965 if knurl else 1)) * math.cos(2 * math.pi * k / n), (rr * (1 if k % 2 else .965 if knurl else 1)) * math.sin(2 * math.pi * k / n), z)) for k in range(n)] for rr, z, knurl in ((.032, .002, 0), (.032, .005, 0), (.031, .006, 1), (.0295, .026, 1), (.028, .0285, 0), (.024, .0295, 0), (.012, .0285, 0))]; bm.faces.new(rings[-1])
    for a, b in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _finish_(bm, 'knob', 'steel'); cyl('base', .037, .003, (0, 0, .0015), 'black', bevel=.0012); group('spinner')
    k = box('key', (.030, .030, .013), (0, 0, .0085), 'tint_ctl', .003, segs=3); box('skirt', (.034, .034, .003), (0, 0, .0015), 'black', .001); group('key')
    os.makedirs(A, exist_ok=True); p = f'{A}/controls.glb'; bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False); print('WROTE controls', os.path.getsize(p), 'tris', {o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in done})
def freeze_new(done):
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in [o for o in bpy.context.scene.objects if o not in done]:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); out.append((o, bpy.data.objects.new(o.name, me)))
    for o, q in out: bpy.data.objects.remove(o, do_unlink=True); bpy.context.collection.objects.link(q)
    return [q for _, q in out]

if __name__ == '__main__':
    pv = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    for n in [a for a in sys.argv[1:] if not a.startswith('--') and a != pv] or [*FORMS, 'controls']:
        if n == 'controls':
            controls()
            if pv:
                for i, o in enumerate(list(bpy.context.scene.objects)): o.location.x = (i - 2.5) * .11
                preview(f'{pv}/controls.png', eye=(.1, -.5, .34), look=(0, 0, .02), size=(900, 420), samples=24)
            continue
        cabinet(n); finish('cabinet', f'{A}/cab-{n}.glb', bake=1024, samples=32, distance=.2)
        if pv: h = max(p[1] for p in FORMS[n]['pts']); preview(f'{pv}/cab-{n}.png', eye=(1.5, -2.5, 1.55), look=(0, 0, h * .5), size=(620, 860), samples=24)
