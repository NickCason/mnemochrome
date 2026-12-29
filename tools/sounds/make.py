"""Cuts the sounds of the game out of recordings from freesound.org, all of them given away freely (CC0), and lays them one behind the other: what everybody hears in one file, what one can add on the sound panel in another.
python make.py <folder with the .mp3 originals> ; writes public/kit.mp3, public/more.mp3 and src/game/kit.js. What is what: SOURCES, name: number and who recorded it."""
import subprocess, sys, os, json, hashlib, numpy as np
R = 44100; D = sys.argv[1]; ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SOURCES = dict(trowel=746796, lotion=740836, glasslid=634152, ketchup=676371, squeeze=680684, scrape1=351366, scrape2=351367, aerosol=516815, tape=568949, glasswood=610391, glasscup=218333, glasswipe=204349, scrub=540972, tinfoil=337524, knifedown=489759, knifedown2=418522, lampsw=463437, hum=638895, match=464052, burning=845462, birds=459491, kalimba=536551, kalimba2=659909, bowl=535950,
    plate=162267, putty=661219, razor=631968, trowel2=831386, metalglass=466201, butter=542989, foam=699146, paste=676610, wetfood=711416, slime=448893, glasstap=327939, wineglass=835810, glassbell=170237, spoon=667186, rain=872569, fire=444920, purr=866343, clock=517102, sea=431853, wind=718411, cafe=478115)
def load(f, extra=''): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/{f}.mp3', *(['-af', extra] if extra else []), '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], capture_output=True).stdout, np.float32).copy()
def band(a, lo, hi):
    n = len(a); F = np.fft.rfft(a, 2 * n); f = np.fft.rfftfreq(2 * n, 1 / R); F *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 8); F *= 1 / np.sqrt(1 + (f / hi) ** 8); return np.fft.irfft(F)[:n].astype(np.float32)
def fade(a, i, o): a = a.copy(); i, o = int(i * R), int(o * R); a[:i] *= np.sin(np.linspace(0, np.pi / 2, i)) ** 2; a[-o:] *= np.cos(np.linspace(0, np.pi / 2, o)) ** 2; return a
rms = lambda a: float(np.sqrt((a ** 2).mean()) + 1e-9)
def loud(a, db, peak=.94): a = a * (10 ** (db / 20) / rms(a)); m = np.abs(a).max(); return a * min(1., peak / m) if m > peak else a
def even(a, win=.12, most=9.):
    """Brings loud and soft moments closer together."""
    k = int(win * R); e = np.sqrt(np.convolve(a ** 2, np.ones(k) / k, 'same') + 1e-10); g = np.clip(np.median(e) / e, 1 / most, most) ** .75; return a * g
def bed(f, cuts, lo, hi, db, extra='', flat=True):
    """A texture to take grains from: the good stretches of a recording, joined."""
    a = band(load(f, extra), lo, hi); x = int(.04 * R); out = None
    for s, e in cuts:
        p = a[int(s * R):int(e * R)]; p = p / rms(p); p = fade(p, .04, .04); out = p if out is None else np.concatenate([out[:-x], out[-x:] + p[:x], p[x:]])
    out = even(out) if flat else out; k = 3.6 * rms(out); return loud(np.tanh(out / k) * k, db, .8)                # single clicks do not stand out so far
def hits(f, cuts, lo, hi, db, extra='', i=.004, o=.05): a = band(load(f, extra), lo, hi); return [loud(fade(a[int(s * R):int(e * R)], i, min(o, (e - s) * .5)), db) for s, e in cuts]
def calm(a, much=.8):
    """Takes the single smacks out of a texture: whatever stands out of what comes before and after it."""
    from scipy import signal; f, t, Z = signal.stft(a, R, nperseg=1024, noverlap=768); m = np.abs(Z); l = signal.medfilt2d(m.astype(np.float32), (1, 21)); g = np.minimum(1, (l * 1.4 + 1e-9) / (m + 1e-9)) ** much; return signal.istft(Z * g, R, nperseg=1024, noverlap=768)[1][:len(a)].astype(np.float32)
