"""Real things to see a color on: a toy car, an electric guitar, a mug, the wall of a room. Each is taken in every light twice, its paint once black and once white (.8). What lies between the two is straight, so the game can put any color in,
and what the paint sends on to the table or the floor comes along by itself. A third picture (turn) says for every painted spot which way it mirrors, for paints that hold flakes.
python things.py <car|guitar|mug|wall> <day|lamp|tube|candle> <black|white|turn> <width> <samples> <out.exr>"""
import sys, os, math, random
thing, light, how, width, samples, out = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]; out = os.path.abspath(out); MINE = (light, samples, out); HERE = os.path.dirname(os.path.abspath(__file__)); sys.argv = ['studio.py', 'palette', 'soft', '10', '10', out]
src = open(os.path.join(HERE, 'studio.py')).read(); exec(src.split('# ---------------------------------------------------------------- the table\n')[0]); lies = src.split('# ---------------------------------------------------------------- what lies about\n')[1].split('def drops(')[0]; exec(lies); light, samples, out = MINE
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
W, H = width, round(width * .625); WHITE = .8
# ---------------------------------------------------------------- the paint
def paint(m, mask=None, gloss=.30, coat=1., rough=.03):
    """Makes a material the painted one, wherever mask (a socket) is 1."""
    t = m.node_tree; p = t.nodes['Principled BSDF']; L = t.links.new; v = {'black': 0., 'white': WHITE, 'turn': 0.}[how]; col = t.nodes.new('ShaderNodeRGB'); col.outputs[0].default_value = (v, v, v, 1)
    if mask is None: L(col.outputs[0], p.inputs['Base Color'])
    else:
        k = t.nodes.new('ShaderNodeMix'); k.data_type = 'RGBA'; L(mask, k.inputs[0]); L(col.outputs[0], k.inputs[7]); old = p.inputs['Base Color'].links
        if old: L(old[0].from_socket, k.inputs[6])
        else: k.inputs[6].default_value = p.inputs['Base Color'].default_value
        L(k.outputs[2], p.inputs['Base Color'])
    if mask is None: p.inputs['Roughness'].default_value = gloss; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = rough
    if how == 'turn':
        t.nodes.active = None; o = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); g = t.nodes.new('ShaderNodeNewGeometry')
        def vm(op, a, b=None, val=None):
            n = t.nodes.new('ShaderNodeVectorMath'); n.operation = op; L(a, n.inputs[0])
            if b is not None: L(b, n.inputs[1])
            if val is not None: n.inputs[1].default_value = val
            return n
        away = vm('SCALE', g.outputs['Incoming']); away.inputs['Scale'].default_value = -1; r = vm('REFLECT', away.outputs[0], g.outputs['Normal']); h = vm('NORMALIZE', vm('ADD', r.outputs[0], val=(0, 0, 1.0001)).outputs[0]); e = vm('MULTIPLY_ADD', h.outputs[0]); e.inputs[1].default_value = (.5, .5, 0); e.inputs[2].default_value = (.5, .5, 1.); em = t.nodes.new('ShaderNodeEmission'); L(e.outputs[0], em.inputs[0])
        if mask is None: L(em.outputs[0], o.inputs[0])
        else: d = t.nodes.new('ShaderNodeEmission'); d.inputs[0].default_value = (0, 0, 0, 1); x = t.nodes.new('ShaderNodeMixShader'); L(mask, x.inputs[0]); L(d.outputs[0], x.inputs[1]); L(em.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs[0])
        m['painted'] = 1
    return m
