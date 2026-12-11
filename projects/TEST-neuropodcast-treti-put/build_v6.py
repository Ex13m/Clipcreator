#!/usr/bin/env python3
"""Нейроподкаст v5: ты (идея, просто) ↔ вымышленный гость-силуэт (развивает заумно). Одна студия, общая музыка.
raw/v5/i*.wav, g*.wav + raw/v5/vid/*.mp4 -> comp5/assets + comp5/timeline.json
"""
import json, os, re, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
V = f'{ROOT}/raw/v6'; VID = f'{V}/vid'; VID5 = f'{ROOT}/raw/v5/vid'
A = f'{ROOT}/comp6/assets'; os.makedirs(A, exist_ok=True)
SR = 48000; FPS = 30; INTRO = 0.0; OUTRO = 10.5; GAP = 0.0

def run(*a): subprocess.run(a, check=True)
def dur(p): w = wave.open(p); return w.getnframes() / w.getframerate()
def have(n): return os.path.exists(f'{VID}/{n}.mp4')

# --- текст для титров -------------------------------------------------------
TXT = {
 'h1': 'Человечество тысячи лет дерётся за содержимое одной комнаты. А дверь во Вселенную — открыта.',
 'h2': 'Не вправо. Не влево. Вверх.',
 'h3': 'Три цели. Космос. Разум. Время.',
 'h4': 'И никто никого не заставляет.',
 'h5': 'Гордиться не тем, что у тебя есть. А тем, что ты создал.',
 'h6': 'Человек тем и отличается от свиньи, что иногда отрывает голову от корыта и смотрит на небо.',
 'h7': 'Летим на звёзды. Передай.',
 'g1': 'Точнее — замкнутая система с нулевой суммой. Пока энергия и пространство конечны, любая политика сводится к перераспределению. История цивилизаций — по сути, бухгалтерия одной комнаты.',
 'g2': 'Вы меняете не идеологию, а размерность задачи. Левые и правые спорят, как делить пирог. Вы предлагаете печь новый. В теории игр это переход к положительной сумме — стратегия, где выигрыш не требует чьего-то проигрыша.',
 'g3': 'Три фундаментальных ограничения. Пространство — шкала Кардашёва: от планеты к звезде. Разум — когнитивная аугментация, искусственный интеллект как экзоскелет мышления. Время — старение как инженерная задача: когда наука продлевает жизнь быстрее, чем идут годы.',
 'g4': 'Ключевое условие. Прогресс через принуждение всегда заканчивается одинаково: человек становится ресурсом. Суверенитет личности над телом и разумом — не мораль, а техническое требование устойчивой системы.',
 'g5': 'Смена целевой функции цивилизации. Не обладание, а созидание. Не потребление, а познание. Деньги остаются инструментом, но перестают быть целью.',
 'g6': 'Это, кстати, точнее, чем всё, что я написал за десять лет.',
}
KEYS = ['Вселенную', 'Вверх', 'Космос', 'Разум', 'Время', 'заставляет', 'создал', 'свиньи', 'небо', 'звёзды', 'нулевой суммой', 'бухгалтерия одной комнаты',
        'размерность задачи', 'печь новый', 'положительной сумме', 'шкала Кардашёва', 'экзоскелет мышления', 'инженерная задача', 'человек становится ресурсом',
        'Суверенитет личности', 'целевой функции', 'созидание', 'познание', 'десять лет']

ORDER = ['h1', 'g1', 'h2', 'g2', 'h3', 'g3', 'h4', 'g4', 'h5', 'g5', 'h6', 'g6', 'h7']
GVIS = {  # v6c: MG-диаграммы убраны (оператор сделает в Remotion), вместо них живые кадры + курение
 'g1': [(.45, 'sil_talk', 0.3), (.55, 'office', 0.4)],
 'g2': [(.45, 'sil_side', 0.3), (.55, 'roof', 0.4)],
 'g3': [(.40, 'bong', 0.3), (.30, 'exhale', 0.3), (.30, 'lift', 0.4)],
 'g4': [(.40, 'sil_talk', 4.0), (.60, 'listen', 0.4)],
 'g5': [(.45, 'sil_side', 4.0), (.55, 'ecu', 0.4)],
 'g6': [(1.0, 'sil_drop', 0.2)],
}
TAIL = {'h7': 0.8, 'g6': 0.5}

