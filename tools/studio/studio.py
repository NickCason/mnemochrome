"""The table everything lies on, path traced (Blender's Cycles, as the Python module bpy). One centimeter is one unit; x to the right, y up, the camera looks straight down.
Two places: the palette at (0, 0), and the board at (46, 0). Every light is taken by itself, in white; the game adds them up, colors them, and lets the leaves in front of the sun move.
Wood and things come from Poly Haven (CC0): fetch.py brings them.   python studio.py <place> <light> <points per cm> <samples> <out.exr> [bare]"""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix
place, light, fine, samples, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; bare = 'bare' in sys.argv[6:]
PH = os.environ.get('PH', '/mnt/fast/mnemochrome-studio/ph'); BOARD = 46.
VIEW = {'palette': (-24., 26., -17., 11.), 'board': (22., 72., -17., 11.)}[place]                    # they overlap a little: there the game fades from one to the other
if os.environ.get('CROP'): VIEW = tuple(float(v) for v in os.environ['CROP'].split(','))
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; BG = S.world.node_tree.nodes['Background']; rnd = random.Random(7)

# ---------------------------------------------------------------- materials
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; return m, t, t.nodes['Principled BSDF']
def plain(name, color, rough=.5, metal=0., **k):
    m, t, p = nodes(name); p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    for a, b in k.items(): p.inputs[a.replace('_', ' ')].default_value = b
    return m
def tex(t, path, data=False):
    n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True); n.interpolation = 'Cubic'
    if data: n.image.colorspace_settings.name = 'Non-Color'
    return n
def ramp(t, inp, stops):
    n = t.nodes.new('ShaderNodeValToRGB'); n.color_ramp.interpolation = 'EASE'; e = n.color_ramp.elements; e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
    for pos, c in stops[1:-1]: q = e.new(pos); q.color = (*c, 1)
    t.links.new(inp, n.inputs[0]); return n
def walnut(tile=74., turn=0.):
    m, t, p = nodes('walnut'); L = t.links.new; g = t.nodes.new('ShaderNodeNewGeometry'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / tile,) * 3; mp.inputs['Rotation'].default_value = (0, 0, turn); mp.inputs['Location'].default_value = tuple(float(v) for v in os.environ.get('WOOD', '.12,.30,0').split(',')); L(g.outputs['Position'], mp.inputs[0]); d = f'{PH}/smoked_walnut_veneer/'
    a = tex(t, d + 'Diffuse.jpg'); L(mp.outputs[0], a.inputs[0]); bw = t.nodes.new('ShaderNodeRGBToBW'); L(a.outputs[0], bw.inputs[0])
    c = ramp(t, bw.outputs[0], [(.10, (.0036, .0020, .0013)), (.23, (.0150, .0070, .0038)), (.36, (.0480, .0215, .0100)), (.56, (.1250, .0600, .0270))])                    # stained dark: its own light and dark, in the colors of old walnut
    r = tex(t, d + 'Rough.jpg', True); L(mp.outputs[0], r.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value, mr.inputs[4].default_value = .16, .34; L(r.outputs[0], mr.inputs[0])
    no = tex(t, d + 'nor_gl.jpg', True); L(mp.outputs[0], no.inputs[0]); nm = t.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = .55; nm.uv_map = ''; L(no.outputs[0], nm.inputs[1])
    # fine scratches of use, and where hands and jars have dulled it
    n1 = t.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .09; n1.inputs['Detail'].default_value = 5; L(g.outputs['Position'], n1.inputs['Vector']); add = t.nodes.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; L(n1.outputs[0], add.inputs[0]); add.inputs[1].default_value = .14; L(mr.outputs[0], add.inputs[2])
    L(c.outputs[0], p.inputs['Base Color']); L(add.outputs[0], p.inputs['Roughness']); L(nm.outputs[0], p.inputs['Normal']); p.inputs['Specular IOR Level'].default_value = .30; p.inputs['Coat Weight'].default_value = .10; p.inputs['Coat Roughness'].default_value = .08; return m
def crystal(ior=1.52):
    m = bpy.data.materials.new('crystal'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); g = t.nodes.new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value = ior; g.inputs['Roughness'].default_value = 0; g.inputs['Color'].default_value = (.985, 1, .995, 1); v = t.nodes.new('ShaderNodeVolumeAbsorption'); v.inputs['Color'].default_value = (.42, .86, .74, 1); v.inputs['Density'].default_value = .16; t.links.new(g.outputs[0], o.inputs[0]); t.links.new(v.outputs[0], o.inputs[1]); return m

# ---------------------------------------------------------------- bodies
def body(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); S.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth:
        for f in me.polygons: f.use_smooth = True
    return o
def plate(name, w, d, h, z, r, bevel, m, seg=6, at=(0, 0)):
    bm = bmesh.new(); P = []
    for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(9): q = math.radians(a + i * 90 / 8); P.append(bm.verts.new((at[0] + sx * (w / 2 - r) + r * math.cos(q), at[1] + sy * (d / 2 - r) + r * math.sin(q), z)))
    f = bm.faces.new(P); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, h)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = body(name, bm, m); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); b.harden_normals = True; return o
