import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadUnbounded} from '@remotion/google-fonts/Unbounded';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import data from './data.json';

const {fontFamily: DISPLAY} = loadUnbounded('normal', {weights: ['600', '700'], subsets: ['latin']});
const {fontFamily: BODY} = loadInter('normal', {weights: ['400', '600', '700', '800'], subsets: ['latin']});
const D: any = data;
const C = {bg: '#140c1b', panel: 'rgba(30,21,41,.78)', ink: '#f7f3ff', mute: '#b3a7c6', line: 'rgba(255,255,255,.12)', acc: '#ff4f5e', blush: '#ffc6b5', ok: '#5fd39a'};
const FPS = 30;
const fr = (t: number) => Math.round(t * FPS);
const DOWNS: number[] = D.downs.map(fr);
const BEATS: number[] = D.beats.map(fr);
export const TOTAL = Math.round(D.total * FPS);
export const SpeedCtx = React.createContext(1);
const SC = [0, 4, 8, 14, 18, 22, 26].map((i) => DOWNS[i]).concat([TOTAL]);
const CL = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const lastOf = (arr: number[], f: number) => { let x = -1e9; for (const a of arr) { if (a <= f) x = a; else break; } return x; };
const pulse = (arr: number[], f: number, k = 6) => { const l = lastOf(arr, f); return l < -1e8 ? 0 : Math.exp(-(f - l) / k); };
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const winById = (id: string) => D.windows.find((w: any) => w.id === id);

const Words: React.FC<{text: string; start: number; size: number; color?: string; accent?: string[]; font?: string; weight?: number; stagger?: number; style?: React.CSSProperties}> = ({text, start, size, color = C.ink, accent = [], font = DISPLAY, weight = 700, stagger = 3, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', columnGap: size * 0.28, fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.06, color, ...style}}>
      {text.split(' ').map((w, i) => {
        const s = spring({frame: f - start - i * stagger, fps, config: {damping: 15, stiffness: 170, mass: 0.6}});
        const o = interpolate(f - start - i * stagger, [0, 6], [0, 1], CL);
        return (
          <span key={i} style={{display: 'inline-block', opacity: o, transform: `translateY(${(1 - s) * size * 0.55}px)`, filter: `blur(${Math.max(0, 1 - s) * 8}px)`, color: accent.includes(w.replace(/[.,:?]/g, '')) ? C.acc : color}}>{w}</span>
        );
      })}
    </div>
  );
};

