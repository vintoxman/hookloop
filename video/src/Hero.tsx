import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadTight} from '@remotion/google-fonts/InterTight';
import {loadFont as loadMono} from '@remotion/google-fonts/GeistMono';
import D from './herodata.json';

const {fontFamily: TIGHT} = loadTight('normal', {weights: ['600'], subsets: ['latin']});
const {fontFamily: MONO} = loadMono('normal', {weights: ['500'], subsets: ['latin']});
export const HERO_TOTAL = 360;

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (f: number, a: number, b: number) => c01((f - a) / (b - a));
const ease = (x: number) => 1 - Math.pow(1 - c01(x), 3);
const eio = (x: number) => { x = c01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const scoreCol = (p: number) => (p >= 65 ? '#4ade80' : p >= 45 ? '#ffc6b5' : '#ff4f5e');
const NETS = ['TikTok', 'Instagram Reels', 'YouTube Shorts', 'Facebook Reels', 'X', 'Threads', 'Snapchat Spotlight', 'Pinterest'];
const POOL = D.pool;
const DECK = [1, 8, 11]; // top card first: post, skip, winner
const BOARD = [{n: 11, w: 1}, {n: 3, w: 0.72}, {n: 1, w: 0.55}];

type L = {W: number; H: number; RX: number; LX: number; CY: number; R: number; gw: number; gs: number; cols: number; rows: number; dw: number; pw: number; portrait: boolean};
const layout = (W: number, H: number): L => {
  const portrait = H > W;
  return portrait
    ? {W, H, RX: W / 2, LX: W / 2, CY: H * 0.29, R: 270, gw: 132, gs: 1.155, cols: 5, rows: 4, dw: 330, pw: 250, portrait}
    : {W, H, RX: W * 0.69, LX: W * 0.3, CY: H * 0.5, R: 290, gw: 120, gs: 1.13, cols: 5, rows: 4, dw: 296, pw: 236, portrait};
};

// sphere and arms are drawn on canvas, deterministic per frame
const Field: React.FC<{f: number; l: L}> = ({f, l}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const pts = useMemo(() => {
    const N = 1500, P = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996323; P[i * 4] = Math.cos(th) * r; P[i * 4 + 1] = y; P[i * 4 + 2] = Math.sin(th) * r; P[i * 4 + 3] = (Math.atan2(P[i * 4 + 2], P[i * 4]) + Math.PI) / (2 * Math.PI); }
    return P;
  }, []);
  const dust = useMemo(() => Array.from({length: 90}, (_, i) => { const s = Math.sin(i * 12.9898) * 43758.5453; const r = s - Math.floor(s); const s2 = Math.sin(i * 78.233) * 12345.678; const r2 = s2 - Math.floor(s2); return {x: r, y: r2, z: (r + r2) / 2}; }), []);
  useLayoutEffect(() => {
    const cv = ref.current!; const g = cv.getContext('2d')!; const {W, H} = l;
    g.clearRect(0, 0, W, H);
    // dust
    g.fillStyle = '#ffd6c8';
    dust.forEach(p => { const y = ((p.y - f * 0.0007 * (0.5 + p.z)) % 1 + 1) % 1; g.globalAlpha = 0.08 + p.z * 0.35; const s = 1 + p.z * 1.6; g.fillRect(p.x * W, y * H, s, s); });
    g.globalAlpha = 1;
    // sphere (chapter 1, leaves during chapter 2)
    const leave = ease(seg(f, 92, 122));
    if (leave < 1) {
      const cx = l.portrait ? l.RX : lerp(l.RX, l.LX, leave), cy = l.CY, op = 1 - leave;
      const R = l.R * (0.82 + 0.18 * ease(seg(f, 0, 30))) * (1 - 0.7 * leave);
      const per = 14.4, ph = (f % per) / per, pulse = Math.exp(-ph / 0.12);
      const prog = ease(seg(f, 4, 70)), hookA = seg(f, 50, 60);
      const glow = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5); glow.addColorStop(0, `rgba(255,79,94,${(0.2 + 0.1 * pulse) * op})`); glow.addColorStop(1, 'rgba(255,79,94,0)'); g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.5, 0, 7); g.fill();
      // ring
      const rr = R * 1.32, n = D.ring.length; g.lineCap = 'round';
      for (let k = 0; k < n; k++) {
        const fr = k / n; if (fr > prog) break;
        const ang = fr * Math.PI * 2 - Math.PI / 2, len = 5 + D.ring[k] * R * 0.3, inHook = fr >= D.hs && fr <= D.he;
        g.strokeStyle = inHook && hookA > 0 ? `rgba(255,79,94,${(0.35 + 0.65 * hookA) * op})` : `rgba(244,244,246,${0.3 * op})`; g.lineWidth = inHook && hookA > 0 ? 3.5 : 2.2;
        g.beginPath(); g.moveTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); g.lineTo(cx + Math.cos(ang) * (rr + len), cy + Math.sin(ang) * (rr + len)); g.stroke();
      }
      g.strokeStyle = `rgba(255,198,181,${0.5 * op})`; g.lineWidth = 1.2; D.secs.forEach(s => { const a = s * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * (rr - 12), cy + Math.sin(a) * (rr - 12)); g.lineTo(cx + Math.cos(a) * (rr - 3), cy + Math.sin(a) * (rr - 3)); g.stroke(); });
      if (hookA > 0) { const mid = ((D.hs + D.he) / 2) * Math.PI * 2 - Math.PI / 2; g.font = `500 ${Math.round(R * 0.085)}px "${MONO}", monospace`; g.textAlign = 'center'; g.fillStyle = `rgba(255,198,181,${hookA * op})`; g.fillText('HOOK 0:57', cx + Math.cos(mid) * (rr + R * 0.5), cy + Math.sin(mid) * (rr + R * 0.5)); }
      // particles
      const rotY = f * 0.02, rotX = 0.34, cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotX), sX = Math.sin(rotX), amp = ease(seg(f, 6, 40));
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 1500; i++) {
        const lon = pts[i * 4 + 3], rad = 1 + 0.11 * amp * D.ring[Math.min(n - 1, Math.floor(lon * n))];
        const x = pts[i * 4] * rad, y = pts[i * 4 + 1] * rad, z = pts[i * 4 + 2] * rad;
        const x1 = x * cY - z * sY, z1 = x * sY + z * cY, y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
        const pp = 1 / (1.9 - z2 * 0.55), sx = cx + x1 * R * pp * 1.6 * (1 + 0.035 * pulse), sy = cy + y1 * R * pp * 1.6 * (1 + 0.035 * pulse);
        const depth = c01((z2 / rad + 1) / 2), hot = hookA > 0 && lon >= D.hs && lon <= D.he;
        g.fillStyle = hot ? `rgba(255,${90 + depth * 60},${95 + depth * 40},${(0.5 + depth * 0.5) * op})` : `rgba(${200 + depth * 55},${190 + depth * 30},${205 + depth * 10},${(0.25 + depth * 0.7) * op})`;
        const s = 1.4 + depth * 2.4; g.fillRect(sx - s / 2, sy - s / 2, s, s);
      }
      g.globalCompositeOperation = 'source-over';
    }
    // arms (chapter 4)
    const armT = seg(f, 286, 318);
    if (armT > 0) {
      const C = postCenter(l), arms = armTargets(l);
      arms.forEach((t, i) => {
        const startT = seg(f, 286 + i * 2.2, 306 + i * 2.2); if (startT <= 0) return;
        const sx = C.x + (t.x < C.x ? -l.pw / 2 : l.pw / 2) * 0.92, sy = C.y + (t.y - C.y) * 0.35, ex = t.x + (t.x < C.x ? 96 : -96), ey = t.y;
        const mx = (sx + ex) / 2, my = (sy + ey) / 2 + Math.sin(f * 0.08 + i) * 14;
        const steps = 40, upto = Math.floor(steps * ease(startT));
        const grad = g.createLinearGradient(sx, sy, ex, ey); grad.addColorStop(0, '#ff4f5e'); grad.addColorStop(1, '#ffc6b5');
        g.strokeStyle = grad; g.lineWidth = 2.4; g.shadowColor = 'rgba(255,79,94,0.8)'; g.shadowBlur = 12; g.beginPath();
        for (let k = 0; k <= upto; k++) { const u = k / steps, x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex, y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * (my + (i % 2 ? 30 : -30)) + u * u * ey; if (k === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke(); g.shadowBlur = 0;
        const pk = seg(f, 300 + i * 3, 322 + i * 3);
        if (pk > 0 && pk < 1) { const u = eio(pk), x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex, y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * (my + (i % 2 ? 30 : -30)) + u * u * ey; g.fillStyle = '#fff'; g.shadowColor = '#ff4f5e'; g.shadowBlur = 18; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.shadowBlur = 0; }
      });
    }
  }, [f, l, pts, dust]);
  return <canvas ref={ref} width={l.W} height={l.H} style={{position: 'absolute', inset: 0}} />;
};

