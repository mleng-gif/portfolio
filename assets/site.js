(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get(k) { try { return localStorage.getItem(k) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch {} } };
  const root = document.documentElement;

  $('#theme').onclick = () => { const t = root.dataset.theme === 'light' ? 'dark' : 'light'; root.dataset.theme = t; store.set('theme', t) };

  /* One switch for everything that moves by itself. Starts off if the system asks for less motion. */
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), saved = store.get('motion');
  let still = saved ? saved === 'off' : mq.matches;
  const loops = $$('video[data-loop]'), seen = new Set(), mBtn = $('#motion');
  const play = v => v.play().catch(() => {});
  const sync = () => {
    loops.forEach(v => !still && seen.has(v) && !v.closest('.skimming') ? play(v) : v.pause());
    mBtn.setAttribute('aria-pressed', still);
    const l = still ? 'Play all motion' : 'Pause all motion'; mBtn.title = l; mBtn.setAttribute('aria-label', l);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    !still && e.isIntersecting && !e.target.closest('.skimming') ? play(e.target) : e.target.pause();
  }), { rootMargin: '120px 0px' });
  loops.forEach(v => io.observe(v));

  /* Films and live pieces load only when asked. */
  $$('.yt').forEach(b => b.onclick = () => {
    const f = document.createElement('iframe');
    f.src = b.dataset.play || `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.title = b.getAttribute('aria-label').replace(/^(Play|Start) /, ''); f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; f.allowFullscreen = true;
    b.replaceWith(f); f.focus();
  });

  /* The clip you click carries over into the case study. */
  $$('.tile, .next-a').forEach(a => a.addEventListener('click', e => { if (!e.metaKey && !e.ctrlKey && !still) $('video,img', a).style.viewTransitionName = 'hero' }));
  addEventListener('pageshow', () => $$('.tile video, .next-a video').forEach(v => v.style.viewTransitionName = ''));

  /* Skim: move a mouse across a clip to scrub it, like a bin of footage. */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) $$('.tile .shot, .piece .shot, .reelstrip a, .reelstrip div').forEach(s => {
    const v = $('video', s); if (!v) return; const line = document.createElement('i'); line.className = 'skim'; s.append(line); let w = null;
    const go = () => { if (w !== null && !v.seeking) { const t = w; w = null; v.currentTime = t } };
    v.addEventListener('seeked', go);
    s.addEventListener('pointermove', e => { v.preload = 'auto'; v.pause(); s.classList.add('skimming'); const r = s.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); line.style.transform = `translateX(${f * r.width}px)`; if (v.duration) { w = f * (v.duration - .06); go() } });
    s.addEventListener('pointerleave', () => { s.classList.remove('skimming'); w = null; if (!still && seen.has(v)) play(v) });
  });

  const copy = $('#copy');
  if (copy) copy.onclick = async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied' } catch { copy.textContent = 'Select and copy' }
    setTimeout(() => copy.textContent = 'Copy address', 1800);
  };

  /* ---------- the journey: scroll position is the playhead ---------- */
  const trip = $('#reel');
  if (!trip) { mBtn.onclick = () => { still = !still; store.set('motion', still ? 'off' : 'on'); sync() }; sync(); return }
  const D = JSON.parse($('#edl').textContent), N = D.stops.length - 1, { seg, fps } = D, dur = N * seg;
  const comp = $('#comp'), view = $('#viewer'), cv = $('#gl'), pic = $('#still'), tl = $('#tl'), ruler = $('#ruler'), ph = $('#ph'), tc = $('#tc'), rows = $$('.layer'), cards = $$('.stops li'), pBtn = $('#play'), intro = $('.intro'), fxb = $('#fxbar'), cue = $('#cue');
  const pad = x => String(x).padStart(2, '0'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let shown = 0, want = 0, mode = 'scroll', head = 0, glideTo = 0, held = false, onscreen = true, over = null, cur = -1, card = -2, engine = null, alive = false, goK = 0, go = false, dip = null, fade = 0, size = null, mouse = null, sent = -1, dirty = 3, lastUi = -1;
  const hid = new Set(), on = rows.map(r => r.dataset.on.split(' ').map(Number)), bars = rows.map(r => $$('.bar', r).map(b => [b, parseFloat(b.style.left) / 100 * N, (parseFloat(b.style.left) + parseFloat(b.style.width)) / 100 * N]));
  const R = ML.reel = { fps, seg, dur, N, stops: D.stops, fx: null, speed: 0, x: 0, asleep: false };

  const top0 = () => trip.offsetTop - (parseFloat(getComputedStyle(comp).top) || 0), range = () => trip.offsetHeight - comp.offsetHeight;
  let y0 = 0, yr = 1; const measure = () => { y0 = top0(); yr = Math.max(1, range()); const w = comp.clientWidth, h = comp.clientHeight; size = { w, h, iw: intro.offsetWidth, ih: intro.offsetHeight, wide: innerWidth > 820, bot: tl.offsetHeight + (fxb.hidden ? 0 : fxb.offsetHeight) }; comp.style.setProperty('--bot', size.bot + 'px'); comp.style.setProperty('--ih', (size.wide ? 0 : size.ih) + 'px'); comp.style.setProperty('--tlh', tl.offsetHeight + 'px'); if (engine && (size.w !== R.w || size.h !== R.h)) { R.w = w; R.h = h; engine.size(w, h, Math.min(devicePixelRatio || 1, 2)) } dirty = 3 };
  const ro = new ResizeObserver(measure);[comp, tl, fxb, intro, trip].forEach(e => ro.observe(e)); measure();
  const scrollTime = () => clamp((scrollY - y0) / yr) * dur, put = t => scrollTo({ top: y0 + t / dur * yr, behavior: 'instant' });

  /* Far jumps cut through black. Near ones fly. */
  function seek(t, cut) { t = clamp(t, 0, dur); mode = 'scroll'; head = want = t; put(t); if (cut) { shown = t; sent = -1; R.cut = true } dirty = 3 }
  const glide = k => { k = clamp(k, 0, N); if (still) return seek(k * seg, true); head = shown; glideTo = k * seg; mode = 'glide'; ui() };
  const run = () => { if (still) return glide(Math.floor(shown / seg + .02) + 1); if (shown >= dur - .05) seek(0); head = shown; mode = 'play'; ui() }, pause = () => { if (mode !== 'scroll') { mode = 'scroll'; put(head); ui() } };
  const toggle = () => mode === 'play' ? pause() : run();
  const step = d => { const x = (mode === 'glide' ? glideTo : shown) / seg; glide(d > 0 ? Math.floor(x + .03) + 1 : Math.ceil(x - .03) - 1) };
  const ui = () => { pBtn.classList.toggle('paused', mode !== 'play'); pBtn.setAttribute('aria-label', mode === 'play' ? 'Pause' : 'Play'); lastUi = -1 };
  ['wheel', 'touchstart'].forEach(e => addEventListener(e, () => mode !== 'scroll' && pause(), { passive: true }));
  addEventListener('scroll', () => { if (mode !== 'scroll' && Math.abs(scrollY - (y0 + head / dur * yr)) > 60) { mode = 'scroll'; ui() } }, { passive: true });

  function paint() {
    const x = shown / seg, f = Math.floor(shown * fps + 1e-3), k = Math.round(x), near = Math.abs(x - k) < .3; if (f === lastUi) return; lastUi = f;
    ph.style.transform = `translateX(${shown / dur * 100}%)`; tc.textContent = `${pad(Math.floor(f / fps / 60))}:${pad(Math.floor(f / fps) % 60)}:${pad(f % fps)}`;
    bars.forEach(r => r.forEach(([b, p, q]) => b.classList.toggle('in', x >= p - .02 && x <= q + .02)));
    if (k !== cur) { cur = k; const s = D.stops[k]; ruler.setAttribute('aria-valuenow', k); ruler.setAttribute('aria-valuetext', k ? `${cards[k - 1]?.querySelector('.yr')?.textContent}, ${s.title}` : 'Start'); rows.forEach((r, i) => r.classList.toggle('on', on[i].includes(k))); comp.classList.toggle('lt', s.id === 'cash'); if (!alive) pic.src = `/assets/trip/${s.id}.jpg`; view.classList.toggle('blank', hidden(k) && !alive) }
    const c = near && k > 0 ? k : -1; if (c !== card) { card = c; cards.forEach(l => l.classList.toggle('on', +l.dataset.k === c)) }
    cue.classList.toggle('off', x > .06 || mode !== 'scroll');
    const g = x > .07; if (g !== go) { go = g; comp.classList.toggle('go', g) }
  }
  const hidden = k => on.some((o, i) => o.includes(k) && hid.has(i));

  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick); const ms = now - last, dt = Math.min(.1, ms / 1000); last = now; const was = shown;
    if (over !== null) shown = over;
    else if (mode === 'play') { head = Math.min(dur, head + dt); put(head); want = shown = head; if (head >= dur) pause() }
    else if (mode === 'glide') { const d = glideTo - head, v = Math.sign(d) * Math.min(Math.abs(d), dt * 2.3); head += v; put(head); want = shown = head; if (Math.abs(glideTo - head) < .001) pause() }
    else {
      want = scrollTime();
      if (still) shown = Math.round(want / seg) * seg;
      else if (!held && !dip && Math.abs(want - shown) > seg * 2.7) dip = { p: 0 };
      if (!still && !dip) { shown += (want - shown) * (1 - Math.exp(-dt * (held ? 8 : 5.2))); if (Math.abs(want - shown) < .003) shown = want }
    }
    if (dip) { dip.p += dt / (dip.in ? .3 : .15); if (dip.in) fade = Math.max(0, 1 - dip.p); else fade = Math.min(1, dip.p); if (dip.p >= 1) { if (dip.in) { dip = null; fade = 0 } else { dip = { p: 0, in: true }; shown = want; R.cut = true } } dirty = 3 }
    if (still && shown !== was) R.cut = true;
    R.x = shown / seg; paint();
    if (!onscreen || document.hidden || !engine || R.asleep) return;
    const gt = go || comp.classList.contains('full') ? 1 : 0; if (still) goK = gt; else goK += (gt - goK) * (1 - Math.exp(-dt * 6)); if (Math.abs(gt - goK) < .002) goK = gt; else dirty = 3;
    if (still && !dirty && !R.fx && !engine.K.dirty) return; if (dirty) dirty--; engine.K.dirty = false;
    const { w, h, iw, ih, wide, bot } = size, q = 1 - goK, r = engine.frame({ t: shown, dt: Math.max(dt, .004), calm: still, cut: R.cut, fade, fx: R.fx, win: wide ? [iw * q, 0, 0, bot * q + 60 * goK] : [0, ih * q, 0, bot + 150 * goK], lean: (wide ? .09 : -.15) * goK, zoom: 1 - q * (1 - clamp(Math.min(wide ? (w - iw) / w * 1.18 : 1, (h - bot - (wide ? 0 : ih)) / h * 1.3), .5, 1)) });
    R.cut = false; R.speed = r.speed; if (alive) engine.pace(ms);
    if (!alive && engine.ready()) { alive = true; view.classList.add('alive') }
    if (mouse && fine) { const h = engine.pick(mouse[0], mouse[1]); view.style.cursor = h ? 'pointer' : ''; R.href = h }
  }

  /* ---------- hands ---------- */
  view.addEventListener('pointermove', e => { const r = view.getBoundingClientRect(); mouse = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; if (fine) engine?.mouse(mouse[0] * 2 - 1, 1 - mouse[1] * 2) });
  view.addEventListener('pointerleave', () => { mouse = null; engine?.mouse(0, 0) });
  view.addEventListener('click', e => { if (e.target.closest('a')) return; const r = view.getBoundingClientRect(), h = engine?.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (h) /^http/.test(h) ? open(h, '_blank', 'noopener') : location.href = h });
  new IntersectionObserver(([e]) => { onscreen = e.isIntersecting; dirty = 3; if (!onscreen) pause() }, { threshold: .02 }).observe(comp);
  $('.ctl').onclick = e => { const a = e.target.closest('button')?.dataset.a; a === 'play' ? toggle() : a && step(a === 'next' ? 1 : -1) };
  const at = e => { const r = ruler.getBoundingClientRect(); seek(clamp((e.clientX - r.left) / r.width) * dur) };
  tl.addEventListener('pointerdown', e => { if (e.button || !e.target.closest('.ruler,.lane')) return; ruler.focus({ preventScroll: true }); tl.setPointerCapture(e.pointerId); at(e); held = 'maybe' });
  tl.addEventListener('mousedown', e => { if (e.target.closest('.ruler,.lane')) e.preventDefault() });
  tl.addEventListener('pointermove', e => { if (held) { held = true; at(e) } });
  const drop = () => { held = false }; tl.addEventListener('pointerup', drop); tl.addEventListener('pointercancel', drop);
  ruler.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') step(1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') step(-1); else if (e.key === 'Home') seek(0); else if (e.key === 'End') seek(dur); else if (e.key === ' ') toggle(); else return; e.preventDefault();
  });
  addEventListener('keydown', e => {
    if (!onscreen || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'j') step(-1); if (e.key === 'k') step(1); if (e.key === '`' || e.key === '~') { comp.classList.toggle('full'); dirty = 3 }
  });
  /* The label chip is the layer's eye switch. */
  const eyes = $$('.layer .chip'), show = (i, y) => { y ? hid.delete(i) : hid.add(i); rows[i].classList.toggle('hid', !y); eyes[i].setAttribute('aria-pressed', y); on[i].forEach(k => engine?.hide(k, !y)); view.classList.toggle('blank', !alive && hidden(cur)); dirty = 3 };
  eyes.forEach((b, i) => b.onclick = () => { show(i, hid.has(i)); if (hid.size === rows.length) R.onempty?.() });
  Object.assign(R, {
    seek, play: run, pause, drop, now: () => shown, held: () => held === true, onscreen: () => onscreen, playing: () => mode === 'play', showAll: () => rows.forEach((_, i) => show(i, true)), engine: () => engine, poke: () => { dirty = 3 },
    over: t => { over = t; if (t !== null) R.cut = Math.abs(t - shown) > 1; else { want = shown; put(shown) } },
    grab: f => { if (!engine) return f(null); dirty = 3; requestAnimationFrame(() => cv.toBlob(f, 'image/png')) },
  });
  mBtn.onclick = () => { still = !still; store.set('motion', still ? 'off' : 'on'); pause(); dirty = 3; sync() };
  sync(); ui(); requestAnimationFrame(tick);

  /* The 3D arrives after the page is up. Until then, and wherever WebGL isn't available, each stop has a still. */
  const flat = () => { engine = null; alive = false; view.classList.remove('alive'); comp.classList.add('flat'); cur = -1; lastUi = -1; dispatchEvent(new Event('flat')) };
  setTimeout(() => alive || view.classList.add('slow'), 3500);
  const boot = () => { const s = document.createElement('script'); s.src = trip.dataset.engine; s.onerror = flat; s.onload = async () => { try { await Promise.race([document.fonts.load('600 40px "Plex Mono"'), new Promise(r => setTimeout(r, 1500))]); engine = ML.engine(cv, D); R.w = 0; measure(); hid.forEach(i => on[i].forEach(k => engine.hide(k, true))); engine.lost(flat); dispatchEvent(new Event('engine')) } catch (e) { flat() } }; document.body.append(s) };
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200)); document.readyState === 'complete' ? idle(boot) : addEventListener('load', () => idle(boot));
})();
