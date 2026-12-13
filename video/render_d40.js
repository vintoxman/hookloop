const os = require('os'), path = require('path');
const {bundle} = require('@remotion/bundler');
const {renderMedia, selectComposition} = require('@remotion/renderer');
(async () => {
  const t0 = Date.now(); const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
  const composition = await selectComposition({serveUrl, id: 'Demo40'}); let last = -1;
  await renderMedia({composition, serveUrl, codec: 'h264', crf: 16, muted: true, pixelFormat: 'yuv420p', outputLocation: 'out/d40_video.tmp.mp4', concurrency: Math.max(2, os.cpus().length),
    onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(Math.round(progress * 100) + '%', Math.round((Date.now() - t0) / 1000) + 's'); } }});
  require('fs').renameSync('out/d40_video.tmp.mp4', 'out/d40_video.mp4');
  console.log('done', Math.round((Date.now() - t0) / 1000), 's,', os.cpus().length, 'cpus');
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