def wood(tile=74., turn=0.): bm = bmesh.new(); bm.faces.new([bm.verts.new(v) for v in ((-260, -120, 0), (260, -120, 0), (260, 200, 0), (-260, 200, 0))]); return body('table', bm, walnut(tile, turn), False)
def tube(P, r, m, n=12, closed=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = n // 2; s = c.splines.new('NURBS'); s.points.add(len(P) - 1); s.use_endpoint_u = not closed; s.use_cyclic_u = closed; s.order_u = 4; s.resolution_u = 12
    for q, p in zip(s.points, P): q.co = (*p, 1)
    c.materials.append(m); o = bpy.data.objects.new('t', c); S.collection.objects.link(o); return o
def slab(outline, z0, z1, bevel, m, seg=6, smooth=6):
    """A flat body with a rounded edge; outline: points it runs through, smoothly."""
    n = len(outline); P = []
    for i in range(n):
        a, b, c, d = (Vector((*outline[(i + k) % n], 0)) for k in (-1, 0, 1, 2))
        for j in range(smooth): t = j / smooth; P.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((p.x, p.y, z0)) for p in P]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, z1 - z0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = body('slab', bm, m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(60); b.harden_normals = True
    return o
def box(c, d, m, bevel=.05, a=0.):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, verts=bm.verts, vec=d); o = body('box', bm, m, True); o.location = c; o.rotation_euler = (0, 0, a); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.harden_normals = True; return o
def group(objs, at, rot=(0, 0, 0), scale=1.): h = bpy.data.objects.new('h', None); S.collection.objects.link(h); [setattr(o, 'parent', h) for o in objs]; h.location = at; h.rotation_euler = [math.radians(a) for a in rot]; h.scale = (scale,) * 3; return h
def shine(name, at, to, size, power, spread=None, shape='RECTANGLE'):
    d = bpy.data.lights.new(name, 'AREA'); d.shape = shape; d.size = size[0]; d.size_y = size[-1]; d.energy = power; o = bpy.data.objects.new(name, d); S.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); return o
def card_(at, u, v, e):
    m, t, p = nodes('glow'); p.inputs['Emission Color'].default_value = (1, 1, 1, 1); p.inputs['Emission Strength'].default_value = e; bm = bmesh.new(); at = Vector(at); u = Vector(u); v = Vector(v); bm.faces.new([bm.verts.new(at + a * u + b * v) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); o = body('glow', bm, m, False); o.visible_camera = o.visible_diffuse = o.visible_shadow = False; return o
def flame(at, power):
    d = bpy.data.lights.new('flame', 'POINT'); d.energy = power; d.shadow_soft_size = .6; o = bpy.data.objects.new('flame', d); S.collection.objects.link(o); o.location = at; m, t, p = nodes('burn'); p.inputs['Emission Color'].default_value = (1, .9, .72, 1); p.inputs['Emission Strength'].default_value = 40; f = lathe('fire', [(.02, 0), (.30, .4), (.36, .9), (.24, 1.7), (.02, 2.7)], m, 32); f.location = (at[0], at[1], at[2] - 1.2); f.visible_shadow = f.visible_diffuse = False
old = S.objects[:]; [bpy.data.objects.remove(o) for o in old]
BG.inputs[0].default_value = (1, 1, 1, 1); amb = {'day': .16, 'lamp': .055, 'tube': .16, 'candle': .022}[light]; BG.inputs[1].default_value = amb; focus = None; CARD = ((0, 0, 1.2), (0, 0, 1))
chrome = plain('chrome', (.72, .72, .71), .06, 1.); black = plain('black', (.012, .012, .013), .35)
def candle_at(at, power, up=0.): candle_(at, up); flame((at[0], at[1], 8.8 + up), power)
def candle_(at, up=0.):
    x, y = at; P = [lathe('socket', [(1.35, .2), (1.30, 1.2), (1.45, 1.3), (1.42, 1.5), (1.2, 1.5)], brass, 96), lathe('stick', [(1.15, .4), (1.12, 6.8), (1.02, 7.05), (.85, 7.02), (.55, 6.82), (.02, 6.78)], wax, 64), lathe('wick', [(.05, 6.7), (.05, 7.4), (.02, 7.45)], plain('wick', (.01, .01, .01), .9), 12), lathe('dish', [(.02, .02), (2.2, .02), (2.4, .45), (2.25, .42), (2.0, .2), (.02, .2)], brass, 96)]
    for o in P: o.location = (x, y, up)
    lathe('foot', [(.02, .02), (3.3, .02), (3.4, .3), (2.9, .6), (1.2, 1.1), (.62, 2.2), (.50, up * .45 + 1), (.95, up * .5 + 1), (.50, up * .55 + 1), (.55, up - .4), (1.3, up + .05)] if up else [(.02, .01), (2.6, .01), (2.85, .5), (2.4, .2)], brass, 96).location = (x, y, 0)

# ---------------------------------------------------------------- the four things: what, seen from where, and where the lights stand
if thing == 'car':
    wood(74, .5); bpy.ops.import_scene.gltf(filepath=f'{PH}/ToyCar/ToyCar.glb'); K = [o for o in bpy.data.objects if o.name in ('ToyCar', 'Glass')]
    for o in list(S.objects):
        if o.name == 'Fabric' or o.type == 'CAMERA': bpy.data.objects.remove(o)
    m = bpy.data.materials['ToyCar']; t = m.node_tree; img = next(n for n in t.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.name.startswith('Image_2')); sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(img.outputs[0], sp.inputs[0]); a = t.nodes.new('ShaderNodeMath'); a.operation = 'SUBTRACT'; t.links.new(sp.outputs[1], a.inputs[0]); t.links.new(sp.outputs[0], a.inputs[1]); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .03; r.inputs[2].default_value = .10; t.links.new(a.outputs[0], r.inputs[0]); paint(m, r.outputs[0]); p = t.nodes['Principled BSDF']
    for name, to in (('Metallic', 0.), ('Roughness', .34)):                      # under the lacquer it is paint, not metal
        old = p.inputs[name].links[0].from_socket; k = t.nodes.new('ShaderNodeMix'); t.links.new(r.outputs[0], k.inputs[0]); t.links.new(old, k.inputs[2]); k.inputs[3].default_value = to; t.links.new(k.outputs[0], p.inputs[name])
    for n in ('Coat Weight',):
        for l in list(p.inputs[n].links): t.links.remove(l)
        p.inputs[n].default_value = 1.
    p.inputs['Coat Roughness'].default_value = .02; bpy.context.view_layer.update(); lo, hi = bounds(K); h = group(K, (0, 0, 0), (0, 0, 0), 380.); bpy.context.view_layer.update(); lo, hi = bounds(K); h.location = (-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]); h.rotation_euler = (0, 0, math.radians(-52)); candle_((13.5, 9.5)) if light != 'candle' else None
    cup((-15, 17), 2.7, 8.6); standing((-15, 17), 2.5, 6, 5); eye, at, lens, f, focus = (-16.5, -26.5, 11.5), (-4.3, .6, 1.9), 62, 17, (-1.6, -2.6, 2.4)
    if light == 'day': shine('w', (-90, 60, 95), (0, 0, 0), (90, 120), 9e5); card_((-60, -50, 70), (0, 34, 18), (22, -16, 26), 1.6); card_((70, 20, 60), (0, 40, 0), (-16, 0, 26), .9)
    elif light == 'lamp': shine('l', (26, 14, 34), (0, 0, 0), (9, 9), 9e4, shape='DISK')
    elif light == 'tube': shine('t1', (0, -30, 170), (0, -30, 0), (240, 8), 9e5); shine('t2', (0, 70, 170), (0, 70, 0), (240, 8), 9e5)
    else: candle_at((12.5, 5.5), 3e4, 5.)
    LIGHT = {'day': (-90, 60, 95), 'lamp': (26, 14, 34), 'tube': (0, 0, 170), 'candle': (12.5, 5.5, 13.8)}[light]; CARD = ((0, 0, 5.), (0, 0, 1))
