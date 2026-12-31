# Stránky drsných smrtí: z listů shots/asf/smrt/gen/<rod>-<role>-<a|b|c>/generated.png (4 × 2 buňky: nahoře okamžik
# smrti, dole ostatky) vyřízne figurky, látku v barvě rodu převede na zástupné barvy (jako scripts/gemini-atlas.mjs)
# a uloží public/assets/smrt/<rod>.png + .json; snímky `<rod><jednotka>_<druh>_<m|o>` ve čtyřnásobné hustotě (jako jemná kresba jednotek).
# Spouští se z kořene: ~/.claude/venvs/agent-sprite-forge/bin/python scripts/smrt-atlas.py [rod…]
import sys, os, json, glob
import numpy as np
from PIL import Image
from scipy import ndimage
GEN, SADY, DST = 'shots/asf/smrt/gen', 'shots/asf/anim/kosti/sady', 'public/assets/smrt'
UNIT = {'zved': 'scout', 'bojovnik': 'warrior', 'kopinik': 'spearman', 'lucistnik': 'archer', 'tezky': 'swordsman', 'najezdnik': 'horseman', 'osadnik': 'settler', 'delnik': 'worker', 'krosnar': 'trader', 'vrhac': 'crossbow', 'pancernik': 'manatarms', 'trkac': 'knight'}
UNIQUE = {'aur': 'chariot', 'khar': 'axeman', 'thal': 'hoplite', 'sylv': 'hunter', 'tark': 'raider', 'zahi': 'camel', 'lume': 'templar'}
KINDS = {'a': 'ABCD', 'b': 'EFGH', 'c': 'IJKL'}

def cells(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.int16)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    key = (g > 170) & (r < 130) & (b < 130) & (g - np.maximum(r, b) > 80)
    a = np.where(key, 0, 255).astype(np.uint8)
    rgba = np.dstack([im.astype(np.uint8), a])
    H, W = a.shape
    out = []
    for row in range(2):
        for col in range(4):
            c = rgba[row * H // 2:(row + 1) * H // 2, col * W // 4:(col + 1) * W // 4].copy()
            # Drobky u hrany buňky jsou přesah kresby ze sousední buňky: pryč, jinak zvětší výřez a dělají čárky.
            lab, n = ndimage.label(c[..., 3])
            if n > 1:
                size = ndimage.sum(c[..., 3] > 0, lab, range(1, n + 1))
                for j, sl in enumerate(ndimage.find_objects(lab)):
                    edge = sl[0].start == 0 or sl[1].start == 0 or sl[0].stop == c.shape[0] or sl[1].stop == c.shape[1]
                    if edge and size[j] < size.max() * 0.05: c[..., 3][lab == j + 1] = 0
            ys, xs = np.nonzero(c[..., 3])
            out.append(Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]) if len(ys) > 200 else None)
    return out

def finish(im, k):
    im = im.resize((max(2, round(im.width * k)), max(2, round(im.height * k))), Image.LANCZOS)
    p = np.asarray(im).astype(np.int16).copy()
    r, g, b, a = p[..., 0], p[..., 1], p[..., 2], p[..., 3]
    solid = a > 128
    # zbytky zeleného klíče na okraji
    solid &= ~((g > r + 40) & (g > b + 40) & (g > 150) & (b < 110))
    rr = np.maximum(r, 1)
    cloth = solid & (r > 150) & (g / rr > 0.62) & (g / rr < 0.9) & (b / rr < 0.22)
    light = cloth & (r > 205)
    p[cloth] = (160, 0, 160, 255); p[light] = (255, 0, 255, 255)
    p[..., 3] = np.where(solid, 255, 0)
    p[~solid] = 0
    return p.astype(np.uint8)

os.makedirs(DST, exist_ok=True)
kins = sys.argv[1:] or sorted({os.path.basename(d).split('-')[0] for d in glob.glob(f'{GEN}/*-*-a')})
done = []
for kin in kins:
    items = []
    for d in sorted(glob.glob(f'{GEN}/{kin}-*-[abc]')):
        if not os.path.exists(f'{d}/generated.png'): continue
        _, role, sheet = os.path.basename(d).rsplit('-', 2) if os.path.basename(d).count('-') == 2 else (None, None, None)
        unit = UNIQUE.get(kin) if role == 'spec' else UNIT.get(role)
        if not unit: continue
        klid = f'{SADY}/{"" if kin == "zahi" else kin + "-"}{role}-klid/hd/frame_000.png'
        bb = Image.open(klid).getbbox(); hk = (bb[3] - bb[1]) * 0.3
        cs = cells(f'{d}/generated.png')
        tops = sorted(c.height for c in cs[:4] if c)
        if not tops: continue
        k = min(1, 2 * max(hk * 0.9, 44) / tops[len(tops) // 2])
        for i, c in enumerate(cs):
            if c: items.append((f'{kin}{unit}_{KINDS[sheet][i % 4]}_{"m" if i < 4 else "o"}', finish(c, k)))
    if not items: continue
    W, x, y, rowh, frames = 4096, 0, 0, 0, {}
    for name, p in items:
        h, w = p.shape[:2]
        if x + w + 1 > W: x, y, rowh = 0, y + rowh + 1, 0
        frames[name] = {'x': x, 'y': y, 'w': w, 'h': h}; x += w + 1; rowh = max(rowh, h)
    page = np.zeros((y + rowh, W, 4), np.uint8)
    for name, p in items:
        f = frames[name]; page[f['y']:f['y'] + f['h'], f['x']:f['x'] + f['w']] = p
    Image.fromarray(page).save(f'{DST}/{kin}.png', optimize=True)
    json.dump({'frames': frames}, open(f'{DST}/{kin}.json', 'w'))
    done.append(kin); print(f'smrt: {kin} {len(items)} snímků, stránka {W} × {y + rowh}')
have = sorted({os.path.basename(f)[:-5] for f in glob.glob(f'{DST}/*.json')} - {'index'})
json.dump(have, open(f'{DST}/index.json', 'w'))