def speech_spans(p, n=-40):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', f'silencedetect=n={n}dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', o)]; en = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', o)]
    D = dur(p); sil = list(zip(st, en + [D] * (len(st) - len(en))))
    spans, t = [], 0.0
    for a, b in sorted(sil):
        if a - t > 0.05: spans.append((t, a))
        t = b
    if D - t > 0.05: spans.append((t, D))
    return spans

def chunks(text, n_words=5):
    w = text.split(); out = []; cur = []
    for x in w:
        cur.append(x)
        if len(cur) >= n_words or re.search(r'[.:;?!—]$', x) or x == '—':
            if cur and cur != ['—']: out.append(' '.join(cur))
            cur = []
    if cur: out.append(' '.join(cur))
    res = []
    for c in out:
        if res and len(c) < 14: res[-1] += ' ' + c
        else: res.append(c)
    return res

def mark(s):
    for k in sorted(KEYS, key=len, reverse=True):
        if re.search('(?i)' + re.escape(k), s):
            return re.sub('(?i)(' + re.escape(k) + r')([.,:;!?…]*)', lambda m: '<b>' + m.group(1).upper() + m.group(2) + '</b>', s, count=1)
    return s

def vsrc(key):
    ca = f'{V}/ca_{key}.wav'
    if key[0] == 'h' and have(f'ls_{key}'):  # липсинк HeyGen под чистую озвучку клона -> голос = TTS
        return f'{V}/{key}.wav', -40
    if key[0] == 'h' and have(key):
        if not os.path.exists(ca): run('ffmpeg', '-v', 'error', '-y', '-i', f'{VID}/{key}.mp4', '-vn', '-ac', '1', '-ar', '48000', ca)
        return ca, -35
    return f'{V}/{key}.wav', -40

def lead(key):
    p, th = vsrc(key)
    return max(0.0, round(speech_spans(p, th)[0][0] - 0.12, 3)) if key[0] == 'h' else 0.0

def timed_caps(key, t0):
    t0 = t0 - lead(key)
    p, th = vsrc(key); spans = speech_spans(p, th); total = sum(b - a for a, b in spans)
    cs = chunks(TXT[key]); L = sum(len(c) for c in cs); res = []; acc = 0
    def at(frac):  # доля речи -> абсолютное время
        x = frac * total
        for a, b in spans:
            if x <= b - a: return a + x
            x -= b - a
        return spans[-1][1]
    for c in cs:
        a = at(acc / L); acc += len(c); b = at(acc / L)
        res.append([round(t0 + a, 3), round(t0 + b + .1, 3), mark(c)])
    return res

# --- lip-sync offset ----------------------------------------------------------
def xoff(vfile, wfile):
    def ld(p):
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout
        return np.frombuffer(b, np.int16).astype(float)
    v, r = ld(vfile), ld(wfile)
    if len(v) < 8000: return 0.0
    e = lambda x: (lambda q: q - q.mean())(np.sqrt(np.convolve(x ** 2, np.ones(80) / 80, 'same')))
    a, b = e(v), e(r); n = len(a) + len(b)
    c = np.fft.irfft(np.fft.rfft(a, n) * np.conj(np.fft.rfft(b, n)), n); lag = int(np.argmax(c)); lag = lag if lag < n // 2 else lag - n
    off = lag / 8000
    if off < 0 or off > 2.0:  # корреляция промахнулась -> по началу речи
        def on(f):
            o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'silencedetect=n=-35dB:d=0.15', '-f', 'null', '-'], capture_output=True, text=True).stderr
            st = re.findall(r'silence_start: ([0-9.]+)', o); en = re.findall(r'silence_end: ([0-9.]+)', o)
            return float(en[0]) if st and float(st[0]) < 0.05 and en else 0.0
        off = on(vfile) - on(wfile)
    return max(0.0, min(2.0, round(off, 3)))