const Scene: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [dur - 9, dur], [1, 0], CL);
  const s = interpolate(f, [dur - 9, dur], [1, 0.965], CL);
  const b = interpolate(f, [dur - 9, dur], [0, 12], CL);
  return <AbsoluteFill style={{opacity: o, transform: `scale(${s})`, filter: b > 0.05 ? `blur(${b}px)` : undefined}}>{children}</AbsoluteFill>;
};

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const p = pulse(DOWNS, f, 9);
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', width: 1500, height: 1500, left: 820 + Math.sin(t * 0.21) * 170, top: -620 + Math.cos(t * 0.17) * 130, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,79,94,${0.32 + 0.16 * p}) 0%, rgba(255,79,94,0) 62%)`}} />
      <div style={{position: 'absolute', width: 1300, height: 1300, left: -520 + Math.cos(t * 0.13) * 150, top: 260 + Math.sin(t * 0.19) * 110, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,198,181,.14) 0%, rgba(255,198,181,0) 60%)'}} />
      <div style={{position: 'absolute', left: -200, right: -200, bottom: -260, height: 620, transform: 'perspective(900px) rotateX(68deg)', transformOrigin: 'bottom', backgroundImage: 'linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)', backgroundSize: '80px 80px', backgroundPosition: `0 ${(f * 2) % 80}px`, maskImage: 'linear-gradient(transparent, black 70%)', WebkitMaskImage: 'linear-gradient(transparent, black 70%)'}} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('noise.png')})`, backgroundPosition: `${(f * 37) % 512}px ${(f * 53) % 512}px`, opacity: 0.05, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

const Mark: React.FC = () => {
  const f = useCurrentFrame();
  const p = pulse(DOWNS, f, 7);
  const show = f > SC[1] - 10 && f < SC[6];
  return (
    <div style={{position: 'absolute', right: 120, top: 92, display: 'flex', alignItems: 'center', gap: 12, fontFamily: DISPLAY, fontWeight: 700, fontSize: 24, color: C.ink, opacity: show ? 0.9 : 0}}>
      <span style={{width: 16, height: 16, borderRadius: 8, background: C.acc, transform: `scale(${1 + 0.6 * p})`, boxShadow: `0 0 ${10 + 30 * p}px ${C.acc}`}} />HOOKLOOP
    </div>
  );
};

const Head: React.FC<{n: string; label: string; line: string; accent?: string[]; at?: number; size?: number}> = ({n, label, line, accent = [], at = 0, size = 60}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - at, fps, config: {damping: 200}});
  return (
    <div style={{position: 'absolute', left: 120, top: 84, right: 480}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: BODY, fontWeight: 700, fontSize: 24, color: C.blush, opacity: s, transform: `translateX(${(1 - s) * -30}px)`}}>
        <span style={{fontFamily: DISPLAY, color: C.acc}}>{n}</span><span style={{width: 40, height: 2, background: C.acc}} />{label}
      </div>
      <div style={{marginTop: 16}}><Words text={line} start={at + 4} size={size} accent={accent} /></div>
    </div>
  );
};

const Phone: React.FC<{src: string; w: number; startFrom?: number; rate?: number; badge?: string; style?: React.CSSProperties; children?: React.ReactNode}> = ({src, w, startFrom = 0, rate = 1, badge, style, children}) => {
  const h = Math.round((w * 16) / 9);
  const k = React.useContext(SpeedCtx);
  return (
    <div style={{position: 'absolute', width: w, ...style}}>
      <div style={{position: 'relative', width: w, height: h, borderRadius: w * 0.13, overflow: 'hidden', border: '2px solid rgba(255,255,255,.18)', boxShadow: '0 30px 80px rgba(0,0,0,.55)', background: '#000'}}>
        <OffthreadVideo src={staticFile(src)} muted startFrom={startFrom} playbackRate={rate / k} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        {badge ? <div style={{position: 'absolute', top: 10, left: 10, background: C.acc, color: '#fff', fontFamily: BODY, fontWeight: 700, fontSize: Math.max(12, w * 0.07), padding: '3px 8px', borderRadius: 6}}>{badge}</div> : null}
      </div>
      {children}
    </div>
  );
};

const Glass: React.FC<{style?: React.CSSProperties; children?: React.ReactNode}> = ({style, children}) => (
  <div style={{position: 'absolute', background: C.panel, border: `1px solid ${C.line}`, borderRadius: 28, boxShadow: '0 40px 120px rgba(0,0,0,.45)', backdropFilter: 'blur(14px)', ...style}}>{children}</div>
);

/* 1 · the problem */
const S1: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const b = (k: number) => DOWNS[k] - SC[0];
  const lines = [
    {t: '600 songs a year.', src: 'Global Records, 2025 (Profit.ro)', acc: ['600']},
    {t: '60 million clips used them.', src: 'TikTok and Reels, 2025 (Profit.ro)', acc: ['60', 'million']},
    {t: 'Which 14 seconds travel?', src: '', acc: ['14', 'seconds']},
  ];
  const cur = f < b(1) ? 0 : f < b(2) ? 1 : f < b(3) ? 2 : 3;
  const wave: number[] = D.wave;
  const p = pulse(DOWNS, f, 8);
  return (
    <Scene dur={dur}>
      <svg width={1920} height={1080} style={{position: 'absolute', opacity: 0.22}}>
        {wave.filter((_, i) => i % 3 === 0).map((v, i) => { const x = ((i * 5 - f * 4) % 2000 + 2000) % 2000 - 40; const h = 30 + v * 260 * (1 + 0.25 * p); return <rect key={i} x={x} y={540 - h / 2} width={2.4} height={h} rx={1.2} fill={C.acc} />; })}
      </svg>
      {cur < 3 ? (
        <Sequence from={b(cur)} layout="none">
          <div style={{position: 'absolute', left: 140, top: 380, right: 140}}>
            <Words text={lines[cur].t} start={0} size={128} accent={lines[cur].acc} stagger={4} />
            {lines[cur].src ? <div style={{marginTop: 28, fontFamily: BODY, fontSize: 24, color: C.mute, opacity: interpolate(f - b(cur), [10, 20], [0, 1], CL)}}>{lines[cur].src}</div> : null}
          </div>
        </Sequence>
      ) : (
        <Sequence from={b(3)} layout="none"><Logo big /></Sequence>
      )}
    </Scene>
  );
};

const Logo: React.FC<{big?: boolean}> = ({big}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f, fps, config: {damping: 11, stiffness: 160}});
  const sub = 'Finds the hook. Cuts the videos. Lets the room decide.';
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: big ? 34 : 20, transform: `scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.4)}}>
        <span style={{width: big ? 64 : 40, height: big ? 64 : 40, borderRadius: '50%', background: C.acc, boxShadow: `0 0 0 ${big ? 14 : 9}px rgba(255,79,94,.25), 0 0 80px ${C.acc}`}} />
        <span style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: big ? 190 : 120, letterSpacing: 4, color: C.ink}}>HOOKLOOP</span>
      </div>
      <div style={{marginTop: 34}}><Words text={sub} start={10} size={40} font={BODY} weight={600} color={C.blush} stagger={2} /></div>
    </AbsoluteFill>
  );
};

