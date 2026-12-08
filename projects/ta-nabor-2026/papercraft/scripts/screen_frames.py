"""Real competition footage for the paper billboard, re-styled as printed paper (limited inks in a few value steps,
ink edges, fibre grain, colours pulled toward the world palette) and cut to JPG frames for the fixed clock.

python3 scripts/screen_frames.py            -> assets/screen/<name>/fNNN.jpg + assets/screen/index.json
Sources are v12 assets (../proto/assets). Videos: a window [ss, ss+dur] resampled to `n` frames (played back at
12 fps on the screen: a stop-motion cadence). Photos: one 1280x720 frame (the page pans it, Ken Burns).
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.path.dirname(HERE); SRC = os.path.join(PROJ, '..', 'proto', 'assets')
OUT = os.path.join(PROJ, 'assets', 'screen')
# name: (source, kind, ss, dur, frames)   frames = how many 12-fps frames the window becomes (slower = more)
CLIPS = {
    'comp':   ('vid/comp.mp4', 'video', 0.0, 12.0, 132),            # World Championship venue, anglers on the bank
    'duel':   ('vid/duel.mp4', 'video', 7.6, 4.6, 72),              # a fish played into the landing net (no grey-cap clip)
    'libechov': ('vid/flyover.mp4', 'video', 0.0, 4.0, 84),          # drone over Líheň Liběchov
    'klon':   ('vid/flyover_klonowiec.mp4', 'video', 0.0, 5.56, 84), # drone over Kolorowe Pstrągi, Klonówiec
    'release': ('photos/p9014.jpg', 'photo', 0, 0, 1),               # trout going from the net back into the water
    'netw':   ('photos/p86438.jpg', 'photo', 0, 0, 1),               # a landing net in the water
    'group':  ('photos/p9033.jpg', 'photo', 0, 0, 1),                # men and a woman of the team
    'podium': ('photos/p9714.jpg', 'photo', 0, 0, 1),                # the podium with the cups
    'worldc': ('photos/p9901.jpg', 'photo', 0, 0, 1),                # World Championship ceremony, flags
}
W, H = 640, 360

def ffmpeg_frames(src, ss, dur, n, size):
    d = tempfile.mkdtemp(prefix='scr_')
    fps = n / dur
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{ss:.3f}', '-t', f'{dur:.3f}', '-i', src, '-vf',
                    f'fps={fps:.5f},scale={size[0]}:{size[1]}:flags=lanczos', '-frames:v', str(n), os.path.join(d, 'f%03d.png')], check=True)
    return [os.path.join(d, f) for f in sorted(os.listdir(d))]

WORLD = np.array([[0xd6, 0xcb, 0xa6], [0x3a, 0x8c, 0x9c], [0x27, 0x68, 0x79], [0x1c, 0x2a, 0x5a], [0xd4, 0x2a, 0x2a], [0xe2, 0xa6, 0x34],
                  [0x52, 0x70, 0x4a], [0xf3, 0xea, 0xd6], [0x3a, 0x24, 0x14], [0xb8, 0x55, 0x2c]], float)

def fibre(w, h, seed=3):
    r = np.random.default_rng(seed)
    n = r.normal(0, 1, (h // 2, w // 2)); img = Image.fromarray(((n * 18) + 128).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)
    img = img.filter(ImageFilter.GaussianBlur(0.7))
    g = np.asarray(img, float) / 255.0
    fib = Image.new('L', (w, h), 128); px = fib.load()
    for _ in range(w * h // 90):                                   # short fibres
        x, y, a, L = r.integers(0, w), r.integers(0, h), r.uniform(0, 6.28), r.integers(3, 11)
        v = 150 if r.random() < 0.55 else 100
        for k in range(L):
            xx, yy = int(x + np.cos(a) * k), int(y + np.sin(a) * k)
            if 0 <= xx < w and 0 <= yy < h: px[xx, yy] = v
    f = np.asarray(fib.filter(ImageFilter.GaussianBlur(0.5)), float) / 255.0
    return 1 + (g - 0.5) * 0.07 + (f - 0.5) * 0.09

def palette_for(frames_rgb, n=16):
    mont = np.concatenate([np.asarray(f.resize((160, 90)), np.uint8) for f in frames_rgb[:: max(1, len(frames_rgb) // 8)]], 0)
    q = Image.fromarray(mont).quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[: n * 3], float).reshape(n, 3)
    # pull every ink 22% toward its nearest world colour, warm it a touch, no pure black / white
    d = ((pal[:, None, :] - WORLD[None]) ** 2).sum(-1); near = WORLD[d.argmin(1)]
    pal = pal * 0.78 + near * 0.22
    pal = pal * np.array([1.03, 1.0, 0.95])
    pal = np.clip(pal, [42, 32, 40], [246, 238, 220])
    p = Image.new('P', (1, 1)); p.putpalette([int(v) for v in pal.flatten()] + [0] * (768 - n * 3)); return p

def stylise(img, pal, grain):
    sm = img.filter(ImageFilter.MedianFilter(3))
    q = np.asarray(sm.quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB'), float)
    o = np.asarray(sm, float)
    mix = q * 0.72 + o * 0.28                                      # limited inks, the faces still read
    gray = sm.convert('L').filter(ImageFilter.GaussianBlur(0.8))
    e = np.asarray(gray.filter(ImageFilter.FIND_EDGES), float)
    ink = np.clip((e - 18) / 40, 0, 1)[..., None] * 0.28           # cut / ink edges
    mix = mix * (1 - ink) + np.array([42, 30, 34]) * ink
    mix = mix * grain[..., None]
    h, w = mix.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]
    vig = 1 - 0.07 * (((xx / w - 0.5) * 2) ** 4 + ((yy / h - 0.5) * 2) ** 4)
    mix = mix * vig[..., None]
    mix = 255 * (np.clip(mix, 0, 255) / 255) ** 0.86            # lift: a print, not a night shot
    return Image.fromarray(np.clip(mix, 0, 255).astype(np.uint8))

def main():
    only = set(sys.argv[1:])
    os.makedirs(OUT, exist_ok=True)
    idx = json.load(open(os.path.join(OUT, 'index.json'))) if os.path.exists(os.path.join(OUT, 'index.json')) else {}
    for name, (src, kind, ss, dur, n) in CLIPS.items():
        if only and name not in only: continue
        path = os.path.join(SRC, src)
        size = (W, H) if kind == 'video' else (1280, 720)
        if kind == 'video': files = ffmpeg_frames(path, ss, dur, n, size)
        else:
            im = Image.open(path).convert('RGB'); s = max(size[0] / im.width, size[1] / im.height)
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); l, t = (im.width - size[0]) // 2, (im.height - size[1]) // 2
            d = tempfile.mkdtemp(prefix='scr_'); f = os.path.join(d, 'f001.png'); im.crop((l, t, l + size[0], t + size[1])).save(f); files = [f]
        frames = [Image.open(f).convert('RGB') for f in files]
        pal = palette_for(frames)
        grain = fibre(*size, seed=len(name))
        od = os.path.join(OUT, name); os.makedirs(od, exist_ok=True)
        for i, fr in enumerate(frames): stylise(fr, pal, grain).save(os.path.join(od, f'f{i:03d}.jpg'), quality=88)
        idx[name] = {'n': len(frames), 'kind': kind, 'w': size[0], 'h': size[1], 'src': src}
        print(name, len(frames), 'frames', size)
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)

if __name__ == '__main__':
    main()