# --- timeline -----------------------------------------------------------------
VF = 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p'
def cut(src, ss, d, out):
    run('ffmpeg', '-v', 'error', '-y', '-ss', str(ss), '-i', src, '-t', str(d), '-vf', VF + ',tpad=stop_mode=clone:stop_duration=4', '-an',
        '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', out)
def srcpath(n):
    if not have(n) and os.path.exists(f'{VID5}/{n}.mp4'): return f'{VID5}/{n}.mp4'
    return f'{VID}/{n}.mp4' if have(n) else (f'{ROOT}/raw/{n}.mp4' if os.path.exists(f'{ROOT}/raw/{n}.mp4') else f'{ROOT}/raw/th25.mp4')

t = INTRO; segs, vis, caps, mgs = [], [], [], []
for key in ORDER:
    p, th = vsrc(key)
    L0 = lead(key)
    d = (min(dur(p), speech_spans(p, th)[-1][1] + 0.3) - L0 if key[0] == 'h' else dur(p)) + TAIL.get(key, 0.0)
    segs.append(dict(key=key, who='I' if key[0] == 'h' else 'G', t=round(t, 3), d=round(d, 3)))
    caps += [c + ['i' if key[0] == 'h' else 'g'] for c in timed_caps(key, t)]
    if key[0] == 'h':
        f = f'{key}.mp4'; src = srcpath(f'ls_{key}') if have(f'ls_{key}') else srcpath(key); off = L0
        cut(src, off, d, f'{A}/{f}'); vis.append(dict(t=round(t, 3), d=round(d, 3), file=f, kind='studio', off=off))
    else:
        tt = t
        for k, (fr, s, ss) in enumerate(GVIS[key]):
            dd = d * fr
            if s.startswith('mg:'): mgs.append(dict(t=round(tt, 3), d=round(dd, 3), id=s[3:]))
            else:
                f = f'{key}_{k}_{s}.mp4'; cut(srcpath(s), ss, dd, f'{A}/{f}'); vis.append(dict(t=round(tt, 3), d=round(dd, 3), file=f, kind=s))
            tt += dd
    t += d + GAP
