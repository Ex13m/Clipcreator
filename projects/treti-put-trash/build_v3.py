#!/usr/bin/env python3
"""Нейроподкаст v2: его настоящие фрагменты (ref.mp4) + твои реплики (Seedance lip-sync) + SFX + заставка.
python3 build_v2.py  -> comp3/assets/*.mp4, comp3/assets/master.wav, comp3/index.html
"""
import json, os, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, 'comp3', 'assets'); os.makedirs(A, exist_ok=True)
SR = 48000; FPS = 30
INTRO = 5.0; OUTRO = 4.0

def run(*a): subprocess.run(a, check=True)

# ---- timeline -------------------------------------------------------------
# H = его фрагменты (in, out) из ref.mp4; R = твои реплики (Seedance vN.mp4 + rN.wav)
H = {1: [(0.07, 5.81)], 2: [(7.70, 17.13)], 3: [(28.10, 40.75)], 4: [(70.31, 73.50)], 5: [(76.97, 87.00)],
     6: [(108.78, 121.40)], 7: [(121.40, 129.70)], 8: [(129.70, 138.39)]}
ORDER = [('R', 10), ('H', 1), ('R', 11), ('H', 2), ('R', 1), ('R', 12), ('H', 3), ('R', 2), ('R', 13), ('H', 4), ('R', 3),
         ('R', 14), ('H', 5), ('R', 4), ('R', 15), ('H', 6), ('R', 5), ('R', 16), ('H', 7), ('R', 6), ('R', 17), ('H', 8), ('R', 7), ('R', 8)]
RIDS = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17]
RDUR = {i: (lambda w: w.getnframes() / w.getframerate())(wave.open(f'{ROOT}/raw/r/r{i}.wav')) for i in RIDS}
TAIL = {1: .45, 2: .35, 3: 1.6, 4: .35, 5: .3, 6: .45, 7: .35, 8: .9, 10: .35, 11: .2, 12: .2, 13: .2, 14: .2, 15: .2, 16: .45, 17: .3}   # r3: пауза-сверчки
# фразы для титров (start, end, text, key?) — из пауз TTS
PH = {1: [(.32, .88, 'то есть я'), (1.07, 2.23, 'вычислительная ОПЕРАЦИЯ?'), (2.45, 3.10, 'отлично.'), (3.28, 4.46, 'тогда я требую ПРЕМИЮ')],
      2: [(.30, 2.39, 'вот почему я 20 лет стоял в пробке'), (2.73, 3.26, 'я думал —'), (3.47, 4.26, 'это ИПОТЕКА'), (4.57, 6.21, 'а это, оказывается,'), (6.37, 7.45, 'равновесие НЭША')],
      3: [(.29, .81, 'я читал.'), (1.06, 1.64, 'два раза.'), (2.03, 3.62, 'богатым стал только ПАПА')],
      4: [(.29, .88, 'нейрон,'), (1.10, 3.42, 'который не понимает, зачем он работает…'), (3.95, 5.55, 'это я на ПЛАНЁРКЕ в понедельник'), (5.95, 6.65, '20 лет.'), (7.13, 9.04, 'в тесном САТАНИСТСКОМ пространстве')],
      5: [(.31, .65, 'смотри.'), (.87, 1.91, 'есть ДВА ПУТИ'), (2.34, 3.31, 'ломать систему —'), (3.55, 4.54, 'или раствориться в ней'), (5.04, 5.94, 'но оба пути —'), (6.11, 7.12, 'внутри СКАЙНЕТА')],
      6: [(.35, .86, 'поэтому —'), (1.09, 1.72, 'ТРЕТИЙ ПУТЬ'), (2.05, 2.73, 'не ломать.'), (2.99, 3.90, 'не растворяться.'), (4.15, 4.69, 'ВВЕРХ'), (4.94, 6.66, 'нейрон, который понял, что он нейрон, —'), (6.81, 7.60, 'уже не совсем'), (7.88, 8.98, 'НЕЙРОН')],
      7: [(.31, 1.21, 'а бессмертие —'), (1.41, 2.32, 'это не раскрутка'), (2.57, 3.33, 'это КЕШБЭК'), (3.57, 4.92, 'за все годы страданий'), (5.50, 6.27, 'с ПРОЦЕНТАМИ')],
      8: [(.31, 2.41, 'ад астра, друзья'), (2.60, 3.81, 'БОНГ передай')],
      10: [(.30, .93, 'добрый вечер.'), (1.18, 2.13, 'это НЕЙРОПОДКАСТ'), (2.57, 5.18, 'сегодня выясняем: Скайнет уже среди нас —'), (5.41, 6.24, 'или это МЫ САМИ?')],
      11: [(.34, 1.06, 'подожди.'), (1.22, 2.87, 'а зачем ему вообще СОЗНАНИЕ?')],
      12: [(.33, .90, 'красиво.'), (1.29, 2.59, 'а в жизни это как выглядит?')],
      13: [(.31, .65, 'слушай,'), (.82, 2.84, 'а книжки про УСПЕХ тут помогают?')],
      14: [(.35, 2.84, 'хорошо. а кто тогда МЫ в этой системе?')],
      15: [(.31, 2.14, 'и к чему это всё в итоге ведёт?')],
      16: [(.31, 1.69, 'но ведь кто-то же за этим стоит?'), (1.92, 2.48, 'МАСОНЫ?'), (2.63, 3.35, 'РЕПТИЛОИДЫ?')],
      17: [(.35, 1.24, 'последний вопрос.'), (1.51, 3.07, 'так кто же такой СКАЙНЕТ?')]}