elif thing == 'mug':
    wood(74, .2); pm = paint(plain('glaze', (.5, .5, .5), .25)); inn = plain('inner', (.80, .78, .73), .12, 0., Coat_Weight=1., Coat_Roughness=.02); n = 128
    outer = [(.02, .12), (3.15, .12), (3.35, .0), (3.55, .05), (3.85, .5), (4.05, 1.4), (4.12, 4.5), (4.14, 8.2), (4.16, 9.15), (4.12, 9.32)]; inner = [(4.12, 9.32), (4.02, 9.40), (3.90, 9.30), (3.82, 8.8), (3.80, 1.6), (3.4, .75), (.02, .7)]
    a = lathe('outer', outer, pm, n, False); b = lathe('inner', inner, inn, n, False); c = lathe('coffee', [(.02, 7.6), (3.70, 7.6), (3.80, 7.66)], plain('coffee', (.018, .007, .003), .04, 0., Coat_Weight=1., Coat_Roughness=.01), n, False)
    hd = tube([(3.95, 0, 7.9), (4.9, 0, 8.25), (6.6, 0, 7.9), (7.35, 0, 6.2), (7.2, 0, 4.3), (6.2, 0, 2.7), (4.9, 0, 2.0), (3.98, 0, 1.75)], .56, pm, 24); hd.data.bevel_depth = .52; g = group([a, b, c, hd], (0, 0, 0), (0, 0, -28)); [setattr(o, 'location', (-11.5, 12, 0)) for o in [cup((-11.5, 12), 2.5, 7.6)]]; standing((-11.5, 12), 2.3, 5, 9)
    sp_ = plain('spoon', (.75, .74, .72), .10, 1.); sc = lathe('bowl', [(.02, .16), (.7, .22), (1.25, .42), (1.5, .72), (1.44, .75), (1.2, .5), (.65, .32), (.02, .27)], sp_, 48); sc.scale = (1.35, .92, .8); st = tube([(1.7, 0, .50), (3.4, 0, .75), (6., 0, .55), (9.5, 0, .30), (11.5, 0, .34)], .17, sp_, 12); group([sc, st], (-8.2, -6.4, 0), (0, 0, -9)); candle_((14, 11)) if light != 'candle' else None
    eye, at, lens, f, focus = (-13, -35, 23), (-3.6, .8, 4.3), 57, 11., (-1., -3.6, 5.)
    if light == 'day': shine('w', (-90, 50, 80), (0, 0, 4), (80, 130), 8e5); card_((60, -30, 40), (18, 24, 0), (0, 0, 40), .7)
    elif light == 'lamp': shine('l', (24, 12, 34), (0, 0, 2), (9, 9), 9e4, shape='DISK')
    elif light == 'tube': shine('t1', (0, -30, 170), (0, -30, 0), (240, 8), 9e5); shine('t2', (0, 70, 170), (0, 70, 0), (240, 8), 9e5)
    else: candle_at((12.5, -3.5), 3e4, 6.)
    LIGHT = {'day': (-90, 50, 80), 'lamp': (24, 12, 34), 'tube': (0, 0, 170), 'candle': (12.5, -3.5, 14.8)}[light]; CARD = ((0, 0, 11.), (0, 0, 1))