TOTAL = float(np.ceil((t - GAP + OUTRO) * FPS) / FPS)
# финал v6d: затяжка (правильный хват) -> выдох вверх -> дым превращается в галактику (Higgsfield grok_video_v15, кроп 16:9 -> 9:16)
FIN_A = 5.0
cut(srcpath('inhale2'), 0.98, FIN_A, f'{A}/_fa.mp4')
run('ffmpeg', '-v', 'error', '-y', '-i', f'{VID}/galaxy.mp4', '-t', str(OUTRO - FIN_A + 0.5), '-vf', 'crop=405:720:(iw-405)/2:0,scale=1080:1920:flags=lanczos,fps=30,setsar=1', '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', f'{A}/_fg.mp4')
run('ffmpeg', '-v', 'error', '-y', '-i', f'{A}/_fa.mp4', '-i', f'{A}/_fg.mp4', '-filter_complex', '[0:v]scale=1080:1920,fps=30,setsar=1,format=yuv420p,settb=AVTB[a];[1:v]scale=1080:1920,fps=30,setsar=1,format=yuv420p,settb=AVTB[b];[a][b]xfade=transition=fade:duration=0.5:offset=' + str(FIN_A - 0.5) + '[v]', '-map', '[v]', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', f'{A}/outro.mp4')

# --- audio --------------------------------------------------------------------
N = int(TOTAL * SR); voice = np.zeros((N, 2)); sfx = np.zeros((N, 2))
def load(p, chain=None):
    a = ['ffmpeg', '-v', 'error', '-i', p] + (['-af', chain] if chain else []) + ['-f', 's16le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(a, capture_output=True, check=True).stdout, np.int16).reshape(-1, 2).astype(float) / 32768
def put(buf, x, at, g=1.0):
    i = int(at * SR); n = min(len(x), N - i)
    if n > 0: buf[i:i + n] += x[:n] * g
def lufs(x):
    tmp = f'{A}/_l.wav'; w = wave.open(tmp, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', o)[-1])
def gain_to(x, db):
    r = np.sqrt(np.mean(x[np.abs(x).max(1) > 0.01] ** 2) + 1e-12); return 10 ** ((db - 20 * np.log10(r)) / 20)
# общая «подкастная» цепочка для обоих голосов: HPF, de-mud, presence, компрессия, одна и та же комната
CHAIN = 'highpass=f=80,equalizer=f=300:t=q:w=1.2:g=-3,equalizer=f=4000:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=2:attack=10:release=150:makeup=2,alimiter=limit=0.5:attack=1:release=30:level=disabled'
for s in segs:
    p, _ = vsrc(s['key']); L0 = lead(s['key']) if s['who'] == 'I' else 0.0
    x = load(p, CHAIN)[int(L0 * SR):int((L0 + s['d']) * SR)]; put(voice, x, s['t'], 10 ** ((-19.0 - lufs(x)) / 20))
# музыка: луп трека на всю длину, дакинг под голос
m = load(f'{ROOT}/raw/music_bed.wav')[:int(46.5 * SR)]; reps = int(np.ceil(N / len(m))) + 1; xf = int(2.0 * SR)
mus = m.copy()
for _ in range(reps):
    tail = mus[-xf:] * np.linspace(1, 0, xf)[:, None]; head = m[:xf] * np.linspace(0, 1, xf)[:, None]
    mus = np.concatenate([mus[:-xf], tail + head, m[xf:]])
mus = mus[:N] * gain_to(m, -29.0)
env = np.sqrt(np.convolve(np.mean(voice ** 2, 1), np.ones(int(.05 * SR)) / int(.05 * SR), 'same'))
duck = np.clip(1 - (env > 0.01) * 0.72, 0.28, 1.0); k = int(.3 * SR); duck = np.convolve(duck, np.ones(k) / k, 'same')
mus *= duck[:, None]

fo = int(3 * SR); mus[-fo:] *= np.linspace(1, 0, fo)[:, None]
# SFX
rng = np.random.default_rng(5)
def tt_(d): return np.arange(int(d * SR)) / SR
def st(x): return np.stack([x, x], 1)
def bonk():
    q = tt_(.35); return st(np.sin(2 * np.pi * np.cumsum(420 * np.exp(-q * 6) + 120) / SR) * np.exp(-q * 9) * .9 + rng.standard_normal(len(q)) * .2 * np.exp(-q * 40))
def ding():
    q = tt_(1.2); return st(sum(np.sin(2 * np.pi * f * q) * np.exp(-q * 4) * a for f, a in [(1568, .35), (2093, .25), (3136, .1)]))
def whistle():
    q = tt_(.9); return st(np.sin(2 * np.pi * np.cumsum(np.linspace(500, 2400, len(q))) / SR) * .3 * np.minimum(1, (0.9 - q) * 10))
def whoosh():
    q = int(.5 * SR); return st(np.convolve(rng.standard_normal(q), np.ones(40) / 40, 'same') * np.sin(np.linspace(0, np.pi, q)) * 1.1)
def hit():
    q = tt_(1.4); return st(np.sin(2 * np.pi * (38 + 50 * np.exp(-q * 9)) * q) * np.exp(-q * 2.5) * .8 + rng.standard_normal(len(q)) * .12 * np.exp(-q * 14))
S = {s['key']: s for s in segs}
def kw(seg, word):
    s0 = S[seg]; c = [c for c in caps if s0['t'] - .01 <= c[0] < s0['t'] + s0['d'] and word.lower() in c[2].lower()]
    return c[0][0] if c else s0['t'] + s0['d'] * .7
def kaching():
    q = tt_(.9); return st(sum(np.sin(2 * np.pi * f * q) * np.exp(-q * 5) * a for f, a in [(2637, .3), (3520, .2)]) + np.where(q < .06, rng.standard_normal(len(q)) * .4, 0))
def beep():
    q = tt_(.18); return st(np.sin(2 * np.pi * 1320 * q) * .35 * np.minimum(1, (0.18 - q) * 30))
def tick():
    q = tt_(.6); x = np.zeros(len(q))
    for k in range(3): i0 = int(k * .2 * SR); x[i0:i0 + 300] += rng.standard_normal(300) * np.exp(-np.arange(300) / 40) * .8
    return st(x)
def rocket():
    q = tt_(1.0); n = rng.standard_normal(len(q)); return st(np.convolve(n, np.ones(30) / 30, 'same') * q * 1.6 * np.minimum(1, (1 - q) * 6))
def oink():
    q = tt_(.35); f0 = 180 + 60 * np.sin(2 * np.pi * 9 * q)
    return st((np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) * .25 + rng.standard_normal(len(q)) * .15) * np.exp(-q * 6) * np.minimum(1, q * 60))
def trombone():
    out = []
    for f, d in [(233, .35), (220, .35), (208, .35), (196, .9)]:
        q = tt_(d); vib = 1 + (.012 * np.sin(2 * np.pi * 6 * q) if d > .5 else 0)
        x = sum(np.sin(2 * np.pi * f * h * np.cumsum(vib) / SR) / h for h in (1, 2, 3)) * .22
        out.append(x * np.minimum(1, q * 30) * np.minimum(1, (d - q) * 12))
    return st(np.concatenate(out))
for mg in mgs: put(sfx, whoosh(), mg['t'] - .2, .4)
# SFX v6d: библиотечные (raw/sfx: Epidemic Sound + HeyGen SFX) вместо синтеза
def sf(name, a=0.0, b=None, fade=0.05, peak=0.6):
    x = load(f'{ROOT}/raw/sfx/{name}.mp3')[int(a * SR):(int(b * SR) if b else None)]
    f = int(fade * SR)
    if f: x[-f:] *= np.linspace(1, 0, f)[:, None]
    return x * (peak / max(np.abs(x).max(), 1e-9))
put(sfx, sf('kassa'), kw('g1', 'бухгалтерия') + .9, .45)
put(sfx, sf('whistle'), kw('h2', 'Вверх') + .5, .35)
put(sfx, sf('whoosh'), kw('g3', 'Кардашёва') + .2, .35)
put(sfx, sf('bloop'), kw('g3', 'экзоскелет') + .3, .3)
put(sfx, sf('clock', 0, 2.2, .3), kw('g3', 'инженерная') + .1, .3)
put(sfx, sf('pig', 0, 0.6), kw('h6', 'свиньи') + .45, .5)
put(sfx, sf('trombone', 0, 3.6, .8), S['g6']['t'] + S['g6']['d'] - .4, .4)
put(sfx, sf('bonk'), kw('h7', 'передай') + .45, .35)
put(sfx, sf('whoosh'), TOTAL - OUTRO + FIN_A - 0.9, .3)
put(sfx, sf('boom'), TOTAL - OUTRO + FIN_A - 0.2, .5)
mix = voice + mus + sfx * .8
g = -14.0 - lufs(mix); mix *= 10 ** (g / 20)
from scipy.ndimage import minimum_filter1d, uniform_filter1d
lim = 10 ** (-1.8 / 20); from scipy.signal import resample_poly; tp = np.abs(resample_poly(mix, 4, 1, axis=0)).reshape(-1, 4, 2).max((1, 2))[:len(mix)]  # true peak 4x
gr = np.minimum(1.0, lim / np.maximum(tp, 1e-9))
gr = uniform_filter1d(minimum_filter1d(gr, int(.010 * SR)), int(.005 * SR))  # look-ahead ~5 мс, плавно
mix *= gr[:, None]; print('master gain', round(g, 2), 'dB, LUFS', round(lufs(mix), 2))
w = wave.open(f'{A}/master.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes()); w.close()

json.dump(dict(total=TOTAL, intro=INTRO, outro=OUTRO, segs=segs, vis=vis, mgs=mgs, caps=caps), open(f'{ROOT}/comp6/timeline.json', 'w'), ensure_ascii=False, indent=1)
print('TOTAL', TOTAL, 'vis', len(vis), 'mg', len(mgs), 'caps', len(caps), 'missing', [n for n in ['i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7', 'ots', 'roof', 'car', 'office', 'lift', 'listen', 'laugh', 'bong', 'ecu'] if not have(n)])