/* 2 · hook radar */
const S2: React.FC<{dur: number; from: number}> = ({dur, from}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const W = 1640, H = 300, X0 = 140, Y0 = 330;
  const dur0: number = D.duration;
  const X = (t: number) => (t / dur0) * W;
  const reveal = interpolate(f, [6, 46], [0, W], CL);
  const hooks: any[] = D.hooks;
  const seq = [hooks[2], hooks[1], hooks[0]];
  const stops = [70, 125, 180];
  let hx = X(seq[0].start), hw = X(seq[0].end) - X(seq[0].start), sc = 0, ci = 0;
  for (let k = 0; k < 3; k++) if (f >= stops[k]) ci = k;
  const mv = spring({frame: f - stops[ci], fps, config: {damping: 18, stiffness: 120}});
  const prev = seq[Math.max(0, ci - 1)];
  hx = interpolate(mv, [0, 1], [X(prev.start), X(seq[ci].start)]);
  hw = interpolate(mv, [0, 1], [X(prev.end) - X(prev.start), X(seq[ci].end) - X(seq[ci].start)]);
  sc = interpolate(f - stops[ci], [0, 30], [ci ? seq[ci - 1].score : 0, seq[ci].score], CL);
  const locked = f >= stops[2] + 24;
  const showB = f >= stops[0] - 6;
  const p = pulse(DOWNS, from + f, 7);
  const chips = [`${Math.round(D.bpm)} BPM`, `${D.sections.length} sections`, `${D.songPhrases.length} sung phrases`, `${D.windows.length} cuttable parts`];
  return (
    <Scene dur={dur}>
      <Head n="01" label="Hook radar" line="Tempo, bars, sections and every sung phrase, mapped in one second." accent={['every', 'sung', 'phrase']} size={54} />
      <Glass style={{left: X0 - 30, top: Y0 - 50, width: W + 60, height: H + 260}} />
      <svg width={W} height={H + 170} style={{position: 'absolute', left: X0, top: Y0}}>
        <defs><clipPath id="rv"><rect x={0} y={0} width={reveal} height={H + 170} /></clipPath></defs>
        <g clipPath="url(#rv)">
          {D.sections.map((s: any, i: number) => (
            <g key={i}>
              <rect x={X(s.start)} y={20} width={X(s.end) - X(s.start)} height={H - 40} fill={s.name === 'Chorus' ? 'rgba(255,79,94,.16)' : i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'} />
              {X(s.end) - X(s.start) > 60 ? <text x={X(s.start) + 8} y={42} fill={s.name === 'Chorus' ? C.acc : C.mute} fontFamily={BODY} fontWeight={700} fontSize={17}>{s.name}</text> : null}
            </g>
          ))}
          {(D.wave as number[]).map((v, i) => { const t = (i / D.wave.length) * dur0; const inH = locked && t >= hooks[0].start && t <= hooks[0].end; const h = Math.max(2, v * (H - 70) * 0.92); return <rect key={i} x={(i / D.wave.length) * W} y={H / 2 + 10 - h / 2} width={1.1} height={h} fill={inH ? C.acc : 'rgba(247,243,255,.6)'} />; })}
          {(D.songPhrases as any[]).map((q, i) => <rect key={i} x={X(q.s)} y={H - 18} width={Math.max(2, X(q.e) - X(q.s))} height={4} rx={2} fill={C.ok} />)}
          {D.windows.map((w: any, i: number) => { const o = interpolate(f, [200 + i * 4, 212 + i * 4], [0, 1], CL); return (
            <g key={w.id} opacity={o}>
              <rect x={X(w.start)} y={H + 18 + (i % 2) * 34} width={X(w.end) - X(w.start)} height={28} rx={9} fill={w.kind === 'chorus' ? 'rgba(255,79,94,.6)' : w.kind === 'drop' ? 'rgba(255,198,181,.6)' : 'rgba(179,167,198,.35)'} />
              <text x={X(w.start) + 9} y={H + 37 + (i % 2) * 34} fill="#fff" fontFamily={BODY} fontWeight={700} fontSize={15}>{w.name}</text>
            </g>); })}
        </g>
        {showB ? (
          <g>
            <rect x={hx} y={14} width={hw} height={H - 28} rx={10} fill={locked ? 'rgba(255,79,94,.12)' : 'rgba(255,255,255,.05)'} stroke={locked ? C.acc : C.blush} strokeWidth={locked ? 4 + 3 * p : 2} />
            <text x={hx + 10} y={H - 30} fill={locked ? C.acc : C.blush} fontFamily={DISPLAY} fontWeight={700} fontSize={22}>{sc.toFixed(1)}</text>
          </g>
        ) : null}
      </svg>
      {locked ? (
        <Sequence from={stops[2] + 24} layout="none">
          <Callout x={X0 + hx + hw + 26} y={Y0 + 40} lines={[`Hook ${mmss(hooks[0].start)} to ${mmss(hooks[0].end)}`, `${hooks[0].bars} bars · score ${Math.round(hooks[0].score)}`, `loudness ${Math.round(hooks[0].loudness)} · repetition ${Math.round(hooks[0].repetition)}`]} />
        </Sequence>
      ) : null}
      <div style={{position: 'absolute', left: X0, top: Y0 + H + 200, display: 'flex', gap: 14}}>
        {chips.map((c, i) => { const s = spring({frame: f - 40 - i * 6, fps, config: {damping: 200}}); return <div key={i} style={{fontFamily: BODY, fontWeight: 700, fontSize: 22, color: C.ink, padding: '10px 18px', borderRadius: 999, border: `1px solid ${C.line}`, background: 'rgba(255,255,255,.05)', opacity: s, transform: `translateY(${(1 - s) * 20}px)`}}>{c}</div>; })}
      </div>
    </Scene>
  );
};

const Callout: React.FC<{x: number; y: number; lines: string[]}> = ({x, y, lines}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f, fps, config: {damping: 14, stiffness: 170}});
  return (
    <div style={{position: 'absolute', left: Math.min(x, 1480), top: y, background: C.acc, color: '#fff', borderRadius: 18, padding: '16px 20px', fontFamily: BODY, fontWeight: 700, fontSize: 22, lineHeight: 1.35, transform: `scale(${0.7 + 0.3 * s})`, transformOrigin: 'left top', opacity: s, boxShadow: '0 20px 60px rgba(255,79,94,.45)'}}>
      {lines.map((l, i) => <div key={i} style={i === 0 ? {fontFamily: DISPLAY, fontSize: 24} : undefined}>{l}</div>)}
    </div>
  );
};