elif thing == 'guitar':
    wood(90, 1.2); pm = paint(plain('lacquer', (.5, .5, .5), .25)); mint = plain('mint', (.74, .77, .68), .28, 0., Coat_Weight=.4); maple = plain('maple', (.62, .40, .19), .30, 0., Coat_Weight=.8, Coat_Roughness=.08); rose = plain('rosewood', (.045, .020, .012), .42); ivory = plain('ivory', (.60, .55, .43), .3, 0., Coat_Weight=.5)
    B = [(-20.6, 0), (-19.8, 8.2), (-15.2, 14.4), (-8.0, 16.2), (-1.0, 13.6), (4.2, 11.5), (9.4, 12.5), (14.6, 14.1), (18.8, 13.9), (20.9, 12.1), (19.8, 10.0), (15.4, 8.7), (12.0, 6.6), (10.9, 3.4), (11.4, 2.95), (11.4, -2.95), (10.0, -4.6), (10.6, -7.6), (13.4, -9.8), (16.0, -11.3), (15.7, -13.1), (12.2, -13.9), (6.6, -12.7), (2.2, -11.9), (-2.6, -13.1), (-8.6, -16.2), (-15.4, -14.9), (-19.6, -8.8)]
    G = [slab(B, 0, 4.4, 1.0, pm, 8, 10), slab([(11.2, 3.1), (13.4, 6.3), (15.6, 9.9), (13.8, 11.7), (9.2, 10.3), (4.2, 9.5), (.8, 10.2), (-3.0, 9.4), (-4.4, 6.6), (-4.2, 0), (-4.4, -5.2), (-8.6, -9.6), (-13.8, -11.9), (-14.8, -13.2), (-12.2, -14.1), (-6.4, -13.9), (-1.6, -11.6), (3.4, -10.2), (8.0, -10.9), (11.6, -11.9), (12.6, -10.4), (9.6, -7.6), (8.7, -4.7), (10.6, -2.9)], 4.38, 4.62, .06, mint, 2, 6)]
    for x, a in ((8.0, 0), (1.6, 0), (-4.9, .19)):
        G.append(slab([(x - 1.1, 3.4), (x - .9, 4.0), (x, 4.2), (x + .9, 4.0), (x + 1.1, 3.4), (x + 1.1, -3.4), (x + .9, -4.0), (x, -4.2), (x - .9, -4.0), (x - 1.1, -3.4)], 4.5, 5.35, .22, ivory, 4, 6)); G[-1].rotation_euler = (0, 0, a)
        for i in range(6): y = (i - 2.5) * 1.04; o = lathe('pole', [(.02, 5.44), (.20, 5.44), (.24, 5.40), (.24, 5.2)], chrome, 20); o.location = (x + math.sin(-a) * y, y, 0); G.append(o)
    G.append(box((-11.4, 0, 4.75), (4.2, 8.4, .5), chrome, .12)); [G.append(box((-11.6, (i - 2.5) * 1.05, 5.3), (3.1, .92, .55), chrome, .14)) for i in range(6)]
    for x, y in ((-6.2, -8.6), (-9.6, -10.3), (-12.4, -12.4)): o = lathe('knob', [(.02, 1.75), (.85, 1.72), (1.0, 1.55), (1.12, .5), (1.32, .1), (1.32, 0)], ivory, 48); o.location = (x, y, 4.62); G.append(o)
    G += [box((-1.6, -8.4, 4.75), (2.6, .5, .2), black, .05, .5), tube([(-1.6, -8.4, 4.7), (-1.5, -8.3, 6.0)], .16, chrome), tube([(-9.6, -4.4, 4.9), (-7.6, -5.1, 7.4), (-2.0, -7.6, 8.8), (5.0, -9.2, 8.2)], .27, chrome, 16)]; NL = 62.
    G += [box((9.8 + NL / 2, 0, 4.55), (NL + 1.2, 5.3, 2.0), maple, .7), box((9.8 + NL / 2, 0, 5.75), (NL, 5.3, .55), rose, .12)]
    for i in range(24): x = 9.8 + NL - NL * (1 - 2 ** (-(23 - i) / 12)) * 1.33; G.append(box((x, 0, 6.06), (.24, 5.3, .16), chrome, .06))
    [G.append(tube([(-11.6, (i - 2.5) * 1.03, 5.95), (30, (i - 2.5) * .92, 6.75), (9.8 + NL, (i - 2.5) * .76, 6.5)], .030 + .010 * i, plain(f's{i}', (.80, .74, .62) if i > 2 else (.75, .75, .75), .18, 1.), 8)) for i in range(6)]
    group(G, (0, 0, .3), (0, 0, 24)); eye, at, lens, f, focus = (-18, -64, 46), (-7.5, 1.4, 2.5), 50, 24, (-2, -2, 4.6)
    if light == 'day': shine('w', (-150, 110, 130), (0, 0, 0), (120, 170), 2.4e6); card_((0, 130, 90), (90, 0, 0), (0, -26, 40), 1.5); card_((110, -20, 80), (0, 60, 0), (-24, 0, 40), .7)
    elif light == 'lamp': shine('l', (44, 34, 52), (0, 0, 0), (13, 13), 2.4e5, shape='DISK')
    elif light == 'tube': shine('t1', (0, 40, 190), (0, 40, 0), (260, 9), 1.2e6); shine('t2', (0, 150, 190), (0, 150, 0), (260, 9), 1.2e6)
    else: candle_at((16, 28), 9e4, 16.)
    LIGHT = {'day': (-150, 110, 130), 'lamp': (44, 34, 52), 'tube': (0, 60, 190), 'candle': (16, 28, 24.8)}[light]; CARD = ((0, 0, 7.), (0, 0, 1))
