"""Small helpers for building the arcade's machines in Blender, headless.

Run with a Python that has Blender's `bpy` module (`pip install bpy`). Blender is Z-up
with the player at -Y; the exporter turns that into the page's Y-up with the player at +Z.
Every part gets a bevel, because nothing made has a knife edge.
"""
import bpy, bmesh, math
from mathutils import Vector, Matrix

MATS = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()

def mat(name, color=(.8, .8, .8), rough=.5, metal=0.0, emit=None, emit_k=1.0, alpha=1.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .2
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = emit_k
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    MATS[name] = m; return m

def _finish(bm, name, material, bevel, segs=2):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(MATS[material])
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = segs; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    w = o.modifiers.new('normals', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    return o

def box(name, size, loc, material, bevel=.002, rot=(0, 0, 0), segs=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = _finish(bm, name, material, bevel, segs); o.location = loc; o.rotation_euler = rot; return o

def cyl(name, r, h, loc, material, axis='Z', r2=None, seg=None, bevel=.0015, rot=None):
    seg = seg or (14 if r < .012 else 24 if r < .03 else 36); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = _finish(bm, name, material, bevel); o.location = loc
    o.rotation_euler = rot if rot else {'Z': (0, 0, 0), 'Y': (math.radians(90), 0, 0), 'X': (0, math.radians(90), 0)}[axis]
    return o

def ball(name, r, loc, material, scale=(1, 1, 1), seg=20):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    o = _finish(bm, name, material, 0); o.location = loc; o.scale = scale; return o

def prism(name, profile, x0, x1, material, bevel=.003):
    """Extrude a (y, z) outline across the machine from x0 to x1."""
    bm = bmesh.new()
    a = [bm.verts.new((x0, y, z)) for y, z in profile]; b = [bm.verts.new((x1, y, z)) for y, z in profile]; n = len(profile)
    bm.faces.new(a); bm.faces.new(list(reversed(b)))
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, name, material, bevel)

def quad(name, corners, material):
    """A flat picture face with coordinates 0..1: corners are bottom-left, bottom-right, top-right, top-left."""
    bm = bmesh.new(); vs = [bm.verts.new(c) for c in corners]; f = bm.faces.new(vs); uv = bm.loops.layers.uv.new('UVMap')
    for loop, st in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]): loop[uv].uv = st
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(MATS[material]); return o

def tube(name, points, r, material, closed=False, seg=6):
    """A round rod through a list of points: wire guides, ramps, rubbers."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 1; cu.resolution_u = 5
    sp = cu.splines.new('NURBS'); sp.points.add(len(points) - 1)
    for p, c in zip(sp.points, points): p.co = (*c, 1)
    sp.use_endpoint_u = not closed; sp.use_cyclic_u = closed; sp.order_u = min(4, len(points))
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(MATS[material]); return o

def lathe(name, profile, material, seg=96, turn=0.0, bevel=0, planar=False):
    """Spin an (r, z) outline round the middle. Pictures wrap round it left to right as seen
    from outside, starting at `turn` degrees, or lie flat on it from above if `planar`."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); n = len(profile); big = max(r for r, _ in profile)
    run = [0]
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]): run.append(run[-1] + math.hypot(r1 - r0, z1 - z0))
    at = lambda k: math.radians(turn) + 2 * math.pi * k / seg
    rings = [[bm.verts.new((r * math.cos(at(k)), r * math.sin(at(k)), z)) for k in range(seg)] for r, z in profile]
    for i in range(n - 1):
        for k in range(seg):
            j = (k + 1) % seg; f = bm.faces.new((rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]))
            for loop, (kk, ii) in zip(f.loops, [(k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1)]):
                x, y, _ = loop.vert.co
                loop[uv].uv = ((x / big + 1) / 2, (y / big + 1) / 2) if planar else (kk / seg, run[ii] / run[-1])
    return _finish(bm, name, material, bevel)

def rod(name, a, b, r, material, seg=10):
    """A straight round bar from a to b."""
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    bm.transform(d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); o = _finish(bm, name, material, 0); o.location = (a + b) / 2; return o

