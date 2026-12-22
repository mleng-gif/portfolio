# mlengco.vercel.app

Michael Leng's portfolio, built as an After Effects comp. The playback window on the home page is a 3D path through his career: scroll, press play or drag the playhead to travel it. The timeline underneath is the career itself, with a keyframe at every stop.

Plain static files. The built pages are committed, and Vercel deploys them on push.

| To change | Edit | Then run |
| --- | --- | --- |
| Case studies: copy, facts, clips, order | `tools/cases.py` | `python3 tools/build.py` |
| Home, About, links, gallery | `tools/content.py` | `python3 tools/build.py` |
| The stops on the path: years, copy, links, timeline bars | `STOPS` and `LAYERS` in `tools/content.py` | `python3 tools/build.py` |
| The 3D worlds | `tools/journey/worlds.js` (client work), `own.js` (my own work), `detail.js` (set dressing), `props.js` (phones, lights, floors, people, lettering) | `cd tools/journey && npm i && npm run build && cd ../.. && python3 tools/build.py` |
| Camera, motion path, lens | `tools/journey/engine.js` | `cd tools/journey && npm i && npm run build && cd ../.. && python3 tools/build.py` |
| The reel edit (plays on the last screen) | `EDL` in `tools/reel.py` | `python3 tools/reel.py && python3 tools/build.py` |
| Clips and stills | `tools/media.py` | `python3 tools/media.py <jenseits assets> <originals>` |
| Look and behaviour | `assets/site.css`, `assets/site.js`, `assets/case.js` (case pages) | `python3 tools/build.py` |

The 3D engine loads after the page. Browsers without WebGL get a still for each stop from `assets/trip`, and visitors who ask for less motion jump from stop to stop. `tools/journey/lab.html` opens any world on its own: serve the repo and call `shot(seconds)`.

The contact address isn't stored in the repo. Set `CONTACT_EMAIL` in the Vercel project's environment variables and `tools/contact.mjs` adds it at deploy time. Without it, the contact section shows a LinkedIn button.
