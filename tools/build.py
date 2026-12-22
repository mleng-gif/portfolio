"""Build the static pages: index.html, work/<project>/index.html, 404.html, sitemap.xml. No dependencies."""
import os, sys, re, json, hashlib, html
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); sys.path.insert(0, 'tools')
from content import *
SITE = 'https://mlengco.vercel.app'
M = json.load(open('tools/media.json')); LOGO = open('tools/logo.svg').read().strip()
E = lambda s: html.escape(s, quote=True)
ver = lambda f: f'/{f}?v=' + hashlib.md5(open(f, 'rb').read()).hexdigest()[:8]
BY = {p['id']: p for p in PROJECTS}
PP = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-play" d="M4 2.5v11l9-5.5z"/><path class="i-pause" d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg>'

def media(name, alt):
    m = M[name]; dim = f'width="{m["w"]}" height="{m["h"]}"'
    if 'd' not in m: return f'<img src="/assets/{name}.webp" {dim} alt="{E(alt)}" loading="lazy" decoding="async">'
    base = f'src="/assets/{name}.mp4" poster="/assets/{name}.jpg" {dim} playsinline preload="none" aria-label="{E(alt)}"'
    return f'<video {base} controls></video>' if m['audio'] else f'<video data-loop {base} muted loop></video>'
ar = lambda n: M[n]['w'] / M[n]['h']

def film(it):
    yid, poster, cap = it[3:].split('|'); m = M[poster]
    return f'<figure class="film"><button type="button" class="yt" data-yt="{yid}" aria-label="Play {E(cap)}"><img src="/assets/{poster}.webp" width="{m["w"]}" height="{m["h"]}" alt="" loading="lazy"><span class="yt-play">{PP}</span></button><figcaption>{E(cap)}</figcaption></figure>'

def live(it):
    url, poster, cap = it[5:].split('|'); m = M[poster]
    return f'<figure class="film live"><button type="button" class="yt" data-play="{url}" aria-label="Start {E(cap.split(".")[0])}"><img src="/assets/{poster}.webp" width="{m["w"]}" height="{m["h"]}" alt="" loading="lazy"><span class="yt-play">{PP}</span></button><figcaption>{E(cap)} <a href="{url}">Open it full screen</a></figcaption></figure>'

def row(items):
    its = [i.split('|') for i in items]; tot = sum(ar(i[0]) for i in its); out = ''
    for n, c, *flag in its:
        clip = f'<div class="wall" data-wall>{media(n, c)}</div>' if flag else media(n, c)
        out += f'<figure class="{"port" if ar(n) < 1 else "land"}" style="--ar:{ar(n):.4f}">{clip}<figcaption>{E(c)}</figcaption></figure>'
    return f'<div class="row" style="--tot:{tot:.3f}">{out}</div>'

def rows_(rows):
    films = [r for r in rows if isinstance(r, str)]
    if len(films) > 1: return ''.join(row(r) for r in rows if not isinstance(r, str)) + '<div class="films">' + ''.join(map(film, films)) + '</div>'
    return ''.join((live(r) if r.startswith('play:') else film(r)) if isinstance(r, str) else row(r) for r in rows)
still = lambda n: f'/assets/{n}.jpg' if 'd' in M[n] else f'/assets/{n}.webp'

