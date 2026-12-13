import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {loadFont as loadTight} from '@remotion/google-fonts/InterTight';
import {loadFont as loadMono} from '@remotion/google-fonts/GeistMono';
import {loadFont as loadDoto} from '@remotion/google-fonts/Doto';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {HeroAt} from './Hero';

const {fontFamily: TIGHT} = loadTight('normal', {weights: ['500', '600'], subsets: ['latin']});
const {fontFamily: MONO} = loadMono('normal', {weights: ['500'], subsets: ['latin']});
const {fontFamily: DOTO} = loadDoto('normal', {weights: ['900'], subsets: ['latin']});
const {fontFamily: INTER} = loadInter('normal', {weights: ['400', '500'], subsets: ['latin']});

export const DEMO_TOTAL = 1200;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (f: number, a: number, b: number) => c01((f - a) / (b - a));
const ease = (x: number) => 1 - Math.pow(1 - c01(x), 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const pw = (x: number, k: [number, number][]) => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) { const [x1, y1] = k[i - 1], [x2, y2] = k[i]; if (x <= x2) return y1 + (y2 - y1) * (x - x1) / (x2 - x1); } return k[k.length - 1][1]; };
const GRAD = 'linear-gradient(100deg,#ff4f5e 0%,#ff7a59 50%,#ffb48a 100%)';
const G: React.FC<{children: React.ReactNode}> = ({children}) => <span style={{background: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'}}>{children}</span>;

const Scene: React.FC<{f: number; a: number; b: number; children: React.ReactNode; fin?: number; fout?: number}> = ({f, a, b, children, fin = 8, fout = 8}) => {
  if (f < a || f >= b) return null;
  const i = fin ? ease(seg(f, a, a + fin)) : 1, o = fout ? 1 - seg(f, b - fout, b) : 1, v = Math.min(i, o);
  return <AbsoluteFill style={{opacity: v, transform: `scale(${1.025 - 0.025 * i})`, filter: v < 0.999 ? `blur(${(1 - v) * 7}px)` : undefined}}>{children}</AbsoluteFill>;
};

const Bg: React.FC<{f: number; x?: number; y?: number}> = ({f, x = 960, y = 540}) => (
  <AbsoluteFill style={{background: '#09090b'}}>
    <AbsoluteFill style={{background: `radial-gradient(1100px 760px at ${x}px ${y}px, rgba(255,79,94,.16), rgba(255,138,76,.05) 45%, transparent 70%)`}} />
    {Array.from({length: 70}, (_, i) => { const s = Math.sin(i * 12.9898) * 43758.5453, r = s - Math.floor(s), s2 = Math.sin(i * 78.233) * 12345.678, r2 = s2 - Math.floor(s2), z = (r + r2) / 2; const yy = ((r2 - f * 0.0008 * (0.5 + z)) % 1 + 1) % 1; return <div key={i} style={{position: 'absolute', left: r * 1920, top: yy * 1080, width: 1 + z * 2, height: 1 + z * 2, background: '#ffd6c8', opacity: 0.08 + z * 0.35}} />; })}
    <AbsoluteFill style={{backgroundImage: `url(${staticFile('noise.png')})`, opacity: 0.05, mixBlendMode: 'overlay'}} />
  </AbsoluteFill>
);

const Label: React.FC<{children: React.ReactNode; op?: number}> = ({children, op = 1}) => (
  <div style={{fontFamily: MONO, fontSize: 20, letterSpacing: '0.16em', color: '#a1a1aa', display: 'flex', alignItems: 'center', gap: 12, opacity: op}}>
    <span style={{width: 9, height: 9, borderRadius: 9, background: '#ff4f5e', boxShadow: '0 0 14px #ff4f5e'}} />{children}
  </div>
);

const Caption: React.FC<{f: number; at: number; label: string; children: React.ReactNode; x: number; y: number; w?: number; size?: number}> = ({f, at, label, children, x, y, w = 700, size = 70}) => {
  const a = ease(seg(f, at, at + 14)), b = ease(seg(f, at + 5, at + 24));
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w}}>
      <div style={{transform: `translateY(${(1 - a) * 12}px)`}}><Label op={a}>{label}</Label></div>
      <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: size, lineHeight: 1.04, letterSpacing: '-0.035em', color: '#f4f4f6', marginTop: 22, opacity: b, transform: `translateY(${(1 - b) * 22}px)`, filter: b < 0.999 ? `blur(${(1 - b) * 8}px)` : undefined}}>{children}</div>
    </div>
  );
};

