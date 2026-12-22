/* Shy layers: nine things hidden around the site. Loaded on every page; the journey's own tricks live in fx.js. */
window.ML = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = () => document.getElementById('motion')?.getAttribute('aria-pressed') === 'true';
  const EGGS = [
    ['wiggle', 'Wiggle', 'The most famous expression there is. Type it anywhere, or in the expression box.', '#5ba4ff'],
    ['save', 'final_v2_FINAL', 'Save early, save often. At least three times.', '#ffb224'],
    ['post', 'Fix it in post', 'Turn on every effect at once.', '#c15cff'],
    ['rewind', 'Be kind, rewind', 'Shake the playhead back and forth, fast.', '#2ec4d6'],
    ['crash', 'Unexpected quit', 'What’s left if you hide every layer?', '#ff5a36'],
    ['saver', 'Screensaver', 'Leave the playback window alone for a while.', '#00d64f'],
    ['wall', 'Night at the museum', 'Walk the whole wall at The MAX, end to end.', '#8f7bff'],
    ['missing', 'Missing footage', 'Go to a page that doesn’t exist.', '#ff5c8d'],
    ['emmy', 'And the winner is', 'There’s an award in the About section. Tap it.', '#ffd54a'],
  ];
  let got; try { got = new Set(JSON.parse(localStorage.getItem('shy') || '[]')) } catch { got = new Set() }
  const isEgg = id => EGGS.find(e => e[0] === id);
  got = new Set([...got].filter(isEgg));

  /* ---------- toast ---------- */
  const box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box);
  function toast(text, sub = '', color = 'var(--live)') {
    const el = document.createElement('div'); el.className = 'toast'; el.style.setProperty('--c', color);
    const b = document.createElement('b'), s = document.createElement('span'); b.textContent = text; s.textContent = sub; el.append(b, s);
    while (box.children.length > 1) box.firstChild.remove();
    box.append(el); setTimeout(() => { el.classList.add('bye'); setTimeout(() => el.remove(), 220) }, 4200);
  }

  function found(id) {
    if (got.has(id)) return false;
    got.add(id); try { localStorage.setItem('shy', JSON.stringify([...got])) } catch {}
    const e = isEgg(id), all = got.size === EGGS.length;
    toast(e[1], all ? 'That’s all nine. Something new is waiting in the shy layers list on the home page.' : `Hidden layer found, ${got.size} of ${EGGS.length}`, e[3]);
    if (all) confetti(innerWidth / 2, innerHeight * .4, 220);
    dispatchEvent(new CustomEvent('shy')); return true;
  }

  /* ---------- confetti ---------- */
  function confetti(x, y, n = 110, colors = EGGS.map(e => e[3])) {
    if (calm()) return;
    const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.append(c);
    const g = c.getContext('2d'), P = Array.from({ length: n }, () => { const a = Math.random() * 6.283, s = 4 + Math.random() * 13; return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: Math.random() * 6, w: .1 - Math.random() * .2, s: 5 + Math.random() * 8, c: colors[Math.random() * colors.length | 0], k: Math.random() < .5 } });
    let last = performance.now(), life = 0;
    (function f(now) {
      const d = Math.min(2.5, (now - last) / 16.7); last = now; life += d; g.clearRect(0, 0, c.width, c.height); g.globalAlpha = Math.max(0, Math.min(1, (125 - life) / 30));
      for (const p of P) {
        p.vy += .34 * d; p.vx *= .985; p.x += p.vx * d; p.y += p.vy * d; p.r += p.w * d; g.save(); g.translate(p.x, p.y); g.rotate(p.r + .785 * p.k); g.scale(1, p.k ? 1 : Math.cos(p.r * 3)); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); g.restore();
      }
      life < 125 ? requestAnimationFrame(f) : c.remove();
    })(last);
  }

  /* ---------- wiggle(2, 15), applied to the whole page ---------- */
  let wig = false;
  function wiggle() {
    found('wiggle'); if (wig || calm()) return; wig = true;
    const els = $$('h1,h2,h3,.btn,.bar,.chip,.tile .shot,.piece .shot,.lname a,.brand,.top nav a,.case figure,td,th').filter(e => { const r = e.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50 });
    const r = a => (Math.random() * 2 - 1) * a;
    els.forEach(e => { const k = [{ transform: 'none' }]; for (let i = 0; i < 9; i++) k.push({ transform: `translate(${r(13)}px,${r(11)}px) rotate(${r(4)}deg)` }); k.push({ transform: 'none' }); e.animate(k, { duration: 3400, easing: 'ease-in-out' }) });
    setTimeout(() => wig = false, 3400);
  }

  /* ---------- save, save, save ---------- */
  const NAMES = ['portfolio_v1.aep', 'portfolio_v2.aep', 'portfolio_v2_FINAL.aep', 'portfolio_v2_FINAL_real.aep', 'portfolio_v2_FINAL_real_USE_THIS.aep', 'portfolio_client_notes_v9.aep', 'portfolio_v2_FINAL_ok_actually_final.aep'];
  let saves = 0;
  function save(file) {
    const k = saves++; if (saves >= 3 && found('save')) return;
    toast(file ? 'Frame saved' : 'Saved', file || (k < NAMES.length ? NAMES[k] : `portfolio_autosave_${k + 1}.aep`), '#ffb224');
  }

  let typed = '';
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); if (!e.repeat) save(); return }
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    typed = (typed + e.key.toLowerCase()).slice(-6); if (typed === 'wiggle') { typed = ''; wiggle() }
  });

  /* ---------- the award ---------- */
  const em = $('#emmy');
  if (em) em.onclick = () => { const r = em.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 130, ['#ffd54a', '#f3b322', '#fff0b8', '#d8901a']); if (!found('emmy')) toast('Thank you, thank you', 'Best Technical Team, 2016. It really was a team.', '#ffd54a') };

  if (document.body.classList.contains('is-lost')) setTimeout(() => found('missing'), 1200);

  /* ---------- a visitor for the museum wall: 5′9″ against 10 feet ---------- */
  const wall = $('[data-wall]');
  if (wall) {
    const v = document.createElement('div'); v.className = 'visitor'; v.setAttribute('aria-hidden', 'true');
    v.innerHTML = '<svg viewBox="0 0 60 172"><g class="leg b"><path d="M25 92h12l-1 74h9v6H26z"/></g><g class="leg a"><path d="M23 92h12l-1 74h9v6H24z"/></g><path d="M19 38q11-9 22 0l2 58H17z"/><g class="arm"><path d="M25 40h9l-1 50h-7z"/></g><circle cx="31" cy="16" r="13"/></svg>';
    wall.append(v); let x = .08, to = .08, ph = 0, lo = false, hi = false, run = false;
    const step = () => {
      const d = to - x, s = Math.sign(d) * Math.min(Math.abs(d), .0055); x += s; ph += Math.abs(s) * 95;
      v.style.left = x * 100 + '%'; v.style.setProperty('--sw', Math.sin(ph) * Math.min(1, Math.abs(d) * 60) * 24 + 'deg'); if (s) v.style.setProperty('--dir', s < 0 ? -1 : 1);
      if (x < .1) lo = true; if (x > .9) hi = true; if (lo && hi) found('wall');
      if (Math.abs(to - x) > .0005) requestAnimationFrame(step); else { run = false; v.style.setProperty('--sw', '0deg') }
    };
    const go = e => { const r = wall.getBoundingClientRect(); to = Math.min(.96, Math.max(.04, (e.clientX - r.left) / r.width)); if (calm()) x = to; if (!run) { run = true; requestAnimationFrame(step) } };
    wall.addEventListener('pointermove', go); wall.addEventListener('pointerdown', go); v.style.left = '8%';
  }

  /* ---------- the sound every motion designer knows and dreads ---------- */
  let ac; const audio = () => { try { ac ??= new (window.AudioContext || webkitAudioContext)(); ac.resume() } catch {} return ac };
  function bleat() {
    const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), vib = a.createOscillator(), vg = a.createGain(), am = a.createGain(), out = a.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(400, t + .12); o.frequency.linearRampToValueAtTime(300, t + .85);
    vib.frequency.value = 13; vg.gain.value = .45; vib.connect(vg).connect(am.gain); am.gain.value = .55;
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.16, t + .05); out.gain.setValueAtTime(.16, t + .6); out.gain.linearRampToValueAtTime(0, t + .9);
    [[720, 1], [1350, .8], [2600, .35]].forEach(([f, q]) => { const b = a.createBiquadFilter(), g = a.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 6; g.gain.value = q; o.connect(b).connect(g).connect(am) });
    am.connect(out).connect(a.destination); o.start(t); vib.start(t); o.stop(t + .95); vib.stop(t + .95);
  }
  console.log('%cYou opened the expression editor.%c\nNothing hidden in here, but wiggle(2, 15) works out there. Nine shy layers, happy hunting.', 'font:600 15px monospace;color:#5ba4ff', 'font:13px monospace');
  return { EGGS, got, found, toast, confetti, wiggle, save, bleat, audio, calm };
})();
