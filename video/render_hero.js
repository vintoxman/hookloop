const os = require('os'), path = require('path');
const {bundle} = require('@remotion/bundler');
const {renderMedia, selectComposition} = require('@remotion/renderer');
(async () => {
  const t0 = Date.now(); const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
  for (const [id, out] of [['Hero', 'out/hero_1080.mp4'], ['HeroM', 'out/hero_m.mp4']]) {
    const composition = await selectComposition({serveUrl, id}); let last = -1;
    await renderMedia({composition, serveUrl, codec: 'h264', crf: 14, muted: true, pixelFormat: 'yuv420p', outputLocation: out + '.tmp.mp4', concurrency: Math.max(2, os.cpus().length),
      onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(id, Math.round(progress * 100) + '%', Math.round((Date.now() - t0) / 1000) + 's'); } }});
    require('fs').renameSync(out + '.tmp.mp4', out);
  }
  console.log('done', Math.round((Date.now() - t0) / 1000), 's,', os.cpus().length, 'cpus');
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