const Row: React.FC<{f: number; at: number; children: React.ReactNode; hot?: boolean}> = ({f, at, children, hot}) => {
  const a = ease(seg(f, at, at + 10));
  return <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontSize: 24, color: hot ? '#ffc6b5' : '#d4d4d8', opacity: a, transform: `translateX(${(1 - a) * -16}px)`, marginTop: 14}}>
    <span style={{width: 26, height: 26, borderRadius: 26, display: 'grid', placeItems: 'center', fontSize: 15, background: hot ? '#ff4f5e' : 'rgba(74,222,128,.15)', color: hot ? '#fff' : '#4ade80', border: hot ? 'none' : '1px solid rgba(74,222,128,.5)'}}>{hot ? '●' : '✓'}</span>{children}
  </div>;
};

const Chrome: React.FC<{f: number}> = ({f}) => {
  const a = seg(f, 6, 20) * (1 - seg(f, 1060, 1072));
  return <>
    <div style={{position: 'absolute', left: 64, top: 52, display: 'flex', alignItems: 'center', gap: 12, fontFamily: MONO, fontSize: 20, letterSpacing: '0.18em', color: '#f4f4f6', opacity: a}}><span style={{width: 12, height: 12, borderRadius: 12, background: '#ff4f5e', boxShadow: '0 0 16px #ff4f5e'}} />HOOKLOOP</div>
    <div style={{position: 'absolute', right: 64, top: 54, fontFamily: MONO, fontSize: 18, letterSpacing: '0.08em', color: '#71717a', opacity: a}}>hookloop-studio.higgsfield.app</div>
  </>;
};

const FACTORS = [['Inside the hook', 11], ['Format that travels', 3.5], ['Chorus or drop energy', 2.6], ['Caption asks for a response', 2.4]] as const;

