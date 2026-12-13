"""HOOKLOOP Variant Factory: cut a generated clip to the song's beat for one window of the song.
Every segment starts on a beat; segments that start on a downbeat get a punch-in zoom.
The AI label stays on screen for the whole clip (EU AI Act Art. 50 transparency).
v2: any window of the song (not only the hook), a top text hook, optional slowed + reverb audio."""
import json
import os
import subprocess
import sys
import tempfile

GRADES = {
    "neutral": "eq=contrast=1.05:saturation=1.05",
    "warm": "eq=contrast=1.08:saturation=1.15:gamma_r=1.06:gamma_b=0.94",
    "cool": "eq=contrast=1.06:saturation=0.95:gamma_r=0.95:gamma_b=1.08",
    "mono": "hue=s=0,eq=contrast=1.25",
    "punch": "eq=contrast=1.22:saturation=1.3",
    "dream": "eq=contrast=0.95:saturation=0.9:brightness=0.03,gblur=sigma=0.6",
}
W, H, FPS = 720, 1280, 30
FONT = os.environ.get("HL_FONT", "Inter Display")
FONT_UI = os.environ.get("HL_FONT_UI", "Inter")


def probe_dur(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def ass_time(t):
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def write_ass(path, lyrics, dur, bar_s, label, style, title):
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{FONT},58,&H00FFFFFF,&H00B0B0B0,&H00101010,&H64000000,-1,0,0,0,100,100,0,0,1,4,2,2,50,50,300,1
Style: Kar,{FONT},60,&H005E4FFF,&H00FFFFFF,&H00101010,&H64000000,-1,0,0,0,100,100,0,0,1,4,2,2,50,50,300,1
Style: Min,{FONT},44,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,3,10,0,2,70,70,170,1
Style: Top,{FONT},44,&H00FFFFFF,&H00FFFFFF,&H00000000,&H8C000000,-1,0,0,0,100,100,0,0,3,14,0,8,60,60,150,1
Style: Lab,{FONT_UI},26,&H00FFFFFF,&H00FFFFFF,&H00000000,&H8C000000,-1,0,0,0,100,100,0,0,3,8,0,7,28,28,40,1
Style: Tit,{FONT},34,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,3,1,8,40,40,110,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = [f"Dialogue: 2,{ass_time(0)},{ass_time(dur)},Lab,,0,0,0,,{label}"]
    if title:
        ev.append(f"Dialogue: 1,{ass_time(0)},{ass_time(min(2.0, dur))},Tit,,0,0,0,,{title}")
    if lyrics and style == "top":
        ev.append(f"Dialogue: 0,{ass_time(0)},{ass_time(dur)},Top,,0,0,0,,{{\\fad(250,0)}}{lyrics[0]}")
    elif lyrics:
        n = len(lyrics)
        per = dur / n
        bars_per = max(1, round(per / bar_s)) if bar_s > 0 else 0
        per = bars_per * bar_s if bars_per and bars_per * bar_s * n <= dur + 0.5 else per
        for i, line in enumerate(lyrics):
            a, b = i * per, min(dur, (i + 1) * per)
            if a >= dur:
                break
            words = line.split()
            if style == "karaoke" and words:
                cs = max(1, int((b - a) * 100 * 0.85 / len(words)))
                txt = "".join(f"{{\\k{cs}}}{w} " for w in words).strip()
                ev.append(f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Kar,,0,0,0,,{txt}")
            elif style == "minimal":
                ev.append(f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Min,,0,0,0,,{line}")
            else:
                ev.append(f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Cap,,0,0,0,,{{\\fad(80,80)}}{line}")
    open(path, "w").write(hdr + "\n".join(ev) + "\n")


def render(spec):
    an = json.load(open(spec["analysis"]))
    hook = an["hooks"][spec.get("hook", 0)] if isinstance(spec.get("hook", 0), int) else spec["hook"]
    h0, h1 = hook["start"], hook["end"]
    sf = float(spec.get("audio_speed", 1.0))
    dur = (h1 - h0) / sf
    beats = [(b - h0) / sf for b in an["beats"] if h0 - 1e-3 <= b < h1 - 0.05]
    downs = {round((b - h0) / sf, 3) for b in an["downbeats"] if h0 - 1e-3 <= b < h1}
    every = max(1, int(spec.get("cut_every", 2)))
    cuts = beats[::every]
    if not cuts or cuts[0] > 0.05:
        cuts = [0.0] + cuts
    cuts = cuts + [dur]
    clip = spec["clip"]
    cdur = probe_dur(clip)
    speeds = spec.get("speed_pattern", [1.0])
    mirror = spec.get("mirror", True)
    grade = GRADES.get(spec.get("grade", "neutral"), GRADES["neutral"])
    seed = int(spec.get("seed", 1))

    parts, fc = [], []
    nseg = len(cuts) - 1
    fc.append(f"[0:v]fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,split={nseg}" +
              "".join(f"[v{i}]" for i in range(nseg)))
    for i in range(nseg):
        a, b = cuts[i], cuts[i + 1]
        seg = max(0.1, b - a)
        sp = speeds[i % len(speeds)]
        need = seg * sp
        off = ((i * 1.37 + seed * 0.61) * need) % max(0.01, cdur - need) if cdur > need else 0.0
        on_down = any(abs(a - d) < 0.06 for d in downs)
        zoom = f",scale=w='trunc({W}*(1+0.12*exp(-t*7))/2)*2':h=-2:eval=frame,crop={W}:{H}" if on_down else ""
        flip = ",hflip" if (mirror and i % 2 == 1) else ""
        fc.append(f"[v{i}]trim=start={off:.3f}:duration={need:.3f},setpts=(PTS-STARTPTS)/{sp}{flip}{zoom},"
                  f"trim=duration={seg:.3f},tpad=stop_mode=clone:stop_duration={seg:.3f},trim=duration={seg:.3f},setpts=PTS-STARTPTS,setsar=1[s{i}]")
        parts.append(f"[s{i}]")
    fc.append("".join(parts) + f"concat=n={nseg}:v=1:a=0,{grade},format=yuv420p[vc]")
    with tempfile.TemporaryDirectory() as td:
        ass = os.path.join(td, "cap.ass")
        write_ass(ass, spec.get("lyrics") or [], dur, an.get("bar_seconds", 2.0) / sf, spec.get("label", "AI-generated · HOOKLOOP"),
                  spec.get("caption_style", "pop"), spec.get("title"))
        fc.append(f"[vc]subtitles={ass}[vo]")
        af = f"[1:a]atrim=start={h0:.3f}:end={h1:.3f},asetpts=PTS-STARTPTS"
        if abs(sf - 1.0) > 1e-3:
            af += f",aresample=44100,asetrate={44100 * sf:.0f},aresample=44100,aecho=0.8:0.7:90|180:0.3|0.2"
        af += f",afade=t=in:d=0.03,afade=t=out:st={max(0, dur - 0.35):.3f}:d=0.35[ao]"
        fc.append(af)
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", clip, "-i", spec["song"], "-filter_complex", ";".join(fc),
               "-map", "[vo]", "-map", "[ao]", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(spec.get("crf", 26)),
               "-r", str(FPS), "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-shortest", spec["out"]]
        subprocess.run(cmd, check=True)
    return dict(out=spec["out"], cuts=len(cuts) - 1, duration=round(dur, 3), window=[h0, h1], speed=sf)


if __name__ == "__main__":
    print(json.dumps(render(json.load(open(sys.argv[1])))))
