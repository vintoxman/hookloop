"""Pool of 20 variants for the swipe round: renders the 11 new AI clips on the beat and scores all 20
with the virality engine v2 (transparent logistic model: song, format, picture and caption factors)."""
import json, math, os, subprocess, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_variant as RV  # noqa: E402

APP = '/home/user/website-229a9e9831093287e0d97e12/app/public/studio'
MEDIA = os.path.join(APP, 'media'); SONG = '/home/user/hl/raw/song.mp3'; RAW = '/home/user/hl/raw/new'
camp = json.load(open(os.path.join(APP, 'campaign.json'))); A = camp['analysis']; W = camp['windows']
an_path = '/home/user/hl/analysis_v2.json'; json.dump(A, open(an_path, 'w'))
win = {w['id']: w for w in W}
NEW = [
 dict(n=10, format='Get ready with me', grade='warm', cut=2, energy=0.55, onscreen='get ready with me: festival edition', why='Getting-ready videos hold attention for the whole song; the verse carries the build-up.', brief='Start mid-makeup, no intro. Reveal the finished look on the first downbeat of the next line. Avoid: talking over the hook.', prof=dict(energy=0.5, vocal=0.8, kinds=dict(verse=1.0, intro=0.5))),
 dict(n=11, format='Friends trend', grade='punch', cut=2, energy=0.85, onscreen='tag the one you’d send this to', why='A tag prompt turns every view into a share with a friend.', brief='Two friends, one gesture on every downbeat, laugh at the end so the loop restarts warm. Avoid: long setups.', prof=dict(energy=0.85, vocal=0.9, kinds=dict(chorus=1.0))),
 dict(n=12, format='Car karaoke', grade='warm', cut=2, energy=0.85, onscreen='the passenger seat concert', why='Singing along in the car is one of the most copied music formats; the chorus gives the big line.', brief='Already singing at frame one. Hit the biggest note on the chorus downbeat. Avoid: filming the driver or the road unsafely.', prof=dict(energy=0.85, vocal=1.0, kinds=dict(chorus=1.0, verse=0.6))),
 dict(n=13, format='Beach run', grade='dream', cut=4, energy=0.7, onscreen='this song = summer 2026', why='Slow-motion freedom shots match the song’s summer feel.', brief='One continuous run toward the camera, speed ramps on the downbeats. Avoid: crowded beaches.', prof=dict(energy=0.7, vocal=0.6, kinds=dict(chorus=0.8, drop=0.8))),
 dict(n=14, format='Pet reaction', grade='punch', cut=1, energy=0.9, onscreen='even he knows the drop', why='Pets vibing to a drop are some of the most shared music clips.', brief='Head bob lands on every beat of the drop; end on a head tilt. Avoid: stressing the animal or loud volume.', prof=dict(energy=0.9, vocal=0.3, kinds=dict(drop=1.0))),
 dict(n=15, format='Gym set', grade='punch', cut=1, energy=0.95, onscreen='last set, this song on', why='Workout edits ride the loudest part; the drop matches the final rep.', brief='Final rep on the drop, rack the bar on the last downbeat. Avoid: unsafe lifts.', prof=dict(energy=1.0, vocal=0.5, kinds=dict(drop=0.9, chorus=0.9))),
 dict(n=16, format='Travel diary', grade='cool', cut=4, energy=0.4, onscreen='where this song takes me', why='Window-seat travel shots suit the calm intro and invite saves.', brief='Slow push on the view, next shot on each downbeat. Avoid: showing tickets or personal data.', prof=dict(energy=0.35, vocal=0.5, kinds=dict(intro=1.0, verse=0.6))),
 dict(n=17, format='Dance tutorial', grade='neutral', cut=2, energy=0.6, onscreen='learn it slow, then full speed', why='Tutorials get saved and remade, which is how a sound spreads.', brief='Facing the mirror, one move per bar, count it on screen. Avoid: moves that need two people.', prof=dict(energy=0.6, vocal=0.6, kinds=dict(verse=1.0, chorus=0.5))),
 dict(n=18, format='Festival aerial', grade='warm', cut=2, energy=1.0, onscreen='the drop, from above', why='Big-crowd aerials sell the live energy of the final chorus.', brief='Slow drone push timed so the stage fills the frame on the last downbeat. Avoid: real festival logos.', prof=dict(energy=1.0, vocal=0.9, kinds=dict(chorus=1.0, drop=0.8))),
 dict(n=19, format='Rainy night', grade='dream', cut=4, energy=0.3, onscreen='rainy night, this on repeat', why='Moody rain edits fit the bridge and get replayed late at night.', brief='Static shot, let the rain move; one slow zoom across the bridge. Avoid: fast cuts.', prof=dict(energy=0.3, vocal=0.7, kinds=dict(bridge=1.0, intro=0.6))),
 dict(n=20, format='Golden hour skate', grade='warm', cut=2, energy=0.7, onscreen='POV: golden hour and this song', why='Smooth motion at golden hour suits the second chorus.', brief='Glide toward the camera, spin on a downbeat, smile at the end. Avoid: traffic.', prof=dict(energy=0.7, vocal=0.8, kinds=dict(verse=0.8, chorus=0.8))),
]
fit = lambda P, w: round(55 + 40 * (0.5 * P['kinds'].get(w['kind'], 0) + 0.3 * (1 - abs(P['energy'] - w['energy'])) + 0.2 * (1 - abs(P['vocal'] - w['vocal']))))
load = {}
for v in camp['variants']: load[v['win']] = load.get(v['win'], 0) + 1
for d in sorted(NEW, key=lambda d: -max(fit(d['prof'], w) for w in W)):
    best = max((w for w in W if load.get(w['id'], 0) < 3), key=lambda w: fit(d['prof'], w))
    d['win'] = best['id']; d['predicted'] = fit(d['prof'], best); load[best['id']] = load.get(best['id'], 0) + 1

