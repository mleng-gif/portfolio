"""All the words on the site. Edit here, then run `python3 tools/build.py`.
The contact address is not kept in this repo: see tools/contact.mjs."""
LINKS = dict(resume='https://www.jenseits.xyz/resume.pdf', linkedin='https://www.linkedin.com/in/michaelleng', vimeo='https://vimeo.com/mleng', studio='https://www.jenseits.xyz')
H1 = 'Michael Leng is an Emmy-winning motion designer.'
INTRO = 'I build design systems for broadcast, brand and editorial, then turn them into tools teams run without me. Now at Yahoo Finance, and teaching at Parsons.'

from cases import PROJECTS
# Gallery rows keep every piece at the shape it was delivered in.
OWN = [['in-the-picture','ask-me-in-ten-years'],['yuanfen','untitled']]
GALLERY = [['cbs','cash-app'],['ms-max'],['careerbuilder','fubo'],['public','verneek'],['pbs-space-time','intuit']]

# Small loops from the archive: (clip, caption, link)
LOOPS = [('cbs/packers','Team transition, Packers','/work/cbs/'),('cbs/watson','Player title, Deshaun Watson','/work/cbs/'),('cbs/seahawks','Team transition, Seahawks','/work/cbs/'),('cbs/minshew','Player title, Minshew Mania','/work/cbs/'),
 ('cbs/steelers','NFL transition, Steelers','/work/cbs/'),('cbs/newyear','New Year greeting','/work/cbs/'),('cbs/cardinals','Team transition, Cardinals','/work/cbs/'),('cbs/player','Player transition, Larry Fitzgerald','/work/cbs/'),
 ('cbs/bengals','Team transition, Bengals','/work/cbs/'),('cbs/thanksgiving','Thanksgiving greeting','/work/cbs/'),('cbs/turkey','Thanksgiving transition','/work/cbs/'),('archive/ion','Infor ION, brand loop','')]

# Vibe-coded pieces on the home page: (clip or still, title, line, link)
VIBE = [('vid:askmikey','Ask me about Mikey','Talk to Morbius, my AI, and watch a constellation of my life light up as it answers.','https://ask-mikey.vercel.app'),
 ('vid:tags','Tags','64 forum signatures from the mid-2000s, hung in a gallery you fly through.','https://tags-dusky.vercel.app'),
 ('img:lab/spacetype','Space Type Generator','Any line of type wrapped around twelve 3D forms, from cylinder to vortex.','https://claude.ai/public/artifacts/2a4f0a90-1497-4161-8b1f-12673e67f126'),
 ('vid:resonance','Resonance','A personal operating system drawn as a field of particles.','https://mikey-resonance.vercel.app'),
 ('vid:azul','Azul','A black opal from the novel that answers your questions in fragments.','https://claude.ai/artifact/YCYQVM46dQNZ29xzNwAD6h'),
 ('vid:grain','Grain','Twenty grainy gradient shaders, with a live editor.','https://claude.ai/artifact/UrYB2RSTeqkczYEA4LGYu2'),
 ('vid:polar','Polar Calendar','A Google Calendar drawn live on a polar grid, in five palettes.','https://claude.ai/artifact/STaDybhZJJArWfGQenB2Ux'),
 ('vid:ccengine','Covered Call Engine','An options-income desk set like a weekly broadsheet.','https://cc-engine.vercel.app'),
 ('vid:tax','NYC Tax Scale','Every tax on a New York paycheck, for any ZIP code and filing status.','https://claude.ai/artifact/3aYUj5LZSpF55DjNexPh2S')]

CLIENTS = ['CBS Sports','Yahoo','Fox','Google','Hulu','Marvel Entertainment','T-Mobile','Cash App','Intuit','Public.com','Fubo TV','PBS','New York Jets','The Belmont Stakes','Tishman Speyer','SC Johnson','UnitedHealthcare','Trulia','WGN','CareerBuilder','Verneek','Kinky Boots','Beech-Nut','SEI','Infor','The MAX']
STEPS = [('Frame','Style frames and motion tests that settle the look before anything is built.'),('Prototype','The idea moving in a browser or a comp early, so feedback lands on the real thing.'),('Build','After Effects and Cinema 4D, or Three.js, GLSL and React, whichever the screen needs.'),('Ship','A broadcast package your team can run, or a deployed URL with handoff notes.')]

ABOUT = ['My background is broadcast. At CBS Sports I was part of the team that redesigned the entire on-air package and launched it at Super Bowl 50. That work taught me how to build visual systems that hold up under pressure, at scale and on deadline.',
 'At Fubo TV and Public.com that meant motion systems and templates that other people could run on their own. At Yahoo Finance I’m the design lead for the visual systems behind the live shows, the editorial charts and social.',
 'I work in After Effects, Cinema 4D and Figma, and I write the code when the screen is a browser: Three.js, GLSL, React. Kling, Higgsfield, Midjourney and ElevenLabs are part of the pipeline too. I teach motion graphics and AI-assisted production at Parsons, and I run Jenseits, my Brooklyn studio for experiments.']
RECORD = [('2026 to now','Yahoo Finance','Senior Designer, design lead for visual systems'),('2025 to 2026','Public.com','Senior Brand & Motion Designer'),('2019 to 2025','Fubo TV','Art Director, Motion Design'),('2014 to 2019','CBS Sports','Designer and animator, then lead designer'),('2023 to now','Jenseits LLC','Founder'),('2022 to now','Parsons School of Design','Part-time faculty'),('2016','Sports Emmy','Best Technical Team, CBS Sports, Super Bowl 50'),('2013','Parsons School of Design','BFA Communication Design'),('2013','21_21 Design Sight, Tokyo','Color-Hunting exhibition, directed by Dai Fujiwara'),('2013','Crossing Screens','Exhibition, Sheila C. Johnson Design Center')]
CONTACT = 'Questions about the work, a design system you’re building, teaching or a talk: write to me.'