export const Demo40: React.FC = () => {
  const f = useCurrentFrame();
  const heroF = f < 585 ? pw(f, [[161, 0], [291, 55], [324, 80], [340, 92], [470, 178], [500, 180], [521, 198], [545, 216], [553, 216], [573, 232], [585, 238]]) : pw(f, [[852, 268], [905, 305], [945, 345]]);
  // vote numbers move toward the room
  const mv = ease(seg(f, 637, 680));
  const votes = [{n: 11, nm: 'Friends trend', a: 80, b: 86}, {n: 3, nm: 'Lip-sync close-up', a: 80, b: 74}, {n: 1, nm: 'Dance challenge', a: 75, b: 70}];
  return (
    <AbsoluteFill style={{background: '#09090b', fontFamily: INTER}}>
      {/* S1: the claim */}
      <Scene f={f} a={0} b={161} fin={0}>
        <Bg f={f} />
        {(() => {
          const up = ease(seg(f, 110, 128)), words1 = ['Every', 'song', 'hides'], words3 = ['that', 'can', 'travel.'];
          return (
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 1 - up, transform: `translateY(${-up * 60}px) scale(${1 - up * 0.08})`, filter: up ? `blur(${up * 10}px)` : undefined}}>
              <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 86, letterSpacing: '-0.035em', color: '#f4f4f6', display: 'flex', gap: 22}}>
                {words1.map((w, i) => { const a = ease(seg(f, 8 + i * 6, 22 + i * 6)); return <span key={w} style={{opacity: a, transform: `translateY(${(1 - a) * 24}px)`, filter: a < 1 ? `blur(${(1 - a) * 8}px)` : undefined}}>{w}</span>; })}
              </div>
              {(() => { const a = ease(seg(f, 37, 52)); return <div style={{fontFamily: DOTO, fontWeight: 900, fontSize: 250, lineHeight: 1, letterSpacing: '0.02em', margin: '18px 0 6px', opacity: a, transform: `scale(${0.88 + 0.12 * a})`, filter: a < 1 ? `blur(${(1 - a) * 12}px)` : undefined}}><G>14 seconds</G></div>; })()}
              <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 86, letterSpacing: '-0.035em', color: '#f4f4f6', display: 'flex', gap: 22}}>
                {words3.map((w, i) => { const a = ease(seg(f, 70 + i * 5, 84 + i * 5)); return <span key={w} style={{opacity: a, transform: `translateY(${(1 - a) * 24}px)`, filter: a < 1 ? `blur(${(1 - a) * 8}px)` : undefined}}>{w}</span>; })}
              </div>
            </div>
          );
        })()}
        {(() => { const a = ease(seg(f, 115, 132)), b = ease(seg(f, 120, 138)); return (
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 26, fontFamily: MONO, fontSize: 92, letterSpacing: '0.2em', color: '#f4f4f6', opacity: a, transform: `scale(${0.94 + 0.06 * a})`, filter: a < 1 ? `blur(${(1 - a) * 10}px)` : undefined}}><span style={{width: 34, height: 34, borderRadius: 34, background: '#ff4f5e', boxShadow: '0 0 40px #ff4f5e'}} />HOOKLOOP</div>
            <div style={{fontFamily: TIGHT, fontWeight: 500, fontSize: 44, color: '#a1a1aa', opacity: b}}>finds them.</div>
          </div>
        ); })()}
      </Scene>

      {/* S2-S4: one continuous shot of the engine */}
      <Scene f={f} a={161} b={585} fin={8} fout={6}>
        <HeroAt f={heroF} />
        {f < 332 ? <div style={{opacity: 1 - seg(f, 318, 332)}}>
          <Caption f={f} at={166} label="01 · HOOK RADAR" x={128} y={250} w={760}>Maps the beats,<br />the sections and<br />the <G>hook</G>.</Caption>
          <div style={{position: 'absolute', left: 128, top: 560}}>
            <Row f={f} at={176}>Decoding the audio · 3:14</Row>
            <Row f={f} at={237}>100 BPM · 324 beats · 81 bars</Row>
            <Row f={f} at={256}>10 sections</Row>
            <Row f={f} at={291} hot>Hook 0:57–1:12 · score 100</Row>
          </div>
        </div> : null}
        {f >= 326 && f < 512 ? <div style={{opacity: 1 - seg(f, 498, 512)}}>
          <Caption f={f} at={330} label="02 · TWENTY CUTS" x={1130} y={190} w={680}>Twenty cuts<br />on the beat.<br /><G>Each one scored.</G></Caption>
          {(() => { const a = ease(seg(f, 462, 478)); return (
            <div style={{position: 'absolute', left: 1130, top: 560, width: 600, padding: 26, borderRadius: 20, background: 'rgba(17,17,20,.92)', border: '1px solid rgba(255,255,255,.1)', opacity: a, transform: `translateY(${(1 - a) * 24}px)`, boxShadow: '0 30px 80px -30px rgba(0,0,0,.8)'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 30, color: '#f4f4f6'}}>Dance challenge</div>
                <div style={{fontFamily: DOTO, fontWeight: 900, fontSize: 52, color: '#4ade80'}}>75%</div>
              </div>
              <div style={{fontFamily: MONO, fontSize: 15, letterSpacing: '0.12em', color: '#71717a', margin: '4px 0 14px'}}>WHY THIS SCORE</div>
              {FACTORS.map(([t, v], i) => { const g = ease(seg(f, 468 + i * 4, 486 + i * 4)); return (
                <div key={t} style={{display: 'grid', gridTemplateColumns: '1fr 150px', alignItems: 'center', gap: 14, marginTop: 10, fontSize: 22, color: '#d4d4d8'}}>
                  <span>+ {t}</span><div style={{height: 9, borderRadius: 9, background: 'rgba(255,255,255,.08)'}}><div style={{height: '100%', width: `${(v / 11) * 100 * g}%`, borderRadius: 9, background: '#4ade80'}} /></div>
                </div>); })}
            </div>); })()}
        </div> : null}
        {f >= 505 ? <Caption f={f} at={507} label="03 · SWIPE" x={128} y={300} w={760}>Swipe right<br />on the <G>keepers</G>.</Caption> : null}
      </Scene>

      {/* S5: the room votes */}
      <Scene f={f} a={585} b={706}>
        <Bg f={f} x={1400} y={540} />
        <Caption f={f} at={589} label="04 · ROOM VOTE" x={128} y={250} w={760}>The room votes<br />from their phones.</Caption>
        {(() => { const a = ease(seg(f, 637, 652)); return <div style={{position: 'absolute', left: 128, top: 520, fontFamily: TIGHT, fontWeight: 600, fontSize: 70, letterSpacing: '-0.035em', opacity: a, transform: `translateY(${(1 - a) * 20}px)`}}><G>Scores move live.</G></div>; })()}
        {(() => { const a = ease(seg(f, 590, 610)); return (
          <div style={{position: 'absolute', left: 990, top: 150 + (1 - a) * 40, width: 380, height: 780, borderRadius: 54, background: '#0b0b0e', border: '2px solid rgba(255,255,255,.16)', boxShadow: '0 50px 120px -40px rgba(255,79,94,.45)', opacity: a, padding: '64px 22px 22px'}}>
            <div style={{position: 'absolute', top: 18, left: '50%', marginLeft: -55, width: 110, height: 28, borderRadius: 20, background: '#000'}} />
            <div style={{fontFamily: MONO, fontSize: 14, letterSpacing: '0.16em', color: '#a1a1aa'}}>● HOOKLOOP</div>
            <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 30, lineHeight: 1.1, color: '#f4f4f6', margin: '16px 0 18px'}}>Which one would you post?</div>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8}}>
              {votes.map((v, i) => { const on = i === 0 && f >= 613; return (
                <div key={v.n} style={{position: 'relative', aspectRatio: '9/16', borderRadius: 12, overflow: 'hidden', border: on ? '3px solid #ff4f5e' : '1px solid rgba(255,255,255,.14)'}}>
                  <Img src={staticFile(`s${v.n}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                  <div style={{position: 'absolute', top: 6, left: 6, width: 24, height: 24, borderRadius: 24, background: on ? '#ff4f5e' : 'rgba(0,0,0,.6)', color: '#fff', fontFamily: MONO, fontSize: 13, display: 'grid', placeItems: 'center'}}>{i + 1}</div>
                </div>); })}
            </div>
            {f >= 610 ? (() => { const r = seg(f, 610, 630); return <div style={{position: 'absolute', left: 22 + 54 - 70 * r, top: 196 + 96 - 70 * r, width: 140 * r, height: 140 * r, borderRadius: 999, border: '3px solid rgba(255,198,181,.9)', opacity: 1 - r}} />; })() : null}
            {(() => { const t = ease(seg(f, 618, 630)); return <div style={{marginTop: 18, padding: '14px 16px', borderRadius: 14, background: '#141418', fontSize: 17, fontWeight: 500, color: '#f4f4f6', opacity: t}}><span style={{color: '#4ade80'}}>✓ </span>Voted for Friends trend</div>; })()}
          </div>); })()}
        {(() => { const a = ease(seg(f, 600, 618)); return (
          <div style={{position: 'absolute', left: 1420, top: 300, width: 440, padding: 26, borderRadius: 20, background: 'rgba(17,17,20,.92)', border: '1px solid rgba(255,255,255,.1)', opacity: a, transform: `translateY(${(1 - a) * 24}px)`}}>
            <Label>ROOM VOTE · LIVE</Label>
            {votes.map((v, i) => { const val = Math.round(lerp(v.a, v.b, mv)); return (
              <div key={v.n} style={{marginTop: 22}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                  <span style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 23, color: '#f4f4f6'}}>{v.nm}{i === 0 && f >= 668 ? <span style={{marginLeft: 10, fontFamily: MONO, fontSize: 12, color: '#09090b', background: '#4ade80', borderRadius: 6, padding: '3px 7px', opacity: seg(f, 668, 676)}}>LEADING</span> : null}</span>
                  <span style={{fontFamily: DOTO, fontWeight: 900, fontSize: 38, color: i === 0 ? '#ff6b5e' : '#ffc6b5'}}>{val}%</span>
                </div>
                <div style={{height: 9, borderRadius: 9, background: 'rgba(255,255,255,.08)', marginTop: 8}}><div style={{height: '100%', width: `${val}%`, borderRadius: 9, background: i === 0 ? GRAD : 'rgba(255,198,181,.55)'}} /></div>
              </div>); })}
          </div>); })()}
      </Scene>

      {/* S6: Clip finder */}
      <Scene f={f} a={706} b={852}>
        <Bg f={f} x={1350} y={520} />
        <Caption f={f} at={710} label="05 · CLIP FINDER" x={128} y={250} w={640}>Got the<br />music video?</Caption>
        {(() => { const a = ease(seg(f, 793, 810)); return <div style={{position: 'absolute', left: 128, top: 470, width: 640, opacity: a, transform: `translateY(${(1 - a) * 20}px)`}}>
          <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 70, letterSpacing: '-0.035em', lineHeight: 1.04}}><G>Six best moments,</G><br /><span style={{color: '#f4f4f6'}}>ranked.</span></div>
          <div style={{fontFamily: INTER, fontSize: 26, color: '#a1a1aa', marginTop: 22, lineHeight: 1.4}}>Cut on whole bars, captioned, exported as vertical MP4. Runs in the browser.</div>
        </div>; })()}
        {(() => { const a = ease(seg(f, 712, 732)), z = lerp(1, 1.06, seg(f, 720, 852)); return (
          <div style={{position: 'absolute', left: 860, top: 210 + (1 - a) * 40, width: 980, borderRadius: 18, overflow: 'hidden', border: '1px solid rgba(255,255,255,.12)', background: '#0d0d10', opacity: a, boxShadow: '0 50px 140px -40px rgba(255,79,94,.45)'}}>
            <div style={{height: 44, display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', borderBottom: '1px solid rgba(255,255,255,.08)'}}>
              {[0, 1, 2].map(k => <span key={k} style={{width: 11, height: 11, borderRadius: 11, background: 'rgba(255,255,255,.16)'}} />)}
              <span style={{marginLeft: 16, fontFamily: MONO, fontSize: 15, color: '#71717a'}}>hookloop-studio.higgsfield.app/clips</span>
            </div>
            <div style={{width: 980, height: 517, overflow: 'hidden'}}><Img src={staticFile('clips.jpg')} style={{width: 980, height: 517, objectFit: 'cover', transform: `scale(${z})`, transformOrigin: '50% 10%'}} /></div>
          </div>); })()}
      </Scene>

      {/* S7a: post everywhere */}
      <Scene f={f} a={852} b={945}>
        <HeroAt f={heroF} />
        <Caption f={f} at={856} label="06 · POST EVERYWHERE" x={1150} y={270} w={660}>One tap.<br /><G>Eight networks.</G></Caption>
        {(() => { const a = ease(seg(f, 905, 918)); return <div style={{position: 'absolute', left: 1150, top: 520, fontFamily: MONO, fontSize: 18, letterSpacing: '0.12em', color: '#ffc6b5', border: '1px solid rgba(255,198,181,.4)', borderRadius: 999, padding: '12px 18px', opacity: a}}>PREVIEW · ACCOUNTS CONNECT AT LAUNCH</div>; })()}
      </Scene>

      {/* S7b: the engine learns */}
      <Scene f={f} a={945} b={1069}>
        <Bg f={f} x={1360} y={540} />
        <Caption f={f} at={949} label="07 · LEARNS" x={128} y={300} w={740}>Every result teaches the engine <G>what travels next.</G></Caption>
        {(() => {
          const cx = 1360, cy = 540, R = 300, a = ease(seg(f, 950, 975)), rot = f * 1.6;
          const nodes = [['Predict', '9 factors'], ['Swipe', 'team taste'], ['Room vote', 'live'], ['Post', '8 networks'], ['Measure', 'views, shares'], ['Update', 'new weights']];
          const active = Math.floor(seg(f, 960, 1060) * 6.99);
          return (
            <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: a}}>
              <defs><radialGradient id="cg"><stop offset="0" stopColor="#ff4f5e" stopOpacity=".5" /><stop offset="1" stopColor="#ff4f5e" stopOpacity="0" /></radialGradient></defs>
              <circle cx={cx} cy={cy} r={170} fill="url(#cg)" />
              <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth={2} />
              <circle cx={cx} cy={cy} r={R} fill="none" stroke="#ff4f5e" strokeWidth={4} strokeDasharray={`70 ${2 * Math.PI * R - 70}`} strokeLinecap="round" transform={`rotate(${rot - 90} ${cx} ${cy})`} />
              <text x={cx} y={cy - 6} textAnchor="middle" fill="#f4f4f6" style={{fontFamily: MONO, fontSize: 30, letterSpacing: '0.18em'}}>HOOKLOOP</text>
              <text x={cx} y={cy + 32} textAnchor="middle" fill="#a1a1aa" style={{fontFamily: INTER, fontSize: 20}}>9 factors · 1 number</text>
              {nodes.map(([t, s], k) => { const ang = -Math.PI / 2 + k * Math.PI / 3, x = cx + R * Math.cos(ang), y = cy + R * Math.sin(ang), on = k === active; return (
                <g key={t}>
                  <circle cx={x} cy={y} r={74} fill="#121216" stroke={on ? '#ff4f5e' : 'rgba(255,255,255,.22)'} strokeWidth={on ? 3.5 : 2} />
                  {on ? <circle cx={x} cy={y} r={84} fill="none" stroke="rgba(255,79,94,.35)" strokeWidth={8} /> : null}
                  <text x={x} y={y - 2} textAnchor="middle" fill="#f4f4f6" style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 22}}>{t}</text>
                  <text x={x} y={y + 24} textAnchor="middle" fill="#a1a1aa" style={{fontFamily: INTER, fontSize: 15}}>{s}</text>
                </g>); })}
            </svg>
          );
        })()}
      </Scene>

      {/* S8: end card */}
      <Scene f={f} a={1069} b={1200} fout={0}>
        <AbsoluteFill style={{background: '#09090b'}} />
        <AbsoluteFill style={{background: 'radial-gradient(1200px 700px at 50% 120%, rgba(255,79,94,.4), rgba(255,138,76,.12) 45%, transparent 70%)'}} />
        <AbsoluteFill style={{backgroundImage: `url(${staticFile('noise.png')})`, opacity: 0.05, mixBlendMode: 'overlay'}} />
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
          {(() => { const a = ease(seg(f, 1069, 1086)); return <div style={{display: 'flex', alignItems: 'center', gap: 18, fontFamily: MONO, fontSize: 40, letterSpacing: '0.22em', color: '#f4f4f6', opacity: a, transform: `scale(${0.95 + 0.05 * a})`}}><span style={{width: 18, height: 18, borderRadius: 18, background: '#ff4f5e', boxShadow: `0 0 ${24 + 16 * Math.sin(f * 0.2)}px #ff4f5e`}} />HOOKLOOP</div>; })()}
          {(() => { const a = ease(seg(f, 1101, 1118)); return <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 128, letterSpacing: '-0.045em', lineHeight: 1, color: '#f4f4f6', marginTop: 46, opacity: a, transform: `translateY(${(1 - a) * 26}px)`, filter: a < 1 ? `blur(${(1 - a) * 10}px)` : undefined}}>Find the hook.</div>; })()}
          {(() => { const a = ease(seg(f, 1136, 1153)); return <div style={{fontFamily: TIGHT, fontWeight: 600, fontSize: 128, letterSpacing: '-0.045em', lineHeight: 1.06, marginTop: 6, opacity: a, transform: `translateY(${(1 - a) * 26}px)`, filter: a < 1 ? `blur(${(1 - a) * 10}px)` : undefined}}><G>Let the room decide.</G></div>; })()}
          {(() => { const a = ease(seg(f, 1156, 1172)); return <div style={{fontFamily: MONO, fontSize: 22, letterSpacing: '0.1em', color: '#a1a1aa', marginTop: 54, opacity: a}}>hookloop-studio.higgsfield.app · HACKSTAGE 2026</div>; })()}
        </div>
      </Scene>
      <Chrome f={f} />
    </AbsoluteFill>
  );
};