def render_new(d):
    w = win[d['win']]; n = d['n']; tmp = f'/home/user/hl/tmp_v{n}.mp4'
    RV.render(dict(clip=f'{RAW}/c{n}.mp4', song=SONG, analysis=an_path, hook=dict(start=w['start'], end=w['end']), out=tmp, cut_every=d['cut'],
                   grade=d['grade'], caption_style='top', lyrics=[d['onscreen']], title=None, seed=n, label='AI-generated',
                   speed_pattern=[0.85] if d['energy'] < 0.35 else [1.0, 1.15, 0.9], audio_speed=1.0))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-vf', 'scale=540:960', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '29', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', f'{MEDIA}/v{n}.mp4'], check=True)
    os.remove(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{RAW}/s{n}.png', '-vf', 'scale=540:960:force_original_aspect_ratio=increase,crop=540:960', '-q:v', '4', f'{MEDIA}/s{n}.jpg'], check=True)

def visual(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', 'fps=6,scale=54:96', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, 96, 54, 3).astype(np.float32)
    Y = fr @ np.array([0.299, 0.587, 0.114], np.float32)
    mot = np.abs(np.diff(Y, axis=0)).mean(axis=(1, 2)) / 255
    q = (fr // 64).astype(np.int32); idx = q[..., 0] * 16 + q[..., 1] * 4 + q[..., 2]
    H = np.stack([np.bincount(i.ravel(), minlength=64) / i.size for i in idx])
    cuts = int((np.abs(np.diff(H, axis=0)).sum(1) > 0.5).sum())
    rg = fr[..., 0] - fr[..., 1]; yb = 0.5 * (fr[..., 0] + fr[..., 1]) - fr[..., 2]
    col = (np.sqrt(rg.std(axis=(1, 2)) ** 2 + yb.std(axis=(1, 2)) ** 2) + 0.3 * np.sqrt(rg.mean(axis=(1, 2)) ** 2 + yb.mean(axis=(1, 2)) ** 2)) / 100
    dur = len(fr) / 6
    return dict(motion=float(np.median(mot)), cuts=cuts * 10 / max(1, dur), color=float(col.mean()))

TREND = {'Dance challenge': .90, 'POV caption': .80, 'Lip-sync close-up': .85, 'Outfit transition': .80, 'Night drive': .60, 'Crowd moment': .70, 'Studio BTS': .50,
         'Slowed + reverb': .70, 'Duet prompt': .75, 'Get ready with me': .70, 'Friends trend': .75, 'Car karaoke': .75, 'Beach run': .60, 'Pet reaction': .85,
         'Gym set': .55, 'Travel diary': .60, 'Dance tutorial': .80, 'Festival aerial': .65, 'Rainy night': .55, 'Golden hour skate': .60}
SECTION = {'chorus': 1.0, 'drop': .85, 'verse': .55, 'bridge': .5, 'intro': .35}
def caption_score(t):
    t = t.lower(); s = 0
    if any(k in t.split() for k in ('you', 'your', 'you’d', "you'd")): s += .35
    if '?' in t: s += .25
    if t.startswith('pov'): s += .3
    if any(k in t for k in ('learn', 'duet', 'tag', 'sing', 'rate', 'send', 'your turn')): s += .3
    if any(c.isdigit() for c in t): s += .15
    return min(1, s)
WEIGHTS = dict(hook=1.2, section=.6, start=.5, fit=.7, motion=.6, cuts=.3, color=.3, caption=.6, trend=1.1)
LABELS = dict(hook=('Inside the hook', 'Outside the hook'), section=('Chorus or drop energy', 'Quieter part of the song'), start=('Starts on a hit', 'Slow start'),
              fit=('Format fits this part', 'Format and part pull apart'), motion=('Lots of movement', 'Little movement'), cuts=('Fast cuts', 'Few cuts'),
              color=('Vivid colours', 'Muted colours'), caption=('Caption asks for a response', 'Passive caption'), trend=('Format that travels', 'Niche format'))

if __name__ == '__main__':
    t0 = time.time()
    if 'render' in sys.argv:
        for d in NEW: render_new(d); print('rendered v%d %s on %s fit %d' % (d['n'], d['format'], d['win'], d['predicted']), flush=True)
    pool = [dict(n=i + 1, format=v['format'], win=v['win'], onscreen=v['onscreen'], why=v['why'], brief=v['brief'], predicted=v['predicted'], energy=v['energy']) for i, v in enumerate(camp['variants'])]
    pool += [dict(n=d['n'], format=d['format'], win=d['win'], onscreen=d['onscreen'], why=d['why'], brief=d['brief'], predicted=d['predicted'], energy=d['energy']) for d in NEW]
    db = A['downbeats']; nov = A['novelty']; nmax = max(nov) or 1
    X = []
    for p in pool:
        w = win[p['win']]; vis = visual(f"{MEDIA}/v{p['n']}.mp4")
        hook = max(max(0, min(w['end'], h['end']) - max(w['start'], h['start'])) / (w['end'] - w['start']) * h['score'] / 100 for h in A['hooks'])
        i0 = int(np.argmin([abs(t - w['start']) for t in db]))
        p['vis'] = vis
        X.append(dict(hook=hook, section=SECTION.get(w['kind'], .5), start=nov[i0] / nmax, fit=(p['predicted'] - 55) / 40, motion=vis['motion'], cuts=vis['cuts'],
                      color=vis['color'], caption=caption_score(p['onscreen']), trend=TREND.get(p['format'], .6)))
    for k in ('motion', 'cuts', 'color'):  # picture features as ranks within the pool
        order = np.argsort(np.argsort([x[k] for x in X])); [x.__setitem__(k, float(order[i] / (len(X) - 1))) for i, x in enumerate(X)]
    keys = list(WEIGHTS); M = {k: float(np.mean([x[k] for x in X])) for k in keys}
    logits = [sum(WEIGHTS[k] * (x[k] - M[k]) for k in keys) for x in X]
    sd = float(np.std(logits)) or 1; scale = 0.85 / sd   # spread chosen so predictions span roughly 25-80 %
    for p, x, L in zip(pool, X, logits):
        z = scale * L; pr = 1 / (1 + math.exp(-z))
        contrib = sorted(((k, scale * WEIGHTS[k] * (x[k] - M[k]) * pr * (1 - pr) * 100) for k in keys), key=lambda kv: -abs(kv[1]))
        p['viral'] = dict(p=round(pr * 100), lo=max(1, round(pr * 100 - 15)), hi=min(99, round(pr * 100 + 15)),
                          factors=[dict(k=k, label=LABELS[k][0 if d > 0 else 1], pts=round(d, 1)) for k, d in contrib[:4]], x={k: round(x[k], 3) for k in keys})
        p['video'] = f"media/v{p['n']}.mp4"; p['still'] = f"media/s{p['n']}.jpg"; p['winName'] = win[p['win']]['name']; p['winStart'] = win[p['win']]['start']; p['winEnd'] = win[p['win']]['end']
    out = dict(version=1, song=camp['song'], engine=dict(name='HOOKLOOP virality engine v2', weights=WEIGHTS, trend_priors=TREND, section_priors=SECTION, means=M, scale=round(scale, 3),
               note='Starting weights and priors, not yet fitted to outcomes. Every swipe, room vote and post updates them.'), pool=pool)
    json.dump(out, open(os.path.join(APP, 'pool.json'), 'w'))
    for p in sorted(pool, key=lambda p: -p['viral']['p']): print('%2d %-18s %-12s %3d%% %s' % (p['n'], p['format'], p['winName'], p['viral']['p'], ', '.join(f['label'] for f in p['viral']['factors'][:2])))
    print('done in %.1fs' % (time.time() - t0))