const postCenter = (l: L) => (l.portrait ? {x: l.W / 2, y: l.H * 0.3} : {x: l.W * 0.29, y: l.H * 0.5});
const armTargets = (l: L) => {
  const C = postCenter(l);
  const left = l.portrait ? 150 : C.x - 360, right = l.portrait ? l.W - 150 : C.x + 360, ys = l.portrait ? [C.y - 330, C.y - 110, C.y + 110, C.y + 330] : [C.y - 330, C.y - 110, C.y + 110, C.y + 330];
  return NETS.map((_, i) => ({x: i < 4 ? left : right, y: ys[i % 4]}));
};

const Card: React.FC<{n: number; x: number; y: number; w: number; rot?: number; op: number; glow?: number; stamp?: {t: string; a: number; c: string}; z?: number}> = ({n, x, y, w, rot = 0, op, glow = 0, stamp, z = 1}) => {
  if (op <= 0.001 || w < 4) return null;
  const p = POOL[n - 1], h = w * 16 / 9, fs = Math.max(9, w * 0.085);
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: w * 0.09, overflow: 'hidden', opacity: op, transform: `rotate(${rot}deg)`, zIndex: z,
      border: `${Math.max(1, w * 0.008)}px solid rgba(255,255,255,${0.16 + glow * 0.4})`, boxShadow: `0 ${w * 0.12}px ${w * 0.35}px -${w * 0.1}px rgba(0,0,0,.8), 0 0 ${glow * w * 0.3}px rgba(255,79,94,${glow * 0.9})`, background: '#000'}}>
      <Img src={staticFile(`s${n}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      <div style={{position: 'absolute', inset: 'auto 0 0 0', height: '38%', background: 'linear-gradient(transparent, rgba(0,0,0,.78))'}} />
      <div style={{position: 'absolute', top: w * 0.05, left: w * 0.05, fontFamily: MONO, fontSize: fs * 0.62, color: '#fff', background: 'rgba(0,0,0,.65)', padding: `${fs * 0.18}px ${fs * 0.3}px`, borderRadius: fs * 0.2}}>AI</div>
      <div style={{position: 'absolute', top: w * 0.05, right: w * 0.05, fontFamily: MONO, fontSize: fs, color: scoreCol(p.p), background: 'rgba(9,9,11,.82)', border: '1px solid rgba(255,255,255,.2)', padding: `${fs * 0.22}px ${fs * 0.34}px`, borderRadius: fs * 0.35}}>{p.p}%</div>
      <div style={{position: 'absolute', left: w * 0.07, bottom: w * 0.06, right: w * 0.07, fontFamily: TIGHT, fontWeight: 600, fontSize: fs * 1.05, color: '#fff', lineHeight: 1.1}}>{p.fmt}</div>
      {stamp && stamp.a > 0 ? <div style={{position: 'absolute', top: w * 0.18, left: stamp.t === 'POST' ? w * 0.08 : undefined, right: stamp.t === 'SKIP' ? w * 0.08 : undefined, transform: `rotate(${stamp.t === 'POST' ? -14 : 14}deg)`, fontFamily: TIGHT, fontWeight: 600, fontSize: w * 0.13, color: stamp.c, border: `${w * 0.012}px solid ${stamp.c}`, borderRadius: w * 0.04, padding: `0 ${w * 0.04}px`, opacity: stamp.a}}>{stamp.t}</div> : null}
    </div>
  );
};

export const Hero: React.FC = () => <HeroAt f={useCurrentFrame()} />;
export const HeroAt: React.FC<{f: number}> = ({f}) => {
  const {width: W, height: H} = useVideoConfig();
  const l = useMemo(() => layout(W, H), [W, H]);
  // glow anchor follows the action
  const ax = l.portrait ? l.RX : f < 95 ? l.RX : f < 185 ? lerp(l.RX, l.LX, eio(seg(f, 92, 122))) : f < 275 ? lerp(l.LX, l.RX, eio(seg(f, 180, 200))) : lerp(l.RX, l.LX, eio(seg(f, 270, 292)));
  const cards: React.ReactNode[] = [];
  const sphereX = l.portrait ? l.RX : lerp(l.RX, l.LX, ease(seg(f, 92, 122)));
  const gx = l.portrait ? l.W / 2 : l.LX, gy = l.portrait ? l.CY + 30 : l.CY, stepX = l.gw * l.gs, stepY = l.gw * 16 / 9 * 1.09;
  const deckX = l.portrait ? l.W / 2 : l.RX - 70, deckY = l.portrait ? l.H * 0.29 : l.CY;
  POOL.forEach((p, i) => {
    const col = i % l.cols, row = Math.floor(i / l.cols);
    const gxi = gx + (col - (l.cols - 1) / 2) * stepX + (row % 2 ? stepX * 0.12 : 0), gyi = gy + (row - (l.rows - 1) / 2) * stepY;
    const enter = 98 + i * 2.1, t = ease(seg(f, enter, enter + 20));
    let x = lerp(sphereX, gxi, t), y = lerp(l.CY, gyi, t), w = lerp(14, l.gw, t), op = t, rot = (1 - t) * (i % 2 ? 30 : -30), glow = 0, z = 1;
    let stamp: {t: string; a: number; c: string} | undefined;
    const drift = Math.sin((f + i * 9) * 0.05) * 3; y += drift * t;
    const finalist = BOARD.some(b => b.n === p.n);
    if (f >= 150 && f < 200 && finalist) glow = seg(f, 150, 162) * (1 - seg(f, 186, 200));
    const k = DECK.indexOf(p.n);
    const g2 = eio(seg(f, 180, 198));
    if (f >= 180) {
      if (k >= 0) {
        // into the deck; lower cards sit behind
        const depth = k - (f >= 214 ? 1 : 0) - (f >= 230 ? 1 : 0);
        const dScale = 1 - Math.max(0, depth) * 0.05, dOff = Math.max(0, depth) * 16;
        x = lerp(gxi, deckX, g2); y = lerp(gyi, deckY + dOff, g2); w = lerp(l.gw, l.dw * dScale, g2); op = 1; z = 10 - k; rot = 0;
        if (f >= 198 && depth > 0) { y = deckY + dOff; w = l.dw * dScale; }
        if (k === 0) { const s = ease(seg(f, 198, 216)); x = deckX + s * 560; rot = s * 22; op = 1 - seg(f, 208, 216); stamp = {t: 'POST', a: seg(f, 199, 205), c: '#4ade80'}; }
        if (k === 1) { const s = ease(seg(f, 216, 232)); if (f >= 216) { x = deckX - s * 560; rot = -s * 22; op = 1 - seg(f, 226, 232); stamp = {t: 'SKIP', a: seg(f, 217, 223), c: '#ff4f5e'}; } }
        if (k === 2) {
          glow = seg(f, 252, 262);
          if (f >= 268) { const m = eio(seg(f, 268, 292)), C = postCenter(l); x = lerp(deckX, C.x, m); y = lerp(deckY, C.y, m); w = lerp(l.dw, l.pw, m); glow = 1 - 0.4 * m; }
          if (f >= 292) { const C = postCenter(l); x = C.x; y = C.y + Math.sin(f * 0.06) * 4; w = l.pw; glow = 0.6; }
        }
      } else { op = (1 - g2) * t; w = l.gw * (1 - 0.35 * g2); x = lerp(gxi, deckX, g2 * 0.4); y = lerp(gyi, deckY, g2 * 0.4); }
    }
    cards.push(<Card key={p.n} n={p.n} x={x} y={y} w={w} rot={rot} op={op} glow={glow} stamp={stamp} z={z} />);
  });
  // room vote board (chapter 3)
  const bIn = ease(seg(f, 232, 246)), bOut = seg(f, 268, 282), bOp = bIn * (1 - bOut);
  const bx = l.portrait ? l.W / 2 - 300 : l.RX + 130, by = l.portrait ? l.H * 0.465 : l.CY - 150;
  const C = postCenter(l), arms = armTargets(l);
  return (
    <AbsoluteFill style={{background: '#09090b', overflow: 'hidden'}}>
      <AbsoluteFill style={{background: `radial-gradient(${l.portrait ? 900 : 1100}px ${l.portrait ? 900 : 760}px at ${ax}px ${l.portrait ? l.H * 0.3 : l.CY}px, rgba(255,79,94,.16), rgba(255,138,76,.05) 45%, transparent 70%)`}} />
      <Field f={f} l={l} />
      {cards}
      {bOp > 0 ? (
        <div style={{position: 'absolute', left: bx, top: by, width: l.portrait ? 600 : 400, padding: 22, borderRadius: 18, background: 'rgba(17,17,20,.9)', border: '1px solid rgba(255,255,255,.1)', opacity: bOp, transform: `translateY(${(1 - bIn) * 20}px)`, boxShadow: '0 30px 80px -30px rgba(0,0,0,.8)'}}>
          <div style={{fontFamily: MONO, fontSize: 14, letterSpacing: 2.4, color: '#a1a1aa', marginBottom: 18}}><span style={{color: '#ff4f5e'}}>●</span> ROOM VOTE · LIVE</div>
          {BOARD.map((b, i) => {
            const p = POOL[b.n - 1], grow = ease(seg(f, 238 + i * 3, 262));
            return (
              <div key={b.n} style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: i ? 14 : 0}}>
                <div style={{width: 40, height: 71, borderRadius: 8, overflow: 'hidden', flex: 'none'}}><Img src={staticFile(`s${b.n}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>
                <div style={{flex: 1}}>
                  <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 19, color: '#f4f4f6', marginBottom: 8}}>{p.fmt}{i === 0 && f >= 256 ? <span style={{marginLeft: 10, fontFamily: MONO, fontSize: 12, color: '#09090b', background: '#4ade80', borderRadius: 6, padding: '3px 7px', opacity: seg(f, 256, 262)}}>WINNER</span> : null}</div>
                  <div style={{height: 8, borderRadius: 8, background: 'rgba(255,255,255,.08)'}}><div style={{height: '100%', width: `${grow * b.w * 100}%`, borderRadius: 8, background: i === 0 ? 'linear-gradient(90deg,#ff4f5e,#ff8a4c)' : 'rgba(255,198,181,.6)'}} /></div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
      {NETS.map((nm, i) => {
        const a = ease(seg(f, 300 + i * 2.2, 314 + i * 2.2)); if (a <= 0) return null;
        const t = arms[i], ready = seg(f, 318 + i * 3, 326 + i * 3), left = t.x < C.x;
        return (
          <div key={nm} style={{position: 'absolute', left: left ? t.x - 100 : t.x - 96, top: t.y - 30, width: 196, padding: '12px 14px', borderRadius: 14, background: 'rgba(17,17,20,.92)', border: `1px solid ${ready > 0.5 ? 'rgba(74,222,128,.6)' : 'rgba(255,255,255,.14)'}`, opacity: a, transform: `translateX(${(1 - a) * (left ? -20 : 20)}px)`, boxShadow: ready > 0.5 ? '0 0 24px rgba(74,222,128,.18)' : 'none'}}>
            <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 18, color: '#f4f4f6', whiteSpace: 'nowrap'}}>{nm}</div>
            <div style={{fontFamily: MONO, fontSize: 11, letterSpacing: 1.6, marginTop: 6, color: ready > 0.5 ? '#4ade80' : '#a1a1aa'}}>● {ready > 0.5 ? 'READY · PREVIEW' : 'QUEUED'}</div>
          </div>
        );
      })}
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('noise.png')})`, opacity: 0.05, mixBlendMode: 'overlay'}} />
    </AbsoluteFill>
  );
};