/* 3 · the wall on the chorus drop */
const S3: React.FC<{dur: number; from: number}> = ({dur, from}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const w = 170, gap = 24, n = 9, left = (1920 - (n * w + (n - 1) * gap)) / 2;
  const flash = interpolate(f, [0, 10], [0.55, 0], CL);
  const pb = pulse(BEATS, from + f, 4);
  return (
    <Scene dur={dur}>
      <Head n="02" label="Variant factory" line="Nine cuts. Eight parts of the song. Every cut on the beat." accent={['Eight', 'parts', 'beat.']} size={54} at={6} />
      <div style={{position: 'absolute', inset: 0, perspective: 1800}}>
        {D.variants.map((v: any, i: number) => {
          const s = spring({frame: f - 2 - i * 3, fps, config: {damping: 14, stiffness: 120, mass: 0.8}});
          const k = i - 4;
          const win = winById(v.win);
          return (
            <Phone key={i} src={`v${i + 1}.mp4`} w={w} style={{left: left + i * (w + gap), top: 350 + k * k * 4 + (1 - s) * 520, opacity: Math.min(1, s * 1.3), transform: `rotateY(${-k * 3}deg) rotateX(${(1 - s) * 50}deg) scale(${1 + 0.035 * pb})`}}>
              <div style={{marginTop: 14, fontFamily: BODY, color: C.ink, opacity: interpolate(f, [30 + i * 3, 42 + i * 3], [0, 1], CL)}}>
                <div style={{fontWeight: 700, fontSize: 17, lineHeight: 1.2}}>{v.format}</div>
                <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 15, fontWeight: 600}}><span style={{color: C.blush}}>{win ? win.name : ''}</span><span style={{fontFamily: DISPLAY, color: C.acc}}>{v.fit}</span></div>
              </div>
            </Phone>
          );
        })}
      </div>
      <Sequence from={DOWNS[11] - SC[2]} layout="none">
        <Pills y={930} items={['Text hook on top', 'Punch-in on every downbeat', 'AI label on every frame', 'Slowed + reverb gets slowed audio']} />
      </Sequence>
      <AbsoluteFill style={{background: '#fff', opacity: flash, mixBlendMode: 'screen'}} />
    </Scene>
  );
};

