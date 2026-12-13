"""HOOKLOOP Hook Radar: tempo, beats, bars, sections and the best 10-16 s hook windows of a song.

Pure numpy/scipy (no librosa). Usage: python3 analyze.py song.mp3 out.json
"""
import json
import subprocess
import sys

import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
from scipy.signal import find_peaks

SR, NFFT, HOP = 22050, 2048, 512


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    return y / (np.abs(y).max() + 1e-9)


def stft_mag(y):
    pad = np.pad(y, NFFT // 2)
    n = 1 + (len(pad) - NFFT) // HOP
    idx = np.arange(NFFT)[None, :] + HOP * np.arange(n)[:, None]
    frames = pad[idx] * np.hanning(NFFT)[None, :]
    return np.abs(np.fft.rfft(frames, axis=1))


def mel_fb(n_mels=40, fmin=30, fmax=8000):
    hz2mel = lambda f: 2595 * np.log10(1 + f / 700)
    mel2hz = lambda m: 700 * (10 ** (m / 2595) - 1)
    freqs = np.fft.rfftfreq(NFFT, 1 / SR)
    pts = mel2hz(np.linspace(hz2mel(fmin), hz2mel(fmax), n_mels + 2))
    fb = np.zeros((n_mels, len(freqs)))
    for i in range(n_mels):
        lo, c, hi = pts[i], pts[i + 1], pts[i + 2]
        fb[i] = np.clip(np.minimum((freqs - lo) / (c - lo), (hi - freqs) / (hi - c)), 0, None)
    return fb


def chroma(S):
    freqs = np.fft.rfftfreq(NFFT, 1 / SR)
    ok = (freqs > 55) & (freqs < 4200)
    pc = np.round(12 * np.log2(freqs[ok] / 440.0)).astype(int) % 12
    C = np.zeros((S.shape[0], 12))
    P = S[:, ok] ** 2
    for k in range(12):
        C[:, k] = P[:, pc == k].sum(1)
    return C / (C.max(1, keepdims=True) + 1e-9)


def tempo(onset, fps):
    o = onset - onset.mean()
    ac = np.correlate(o, o, mode="full")[len(o) - 1:]
    lags = np.arange(len(ac))
    lo, hi = int(fps * 60 / 190), int(fps * 60 / 65)
    bpm = 60 * fps / np.maximum(lags[lo:hi], 1)
    prior = np.exp(-0.5 * (np.log2(bpm / 118.0) / 0.9) ** 2)
    score = ac[lo:hi] / ac[0] * prior
    dbl = np.array([ac[min(2 * l, len(ac) - 1)] for l in lags[lo:hi]]) / ac[0]
    score = score + 0.5 * dbl * prior
    i = int(np.argmax(score))
    return float(bpm[i]), int(lags[lo + i])


def beat_track(onset, period, tightness=100.0):
    local = gaussian_filter1d(onset, period / 32)
    n = len(local)
    cum, back = np.zeros(n), -np.ones(n, dtype=int)
    lo, hi = int(round(period / 2)), int(round(2 * period))
    for t in range(n):
        a, b = t - hi, t - lo
        if b < 0:
            cum[t] = local[t]
            continue
        a = max(a, 0)
        prev = np.arange(a, b + 1)
        w = -tightness * np.log((t - prev) / period) ** 2
        k = int(np.argmax(cum[prev] + w))
        cum[t] = local[t] + cum[prev[k]] + w[k]
        back[t] = prev[k]
    t = n - 1 - int(np.argmax(cum[::-1][: int(period)]))
    beats = [t]
    while back[t] >= 0:
        t = back[t]
        beats.append(t)
    beats = np.array(beats[::-1])
    strength = local[beats]
    keep = strength > 0.1 * np.median(strength)
    first, last = np.argmax(keep), len(keep) - np.argmax(keep[::-1])
    return beats[first:last]


def analyze(path):
    y = load(path)
    dur = len(y) / SR
    S = stft_mag(y)
    fps = SR / HOP
    M = np.log1p(100 * (S @ mel_fb().T))
    onset = np.maximum(0, np.diff(M, axis=0, prepend=M[:1])).sum(1)
    onset = uniform_filter1d(onset, 3)
    onset = onset / (onset.max() + 1e-9)
    low_onset = np.maximum(0, np.diff(M[:, :8], axis=0, prepend=M[:1, :8])).sum(1)
    rms = np.sqrt((S ** 2).mean(1))

    bpm, lag = tempo(onset, fps)
    beats = beat_track(onset, lag)
    bt = beats / fps
    k = np.arange(len(bt))
    keep = np.ones(len(bt), bool)
    for _ in range(3):
        T, t0 = np.polyfit(k[keep], bt[keep], 1)
        res = bt - (t0 + T * k)
        mad = np.median(np.abs(res[keep] - np.median(res[keep])))
        keep = np.abs(res - np.median(res)) < max(0.03, 3 * mad)
    grid_fit = bool(mad < 0.035)
    if grid_fit:
        t0 = t0 + float(np.median(res[keep]))
        n0 = int(np.floor(-t0 / T)) + 1 if t0 < 0 else -int(np.floor(t0 / T))
        kk = np.arange(n0, n0 + int((dur - t0) / T) + 2)
        bt = t0 + T * kk
        bt = bt[(bt >= 0) & (bt < dur - 0.05)]
        beats = np.clip(np.round(bt * fps).astype(int), 0, len(onset) - 1)
    bpm = 60.0 * (len(bt) - 1) / float(bt[-1] - bt[0])
    Cf = chroma(S)
    Cb = np.array([Cf[a:max(b, a + 1)].mean(0) for a, b in zip(beats[:-1], beats[1:])] + [Cf[beats[-1]:].mean(0)])
    Cbn = Cb / (np.linalg.norm(Cb, axis=1, keepdims=True) + 1e-9)
    hchange = np.r_[0, 1 - (Cbn[1:] * Cbn[:-1]).sum(1)]
    lo_b = low_onset[beats]
    zz = lambda v: (v - v.mean()) / (v.std() + 1e-9)
    hz, lz = zz(hchange), zz(lo_b)
    phase = int(np.argmax([(hz[p::4].mean() + 0.5 * lz[p::4].mean()) if len(hz[p::4]) else -9 for p in range(4)]))
    downbeats = beats[phase::4]

    C = chroma(S)
    Mz = (M - M.mean(0)) / (M.std(0) + 1e-9)
    bars = list(downbeats) + [len(onset) - 1]
    feats, bar_rms, bar_onset = [], [], []
    for a, b in zip(bars[:-1], bars[1:]):
        b = max(b, a + 1)
        feats.append(np.concatenate([C[a:b].mean(0) * 2.0, Mz[a:b].mean(0) * 0.35]))
        bar_rms.append(rms[a:b].mean())
        bar_onset.append(onset[a:b].mean())
    F = np.array(feats)
    bar_rms, bar_onset = np.array(bar_rms), np.array(bar_onset)
    nb = len(F)
    E = np.concatenate([F, np.vstack([F[1:], F[-1:]])], axis=1)
    E = E - E.mean(0)
    En = E / (np.linalg.norm(E, axis=1, keepdims=True) + 1e-9)
    SSM = En @ En.T

    K = 4
    g = np.outer(np.r_[-np.ones(K), np.ones(K)], np.r_[-np.ones(K), np.ones(K)])
    taper = np.exp(-0.5 * (np.linspace(-1.5, 1.5, 2 * K)) ** 2)
    g = g * np.outer(taper, taper)
    Fc = F - F.mean(0)
    Fn = Fc / (np.linalg.norm(Fc, axis=1, keepdims=True) + 1e-9)
    SSM1 = Fn @ Fn.T
    P = np.pad(SSM1, K, mode="edge")
    nov = np.array([np.sum(P[i:i + 2 * K, i:i + 2 * K] * g) for i in range(nb)])
    nov = np.maximum(nov, 0)
    nov = nov / (nov.max() + 1e-9)
    pk, _ = find_peaks(nov, distance=4, height=max(0.25, float(np.mean(nov) + 0.5 * np.std(nov))))
    ph4 = int(np.argmax([nov[o::4].sum() for o in range(4)]))
    snap = lambda p: int(ph4 + 4 * round((p - ph4) / 4)) if abs(p - (ph4 + 4 * round((p - ph4) / 4))) <= 1 else int(p)
    bounds = sorted(set([0] + [min(max(snap(p), 0), nb) for p in pk] + [nb]))
    bounds = [b for i, b in enumerate(bounds) if i == 0 or b - bounds[i - 1] >= 2]
    if bounds[-1] != nb:
        bounds[-1] = nb
    segs = list(zip(bounds[:-1], bounds[1:]))

    segF = np.array([En[a:b].mean(0) for a, b in segs])
    segF = segF / (np.linalg.norm(segF, axis=1, keepdims=True) + 1e-9)
    labels, reps = [], []
    for i, f in enumerate(segF):
        sims = [float(f @ segF[r]) for r in reps]
        if sims and max(sims) > 0.6:
            labels.append(int(np.argmax(sims)))
        else:
            reps.append(i)
            labels.append(len(reps) - 1)
    seg_energy = np.array([bar_rms[a:b].mean() for a, b in segs])
    e_rank = (seg_energy - seg_energy.min()) / (np.ptp(seg_energy) + 1e-9)
    counts = {l: labels.count(l) for l in set(labels)}
    lab_energy = {l: float(np.mean([e_rank[i] for i in range(len(segs)) if labels[i] == l])) for l in counts}
    repeated = [l for l in counts if counts[l] >= 2]
    chorus = max(repeated, key=lambda l: lab_energy[l]) if repeated else max(lab_energy, key=lab_energy.get)
    names = []
    med = float(np.median(e_rank))
    for i, l in enumerate(labels):
        if l == chorus:
            n = "Chorus"
        elif i == 0 and e_rank[i] <= med:
            n = "Intro"
        elif i == len(segs) - 1 and e_rank[i] <= med:
            n = "Outro"
        elif counts[l] >= 2:
            n = "Verse"
        else:
            n = "Bridge"
        names.append(n)

    bar_t = np.array([b / fps for b in bars])
    bar_t[0] = 0.0 if segs and segs[0][0] == 0 else bar_t[0]
    sections = [dict(name=names[i], label=chr(65 + labels[i]), start=round(float(bar_t[a]), 3),
                     end=round(float(bar_t[b]), 3), energy=round(float(e_rank[i]), 3)) for i, (a, b) in enumerate(segs)]

    bar_len = float(np.median(np.diff(bar_t)))
    lens = sorted({n for n in range(2, 17) if 10.0 <= n * bar_len <= 16.5})
    if any(n % 2 == 0 for n in lens):
        lens = [n for n in lens if n % 2 == 0]
    if not lens:
        lens = [max(2, int(round(12 / bar_len)))]
    is_chorus = np.zeros(nb)
    for i, (a, b) in enumerate(segs):
        if names[i] == "Chorus":
            is_chorus[a:b] = 1
    z = lambda v: (v - v.mean()) / (v.std() + 1e-9)
    rms_z, on_z = z(np.log(bar_rms + 1e-9)), z(bar_onset)
    cands = []
    for L in lens:
        for s in range(0, nb - L + 1):
            win = np.arange(s, s + L)
            outside = np.r_[0:max(0, s - L), min(nb, s + 2 * L):nb]
            rep = float(SSM[np.ix_(win, outside)].max(1).mean()) if len(outside) else 0.0
            cands.append(dict(s=s, L=L, energy=float(rms_z[win].mean()), punch=float(on_z[win].mean()),
                              rep=rep, chorus=float(is_chorus[win].mean()),
                              boundary=1.0 if s in bounds else 0.0, early=1.0 if bar_t[s] < 0.08 * dur else 0.0))
    arr = lambda k: np.array([c[k] for c in cands])
    norm = lambda v: (v - v.min()) / (np.ptp(v) + 1e-9)
    E_, R_, P_, C_ = norm(arr("energy")), norm(arr("rep")), norm(arr("punch")), arr("chorus")
    score = 0.35 * E_ + 0.30 * R_ + 0.15 * P_ + 0.20 * C_ + 0.05 * arr("boundary") - 0.30 * arr("early")
    order = np.argsort(-score)
    hooks = []
    for i in order:
        c = cands[i]
        a, b = bar_t[c["s"]], bar_t[c["s"] + c["L"]]
        if any(min(b, h["end"]) - max(a, h["start"]) > 0.3 * (b - a) for h in hooks):
            continue
        hooks.append(dict(start=round(float(a), 3), end=round(float(b), 3), bars=c["L"],
                          score=round(float(100 * score[i] / (score[order[0]] + 1e-9)), 1),
                          loudness=round(float(100 * E_[i]), 1), repetition=round(float(100 * R_[i]), 1),
                          punch=round(float(100 * P_[i]), 1), chorus=round(float(100 * C_[i]), 1)))
        if len(hooks) == 3:
            break

    peaks_n = 1200
    hopw = max(1, len(y) // peaks_n)
    wave = np.abs(y[: hopw * peaks_n].reshape(-1, hopw)).max(1) if len(y) >= peaks_n else np.abs(y)
    return dict(duration=round(dur, 3), bpm=round(bpm, 1), steady_tempo=grid_fit, beats=[round(float(t), 3) for t in bt],
                downbeats=[round(float(b / fps), 3) for b in downbeats], bar_seconds=round(bar_len, 3),
                sections=sections, hooks=hooks, wave=[round(float(v), 3) for v in wave],
                novelty=[round(float(v), 3) for v in nov])


if __name__ == "__main__":
    out = analyze(sys.argv[1])
    json.dump(out, open(sys.argv[2], "w"))
    print(json.dumps({k: v for k, v in out.items() if k not in ("wave", "beats", "novelty", "downbeats")}, indent=1))