def plain(a, most=1.15):
    """Takes the ringing out of it: whatever stands out of the tones next to it. Steel sings, and cut into grains that sounds like a wind chime."""
    from scipy import signal; out = a
    for n in (4096, 1024): f, t, Z = signal.stft(out, R, nperseg=n, noverlap=n * 3 // 4); m = np.abs(Z); w = max(5, int(420 / (R / n)) | 1); l = signal.medfilt2d(m.astype(np.float32), (w, 1)); out = signal.istft(Z * np.minimum(1, (l * most + 1e-9) / (m + 1e-9)), R, nperseg=n, noverlap=n * 3 // 4)[1][:len(a)].astype(np.float32)
    return out
def tuneless(a, much=.6, n=1024, wide=500):
    """Every moment gets, more or less, the tone that the whole has on average. What is left is how rough it is, and no melody."""
    from scipy import signal; f, t, Z = signal.stft(a, R, nperseg=n, noverlap=n * 3 // 4); m = np.abs(Z) + 1e-9; k = max(3, int(wide / (R / n)) | 1); s = signal.convolve2d(m, np.ones((k, 3)) / (3 * k), 'same', 'symm'); mean = s.mean(1, keepdims=True); return signal.istft(Z * ((mean / s) * (s.mean(0, keepdims=True) / mean.mean())) ** much, R, nperseg=n, noverlap=n * 3 // 4)[1][:len(a)].astype(np.float32)
def far(a, lo, hi, slower=.86, tail=1.9):
    """Moves it far away: deeper, dull, and only what comes back from everywhere, no edges."""
    from scipy.signal import fftconvolve; x = np.interp(np.arange(0, len(a) - 1, slower), np.arange(len(a)), a); d = np.random.default_rng(5); n = int(tail * R); h = d.standard_normal(n) * 10 ** (-3 * np.arange(n) / n) * np.minimum(1, np.arange(n) / (.05 * R)); return band(fftconvolve(x, h)[:len(x)].astype(np.float32), lo, hi)
K = {}
K['blade'] = loud(tuneless(plain(bed('trowel', [(.6, 1.9), (9.0, 10.0), (36.6, 37.5), (39.5, 42.2)], 300, 9000, -22))), -22, .8)
K['paint'] = bed('lotion', [(.1, 3.4), (5.0, 8.3)], 170, 9000, -21, 'afftdn=nr=12:nf=-66')
K['spray'] = bed('aerosol', [(4.42, 6.08)], 350, 13000, -21)
K['tape'] = bed('tape', [(2.96, 4.18)], 260, 12000, -20, flat=False)
K['hum'] = bed('hum', [(4., 6.4)], 95, 5200, -24, flat=False)
K['crackle'] = bed('burning', [(3., 8.6)], 320, 9000, -26, 'afftdn=nr=8:nf=-50')
# birds, but across the garden, in soft air: close by they are far too sharp for something that is meant to calm
a = far(band(load('birds', 'afftdn=nr=20:nf=-38'), 1500, 7800)[int(3. * R):int(15. * R)], 700, 2300); n = len(a); air = np.tile(bed('wind', [(61.0, 70.0)], 130, 5200, -24), 2)[:n]; K['birds'] = loud(fade(.75 * air / rms(air) + .62 * a / rms(a), .04, .04), -27, .8)
for n, l in {
    'spoon': hits('spoon', [(.045, .30)], 200, 13000, -22, '', .002, .15),
    'squirt': hits('squeeze', [(.27, .74), (1.12, 1.62), (2.32, 2.72), (3.67, 4.16), (4.94, 5.56), (5.79, 6.12)], 150, 8000, -20, 'afftdn=nr=10:nf=-60', .02, .12),
    'drop': hits('ketchup', [(1.94, 2.09), (2.55, 2.70), (1.40, 1.57)], 180, 8500, -21, 'afftdn=nr=10:nf=-52', .006, .06),
    'land': hits('glasscup', [(1.71, 2.06), (8.20, 8.62), (11.31, 11.74), (13.55, 13.98)], 70, 9500, -21, '', .002, .16),
    'clink': hits('glasswood', [(.345, .62), (2.095, 2.42)], 200, 12000, -22, '', .002, .14),
    'tool': hits('knifedown', [(1.02, 1.48)], 120, 12000, -21, '', .002, .2) + hits('knifedown2', [(2.30, 2.52), (2.60, 2.94)], 120, 12000, -21, '', .002, .1),
    'edge': hits('scrape1', [(.425, .95)], 500, 12000, -22, '', .004, .3) + hits('scrape2', [(.165, .72)], 500, 12000, -22, '', .004, .3),
    'foil': hits('tinfoil', [(1.75, 2.12), (2.62, 3.02), (3.55, 3.98), (4.30, 4.74)], 400, 12000, -24, 'afftdn=nr=12:nf=-54', .02, .14),
    'cloth': hits('scrub', [(.05, .69), (.89, 1.20), (2.35, 2.75), (4.21, 4.74)], 220, 8000, -22, 'afftdn=nr=10:nf=-50', .03, .14),
    'squeak': hits('glasswipe', [(2.78, 3.13), (6.82, 7.48), (8.87, 9.63)], 500, 8000, -25, 'afftdn=nr=14:nf=-54', .03, .12),
    'switch': hits('lampsw', [(.655, .80), (3.015, 3.16), (14.79, 14.95)], 200, 12000, -20, '', .001, .06),
    'match': hits('match', [(.0, 1.35)], 200, 11000, -22, '', .002, .5),
    'key': hits('kalimba2', [(.0, 2.6)], 60, 9000, -19, '', .001, .7) + hits('kalimba', [(.0, 2.4)], 60, 9000, -19, '', .001, .7),
    'bowl': hits('bowl', [(.0, 6.5)], 60, 9000, -21, '', .002, 2.5)
}.items():
    for i, a in enumerate(l): K[f'{n}{i}'] = a
# ---- what one can add on the sound panel
M = {}
M['plate'] = bed('plate', [(2.0, 3.4), (25.5, 26.4), (28.5, 28.95), (40.0, 41.4), (48.5, 48.95), (50.5, 51.4)], 420, 9500, -22)
M['putty'] = bed('putty', [(5.0, 7.0), (9.6, 12.0), (14.5, 15.4)], 260, 9000, -22)
M['razor'] = bed('razor', [(39.0, 41.0), (43.0, 44.6), (56.0, 57.9)], 500, 11000, -22, 'afftdn=nr=14:nf=-56')
M['trowel'] = bed('trowel2', [(1.5, 2.0), (2.6, 5.0), (6.5, 7.0), (10.0, 11.4)], 420, 10000, -22, 'afftdn=nr=10:nf=-50')
M['steel'] = bed('metalglass', [(.36, 1.59), (1.74, 2.19), (4.22, 4.80), (5.28, 5.52)], 750, 9000, -22, 'afftdn=nr=16:nf=-46')
def through(a, kind, f, q): w = 2 * np.pi * f / R; al = np.sin(w) / (2 * q); c = np.cos(w); b = {'band': [al, 0, -al], 'low': [(1 - c) / 2, 1 - c, (1 - c) / 2]}[kind]; from scipy.signal import lfilter; d = 1 + al; return lfilter(np.array(b) / d, np.array([1, -2 * c / d, (1 - al) / d]), a)
z = np.random.default_rng(3).uniform(-1, 1, int(3.5 * R)); M['sand'] = loud((.7 * through(z, 'band', 1900, .9) + .32 * through(z, 'band', 5200, 2.2) + .5 * through(z, 'low', 260, 1.1)).astype(np.float32), -21, .9)   # the first sound the knife ever had here: nothing but noise
M['butter'] = bed('butter', [(5.5, 7.4), (38.9, 41.0), (47.0, 49.0)], 170, 8000, -21, 'afftdn=nr=10:nf=-58')
M['foam'] = bed('foam', [(24.5, 26.0), (38.5, 40.4), (43.5, 45.0), (67.0, 68.6)], 170, 8000, -21, 'afftdn=nr=8:nf=-54')
M['paste'] = bed('paste', [(.0, 1.4), (6.5, 7.4), (9.5, 11.0), (12.5, 13.5), (18.5, 19.4)], 150, 8000, -21, 'afftdn=nr=8:nf=-54')
M['squelch'] = bed('wetfood', [(1.28, 2.10), (3.50, 5.55), (6.62, 7.66), (8.12, 8.72), (10.24, 10.84)], 170, 8500, -21, 'afftdn=nr=10:nf=-62')
M['slime'] = bed('slime', [(.45, 1.05), (1.45, 2.0), (4.4, 5.0), (5.95, 6.4)], 150, 9000, -21)
n = int(4.8 * R); again = lambda a: np.tile(a, int(np.ceil(n / len(a))))[:n]; M['cream'] = loud(band(.75 * again(M['putty']) + .45 * again(calm(M['squelch'])) + .75 * again(M['foam']), 120, 2300), -21, .8)   # three of them together, dull and without the smacks
M['rain'] = bed('rain', [(46.5, 55.5)], 180, 11000, -24, flat=False)
M['fire'] = bed('fire', [(3.0, 12.5)], 110, 10000, -24, 'afftdn=nr=8:nf=-60', False)
M['purr'] = bed('purr', [(4.5, 11.5)], 45, 5000, -21, 'afftdn=nr=8:nf=-56', False)
M['wind'] = bed('wind', [(61.0, 70.0)], 130, 8000, -24)
M['sea'] = bed('sea', [(62.8, 73.8)], 110, 9000, -24, flat=False)
M['cafe'] = bed('cafe', [(99.5, 109.0)], 160, 6000, -25, 'afftdn=nr=8:nf=-60', False)
for n_, l in {
    'cup': hits('glasscup', [(1.71, 2.06), (8.20, 8.62), (11.31, 11.74), (13.55, 13.98)], 150, 9500, -22, '', .002, .16),
    'tap': hits('glasstap', [(4.226, 4.426), (5.786, 5.986), (7.316, 7.516), (10.766, 10.966)], 200, 13000, -22, '', .002, .12),
    'wine': hits('wineglass', [(.426, .726), (.786, 1.086), (1.206, 1.506), (4.376, 4.676)], 400, 13000, -23, '', .002, .18),
    'bell': hits('glassbell', [(.0, 1.6)], 200, 13000, -24, '', .002, 1.0),
    'slab': hits('glasslid', [(1.991, 2.211), (4.491, 4.711), (7.991, 8.211), (8.996, 9.216)], 200, 13000, -22, '', .002, .132),
    'tick': hits('clock', [(1.355, 1.50), (2.365, 2.51), (4.375, 4.52), (5.345, 5.49)], 300, 10000, -24, 'afftdn=nr=14:nf=-54', .003, .08)
}.items():
    for i, a in enumerate(l): M[f'{n_}{i}'] = a
def ear(a, hits=False):
    """How loud it seems to an ear (curve A), in decibels: all of it, or for a single hit its loudest eighth of a second."""
    n = len(a); F = np.fft.rfft(a, 2 * n); f = np.fft.rfftfreq(2 * n, 1 / R); w = 1.2589 * 12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2)); a = np.fft.irfft(F * w)[:n]
    if hits: k = int(.125 * R); a = np.concatenate([a, np.zeros(k)]); return float(10 * np.log10(np.convolve(a ** 2, np.ones(k) / k, 'valid').max() + 1e-12))
    return float(20 * np.log10(rms(a)))
