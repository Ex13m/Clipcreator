"""Утверждённый мастеринг роликов с аватаром Игоря.
usage: python3 master_voice.py timeline.json music.wav out.wav [sfx.wav]
timeline.json: {"total": сек, "voice": [{"wav": путь, "at": сек, "from": сек, "dur": сек}, ...]}
"""
import json, re, subprocess, sys, wave
import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 48000
CHAIN = ('highpass=f=80,equalizer=f=300:t=q:w=1.2:g=-3,equalizer=f=4000:t=q:w=1:g=2.5,'
         'acompressor=threshold=-20dB:ratio=2:attack=10:release=150:makeup=2,'
         'alimiter=limit=0.5:attack=1:release=30:level=disabled')
VOICE_LUFS, MUSIC_DB, DUCK, MASTER_LUFS, CEIL_DB = -19.0, -29.0, 0.72, -14.0, -1.8

def load(p, chain=None):
    a = ['ffmpeg', '-v', 'error', '-i', p] + (['-af', chain] if chain else []) + ['-f', 's16le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(a, capture_output=True, check=True).stdout, np.int16).reshape(-1, 2).astype(float) / 32768

def save(p, x):
    w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

def lufs(x):
    save('/tmp/_lufs.wav', x)
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', '/tmp/_lufs.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', o)[-1])

def gain_to(x, db):
    r = np.sqrt(np.mean(x[np.abs(x).max(1) > 0.01] ** 2) + 1e-12); return 10 ** ((db - 20 * np.log10(r)) / 20)

def put(buf, x, at, g=1.0):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n] * g

def music_bed(path, n, loop_len=None, xfade=2.0):
    m = load(path); m = m[:int(loop_len * SR)] if loop_len else m; xf = int(xfade * SR); mus = m.copy()
    while len(mus) < n:
        mus = np.concatenate([mus[:-xf], mus[-xf:] * np.linspace(1, 0, xf)[:, None] + m[:xf] * np.linspace(0, 1, xf)[:, None], m[xf:]])
    return mus[:n] * gain_to(m, MUSIC_DB)

def master(tl, music, sfx=None):
    N = int(tl['total'] * SR); voice = np.zeros((N, 2))
    for v in tl['voice']:
        x = load(v['wav'], CHAIN)[int(v.get('from', 0) * SR):][:int(v['dur'] * SR) if 'dur' in v else None]
        put(voice, x, v['at'], 10 ** ((VOICE_LUFS - lufs(x)) / 20))
    mus = music_bed(music, N, tl.get('loop_len'))
    env = np.sqrt(np.convolve(np.mean(voice ** 2, 1), np.ones(int(.05 * SR)) / int(.05 * SR), 'same'))
    duck = np.clip(1 - (env > 0.01) * DUCK, 1 - DUCK, 1.0); k = int(.3 * SR)
    mus *= np.convolve(duck, np.ones(k) / k, 'same')[:, None]; fo = int(3 * SR); mus[-fo:] *= np.linspace(1, 0, fo)[:, None]
    mix = voice + mus + (load(sfx)[:N] * .8 if sfx else 0)
    mix *= 10 ** ((MASTER_LUFS - lufs(mix)) / 20)
    lim = 10 ** (CEIL_DB / 20); from scipy.signal import resample_poly; tp = np.abs(resample_poly(mix, 4, 1, axis=0)).reshape(-1, 4, 2).max((1, 2))[:len(mix)]  # true peak 4x
    gr = np.minimum(1.0, lim / np.maximum(tp, 1e-9))
    gr = uniform_filter1d(minimum_filter1d(gr, int(.010 * SR)), int(.005 * SR)); mix *= gr[:, None]
    return mix

if __name__ == '__main__':
    tl = json.load(open(sys.argv[1])); out = master(tl, sys.argv[2], sys.argv[4] if len(sys.argv) > 4 else None)
    save(sys.argv[3], out); print('LUFS', round(lufs(out), 2))