def hoop(name, r, wire, loc, material, seg=48, around=8, rot=(0, 0, 0)):
    """A ring of round wire."""
    bm = bmesh.new(); vs = [[bm.verts.new(((r + wire * math.cos(2 * math.pi * j / around)) * math.cos(2 * math.pi * i / seg), (r + wire * math.cos(2 * math.pi * j / around)) * math.sin(2 * math.pi * i / seg), wire * math.sin(2 * math.pi * j / around))) for j in range(around)] for i in range(seg)]
    for i in range(seg):
        for j in range(around): bm.faces.new((vs[i][j], vs[(i + 1) % seg][j], vs[(i + 1) % seg][(j + 1) % around], vs[i][(j + 1) % around]))
    o = _finish(bm, name, material, 0); o.location = loc; o.rotation_euler = rot; return o

def finish(name, out, bake=1024, samples=40, distance=.22, keep=('glass', 'net')):
    """Freeze, join everything that is not a picture or see-through, shade it, export it."""
    import sys, os
    objs = freeze(); solid = [o for o in objs if not o['art'] and o.active_material.name not in keep and not o.name.startswith('move_')]
    moving = [o for o in objs if o.name.startswith('move_')]
    if moving: join(moving, 'move')                     # what the page slides about, as one piece
    body = join(solid, name)
    if '--no-bake' not in sys.argv: bake_ao(body, bake, samples, distance)
    os.makedirs(os.path.dirname(out), exist_ok=True); export(out)
    print('WROTE', name, os.path.getsize(out), 'bytes', 'tris', sum(len(p.vertices) - 2 for p in body.data.polygons))
    if '--preview' in sys.argv: return sys.argv[sys.argv.index('--preview') + 1]

def cut(target, cutter):
    """Cut the cutter's shape out of the target: real slots, wells and recesses."""
    m = target.modifiers.new('cut', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = cutter; m.solver = 'EXACT'
    target.modifiers.move(target.modifiers.find('cut'), 0)  # cut first, then bevel the result
    cutter.hide_render = True; cutter.display_type = 'WIRE'; cutter['cutter'] = True

def parent(children, to):
    for c in children: c.parent = to

def freeze():
    """Apply every modifier and transform, drop the cutters, and turn rods into meshes."""
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in list(bpy.context.scene.objects):
        if o.get('cutter') or o.type == 'EMPTY': continue
        ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world)
        n = bpy.data.objects.new(o.name, me); n['art'] = o.active_material.name.startswith('art_') if o.active_material else False; out.append((o, n))
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o, do_unlink=True)
    for _, n in out: bpy.context.collection.objects.link(n)
    return [n for _, n in out]

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = name; return objs[0]

def bake_ao(o, size=1024, samples=48, distance=.25):
    """Unwrap the joined mesh and bake where parts shade each other into one picture every material shares."""
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(o.name + '_ao', size, size); img.colorspace_settings.name = 'Non-Color'
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = distance
    grp = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    if not grp.interface.items_tree: grp.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    for slot in o.material_slots:
        nt = slot.material.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t; t.name = 'ao'
        g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = grp; nt.links.new(t.outputs['Color'], g.inputs['Occlusion'])
    floor = bpy.data.meshes.new('floor'); bm = bmesh.new(); bmesh.ops.create_grid(bm, size=4); bm.to_mesh(floor); bm.free(); fo = bpy.data.objects.new('floor', floor); bpy.context.collection.objects.link(fo)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='AO', margin=8, use_clear=True)
    bpy.data.objects.remove(fo, do_unlink=True); img.pack(); return img

def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_image_format='JPEG', export_image_quality=82, export_materials='EXPORT', export_cameras=False, export_lights=False)

def preview(path, eye=(1.6, -2.4, 1.7), look=(0, 0, .95), size=(900, 700), samples=48):
    """A quick path-traced picture of the model, to look at without opening the page."""
    sc = bpy.context.scene; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera = cam
    cam.location = eye; cam.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 45
    made = [cam]
    for loc, power, sz in [((1.5, -2.2, 2.8), 500, 1.6), ((-2.2, -1.0, 2.2), 180, 2.2), ((0, 2.2, 2.6), 120, 2)]:
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); l.data.energy = power; l.data.size = sz; l.location = loc; l.rotation_euler = (Vector((0, 0, .8)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(l); made.append(l)
    fl = bpy.data.meshes.new('fl'); bm = bmesh.new(); bmesh.ops.create_grid(bm, size=6); bm.to_mesh(fl); bm.free(); fo = bpy.data.objects.new('fl', fl); fo.data.materials.append(mat('pv_floor', (.05, .05, .055), .8)); bpy.context.collection.objects.link(fo); made.append(fo)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.filepath = path
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.02, .02, .025, 1)
    bpy.ops.render.render(write_still=True)
    for o in made: bpy.data.objects.remove(o, do_unlink=True)
