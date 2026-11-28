import numpy as np, json, tifffile
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS = None
D = 'data/'; o = np.asarray(Image.open(D + 'orto_core_6400_nowires.png').resize((1600, 1600), Image.BOX)).astype(np.float64) / 255
R, G, B = o[..., 0], o[..., 1], o[..., 2]; lum = (R + G + B) / 3; mx = o.max(-1); mn = o.min(-1); sat = (mx - mn) / (mx + 1e-3)
roi = np.zeros(lum.shape, bool); roi[1360:1740, 1180:2840 // 1] = True   # 0.5 m px (×2 vůči 800)
roi[:] = False; roi[680:870, 590:1420] = True
w = roi & (lum < 0.30) & (sat < 0.45)
w = ndi.binary_opening(w, np.ones((9, 9))); w = ndi.binary_closing(w, np.ones((7, 7))); w = ndi.binary_fill_holes(w)
lab, n = ndi.label(w); sizes = ndi.sum(w, lab, range(1, n + 1)); cents = ndi.center_of_mass(w, lab, range(1, n + 1))
print([(i + 1, int(s), tuple(int(c) for c in cc)) for i, (s, cc) in enumerate(zip(sizes, cents)) if s > 300])
L = np.zeros(lum.shape, np.uint8)
for i, (s, (cy, cx)) in enumerate(zip(sizes, cents)):
    if s < 5000: continue                  # jen skutečné rybníky (stíny stromů pryč)
    k = i + 1
    if cx < 990: L[lab == k] = 2          # dva hlavní pstruhové rybníky (hero)
    elif cx < 1200: L[lab == k] = 4       # menší rybník
sub = L[838:, :760]; sub[sub == 2] = 0                     # odříznout přetok do stínu budov
e = np.zeros_like(w); e[715:800, 1228:1420] = True
e = e & (lum < 0.24) & (sat < 0.5); e = ndi.binary_opening(e, np.ones((7, 7))); e = ndi.binary_closing(e, np.ones((9, 9))); e = ndi.binary_fill_holes(e)
el, en = ndi.label(e)
from PIL import ImageDraw
pm = Image.new('L', (1600, 1600), 0); ImageDraw.Draw(pm).polygon([(1226, 727), (1290, 720), (1410, 720), (1418, 760), (1412, 792), (1300, 796), (1245, 790), (1224, 760)], fill=255)
L[(np.asarray(pm) > 0) & (L == 0)] = 1   # východní rybník (ve stínu stromů) – ručně obkreslený
Image.fromarray(L).resize((6400, 6400), Image.NEAREST).save(D + 'water_labels.png')
Image.fromarray(((L > 0) * 255).astype(np.uint8)).resize((800, 800), Image.BOX).save(D + 'water_mask_1m.png')
dbg = (o * 255).astype(np.uint8).copy(); dbg[L == 2] = [255, 0, 0]; dbg[L == 1] = [0, 0, 255]; dbg[L == 4] = [255, 255, 0]
Image.fromarray(dbg[600:950, 550:1450]).save('/tmp/claude-0/-home-user-Clipcreator/71aa791e-2b52-549a-940d-d7fdf5b83edd/scratchpad/kwater.jpg')
# hladiny a bboxy (UTM)
um = json.load(open(D + 'utm_meta.json')); E0, N0 = um['E0'], um['N0']; dsm = tifffile.imread(D + 'dsm_core_1m_render.tif')
ponds = {}; names = {1: 'velky_sportak_big', 2: 'maly_sportacek_small_HERO', 3: 'north_pond_bozi_voda', 4: 'hatchery_rearing_ponds'}
for k, nm in names.items():
    m = L == k
    if not m.any(): m = np.zeros_like(L, bool); m[0:2, 0:2] = True
    ys, xs = np.nonzero(m); m1 = np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((800, 800), Image.BOX)) > 200
    lvl = float(np.percentile(dsm[m1], 30)) - 0.3 if m1.sum() > 10 else float(np.median(dsm)) - 2
    e1 = E0 - 400 + xs.min() * 0.5; e2 = E0 - 400 + (xs.max() + 1) * 0.5; n2 = N0 + 400 - ys.min() * 0.5; n1 = N0 + 400 - (ys.max() + 1) * 0.5
    ponds[nm] = {'water_level_used_m_bpv': round(lvl, 2), 'bbox_utm': [e1, n1, e2, n2]}
json.dump({'ponds': ponds}, open(D + 'manifest.json', 'w'), indent=1); print(json.dumps(ponds, indent=0))
