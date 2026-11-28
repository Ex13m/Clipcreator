# Klonówiec (Kolorowe Pstrągi): ortofoto + NMPT (DSM) + NMT (DTM) z geoportal.gov.pl v EPSG:2180, převod na UTM 33N mřížku
import subprocess, os, numpy as np, json, sys
from pyproj import Transformer
D = os.path.join(os.path.dirname(__file__), '..', 'data') + '/'
LAT, LON = 51.906201, 16.573069
t_ll_utm = Transformer.from_crs(4326, 32633, always_xy=True); t_utm_pl = Transformer.from_crs(32633, 2180, always_xy=True)
E0, N0 = t_ll_utm.transform(LON, LAT); E0, N0 = round(E0), round(N0)
print('UTM center', E0, N0)
def plbox(e1, n1, e2, n2, m=40):
    xs, ys = t_utm_pl.transform([e1, e2, e1, e2], [n1, n1, n2, n2])
    return min(xs) - m, min(ys) - m, max(xs) + m, max(ys) + m
def get(url, out):
    if os.path.exists(out) and os.path.getsize(out) > 5000: return
    r = subprocess.run(['curl', '-s', '-m', '300', '-o', out, '-w', '%{http_code}', url], capture_output=True, text=True); print(out, r.stdout, os.path.getsize(out))
WMS = 'https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=Raster&STYLES=&CRS=EPSG:2180&FORMAT=image/jpeg'
def wms(box, w, h, out):   # EPSG:2180 v WMS 1.3.0: osa = (y=northing, x=easting) → BBOX=minN,minE,maxN,maxE
    x1, y1, x2, y2 = box; get(f'{WMS}&BBOX={y1},{x1},{y2},{x2}&WIDTH={w}&HEIGHT={h}', out)
def wcs(cov, svc, box, out, res):
    x1, y1, x2, y2 = box
    base = f'https://mapy.geoportal.gov.pl/wss/service/PZGIK/{svc}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID={cov}&FORMAT=image/tiff'
    get(f'{base}&SUBSET=x({x1},{x2})&SUBSET=y({y1},{y2})', out)
CORE = [E0 - 400, N0 - 400, E0 + 400, N0 + 400]; CTX = [E0 - 1500, N0 - 1500, E0 + 1500, N0 + 1500]
meta = {'E0': E0, 'N0': N0, 'CORE': CORE, 'CTX': CTX, 'lat': LAT, 'lon': LON}
cb = plbox(*CORE); xb = plbox(*CTX, m=60); meta['core_pl'] = cb; meta['ctx_pl'] = xb
# orto jádro ~0.125 m: 2×2 dlaždice
X = np.linspace(cb[0], cb[2], 3); Y = np.linspace(cb[1], cb[3], 3)
for i in range(2):
    for j in range(2):
        box = (X[i], Y[j], X[i + 1], Y[j + 1]); w = int(round((box[2] - box[0]) / 0.125)); h = int(round((box[3] - box[1]) / 0.125))
        meta[f'orto_{i}{j}'] = [*box, w, h]; wms(box, min(w, 4096), min(h, 4096), D + f'orto_{i}{j}.jpg')
w = int((xb[2] - xb[0]) / 1.0); h = int((xb[3] - xb[1]) / 1.0); meta['orto_ctx'] = [*xb, min(w, 4096), min(h, 4096)]
wms(xb, min(w, 4096), min(h, 4096), D + 'orto_ctx.jpg')
wcs('DSM_PL-EVRF2007-NH', 'NMPT/GRID1/WCS/DigitalSurfaceModel', cb, D + 'dsm_core.tif', 1)
wcs('DTM_PL-KRON86-NH_TIFF', 'NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF', cb, D + 'dtm_core.tif', 1)
wcs('DSM_PL-EVRF2007-NH', 'NMPT/GRID1/WCS/DigitalSurfaceModel', xb, D + 'dsm_ctx.tif', 1)
wcs('DTM_PL-KRON86-NH_TIFF', 'NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF', xb, D + 'dtm_ctx.tif', 1)
json.dump(meta, open(D + 'fetch_meta.json', 'w'), indent=1)
