# HOOKLOOP

**Find the hook. Let the room decide.**
An AI studio for record labels: it finds the hook in a song, cuts twenty short vertical videos on the beat, scores each one for virality with its reasons, lets the team swipe and the room vote, and prepares the winner for eight short-video networks.

Built in 24 hours at HACKSTAGE 2026 (Global Records Group, Bucharest).

## Links

| What | Where |
|---|---|
| Live prototype | https://hookloop-studio.higgsfield.app |
| 40-second narrated demo (1080p) | https://d2ol7oe51mr4n9.cloudfront.net/user_38M6wr4oppoz0KUfTo3ipoiKzti/b09e91f1-91b3-4bba-8a3f-1166cbd7323e.mp4 |
| Studio | https://hookloop-studio.higgsfield.app/studio/ |
| Swipe, vote, post | https://hookloop-studio.higgsfield.app/swipe/ |
| Clip finder | https://hookloop-studio.higgsfield.app/clips/ |
| How the engine learns | https://hookloop-studio.higgsfield.app/learn/ |
| Post everywhere (preview) | https://hookloop-studio.higgsfield.app/post/ |

## Try it in three minutes

1. **Studio** → press **Find the hook**. A 10-second analysis screen shows the real numbers (100 BPM, 324 beats, 10 sections) and lights the hook at 0:57–1:12. Esc skips it.
2. **Hook radar → Variants → Loop**: nine AI cuts on the beat of the part of the song that suits each; scan the QR code with a phone and vote; **Gen 2** re-cuts the winner.
3. **Swipe**: 20 AI cuts, each with a virality score and the reasons. Swipe right on the keepers, send the finalists to the room vote by QR, and watch the scores move as votes arrive.
4. **Post**: one tap sends the winner to eight networks, each with its own caption and slot. *Preview only: nothing is posted.*
5. **Clip finder**: drop a music video (MP4) and get six ranked vertical clips in about 15 seconds, exported as MP4, all in the browser. No file? Paste a YouTube link.
6. **Analyse your own song** (studio, first screen) runs the same analysis on any audio file, in the browser.

## What is in this folder

- `app/` — the web app. React 19 + TanStack Start on Cloudflare Workers, D1 for live votes.
  - `src/routes/index.tsx` landing page · `src/routes/api/vote.ts`, `votes.ts` live voting API
  - `public/studio/` studio (`index.html`), song analysis worker (`hookradar.js`), hook-finding sphere (`sphere.js`), campaign and 20-cut pool data
  - `public/swipe/`, `public/learn/`, `public/post/`, `public/clips/`, `public/vote.html`
  - `public/assets/hl-ui.css`, `hl-ui.js` shared design system, navigation and motion
- `engine/` — Python: song analysis, beat-accurate cutting and captions (ffmpeg, libass), virality engine v2 (`build_pool.py`).
- `video/` — Remotion sources for the 1080p hero film (`Hero.tsx`) and the 40-second demo (`Demo40.tsx`).

Generated media (the MP4 cuts, audio windows, hero film) is not included to keep the archive small: it is served by the live site and can be rebuilt with `engine/build_pool.py render` and the Remotion scripts.

Run the app: `cd app && bun install && bun run dev` (Cloudflare D1 binding `DB` for votes; see `wrangler.jsonc` and `migrations/`).

## AI and media used

- Higgsfield: `gpt_image_2_6` (20 stills), `grok_video_v15_lite` (20 clips and one 15-second film), ElevenLabs voices through `text2speech_v2` (Kaia, Ainsley). **138.15 credits in total.**
- Sound effects in the demo: Epidemic Sound, through Higgsfield.
- Our own code for everything else: analysis, cutting, scoring, voting, the site, the films.

## Honest limits

- The virality score uses nine factors with hand-set starting weights. It ranks; it does not promise views. The Learn page backtests it on a label's own past clips (CSV) as soon as that data exists.
- Posting is a preview: connecting accounts needs each network's approved API access, so nothing is posted.
- On the demo song, the studio's first analysis screen replays the engine's saved results; any uploaded song is analysed live in the browser.
- Every AI scene carries an "AI-generated" label. AI scenes never show the artist. The official video plays only through YouTube's own player. Pasted lyrics stay in the browser.
- Song: INNA, "Nirvana" (Global Records), used within the event.
