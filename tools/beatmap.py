"""The fight music's beat map: every beat's time in the track (seconds), found by dynamic programming over its onset
strength (Ellis 2007, "Beat Tracking by Dynamic Programming"): each beat placed where the music hits, kept close to
the tempo's period from the last. Written beside the track as JSON, for the fight (beat.js) to lock its beat to.
    python tools/beatmap.py SOURCE OUT.json [BPM]   (BPM: the tempo to keep to; found from the whole track if left out)
OUT: {bpm, beats:[seconds, ...]}"""
import json, subprocess, sys
import numpy as np

SR, HOP = 11025, 64          # (the onset envelope's rate: about 172 frames a second)
TIGHT = 120.                  # how hard a beat is held to the period from the last (Ellis's alpha, larger: steadier)

def onsets(src):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32); n = len(x) // HOP
    e = (x[:n * HOP].reshape(n, HOP) ** 2).sum(1)
    flux = np.maximum(0, np.diff(np.log1p(e * 1000), prepend=0))
    k = np.hanning(9); flux = np.convolve(flux, k / k.sum(), 'same')
    return (flux - flux.mean()) / (flux.std() or 1)

def tempo(o, fr, lo=110, hi=170):
    best = None
    for bpm in np.arange(lo, hi, .05):
        p = 60 / bpm * fr; bins = np.bincount(((np.arange(len(o)) % p) / p * 64).astype(int), weights=o, minlength=64)
        s = bins.max() - bins.mean()
        if best is None or s > best[0]: best = (s, bpm)
    return best[1]

def track(o, p):
    n = len(o); score = o.copy(); back = np.full(n, -1)
    lo, hi = int(p / 2), int(2 * p)
    for t in range(lo, n):
        a = max(0, t - hi); prev = np.arange(a, t - lo + 1)
        if not len(prev): continue
        pen = -TIGHT * np.log((t - prev) / p) ** 2
        c = score[prev] + pen; j = int(np.argmax(c))
        if c[j] > 0: score[t] = o[t] + c[j]; back[t] = prev[j]
    t = int(np.argmax(score[-int(p * 2):])) + n - int(p * 2); beats = []
    while t >= 0: beats.append(t); t = back[t]
    return beats[::-1]

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    o = onsets(src); fr = SR / HOP
    bpm = float(sys.argv[3]) if len(sys.argv) > 3 else tempo(o, fr)
    beats = [round(b / fr, 3) for b in track(o, 60 / bpm * fr)]
    json.dump({'bpm':round(bpm, 2), 'beats':beats}, open(out, 'w'), separators=(',', ':'))
    gaps = np.diff(beats); print(f'{bpm:.2f} bpm, {len(beats)} beats, gaps {gaps.min():.3f} to {gaps.max():.3f} (median {np.median(gaps):.3f})')
