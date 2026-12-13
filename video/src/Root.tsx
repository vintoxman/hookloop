import React from 'react';
import {Composition} from 'remotion';
import {Demo, TOTAL} from './Demo';
import {FastDemo, FAST_TOTAL} from './FastDemo';
import {Hero, HERO_TOTAL} from './Hero';
import {Demo40, DEMO_TOTAL} from './Demo40';
export const Root: React.FC = () => (
  <>
    <Composition id="Demo" component={Demo} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="Fast" component={FastDemo} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="Hero" component={Hero} durationInFrames={HERO_TOTAL} fps={24} width={1920} height={1080} />
    <Composition id="HeroM" component={Hero} durationInFrames={HERO_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="Demo40" component={Demo40} durationInFrames={DEMO_TOTAL} fps={30} width={1920} height={1080} />
  </>
);