def page(path, title, desc, body, og, cls='', extra=''):
    url = SITE + path
    js = {'is-home': 'assets/fx.js', 'is-case': 'assets/case.js'}.get(cls); fx = f'\n<script src="{ver(js)}" defer></script>' if js else ''
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{SITE}/assets/og/{og}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1b1c1f">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>document.documentElement.classList.add('js');try{{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
<link rel="preload" href="/assets/fonts/plex-mono-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/outfit.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{ver('assets/site.css')}">
{extra}</head>
<body class="{cls}">
<a class="skip" href="#main">Skip to content</a>
<header class="top">
<a class="brand" href="/" aria-label="Michael Leng, home">{LOGO}<span>Michael Leng</span></a>
<nav aria-label="Main"><a href="/#work">Work</a><a href="/vibe-coded/">Vibe-coded</a><a href="/#about">About</a><a href="/#contact">Contact</a></nav>
<div class="tools"><button type="button" id="motion" aria-pressed="false" aria-label="Pause all motion" title="Pause all motion">{PP}</button><button type="button" id="theme" aria-label="Switch between dark and light" title="Switch between dark and light"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 2a6 6 0 0 1 0 12z"/></svg></button></div>
</header>
<main id="main">
{body}
</main>
<footer><p>Michael Leng, Brooklyn NY</p><p><a href="{LINKS['linkedin']}">LinkedIn</a><a href="{LINKS['vimeo']}">Vimeo</a><a href="{LINKS['studio']}">Jenseits</a><a href="{LINKS['resume']}">Résumé</a></p></footer>
<script src="{ver('assets/eggs.js')}" defer></script>
<script src="{ver('assets/site.js')}" defer></script>{fx}
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
'''

def trip():
    """What the 3D engine needs to know: the stops, and the shape of every clip."""
    logo = ' '.join(re.findall(r' d="([^"]+)"', LOGO))
    media_ = {k: dict(a=round(m['w'] / m['h'], 4), **({'v': 1} if 'd' in m else {})) for k, m in M.items()}
    media_['reel'] = dict(a=1.7778, v=1)
    return dict(fps=24, seg=SEG, base='', logo=logo, media=media_, stops=[dict(id=i, year=y, title=t, href=h, color=c) for i, y, t, l, a, h, c in STOPS])

def home():
    last = len(STOPS) - 1; rows = ''
    for k, (name, kind, href, col, on, bars, keys) in enumerate(LAYERS):
        bar = ''.join(f'<div class="bar" style="left:{a / last * 100:.3f}%;width:{(b - a) / last * 100:.3f}%">' + ''.join(f'<i style="left:{(x - a) / (b - a) * 100:.2f}%"></i>' for x in keys + [s for s in on if a < s < b and s not in keys]) + '</div>' for a, b in bars)
        label = f'<a href="{href}">{E(name)}</a>' if href else f'<span>{E(name)}</span>'
        rows += f'<li class="layer" data-on="{" ".join(map(str, on))}" style="--c:{col};--k:{k}"><button type="button" class="chip" aria-pressed="true" aria-label="Show {E(name)}" title="Show or hide this layer"></button><div class="lname">{label}<small>{E(kind)}</small></div><div class="lane">{bar}</div></li>\n'
    stops = ''.join(f'<li data-k="{k}" style="--c:{c}"><p class="yr">{E(y or {'careerbuilder':'Freelance','public':'2025 to 2026','amity':'2025 to 2026','picture':'2026','untitled':'2026','next':'From here'}[i])}</p><h2>{E(t)}</h2><p>{E(l)}</p>' + (f'<a class="btn" href="{h}">{E(a)}</a>' if h else '') + '</li>' for k, (i, y, t, l, a, h, c) in enumerate(STOPS) if k)
    chips = ''.join(f'<button type="button" data-fx="{i}" aria-pressed="false">{t}</button>' for i, t in [('split', 'Split'), ('glow', 'Glow'), ('echo', 'Echo'), ('mosaic', 'Mosaic'), ('kaleido', 'Kaleido'), ('tube', 'Tube')])
    ticks = ''.join(f'<span style="left:{k / last * 100:.3f}%"{" class=end" if k == last else ""}>{E(y.replace("Mid-", ""))}</span>' for k, (i, y, *_) in enumerate(STOPS) if y)
    def gallery(rows):
        out = ''
        for r in rows:
            out += f'<div class="row g{len(r)}" style="--tot:{sum(ar(BY[i]["tile"]) for i in r):.3f}">'
            for i in r:
                p = BY[i]; a = ar(p['tile'])
                out += f'<a class="tile {"port" if a < 1 else "land"}" style="--ar:{a:.4f};--c:{p["color"]}" href="/work/{i}/"><div class="shot">{media(p["tile"], p["title"] + ", " + p["kind"].lower())}</div><h3>{E(p["title"])}</h3><p>{E(p["kind"])}</p></a>'
            out += '</div>\n'
        return out
    gal, own = gallery(GALLERY), gallery(OWN)
    loops = ''.join(f'<li>{f"<a href={chr(34)}{h}{chr(34)}>" if h else "<div>"}{media(n, c)}<span>{E(c)}</span>{"</a>" if h else "</div>"}</li>' for n, c, h in LOOPS)
    def piece(v):
        k, n = v.split(':')
        return f'<video data-loop src="/vibe-coded/vid/{n}.mp4" poster="/vibe-coded/img/{n}.jpg" width="896" height="560" muted loop playsinline preload="none"></video>' if k == 'vid' else f'<img src="/assets/{n}.webp" width="{M[n]["w"]}" height="{M[n]["h"]}" alt="" loading="lazy">'
    vibe = ''.join(f'<a class="piece" href="{u}"><div class="shot">{piece(v)}</div><h3>{E(t)}</h3><p>{E(d)}</p></a>' for v, t, d, u in VIBE)
    clients = ''.join(f'<li>{E(c)}</li>' for c in CLIENTS); steps = ''.join(f'<li><h3>{E(a)}</h3><p>{E(b)}</p></li>' for a, b in STEPS)
    rec = ''.join(f'<tr><td>{E(a)}</td><th scope="row">{"<button type=button id=emmy>" + E(b) + "</button>" if b == "Sports Emmy" else E(b)}</th><td>{E(c)}</td></tr>' for a, b, c in RECORD)
    body = f'''<section class="trip" id="reel" data-engine="{ver("assets/journey.js")}" aria-label="A path through my career" style="--n:{last}"><div class="comp" id="comp">
