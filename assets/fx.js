/* Live effects on the journey, the expression box, sound, the shy layers list, and what happens when nobody's watching.
   Needs eggs.js (ML) and site.js (ML.reel). The effects themselves are drawn in the engine's final pass. */
(() => {
  const R = ML.reel; if (!R) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { seg, dur, N } = R, view = $('#viewer'), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* ---------- expressions: a small, safe parser. No eval. ---------- */
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1 };
  const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) + (hash(i + 1) - hash(i)) * u };
  const FN = {
    wiggle: [2, (e, f, a) => e.value + a * noise(e.time * f + e.seed)], sin: [1, (e, x) => Math.sin(x)], cos: [1, (e, x) => Math.cos(x)], abs: [1, (e, x) => Math.abs(x)], round: [1, (e, x) => Math.round(x)], floor: [1, (e, x) => Math.floor(x)],
    min: [2, (e, a, b) => Math.min(a, b)], max: [2, (e, a, b) => Math.max(a, b)], random: [2, (e, a, b) => a + (hash(Math.floor(e.time * 12) + e.seed) + 1) / 2 * (b - a)], clamp: [3, (e, x, a, b) => clamp(x, a, b)],
    linear: [5, (e, t, a, b, c, d) => c + clamp((t - a) / (b - a || 1), 0, 1) * (d - c)],
  };
  const VARS = ['time', 'value', 'mouse'];
  function compile(src) {
    const tk = []; const re = /\s*(?:(\d+\.?\d*|\.\d+)|([a-zA-Z]+)|([-+*/%(),]))/y; let i = 0;
    src = src.replace(/;\s*$/, '');
    while (i < src.length) { if (!src.slice(i).trim()) break; re.lastIndex = i; const m = re.exec(src); if (!m) throw `Can’t read “${src.slice(i).trim()[0]}”`; tk.push(m[1] ? ['n', +m[1]] : m[2] ? ['i', m[2]] : [m[3]]); i = re.lastIndex }
    if (!tk.length) return e => e.value;
    let p = 0; const is = c => tk[p]?.[0] === c, need = c => { if (!is(c)) throw `Missing “${c}”`; p++ };
    const expr = () => { let a = term(); while (is('+') || is('-')) { const o = tk[p++][0], l = a, r = term(); a = o === '+' ? e => l(e) + r(e) : e => l(e) - r(e) } return a };
    const term = () => { let a = un(); while (is('*') || is('/') || is('%')) { const o = tk[p++][0], l = a, r = un(); a = o === '*' ? e => l(e) * r(e) : o === '/' ? e => l(e) / (r(e) || 1e-6) : e => l(e) % (r(e) || 1) } return a };
    const un = () => { if (is('-')) { p++; const a = un(); return e => -a(e) } return atom() };
    const atom = () => {
      const t = tk[p++]; if (!t) throw 'Unfinished expression';
      if (t[0] === 'n') return () => t[1];
      if (t[0] === '(') { const a = expr(); need(')'); return a }
      if (t[0] !== 'i') throw `Didn’t expect “${t[0]}”`;
      if (is('(')) {
        const f = FN[t[1]]; if (!f) throw `“${t[1]}” isn’t a function here`; p++;
        const a = []; if (!is(')')) { a.push(expr()); while (is(',')) { p++; a.push(expr()) } } need(')');
        if (a.length !== f[0]) throw `${t[1]} needs ${f[0]} number${f[0] > 1 ? 's' : ''}`;
        return e => f[1](e, ...a.map(x => x(e)));
      }
      if (!VARS.includes(t[1])) throw FN[t[1]] ? `${t[1]} needs brackets` : `“${t[1]}” isn’t defined`;
      return e => e[t[1]];
    };
    const f = expr(); if (p < tk.length) throw `Didn’t expect “${tk[p][1] ?? tk[p][0]}”`; return f;
  }

  /* ---------- effect state ---------- */
  const FX = {
    split: { v: 40, x: 'wiggle(3, 40)' }, glow: { v: 55, x: 'value + sin(time * 4) * 25' }, echo: { v: 75, x: 'value' },
    mosaic: { v: 35, x: 'wiggle(1, 35)' }, kaleido: { v: 35, x: 'mouse' }, tube: { v: 60, x: 'value' },
  };
  let k = 0; for (const id in FX) Object.assign(FX[id], { id, on: false, out: 0, seed: ++k * 31.7, f: compile(FX[id].x), good: FX[id].x });
  const bar = $('#fxbar'), chips = $$('#fxbar [data-fx]'), amt = $('#fxamt'), num = $('#fxnum'), ex = $('#fxexp'), err = $('#fxerr'), ctl = $('#fxctl');
  let sel = null, mouse = 50, burst = {};
  addEventListener('flat', () => { bar.hidden = true });

  function pick(id) {
    sel = id ? FX[id] : null; ctl.hidden = !sel; bar.classList.toggle('open', !!sel); if (!sel) return;
    chips.forEach(c => c.classList.toggle('cur', c.dataset.fx === id)); amt.value = sel.v; ex.value = sel.x; check();
    $('#fxname').textContent = chips.find(c => c.dataset.fx === id).textContent;
  }
  function check() { try { sel.f = compile(ex.value); sel.x = ex.value; err.textContent = ''; ex.removeAttribute('aria-invalid') } catch (m) { err.textContent = 'Expression off. ' + m; ex.setAttribute('aria-invalid', 'true') } }
  function set(id, on) {
    const e = FX[id]; e.on = on; const c = chips.find(c => c.dataset.fx === id); c.setAttribute('aria-pressed', on);
    if (on) pick(id); else if (sel === e) pick(Object.values(FX).filter(f => f.on).pop()?.id);
    if (Object.values(FX).every(f => f.on) && !ML.found('post')) ML.toast('Fix it in post', 'Estimated render time: 14 hours', '#c15cff');
    wake();
  }
  chips.forEach(c => c.onclick = () => { const e = FX[c.dataset.fx]; e.on && sel !== e ? pick(e.id) : set(e.id, !e.on) });
  $('#fxclear').onclick = () => { chips.forEach(c => FX[c.dataset.fx].on && set(c.dataset.fx, false)); chips[0].focus() };
  amt.oninput = () => { sel.v = +amt.value };
  ex.oninput = () => { check(); if (/^\s*wiggle\s*$/.test(ex.value)) ML.wiggle() };
  ex.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') ex.blur() };

  /* ---------- run only while something is happening ---------- */
  let live = false; const t0 = performance.now();
  const amounts = time => { const A = {}; for (const id in FX) { const e = FX[id]; let x = 0; if (e.on) { x = e.f({ time, value: e.v, mouse, seed: e.seed }); x = Number.isFinite(x) ? clamp(x, 0, 100) : 0; e.out = x; x = Math.max(x / 100, .001) } A[id] = Math.max(x, burst[id] || 0) } return A };
  function loop(now) {
    const A = amounts((now - t0) / 1000), any = Object.values(A).some(x => x > 0); R.fx = any ? A : null; R.poke(); if (sel) num.textContent = Math.round(sel.out);
    if (any) requestAnimationFrame(loop); else live = false;
  }
  function wake() { if (!live) { live = true; requestAnimationFrame(loop) } }
  view.addEventListener('pointermove', e => { const r = view.getBoundingClientRect(); mouse = clamp((e.clientX - r.left) / r.width * 100, 0, 100) });

  /* ---------- save the frame you made ---------- */
  $('#fxsave').onclick = () => R.grab(b => { if (!b) return; const a = document.createElement('a'), name = `michael-leng_${$('#tc').textContent.replace(/:/g, '-')}.png`; a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ML.save(name) });

  /* ---------- sound: a chord for every stop, and wind that follows your speed ---------- */
  const sb = $('#sound'); let snd = null; const CH = [[110, 164.8, 246.9], [130.8, 196, 293.7], [98, 146.8, 246.9], [87.3, 130.8, 220], [116.5, 174.6, 277.2], [130.8, 196, 329.6], [98, 155.6, 233.1], [110, 164.8, 277.2], [92.5, 138.6, 220], [123.5, 185, 311.1], [103.8, 155.6, 261.6], [87.3, 138.6, 207.7], [98, 146.8, 220], [110, 174.6, 261.6], [130.8, 196, 293.7]];
  sb.onclick = () => { snd ? hush() : hum() };
  function hum() {
    const a = ML.audio(); if (!a) return; const out = a.createGain(), lp = a.createBiquadFilter(), dl = a.createDelay(1), fb = a.createGain(); out.gain.setValueAtTime(0, a.currentTime); out.gain.linearRampToValueAtTime(.5, a.currentTime + 1.2); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = .6; dl.delayTime.value = .42; fb.gain.value = .38; lp.connect(out); lp.connect(dl); dl.connect(fb).connect(dl); dl.connect(out); out.connect(a.destination);
    const os = [0, 1, 2].flatMap(i => [-4, 5].map(c => { const o = a.createOscillator(), g = a.createGain(); o.type = i ? 'triangle' : 'sawtooth'; o.detune.value = c; o.frequency.value = CH[0][i]; g.gain.value = i ? .1 : .045; o.connect(g).connect(lp); o.start(); return [o, i] }));
    const nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const w = a.createBufferSource(), bp = a.createBiquadFilter(), wg = a.createGain(); w.buffer = nb; w.loop = true; bp.type = 'bandpass'; bp.Q.value = .8; wg.gain.value = 0; w.connect(bp).connect(wg).connect(out); w.start();
    const bell = f => [1, 2.01, 3.98].forEach((m, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.frequency.value = f * m * 2; g.gain.setValueAtTime(.09 / (i + 1), t); g.gain.exponentialRampToValueAtTime(.0004, t + 1.8 - i * .4); o.connect(g).connect(lp); g.connect(out); o.start(); o.stop(t + 2) });
    let k = -1; snd = { a, out, stop: () => { os.forEach(([o]) => o.stop()); w.stop() }, iv: setInterval(() => { const n = Math.round(R.x), t = a.currentTime, s = R.onscreen() && !document.hidden ? 1 : 0; if (n !== k) { if (k >= 0 && s) bell(CH[n][2]); k = n; os.forEach(([o, i]) => o.frequency.setTargetAtTime(CH[n][i], t, .5)) } const v = clamp(R.speed / 60, 0, 1); wg.gain.setTargetAtTime(v * .5, t, .12); bp.frequency.setTargetAtTime(260 + v * 1500, t, .15); lp.frequency.setTargetAtTime(520 + v * 1900, t, .2); out.gain.setTargetAtTime(.5 * s, t, .3) }, 60) };
    sb.setAttribute('aria-pressed', 'true'); sb.innerHTML = 'Sound<span> on</span>';
  }
  function hush() { const s = snd; snd = null; clearInterval(s.iv); s.out.gain.cancelScheduledValues(0); s.out.gain.setTargetAtTime(0, s.a.currentTime, .1); setTimeout(() => { s.stop(); s.out.disconnect() }, 600); sb.setAttribute('aria-pressed', 'false'); sb.innerHTML = 'Sound<span> off</span>' }

  /* ---------- rewind: shake the playhead ---------- */
  let turns = [], lastX = 0, dir = 0, rewinding = false;
  const tl = $('#tl');
  tl.addEventListener('pointermove', e => { if (!R.held()) { turns = []; lastX = e.clientX; return } const d = e.clientX - lastX; if (Math.abs(d) < 14) return; lastX = e.clientX; const s = Math.sign(d); if (s !== dir) { dir = s; const n = performance.now(); turns = turns.filter(t => n - t < 1900); turns.push(n); if (turns.length >= 6) rewind() } });
  function rewind() {
    if (rewinding) return; rewinding = true; turns = []; ML.found('rewind'); R.drop(); burst = { tube: 1, split: .35 }; wake(); let t = Math.max(R.now(), seg * 2), n = performance.now();
    (function back(now) { t -= (now - n) / 1000 * Math.max(11, t * .9); n = now; if (t > 0) { R.over(t); requestAnimationFrame(back) } else { R.over(0); R.over(null); R.seek(0, true); burst = {}; rewinding = false } })(n);
  }

  /* ---------- hide every layer and it all falls over ---------- */
  const dlg = $('#crash');
  R.onempty = () => { R.pause(); ML.bleat(); dlg.showModal(); ML.found('crash') };
  dlg.addEventListener('close', () => { R.showAll(); R.seek(0) });

  /* ---------- screensaver ---------- */
  let saver = null, idle = performance.now(); const IDLE = +new URLSearchParams(location.search).get('idle') || 50000;
  function sleep() {
    const el = document.createElement('div'); el.className = 'saver'; el.innerHTML = $('#lettering').innerHTML; view.append(el); saver = el; R.asleep = true; ML.found('saver');
    const cols = ML.EGGS.map(e => e[3]); let c = 0, x = 30, y = 20, dx = 1, dy = 1, last = performance.now(), hits = 0; el.firstChild.style.color = cols[0];
    (function f(now) {
      if (saver !== el) return; const d = Math.min(40, now - last) * .13; last = now; const X = view.clientWidth - el.offsetWidth, Y = view.clientHeight - el.offsetHeight; x += dx * d; y += dy * d; let b = 0;
      if (x <= 0 || x >= X) { dx = x <= 0 ? 1 : -1; x = clamp(x, 0, X); b++ } if (y <= 0 || y >= Y) { dy = y <= 0 ? 1 : -1; y = clamp(y, 0, Y); b++ }
      if (b) el.firstChild.style.color = cols[++c % cols.length];
      if (b && (x < 6 || x > X - 6) && (y < 6 || y > Y - 6)) { const r = view.getBoundingClientRect(); ML.confetti(r.left + (x ? r.width : 0), r.top + (y ? r.height : 0)); ML.toast('Corner hit', `That’s ${++hits}. You saw it.`, cols[c % cols.length]) }
      el.style.transform = `translate(${x}px,${y}px)`; requestAnimationFrame(f);
    })(last);
    view.classList.add('asleep');
  }
  const stir = () => { idle = performance.now(); if (saver) { saver.remove(); saver = null; view.classList.remove('asleep'); R.asleep = false; R.poke() } };
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, stir, { passive: true }));
  setInterval(() => { if (!saver && !party && !document.hidden && R.onscreen() && !ML.calm() && !R.playing() && !snd && !dlg.open && !Object.values(FX).some(f => f.on) && performance.now() - idle > IDLE) sleep() }, 1000);

  /* ---------- the shy layers list ---------- */
  const shy = $('#shy'), panel = $('#shyp'), list = $('#shyl'), cnt = $('#shyn'), pb = $('#party');
  function paint() {
    cnt.textContent = `${ML.got.size}/${ML.EGGS.length}`; shy.setAttribute('aria-label', `Shy layers, ${ML.got.size} of ${ML.EGGS.length} found`); list.textContent = '';
    ML.EGGS.forEach(([id, name, hint, col]) => { const g = ML.got.has(id), li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); li.style.setProperty('--c', col); li.className = g ? 'got' : ''; b.textContent = g ? name : 'Hidden'; s.textContent = hint; li.append(b, s); list.append(li) });
    pb.hidden = ML.got.size < ML.EGGS.length; $('#shyh').hidden = !pb.hidden;
  }
  const showP = o => { panel.hidden = !o; shy.setAttribute('aria-expanded', o) };
  shy.onclick = () => showP(panel.hidden); addEventListener('shy', paint); paint();
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { showP(false); shy.focus() } });
  document.addEventListener('pointerdown', e => { if (!panel.hidden && !e.target.closest('#shyp,#shy')) showP(false) });

  /* ---------- the reward: a cut that dances ---------- */
  let party = null;
  pb.onclick = () => party ? stopParty() : startParty();
  function startParty() {
    const a = ML.audio(); if (!a) return; party = { n: 0, next: a.currentTime + .08 }; pb.textContent = 'Stop the party'; showP(false);
    const out = a.createGain(), comp = a.createDynamicsCompressor(); out.gain.value = .5; out.connect(comp).connect(a.destination); party.out = out;
    const nb = a.createBuffer(1, a.sampleRate * .2, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const env = (t, g, d) => { const e = a.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.001, t + d); e.connect(out); return e };
    const osc = (t, type, f, g, d, f2, cut) => { const o = a.createOscillator(), e = env(t, g, d); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .5); if (cut) { const l = a.createBiquadFilter(); l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(180, t + d); l.Q.value = 9; o.connect(l).connect(e) } else o.connect(e); o.start(t); o.stop(t + d) };
    const hat = (t, g, d, f) => { const s = a.createBufferSource(), h = a.createBiquadFilter(); s.buffer = nb; h.type = 'highpass'; h.frequency.value = f; s.connect(h).connect(env(t, g, d)); s.start(t); s.stop(t + d) };
    const S = .5 / 4, root = [55, 55, 65.41, 49], arp = [4, 6, 8, 12, 8, 6, 4.8, 6], ids = Object.keys(FX);
    party.iv = setInterval(() => {
      while (party && party.next < a.currentTime + .12) {
        const n = party.n++, t = party.next; party.next += S; const r = root[(n >> 4) % 4];
        if (n % 4 === 0) osc(t, 'sine', 150, 1, .32, 42); if (n % 4 === 2) hat(t, .28, .07, 7000); if (n % 8 === 4) hat(t, .5, .16, 1800); if (n % 4) osc(t, 'sawtooth', r, .3, .13, 0, 900 + 500 * Math.sin(n / 9)); if (n > 31) osc(t, 'square', r * arp[n % 8], .06, .16, 0, 2600);
        if (n % 4 === 0) setTimeout(() => { if (!party) return; R.over((1 + (Math.random() * N | 0)) * seg + (Math.random() - .5) * 1.4); burst = { [ids[Math.random() * ids.length | 0]]: .35 + Math.random() * .5, split: Math.random() * .3 }; wake(); view.animate([{ transform: 'scale(1.035)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' }) }, Math.max(0, (t - a.currentTime) * 1000));
      }
      if (party && !R.onscreen()) stopParty();
    }, 30);
    ML.toast('The party cut', 'Press the shy layers button to stop it, or scroll away.', '#ff5c8d');
  }
  function stopParty() { if (!party) return; clearInterval(party.iv); party.out.gain.linearRampToValueAtTime(0, ML.audio().currentTime + .15); party = null; burst = {}; R.over(null); pb.textContent = 'Play the party cut' }
  addEventListener('visibilitychange', () => document.hidden && stopParty());
})();