const Pills: React.FC<{y: number; items: string[]}> = ({y, items}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', gap: 14}}>
      {items.map((t, i) => { const s = spring({frame: f - i * 5, fps, config: {damping: 200}}); return <div key={i} style={{fontFamily: BODY, fontWeight: 700, fontSize: 22, color: '#fff', background: i === 2 ? C.acc : 'rgba(255,255,255,.08)', border: `1px solid ${C.line}`, borderRadius: 999, padding: '10px 20px', opacity: s, transform: `translateY(${(1 - s) * 24}px)`}}>{t}</div>; })}
    </div>
  );
};

/* 4 · switch the section, lyrics on the voice */
const S4: React.FC<{dur: number; from: number}> = ({dur, from}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const wins = D.windows as any[];
  const order = ['drop', 'bridge', 'final', 'intro'];
  const barF = (k: number) => DOWNS[14 + k] - SC[3];
  const bi = f < barF(1) ? 0 : f < barF(2) ? 1 : f < barF(3) ? 2 : 3;
  const active = order[bi];
  const sets = [[4, 1, 6, 3, 9], [8, 5, 2, 7, 4], [6, 3, 1, 9, 2], [5, 7, 8, 4, 6]];
  const w = 220, gap = 34, left = (1920 - (5 * w + 4 * gap)) / 2;
  const pb = pulse(BEATS, from + f, 4);
  const t0 = SC[3] / FPS, t1 = SC[4] / FPS;
  const ons: number[] = (D.phrases as any[]).flatMap((q) => q.on).filter((t: number) => t >= t0 && t < t1).map((t: number) => fr(t) - SC[3]);
  const words = 'paste the official lines and every word lands on her voice'.split(' ');
  const wt = words.map((_, i) => (ons.length >= words.length ? ons[Math.floor((i * ons.length) / words.length)] : 30 + i * 18));
  return (
    <Scene dur={dur}>
      <Head n="03" label="Any part of the song" line="Switch the section. All nine re-cut live." accent={['re-cut', 'live.']} size={54} />
      <div style={{position: 'absolute', left: 120, top: 300, display: 'flex', gap: 10}}>
        {wins.map((x, i) => { const on = x.id === active; const s = spring({frame: f - i * 3, fps, config: {damping: 200}}); return <div key={x.id} style={{fontFamily: BODY, fontWeight: 700, fontSize: 21, padding: '10px 18px', borderRadius: 999, border: `1px solid ${on ? C.acc : C.line}`, background: on ? C.acc : 'rgba(255,255,255,.05)', color: on ? '#fff' : C.mute, opacity: s, transform: `translateY(${(1 - s) * 16}px) scale(${on ? 1 + 0.06 * pulse(DOWNS, from + f, 8) : 1})`}}>{x.name} <span style={{fontFamily: DISPLAY, fontSize: 15, color: on ? '#fff' : C.ink}}>{mmss(x.start)}</span></div>; })}
      </div>
      {sets[bi].map((vi, j) => (
        <Sequence key={`${bi}-${j}`} from={barF(bi)} durationInFrames={(bi < 3 ? barF(bi + 1) : dur) - barF(bi)} layout="none">
          <Phone src={`v${vi}.mp4`} w={w} startFrom={30 + j * 20} style={{left: left + j * (w + gap), top: 390, transform: `scale(${1 + 0.03 * pb})`}} />
        </Sequence>
      ))}
      <Glass style={{left: 360, right: 360, top: 790, height: 186, padding: '24px 34px'}}>
        <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 20, color: C.blush}}>Lyrics land on her voice · 70 sung phrases mapped from the vocal track</div>
        <div style={{marginTop: 14, fontFamily: DISPLAY, fontWeight: 700, fontSize: 33, display: 'flex', flexWrap: 'wrap', columnGap: 13, lineHeight: 1.25}}>
          {words.map((x, i) => <span key={i} style={{color: f >= wt[i] ? C.acc : 'rgba(247,243,255,.45)', transform: `translateY(${f >= wt[i] && f < wt[i] + 4 ? -4 : 0}px)`, display: 'inline-block'}}>{x}</span>)}
        </div>
      </Glass>
    </Scene>
  );
};