else:
    m, t, p = nodes('parquet'); g = t.nodes.new('ShaderNodeNewGeometry'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 190,) * 3; t.links.new(g.outputs['Position'], mp.inputs[0]); d = f'{PH}/herringbone_parquet/'; a = tex(t, d + 'Diffuse.jpg'); t.links.new(mp.outputs[0], a.inputs[0]); hs = t.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value = .62; t.links.new(a.outputs[0], hs.inputs['Color']); t.links.new(hs.outputs[0], p.inputs['Base Color']); r = tex(t, d + 'Rough.jpg', True); t.links.new(mp.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], p.inputs['Roughness'])
    bm = bmesh.new(); bm.faces.new([bm.verts.new(v) for v in ((-420, -520, 0), (420, -520, 0), (420, 0, 0), (-420, 0, 0))]); body('floor', bm, m, False); pm = paint(plain('wall', (.5, .5, .5), .62), None, .62, 0.); bm = bmesh.new(); bm.faces.new([bm.verts.new(v) for v in ((-420, 0, 0), (420, 0, 0), (420, 0, 290), (-420, 0, 290))]); body('wall', bm, pm, False)
    trim = plain('trim', (.78, .775, .76), .35); box((0, -1., 6.5), (840, 2., 13), trim, .5); bm = bmesh.new(); bm.faces.new([bm.verts.new(v) for v in ((-420, -520, 290), (420, -520, 290), (420, 0, 290), (-420, 0, 290))]); body('ceiling', bm, plain('ceiling', (.8, .8, .79), .9), False)
    h, L = bring('modern_arm_chair_01'); h.location = (48, -78, 0); h.rotation_euler = (0, 0, math.radians(-24)); h, L = bring('side_table_01'); h.location = (-34, -44, 0); bpy.context.view_layer.update(); lo, hi = bounds(L); top = hi[2]; h, L = bring('potted_plant_04'); bpy.context.view_layer.update(); lo, hi = bounds(L); s = 62 / (hi[2] - lo[2]); h.scale = (100 * s,) * 3; h.location = (-34, -44, top)
    fr = plain('frame', (.02, .018, .016), .3); pic = plain('picture', (.80, .78, .73), .7); [box((72 + dx, -1.6, 166 + dz), d, fr, .2) for dx, dz, d in ((0, 35, (56, 3, 2.2)), (0, -35, (56, 3, 2.2)), (-27, 0, (2.2, 3, 70)), (27, 0, (2.2, 3, 70)))]; box((72, -.9, 166), (52, 1, 68), pic, .1); [setattr(lathe('dot', [(.01, 0), (r_, 0), (r_, -.02)], plain('dot', c_, .7), 64, False), 'matrix_world', Matrix.Translation((72 + x_, -1.45, 166 + z_)) @ Matrix.Rotation(math.radians(90), 4, 'X')) for x_, z_, r_, c_ in ((-4, 8, 14, (.05, .055, .06)), (8, -9, 9, (.55, .50, .42)))]
    eye, at, lens, f, focus = (-22, -430, 118), (-6, 0, 108), 40, 16, (0, -60, 90)
    if light == 'day': shine('w', (-390, -230, 175), (60, -20, 60), (150, 190), 6e6)
    elif light == 'lamp': stand = plain('stand', (.03, .028, .026), .4, 1.); tube([(118, -38, 0), (118, -38, 80), (118, -38, 142)], .9, stand); lathe('foot', [(.02, 0), (15, 0), (15, 1.6), (.02, 2.2)], stand, 64).location = (118, -38, 0); sh = lathe('shade', [(17, 138), (12.5, 168)], plain('shade', (.75, .70, .60), .9, 0., Transmission_Weight=.0), 64, False); sh.location = (118, -38, 0); sh.visible_shadow = True; d = bpy.data.lights.new('b', 'POINT'); d.energy = 5e5; d.shadow_soft_size = 5; o = bpy.data.objects.new('b', d); S.collection.objects.link(o); o.location = (118, -38, 152); sm = sh.data.materials[0]; sm.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, .95, .85, 1); sm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 9.
    elif light == 'tube': shine('t1', (-60, -150, 288), (-60, -150, 0), (150, 10), 1.6e6); shine('t2', (130, -150, 288), (130, -150, 0), (150, 10), 1.6e6)
    else: d = bpy.data.lights.new('b', 'POINT'); d.energy = 4e5; d.shadow_soft_size = 1.2; o = bpy.data.objects.new('b', d); S.collection.objects.link(o); o.location = (-12, -70, 74); m_, t_, p_ = nodes('burn'); p_.inputs['Emission Color'].default_value = (1, .9, .72, 1); p_.inputs['Emission Strength'].default_value = 60; fl = lathe('fire', [(.02, 0), (.6, .8), (.72, 1.8), (.5, 3.4), (.02, 5.4)], m_, 32); fl.location = (-12, -70, 71); fl.visible_shadow = False; lathe('wax', [(.02, 0), (3, 0), (3, 12), (.02, 12)], wax, 48).location = (-12, -70, 58); box((-12, -70, 29), (30, 30, 58), plain('stool', (.05, .03, .02), .5), 1.)
    LIGHT = {'day': (-390, -230, 175), 'lamp': (118, -38, 152), 'tube': (30, -150, 288), 'candle': (-12, -70, 74)}[light]; CARD = ((-105, -.6, 150), (0, -1, 0)); BG.inputs[1].default_value = amb * .5