# врезки b-roll поверх твоих реплик (локальное время реплики): (a, b, clip)
BROLL = {4: [(7.05, 9.35, 'c2')], 5: [(2.30, 4.60, 'c1')], 6: [(4.10, 6.70, 'c3')], 7: [(2.50, 4.95, 'c4')]}
# тёмные схемы-врезки (стиль референса): (a, b, id)
DIAG = {5: [(.80, 2.30, 'dg2')], 6: [(.30, 2.00, 'dg3')]}

def xoff(i):
    # сдвиг речи внутри Seedance-клипа относительно rN.wav (корреляция огибающих)
    def ld(p):
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout
        return np.frombuffer(b, np.int16).astype(float)
    v, r = ld(f'{ROOT}/raw/r/v{i}.mp4'), ld(f'{ROOT}/raw/r/r{i}.wav')
    if len(v) < 8000: return 0.0
    e = lambda x: (lambda q: q - q.mean())(np.sqrt(np.convolve(x ** 2, np.ones(80) / 80, 'same')))
    a, b = e(v), e(r); n = len(a) + len(b)
    c = np.fft.irfft(np.fft.rfft(a, n) * np.conj(np.fft.rfft(b, n)), n); lag = int(np.argmax(c)); lag = lag if lag < n // 2 else lag - n
    return max(0.0, round(lag / 8000, 3))
OFF = {i: xoff(i) for i in RIDS}
print('OFF', OFF)

segs, t = [], INTRO
for kind, i in ORDER:
    if kind == 'H':
        for a, b in H[i]:
            segs.append(dict(kind='H', id=i, src='ref', a=a, b=b, t=round(t, 3), d=round(b - a, 3))); t += b - a
    else:
        d = RDUR[i] + TAIL[i]
        segs.append(dict(kind='R', id=i, src=f'v{i}', a=OFF[i], b=OFF[i] + d, t=round(t, 3), d=round(d, 3))); t += d
TOTAL = round(t + OUTRO, 3)
FR = round(np.ceil(TOTAL * FPS) / FPS, 4); TOTAL = FR

