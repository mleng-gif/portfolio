"""All the words on the site. Edit here, then run `python3 tools/build.py`.
The contact address is not kept in this repo: see tools/contact.mjs."""
LINKS = dict(resume='https://www.jenseits.xyz/resume.pdf', linkedin='https://www.linkedin.com/in/michaelleng', vimeo='https://vimeo.com/mleng', studio='https://www.jenseits.xyz')
H1 = 'Michael Leng is an Emmy-winning motion designer.'
INTRO = 'I build design systems for broadcast, brand and editorial, then turn them into tools teams run without me. Now at Yahoo Finance, and teaching at Parsons.'

# color = the layer label. kind = the short line under the title.
PROJECTS = [
 dict(id='cbs', title='CBS Sports', kind='Broadcast package', color='#4f7cff', tile='cbs/nfl',
  lede='A full redesign of the CBS Sports on-air package. It launched during Super Bowl 50 and won a Sports Emmy, then carried into college football studios, NFL transitions and title design.',
  facts=[('Role','Designer and animator, then lead designer'),('Years','2014 to 2019'),('Recognition','Sports Emmy 2016, Best Technical Team'),('Audience','100M+ viewers')],
  body=[
   ('The job','Rework the look of the entire CBS Sports broadcast package, then launch the new design language at the Super Bowl. I was a designer and animator on the package, and later led the college football studio redesign.',[['cbs/nfl|NFL on CBS, team transition bump']]),
   ('One transition, every team','The shield breaks into the package’s own lines and type. Each version takes the team’s colors and logo inside the same framework.',[['cbs/packers|Packers','cbs/seahawks|Seahawks','cbs/cardinals|Cardinals']]),
   ('Super Bowl LIII runout','A three-sided prism built in Cinema 4D and keyed to the left of the live shot. It turns from the player to the team to the record: a ninth Super Bowl appearance and five wins.',[['cbs/brady|Tom Brady runout, Super Bowl LIII','cbs/eye|Network eye transition']]),
   ('College football studio','I led the redesign of the studio where the pregame, halftime and postgame shows are filmed. A smoother animation language simplified the monitors and sped up production.',[['cbs/studio|Studio backplate, Inside College Football'],['cbs/rankings|Top 25 rankings','cbs/matchups|Today’s matchups']]),
   ('Titles','Player titles and transitions for the NFL on CBS, each drawn in its own style.',[['cbs/minshew|Minshew Mania','cbs/watson|Deshaun Watson'],['cbs/player|Player transition, Larry Fitzgerald']]),
  ]),
 dict(id='fubo', title='Fubo Sports Network', kind='Channel identity', color='#ff5a36', tile='fubo/slate',
  lede='The launch identity for a brand-new streaming sports channel, built as one modular motion system that producers could run themselves.',
  facts=[('Role','Art director, animator, designer'),('Years','2019 to 2025'),('Scope','Lower thirds, score bugs, transitions, show opens, slates'),('Client','Fubo TV')],
  body=[
   ('The job','A new channel with hours of original programming every week needed an identity that could stand next to networks with decades of history. I led ideation, art direction and the build of the brand library.',[['fubo/channel|Channel slate']]),
   ('Slates that move','The rings spin up, the words type through the bracket, then the frame holds for the break. The movies channel wipes in and out on gold bars.',[['fubo/slate|Fubo Sports Network break slate','fubo/movies-slate|Fubo Movies break slate']]),
   ('Call It a Night','The late show with Julie Stewart-Binks: torn paper, a neon bracket and the New York skyline, carried through the open, transitions and lower thirds.',[['fubo/night-open|Show open','fubo/night-wipe|Paper-tear transition']]),
   ('Man Cave Movies','An identity for the action-movie block. The arch mark reads as a cave mouth, a doorway and a lens, and the transition resolves on it in 16:9 and 9:16.',[['fubo/mancave|Transition, 16:9','fubo/mancave-v|9:16 cut'],['fubo/epg|Program guide key art','fubo/explore|An earlier logo direction']]),
   ('Shows and logos','Opens and logo animations across the channel’s original programming.',[['fubo/news|Fubo News open','fubo/football|Football Report'],['fubo/logo-ring|Logo animation, ring','fubo/logo-bracket|Logo animation, brackets']]),
  ]),
 dict(id='public', title='Public.com', kind='Brand motion system', color='#5ba4ff', tile='public/keynote',
  lede='Public had a strong identity and no repeatable motion. I built the motion system, starting with ad templates, then used it to launch the company’s AI products.',
  facts=[('Role','Senior Brand & Motion Designer'),('Years','2025 to 2026'),('Scope','Motion system, ad templates, keynotes, launch films'),('Result','Several ads reached multi-million impressions')],
  body=[
   ('The Agentic Brokerage','The keynote film that introduced Public’s AI investing products. The hard part was making the software feel legible, so the motion explains how the system works instead of decorating it.',['yt:p7KujM7Pbng|public/film|The Agentic Brokerage, keynote film','yt:2hS2eX4Cs0Y|public/film-agents|AI agents for investing, companion film']),
   ('Agent, analysis, assets, action','One sequence carries the whole idea: an agent hands work to a swarm, the swarm narrows the field, and the portfolio comes out the other side.',[['public/swarms|The swarms sequence']]),
   ('A system that scales','Frosted-glass panels, deeper product demos and explainers, all built from the same parts across two versions of the keynote.',[['public/keynote|Keynote, product demo','public/explainer|Explainer, talent and interface'],['public/frame-prompt|Styleframe, the prompt','public/frame-recap|Styleframe, agent recap']]),
   ('Generated Assets','A 30-second spot where one prompt becomes a 44-stock index, then gets backtested and narrowed in plain language. A second spot is written as an investor’s train of thought.',[['public/assets-spot|Generated Assets, 30-second spot'],['public/monologue|Inner Monologue, 30-second spot']]),
   ('Ad templates first','Templates for every ad came before anything else, then variable creative on top: user-made footage, explainers and partner work for the growth team.',[['public/ad-1|Rebates and fees','public/ad-2|Options savings','public/ad-3|Rebate payment']]),
  ]),
 dict(id='cash-app', title='Cash App', kind='Ad system', color='#00d64f', tile='cash/card',
  lede='One animation system that turned out 98 finished ads in under three weeks, across headlines, palettes and products.',
  facts=[('Role','Lead animator, systems designer'),('Year','2022'),('Delivered','98 assets in 16:9 and 9:16, in under three weeks'),('Team','Thao Le, producer. Yaya Xu, designer')],
  body=[
   ('The job','Cash App wanted to test messaging, color and features across social all at once. Making one good ad was the easy part. The work was building something that could make all of them.',[['cash/invest|Investing, 16:9']]),
   ('Swap a headline, the animation adapts','Expression-controlled After Effects templates: change the headline, the palette or the product and the timing holds.',[['cash/bitcoin|Bitcoin, black','cash/card|Cash Card, yellow','cash/boost|Cash back, black','cash/btc101|Bitcoin 101, black']]),
   ('The line','A single stroke draws through every ad and ties the set together. These studies tested how loose it could get.',[['cash/stroke-1|Study 1','cash/stroke-2|Study 2','cash/stroke-3|Study 3','cash/stroke-4|Study 4']]),
   ('The matrix','96 combinations of message, feature and color, mapped and tracked.',[['cash/matrix|The production matrix']]),
  ]),
 dict(id='ms-max', title='The MAX', kind='Museum media wall', color='#8f7bff', tile='max/wall',
  lede='A 10 by 40 foot media wall at the Mississippi Arts + Entertainment Experience, where one motion template turns each of the state’s cultural icons into a film.',
  facts=[('Role','Lead animator, designer, compositor'),('Client','Gallagher Design'),('Format','4608 × 1728, delivered as two halves'),('Status','Permanent installation in Meridian, Mississippi')],
  body=[
   ('The job','Portraits of Mississippi’s icons for a wall visitors walk alongside, so it has to read up close and from across the room. I led animation, production, rendering and delivery.',[['max/wall|Oprah Winfrey, with Shonda Rhimes’ quote and the archival photo landing on the globe']]),
   ('One template, every icon','Every film runs the same beats, so a new icon drops straight in. A wall of faces scatters into particles, the particles form a globe, the icon’s peers orbit in, and the globe hands off to the next person.',[['max/scatter|The wall of faces scatters into the globe'],['max/orbit|Tennessee Williams’ peers orbit in'],['max/handoff|The next icon is pulled from the wall']]),
   ('Same frame, new story','Four films came from the template: Elvis Presley, Morgan Freeman, Oprah Winfrey and Tennessee Williams.',[['max/freeman|Morgan Freeman with Tim Robbins, Rita Moreno and Denzel Washington']]),
  ]),
 dict(id='intuit', title='Intuit', kind='Employer brand films', color='#2ec4d6', tile='intuit/notifications',
  lede='Four engineers, filmed at home on green screen during the pandemic and composited into a sci-fi world, to show top tech talent a different side of Intuit.',
  facts=[('Role','Lead designer, animator, compositor'),('Year','2021'),('Delivered','16 assets and 4 hero films'),('Timeline','About five weeks')],
  body=[
   ('The job','Make Intuit a real option for top engineers, and show it as more than a tax software brand. I pushed for something closer to a title sequence than a recruiting video.',[['intuit/justin|Final frame, Justin']]),
   ('Green screen to sci-fi','We directed all four engineers remotely, in four different locations. Projected code and a holographic ring pull the footage into one place.',[['intuit/justin-raw|What the camera saw','intuit/justin-b|The finished shot']]),
   ('Out in the world','The campaign ran on Volta charging screens and taxi tops.',[['intuit/topper|Animated taxi topper'],['intuit/volta|Volta screen, San Francisco','intuit/taxi|Taxi tops']]),
   ('Also for Intuit','TurboTax, QuickBooks and Mint notifications stacking into the master brand.',[['intuit/notifications|Brand animation, 2021']]),
  ]),
 dict(id='careerbuilder', title='CareerBuilder', kind='Kinetic type campaign', color='#ffb224', tile='careerbuilder/stress',
  lede='Six social spots about how stressful job hunting is, told almost entirely in type.',
  facts=[('Role','Creative direction, design, animation'),('Agency','Decoded'),('Delivered','Six 4:5 spots'),('Ran on','Instagram, Facebook, LinkedIn')],
  body=[
   ('The job','CareerBuilder needed to feel new to a younger audience. The team at Decoded made a smart call: job hunting is stressful, so say so.',[['careerbuilder/stress|Job hunting stress','careerbuilder/skills|Valuable skills','careerbuilder/hunt|Starting the hunt']]),
   ('Type does the work','Bold type and bright color carry the whole story. Condensed caps stack, repeat and jam the frame until it feels like the thing it’s describing.',[['careerbuilder/salary|Salary negotiation','careerbuilder/balance|Work-life balance','careerbuilder/growth|Vertical growth']]),
  ]),
 dict(id='pbs-space-time', title='PBS Space Time', kind='Show identity', color='#c9b8ff', tile='pbs/title',
  lede='The original identity and episode animation for the PBS Digital Studios astrophysics series.',
  facts=[('Role','Original designer, animator'),('Year','2015'),('Studio','Kornhaber Brown'),('Audience','700K+ subscribers at the time')],
  body=[
   ('The job','A new weekly show about astrophysics, hosted by Gabe Perez-Giz. It had to be engaging to look at without dumbing anything down.',[['pbs/title|Title card']]),
   ('The picture is the explanation','With black holes and orbits, a diagram isn’t decoration. The show runs on a flat, labeled style that could be animated for every weekly episode.',[['pbs/diagram|Satellite dish to Earth’s rotation']]),
   ('Watch an episode','Both play right here.',['yt:AwwIFcdUFrE|pbs/ep-edge|What happens at the edge of the universe?','yt:YycAzdtUIko|pbs/ep-illusion|Are space and time an illusion?']),
  ]),
 dict(id='verneek', title='Verneek', kind='AI brand identity', color='#c15cff', tile='verneek/orb',
  lede='Brand work for an AI startup, built around one question: what does a conversational AI brain look like?',
  facts=[('Role','Senior brand designer'),('Year','2024'),('Scope','Brand development, asset ideation, direction'),('Client','Verneek')],
  body=[
   ('The mark, assembling','Particles find each other and become the logo, then an iridescent brain comes alive inside it.',[['verneek/wordmark|Wordmark animation'],['verneek/mark|Logo build','verneek/loop|Iridescent loop','verneek/orb|Composite orb']]),
   ('Orb studies','Iterations on the voice of AI, and what it might look like.',[['verneek/aurora|Aurora study','verneek/lockup|Mark and wordmark'],['verneek/scene-1|In context, scene 1','verneek/scene-2|In context, scene 2']]),
  ]),
]
# Gallery rows keep every piece at the shape it was delivered in.
GALLERY = [['cbs','cash-app'],['ms-max'],['careerbuilder','fubo'],['public','verneek'],['pbs-space-time','intuit']]

