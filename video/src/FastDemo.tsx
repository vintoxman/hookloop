import React from 'react';
import {Freeze, interpolate, useCurrentFrame} from 'remotion';
import {Demo, SpeedCtx} from './Demo';
import fast from './fast.json';

const F: any = fast;
export const FAST_TOTAL: number = F.total;

// Plays the 72 s film on a faster clock: each scene is squeezed onto whole bars of the new music.
export const FastDemo: React.FC = () => {
  const f = useCurrentFrame();
  const g = interpolate(f, F.out, F.orig, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  let s = 0;
  while (s < F.out.length - 2 && f >= F.out[s + 1]) s++;
  const k = (F.orig[s + 1] - F.orig[s]) / (F.out[s + 1] - F.out[s]);
  return (
    <SpeedCtx.Provider value={k}>
      <Freeze frame={Math.min(Math.round(g), F.origTotal - 1)}>
        <Demo />
      </Freeze>
    </SpeedCtx.Provider>
  );
};