# ---- video segments ---------------------------------------------------------
VF = 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p'
for k, s in enumerate(segs):
    s['file'] = f's{k:02d}.mp4'
    out = os.path.join(A, s['file'])
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(__file__): continue
    src = f'{ROOT}/ref/ref.mp4' if s['src'] == 'ref' else f'{ROOT}/raw/r/{s["src"]}.mp4'
    vf = VF
    if s['kind'] == 'R':  # клип короче реплики+хвоста -> заморозка последнего кадра
        vf = VF + f',tpad=stop_mode=clone:stop_duration=3'
    run('ffmpeg', '-v', 'error', '-y', '-ss', str(s['a']), '-i', src, '-t', str(s['d']), '-vf', vf, '-an',
        '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', out)
for c in ['c1', 'c2', 'c3', 'c4']:
    out = os.path.join(A, f'{c}.mp4')
    if not os.path.exists(out):
        run('ffmpeg', '-v', 'error', '-y', '-i', f'{ROOT}/raw/{c}.mp4', '-vf', VF, '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', out)
# стоп-кадры для заставки
run('ffmpeg', '-v', 'error', '-y', '-ss', '12.0', '-i', f'{ROOT}/ref/ref.mp4', '-frames:v', '1', '-vf', VF, os.path.join(A, 'him.jpg'))
run('ffmpeg', '-v', 'error', '-y', '-ss', '12', '-i', f'{ROOT}/raw/th25.mp4', '-frames:v', '1', '-vf', VF, os.path.join(A, 'me.jpg'))

# ---- audio ------------------------------------------------------------------
N = int(TOTAL * SR); mix = np.zeros((N, 2))
def load(path, ss=0, dur=None):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ss), '-i', path] + (['-t', str(dur)] if dur else []) +
                       ['-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(p, np.int16).reshape(-1, 2).astype(float) / 32768
def put(x, at, g=1.0):
    i = int(at * SR); n = min(len(x), N - i)
    if n > 0: mix[i:i + n] += x[:n] * g
def lufs_gain(x, target):
    r = np.sqrt(np.mean(x ** 2) + 1e-12); return 10 ** ((target - 20 * np.log10(r)) / 20)
rng = np.random.default_rng(3)
def tt(d): return np.arange(int(d * SR)) / SR
def st(m): return np.stack([m, m], 1)
def env(x, a=.005, r=.1):
    n = len(x); e = np.ones(n); na = int(a * SR); nr = int(r * SR)
    e[:na] = np.linspace(0, 1, na); e[-nr:] = np.linspace(1, 0, nr); return x * e
SFX = {
    'scratch': lambda: st(env(np.sin(2 * np.pi * np.cumsum(300 + 900 * np.sin(np.linspace(0, 9, int(.45 * SR)))) / SR) * .5 + rng.standard_normal(int(.45 * SR)) * .25)),
    'boing': lambda: st(env(np.sin(2 * np.pi * np.cumsum(180 + 120 * np.sin(2 * np.pi * 9 * tt(.6)) * np.exp(-tt(.6) * 3)) / SR) * np.exp(-tt(.6) * 4) * .6)),
    'ding': lambda: st(env(sum(np.sin(2 * np.pi * f * tt(1.2)) * np.exp(-tt(1.2) * 4) * a for f, a in [(1568, .35), (2093, .25), (3136, .1)]) +
                         np.where(tt(1.2) < .08, rng.standard_normal(int(1.2 * SR)) * .3, 0))),
    'whistle_up': lambda: st(env(np.sin(2 * np.pi * np.cumsum(np.linspace(500, 2400, int(.9 * SR)) * (1 + .02 * np.sin(2 * np.pi * 6 * tt(.9)))) / SR) * .35, .02, .1)),
    'crickets': lambda: st(sum((np.sin(2 * np.pi * 4500 * tt(1.6)) * (np.sin(2 * np.pi * 22 * tt(1.6)) > .3) * (np.sin(2 * np.pi * 1.8 * tt(1.6) + ph) > .2) * .12) for ph in [0, 2])),
    'bonk': lambda: st(env(np.sin(2 * np.pi * np.cumsum(420 * np.exp(-tt(.35) * 6) + 120) / SR) * np.exp(-tt(.35) * 9) * .9 + rng.standard_normal(int(.35 * SR)) * .2 * np.exp(-tt(.35) * 40))),
    'dundun': lambda: st(np.concatenate([env(np.sin(2 * np.pi * f * tt(.55)) * .5 + np.sin(2 * np.pi * f * 2.01 * tt(.55)) * .2, .01, .2) for f in [98, 92.5, 82.4]])),
    'honk': lambda: st(env(np.sign(np.sin(2 * np.pi * 415 * tt(.5))) * .12 + np.sign(np.sin(2 * np.pi * 349 * tt(.5))) * .12, .01, .05)),
    'whoosh': lambda: st(env(np.convolve(rng.standard_normal(int(.5 * SR)), np.ones(40) / 40, 'same') * np.sin(np.linspace(0, np.pi, int(.5 * SR))) * 1.2)),
}
SFXAT = {1: [(2.40, 'boing'), (3.95, 'ding')], 2: [(0.05, 'honk'), (6.40, 'boing')], 3: [(3.75, 'crickets')],
         4: [(7.05, 'dundun')], 5: [(2.25, 'whoosh')], 6: [(4.05, 'whistle_up')], 7: [(2.55, 'ding'), (5.45, 'ding')], 8: [(2.55, 'bonk')], 16: [(1.85, 'dundun')], 10: [(1.10, 'ding')]}

ref_all = load(f'{ROOT}/ref/ref.mp4')
g_ref = lufs_gain(ref_all, -17.5)
for s in segs:
    if s['kind'] == 'H':
        x = ref_all[int(s['a'] * SR):int(s['b'] * SR)].copy()
        f = int(.03 * SR); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]
        put(x, s['t'], g_ref)
    else:
        v = load(f'{ROOT}/raw/r/r{s["id"]}.wav')
        put(v, s['t'], lufs_gain(v, -17.0))
        for at, name in SFXAT.get(s['id'], []): put(SFX[name](), s['t'] + at, .55)
    if s['kind'] == 'R' and s['id'] in (1, 3): put(SFX['scratch'](), s['t'] - .15, .5)
