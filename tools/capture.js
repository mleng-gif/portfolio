// Needs a local server for the built site: node tools/capture.js http://127.0.0.1:8802 <tmp dir>
// Makes the home share card and the site's own entry on the vibe-coded page.
const { chromium } = require('playwright'); const [, , base, tmp] = process.argv;
(async () => {
  const b = await chromium.launch();
  const open = async (w, h) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(1200); await p.click('#play'); return p };
  const at = (p, f) => p.evaluate(f => new Promise(r => { const v = document.querySelector('#rv'); v.pause(); v.addEventListener('seeked', () => setTimeout(r, 60), { once: true }); v.currentTime = (f + .5) / 24 }), f);
  let p = await open(1200, 630); await at(p, 300); await at(p, 84); await p.screenshot({ path: 'assets/og/home.jpg', type: 'jpeg', quality: 86 });
  p = await open(1344, 840);
  for (let k = 0; k < 60; k++) { await at(p, 40 + k * 7); await p.screenshot({ path: `${tmp}/f${String(k).padStart(3, '0')}.png` }) }
  await b.close();
})();
