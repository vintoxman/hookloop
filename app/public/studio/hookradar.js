/* HOOKLOOP Hook Radar, browser edition. Same method as engine/analyze.py:
   log-mel spectral flux -> autocorrelation tempo -> DP beat tracker -> steady-tempo grid fit
   -> chroma/low-band downbeat phase -> bar features -> self-similarity -> checkerboard novelty
   -> sections -> hook windows scored on loudness, repetition, punch and chorus overlap.
   Works as a plain script (window.HookRadar) and as a Web Worker (postMessage {pcm, sr}). */
(function (root) {
  const SR = 22050, NFFT = 2048, HOP = 512;

  function fftReal(re, im) {            // in-place radix-2 FFT
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }
  const mean = a => { let s = 0; for (const v of a) s += v; return s / (a.length || 1); };
  const std = a => { const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (a.length || 1)); };
  const median = a => { const b = Float64Array.from(a).sort(); const n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };
  const zs = a => { const m = mean(a), s = std(a) + 1e-9; return a.map(v => (v - m) / s); };
  function gauss1d(x, sigma) {
    const r = Math.max(1, Math.ceil(4 * sigma)), k = []; let ks = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp(-0.5 * (i / sigma) ** 2); k.push(v); ks += v; }
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) { let s = 0; for (let j = -r; j <= r; j++) { const q = Math.min(x.length - 1, Math.max(0, i + j)); s += x[q] * k[j + r]; } out[i] = s / ks; }
    return out;
  }

  function analyze(y, sr) {
    if (sr !== SR) throw new Error('expected ' + SR + ' Hz mono');
    let mx = 0; for (const v of y) mx = Math.max(mx, Math.abs(v)); mx = mx || 1;
    const dur = y.length / SR, fps = SR / HOP, nb = NFFT / 2 + 1;
    const n = 1 + Math.floor(y.length / HOP);
    const win = new Float64Array(NFFT); for (let i = 0; i < NFFT; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (NFFT - 1));
    // mel filterbank and chroma map
    const hz2mel = f => 2595 * Math.log10(1 + f / 700), mel2hz = m => 700 * (10 ** (m / 2595) - 1);
    const nm = 40, pts = []; for (let i = 0; i < nm + 2; i++) pts.push(mel2hz(hz2mel(30) + (hz2mel(8000) - hz2mel(30)) * i / (nm + 1)));
    const freqs = Float64Array.from({length: nb}, (_, k) => k * SR / NFFT);
    const fb = []; for (let m = 0; m < nm; m++) { const lo = pts[m], c = pts[m + 1], hi = pts[m + 2], row = []; for (let k = 0; k < nb; k++) { const w = Math.max(0, Math.min((freqs[k] - lo) / (c - lo), (hi - freqs[k]) / (hi - c))); if (w > 0) row.push([k, w]); } fb.push(row); }
    const pcOf = new Int8Array(nb).fill(-1); for (let k = 0; k < nb; k++) if (freqs[k] > 55 && freqs[k] < 4200) pcOf[k] = ((Math.round(12 * Math.log2(freqs[k] / 440)) % 12) + 12) % 12;
    const M = [], C = [], rms = new Float64Array(n);
    const re = new Float64Array(NFFT), im = new Float64Array(NFFT);
    for (let f = 0; f < n; f++) {
      const start = f * HOP - NFFT / 2;
      for (let i = 0; i < NFFT; i++) { const q = start + i; const s = q < 0 ? y[-q] || 0 : q >= y.length ? y[2 * y.length - q - 2] || 0 : y[q]; re[i] = (s / mx) * win[i]; im[i] = 0; }
      fftReal(re, im);
      const mag = new Float64Array(nb); let e = 0;
      for (let k = 0; k < nb; k++) { mag[k] = Math.hypot(re[k], im[k]); e += mag[k] * mag[k]; }
      rms[f] = Math.sqrt(e / nb);
      const mrow = new Float64Array(nm); for (let m = 0; m < nm; m++) { let s = 0; for (const [k, w] of fb[m]) s += mag[k] * w; mrow[m] = Math.log1p(100 * s); }
      const crow = new Float64Array(12); for (let k = 0; k < nb; k++) if (pcOf[k] >= 0) crow[pcOf[k]] += mag[k] * mag[k];
      let cm = 0; for (const v of crow) cm = Math.max(cm, v); for (let i = 0; i < 12; i++) crow[i] /= cm + 1e-9;
      M.push(mrow); C.push(crow);
    }
    // onset strength
    let onset = new Float64Array(n), low = new Float64Array(n);
    for (let f = 1; f < n; f++) { let s = 0, l = 0; for (let m = 0; m < nm; m++) { const d = Math.max(0, M[f][m] - M[f - 1][m]); s += d; if (m < 8) l += d; } onset[f] = s; low[f] = l; }
    const o3 = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = -1; j <= 1; j++) { const q = i + j; if (q >= 0 && q < n) { s += onset[q]; c++; } } o3[i] = s / c; }
    let om = 0; for (const v of o3) om = Math.max(om, v); onset = o3.map(v => v / (om + 1e-9));
    // tempo
    const omean = mean(onset), oc = onset.map(v => v - omean);
    const lo = Math.floor(fps * 60 / 190), hi = Math.floor(fps * 60 / 65), maxLag = Math.min(n - 1, 2 * hi + 2);
    const ac = new Float64Array(maxLag + 1);
    for (let L = 0; L <= maxLag; L++) { let s = 0; for (let i = 0; i + L < n; i++) s += oc[i] * oc[i + L]; ac[L] = s; }
    let best = -Infinity, lag = lo;
    for (let L = lo; L < hi; L++) {
      const bpm = 60 * fps / L, prior = Math.exp(-0.5 * (Math.log2(bpm / 118) / 0.9) ** 2);
      const sc = ac[L] / ac[0] * prior + 0.5 * (ac[Math.min(2 * L, maxLag)] / ac[0]) * prior;
      if (sc > best) { best = sc; lag = L; }
    }
    // DP beat tracker
    const local = gauss1d(onset, lag / 32), cum = new Float64Array(n), back = new Int32Array(n).fill(-1);
    const pmin = Math.round(lag / 2), pmax = Math.round(2 * lag);
    for (let t = 0; t < n; t++) {
      const b = t - pmin; if (b < 0) { cum[t] = local[t]; continue; }
      let bv = -Infinity, bk = -1;
      for (let p = Math.max(0, t - pmax); p <= b; p++) { const w = -100 * Math.log((t - p) / lag) ** 2; const v = cum[p] + w; if (v > bv) { bv = v; bk = p; } }
      cum[t] = local[t] + bv; back[t] = bk;
    }
    let tEnd = n - 1, bvEnd = -Infinity; for (let t = n - 1; t >= Math.max(0, n - lag); t--) if (cum[t] > bvEnd) { bvEnd = cum[t]; tEnd = t; }
    let beats = []; for (let t = tEnd; t >= 0; t = back[t]) { beats.push(t); if (back[t] < 0) break; }
    beats.reverse();
    const strengths = beats.map(b => local[b]), mstr = median(strengths);
    let first = strengths.findIndex(s => s > 0.1 * mstr), last = strengths.length - 1 - [...strengths].reverse().findIndex(s => s > 0.1 * mstr);
    beats = beats.slice(first, last + 1);
    let bt = beats.map(b => b / fps);
    // steady-tempo grid fit
    const K = bt.map((_, i) => i); let keep = bt.map(() => true), T = 0, t0 = 0, mad = 1, res = [];
    for (let it = 0; it < 3; it++) {
      const xs = K.filter((_, i) => keep[i]), ys = bt.filter((_, i) => keep[i]);
      const mx_ = mean(xs), my = mean(ys); let sxy = 0, sxx = 0; for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx_) * (ys[i] - my); sxx += (xs[i] - mx_) ** 2; }
      T = sxy / (sxx || 1); t0 = my - T * mx_;
      res = bt.map((v, i) => v - (t0 + T * i));
      const kr = res.filter((_, i) => keep[i]), mr = median(kr); mad = median(kr.map(v => Math.abs(v - mr)));
      keep = res.map(v => Math.abs(v - mr) < Math.max(0.03, 3 * mad));
    }
    const steady = mad < 0.035;
    if (steady) {
      t0 += median(res.filter((_, i) => keep[i]));
      const n0 = t0 < 0 ? Math.floor(-t0 / T) + 1 : -Math.floor(t0 / T);
      const g = []; for (let k = n0; k < n0 + Math.floor((dur - t0) / T) + 2; k++) { const v = t0 + T * k; if (v >= 0 && v < dur - 0.05) g.push(v); }
      bt = g; beats = g.map(v => Math.min(n - 1, Math.max(0, Math.round(v * fps))));
    }
    const bpm = 60 * (bt.length - 1) / (bt[bt.length - 1] - bt[0]);
    // downbeat phase
    const Cb = beats.map((a, i) => { const b = i + 1 < beats.length ? Math.max(beats[i + 1], a + 1) : n; const v = new Float64Array(12); for (let f = a; f < b; f++) for (let k = 0; k < 12; k++) v[k] += C[f][k]; const nn = Math.hypot(...v) + 1e-9; return v.map(x => x / nn); });
    const hch = Cb.map((v, i) => i ? 1 - v.reduce((s, x, k) => s + x * Cb[i - 1][k], 0) : 0);
    const hz = zs(hch), lz = zs(beats.map(b => low[b]));
    let phase = 0, pb = -Infinity;
    for (let p = 0; p < 4; p++) { const idx = []; for (let i = p; i < beats.length; i += 4) idx.push(i); if (!idx.length) continue; const v = mean(idx.map(i => hz[i])) + 0.5 * mean(idx.map(i => lz[i])); if (v > pb) { pb = v; phase = p; } }
    const down = []; for (let i = phase; i < beats.length; i += 4) down.push(beats[i]);
    // bar features
    const mMean = new Float64Array(nm), mStd = new Float64Array(nm);
    for (let m = 0; m < nm; m++) { let s = 0; for (let f = 0; f < n; f++) s += M[f][m]; mMean[m] = s / n; let v = 0; for (let f = 0; f < n; f++) v += (M[f][m] - mMean[m]) ** 2; mStd[m] = Math.sqrt(v / n) + 1e-9; }
    const bars = [...down, n - 1], F = [], barRms = [], barOn = [];
    for (let i = 0; i + 1 < bars.length; i++) {
      const a = bars[i], b = Math.max(bars[i + 1], a + 1), cnt = b - a, v = new Float64Array(12 + nm);
      let r = 0, o = 0;
      for (let f = a; f < b; f++) { for (let k = 0; k < 12; k++) v[k] += C[f][k] * 2 / cnt; for (let m = 0; m < nm; m++) v[12 + m] += (M[f][m] - mMean[m]) / mStd[m] * 0.35 / cnt; r += rms[f]; o += onset[f]; }
      F.push(v); barRms.push(r / cnt); barOn.push(o / cnt);
    }
    const NB = F.length;
    const centerNorm = rows => { const d = rows[0].length, mu = new Float64Array(d); rows.forEach(r => r.forEach((x, k) => mu[k] += x / rows.length)); return rows.map(r => { const c = r.map((x, k) => x - mu[k]); const nn = Math.hypot(...c) + 1e-9; return c.map(x => x / nn); }); };
    const dot = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s; };
    const En = centerNorm(F.map((v, i) => Float64Array.from([...v, ...F[Math.min(i + 1, NB - 1)]])));
    const Fn = centerNorm(F);
    const SSM = En.map(a => En.map(b => dot(a, b))), S1 = Fn.map(a => Fn.map(b => dot(a, b)));
    // novelty
    const KK = 4, sgn = [], tap = []; for (let i = 0; i < 2 * KK; i++) { sgn.push(i < KK ? -1 : 1); tap.push(Math.exp(-0.5 * (-1.5 + 3 * i / (2 * KK - 1)) ** 2)); }
    const at = (i, j) => S1[Math.min(NB - 1, Math.max(0, i))][Math.min(NB - 1, Math.max(0, j))];
    let nov = []; for (let i = 0; i < NB; i++) { let s = 0; for (let a = 0; a < 2 * KK; a++) for (let b = 0; b < 2 * KK; b++) s += at(i - KK + a, i - KK + b) * sgn[a] * sgn[b] * tap[a] * tap[b]; nov.push(Math.max(0, s)); }
    const nm_ = Math.max(...nov, 1e-9); nov = nov.map(v => v / nm_);
    const thr = Math.max(0.25, mean(nov) + 0.5 * std(nov)), pk = [];
    for (let i = 1; i < NB - 1; i++) if (nov[i] >= thr && nov[i] >= nov[i - 1] && nov[i] >= nov[i + 1] && (!pk.length || i - pk[pk.length - 1] >= 4)) pk.push(i);
    let ph4 = 0, p4b = -1; for (let o = 0; o < 4; o++) { let s = 0; for (let i = o; i < NB; i += 4) s += nov[i]; if (s > p4b) { p4b = s; ph4 = o; } }
    const snap = p => { const q = ph4 + 4 * Math.round((p - ph4) / 4); return Math.abs(p - q) <= 1 ? q : p; };
    let bounds = [...new Set([0, ...pk.map(p => Math.min(NB, Math.max(0, snap(p)))), NB])].sort((a, b) => a - b);
    bounds = bounds.filter((b, i) => i === 0 || b - bounds[i - 1] >= 2); if (bounds[bounds.length - 1] !== NB) bounds[bounds.length - 1] = NB;
    const segs = []; for (let i = 0; i + 1 < bounds.length; i++) segs.push([bounds[i], bounds[i + 1]]);
    // labels
    const segF = segs.map(([a, b]) => { const v = new Float64Array(En[0].length); for (let i = a; i < b; i++) En[i].forEach((x, k) => v[k] += x); const nn = Math.hypot(...v) + 1e-9; return v.map(x => x / nn); });
    const labels = [], reps = [];
    segF.forEach((f, i) => { const sims = reps.map(r => dot(f, segF[r])); if (sims.length && Math.max(...sims) > 0.6) labels.push(sims.indexOf(Math.max(...sims))); else { reps.push(i); labels.push(reps.length - 1); } });
    const segE = segs.map(([a, b]) => mean(barRms.slice(a, b))), eMin = Math.min(...segE), eR = Math.max(...segE) - eMin + 1e-9, eRank = segE.map(v => (v - eMin) / eR);
    const counts = {}; labels.forEach(l => counts[l] = (counts[l] || 0) + 1);
    const labE = {}; Object.keys(counts).forEach(l => labE[l] = mean(eRank.filter((_, i) => labels[i] == l)));
    const repeated = Object.keys(counts).filter(l => counts[l] >= 2);
    const pool = repeated.length ? repeated : Object.keys(counts);
    const chorus = +pool.reduce((a, b) => labE[b] > labE[a] ? b : a);
    const med = median(eRank);
    const names = labels.map((l, i) => l === chorus ? 'Chorus' : (i === 0 && eRank[i] <= med) ? 'Intro' : (i === segs.length - 1 && eRank[i] <= med) ? 'Outro' : counts[l] >= 2 ? 'Verse' : 'Bridge');
    const barT = bars.map(b => b / fps); if (segs.length && segs[0][0] === 0) barT[0] = 0;
    const sections = segs.map(([a, b], i) => ({name: names[i], label: String.fromCharCode(65 + labels[i]), start: +barT[a].toFixed(3), end: +barT[b].toFixed(3), energy: +eRank[i].toFixed(3)}));
    // hooks
    const diffs = []; for (let i = 1; i < barT.length; i++) diffs.push(barT[i] - barT[i - 1]);
    const barLen = median(diffs);
    let lens = []; for (let L = 2; L <= 16; L++) if (L * barLen >= 10 && L * barLen <= 16.5) lens.push(L);
    if (lens.some(L => L % 2 === 0)) lens = lens.filter(L => L % 2 === 0);   // pop phrases run in even bar counts
    if (!lens.length) lens = [Math.max(2, Math.round(12 / barLen))];
    const isCh = new Float64Array(NB); segs.forEach(([a, b], i) => { if (names[i] === 'Chorus') for (let q = a; q < b; q++) isCh[q] = 1; });
    const rz = zs(barRms.map(v => Math.log(v + 1e-9))), onz = zs(barOn);
    const cands = [];
    for (const L of lens) for (let s = 0; s + L <= NB; s++) {
      const w = []; for (let q = s; q < s + L; q++) w.push(q);
      const out = []; for (let q = 0; q < Math.max(0, s - L); q++) out.push(q); for (let q = Math.min(NB, s + 2 * L); q < NB; q++) out.push(q);
      const rep = out.length ? mean(w.map(i => Math.max(...out.map(j => SSM[i][j])))) : 0;
      cands.push({s, L, energy: mean(w.map(i => rz[i])), punch: mean(w.map(i => onz[i])), rep, chorus: mean(w.map(i => isCh[i])), boundary: bounds.includes(s) ? 1 : 0, early: barT[s] < 0.08 * dur ? 1 : 0});
    }
    const nrm = k => { const v = cands.map(c => c[k]), a = Math.min(...v), b = Math.max(...v) - a + 1e-9; return v.map(x => (x - a) / b); };
    const E_ = nrm('energy'), R_ = nrm('rep'), P_ = nrm('punch');
    const score = cands.map((c, i) => 0.35 * E_[i] + 0.30 * R_[i] + 0.15 * P_[i] + 0.20 * c.chorus + 0.05 * c.boundary - 0.30 * c.early);
    const order = score.map((_, i) => i).sort((a, b) => score[b] - score[a]);
    const hooks = [];
    for (const i of order) {
      const c = cands[i], a = barT[c.s], b = barT[c.s + c.L];
      if (hooks.some(h => Math.min(b, h.end) - Math.max(a, h.start) > 0.3 * (b - a))) continue;
      hooks.push({start: +a.toFixed(3), end: +b.toFixed(3), bars: c.L, score: +(100 * score[i] / (score[order[0]] + 1e-9)).toFixed(1), loudness: +(100 * E_[i]).toFixed(1), repetition: +(100 * R_[i]).toFixed(1), punch: +(100 * P_[i]).toFixed(1), chorus: +(100 * c.chorus).toFixed(1)});
      if (hooks.length === 3) break;
    }
    const wave = [], hw = Math.max(1, Math.floor(y.length / 1200));
    for (let i = 0; i < 1200 && i * hw < y.length; i++) { let m = 0; for (let j = i * hw; j < Math.min(y.length, (i + 1) * hw); j++) m = Math.max(m, Math.abs(y[j])); wave.push(+(m / mx).toFixed(3)); }
    return {duration: +dur.toFixed(3), bpm: +bpm.toFixed(1), steady_tempo: steady, beats: bt.map(v => +v.toFixed(3)), downbeats: down.map(b => +(b / fps).toFixed(3)), bar_seconds: +barLen.toFixed(3), sections, hooks, wave, novelty: nov.map(v => +v.toFixed(3))};
  }

  root.HookRadar = {analyze, SR};
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = e => { try { const t = performance.now(); const r = analyze(e.data.pcm, e.data.sr); r.ms = Math.round(performance.now() - t); root.postMessage({ok: true, result: r}); } catch (err) { root.postMessage({ok: false, error: String(err && err.message || err)}); } };
  }
})(typeof self !== 'undefined' ? self : globalThis);
