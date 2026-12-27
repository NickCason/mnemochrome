"""Fetches wood and things from Poly Haven (all of it CC0) into the folder ph.   python fetch.py tex:smoked_walnut_veneer:8k tex:herringbone_parquet:2k model:calathea_orbifolia_01:1k model:modern_arm_chair_01:2k model:side_table_01:1k model:potted_plant_04:1k
The toy car: ph/ToyCar/ToyCar.glb from the glTF sample assets of the Khronos Group (CC0)."""
import json, os, sys, urllib.request
UA = {'User-Agent': 'texture-fetch'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
def save(u, p):
    if os.path.exists(p) and os.path.getsize(p): return
    os.makedirs(os.path.dirname(p), exist_ok=True); b = get(u); open(p, 'wb').write(b); print('  ', os.path.relpath(p), len(b) // 1024, 'KB', flush=True)
for a in sys.argv[1:]:
    kind, name, res = a.split(':'); f = json.loads(get(f'https://api.polyhaven.com/files/{name}')); d = f'ph/{name}'; print(name, flush=True)
    if kind == 'tex':
        for m in ('Diffuse', 'nor_gl', 'Rough', 'Displacement'):
            if m in f and res in f[m]: x = f[m][res].get('jpg') or f[m][res].get('png'); save(x['url'], f'{d}/{m}.{x["url"].rsplit(".", 1)[1]}')
    else:
        x = f['blend'][res]['blend']; save(x['url'], f'{d}/{name}.blend'); [save(v['url'], f'{d}/{k}') for k, v in x['include'].items()]