VIBE = [('yuanfen','yuánfèn','Two particle souls that trade pieces of each other, scored live.','https://yuanfen-nu.vercel.app'),
 ('void','Untitled (I–VIII)','A universe that learns how you move, then a black hole takes it apart.','https://void-beryl-rho.vercel.app'),
 ('askmikey','Ask me about Mikey','My AI answers questions about me while a constellation lights up.','https://ask-mikey.vercel.app'),
 ('tags','Tags','64 forum signatures I made in the mid-2000s, hung in a gallery you fly through.','https://tags-dusky.vercel.app')]

ABOUT = ['My background is broadcast. At CBS Sports I was part of the team that redesigned the entire on-air package and launched it at Super Bowl 50. That work taught me how to build visual systems that hold up under pressure, at scale and on deadline.',
 'At Fubo TV and Public.com that meant motion systems and templates that other people could run on their own. At Yahoo Finance I’m the design lead for the visual systems behind the live shows, the editorial charts and social.',
 'I work in After Effects, Cinema 4D and Figma, and I write the code when the screen is a browser: Three.js, GLSL, React. Kling, Higgsfield, Midjourney and ElevenLabs are part of the pipeline too. I teach motion graphics and AI-assisted production at Parsons, and I run Jenseits, my Brooklyn studio for experiments.']
RECORD = [('2026 to now','Yahoo Finance','Senior Designer, design lead for visual systems'),('2025 to 2026','Public.com','Senior Brand & Motion Designer'),('2019 to 2025','Fubo TV','Art Director, Motion Design'),('2014 to 2019','CBS Sports','Designer and animator, then lead designer'),('2023 to now','Jenseits LLC','Founder'),('2022 to now','Parsons School of Design','Part-time faculty'),('2016','Sports Emmy','Best Technical Team, CBS Sports, Super Bowl 50'),('2013','Parsons School of Design','BFA Communication Design')]
CONTACT = 'Questions about the work, a design system you’re building, teaching or a talk: write to me.'
