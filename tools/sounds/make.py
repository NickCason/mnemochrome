"""Cuts the sounds of the game out of recordings from freesound.org, all of them given away freely (CC0), and lays them one behind the other in one file.
python make.py <folder with the .mp3 originals> ; writes public/kit.mp3 and src/game/kit.js. What is what: SOURCES, name: number and who recorded it."""
import subprocess, sys, os, json, hashlib, numpy as np
R = 44100; D = sys.argv[1]; ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SOURCES = dict(wetfood=711416, squelch=547446, ketchup=676371, squeeze=680684, sticky=649362, metalglass=466201, scrape1=351366, scrape2=351367, aerosol=516815, tape=568949, glasswood=610391, glasscup=218333, glasswipe=204349, scrub=540972, tinfoil=337524, knifedown=489759, knifedown2=418522, lampsw=463437, hum=638895, match=464052, burning=845462, birds=459491, kalimba=536551, kalimba2=659909, bowl=535950)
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
K = {}
K['wet'] = bed('wetfood', [(1.28, 2.10), (2.60, 2.92), (3.50, 5.55), (6.62, 7.66), (8.12, 8.72), (9.12, 9.74), (10.24, 10.84)], 170, 8500, -21, 'afftdn=nr=10:nf=-62')
K['steel'] = bed('metalglass', [(.36, 1.59), (1.74, 2.19), (4.22, 4.80), (5.28, 5.52)], 750, 9000, -22, 'afftdn=nr=16:nf=-46')
K['spray'] = bed('aerosol', [(4.42, 6.08)], 350, 13000, -21)
K['tape'] = bed('tape', [(2.96, 4.18)], 260, 12000, -20, flat=False)
K['hum'] = bed('hum', [(4., 6.4)], 95, 5200, -24, flat=False)
K['crackle'] = bed('burning', [(3., 8.6)], 320, 9000, -26, 'afftdn=nr=8:nf=-50')
K['birds'] = bed('birds', [(3., 15.)], 1500, 7800, -27, 'afftdn=nr=20:nf=-38', False)
for n, l in {
    'blob': hits('squelch', [(.62, .84), (1.76, 1.98), (2.88, 3.04), (3.49, 3.74), (4.17, 4.36), (5.38, 5.58)], 130, 9000, -20) + hits('sticky', [(.0, .22)], 160, 9000, -20),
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
def pitch(a): b = a[int(.05 * R):int(.05 * R) + 65536]; F = np.abs(np.fft.rfft(b * np.hanning(len(b)), 1 << 18)); f = np.fft.rfftfreq(1 << 18, 1 / R); m = (f > 70) & (f < 2000); return float(f[m][F[m].argmax()])
gap = np.zeros(int(.07 * R), np.float32); mark = np.zeros(int(.3 * R), np.float32); mark[int(.1 * R)] = .95; out = [mark]; at = len(mark); MAP = {}
for n, a in K.items(): MAP[n] = [round(at / R, 4), round(len(a) / R, 4)]; out += [a.astype(np.float32), gap]; at += len(a) + len(gap)
x = np.concatenate(out); p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(R), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', f'{ROOT}/public/kit.mp3'], stdin=subprocess.PIPE); p.communicate(x.tobytes())
tones = {n: round(pitch(K[n]), 2) for n in ('key0', 'key1', 'bowl0')}; open(f'{ROOT}/src/game/kit.js', 'w').write('// Written by tools/sounds/make.py: where each sound lies in public/kit.mp3, from when and how long (seconds), and which note the three that sing have (hertz).\nexport const KIT = ' + json.dumps(MAP) + '\nexport const NOTE = ' + json.dumps(tones) + '\nexport const CUT = \'' + hashlib.sha1(open(f'{ROOT}/public/kit.mp3', 'rb').read()).hexdigest()[:8] + '\' // changes whenever the file does\n')
print(len(K), 'sounds,', round(len(x) / R, 1), 's,', os.path.getsize(f'{ROOT}/public/kit.mp3') // 1024, 'KB', tones); [print(f'{n:9s} {len(a) / R:.2f}s rms {20 * np.log10(rms(a)):.0f} peak {20 * np.log10(np.abs(a).max()):.0f}') for n, a in K.items() if n in ('wet', 'steel', 'tape', 'squirt0', 'land0', 'key0', 'birds', 'drop0', 'foil0')]
