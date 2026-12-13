"""Assemble a HOOKLOOP campaign: analyse the song, cut the 9 variants, write campaign.json (hook excerpts only)."""
import json
import os
import shutil
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import analyze  # noqa: E402
import render_variant  # noqa: E402

FORMATS = [
    dict(format="Dance challenge", onscreen="Learn it in 8 counts", grade="punch", caption="karaoke", cut=2, energy=1.0,
         why="An 8-count move that lands on the downbeats; the chorus repeats, so the move loops cleanly.",
         brief="Open on the move already in motion, no intro. Hit the first downbeat with the biggest step, repeat the 8-count once, freeze on the last bar so the loop restarts cleanly. Avoid: talking to camera before the hook."),
    dict(format="POV caption", onscreen="POV: summer sounds like this", grade="cool", caption="pop", cut=4, energy=0.4,
         why="Text on screen sets up the moment the hook answers; works without anyone dancing.",
         brief="Second 0: one line of POV text that the hook answers. Change shot on the first downbeat, reveal the punchline as the hook lands. Avoid: more than 8 words on screen."),
    dict(format="Lip-sync close-up", onscreen="Sing it back if you know it", grade="warm", caption="karaoke", cut=2, energy=0.6,
         why="A face singing the hook back; strongest when the hook repeats one phrase.",
         brief="Tight face shot from frame one, sing along exactly on the beat, one look into the lens on the last bar. Avoid: wide shots, the face must fill the frame."),
    dict(format="Outfit transition", onscreen="Outfit check on the drop", grade="punch", caption="minimal", cut=1, energy=1.0,
         why="A hard cut on every beat; the punch score says the hits land where the cuts go.",
         brief="Start in a plain outfit, cover the lens on the beat before the first downbeat, switch outfit on the downbeat, one more switch per bar. Avoid: slow wipes, cuts must be on the beat."),
    dict(format="Night drive", onscreen="Late drive, this on repeat", grade="dream", caption="minimal", cut=4, energy=0.3,
         why="City lights and a slow pan; suits the slowed and late-night audience.",
         brief="Windscreen view at night, one short line in small type, one lens flare on the first downbeat. Avoid: faces, the mood is the product."),
    dict(format="Crowd moment", onscreen="When the whole beach sings it", grade="warm", caption="karaoke", cut=2, energy=0.9,
         why="A crowd singing the hook back; ready to swap in real Beach, Please! footage.",
         brief="Phone held high in the crowd, catch the moment everyone sings the hook, pan to the stage on the last bar. Avoid: shaky zooms."),
    dict(format="Studio BTS", onscreen="Where it started", grade="mono", caption="pop", cut=2, energy=0.5,
         why="Behind the scenes in the studio gives fans a reason to share early.",
         brief="Producer hits play, singer reacts, cut to the vocal booth on the first downbeat. Avoid: showing unreleased material."),
    dict(format="Slowed + reverb", onscreen="Slowed for the 3am crowd", grade="dream", caption="minimal", cut=4, energy=0.2,
         why="A slower, moodier edit of the same hook; a proven second life for pop hooks.",
         brief="Slow camera, soft light, one line that fades in. Post the slowed audio as a separate sound. Avoid: fast cuts."),
    dict(format="Duet prompt", onscreen="Your turn: duet this", grade="neutral", caption="pop", cut=2, energy=0.7,
         why="Leaves the right half of the frame empty so creators duet or stitch it.",
         brief="Creator on the left, empty space on the right, point to the space on the first downbeat: your turn. Avoid: filling the right side."),
]


def fit_score(fmt, hook):
    e = (hook["loudness"] * 0.5 + hook["punch"] * 0.5) / 100
    return int(round(55 + 40 * (1 - abs(fmt["energy"] - e))))


def main(cfg_path):
    cfg = json.load(open(cfg_path))
    app = cfg["app_dir"]
    media = os.path.join(app, "media")
    os.makedirs(media, exist_ok=True)
    t0 = time.time()
    an = analyze.analyze(cfg["song"]["audio"])
    t_an = time.time() - t0
    an_path = os.path.join(app, "analysis.tmp.json")
    json.dump(an, open(an_path, "w"))
    hook_i = cfg.get("hook_index", 0)
    hook = an["hooks"][hook_i]
    hook_audio = []
    for k, h in enumerate(an["hooks"], start=1):
        out_a = os.path.join(media, f"hook{k}.mp3")
        os.system(f'ffmpeg -v error -y -ss {h["start"]} -to {h["end"]} -i "{cfg["song"]["audio"]}" -map 0:a '
                  f'-af "afade=t=in:d=0.02,afade=t=out:st={max(0, h["end"] - h["start"] - 0.25):.3f}:d=0.25" -c:a libmp3lame -b:a 160k "{out_a}"')
        hook_audio.append(f"media/hook{k}.mp3")
    os.system(f'ffmpeg -v error -y -i "{cfg["song"]["cover"]}" -vf scale=720:-2 -q:v 3 "{os.path.join(media, "cover.jpg")}"')
    variants, times = [], []
    for i, f in enumerate(FORMATS, start=1):
        raw = cfg["clips"][str(i)]
        out = os.path.join(media, f"v{i}.mp4")
        t1 = time.time()
        render_variant.render(dict(clip=raw, song=cfg["song"]["audio"], analysis=an_path, hook=hook_i, out=out,
                                   cut_every=f["cut"], grade=f["grade"], caption_style=f["caption"],
                                   lyrics=[f["onscreen"]], title=f["format"], seed=i, label="AI-generated",
                                   speed_pattern=[0.85] if f["energy"] < 0.35 else [1.0, 1.15, 0.9]))
        times.append(time.time() - t1)
        os.system(f'ffmpeg -v error -y -i "{raw}" -an -vf "scale=540:-2,fps=30" -c:v libx264 -preset veryfast -crf 27 -pix_fmt yuv420p -movflags +faststart "{os.path.join(media, f"r{i}.mp4")}"')
        still = cfg.get("stills", {}).get(str(i))
        os.system(f'ffmpeg -v error -y -i "{still}" -vf scale=360:-2 -q:v 3 "{os.path.join(media, f"s{i}.jpg")}"')
        variants.append(dict(id=i - 1, format=f["format"], why=f["why"], brief=f["brief"], grade=f["grade"],
                             cut=f["cut"], caption=f["caption"], energy=f["energy"], onscreen=f["onscreen"],
                             video=f"media/v{i}.mp4", raw=f"media/r{i}.mp4", still=f"media/s{i}.jpg",
                             predicted=fit_score(f, hook)))
    song = dict(cfg["song"], cover="media/cover.jpg", hookAudio=hook_audio)
    song.pop("audio", None)
    kpi = dict(cfg.get("kpi", {}), render_seconds=round(sum(times) / len(times), 1), analysis_seconds=round(t_an, 1))
    camp = dict(product="HOOKLOOP", song=song, analysis=an, hookIndex=hook_i, variants=variants, broll=[], kpi=kpi,
                sources=cfg.get("sources", []), scoreLabel="Fit score")
    json.dump(camp, open(os.path.join(app, "campaign.json"), "w"))
    os.remove(an_path)
    print(json.dumps(dict(hook=hook, bpm=an["bpm"], analysis_s=round(t_an, 2), render_s=[round(t, 1) for t in times],
                          predicted=[v["predicted"] for v in variants]), indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