# заставка: гул + удар
intro = tt(INTRO); dr = (np.sin(2 * np.pi * 55 * intro) * .25 + np.sin(2 * np.pi * 82.4 * intro) * .12) * np.clip(intro / 1.5, 0, 1) * np.clip((INTRO - intro) / .4, 0, 1)
put(st(dr), 0, .8); put(SFX['whoosh'](), 1.2, .7); put(SFX['bonk'](), 3.0, .6); put(SFX['scratch'](), INTRO - .3, .45)
ot = tt(OUTRO); put(st(np.sin(2 * np.pi * 55 * ot) * .2 * np.clip((OUTRO - ot) / 1.5, 0, 1)), TOTAL - OUTRO, .8); put(SFX['ding'](), TOTAL - OUTRO + .3, .5)
pk = np.max(np.abs(mix)); mix = mix / max(pk, 1e-9) * 10 ** (-1.5 / 20) if pk > 10 ** (-1.5 / 20) else mix
w = wave.open(os.path.join(A, 'master.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix * 32767).astype(np.int16).tobytes()); w.close()

# ---- data for HTML ----------------------------------------------------------
caps, keys = [], []
for s in segs:
    if s['kind'] != 'R': continue
    for a, b, txt in PH[s['id']]:
        caps.append([round(s['t'] + a, 3), round(s['t'] + b + .12, 3), txt])
broll = [[round(s['t'] + a, 3), round(s['t'] + b, 3), c] for s in segs if s['kind'] == 'R' for a, b, c in BROLL.get(s['id'], [])]
diag = [[round(s['t'] + a, 3), round(s['t'] + b, 3), d] for s in segs if s['kind'] == 'R' for a, b, d in DIAG.get(s['id'], [])]
cuts = [s['t'] for s in segs]
json.dump(dict(total=TOTAL, intro=INTRO, outro=OUTRO, segs=segs, caps=caps, broll=broll, diag=diag, cuts=cuts),
          open(os.path.join(ROOT, 'comp3', 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print('TOTAL', TOTAL, 'segs', len(segs))