# ---------------------------------------------------------------- the picture
cam = bpy.data.cameras.new('c'); cam.lens = lens; cam.clip_end = 3000; cam.clip_start = 1; C = bpy.data.objects.new('c', cam); S.collection.objects.link(C); S.camera = C; C.location = eye; C.rotation_euler = (Vector(eye) - Vector(at)).to_track_quat('Z', 'Y').to_euler(); cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(focus) - Vector(eye)).length; cam.dof.aperture_fstop = f * 10. / 10; cam.dof.aperture_fstop = f / 100 if thing != 'wall' else 50
R = S.render; R.engine = 'CYCLES'; Y = S.cycles; prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in os.environ.get('GPU', 'CUDA,OPTIX').split(','):
    try:
        prefs.compute_device_type = kind; prefs.get_devices(); on = [d for d in prefs.devices if d.type == kind]
        if on: [setattr(d, 'use', d.type == kind) for d in prefs.devices]; Y.device = 'GPU'; print('on', kind, on[0].name); break
    except Exception as e: print(kind, e)
Y.use_adaptive_sampling = True; Y.adaptive_threshold = .01; Y.max_bounces = 12; Y.transmission_bounces = 10; Y.diffuse_bounces = 5; Y.blur_glossy = .3; Y.sample_clamp_indirect = 10; Y.use_denoising = how != 'turn'; Y.denoiser = 'OPENIMAGEDENOISE'; S.view_settings.view_transform = 'Raw'; R.image_settings.file_format = 'OPEN_EXR'; R.image_settings.color_depth = '32'
def read(path): i = bpy.data.images.load(path); i.colorspace_settings.name = 'Non-Color'; a = np.empty(i.size[0] * i.size[1] * i.channels, np.float32); i.pixels.foreach_get(a); a = a.reshape(i.size[1], i.size[0], i.channels)[:, :, :3].copy(); bpy.data.images.remove(i); return a
if how == 'turn':
    dark = bpy.data.materials.new('dark'); dark.use_nodes = True; dark.node_tree.nodes.clear(); o = dark.node_tree.nodes.new('ShaderNodeOutputMaterial'); e = dark.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1); dark.node_tree.links.new(e.outputs[0], o.inputs[0]); BG.inputs[1].default_value = 0
    for o in S.objects:
        if o.type == 'LIGHT': o.hide_render = True
        for s_ in getattr(o, 'material_slots', []):
            if s_.material and not s_.material.get('painted'): s_.material = dark
    white = 1.; cam.dof.use_dof = False