<div class="viewer" id="viewer"><img class="still" id="still" src="/assets/trip/start.jpg" width="1600" height="900" alt=""><canvas id="gl" aria-hidden="true"></canvas>
<ol class="stops" id="stops">{stops}</ol><p class="cue" id="cue">Scroll to travel, or press play</p></div>
<div class="intro"><h1>{E(H1)}</h1><p>{E(INTRO)}</p>
<p class="cta"><a class="btn solid" href="#work">See the work</a><a class="btn" href="{LINKS['resume']}">Résumé</a></p></div>
<div class="fxbar" id="fxbar"><div class="fxs" role="group" aria-label="Effects">{chips}</div>
<div class="fxctl" id="fxctl" hidden><label for="fxamt"><span id="fxname">Split</span><span class="vh"> amount</span></label><input type="range" id="fxamt" min="0" max="100"><output id="fxnum">0</output><label class="exl" for="fxexp">Expression</label><input type="text" id="fxexp" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="fxerr"><button type="button" id="fxclear">Clear</button><p id="fxerr" role="status"></p></div>
<button type="button" class="fxsave" id="sound" aria-pressed="false">Sound<span> off</span></button><button type="button" class="fxsave" id="fxsave" aria-label="Save frame">Save<span> frame</span></button></div>
<div class="tl" id="tl">
<section class="shyp" id="shyp" aria-label="Shy layers" hidden><h2>Shy layers</h2><p id="shyh">Nine things are hidden around this site. The hints are honest.</p><button type="button" class="btn solid" id="party" hidden>Play the party cut</button><ol id="shyl"></ol></section>
<div class="tl-head"><div class="ctl"><button type="button" data-a="prev" aria-label="Previous keyframe"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.5h2v11H3zM13 2.5v11L6 8z"/></svg></button><button type="button" data-a="play" id="play" class="paused" aria-label="Play">{PP}</button><button type="button" data-a="next" aria-label="Next keyframe"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2.5h2v11h-2zM3 2.5v11L10 8z"/></svg></button><button type="button" class="shy" id="shy" aria-expanded="false" aria-controls="shyp" title="Shy layers"><svg viewBox="0 0 24 18" aria-hidden="true"><path fill-rule="evenodd" d="M4.500 11a7.500 8 0 0 1 15 0zM9 6.200a1.300 1.600 0 1 0 .010 0zM15 6.200a1.300 1.600 0 1 0 .010 0z"/><path d="M0 11.500h24V13H0zM10.400 9h3.200v6.900a1.600 1.600 0 0 1-3.200 0z"/><path d="M1 9.500h1.500V15H1zM3 9.500h1.500V15H3zM19.500 9.500H21V15h-1.500zM21.500 9.500H23V15h-1.500z"/></svg><span id="shyn">0/9</span></button><span class="tc" id="tc">00:00:00</span></div><div class="ruler" id="ruler" tabindex="0" role="slider" aria-label="Position in my career" aria-valuemin="0" aria-valuemax="{last}" aria-valuenow="0" aria-valuetext="Start"><i id="cache"></i>{ticks}</div></div>
<ol class="layers" id="layers">
{rows}</ol>
<div class="phw" aria-hidden="true"><div class="ph" id="ph"><b></b></div></div>
</div>
<dialog id="crash" aria-labelledby="crash-t"><form method="dialog"><h2 id="crash-t">This comp quit unexpectedly.</h2><p>You hid every layer, so there was nothing left to render. Your last autosave is from three weeks ago.</p><button class="btn solid">Restore it anyway</button></form></dialog>
<div class="lettering" id="lettering" hidden>{LOGO}</div>
</div></section>
<section class="work" id="work"><div class="head"><h2>Work</h2><p>Every piece is shown in the shape it was made for, from phone screens to a 40-foot wall.</p></div>
{gal}</section>
<section class="loops" id="archive"><div class="head"><h2>From the archive</h2><p>Loops off the broadcast reel, built for CBS Sports, plus one for Infor. Move across a clip to scrub it.</p></div><ul class="reelstrip" tabindex="0" aria-label="Archive loops">{loops}</ul></section>
<section class="work own" id="own"><div class="head"><h2>My own work</h2><p>A film, a novel and two pieces that run live in the browser. This is where I try things first.</p></div>
{own}</section>
<section class="vibe" id="vibe"><div class="head"><h2>Vibe-coded</h2><p>Pieces I design and direct, then build with AI. They all run live in the browser.</p></div>
<div class="pieces">{vibe}</div><p class="more"><a class="btn" href="/vibe-coded/">Open the vibe-coded page</a></p></section>
<section class="about" id="about"><h2>About</h2><div class="prose">{''.join(f'<p>{E(x)}</p>' for x in ABOUT)}</div>
<table><caption class="vh">Experience, recognition and education</caption><tbody>{rec}</tbody></table></section>
<section class="ways"><h2>How I work</h2><ol class="flow">{steps}</ol><h2>Seen on and made for</h2><ul class="clients">{clients}</ul></section>
<section class="contact" id="contact"><h2>Contact</h2><p>{E(CONTACT)}</p><p class="mail"><!--contact--><a class="btn solid" href="{LINKS['linkedin']}">Message me on LinkedIn</a><!--/contact--></p></section>
<script type="application/json" id="edl">{json.dumps(trip(), ensure_ascii=False, separators=(',', ':'))}</script>'''
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'Person', 'name': 'Michael Leng', 'jobTitle': 'Senior Designer', 'url': SITE, 'worksFor': {'@type': 'Organization', 'name': 'Yahoo Finance'}, 'award': 'Sports Emmy 2016, Best Technical Team', 'sameAs': [LINKS['linkedin'], LINKS['vimeo'], LINKS['studio']]})
    return page('/', 'Michael Leng, motion designer', H1 + ' ' + INTRO, body, 'home', 'is-home', f'<script type="application/ld+json">{ld}</script>\n')

def case(k, p):
    nx = PROJECTS[(k + 1) % len(PROJECTS)]
    txt = lambda h, t='': f'<div class="txt"><h2>{E(h)}</h2>' + (f'<p>{E(t)}</p>' if t else '') + '</div>'
    ch = lambda name, inner, cls='': f'<section class="beat {cls}" data-ch="{E(name)}">{inner}</section>\n'
    facts = ''.join(f'<div><dt>{E(a)}</dt><dd>{E(b)}</dd></div>' for a, b in p['facts'])
    hero = ''.join(media(n, '').replace('aria-label=""', 'aria-hidden="true"') for n in p['hero'])
    story = '<ol class="story">' + ''.join(f'<li><h3>{h}</h3><p>{E(t)}</p></li>' for h, t in zip(('Brief', 'Process', 'Outcome'), p['story'])) + '</ol>'
    if p.get('stats'): story += '<dl class="stats">' + ''.join(f'<div><dt>{E(a)}</dt><dd>{E(b)}</dd></div>' for a, b in p['stats']) + '</dl>'
    secs = ''
    for h, t, rows, *steps in p['body']:
        m = rows_(rows)
        if steps: m = f'<div class="stepped">{m}<ol class="steps">' + ''.join(f'<li><h3>{E(a)}</h3><p>{E(b)}</p></li>' for a, b in steps[0]) + '</ol></div>'
        secs += ch(h, txt(h, t) + m)
    img, safe, pins = p['frame']; m = M[img]
    dots = ''.join(f'<button type="button" class="pin" style="left:{x}%;top:{y}%" data-pin="{i}" aria-label="{i}. {E(n)}">{i}</button>' for i, (x, y, n, _) in enumerate(pins, 1))
    notes = ''.join(f'<li data-pin="{i}"><h3>{E(n)}</h3><p>{E(d)}</p></li>' for i, (_, _, n, d) in enumerate(pins, 1))
    sw = ''.join(f'<button type="button" class="sw" style="--s:{c};flex-grow:{max(v, 11)}" data-hex="{c}" aria-label="Copy {c}, {v} percent of the sampled area"><i></i><b>{c}</b><span>{v}%</span></button>' for c, v in p['palette'])
    brk = txt('Breakdown', 'How one key frame is built, and the colors sampled from the finished work. Point at the frame to pick a color, then click or tap to copy it.')
    brk += f'''<div class="anat {"tall" if m["w"] < m["h"] else ""}" style="--ar:{m["w"] / m["h"]:.4f}"><div class="fr" data-pick><img src="{still(img)}" width="{m["w"]}" height="{m["h"]}" alt="{E(p["title"])}, annotated key frame" loading="lazy">{'<span class="safe" aria-hidden="true"></span>' if safe else ''}{dots}</div>
