#!/bin/sh
# one still per scene at a representative time -> frames/scene_<name>.png (1920x1080) + frames/_sheet.png
cd "$(dirname "$0")/.." || exit 1
python3 scripts/capture.py . \
 scene_hook:time=6.5 scene_what:time=16.6 scene_glad:time=27.5 scene_duel:time=39.4 scene_cr:time=54.6 scene_all:time=64.5 \
 scene_season:time=76.5 scene_rank:time=89.9 scene_champ:time=100.0 scene_world:time=113.6 scene_num:time=123.8 scene_nomr:time=132.4 \
 scene_sys:time=144.7 scene_start:time=157.0 scene_docs:time=167.3 scene_crs:time=175.8 scene_lakes:time=188.4 scene_spon:time=201.5 scene_cta:time=211.9 \
 --size 1920x1080 "$@"
python3 - <<'PY'
from PIL import Image
names = 'hook what glad duel cr all season rank champ world num nomr sys start docs crs lakes spon cta'.split()
W, H = 480, 270; sheet = Image.new('RGB', (W * 4, H * 5), (28, 42, 90))
for i, n in enumerate(names):
    try: sheet.paste(Image.open(f'frames/scene_{n}.png').convert('RGB').resize((W, H), Image.LANCZOS), ((i % 4) * W, (i // 4) * H))
    except FileNotFoundError: pass
sheet.save('frames/_sheet.png'); print('frames/_sheet.png')
PY
