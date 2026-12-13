/* HOOKLOOP Studio: the hook-finding screen. A particle sphere that reacts to the pointer,
   a ring of the song's real waveform, and the analysis steps with the real numbers. */
(() => {
  'use strict';
  const css = `
.hls{position:fixed;inset:0;z-index:400;background:radial-gradient(900px 600px at 50% 42%,#1a0d14 0%,#09090b 62%);color:#f4f4f6;font-family:Inter,system-ui,sans-serif;opacity:0;transition:opacity .45s cubic-bezier(.2,.7,.2,1);overflow:hidden;cursor:crosshair}
.hls.on{opacity:1}.hls.out{opacity:0}
.hls canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.hls-top{position:absolute;top:22px;left:28px;right:28px;display:flex;justify-content:space-between;align-items:center;font:500 11px/1 'Geist Mono',ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:#a1a1aa;pointer-events:none}
.hls-top b{color:#f4f4f6;font-weight:500}
.hls-skip{pointer-events:auto;font:500 11px/1 'Geist Mono',ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:#a1a1aa;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:9px 13px;min-height:0;cursor:pointer}
.hls-skip:hover{color:#fff}
.hls-panel{position:absolute;left:50%;bottom:5vh;transform:translateX(-50%);width:min(560px,88vw);pointer-events:none}
.hls-row{display:flex;justify-content:space-between;align-items:center;font:500 11px/1 'Geist Mono',ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:#a1a1aa}
.hls-row span:first-child::before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:#ff4f5e;box-shadow:0 0 10px #ff4f5e;margin-right:8px;vertical-align:1px}
.hls-step{font:600 clamp(22px,3vw,30px)/1.15 'Inter Tight',Inter,sans-serif;letter-spacing:-.02em;margin:14px 0 6px;min-height:1.2em}
.hls-sub{font:400 13px/1.5 'Geist Mono',ui-monospace,monospace;color:#a1a1aa;min-height:1.5em}
.hls-bar{height:2px;background:rgba(255,255,255,.08);border-radius:2px;margin-top:16px;overflow:hidden}
.hls-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff4f5e,#ff8a4c,#ffc6b5);box-shadow:0 0 12px #ff4f5e}
.hls-dots{display:flex;gap:6px;margin-top:12px}
.hls-dots i{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.08);transition:background .4s}
.hls-dots i.done{background:rgba(255,198,181,.7)}.hls-dots i.now{background:#ff4f5e}
.hls-note{margin-top:12px;font:400 11px/1.4 'Geist Mono',ui-monospace,monospace;color:#71717a;letter-spacing:.04em}
.hls-hint{position:absolute;left:50%;transform:translateX(-50%);font:400 11px/1 'Geist Mono',ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:#71717a;pointer-events:none;transition:opacity .6s}
@media(prefers-reduced-motion:reduce){.hls{transition:none}}`;
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const ease = x => 1 - Math.pow(1 - x, 3);
  const STEPS = [
    {at: 0.00, t: 'Decoding the audio', s: a => a ? `${fmt(a.duration)} of audio, 22,050 samples a second` : 'Reading the file…'},
    {at: 0.15, t: 'Tracking the beat', s: a => a ? `${Math.round(a.bpm)} BPM · ${a.beats.length} beats · ${a.downbeats.length} bars` : 'Listening for onsets…'},
    {at: 0.32, t: 'Mapping the sections', s: a => a ? `${a.sections.length} sections: ${[...new Set(a.sections.map(x => (x.label || x.name || '').replace(/\s*\d+$/, '').toLowerCase()))].filter(Boolean).slice(0, 5).join(', ')}` : 'Comparing bars…'},
    {at: 0.50, t: 'Scoring every bar window', s: a => a ? `${a.novelty.length} windows for loudness, repetition and punch` : 'Scoring windows…'},
    {at: 0.70, t: 'Ranking hook candidates', s: a => a ? 'Top three at ' + a.hooks.slice(0, 3).map(h => fmt(h.start)).join(', ') : 'Ranking…'},
    {at: 0.86, t: 'Hook found', s: a => a ? `${fmt(a.hooks[0].start)}–${fmt(a.hooks[0].end)} · score ${Math.round(a.hooks[0].score)}` : '…'}
  ];

  function open(opts = {}) {
    if (!document.getElementById('hls-css')) { const st = document.createElement('style'); st.id = 'hls-css'; st.textContent = css; document.head.appendChild(st); }
    const minMs = opts.minMs ?? 10000, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let A = opts.analysis || null, done = false, skipped = false, outroT = 0, resolveFinish = null, finishWanted = false;
    const el = document.createElement('div'); el.className = 'hls'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Finding the hook');
    el.innerHTML = `<canvas></canvas>
      <div class="hls-top"><span>Hook radar · <b></b></span><button class="hls-skip" type="button">Skip ›</button></div>
      <div class="hls-hint">Move over the sphere</div>
      <div class="hls-panel" aria-live="polite"><div class="hls-row"><span>Analysing</span><span class="pc">0%</span></div>
      <div class="hls-step"></div><div class="hls-sub"></div><div class="hls-bar"><i></i></div><div class="hls-dots">${STEPS.map(() => '<i></i>').join('')}</div>
      ${opts.cached ? '<div class="hls-note">Demo song: these are the engine\'s saved results. Your own song is analysed live, in this browser.</div>' : ''}</div>`;
    el.querySelector('.hls-top b').textContent = opts.title || 'Your song';
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), stepEl = el.querySelector('.hls-step'), subEl = el.querySelector('.hls-sub'), bar = el.querySelector('.hls-bar i'), pcEl = el.querySelector('.pc'), dots = [...el.querySelectorAll('.hls-dots i')], hint = el.querySelector('.hls-hint');
    let W = 0, H = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    const N = W < 700 ? 760 : 1500, P = new Float32Array(N * 3), LON = new Float32Array(N);
    for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996323; P[i * 3] = Math.cos(th) * r; P[i * 3 + 1] = y; P[i * 3 + 2] = Math.sin(th) * r; LON[i] = (Math.atan2(P[i * 3 + 2], P[i * 3]) + Math.PI) / (2 * Math.PI); }
    let ring = null;
    const buildRing = () => { if (!A || !A.wave || ring) return; const n = 180, w = A.wave, out = new Float32Array(n); let mx = 1e-6; for (let k = 0; k < n; k++) { let m = 0; const a = Math.floor(k * w.length / n), b = Math.floor((k + 1) * w.length / n); for (let j = a; j < b; j++) m = Math.max(m, Math.abs(w[j])); out[k] = m; mx = Math.max(mx, m); } for (let k = 0; k < n; k++) out[k] /= mx; ring = out; };
    buildRing();
    const ptr = {x: -1e4, y: -1e4, on: false, sx: 0, sy: 0};
    const mv = e => { const t = e.touches ? e.touches[0] : e; ptr.x = t.clientX; ptr.y = t.clientY; ptr.on = true; };
    el.addEventListener('pointermove', mv); el.addEventListener('touchmove', mv, {passive: true}); el.addEventListener('pointerleave', () => { ptr.on = false; });
    const skip = () => { skipped = true; };
    el.querySelector('.hls-skip').addEventListener('click', skip);
    const onKey = e => { if (e.key === 'Escape') skip(); }; addEventListener('keydown', onKey);
    const t0 = performance.now(); let rotY = 0, rotX = 0.35, tiltX = 0, tiltY = 0, lastStep = -1, last = t0;
    const buckets = Array.from({length: 10}, () => []);
    const COLS = ['rgba(120,113,140,.35)', 'rgba(150,140,170,.5)', 'rgba(190,175,205,.62)', 'rgba(230,210,225,.78)', 'rgba(255,214,200,.92)', 'rgba(255,79,94,.55)', 'rgba(255,79,94,.75)', 'rgba(255,110,100,.95)', 'rgba(255,198,181,1)', 'rgba(255,255,255,1)'];
    function frame(now) {
      if (done) return;
      const dt = Math.min(50, now - last) / 16.67; last = now;
      const el_ms = now - t0; let prog = skipped ? 1 : Math.min(1, el_ms / minMs); if (!A) prog = Math.min(prog, 0.84);
      const p = ease(prog);
      // steps
      let si = 0; for (let k = 0; k < STEPS.length; k++) if (prog >= STEPS[k].at) si = k;
      if (si !== lastStep || (A && subEl.dataset.a !== '1')) { lastStep = si; stepEl.textContent = STEPS[si].t; subEl.textContent = STEPS[si].s(A); subEl.dataset.a = A ? '1' : '0'; dots.forEach((d, k) => { d.className = k < si ? 'done' : k === si ? 'now' : ''; }); }
      bar.style.width = (p * 100).toFixed(1) + '%'; pcEl.textContent = Math.round(p * 100) + '%';
      if (prog >= 1 && A && (finishWanted || skipped) && !outroT) outroT = now;
      // geometry
      const cx = W / 2, cy = H * (W < 700 ? 0.36 : 0.37), R0 = Math.min(W, H) * (W < 700 ? 0.27 : 0.18);
      const bpm = A ? A.bpm : 100, beatT = 60 / bpm, phase = ((el_ms / 1000) % beatT) / beatT, pulse = prog > 0.15 ? Math.exp(-phase / 0.12) : 0;
      let out = 0; if (outroT) { out = Math.min(1, (now - outroT) / 700); if (out >= 1) return end(); }
      const R = R0 * (1 + 0.035 * pulse) * (1 + out * 1.4) * (0.6 + 0.4 * Math.min(1, el_ms / 900));
      if (ptr.on) { tiltY += (((ptr.x - cx) / W) * 0.9 - tiltY) * 0.05; tiltX += (((ptr.y - cy) / H) * 0.9 - tiltX) * 0.05; } else { tiltY *= 0.96; tiltX *= 0.96; }
      rotY += (still ? 0 : 0.0045 * dt) + tiltY * 0.02 * dt; rotX = 0.32 + tiltX * 0.6;
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(9,9,11,0.34)'; g.fillRect(0, 0, W, H);
      // core glow
      const cg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25); cg.addColorStop(0, `rgba(255,79,94,${0.16 + 0.12 * pulse})`); cg.addColorStop(0.55, 'rgba(255,79,94,0.04)'); cg.addColorStop(1, 'rgba(255,79,94,0)'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, R * 1.25, 0, Math.PI * 2); g.fill();
      // orbit rings
      g.save(); g.translate(cx, cy); g.strokeStyle = 'rgba(255,198,181,0.16)'; g.lineWidth = 1; g.setLineDash([3, 7]);
      for (let k = 0; k < 2; k++) { g.save(); g.rotate(rotY * (k ? -0.6 : 0.8) + k * 1.2); g.scale(1, 0.28 + k * 0.1); g.beginPath(); g.arc(0, 0, R * (1.18 + k * 0.1), 0, Math.PI * 2); g.stroke(); g.restore(); }
      g.setLineDash([]); g.restore();
      // waveform ring
      buildRing();
      if (ring) {
        const n = ring.length, rr = R0 * 1.3, hs = A.hooks[0].start / A.duration, he = A.hooks[0].end / A.duration, showHook = prog >= 0.7, showSec = prog >= 0.32;
        g.lineCap = 'round';
        for (let k = 0; k < n; k++) {
          const f = k / n; if (f > p * 1.02 + 0.001) break;
          const ang = f * Math.PI * 2 - Math.PI / 2, len = 4 + ring[k] * R0 * 0.3, inHook = showHook && f >= hs && f <= he;
          g.strokeStyle = inHook ? `rgba(255,79,94,${0.75 + 0.25 * pulse})` : 'rgba(244,244,246,0.28)'; g.lineWidth = inHook ? 3 : 2;
          g.beginPath(); g.moveTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); g.lineTo(cx + Math.cos(ang) * (rr + len), cy + Math.sin(ang) * (rr + len)); g.stroke();
        }
        if (showSec) { g.strokeStyle = 'rgba(255,198,181,0.55)'; g.lineWidth = 1; A.sections.forEach(s => { const ang = (s.start / A.duration) * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(ang) * (rr - 10), cy + Math.sin(ang) * (rr - 10)); g.lineTo(cx + Math.cos(ang) * (rr - 3), cy + Math.sin(ang) * (rr - 3)); g.stroke(); }); }
        const sw = p * Math.PI * 2 - Math.PI / 2; g.strokeStyle = 'rgba(255,138,76,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + Math.cos(sw) * (rr - 16), cy + Math.sin(sw) * (rr - 16)); g.lineTo(cx + Math.cos(sw) * (rr + R0 * 0.36), cy + Math.sin(sw) * (rr + R0 * 0.36)); g.stroke();
        if (showHook) { const mid = ((hs + he) / 2) * Math.PI * 2 - Math.PI / 2, lx = cx + Math.cos(mid) * (rr + R0 * 0.48), ly = cy + Math.sin(mid) * (rr + R0 * 0.48); g.font = "500 12px 'Geist Mono', monospace"; g.textAlign = 'center'; g.fillStyle = `rgba(255,198,181,${Math.min(1, (prog - 0.7) * 6)})`; g.fillText('HOOK ' + fmt(A.hooks[0].start), lx, ly); }
      }
      // particles
      buckets.forEach(b => { b.length = 0; });
      const cyR = Math.cos(rotY), syR = Math.sin(rotY), cxR = Math.cos(rotX), sxR = Math.sin(rotX), hookOn = A && prog >= 0.7, hs = A ? A.hooks[0].start / A.duration : 0, he = A ? A.hooks[0].end / A.duration : 0;
      const near = []; const amp = ring ? Math.min(1, prog / 0.3) : 0;
      for (let i = 0; i < N; i++) {
        let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        const lon = LON[i]; let rad = 1; if (ring) rad += 0.11 * amp * ring[Math.min(ring.length - 1, Math.floor(lon * ring.length))];
        x *= rad; y *= rad; z *= rad;
        const x1 = x * cyR - z * syR, z1 = x * syR + z * cyR, y1 = y * cxR - z1 * sxR, z2 = y * sxR + z1 * cxR;
        const persp = 1 / (1.9 - z2 * 0.55); let sx = cx + x1 * R * persp * 1.6, sy = cy + y1 * R * persp * 1.6;
        const depth = Math.max(0, Math.min(0.999, (z2 / rad + 1) / 2)); let b = Math.min(4, Math.floor(depth * 5));
        if (hookOn && lon >= hs && lon <= he) b = 5 + Math.min(2, Math.floor(depth * 3));
        if (ptr.on) { const dx = sx - ptr.x, dy = sy - ptr.y, d2 = dx * dx + dy * dy; if (d2 < 12100) { const d = Math.sqrt(d2) || 1, f = (1 - d / 110); sx += dx / d * f * f * 26; sy += dy / d * f * f * 26; b = f > 0.5 ? 9 : 8; if (d < 80 && near.length < 34) near.push(sx, sy, d); } }
        buckets[b].push(sx, sy, 0.9 + depth * 1.7);
      }
      g.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 10; b++) { const arr = buckets[b]; if (!arr.length) continue; g.fillStyle = COLS[b]; for (let k = 0; k < arr.length; k += 3) { const s = arr[k + 2]; g.fillRect(arr[k] - s / 2, arr[k + 1] - s / 2, s, s); } }
      if (near.length) { g.lineWidth = 0.8; for (let k = 0; k < near.length; k += 3) { g.strokeStyle = `rgba(255,198,181,${(1 - near[k + 2] / 80) * 0.5})`; g.beginPath(); g.moveTo(ptr.x, ptr.y); g.lineTo(near[k], near[k + 1]); g.stroke(); } }
      g.globalCompositeOperation = 'source-over';
      if (out) el.style.opacity = String(1 - out);
      hint.style.top = (cy + R0 * 1.3 + R0 * 0.36 + 22) + 'px'; hint.style.opacity = ptr.on ? '0' : '1';
      requestAnimationFrame(frame);
    }
    function end() { done = true; removeEventListener('resize', size); removeEventListener('keydown', onKey); el.remove(); if (resolveFinish) resolveFinish(); }
    requestAnimationFrame(frame);
    return {
      setAnalysis(a) { A = a; buildRing(); },
      finish(a) { if (a) { A = a; buildRing(); } finishWanted = true; return new Promise(r => { resolveFinish = r; }); },
      close() { if (!done) end(); }
    };
  }
  window.HLSphere = { open, run: opts => open(opts).finish() };
})();