/* 5 · the room votes, Gen 2 breeds */
const S5: React.FC<{dur: number; from: number}> = ({dur, from}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rows = [['Crowd moment', 14, 95], ['Dance challenge', 11, 92], ['Lip-sync close-up', 9, 92], ['Official video · Chorus', 7, 92], ['Outfit transition', 6, 87], ['Duet prompt', 4, 90]];
  const mx = 14;
  const tap = 52;
  const gen = DOWNS[20] - SC[4];
  const ps = spring({frame: f, fps, config: {damping: 200}});
  const total = Math.round(interpolate(f, [tap, tap + 90], [0, 51], CL));
  return (
    <Scene dur={dur}>
      <Head n="04" label="The loop" line="Phones vote. Gen 2 breeds from the winner." accent={['vote.', 'Gen', '2']} size={54} />
      <div style={{position: 'absolute', left: 150, top: 300, width: 330, height: 600, borderRadius: 46, border: '3px solid rgba(255,255,255,.2)', background: '#140c1b', overflow: 'hidden', boxShadow: '0 40px 120px rgba(0,0,0,.6)', opacity: ps, transform: `translateY(${(1 - ps) * 60}px) rotate(-4deg)`}}>
        <div style={{padding: '30px 22px 0', fontFamily: DISPLAY, fontWeight: 700, fontSize: 22, color: C.ink}}>Which one would you post?</div>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: 18}}>
          {Array.from({length: 12}).map((_, i) => (
            <div key={i} style={{position: 'relative', aspectRatio: '9 / 16', borderRadius: 10, overflow: 'hidden', background: '#271c35', outline: f >= tap && i === 5 ? `3px solid ${C.acc}` : 'none'}}>
              {i < 9 ? <Img src={staticFile(`s${i + 1}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : <div style={{position: 'absolute', top: 5, right: 5, background: C.acc, color: '#fff', fontSize: 9, fontWeight: 700, fontFamily: BODY, padding: '1px 4px', borderRadius: 4}}>Official</div>}
            </div>
          ))}
        </div>
        {f >= tap + 6 ? <div style={{margin: '0 18px', padding: '12px 14px', borderRadius: 12, background: '#1e1529', fontFamily: BODY, fontWeight: 700, fontSize: 16, color: C.ink, opacity: interpolate(f, [tap + 6, tap + 14], [0, 1], CL)}}><span style={{color: C.ok}}>✓ </span>Voted for Crowd moment</div> : null}
      </div>
      {f > tap - 22 && f < tap + 16 ? <div style={{position: 'absolute', left: interpolate(f, [tap - 22, tap], [520, 392], CL), top: interpolate(f, [tap - 22, tap], [760, 486], CL), width: 38, height: 38, borderRadius: 19, background: 'rgba(255,255,255,.85)', boxShadow: `0 0 0 ${f >= tap ? (f - tap) * 3 : 0}px rgba(255,79,94,${f >= tap ? 0.5 - (f - tap) * 0.03 : 0})`}} /> : null}
      <Glass style={{left: 590, top: 300, width: 640, height: 600, padding: '28px 32px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, color: C.ink}}>Signals</div>
          <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 20, color: C.mute}}><span style={{fontFamily: DISPLAY, color: C.acc, fontSize: 34}}>{total}</span> phone votes · demo round</div>
        </div>
        <div style={{marginTop: 26, display: 'grid', gap: 18}}>
          {rows.map(([name, votes, fit], i) => { const g = interpolate(f, [tap + i * 6, tap + 70 + i * 6], [0, 1], CL); const comb = Math.round(100 * (0.6 * ((votes as number) * g) / mx + 0.4 * (fit as number) / 100)); return (
            <div key={i}>
              <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontWeight: 700, fontSize: 21, color: i === 0 && g > 0.9 ? C.ink : C.mute}}><span>{name as string}</span><span style={{fontFamily: DISPLAY}}>{comb}</span></div>
              <div style={{marginTop: 8, height: 14, borderRadius: 7, background: 'rgba(255,255,255,.08)', overflow: 'hidden'}}><div style={{width: `${comb}%`, height: '100%', borderRadius: 7, background: i === 0 ? C.acc : C.blush, boxShadow: i === 0 ? `0 0 24px ${C.acc}` : undefined}} /></div>
            </div>); })}
        </div>
        <div style={{marginTop: 22, fontFamily: BODY, fontSize: 18, color: C.mute}}>Combined score: votes 60%, fit 40%</div>
      </Glass>
      <Sequence from={gen} layout="none">
        <Gen2 from={from + gen} />
      </Sequence>
    </Scene>
  );
};

const Gen2: React.FC<{from: number}> = ({from}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const items = [['Faster cut', 'v6.mp4', 1.15, 0], ['Mash with #1', 'v1.mp4', 1, 40], ['Moved to the drop', 'v4.mp4', 1, 20]] as const;
  const beat = lastOf(BEATS, from + f);
  const mashSrc = Math.floor((beat - from) / 15) % 2 === 0 ? 'v6.mp4' : 'v1.mp4';
  return (
    <>
      <div style={{position: 'absolute', left: 1290, top: 300, fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, color: C.ink, opacity: interpolate(f, [0, 10], [0, 1], CL)}}>Gen 2</div>
      {items.map(([name, src, rate, sf], i) => { const s = spring({frame: f - 6 - i * 5, fps, config: {damping: 13, stiffness: 150}}); return (
        <Phone key={i} src={i === 1 ? mashSrc : src} w={150} rate={rate} startFrom={sf} style={{left: 1290 + i * 166, top: 360, opacity: Math.min(1, s * 1.3), transform: `translateY(${(1 - s) * 80}px) scale(${0.8 + 0.2 * s})`}}>
          <div style={{marginTop: 12, fontFamily: BODY, fontWeight: 700, fontSize: 17, color: C.ink, lineHeight: 1.2}}>{name}</div>
        </Phone>); })}
    </>
  );
};

/* 6 · campaign */
const S6: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const days = ['Gen 1: post 9 cuts', 'Measure sound uses', 'Brief top creators', 'Gen 2: 3 re-edits', 'Measure', 'Creators remake', 'Measure', 'Gen 3: localise', 'Measure by market', 'Boost top post', 'Measure', 'Artist reply video', 'Measure', 'Report to the label'];
  const tone = (t: string) => (t.startsWith('Gen 1') ? C.blush : t.startsWith('Gen 2') ? C.acc : t.startsWith('Gen 3') || t.startsWith('Artist') ? C.ok : 'rgba(255,255,255,.18)');
  const kpis = [[54, '', 'AI credits for 9 cuts'], [10, ' s', 'to cut one variant'], [5400, '', 'labelled variants a year'], [154, '$', 'one creator video, average']] as const;
  const shift = interpolate(f, [0, dur], [40, -260], CL);
  return (
    <Scene dur={dur}>
      <Head n="05" label="Campaign" line="A two-week plan, judged by one number: sound uses." accent={['sound', 'uses.']} size={54} />
      <div style={{position: 'absolute', left: 120, top: 330, display: 'flex', gap: 14, transform: `translateX(${shift}px)`}}>
        {days.map((d, i) => { const s = spring({frame: f - i * 2, fps, config: {damping: 200}}); return (
          <div key={i} style={{width: 150, height: 200, borderRadius: 20, background: C.panel, border: `1px solid ${C.line}`, padding: 16, opacity: s, transform: `translateY(${(1 - s) * 40}px)`}}>
            <div style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 20, color: C.ink}}>Day {i + 1}</div>
            <div style={{marginTop: 14, padding: '8px 10px', borderRadius: 10, background: tone(d), color: d.startsWith('Gen') || d.startsWith('Artist') ? '#140c1b' : C.mute, fontFamily: BODY, fontWeight: 700, fontSize: 16, lineHeight: 1.25}}>{d}</div>
          </div>); })}
      </div>
      <div style={{position: 'absolute', left: 120, right: 120, top: 600, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 22}}>
        {kpis.map(([v, unit, l], i) => { const s = spring({frame: f - 20 - i * 6, fps, config: {damping: 200}}); const n = Math.round(interpolate(f, [20 + i * 6, 70 + i * 6], [0, v], CL)); const txt = unit === '$' ? `$${n}` : `${n.toLocaleString('en-US')}${unit}`; return (
          <div key={i} style={{background: C.panel, border: `1px solid ${C.line}`, borderRadius: 24, padding: '26px 28px', opacity: s, transform: `translateY(${(1 - s) * 30}px)`}}>
            <div style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 66, color: i === 2 ? C.acc : C.ink}}>{txt}</div>
            <div style={{marginTop: 8, fontFamily: BODY, fontWeight: 600, fontSize: 22, color: C.mute}}>{l}</div>
          </div>); })}
      </div>
      <div style={{position: 'absolute', left: 120, top: 862, fontFamily: BODY, fontSize: 19, color: C.mute}}>600 releases a year (Global Records, 2025, Profit.ro) · creator fee: Collabstr data via Digital Applied</div>
    </Scene>
  );
};

/* 7 · responsible by design, end card */
const S7: React.FC<{dur: number; from: number}> = ({dur, from}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const endAt = DOWNS[27] + Math.round((DOWNS[28] - DOWNS[27]) / 2) - SC[6];
  const badges = ['AI label on every frame', "Official clips through YouTube's player", 'Nothing posts without approval'];
  const fadeOut = interpolate(f, [dur - 24, dur], [1, 0], CL);
  return (
    <AbsoluteFill style={{opacity: fadeOut}}>
      {f < endAt ? (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 22, opacity: interpolate(f, [endAt - 8, endAt], [1, 0], CL)}}>
          {badges.map((b, i) => { const s = spring({frame: f - i * 8, fps, config: {damping: 14, stiffness: 160}}); return <div key={i} style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: i === 0 ? C.acc : C.ink, opacity: s, transform: `translateY(${(1 - s) * 40}px)`}}>{b}</div>; })}
        </AbsoluteFill>
      ) : (
        <Sequence from={endAt} layout="none">
          <EndCard from={from + endAt} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{from: number}> = ({from}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - 14, fps, config: {damping: 200}});
  const p = pulse(DOWNS, from + f, 8);
  return (
    <AbsoluteFill>
      <Logo big />
      <div style={{position: 'absolute', left: 0, right: 0, top: 760, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, opacity: s, transform: `translateY(${(1 - s) * 30}px)`}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 34, color: '#fff', background: C.acc, borderRadius: 999, padding: '14px 30px', boxShadow: `0 0 ${20 + 40 * p}px rgba(255,79,94,.7)`}}>hookloop-studio.higgsfield.app</div>
        <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 24, color: C.mute}}>Built in 24 hours at HACKSTAGE 2026, Bucharest · Song: INNA, Nirvana (Global Records), used within the event</div>
      </div>
    </AbsoluteFill>
  );
};

const Flash: React.FC = () => {
  const f = useCurrentFrame();
  const p = SC.slice(1, 7).reduce((m, s) => Math.max(m, f >= s && f < s + 14 ? Math.exp(-(f - s) / 4) : 0), 0);
  return <AbsoluteFill style={{pointerEvents: 'none', boxShadow: `inset 0 0 ${200 * p}px rgba(255,79,94,${0.5 * p})`}} />;
};

export const Demo: React.FC = () => {
  const len = (i: number) => SC[i + 1] - SC[i];
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <Background />
      <Audio src={staticFile('music.mp3')} />
      <Sequence from={SC[0]} durationInFrames={len(0)}><S1 dur={len(0)} /></Sequence>
      <Sequence from={SC[1]} durationInFrames={len(1)}><S2 dur={len(1)} from={SC[1]} /></Sequence>
      <Sequence from={SC[2]} durationInFrames={len(2)}><S3 dur={len(2)} from={SC[2]} /></Sequence>
      <Sequence from={SC[3]} durationInFrames={len(3)}><S4 dur={len(3)} from={SC[3]} /></Sequence>
      <Sequence from={SC[4]} durationInFrames={len(4)}><S5 dur={len(4)} from={SC[4]} /></Sequence>
      <Sequence from={SC[5]} durationInFrames={len(5)}><S6 dur={len(5)} /></Sequence>
      <Sequence from={SC[6]} durationInFrames={len(6)}><S7 dur={len(6)} from={SC[6]} /></Sequence>
      <Mark />
      <Flash />
    </AbsoluteFill>
  );
};
