"""Encode every clip and still the site uses into assets/. Run only when media changes.
Usage: python3 tools/media.py <dir with jenseits public/assets> <dir with squarespace originals>
"""
import sys, os, glob, subprocess, json
from PIL import Image
J, G = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets')
# name: (source, poster position 0-1, options)
CLIPS = {
 'cbs/eye':('j:55345f',.5,{}), 'cbs/nfl':('j:231b93',.75,{'cut':(0,23),'hold':.7}), 'cbs/brady':('j:038965',.5,{}),
 'cbs/packers':('g:NFLT-BUMP-Team-Transition-GB.gif',.6,{'cut':(0,38),'hold':.9}), 'cbs/seahawks':('g:NFLT-BUMP-Team-Transition-SEA.gif',.6,{'cut':(0,38),'hold':.9}),
 'cbs/cardinals':('g:NFLT-BUMP-Team-Transition-ARZ.gif',.6,{'cut':(0,38),'hold':.9}), 'cbs/player':('j:145780',.6,{}),
 'cbs/minshew':('j:b95b69',.55,{}), 'cbs/watson':('j:eb3b65',.55,{}),
 'fubo/news':('j:83b0a8',.6,{'cut':(6,36),'hold':.6}), 'fubo/slate':('j:4119f2',.75,{}), 'fubo/movies-slate':('j:4cca2f',.5,{}),
 'fubo/mancave':('j:82a948',.55,{}), 'fubo/mancave-v':('j:24f768',.55,{}), 'fubo/night-open':('j:8f720d',.6,{}),
 'fubo/night-wipe':('j:ef220e',.5,{'cut':(21,82)}), 'fubo/logo-ring':('j:541af8',.5,{}), 'fubo/logo-bracket':('j:aa54d2',.6,{}),
 'fubo/football':('j:8d3c93',.6,{}),
 'public/swarms':('j:5f08d2',.55,{}), 'public/keynote':('j:26e470',.5,{}), 'public/explainer':('j:c299ed',.5,{}),
 'public/nasdaq':('j:497c8a',.6,{}), 'public/assets-spot':('j:6ccb1c',.55,{'audio':1}), 'public/monologue':('j:058a1a',.92,{'audio':1}),
 'public/ad-1':('j:5db6b2',.5,{}), 'public/ad-2':('j:1e80d1',.5,{}), 'public/ad-3':('j:22e918',.5,{}),
 'cash/invest':('j:941884',.6,{}), 'cash/card':('g:2022Q1_B_Cash_Card_Animation_Line_Phase1_Customization_Light_MakeYourDebitCardYours_9x16.gif',.7,{}),
 'cash/bitcoin':('g:2022Q1_B_Bitcoin_Animation_Line_Phase1_Fractional_Dark_Got1Dollar_9x16.gif',.7,{}),
 'cash/boost':('g:2022Q1_B_Cash_Card_Animation_Line_Phase1_Boost_Dark_InstantDiscountsandCashBack_9x17.gif',.7,{}),
 'cash/btc101':('g:9x16_BTC_101_BLK_02.gif',.6,{}), 'cash/btc101-y':('j:40deb0',.6,{}),
 'cash/stroke-1':('g:Stroke_Animation_G_07.gif',.6,{}), 'cash/stroke-2':('g:Stroke_Animation_B_02.gif',.6,{}),
 'cash/stroke-3':('g:Stroke_Animation_B_04.gif',.6,{}), 'cash/stroke-4':('g:Stroke_Animation_B_01.gif',.6,{}),
 'max/wall':('j:3dc33f',.5,{'crf':28}), 'max/scatter':('j:80d7f5',.2,{'crf':29}), 'max/orbit':('j:58fa3f',.5,{'crf':28}), 'max/handoff':('j:f40073',.8,{'crf':29}),
 'intuit/topper':('j:0f56ae',.5,{}), 'intuit/notifications':('j:ebf032',.5,{}),
 'pbs/title':('j:f46004',.7,{}), 'pbs/diagram':('j:8d37fe',.6,{}),
 'verneek/orb':('g:composite_orb_9_1.gif',.5,{'crf':30,'w':640}), 'verneek/mark':('j:2df9a8',.75,{}), 'verneek/loop':('j:b7aea7',.5,{}), 'verneek/wordmark':('j:f92cc5',.9,{}),
 'careerbuilder/stress':('g:JOB_HUNTING_STRESSFUL_EXPERIENCE_3.gif',.5,{}), 'careerbuilder/salary':('g:SALARY_INCREASE_v3.gif',.5,{}),
 'careerbuilder/balance':('g:WORK_LIFE_BALANCE_V1.gif',.5,{}), 'careerbuilder/skills':('g:VALUABLE_JOB_SKILLS_V1.gif',.5,{}),
 'careerbuilder/hunt':('g:START_JOB_HUNT_V5_1.gif',.5,{}), 'careerbuilder/growth':('g:VERTICAL_GROWTH_04.gif',.5,{}),
}
CLIPS.update({
 'cbs/bengals':('j:085e64',.7,{'cut':(0,23),'hold':.9}), 'cbs/steelers':('j:ee0d63',.6,{}), 'cbs/newyear':('j:6f4f69',.6,{}), 'cbs/thanksgiving':('j:26d422',.6,{}),
 'fubo/genres':('j:f8b6e2',.5,{}), 'fubo/genres-b':('j:9c0b63',.5,{}), 'fubo/double-play':('j:9a29e5',.6,{}), 'fubo/soccer':('j:9ea5e1',.5,{}),
 'fubo/clickr':('j:6be964',.5,{}), 'fubo/type-ring':('j:7d240a',.5,{}), 'fubo/night-third':('j:ac8e02',.7,{}),
 'public/monologue-v':('j:0304e5',.92,{'audio':1}), 'public/monologue-s':('j:d46ba6',.92,{'audio':1}),
 'cash/btc101-y2':('j:3618e0',.6,{}), 'verneek/mark-green':('j:bc5035',.6,{}),
})
CLIPS.update({
 'picture/film':('j:b8bb91',.04,{'sound':1,'w':1280,'crf':32}), 'picture/polish':('j:3e328d',.5,{}), 'picture/surfer':('j:de6066',.5,{}), 'picture/ink':('j:aca88b',.6,{}), 'picture/keeper':('j:f5416b',.6,{}),
 'lab/yuanfen':('j:f6c0a1',.6,{'crf':27}), 'lab/untitled':('j:9ff573',.5,{'crf':28}),
 'cbs/turkey':('j:ca61c1',.6,{}), 'archive/ion':('j:c4d838',.6,{}),
})
# Clips you can skim in the gallery get a keyframe every 10 frames so scrubbing stays smooth.
for n in 'cbs/nfl cash/card max/wall careerbuilder/stress fubo/slate public/keynote verneek/orb pbs/title intuit/notifications lab/yuanfen lab/untitled picture/surfer'.split(): CLIPS[n][2]['skim'] = 1
STILLS = {
 'cbs/studio':'g:CBSSports_StudioBackplates_85ich_angle2.png','cbs/rankings':'j:6742f7','cbs/matchups':'j:18cfd3',
 'fubo/epg':'j:2261ea','fubo/channel':'g:Slate-FSN-05__0_00_12_25_.png','fubo/explore':'j:18cdd4',
 'public/film':'j:2fa0e3','public/film-agents':'g:agents-on-public.jpg','public/frame-prompt':'j:05c27b','public/frame-index':'j:0653cb','public/frame-planet':'j:d30fc8','public/frame-recap':'j:ef3c9e',
 'cash/matrix':'j:1a1eb9',
 'max/freeman':'j:dc03e6',
 'intuit/justin':'g:_INTU-EBFY21-Justin-A-16x9-Assembly-30s-DirectorsCut-04__0-00-22-20_.png','intuit/justin-b':'g:_INTU-EBFY21-Justin-A-16x9-03-25_Second-april_2__0-00-16-10_.png',
 'intuit/justin-raw':'g:justin_selects_low_res__0-00-00-00_.png',
 'intuit/volta':'j:6bda4b','intuit/taxi':'j:50079a',
 'pbs/ep-edge':'g:ep-edge.jpg','pbs/ep-illusion':'g:ep-illusion.jpg',
 'verneek/aurora':'g:Orb_08-AURORA_3__0-00-02-23__2.png','verneek/scene-1':'j:b77996','verneek/scene-2':'j:3c60ac','verneek/lockup':'j:cdc8bc',
 'cbs/baylor':'j:06acef','cbs/villanova':'j:a554d3','fubo/anatomy':'j:b48482','max/comp':'j:def043','intuit/simon-raw':'j:a35df6',
 'verneek/orb-1':'j:576383','verneek/orb-2':'j:e3971b','verneek/orb-3':'j:dbff2d','verneek/orb-4':'j:7e157b','pbs/ep-holes':'g:ep-holes.jpg',
}
STILLS.update({
 'picture/key':'j:ba21f5','picture/title':'j:e61b28',
 'picture/b01':'j:f6fac4','picture/b02':'j:da0c32','picture/b03':'j:dd5fe6','picture/b07':'j:d87ea8','picture/b09':'j:70e4fb','picture/b14':'j:da8148','picture/b16':'j:09fdd1','picture/b20':'j:75b86e',
 'picture/board-polish':'j:9e6ea4','picture/board-surfer':'j:3b16b7','picture/board-more':'j:3af6fa','picture/board-keeper':'j:54d7b2','picture/linocut':'j:0bfd04',
 'picture/mira':'j:2bf155','picture/pip':'j:552744','picture/luma':'j:355359','picture/poppy':'j:765062','picture/vera':'j:578e30','picture/inez':'j:e9d2f1',
 'amity/cover':'j:7cef7d','amity/arena':'j:3dd34f','amity/sven':'j:219229','amity/babylonia':'j:bfc8ce','amity/elysium':'j:b5f040','amity/valeria':'j:88ffdf','amity/basan':'j:f72f6f',
 'amity/dragon':'j:319f12','amity/kirin':'j:d73667','amity/guardian':'j:507b24','amity/sphinx':'j:918d57','amity/leviathan':'j:211b5d','amity/vrael':'j:18365e','amity/plate-38':'j:fd006f','amity/plate-end':'j:02904e',
 'lab/yuanfen-still':'j:93b475','lab/untitled-still':'j:5b9ab4','lab/spacetype':'j:7834a9',
})
def src(s):
    k, n = s.split(':', 1)
    return glob.glob(f'{J}/{n}*')[0] if k == 'j' else f'{G}/{n}'