def lathe(name, prof, m, n=64, cap=True):
    bm = bmesh.new(); R = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] for r, z in prof]
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for ring in (R[0], R[-1]) if cap else ():
        try: bm.faces.new(ring)
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return body(name, bm, m)
def bring(name, only=None):
    """Something from the library, in centimeters; gives its parts, hung on one handle."""
    with bpy.data.libraries.load(f'{PH}/{name}/{name}.blend') as (a, b): b.objects = [o for o in a.objects if only is None or any(k in o for k in only)]
    h = bpy.data.objects.new(name, None); S.collection.objects.link(h); L = [o for o in b.objects if o and o.type == 'MESH']
    for o in b.objects:
        if o is None: continue
        S.collection.objects.link(o)
        if o.parent is None: o.parent = h
    h.scale = (100, 100, 100); return h, L
def bounds(L):
    bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in L for c in o.bound_box]; return [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]

# ---------------------------------------------------------------- the table
bm = bmesh.new(); V = [bm.verts.new(v) for v in ((-120, -70, 0), (170, -70, 0), (170, 60, 0), (-120, 60, 0))]; bm.faces.new(V); body('table', bm, walnut(), False)
if not bare:
    def outline(half, r, n=10): return [(sx * (half - r) + r * math.cos(math.radians(a + i * 90 / n)), sy * (half - r) + r * math.sin(math.radians(a + i * 90 / n))) for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for i in range(n + 1)]
    bm = bmesh.new(); R = [[bm.verts.new((x, y, z)) for x, y in outline(h, r)] for h, r, z in ((5.17, .32, .02), (5.2, .35, .05), (5.2, .35, .80), (4.74, .16, .98))]
    for a, b in zip(R, R[1:]):
        for i in range(len(a)): j = (i + 1) % len(a); bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(R[-1]); bm.faces.new(list(reversed(R[0]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); slab = body('slab', bm, crystal(float(os.environ.get('IOR', 1.52))), False); b = slab.modifiers.new('b', 'BEVEL'); b.width = .018; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(12)
    plate('opal', 9.44, 9.44, .012, .004, .14, .004, plain('opal', (.66, .66, .652), .8), 2)

# ---------------------------------------------------------------- what lies about
brass = plain('brass', (.78, .50, .20), .20, 1.); brass_old = plain('brass_old', (.42, .26, .11), .34, 1.); steel = plain('steel', (.62, .61, .60), .22, 1.); lack = plain('lack', (.012, .010, .010), .12, 0., Coat_Weight=1., Coat_Roughness=.03); wine = plain('wine', (.16, .008, .010), .14, 0., Coat_Weight=1., Coat_Roughness=.03); cream = plain('cream', (.70, .64, .52), .75); hair = plain('hair', (.030, .017, .010), .5); wax = plain('wax', (.86, .80, .68), .45, 0., Subsurface_Weight=.6, Subsurface_Scale=.8)
def pose(o, at, a=0., tilt=0.): o.rotation_euler = (0, tilt, a); o.location = at; return o
def brush(at, a, m=lack, long=21., thick=.42, tint=None, tilt=0.):
    """A paintbrush, its tip at the place given, the handle going off in the direction a (degrees)."""
    P = [lathe('tuft', [(.02, 0), (thick * .55, .5), (thick * .82, 1.2), (thick * .72, 1.9)], plain('tint', tint, .3) if tint else hair, 32), lathe('ferrule', [(thick * .72, 1.8), (thick * .76, 2.0), (thick * .70, 2.2), (thick * .74, 2.4), (thick * .66, 4.6)], brass, 32), lathe('handle', [(thick * .66, 4.5), (thick * .95, 5.6), (thick * 1.05, 7.), (thick * .62, 12.), (thick * .40, long - .6), (thick * .30, long - .1), (.02, long)], m, 32)]
    for o in P: o.rotation_mode = 'XYZ'; o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(a), 4, 'Z') @ Matrix.Rotation(math.radians(90 - tilt), 4, 'Y')
    return P
def ring(name, r0, r1, z0, z1, m, at, bevel=.06):
    o = lathe(name, [(r0, z0), (r1, z0), (r1, z1), (r0, z1), (r0, z0)], m, 96, False); o.location = (*at, 0); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'; return o
def cup(at, r=2.7, h=8.5, m=brass, wall=.14): o = lathe('cup', [(.02, 0), (r * .82, 0), (r * .86, .25), (r * .9, h * .5), (r, h - .1), (r - wall * .4, h), (r - wall, h - .12), (r * .9 - wall, h * .5), (r * .8, .4), (.02, .38)], m, 96); o.location = (*at, 0); return o
def standing(at, r, n, seed):
    q = random.Random(seed)
    for i in range(n): a = 360 * i / n + q.uniform(-25, 25); b = math.radians(a); lean = q.uniform(8, 17); L = q.uniform(17, 21); c = q.choice([(.55, .02, .03), (.02, .10, .42), (.80, .46, .02), (.70, .69, .66), (.02, .26, .18), (.30, .02, .22)]); P = brush((0, 0, 0), 0, q.choice([lack, wine, lack]), L, q.uniform(.30, .52), c); M = Matrix.Translation((at[0] - math.cos(b) * r * .4, at[1] - math.sin(b) * r * .4, .6)) @ Matrix.Rotation(b, 4, 'Z') @ Matrix.Rotation(math.radians(lean), 4, 'Y') @ Matrix.Translation((0, 0, L)) @ Matrix.Rotation(math.pi, 4, 'X'); [setattr(o, 'matrix_world', M) for o in P]
def drops(cx, cy, rx, ry, n, seed, hole=None):
    """Paint that has dried where it fell, long ago."""
    q = random.Random(seed); C = [(.40, .03, .03), (.02, .07, .30), (.56, .34, .02), (.50, .49, .46), (.02, .18, .13), (.26, .02, .18), (.52, .16, .02), (.03, .18, .25), (.50, .49, .46)]; mats = [plain(f'dry{i}', c, .42) for i, c in enumerate(C)]
    for _ in range(n):
        x, y = q.gauss(cx, rx), q.gauss(cy, ry)
        if any(abs(x - h[0]) < h[2] and abs(y - h[1]) < h[3] for h in (hole or ())): continue                 # nothing where one mixes, and nothing where words stand
        r = min(.15, .014 + q.expovariate(1 / .024)); bm = bmesh.new(); c = bm.verts.new((x, y, r * .12)); k = 18; w = [1 + .16 * q.uniform(-1, 1) for _ in range(k)]; V = [bm.verts.new((x + r * w[i] * math.cos(6.2832 * i / k), y + r * w[i] * math.sin(6.2832 * i / k), .001)) for i in range(k)]; M = [bm.verts.new((x + .72 * r * w[i] * math.cos(6.2832 * i / k), y + .72 * r * w[i] * math.sin(6.2832 * i / k), r * .10)) for i in range(k)]
        for i in range(k): j = (i + 1) % k; bm.faces.new((V[i], V[j], M[j], M[i])); bm.faces.new((M[i], M[j], c))
        body('drop', bm, q.choice(mats))
def leaves(at, turn, scale=1., only=('_b',), up=9.):
    h, L = bring('calathea_orbifolia_01', only); h.location = (*at, up); h.rotation_euler = (0, 0, math.radians(turn)); h.scale = (100 * scale,) * 3
    if only != ('_b',): bpy.context.view_layer.update(); lo, hi = bounds(L); h.location = (at[0] - (lo[0] + hi[0]) / 2, at[1] - (lo[1] + hi[1]) / 2, up - lo[2] * .5)
    return h
def mat_():
    """A cutting mat under the board: dark, with a fine grid."""
    m, t, p = nodes('mat'); L = t.links.new; g = t.nodes.new('ShaderNodeNewGeometry'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], sp.inputs[0]); last = None
    for ax, every, w, much in ((0, 1., .018, .35), (1, 1., .018, .35), (0, 5., .030, .8), (1, 5., .030, .8)):
        a = t.nodes.new('ShaderNodeMath'); a.operation = 'PINGPONG'; a.inputs[1].default_value = every / 2; o = t.nodes.new('ShaderNodeMath'); o.operation = 'ADD'; o.inputs[1].default_value = every * 40 + (0 if ax else every / 2 - 46 % every + .5 * every); L(sp.outputs[ax], o.inputs[0]); L(o.outputs[0], a.inputs[0]); c = t.nodes.new('ShaderNodeMapRange'); c.inputs[1].default_value = w; c.inputs[2].default_value = w * .5; c.inputs[3].default_value = 0; c.inputs[4].default_value = much; L(a.outputs[0], c.inputs[0]); q = t.nodes.new('ShaderNodeMath'); q.operation = 'MAXIMUM'; q.inputs[1].default_value = 0; L(c.outputs[0], q.inputs[0])
        if last: L(last, q.inputs[1])
        last = q.outputs[0]
    k = t.nodes.new('ShaderNodeMix'); k.data_type = 'RGBA'; L(last, k.inputs[0]); k.inputs[6].default_value = (.020, .022, .024, 1); k.inputs[7].default_value = (.13, .135, .13, 1); L(k.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .62; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 24; b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .10; L(g.outputs['Position'], n.inputs['Vector']); L(n.outputs[0], b.inputs['Height']); L(b.outputs[0], p.inputs['Normal']); plate('mat', 15.4, 16.4, .28, .0, .5, .05, m, 3, (46, 0))
if place == 'palette':
    drops(1.5, -1, 11, 6.5, 110, 3, ((0, 0, 5.45, 5.45), (-10., 2.6, 4.6, 4.2), (-10., -4.2, 4.6, 3.))); cup((15.3, 4.9), 2.6); standing((15.3, 4.9), 2.4, 6, 5); brush((12.9, -7.6, .5), -20, lack, 22, .40, (.03, .12, .50)); brush((14.2, -6.5, .55), -11, wine, 20, .52, (.80, .46, .02)); leaves((-20.6, 12.4), 205, .55)
else:
    mat_(); drops(47, 0, 10, 7, 90, 11, ((46., 0, 7.9, 8.4), (34.6, 0, 4.8, 7.))); ring('tape', 1.95, 3.0, .02, 1.7, cream, (57.3, -5.2)); ring('core', 1.85, 1.98, .0, 1.72, plain('card', (.32, .21, .12), .8), (57.3, -5.2)); cup((28.4, 7.2), 2.3, 7.5, brass_old); standing((28.4, 7.2), 2.1, 5, 9); brush((30.4, -7.4, .5), 196, lack, 21, .46, (.75, .74, .70))
CANDLE = (57.6, 4.4) if place == 'board' else (15.8, -2.2)
def candle(at):
    x, y = at; ring('dish', .02, 2.6, .02, .22, brass, at); o = lathe('rim', [(2.4, .2), (2.7, .5), (2.85, .55), (2.8, .42), (2.55, .15)], brass, 96); o.location = (x, y, 0); o = lathe('socket', [(1.35, .2), (1.30, 1.2), (1.45, 1.3), (1.42, 1.5), (1.2, 1.5)], brass, 96); o.location = (x, y, 0)
    o = lathe('stick', [(1.15, .4), (1.12, 6.8), (1.02, 7.05), (.85, 7.02), (.55, 6.82), (.02, 6.78)], wax, 64); o.location = (x, y, 0); o = lathe('wick', [(.05, 6.7), (.05, 7.4), (.02, 7.45)], plain('wick', (.01, .01, .01), .9), 12); o.location = (x, y, 0)
candle(CANDLE)

# ---------------------------------------------------------------- the lights, each by itself
TO = Vector((-.62, .66, 1.05)).normalized(); mid = Vector((0., 0., 0.)) if place == 'palette' else Vector((BOARD, 0., 0.))
def lamp(kind, at, to, **k):
    d = bpy.data.lights.new(kind, kind); o = bpy.data.objects.new(kind, d); S.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler()
    for a, b in k.items(): setattr(d, a, b)
    return o
def bars():
    """The frame of the window, far off, so its shadow is soft."""
    q = Vector((-.70, .52, .56)).normalized(); u = Vector((q.y, -q.x, 0)).normalized(); v = q.cross(u); c = Vector((0., 0., 0.)) + mid + q * 170; L = []
    for i in range(-3, 4): L.append((c + u * (i * 23. + 6), v * 90, u * 1.7))
    for i in range(-2, 3): L.append((c + v * (i * 30. + 9), u * 90, v * 1.7))
    bm = bmesh.new()
    for p, a, b in L: bm.faces.new([bm.verts.new(p + s * a + t * b) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    o = body('bars', bm, plain('bar', (0, 0, 0), 1), False); o.visible_camera = False; return o
BG.inputs[1].default_value = 0; BG.inputs[0].default_value = (1, 1, 1, 1); frame = None
if light == 'soft':
    lamp('AREA', mid + TO * 260, mid, shape='RECTANGLE', size=150, size_y=210, energy=4e6); BG.inputs[1].default_value = .06
    for d, e in ((Vector((-1, .06, 1)), 34), (Vector((.06, 1, 1)), 20), (Vector((1, -.1, 1.02)), 5.), (Vector((-.1, -1, 1.02)), 3.)):              # white cards, as a photographer sets them up: only what mirrors sees them, and the bevel lights up
        n, t, p = nodes('white card'); p.inputs['Emission Color'].default_value = (1, 1, 1, 1); p.inputs['Emission Strength'].default_value = e; c = mid + d.normalized() * 150; u = d.cross(Vector((0, 0, 1))).normalized() * 75; v = d.cross(u).normalized() * 34; bm = bmesh.new(); bm.faces.new([bm.verts.new(c + a * u + b * v) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); o = body('white card', bm, n, False)
        if not bare: only = bpy.data.collections.new('glass only'); only.objects.link(slab); o.light_linking.receiver_collection = only
        o.visible_diffuse = o.visible_shadow = o.visible_camera = False
elif light == 'sun':
    for o in S.objects:
        if 'calathea' in o.name: o.visible_shadow = False                                    # what moves in front of the sun, the game does itself
    lamp('SUN', (0, 0, 100), tuple(-Vector((-.70, .52, .56)) + Vector((0, 0, 100))), energy=4, angle=math.radians(float(os.environ.get('WIDE', 1.6)))); frame = bars()
elif light == 'lamp': lamp('AREA', mid + Vector((17., 15., 27.)), mid + Vector((1., 0, 0)), shape='DISK', size=7, energy=2e5); BG.inputs[1].default_value = .012
elif light == 'tube': lamp('AREA', mid + Vector((-10., 40., 170.)), mid, shape='RECTANGLE', size=130, size_y=9, energy=3e6); lamp('AREA', mid + Vector((-10., -60., 170.)), mid, shape='RECTANGLE', size=130, size_y=9, energy=2e6); BG.inputs[1].default_value = .10
else:
    f = Vector((*CANDLE, 8.6)) + (Vector((.55, -.45, .5)) if light == 'flameB' else Vector((0, 0, 0))); d = bpy.data.lights.new('flame', 'POINT'); d.energy = 6e4; d.shadow_soft_size = .55; o = bpy.data.objects.new('flame', d); S.collection.objects.link(o); o.location = f; BG.inputs[1].default_value = .004
    e, t, p = nodes('burn'); p.inputs['Emission Color'].default_value = (1, .93, .78, 1); p.inputs['Emission Strength'].default_value = 60; o = lathe('fire', [(.02, 0), (.28, .35), (.34, .8), (.22, 1.5), (.02, 2.3)], e, 32); o.location = (f.x, f.y, f.z - 1.1); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False

# ---------------------------------------------------------------- the picture
x0, x1, y0, y1 = VIEW; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.clip_end = 400; C = bpy.data.objects.new('c', cam); S.collection.objects.link(C); S.camera = C; R = S.render; R.engine = 'CYCLES'; Y = S.cycles
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in os.environ.get('GPU', 'CUDA,OPTIX').split(','):
    try:
        prefs.compute_device_type = kind; prefs.get_devices(); on = [d for d in prefs.devices if d.type == kind]
        if on: [setattr(d, 'use', d.type == kind) for d in prefs.devices]; Y.device = 'GPU'; print('on', kind, on[0].name); break
    except Exception as e: print(kind, e)
Y.use_adaptive_sampling = True; Y.adaptive_threshold = .008; Y.max_bounces = 14; Y.transmission_bounces = 12; Y.diffuse_bounces = 5; Y.glossy_bounces = 6; Y.caustics_refractive = Y.caustics_reflective = True; Y.blur_glossy = .4; Y.sample_clamp_indirect = 0 if light == 'sun' else 12; Y.use_denoising = True; Y.denoiser = 'OPENIMAGEDENOISE'
S.view_settings.view_transform = 'Raw'; R.image_settings.file_format = 'OPEN_EXR'; R.image_settings.color_depth = '32'; R.resolution_percentage = 100
def shoot(cx, cy, w, h, px, py, n, path): C.location = (cx, cy, 200); cam.ortho_scale = max(w, h); R.resolution_x, R.resolution_y = px, py; Y.samples = n; R.filepath = path; bpy.ops.render.render(write_still=True)
import numpy as np
def read(path): i = bpy.data.images.load(path); i.colorspace_settings.name = 'Non-Color'; a = np.empty(i.size[0] * i.size[1] * i.channels, np.float32); i.pixels.foreach_get(a); a = a.reshape(i.size[1], i.size[0], i.channels)[:, :, :3].copy(); bpy.data.images.remove(i); return a
# how bright is a white sheet in the middle? Everything is told in shares of that
bm = bmesh.new(); bm.faces.new([bm.verts.new((mid.x + a, mid.y + b, 1.2)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); card = body('card', bm, plain('white', (.96, .96, .96), 1), False)
if frame: frame.hide_render = True
shoot(mid.x, mid.y, 1.6, 1.6, 48, 48, 128, out + '.card.exr'); white = float(read(out + '.card.exr')[12:36, 12:36].mean()) / .96; bpy.data.objects.remove(card)
if frame: frame.hide_render = False
print('white', white); shoot((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, round((x1 - x0) * fine), round((y1 - y0) * fine), samples, out); a = read(out) / white; np.save(out.replace('.exr', '.npy'), a.astype(np.float16)); print('done', out, a.shape, 'mean', a.mean((0, 1)))
