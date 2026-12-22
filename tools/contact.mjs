// Runs on Vercel at deploy time. If CONTACT_EMAIL is set in the project's environment variables,
// the contact section shows that address. If not, the page keeps its LinkedIn button.
import { readFileSync, writeFileSync } from 'node:fs';
const mail = (process.env.CONTACT_EMAIL || '').trim();
if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(mail)) {
  console.log('CONTACT_EMAIL is not set: keeping the LinkedIn button.');
} else {
  const file = new URL('../index.html', import.meta.url);
  const html = readFileSync(file, 'utf8');
  const slot = `<!--contact--><a class="addr" href="mailto:${mail}">${mail}</a><button type="button" class="btn" id="copy" data-copy="${mail}">Copy address</button><!--/contact-->`;
  const out = html.replace(/<!--contact-->[\s\S]*?<!--\/contact-->/, () => slot);
  if (out === html) throw new Error('Contact slot not found in index.html');
  writeFileSync(file, out);
  console.log('Contact address added.');
}