def pitch(a): b = a[int(.05 * R):int(.05 * R) + 65536]; F = np.abs(np.fft.rfft(b * np.hanning(len(b)), 1 << 18)); f = np.fft.rfftfreq(1 << 18, 1 / R); m = (f > 70) & (f < 2000); return float(f[m][F[m].argmax()])
gap = np.zeros(int(.07 * R), np.float32); mark = np.zeros(int(.3 * R), np.float32); mark[int(.1 * R)] = .95
def write(l, name, kbit):
    """Lays them one behind the other; gives where each lies."""
    out = [mark]; at = len(mark); m = {}
    for n, a in l.items(): m[n] = [round(at / R, 4), round(len(a) / R, 4)]; out += [a.astype(np.float32), gap]; at += len(a) + len(gap)
    x = np.concatenate(out); p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(R), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbit}k', f'{ROOT}/public/{name}.mp3'], stdin=subprocess.PIPE); p.communicate(x.tobytes()); print(name, len(l), 'sounds,', round(len(x) / R, 1), 's,', os.path.getsize(f'{ROOT}/public/{name}.mp3') // 1024, 'KB'); return m
MAP, MORE = write(K, 'kit', 80), write(M, 'more', 80)
# those that do the same are equally loud at the same place of their sliders: compared with the one the game has by itself
one = {'blade': ['plate', 'putty', 'razor', 'trowel', 'steel', 'sand'], 'paint': ['cream', 'butter', 'foam', 'paste', 'slime', 'squelch'], 'birds': ['rain', 'fire', 'purr', 'wind', 'sea', 'cafe']}
EVEN = {n: round(10 ** ((ear(K[like]) - ear(M[n])) / 20), 3) for like, l in one.items() for n in l}; mean = lambda D, n: np.mean([ear(a, True) for k, a in D.items() if k.rstrip('0123456789') == n]); EVEN.update({n: round(float(10 ** ((mean(M, 'slab') - mean({**K, **M}, n)) / 20)), 3) for n in ('cup', 'tap', 'wine', 'bell', 'spoon', 'clink', 'tick')})
cut = lambda f: hashlib.sha1(open(f'{ROOT}/public/{f}.mp3', 'rb').read()).hexdigest()[:8]; tones = {n: round(pitch(K[n]), 2) for n in ('key0', 'key1', 'bowl0')}
open(f'{ROOT}/src/game/kit.js', 'w').write('// Written by tools/sounds/make.py: where each sound lies in public/kit.mp3 and public/more.mp3, from when and how long (seconds), which note the three that sing have (hertz), and what makes those that do the same equally loud to an ear.\nexport const KIT = ' + json.dumps(MAP) + '\nexport const MORE = ' + json.dumps(MORE) + '\nexport const NOTE = ' + json.dumps(tones) + '\nexport const EVEN = ' + json.dumps(EVEN) + "\nexport const CUT = '" + cut('kit') + "', CUT_MORE = '" + cut('more') + "' // change whenever the files do\n"); print(EVEN)
