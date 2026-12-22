"""Cut assets/reel.mp4 from the project clips and write tools/reel.json, the edit list the timeline is drawn from.
Change the EDL below, run `python3 tools/reel.py`, then `python3 tools/build.py`."""
import os, subprocess, json
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
FPS, W, H = 24, 1280, 720
A = 'assets/'
FILL = f'scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}'
def fit(bg): return f'scale={W}:{H}:force_original_aspect_ratio=decrease:flags=lanczos,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:{bg}'
# (layer, [ (source or list for side-by-side, start sec, frames, filter) ])
EDL = [
 ('logo', [(None, 0, 54, '')]),
 ('cbs', [(A+'cbs/nfl.mp4',.25,38,FILL),(A+'cbs/eye.mp4',.7,30,FILL),(A+'cbs/packers.mp4',.25,34,FILL)]),
 ('fubo', [(A+'fubo/night-open.mp4',.9,44,FILL),(A+'fubo/slate.mp4',2.6,44,FILL)]),
 ('public', [(A+'public/keynote.mp4',4,40,FILL),(A+'public/swarms.mp4',4.2,34,FILL)]),
 ('cash-app', [(([A+'cash/bitcoin.mp4',A+'cash/card.mp4',A+'cash/boost.mp4'],'0x0b0d0a'),1.0,72,'')]),
 ('ms-max', [(A+'max/orbit.mp4',.8,44,fit('0x070b0d')),(A+'max/wall.mp4',4.5,40,fit('0x070b0d'))]),
 ('intuit', [(A+'intuit/justin.webp',0,38,'push'),(A+'intuit/notifications.mp4',1.2,42,FILL)]),
 ('careerbuilder', [(([A+'careerbuilder/stress.mp4',A+'careerbuilder/skills.mp4',A+'careerbuilder/hunt.mp4'],'0x0d0d0d'),2.2,72,'')]),
 ('pbs-space-time', [(A+'pbs/title.mp4',.9,36,FILL),(A+'pbs/diagram.mp4',.3,36,FILL)]),
 ('verneek', [(A+'verneek/wordmark.mp4',2.9,40,FILL),(A+'verneek/loop.mp4',.5,34,fit('white'))]),
 ('vibe-coded', [('vibe-coded/vid/yuanfen.mp4',1,40,FILL),('vibe-coded/vid/void.mp4',1,44,FILL)]),
]
tmp = os.environ.get('TMPDIR','/tmp') + '/reelcut'; os.makedirs(tmp, exist_ok=True)
parts, layers, t = [], [], 0
for name, cuts in EDL:
    L = dict(id=name, i=t, cuts=[])
    for src, ss, n, vf in cuts:
        L['cuts'].append(t); p = f'{tmp}/{len(parts):02}.mp4'; d = n / FPS
        c = ['ffmpeg','-y','-v','error']
        if src is None: c += ['-f','lavfi','-i',f'color=black:s={W}x{H}:r={FPS}','-frames:v',str(n)]
        elif isinstance(src, tuple):
            files, bg = src
            for f in files: c += ['-ss',str(ss),'-t',str(d+.5),'-i',f]
            g = 30; hh = H - 2*g if 'cash' in name else H - 4*g
            fc = ';'.join(f'[{k}:v]fps={FPS},scale=-2:{hh}:flags=lanczos,pad=iw+{g}:{H}:{g//2}:(oh-ih)/2:{bg}[v{k}]' for k in range(len(files)))
            fc += ';' + ''.join(f'[v{k}]' for k in range(len(files))) + f"hstack=inputs={len(files)},scale='min(iw,{W})':-2,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:{bg}[o]"
            c += ['-filter_complex',fc,'-map','[o]','-frames:v',str(n)]
        elif vf == 'push': c += ['-loop','1','-i',src,'-vf',f"scale=3200:-2,zoompan=z='1.0+0.0016*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS}",'-frames:v',str(n)]
        else: c += ['-ss',str(ss),'-i',src,'-vf',f'fps={FPS},{vf},tpad=stop_mode=clone:stop_duration=2','-frames:v',str(n)]
        subprocess.run(c + ['-an','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-r',str(FPS),p], check=True, stderr=subprocess.DEVNULL)
        parts.append(p); t += n
    L['o'] = t; layers.append(L)
open(f'{tmp}/l.txt','w').write(''.join(f"file '{p}'\n" for p in parts))
base = ['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',f'{tmp}/l.txt','-an','-pix_fmt','yuv420p','-movflags','+faststart']
subprocess.run(base+['-c:v','libx264','-crf','28','-g','8','-bf','0','assets/reel.mp4'],check=True)
subprocess.run(base+['-vf','scale=720:-2','-c:v','libx264','-crf','27','-g','8','-bf','0','assets/reel-s.mp4'],check=True)
json.dump(dict(fps=FPS,frames=t,layers=layers),open('tools/reel.json','w'))
print(t/FPS,'s',[(l['id'],l['i'],l['o']) for l in layers]); print({f:os.path.getsize('assets/'+f)//1024 for f in('reel.mp4','reel-s.mp4')})
