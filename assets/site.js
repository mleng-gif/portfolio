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

  /* Films load YouTube only when asked. */
  $$('.yt').forEach(b => b.onclick = () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.title = b.getAttribute('aria-label').replace(/^Play /, ''); f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; f.allowFullscreen = true;
    b.replaceWith(f); f.focus();
  });

  /* The clip you click carries over into the case study. */
  $$('.tile, .next-a').forEach(a => a.addEventListener('click', e => { if (!e.metaKey && !e.ctrlKey && !still) $('video,img', a).style.viewTransitionName = 'hero' }));
  addEventListener('pageshow', () => $$('.tile video, .next-a video').forEach(v => v.style.viewTransitionName = ''));

  /* Skim: move a mouse across a clip to scrub it, like a bin of footage. */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) $$('.tile .shot, .piece .shot').forEach(s => {
    const v = $('video', s), line = document.createElement('i'); line.className = 'skim'; s.append(line); let w = null;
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

  /* ---------- the reel timeline ---------- */
  const tl = $('#tl');
  if (!tl) { mBtn.onclick = () => { still = !still; store.set('motion', still ? 'off' : 'on'); sync() }; sync(); return }
  const { fps, n, layers } = JSON.parse($('#edl').textContent), dur = n / fps, half = .5 / fps;
  const v = $('#rv'), ruler = $('#ruler'), ph = $('#ph'), tc = $('#tc'), rows = $$('.layer'), let_ = $('#lettering'), pBtn = $('#play');
  const selN = $('.sel-n'), selK = $('.sel-k'), selA = $('.sel a');
  const cuts = layers.flatMap(l => l.cuts);
  v.src = `/assets/reel${innerWidth < 760 ? '-s' : ''}.mp4`; v.preload = 'auto';
  let want = null, cur = -1, last = -1, onscreen = true, held = false;
  const pad = x => String(x).padStart(2, '0'), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => 1 - (1 - x) ** 3;

  const letter = { dash: 0, fill: 1 }, hid = new Set(), view = $('#viewer');

  /* Everything on the timeline is a function of the current frame, so scrubbing and playing look the same. */
  function draw(f) {
    if (f === last) return; last = f;
    ph.style.transform = `translateX(${f / n * 100}%)`;
    tc.textContent = `00:${pad(Math.floor(f / fps))}:${pad(f % fps)}`;
    const t = Math.floor(f / fps);
    ruler.setAttribute('aria-valuenow', t);
    const k = layers.findIndex(l => f < l.o), L = layers[k < 0 ? layers.length - 1 : k];
    ruler.setAttribute('aria-valuetext', `${t} seconds, ${L.name}`);
    const inLogo = L === layers[0];
    let_.classList.toggle('off', !inLogo);
    if (inLogo) {
      const rest = f === 0 && v.paused;
      letter.dash = rest ? 0 : 1 - ease(clamp((f + 2) / 30, 0, 1)); letter.fill = rest ? 1 : clamp((f - 14) / 16, 0, 1);
      let_.style.setProperty('--dash', letter.dash);
      let_.style.setProperty('--fill', letter.fill);
    }
    if (k !== cur) {
      cur = k; view.classList.toggle('blank', hid.has(k)); rows.forEach((r, i) => r.classList.toggle('on', i === k));
      selN.textContent = L.name; selK.textContent = L.kind;
      selA.classList.toggle('off', !L.href); if (L.href) { selA.href = L.href; selA.textContent = L.href === '/vibe-coded/' ? 'Open the pieces' : 'Open the case study' }
    }
  }
  const frame = () => Math.min(n - 1, Math.floor((want ?? v.currentTime) * fps + 1e-3));
  const cache = $('#cache'); let bufd = -1;
  (function tick() {
    const f = frame(); draw(f);
    /* Hidden layers are skipped on playback and black when you scrub over them. */
    if (hid.size && hid.has(cur) && !v.paused && want === null) { let j = cur; do j = (j + 1) % layers.length; while (hid.has(j) && j !== cur); seek(layers[j].i / fps + half) }
    const b = v.buffered.length ? v.buffered.end(v.buffered.length - 1) / dur : 0; if (b !== bufd) { bufd = b; cache.style.transform = `scaleX(${Math.min(1, b)})` }
    requestAnimationFrame(tick);
  })();

  /* Only one seek in flight at a time; the newest request wins. */
  const seek = s => { want = clamp(s, 0, dur - 1 / fps); if (!v.seeking) v.currentTime = want };
  v.addEventListener('seeked', () => { if (want !== null && Math.abs(v.currentTime - want) > half) v.currentTime = want; else if (!held) want = null });
  const ui = () => { pBtn.classList.toggle('paused', v.paused && !held); pBtn.setAttribute('aria-label', v.paused ? 'Play reel' : 'Pause reel'); last = -1 };
  v.addEventListener('play', ui); v.addEventListener('pause', ui);
  let user = !still;                       /* does the visitor want the reel running? */
  const reel = () => user && onscreen && !held ? play(v) : v.pause();
  const toggle = () => { user = v.paused; reel() };
  const step = d => { const f = frame(); const t = d > 0 ? cuts.find(c => c > f) ?? 0 : [...cuts].reverse().find(c => c < f - 6) ?? 0; seek(t / fps + half) };
  new IntersectionObserver(([e]) => { onscreen = e.isIntersecting; reel() }, { threshold: .15 }).observe($('#viewer'));
  $('.ctl').onclick = e => { const a = e.target.closest('button')?.dataset.a; a === 'play' ? toggle() : a && step(a === 'next' ? 1 : -1) };

  /* Scrub anywhere on the ruler or lanes. */
  const at = e => { const r = ruler.getBoundingClientRect(); seek(clamp((e.clientX - r.left) / r.width, 0, 1) * dur) };
  tl.addEventListener('pointerdown', e => {
    if (e.button || !e.target.closest('.ruler,.lane')) return;
    held = true; ruler.focus({ preventScroll: true }); tl.setPointerCapture(e.pointerId); at(e); reel();
  });
  /* Keep keyboard focus on the ruler after a click, so space, arrows, Home and End work straight away. */
  tl.addEventListener('mousedown', e => { if (e.target.closest('.ruler,.lane')) e.preventDefault() });
  tl.addEventListener('pointermove', e => held && at(e));
  const drop = () => { if (!held) return; held = false; if (!v.seeking) want = null; reel(); ui() };
  tl.addEventListener('pointerup', drop); tl.addEventListener('pointercancel', drop);
  ruler.addEventListener('keydown', e => {
    const s = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (s) seek(v.currentTime + s * (e.shiftKey ? 5 : 1)); else if (e.key === 'Home') seek(0); else if (e.key === 'End') seek(dur);
    else if (e.key === ' ') toggle(); else return;
    e.preventDefault();
  });
  addEventListener('keydown', e => {
    if (!onscreen || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'j') step(-1); if (e.key === 'k') step(1);
  });
  /* The label chip is the layer's eye switch. */
  const eyes = $$('.layer .chip'), show = (i, on) => { on ? hid.delete(i) : hid.add(i); rows[i].classList.toggle('hid', !on); eyes[i].setAttribute('aria-pressed', on); if (i === cur) view.classList.toggle('blank', !on) };
  eyes.forEach((b, i) => b.onclick = () => { show(i, hid.has(i)); if (hid.size === layers.length) ML.reel.onempty?.() });
  ML.reel = { v, layers, cuts, fps, dur, seek, drop, play: () => reel(), now: () => want ?? v.currentTime, held: () => held, onscreen: () => onscreen, inLogo: () => cur === 0, blank: () => hid.has(cur), letter, showAll: () => layers.forEach((_, i) => show(i, true)) };
  mBtn.onclick = () => { still = !still; store.set('motion', still ? 'off' : 'on'); user = !still; reel(); sync() };
  sync(); ui();
})();
