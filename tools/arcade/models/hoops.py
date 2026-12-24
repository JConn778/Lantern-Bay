"""Last Second Shot, one basketball lane: a cabinet with a padded front, a sloped ball return,
a cage of steel tube and netting, and a back unit with a glass board, a sprung rim, a cord
net and a hooded scoreboard. Two stand side by side, recoloured by the page.

Pictures: `art_face` (cabinet front), `art_board`, `art_score`; `net` is the cage netting.
Writes arcade/assets/models/hoops.glb.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'arcade', 'assets', 'models', 'hoops.glb')
reset()
mat('tint_lam', (.4, .02, .02), .42, coat=.25); mat('black', (.014, .014, .016), .5); mat('vinyl', (.022, .022, .026), .5, coat=.15); mat('felt', (.028, .028, .032), .95)
mat('tube', (.33, .34, .36), .52, .75); mat('chrome', (.72, .73, .75), .32, 1); mat('steel', (.5, .51, .53), .4, 1); mat('orange', (.72, .13, .02), .38, .2, coat=.3); mat('cord', (.8, .79, .74), .8)
mat('leather', (.55, .17, .04), .72); mat('seam', (.02, .015, .012), .8); mat('lamp_red', (1, .12, .05), .3); mat('lamp_start', (1, .85, .35), .3); mat('lamp_flood', (1, .95, .82), .3); mat('white', (.8, .78, .72), .5)
for n in ['art_face', 'art_board', 'art_score', 'net']: mat(n, (.5, .5, .5), .5)

W, F, B = .41, -1.25, 1.25                          # half the width; front and back
# ----- the cabinet: front box with a recessed coin door, padded top edge, long side panels -----
front = prism('front', [(F, .07), (F, .74), (F + .05, .80), (F + .46, .80), (F + .46, .07)], -W, W, 'tint_lam', .006)
cut(front, box('door_cut', (.24, .03, .30), (0, F, .26), 'black', 0))
quad('art_face', [(-W + .02, F - .0012, .43), (W - .02, F - .0012, .43), (W - .02, F - .0012, .735), (-W + .02, F - .0012, .735)], 'art_face')
box('kick', (2 * W - .03, 2.44, .07), (0, 0, .035), 'black', .004)
box('door', (.225, .012, .285), (0, F + .006, .26), 'black', .003)
for sx in (-1, 1):
    box('entry', (.056, .008, .09), (sx * .054, F - .002, .305), 'steel', .002); box('slot', (.005, .004, .032), (sx * .054 + .013, F - .007, .325), 'black', 0); box('reject', (.024, .008, .034), (sx * .054 - .009, F - .007, .292), 'lamp_red', .002)
box('return', (.12, .01, .046), (0, F - .001, .18), 'steel', .002); box('return_in', (.1, .012, .03), (0, F - .003, .178), 'black', .001); cyl('lock', .01, .01, (.088, F - .002, .25), 'chrome', axis='Y')
cyl('pad', .036, 2 * W + .02, (0, F + .035, .80), 'vinyl', axis='X', seg=28, bevel=.012)
box('shelf', (2 * W - .02, .40, .018), (0, F + .27, .806), 'vinyl', .006)
cyl('start_ring', .036, .012, (.27, F + .16, .82), 'chrome', bevel=.003); cyl('start', .028, .02, (.27, F + .16, .828), 'lamp_start', bevel=.006)
# ----- the ball return: a felted ramp falling to a trough at the front, with laminate sides -----
y0, y1, z0, z1 = F + .48, B - .12, .80, 1.24
slope = math.atan2(z1 - z0, y1 - y0); ln = math.hypot(z1 - z0, y1 - y0)
box('ramp', (2 * W - .05, ln, .02), (0, (y0 + y1) / 2, (z0 + z1) / 2), 'felt', .002, rot=(slope, 0, 0))
for sx in (-1, 1):
    x = sx * (W - .011); prism('side', [(y0 - .02, .07), (y1 + .1, .07), (y1 + .1, z1 + .13), (y0 - .02, z0 + .12)], x - .011, x + .011, 'tint_lam', .004)
    rod('side_cap', (x, y0 - .02, z0 + .124), (x, y1 + .1, z1 + .134), .013, 'vinyl', 12)
box('trough_lip', (2 * W - .04, .022, .11), (0, y0 - .03, .85), 'tint_lam', .006); rod('lip_pad', (-W + .02, y0 - .03, .908), (W - .02, y0 - .03, .908), .016, 'vinyl', 14)
# ----- the balls, seams and all -----
def basketball(x, y, z, rx, rz):
    hub = bpy.data.objects.new('hub', None); bpy.context.collection.objects.link(hub); hub.location = (x, y, z); hub.rotation_euler = (rx, .3, rz); r = .1
    ps = [ball('ball', r, (0, 0, 0), 'leather', seg=28), hoop('seam', r, .0022, (0, 0, 0), 'seam', around=5), hoop('seam', r, .0022, (0, 0, 0), 'seam', around=5, rot=(math.pi / 2, 0, 0))]
    for s in (-1, 1): ps.append(hoop('seam', r * math.cos(.62), .0022, (0, 0, s * r * math.sin(.62)), 'seam', around=5))
    for p in ps[3:]: q = p.location.copy(); p.rotation_euler = (0, math.pi / 2, 0); p.location = (q.z, 0, 0)
    parent(ps, hub)
for x, d, rx, rz in [(-.27, .0, .2, .4), (-.05, .02, 1.1, 1.3), (.2, .005, .7, 2.6), (.07, .21, 2.0, .2)]:
    y = y0 + .095 + d; basketball(x, y, z0 + (y - y0) * math.tan(slope) + .01 + .1 / math.cos(slope), rx, rz)
# ----- the cage: round tube with clamps and feet, netting laced to it -----
H, Y0, Y1 = 2.46, F + .47, B - .06
for sx in (-1, 1):
    x = sx * (W - .004)
    for y in (Y0, Y1): rod('upright', (x, y, .02), (x, y, H), .018, 'tube', 16); cyl('foot', .034, .012, (x, y, .006), 'black', seg=20)
    rod('top_rail', (x, Y0 - .018, H), (x, Y1 + .018, H), .018, 'tube', 16); rod('mid_rail', (x, Y0, 1.02), (x, Y1, 1.44), .011, 'tube', 10)
    for y in (Y0, Y1): cyl('clamp', .025, .05, (x, y, H - .05), 'steel', seg=18); cyl('clamp', .025, .05, (x, y + (.05 if y == Y0 else -.05), H), 'steel', axis='Y', seg=18)
    quad('net', [(x, Y0, 1.03), (x, Y1, 1.45), (x, Y1, H), (x, Y0, H)], 'net')
rod('front_rail', (-W, Y0, H), (W, Y0, H), .018, 'tube', 16); rod('back_rail', (-W, Y1, H), (W, Y1, H), .018, 'tube', 16)
quad('net_top', [(-W, Y0, H), (W, Y0, H), (W, Y1, H), (-W, Y1, H)], 'net')
# ----- the back unit: panel, board on standoffs, rim on a sprung bracket, cord net, scoreboard -----
yb = B - .1
box('back', (2 * W - .05, .05, 2.42), (0, B - .03, 1.23), 'black', .006)
bz, by = 1.93, yb - .09
box('board', (.62, .016, .44), (0, by + .009, bz), 'white', .003); quad('art_board', [(-.305, by, bz - .215), (.305, by, bz - .215), (.305, by, bz + .215), (-.305, by, bz + .215)], 'art_board')
for sx in (-1, 1):
    box('board_edge', (.018, .03, .47), (sx * .315, by + .006, bz), 'orange', .005); box('board_edge', (.648, .03, .018), (0, by + .006, bz + sx * .226), 'orange', .005)
    for sz in (-1, 1): cyl('standoff', .012, .07, (sx * .24, by + .05, bz + sz * .15), 'steel', axis='Y')
rz, ry = bz - .17, by - .235
hoop('rim', .165, .009, (0, ry, rz), 'orange', seg=48, around=10); box('bracket', (.12, .012, .09), (0, by - .007, rz - .012), 'orange', .003); box('arm', (.07, .075, .012), (0, by - .045, rz), 'orange', .003)
for sx in (-1, 1): rod('brace', (sx * .045, by - .01, rz - .05), (sx * .06, ry + .155, rz - .004), .006, 'orange', 8); cyl('spring', .012, .03, (sx * .035, by - .025, rz - .035), 'steel', axis='Y')
N = 12; rows = [(.163, rz - .006), (.142, rz - .07), (.12, rz - .14), (.108, rz - .2), (.112, rz - .25)]
for k in range(N):
    ang = lambda q: 2 * math.pi * q / N
    hoop('eye', .009, .0022, (.165 * math.cos(ang(k)), ry + .165 * math.sin(ang(k)), rz - .012), 'steel', seg=10, around=4, rot=(math.pi / 2, 0, ang(k)))
    for i in range(len(rows) - 1):
        (r0, a0), (r1, a1) = rows[i], rows[i + 1]; o = .5 * (i % 2)
        for d in (-.5, .5): rod('cord', (r0 * math.cos(ang(k + o)), ry + r0 * math.sin(ang(k + o)), a0), (r1 * math.cos(ang(k + o + d)), ry + r1 * math.sin(ang(k + o + d)), a1), .0026, 'cord', 5)
sz = 2.30
prism('hood', [(yb - .17, sz - .11), (yb - .20, sz + .125), (yb + .05, sz + .125), (yb + .05, sz - .13)], -W + .035, W - .035, 'tint_lam', .006)
n0, n1 = (yb - .1725, sz - .095), (yb - .1995, sz + .105); quad('art_score', [(-W + .055, n0[0], n0[1]), (W - .055, n0[0], n0[1]), (W - .055, n1[0], n1[1]), (-W + .055, n1[0], n1[1])], 'art_score')
for z, y in [(n0[1] - .004, n0[0]), (n1[1] + .004, n1[0])]: rod('score_trim', (-W + .045, y, z), (W - .045, y, z), .006, 'chrome', 8)
for sx in (-1, 1): cyl('flood', .034, .06, (sx * .27, yb - .13, sz - .155), 'black', rot=(-.35, 0, 0), bevel=.006); cyl('flood_face', .027, .004, (sx * .27, yb - .12, sz - .186), 'lamp_flood', rot=(-.35, 0, 0))

p = finish('hoops', OUT, distance=.3)
if p: preview(p, eye=(2.0, -3.4, 2.0), look=(0, .05, 1.2))
