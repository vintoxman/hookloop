# HOOKLOOP

**Find the hook. Let the room decide.**
An AI studio for record labels: it finds the hook in a song, cuts short vertical videos on the beat, scores each one for virality with its reasons, lets the team swipe and the room vote, and turns the winner into a 14-day campaign with a title, description and hashtags written for each network.

Built in 24 hours at HACKSTAGE 2026 (Global Records Group, Bucharest).

## Links

| What | Where |
|---|---|
| Live prototype | https://hookloop-studio.higgsfield.app |
| The studio, all seven steps | https://hookloop-studio.higgsfield.app/studio/ |
| 40-second narrated demo (1080p) | https://d2ol7oe51mr4n9.cloudfront.net/user_38M6wr4oppoz0KUfTo3ipoiKzti/b09e91f1-91b3-4bba-8a3f-1166cbd7323e.mp4 |
| How the engine learns | https://hookloop-studio.higgsfield.app/learn/ |

## The studio, step by step

One page, seven steps, in order. Each step has its own link.

| Step | What happens | Link |
|---|---|---|
| 1 · Song | Drop in the release; beats, bars and sections are read in the browser. | [/studio/#song](https://hookloop-studio.higgsfield.app/studio/#song) |
| 2 · Hook radar | Every bar window is scored for loudness, repetition and punch; the hook lights up at 0:57–1:12. | [/studio/#radar](https://hookloop-studio.higgsfield.app/studio/#radar) |
| 3 · Variants | Trend formats cut on the beat of the part of the song that suits each, every one labelled as AI. | [/studio/#wall](https://hookloop-studio.higgsfield.app/studio/#wall) |
| 4 · Swipe | Twenty cuts with a virality score and the reasons; swipe right on the keepers, finalists go to a phone vote. | [/studio/#swipe](https://hookloop-studio.higgsfield.app/studio/#swipe) |
| 5 · Loop | The room votes by QR; Gen 2 re-edits the winner on the beat, live. | [/studio/#loop](https://hookloop-studio.higgsfield.app/studio/#loop) |
| 6 · Clip finder | Drop the official video: six ranked vertical clips, cut in the browser. | [/studio/#clips](https://hookloop-studio.higgsfield.app/studio/#clips) |
| 7 · Campaign | A 14-day plan. **Post** and **Edit** on each posting day open that day's plan for eight networks. | [/studio/#campaign](https://hookloop-studio.higgsfield.app/studio/#campaign) |

## Try it in three minutes

1. Open the studio and press **Find the hook**. A 10-second analysis screen shows the real numbers (100 BPM, 324 beats, 10 sections) and lights the hook at 0:57–1:12. Esc skips it.
2. **Variants**: AI cuts on the beat of the part of the song that suits each.
3. **Swipe**: 20 cuts, each with a virality score and the reasons. Swipe right on the keepers (the arrow keys work too), then send the finalists to the room vote by QR and watch the scores move.
4. **Loop**: phones vote live; **Run Gen 2** re-edits the winner on the beat.
5. **Clip finder**: drop a music video (MP4) and get six ranked vertical clips in about 15 seconds, exported as MP4, all in the browser. No file? Paste a YouTube link.
6. **Campaign**: **Post** sends the winner to eight networks (a preview: nothing is posted). **Edit** opens the title, description and hashtags written for each network, inside its limits: five hashtags on Instagram and TikTok, one topic tag on Threads, 280 characters on X. Every text can be changed; edits stay in the browser.
7. **Analyse your own song** (studio, first screen) runs the same analysis on any audio file, in the browser.

## What is in this folder

- `app/` — the web app. React 19 + TanStack Start on Cloudflare Workers, D1 for live votes.
  - `src/routes/index.tsx` landing page · `src/routes/api/vote.ts`, `votes.ts` live voting API
  - `public/studio/` the studio (`index.html`), song analysis worker (`hookradar.js`), hook-finding sphere (`sphere.js`), campaign and 20-cut pool data
  - `public/swipe/`, `public/clips/`, `public/post/` the studio's steps 4 and 6 and its posting plan, loaded inside the studio (opened on their own, those addresses go to their step)
  - `public/learn/`, `public/vote.html` (the phone vote page)
  - `public/assets/hl-ui.css`, `hl-ui.js` shared design system, navigation and motion
- `engine/` — Python: song analysis, beat-accurate cutting and captions (ffmpeg, libass), virality engine v2 (`build_pool.py`).
- `video/` — Remotion sources for the 1080p hero film (`Hero.tsx`) and the 40-second demo (`Demo40.tsx`).

Generated media (the MP4 cuts, audio windows, hero film) is not included to keep the repository small: it is served by the live site and can be rebuilt with `engine/build_pool.py render` and the Remotion scripts.

Run the app: `cd app && bun install && bun run dev` (Cloudflare D1 binding `DB` for votes; see `wrangler.jsonc` and `migrations/`).

## AI and media used

- Higgsfield: `gpt_image_2_6` (20 stills), `grok_video_v15_lite` (20 clips and one 15-second film), ElevenLabs voices through `text2speech_v2` (Kaia, Ainsley). **138.15 credits in total.**
- Sound effects in the demo: Epidemic Sound, through Higgsfield.
- Our own code for everything else: analysis, cutting, scoring, voting, captions, the site, the films.

## Honest limits

- The virality score uses nine factors with hand-set starting weights. It ranks; it does not promise views. The Learn page backtests it on a label's own past clips (CSV) as soon as that data exists.
- Posting is a preview: connecting accounts needs each network's approved API access, so nothing is posted.
- Titles, descriptions and hashtags are suggestions written from each cut's format and hook; the team edits them before posting.
- On the demo song, the studio's first analysis screen replays the engine's saved results; any uploaded song is analysed live in the browser.
- Every AI scene carries an "AI-generated" label. AI scenes never show the artist. The official video plays only through YouTube's own player. Pasted lyrics stay in the browser.
- Song: INNA, "Nirvana" (Global Records), used within the event.
