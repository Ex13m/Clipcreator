# PL (EPSG:2180) → UTM 33N rastry ve formátu mcr-2026-dron/data (orto 0.125 m 6400², DSM/DTM 1 m 800², kontext 3 km)
import numpy as np, json, tifffile, os
from PIL import Image
from scipy import ndimage as ndi
from pyproj import Transformer
Image.MAX_IMAGE_PIXELS = None
D = 'data/'; M = json.load(open(D + 'fetch_meta.json')); E0, N0 = M['E0'], M['N0']
t = Transformer.from_crs(32633, 2180, always_xy=True)
CORE = [E0 - 400, N0 - 400, E0 + 400, N0 + 400]; CTX = [E0 - 1500, N0 - 1500, E0 + 1500, N0 + 1500]
def grid(box, res):
    n = int(round((box[2] - box[0]) / res)); e = box[0] + (np.arange(n) + 0.5) * res; nn = box[3] - (np.arange(n) + 0.5) * res
    NN, EE = np.meshgrid(nn, e, indexing='ij'); X, Y = t.transform(EE.ravel(), NN.ravel()); return X.reshape(NN.shape), Y.reshape(NN.shape)
def sample(img, box_pl, X, Y, order=1):
    h, w = img.shape[:2]; c = (X - box_pl[0]) / (box_pl[2] - box_pl[0]) * w - 0.5; r = (box_pl[3] - Y) / (box_pl[3] - box_pl[1]) * h - 0.5
    if img.ndim == 2: return ndi.map_coordinates(img, [r, c], order=order, mode='nearest')
    return np.stack([ndi.map_coordinates(img[..., k], [r, c], order=order, mode='nearest') for k in range(img.shape[2])], -1)
cb = M['core_pl']
# mozaika 2×2 dlaždic (i = x, j = y; j=0 jižní)
tiles = [[np.asarray(Image.open(D + f'orto_{i}{j}.jpg').convert('RGB')) for j in range(2)] for i in range(2)]
mos = np.concatenate([np.concatenate([tiles[i][1], tiles[i][0]], 0) for i in range(2)], 1)
print('mosaic', mos.shape)
X, Y = grid(CORE, 0.125)
o = sample(mos.astype(np.float32), cb, X, Y).clip(0, 255).astype(np.uint8); del X, Y
Image.fromarray(o).save(D + 'orto_core_6400_nowires.png'); Image.fromarray(o).resize((4096, 4096), Image.LANCZOS).save(D + 'orto_core_4096.jpg', quality=92)
Image.fromarray(o).resize((1600, 1600), Image.LANCZOS).save(D + 'orto_scout.jpg', quality=88)
# DSM 0.5 m (8bit metry) → 1 m UTM, vyhlazení schodů
dsm_pl = tifffile.imread(D + 'dsm_core.tif')[..., 0].astype(np.float64)
dsm_pl = ndi.gaussian_filter(dsm_pl, 1.2)
X, Y = grid(CORE, 1.0); dsm = sample(dsm_pl, cb, X, Y)
# DTM odhad: šedé otevření (35 m) + vyhlazení
dtm = ndi.gaussian_filter(ndi.grey_opening(dsm, size=(35, 35)), 6)
dsm = np.maximum(dsm, dtm)
tifffile.imwrite(D + 'dsm_core_1m_render.tif', dsm.astype(np.float32)); tifffile.imwrite(D + 'dtm_core_1m_render.tif', dtm.astype(np.float32))
# kontext 3 km: orto 1 m → 3000 px; výšky z DTM mediánu + vegetace z ortofota
oc = np.asarray(Image.open(D + 'orto_ctx.jpg').convert('RGB')).astype(np.float32)
X, Y = grid(CTX, 1.0); octx = sample(oc, M['ctx_pl'], X, Y).clip(0, 255).astype(np.uint8)
Image.fromarray(octx).save(D + 'orto_context_3000.jpg', quality=90)
c3 = np.asarray(Image.fromarray(octx).resize((1000, 1000), Image.BOX)).astype(np.float64) / 255
R, G, B = c3[..., 0], c3[..., 1], c3[..., 2]; exg = (2 * G - R - B) / (R + G + B + 1e-3); lum = (R + G + B) / 3
z = float(np.median(dtm))
forest = ndi.binary_opening((exg > 0.05) & (lum < 0.30), np.ones((3, 3)))
cdtm = np.full((1000, 1000), z)
cdsm = cdtm + ndi.gaussian_filter(forest * 16.0, 1.2)
tifffile.imwrite(D + 'dmr5g_context_3m.tif', cdtm.astype(np.float32)); tifffile.imwrite(D + 'dmp1g_context_3m.tif', cdsm.astype(np.float32))
json.dump({'E0': E0, 'N0': N0, 'CORE': CORE, 'CTX': CTX, 'z_med': z}, open(D + 'utm_meta.json', 'w'))
print('dsm', dsm.min(), dsm.max(), 'dtm', dtm.min(), dtm.max(), 'z', z)