else:
    c = Vector(focus) if thing != 'wall' else Vector((-20, -4, 135)); n = ((Vector(LIGHT) if light != 'tube' else c + Vector((0, 0, 9)) if thing != 'wall' else Vector((30, -150, 230))) - c).normalized(); u = n.orthogonal().normalized() * (1.4 if thing != 'wall' else 9); v = n.cross(u); bm = bmesh.new(); bm.faces.new([bm.verts.new(c + a * u + b * v) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); k = body('card', bm, plain('white', (.96, .96, .96), 1), False); cc = bpy.data.cameras.new('cc'); cc.type = 'ORTHO'; cc.ortho_scale = u.length * 1.1; Q = bpy.data.objects.new('cc', cc); S.collection.objects.link(Q); Q.location = c + n * (2.2 if thing != 'wall' else 12); Q.rotation_euler = n.to_track_quat('Z', 'Y').to_euler(); cc.clip_start = .05; S.camera = Q; R.resolution_x = R.resolution_y = 32; Y.samples = 96; R.filepath = out + '.card.exr'; hid = [o for o in S.objects if o.type in ('MESH', 'CURVE') and o is not k and not o.name.startswith('glow') and not o.hide_render]
    for o in hid: o.hide_render = True
    bpy.ops.render.render(write_still=True); white = float(read(out + '.card.exr')[8:24, 8:24].mean()) / .96 / ({'day': 1.22, 'lamp': 1.35, 'tube': 1.1, 'candle': 1.35}[light] if thing != 'wall' or light != 'day' else .92); bpy.data.objects.remove(k); S.camera = C; os.remove(out + '.card.exr')
    for o in hid: o.hide_render = False
l = (Vector(LIGHT) - Vector(focus if thing != 'wall' else (0, 0, 130))).normalized(); print('white', white, 'to', round(l.x * 2 / (l.z + 1), 3), round(l.y * 2 / (l.z + 1), 3)); R.resolution_x, R.resolution_y = W, H; R.resolution_percentage = 100; Y.samples = samples; R.filepath = out; bpy.ops.render.render(write_still=True); a = read(out) / white; np.save(out.replace('.exr', '.npy'), a.astype(np.float16)); os.remove(out); print('done', thing, light, how, a.mean((0, 1)))
