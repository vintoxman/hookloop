"""HOOKLOOP v2 campaign: section windows across the whole song, a vocal phrase map from the vocal stem,
an AI section pick per trend format, and every variant re-cut on its own section's beats."""
import json
import os
import subprocess
import sys
import tempfile
import time

import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import find_peaks

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_variant as RV  # noqa: E402

APP = sys.argv[1]
VOC = sys.argv[2]
SONG = '/home/user/hl/raw/song.mp3'
CLIPS = '/home/user/hl/raw/clips/c{}.mp4'
SR = 22050

camp = json.load(open(os.path.join(APP, 'campaign.json')))
an = camp['analysis']
media = os.path.join(APP, 'media')

# formats: energy target, vocal need, section preferences (same table as the studio)
PROFILES = [
    dict(energy=1.0, vocal=0.6, kinds=dict(chorus=1.0, drop=0.7)),               # Dance challenge
    dict(energy=0.45, vocal=0.5, kinds=dict(verse=1.0, intro=0.5)),              # POV caption
    dict(energy=0.75, vocal=1.0, kinds=dict(chorus=1.0, verse=0.5)),             # Lip-sync close-up
    dict(energy=0.9, vocal=0.3, kinds=dict(drop=1.0, chorus=0.4)),               # Outfit transition
    dict(energy=0.25, vocal=0.3, kinds=dict(intro=1.0, bridge=0.8)),             # Night drive
    dict(energy=0.95, vocal=1.0, kinds=dict(chorus=1.0)),                        # Crowd moment
    dict(energy=0.5, vocal=0.6, kinds=dict(verse=0.9, intro=0.7, bridge=0.6)),   # Studio BTS
    dict(energy=0.3, vocal=0.7, kinds=dict(bridge=1.0, verse=0.5)),              # Slowed + reverb
    dict(energy=0.7, vocal=1.0, kinds=dict(chorus=0.9, verse=0.8)),              # Duet prompt
]


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def vocal_map(path):
    y = load(path)
    hop = 256
    fps = SR / hop
    n = len(y) // hop
    rms = np.sqrt((y[:n * hop].reshape(n, hop).astype(np.float64) ** 2).mean(1))
    db = 20 * np.log10(uniform_filter1d(rms, 5) + 1e-9)
    thr = max(np.percentile(db, 97) - 24, np.percentile(db, 25) + 10)
    v = db > thr
    segs, i = [], 0
    while i < n:
        if v[i]:
            j = i
            while j < n and v[j]:
                j += 1
            segs.append([i / fps, j / fps])
            i = j
        else:
            i += 1
    merged = []
    for s in segs:
        if merged and s[0] - merged[-1][1] < 0.28:
            merged[-1][1] = s[1]
        else:
            merged.append(list(s))
    phr = [s for s in merged if s[1] - s[0] >= 0.25]
    out = []
    for s, e in phr:  # split long phrases at their quietest point
        stack = [(s, e)]
        while stack:
            a, b = stack.pop(0)
            if b - a <= 7.0:
                out.append((a, b))
                continue
            i0, i1 = int((a + 1.0) * fps), int((b - 1.0) * fps)
            k = i0 + int(np.argmin(db[i0:i1]))
            stack[:0] = [(a, k / fps), (k / fps, b)]
    out.sort()
    # syllable onsets from spectral flux of the vocal stem
    nfft, h2 = 1024, 256
    win = np.hanning(nfft).astype(np.float32)
    pad = np.pad(y, nfft // 2)
    m = 1 + (len(pad) - nfft) // h2
    flux = np.zeros(m, np.float32)
    prev = None
    for c0 in range(0, m, 2048):
        c1 = min(m, c0 + 2048)
        idx = np.arange(nfft)[None, :] + h2 * np.arange(c0, c1)[:, None]
        L = np.log1p(100 * np.abs(np.fft.rfft(pad[idx] * win, axis=1))[:, 3:300])
        L2 = np.vstack([(prev if prev is not None else L[0])[None], L])
        flux[c0:c1] = np.maximum(0, np.diff(L2, axis=0)).sum(1)
        prev = L[-1]
    flux = uniform_filter1d(flux, 3)
    flux /= np.percentile(flux, 99) + 1e-9
    pk, _ = find_peaks(flux, distance=max(1, int(0.12 * SR / h2)), height=0.18)
    ons = pk * h2 / SR
    phrases = []
    for a, b in out:
        o = [float(t) for t in ons if a - 0.05 <= t < b - 0.08]
        if not o or o[0] - a > 0.08:
            o = [a] + o
        phrases.append(dict(s=round(a, 2), e=round(b, 2), on=[round(t, 2) for t in o]))
    return dict(phrases=phrases)


def windows(a):
    dbs = np.array(a['downbeats'])
    bar, dur, secs = a['bar_seconds'], a['duration'], a['sections']
    nb = next((k for k in (6, 4, 8) if 10 <= k * bar <= 16.5), 6)

    def mk(wid, name, kind, t):
        i0 = int(np.argmin(np.abs(dbs - t)))
        s = float(dbs[i0])
        e = float(dbs[i0 + nb]) if i0 + nb < len(dbs) else min(dur, s + nb * bar)
        return dict(id=wid, name=name, kind=kind, start=round(s, 3), end=round(e, 3), bars=nb)
    ch = [s for s in secs if s['name'] == 'Chorus']
    ve = [s for s in secs if s['name'] == 'Verse']
    br = [s for s in secs if s['name'] == 'Bridge']
    W = [mk('intro', 'Intro', 'intro', float(dbs[0]))]
    if ve:
        W.append(mk('verse1', 'Verse 1', 'verse', ve[0]['start']))
    if ch:
        W.append(mk('drop', 'Drop', 'drop', ch[0]['start'] - 4 * bar))
        W.append(mk('chorus1', 'Chorus', 'chorus', ch[0]['start']))
        v2 = next((s for s in ve if s['start'] > ch[0]['start']), None)
        if v2:
            W.append(mk('verse2', 'Verse 2', 'verse', v2['start']))
    if len(ch) > 1:
        W.append(mk('chorus2', 'Chorus 2', 'chorus', ch[1]['start']))
    if br:
        W.append(mk('bridge', 'Bridge', 'bridge', br[0]['start']))
    if len(ch) > 2:
        W.append(mk('final', 'Final chorus', 'chorus', ch[-1]['start']))
    seen, out = set(), []
    for w in sorted(W, key=lambda w: w['start']):
        if w['start'] not in seen:
            seen.add(w['start'])
            out.append(w)
    return out


def features(W, a, voc):
    wave, dur = np.array(a['wave']), a['duration']
    n = len(wave)
    en = []
    for w in W:
        i0, i1 = int(w['start'] / dur * n), max(int(w['start'] / dur * n) + 1, int(w['end'] / dur * n))
        en.append(float(wave[i0:i1].mean()))
    en = np.array(en)
    en = (en - en.min()) / (np.ptp(en) + 1e-9)
    for w, e in zip(W, en):
        cov = sum(max(0.0, min(w['end'], p['e']) - max(w['start'], p['s'])) for p in voc['phrases'])
        w['energy'] = round(float(e), 3)
        w['vocal'] = round(min(1.0, cov / (w['end'] - w['start']) / 0.6), 3)
    return W


def fit(p, w):
    return 0.5 * p['kinds'].get(w['kind'], 0.0) + 0.3 * (1 - abs(p['energy'] - w['energy'])) + 0.2 * (1 - abs(p['vocal'] - w['vocal']))


def assign(W):
    pairs = sorted(((fit(p, w), f, k) for f, p in enumerate(PROFILES) for k, w in enumerate(W)), reverse=True)
    pick, used = {}, {}
    for cap in (1, 2):
        for s, f, k in pairs:
            if f in pick or used.get(k, 0) >= cap:
                continue
            pick[f] = k
            used[k] = used.get(k, 0) + 1
    return pick


t0 = time.time()
voc = vocal_map(VOC)
W = features(windows(an), an, voc)
pick = assign(W)
print('vocal phrases', len(voc['phrases']), 'in', round(time.time() - t0, 1), 's')
for w in W:
    print(f"{w['id']:8s} {w['start']:7.2f}-{w['end']:7.2f} energy {w['energy']:.2f} vocal {w['vocal']:.2f}")
for f, k in sorted(pick.items()):
    print(f"{camp['variants'][f]['format']:20s} -> {W[k]['name']:13s} fit {round(55 + 40 * fit(PROFILES[f], W[k]))}")
json.dump(dict(W=W, pick=pick, voc=voc), open('/home/user/hl/v2_plan.json', 'w'))
