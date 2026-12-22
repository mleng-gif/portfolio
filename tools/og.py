"""Share images, 1200x630, from each project's poster frame. The home card is the first still of the journey."""
import os, sys
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); sys.path.insert(0, 'tools')
from content import PROJECTS
os.makedirs('assets/og', exist_ok=True); W, H = 1200, 630
PICK = {'cash-app': ['cash/bitcoin', 'cash/card', 'cash/boost'], 'careerbuilder': ['careerbuilder/stress', 'careerbuilder/skills', 'careerbuilder/hunt'], 'intuit': ['intuit/justin-b'], 'public': ['public/film'], 'verneek': ['verneek/lockup'], 'in-the-picture': ['picture/key'], 'ask-me-in-ten-years': ['amity/cover'], 'yuanfen': ['lab/yuanfen-still'], 'untitled': ['lab/untitled-still']}
for p in PROJECTS:
    names = PICK.get(p['id'], [p['tile']]); out = Image.new('RGB', (W, H), '#0f1011'); w = W // len(names)
    for k, n in enumerate(names):
        f = f'assets/{n}.jpg' if os.path.exists(f'assets/{n}.jpg') else f'assets/{n}.webp'
        im = Image.open(f).convert('RGB'); cw = w - (12 if len(names) > 1 else 0)
        s = max(cw / im.width, H / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        x = (im.width - cw) // 2; y = 0 if len(names) > 1 and im.height > im.width * 1.4 else (im.height - H) // 2
        out.paste(im.crop((x, y, x + cw, y + H)), (k * w + (6 if len(names) > 1 else 0), 0))
    out.save(f'assets/og/{p["id"]}.jpg', quality=84)
im = Image.open('assets/trip/start.jpg').convert('RGB').resize((1200, 675), Image.LANCZOS); im.crop((0, 22, 1200, 652)).save('assets/og/home.jpg', quality=88)
