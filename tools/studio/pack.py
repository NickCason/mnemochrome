"""Packs the pictures of the table for the game: each number becomes its cube root (steps an eye can tell apart evenly), and then a PNG that pack.mjs turns into AVIF.
python pack.py <folder with .npy> <folder for .png> [name ...];   python pack.py leaves <out.png>: the shadow of a few twigs, out of focus"""
import sys, os, glob, math, random
import numpy as np, bpy
TOP = 1.25
def save(a, path):
    h, w = a.shape[:2]; a = np.repeat(a[:, :, None], 3, 2) if a.ndim == 2 else a; i = bpy.data.images.new('v', w, h); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1))], 2).astype(np.float32).ravel()); i.filepath_raw = path; i.file_format = 'PNG'; i.save(); bpy.data.images.remove(i); print(path, w, h)
def blur(a, s):
    r = int(s * 3) + 1; k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'wrap'), k, 'valid'), ax, a)
    return a
if sys.argv[1] == 'leaves':
    N = 768; q = random.Random(21); a = np.ones((N, N)); Y, X = np.mgrid[0:N, 0:N].astype(float)
    def leaf(x, y, d, L, W):
        global a
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                cx, cy = x + ox, y + oy
                if cx < -L or cy < -L or cx > N + L or cy > N + L: continue
                u = (X - cx) * math.cos(d) + (Y - cy) * math.sin(d); v = -(X - cx) * math.sin(d) + (Y - cy) * math.cos(d); t = np.clip(u / L, 0, 1); a[(u > 0) & (u < L) & (np.abs(v) < W * np.sin(np.pi * t ** .8) * (1 - .25 * t))] = 0
    for _ in range(9):
        x, y, d = q.uniform(0, N), q.uniform(0, N), q.uniform(0, 6.28)
        for i in range(q.randint(7, 12)):
            d += q.uniform(-.16, .16); x += 34 * math.cos(d); y += 34 * math.sin(d); s = 1 if i % 2 else -1; leaf(x, y, d + s * q.uniform(.6, 1.1), q.uniform(70, 125), q.uniform(15, 25)); leaf(x, y, d + math.pi, 34, 2.2)
    save(blur(a, 7.), sys.argv[2])
else:
    src, dst, names = sys.argv[1], sys.argv[2], sys.argv[3:]; os.makedirs(dst, exist_ok=True); rng = np.random.default_rng(1)
    for f in sorted(glob.glob(src + '/*.npy')):
        n = os.path.basename(f)[:-4]
        if names and n not in names: continue
        a = np.load(f).astype(np.float32); a = np.where(a > .9, .9 + .35 * (1 - np.exp(-(a - .9) / .35)), a); t = np.cbrt(np.clip(a, 0, TOP) / TOP); save(np.clip(t + (rng.random(t.shape) - .5) / 255, 0, 1), f'{dst}/{n}.png')