run = lambda *a, **k: subprocess.run(a, check=True, **k)
def probe(f):
    r = json.loads(subprocess.run(['ffprobe','-v','0','-show_streams','-show_format','-of','json',f],capture_output=True,text=True).stdout)
    v = next(s for s in r['streams'] if s['codec_type']=='video')
    return v['width'], v['height'], float(r['format']['duration']), any(s['codec_type']=='audio' for s in r['streams'])
# Finished files are kept. Delete one, or pass --all, to encode it again.
MJ = os.path.join(os.path.dirname(__file__),'media.json'); old = json.load(open(MJ)) if os.path.exists(MJ) and '--all' not in sys.argv else {}
man = {}
for name, (s, pos, o) in CLIPS.items():
    if name in old and os.path.exists(f'{OUT}/{name}.mp4'): man[name] = old[name]; continue
    f, out = src(s), f'{OUT}/{name}.mp4'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    # 'cut' trims the frames where a transition's transparency was baked to white; 'hold' rests on the last good frame.
    pre = ''
    if o.get('cut') and f.endswith('.mp4'): pre = 'trim=start_frame=%d:end_frame=%d,setpts=PTS-STARTPTS,' % o['cut']
    if o.get('hold'): pre += 'tpad=stop_mode=clone:stop_duration=%s,' % o['hold']
    enc = ['-c:v','libx264','-preset','slow','-crf',str(o.get('crf',24)),*(['-g','10'] if o.get('skim') else []),'-pix_fmt','yuv420p','-movflags','+faststart','-vf',pre + "scale='min(%d,trunc(iw/2)*2)':-2:flags=lanczos" % o.get('w',1600)]
    if f.endswith('.mp4'):
        if o.get('sound'): run('ffmpeg','-y','-v','error','-i',f,'-c:a','aac','-b:a','160k','-ac','2',*enc,out)
        elif o.get('audio') or (os.path.getsize(f) < 1_100_000 and not o.get('cut') and not o.get('skim')):
            run('ffmpeg','-y','-v','error','-i',f,'-c','copy',*([] if o.get('audio') else ['-an']),'-movflags','+faststart',out)
        else: run('ffmpeg','-y','-v','error','-i',f,'-an',*enc,out)
    else:
        im = Image.open(f); fr=[]; ms=0
        for i in range(im.n_frames):
            im.seek(i); fr.append(im.convert('RGB').tobytes()); ms += im.info.get('duration') or 40
        fps = round(len(fr)*1000/ms, 3)
        if o.get('cut'): fr = fr[slice(*o['cut'])]
        p = subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{im.width}x{im.height}','-r',str(fps),'-i','-',*enc,out],stdin=subprocess.PIPE)
        for _ in range(o.get('loop',1)):
            for b in fr: p.stdin.write(b)
        p.stdin.close(); assert p.wait()==0
    w,h,d,a = probe(out)
    run('ffmpeg','-y','-v','error','-ss',str(d*pos),'-i',out,'-frames:v','1','-q:v','4',f'{OUT}/{name}.jpg')
    man[name]=dict(w=w,h=h,d=round(d,2),audio=a,kb=os.path.getsize(out)//1024)
for name, s in STILLS.items():
    if name in old and os.path.exists(f'{OUT}/{name}.webp'): man[name] = old[name]; continue
    im = Image.open(src(s)).convert('RGB'); im.thumbnail((1600,1600))
    os.makedirs(os.path.dirname(f'{OUT}/{name}'), exist_ok=True)
    im.save(f'{OUT}/{name}.webp', quality=80, method=6)
    man[name]=dict(w=im.width,h=im.height,kb=os.path.getsize(f'{OUT}/{name}.webp')//1024)
json.dump(man, open(os.path.join(os.path.dirname(__file__),'media.json'),'w'), indent=0)
