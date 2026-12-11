#!/usr/bin/env python3
"""Подгонка тембра TTS (raw/v4/*.wav) под голос гостя (ref/sep vocals): LTAS-EQ (FIR) + компрессия -> raw/v4m/*.wav"""
import glob, os, subprocess, numpy as np
from scipy.signal import welch, firwin2, fftconvolve
SR = 48000
def load(p, ss=None, t=None):
    a = ['ffmpeg', '-v', 'error'] + (['-ss', str(ss)] if ss is not None else []) + ['-i', p] + (['-t', str(t)] if t else []) + ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(a, capture_output=True, check=True).stdout, np.float32).astype(float)
def active(x):  # только участки с речью
    f = 1024; e = np.array([np.sqrt(np.mean(x[i:i + f] ** 2)) for i in range(0, len(x) - f, f)])
    th = np.percentile(e, 60) * 0.5; m = np.repeat(e > th, f); return x[:len(m)][m]
def ltas(x):
    f, p = welch(x, SR, nperseg=4096); return f, 10 * np.log10(p + 1e-14)
segs = [(0.07, 17.13), (28.1, 40.75), (70.31, 73.5), (76.97, 87.0), (108.78, 138.39)]
him = np.concatenate([load('ref/sep/htdemucs/ref_audio/vocals.wav', a, b - a) for a, b in segs])
me = np.concatenate([load(p) for p in sorted(glob.glob('raw/v4/[qmf]*.wav')) if 'pad' not in p])
f, H = ltas(active(him)); _, M = ltas(active(me))
d = H - M; d -= np.average(d[(f > 300) & (f < 3000)])
# сглаживание 1/3 октавы
sm = np.array([np.mean(d[(f >= fc / 1.12) & (f <= fc * 1.12)]) if fc > 0 else d[0] for fc in f])
sm = np.clip(sm, -6, 6); sm[f > 5000] = np.minimum(sm[f > 5000], 5); sm[f < 70] = np.minimum(sm[f < 70], 0); sm[f > 15000] = np.minimum(sm[f > 15000], 0)
g = 10 ** (sm / 20); fir = firwin2(2047, f / (SR / 2), g)
for fc in [100, 200, 400, 800, 1600, 3200, 6400, 10000]:
    print(f'{fc:>6} Hz {np.interp(fc, f, sm):+5.1f} dB')
os.makedirs('raw/v4m', exist_ok=True)
for p in sorted(glob.glob('raw/v4/*.wav')):
    if 'pad' in p: continue
    x = load(p); y = fftconvolve(x, fir)[1023:1023 + len(x)]
    tmp = 'raw/v4m/_t.wav'; out = 'raw/v4m/' + os.path.basename(p)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', tmp], input=y.astype(np.float32).tobytes(), check=True)
    # компрессия как у подкаст-цепочки + лёгкая «комната»
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af',
                    'acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=3,aecho=0.9:0.5:23|37:0.12|0.08,alimiter=limit=0.9',
                    out], check=True)
os.remove('raw/v4m/_t.wav'); print('ok', len(glob.glob('raw/v4m/*.wav')))
