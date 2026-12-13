"""Render the v2 campaign: each variant on its AI-picked section, section audio excerpts, campaign.json v2."""
import json
import os
import subprocess
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_variant as RV  # noqa: E402

APP = sys.argv[1]
SONG = '/home/user/hl/raw/song.mp3'
plan = json.load(open('/home/user/hl/v2_plan.json'))
W, pick, voc = plan['W'], {int(k): v for k, v in plan['pick'].items()}, plan['voc']
camp = json.load(open(os.path.join(APP, 'campaign.json')))
media = os.path.join(APP, 'media')
an_path = '/home/user/hl/analysis_v2.json'
json.dump(camp['analysis'], open(an_path, 'w'))
fitn = lambda f, w: round(55 + 40 * (0.5 * PROF[f]['kinds'].get(w['kind'], 0) + 0.3 * (1 - abs(PROF[f]['energy'] - w['energy'])) + 0.2 * (1 - abs(PROF[f]['vocal'] - w['vocal']))))
sys.argv = [sys.argv[0], APP, '/dev/null']
PROF = [
    dict(energy=1.0, vocal=0.6, kinds=dict(chorus=1.0, drop=0.7)), dict(energy=0.45, vocal=0.5, kinds=dict(verse=1.0, intro=0.5)),
    dict(energy=0.75, vocal=1.0, kinds=dict(chorus=1.0, verse=0.5)), dict(energy=0.9, vocal=0.3, kinds=dict(drop=1.0, chorus=0.4)),
    dict(energy=0.25, vocal=0.3, kinds=dict(intro=1.0, bridge=0.8)), dict(energy=0.95, vocal=1.0, kinds=dict(chorus=1.0)),
    dict(energy=0.5, vocal=0.6, kinds=dict(verse=0.9, intro=0.7, bridge=0.6)), dict(energy=0.3, vocal=0.7, kinds=dict(bridge=1.0, verse=0.5)),
    dict(energy=0.7, vocal=1.0, kinds=dict(chorus=0.9, verse=0.8))]
times = []
for f, v in enumerate(camp['variants']):
    w = W[pick[f]]
    slowed = v['format'].startswith('Slowed')
    tmp = f'/home/user/hl/tmp_v{f + 1}.mp4'
    t1 = time.time()
    RV.render(dict(clip=f'/home/user/hl/raw/clips/c{f + 1}.mp4', song=SONG, analysis=an_path, hook=dict(start=w['start'], end=w['end']),
                   out=tmp, cut_every=v['cut'], grade=v['grade'], caption_style='top', lyrics=[v['onscreen']], title=None, seed=f + 1,
                   label='AI-generated', speed_pattern=[0.85] if v['energy'] < 0.35 else [1.0, 1.15, 0.9], audio_speed=0.85 if slowed else 1.0))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-vf', 'scale=540:960', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '29',
                    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', os.path.join(media, f'v{f + 1}.mp4')], check=True)
    os.remove(tmp)
    times.append(time.time() - t1)
    v['win'] = w['id']
    v['speed'] = 0.85 if slowed else 1
    v['predicted'] = fitn(f, w)
    print(f"v{f + 1} {v['format']:18s} {w['name']:13s} {times[-1]:.1f}s fit {v['predicted']}", flush=True)
for w in W:
    out = os.path.join(media, f"w_{w['id']}.mp3")
    d = w['end'] - w['start']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(w['start']), '-to', str(w['end']), '-i', SONG, '-map', '0:a',
                    '-af', f'afade=t=in:d=0.02,afade=t=out:st={max(0, d - 0.25):.3f}:d=0.25', '-c:a', 'libmp3lame', '-b:a', '160k', out], check=True)
    w['audio'] = f"media/w_{w['id']}.mp3"
camp['windows'] = W
camp['vocals'] = voc
camp['official'] = dict(yt='OfS1jFck8YQ', title='INNA - Nirvana | Official Music Video', offset=0,
                        tiles=[dict(win='chorus1', label='Official video'), dict(win='drop', label='Official video'), dict(win='verse2', label='Official video')])
camp['kpi']['render_seconds'] = round(sum(times) / len(times), 1)
camp['version'] = 2
json.dump(camp, open(os.path.join(APP, 'campaign.json'), 'w'), separators=(',', ':'))
print('campaign v2 written; avg render', camp['kpi']['render_seconds'], 's; windows', [w['id'] for w in W])
