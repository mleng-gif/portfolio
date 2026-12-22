# mlengco.vercel.app

Michael Leng's portfolio, built as an After Effects comp: the home page is a working timeline, and every project is a layer in the reel.

Plain static files. The built pages are committed, and Vercel deploys them on push.

| To change | Edit | Then run |
| --- | --- | --- |
| Case studies: copy, facts, clips, order | `tools/cases.py` | `python3 tools/build.py` |
| Home, About, links, gallery | `tools/content.py` | `python3 tools/build.py` |
| The reel edit | `EDL` in `tools/reel.py` | `python3 tools/reel.py && python3 tools/build.py` |
| Clips and stills | `tools/media.py` | `python3 tools/media.py <jenseits assets> <originals>` |
| Look and behaviour | `assets/site.css`, `assets/site.js`, `assets/case.js` (case pages) | `python3 tools/build.py` |

The contact address isn't stored in the repo. Set `CONTACT_EMAIL` in the Vercel project's environment variables and `tools/contact.mjs` adds it at deploy time. Without it, the contact section shows a LinkedIn button.