<div class="notes"><ol>{notes}</ol><p class="info" aria-hidden="true"><i id="ichip"></i><span id="ihex">#------</span><span id="irgb">R --- G --- B ---</span></p>{'<button type="button" class="btn" id="safe" aria-pressed="false">Show title safe</button>' if safe else ''}</div></div>
<div class="pal">{sw}</div>'''
    cred = '<dl class="cred">' + ''.join(f'<div><dt>{E(a)}</dt><dd>{E(b)}</dd></div>' for a, b in p['credits']) + '</dl>'
    strip = ''.join(f'<li><a href="/work/{q["id"]}/" style="--c:{q["color"]}"{" aria-current=page" if q is p else ""}><img src="{still(q["tile"])}" width="{M[q["tile"]]["w"]}" height="{M[q["tile"]]["h"]}" alt="" loading="lazy"><span>{E(q["title"])}</span></a></li>' for q in PROJECTS)
    body = f'''<nav class="chaps" id="chaps" aria-label="Chapters" style="--c:{p['color']}"></nav>
<article class="case" style="--c:{p['color']}">
<header class="case-hero" data-ch="Overview"><div class="hm n{len(p['hero'])}{' '+p['pos'] if p.get('pos') else ''}">{hero}</div><div class="ht"><p class="crumb"><a href="/#work">Work</a><span>{E(p['kind'])}</span></p><h1>{E(p['title'])}</h1><p class="lede">{E(p['lede'])}</p></div></header>
<dl class="facts">{facts}</dl>
<div class="lead">{rows_(p['reel'])}</div>
{ch('How it went', txt('How it went') + story)}{secs}{ch('Breakdown', brk, 'brk')}{ch('Credits', txt('Credits') + cred, 'credits')}</article>
<nav class="next" aria-label="More work" style="--c:{nx['color']}"><div class="txt"><h2>All the work</h2></div><ul class="strip">{strip}</ul>
<a class="next-a" href="/work/{nx['id']}/"><div class="shot">{media(nx['tile'], '')}</div><div><p>Next project</p><h2>{E(nx['title'])}</h2><p>{E(nx['kind'])}</p></div></a></nav>'''
    return page(f'/work/{p["id"]}/', f'{p["title"]}, {p["kind"][0].lower() + p["kind"][1:]} by Michael Leng', p['lede'], body, p['id'], 'is-case')

def write(f, s):
    os.makedirs(os.path.dirname(f) or '.', exist_ok=True); open(f, 'w').write(s)
write('index.html', home())
for k, p in enumerate(PROJECTS): write(f'work/{p["id"]}/index.html', case(k, p))
write('404.html', page('/404', 'Page not found, Michael Leng', 'That page doesn’t exist.', '<div class="bars" aria-hidden="true">' + ''.join(f'<i style="--c:{c};--k:{k}"></i>' for k, c in enumerate(['#eceef1','#ffd54a','#2ec4d6','#00d64f','#c15cff','#ff5a36','#4f7cff'])) + '</div><section class="lost"><h1>Missing footage.</h1><p>That page doesn’t exist, or it moved when the site was rebuilt.</p><p class="cta"><a class="btn solid" href="/">Back to the reel</a><a class="btn" href="/#work">See the work</a></p></section>', 'home', 'is-lost'))
urls = ['/', '/vibe-coded/'] + [f'/work/{p["id"]}/' for p in PROJECTS]
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{SITE}{u}</loc></url>' for u in urls) + '</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n')
print('built', len(urls), 'pages')