# The path in the playback window. One entry per keyframe, in order. `id` picks the 3D world in tools/journey/worlds.js.
# (id, year on the ruler, title, line, link text, link, color). Yahoo Finance has no pictures on purpose.
STOPS = [
 ('start','','Michael Leng','','','','#5ba4ff'),
 ('tags','Mid-2000s','Forum signatures','This is where it started: 64 signatures for internet forums.','Fly through all 64','https://tags-dusky.vercel.app','#ff8fc6'),
 ('parsons','2013','Parsons','BFA in Communication Design. Since 2022 I’ve been back to teach motion graphics.','','','#ff4a3a'),
 ('cbs','2014','CBS Sports','Five years in broadcast, from designer and animator to lead designer.','Open the case study','/work/cbs/','#4f7cff'),
 ('pbs','2015','PBS Space Time','The original look of the show, and the diagrams that explained it.','Open the case study','/work/pbs-space-time/','#c9b8ff'),
 ('sb50','2016','Super Bowl 50','Our CBS Sports redesign launched here, and the team won a Sports Emmy.','Open the case study','/work/cbs/','#ffb52e'),
 ('max','2018','The MAX','A film template for a 10 by 40 foot museum wall in Meridian, Mississippi.','Open the case study','/work/ms-max/','#5fd6e6'),
 ('fubo','2019','Fubo Sports Network','Six years as art director, starting with the look of a brand-new channel.','Open the case study','/work/fubo/','#ff5a36'),
 ('intuit','2021','Intuit','Four engineers, filmed at home on green screen, dropped into a sci-fi world.','Open the case study','/work/intuit/','#2ec4d6'),
 ('cash','2022','Cash App','One animation system, 98 finished ads, under three weeks.','Open the case study','/work/cash-app/','#00d64f'),
 ('careerbuilder','','CareerBuilder','Six spots where the type does all the work.','Open the case study','/work/careerbuilder/','#ffb224'),
 ('verneek','2024','Verneek','Working out what the voice of an AI could look like.','Open the case study','/work/verneek/','#c15cff'),
 ('yuanfen','2025','yuánfèn','Two particle souls and an exchange that can’t be undone. Design, code and score.','See the piece','/work/yuanfen/','#ff6b7a'),
 ('public','','Public.com','A motion system for the brand, then the launch of its AI products.','Open the case study','/work/public/','#5ba4ff'),
 ('amity','','Ask Me in Ten Years','My novel, built out as a world: a sealed island, five divine beasts, and rules before any art.','See the world','/work/ask-me-in-ten-years/','#d8485a'),
 ('yahoo','2026','Yahoo Finance','Where I am now: design lead for the visual systems behind the live shows, the editorial charts and social.','','','#a98bff'),
 ('picture','','In the Picture','My first AI-animated short. A raccoon, a lava lamp and a photographer who is never in her own photos.','Watch the film','/work/in-the-picture/','#ff9a3c'),
 ('untitled','','Untitled (I–VIII)','A universe that learns how you move, then a black hole takes it apart.','See the piece','/work/untitled/','#2ed4e1'),
 ('next','','What’s next','More pieces, built with AI and running live in the browser. The rest of this path isn’t drawn yet.','See all eleven','/vibe-coded/','#ff5c8d'),
]
SEG = 6.5   # seconds between keyframes at normal playback
# Timeline layers: (name, kind, link, color, stops this layer switches on and off, bars as [from, to] in keyframe numbers, extra keyframes)
LAYERS = [
 ('Michael Leng','Lettering','','var(--ink)',[0],[[0,.55]],[]),
 ('Forum signatures','Where it started','https://tags-dusky.vercel.app','#ff8fc6',[1],[[.6,1.5]],[]),
 ('Parsons','Student, then faculty','','#ff4a3a',[2],[[1.6,2.5],[9,18]],[]),
 ('CBS Sports','Designer to lead designer','/work/cbs/','#4f7cff',[3,5],[[3,7]],[5]),
 ('PBS Space Time','Show identity','/work/pbs-space-time/','#c9b8ff',[4],[[3.6,4.4]],[]),
 ('The MAX','Museum media wall','/work/ms-max/','#5fd6e6',[6],[[5.6,6.4]],[]),
 ('Fubo','Art director','/work/fubo/','#ff5a36',[7],[[7,12.5]],[]),
 ('Intuit','Employer brand films','/work/intuit/','#2ec4d6',[8],[[7.6,8.4]],[]),
 ('Cash App','Ad system','/work/cash-app/','#00d64f',[9],[[8.6,9.4]],[]),
 ('CareerBuilder','Kinetic type campaign','/work/careerbuilder/','#ffb224',[10],[[9.6,10.4]],[]),
 ('Verneek','AI brand identity','/work/verneek/','#c15cff',[11],[[10.6,11.4]],[]),
 ('Public.com','Brand and motion designer','/work/public/','#5ba4ff',[13],[[12.5,14.6]],[]),
 ('Yahoo Finance','Design lead, now','','#a98bff',[15],[[15,18]],[]),
 ('My own work','Film, novel, live pieces','/#own','#ff6b7a',[12,14,16,17,18],[[11.6,18]],[]),
]
