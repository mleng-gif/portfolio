/* Case study pages: the chapter timeline, the breakdown frame, and its eyedropper. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* ---------- chapters ---------- */
  const nav = $('#chaps'), ch = $$('[data-ch]'), head = document.createElement('b'); let tops = [], end = 1, cur = -1;
  const links = ch.map((s, i) => { s.id ||= 'c' + i; const a = document.createElement('a'), t = document.createElement('span'); a.href = '#' + s.id; t.textContent = a.title = s.dataset.ch; a.append(t); nav.append(a); return a });
  nav.append(head);
  const off = () => nav.getBoundingClientRect().bottom;
  function measure() {
    tops = ch.map((s, i) => i ? s.getBoundingClientRect().top + scrollY : 0); const last = ch.at(-1).getBoundingClientRect(); end = last.bottom + scrollY;
    links.forEach((a, i) => a.style.flex = `${(tops[i + 1] ?? end) - tops[i]} 1 0`);
    links.forEach((a, i) => a.classList.toggle('slim', a.clientWidth < Math.min(64, ch[i].dataset.ch.length * 7.3 + 12))); place();
  }
  function place() {
    const y = Math.min(end, scrollY + Math.min(off() + 40, innerHeight * .3)); let i = 0; while (i < tops.length - 1 && tops[i + 1] <= y) i++;
    if (scrollY < 4) i = 0; const a = links[i], f = scrollY < 4 ? 0 : (y - tops[i]) / ((tops[i + 1] ?? end) - tops[i]);
    head.style.transform = `translateX(${a.offsetLeft + Math.min(1, Math.max(0, f)) * a.offsetWidth}px)`;
    if (i !== cur) { links[cur]?.classList.remove('on'); links[cur]?.removeAttribute('aria-current'); a.classList.add('on'); a.setAttribute('aria-current', 'true'); cur = i }
    const t = a.firstChild; t.style.transform = ''; const over = t.getBoundingClientRect().right - (nav.clientWidth - 10); if (getComputedStyle(a).overflow === 'visible' && over > 0) t.style.transform = `translateX(${-over}px)`;
  }
  let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; place() }) } }, { passive: true });
  new ResizeObserver(measure).observe(document.body); measure();
  const go = i => { const t = ch[Math.min(ch.length - 1, Math.max(0, i))]; scrollTo({ top: t === ch[0] ? 0 : t.getBoundingClientRect().top + scrollY - off() + 24, behavior: ML.calm() ? 'auto' : 'smooth' }) };
  links.forEach((a, i) => a.onclick = e => { e.preventDefault(); go(i); history.replaceState(null, '', i ? a.hash : location.pathname) });
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'k') go(cur + 1); if (e.key === 'j') go(cur - 1) });

  const strip = $('.strip'), here = $('.strip [aria-current]'); if (strip && here) strip.scrollLeft = here.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft - (strip.clientWidth - here.offsetWidth) / 2;

  /* ---------- pins ---------- */
  const mark = (n, on) => $$(`[data-pin="${n}"]`).forEach(e => e.classList.toggle('on', on));
  let stuck = null;
  $$('[data-pin]').forEach(e => {
    const n = e.dataset.pin; e.addEventListener('pointerenter', () => mark(n, true)); e.addEventListener('pointerleave', () => n !== stuck && mark(n, false));
    if (e.matches('.pin')) { e.addEventListener('focus', () => mark(n, true)); e.addEventListener('blur', () => n !== stuck && mark(n, false)); e.onclick = () => { const was = stuck; if (stuck) { stuck = null; mark(was, false) } if (was !== n) { stuck = n; mark(n, true) } } }
  });
  const safe = $('#safe'); if (safe) safe.onclick = () => { const on = $('.fr').classList.toggle('show-safe'); safe.setAttribute('aria-pressed', on); safe.textContent = on ? 'Hide title safe' : 'Show title safe' };

  /* ---------- eyedropper and swatches ---------- */
  const copy = async h => { try { await navigator.clipboard.writeText(h); ML.toast('Copied ' + h, 'It’s on your clipboard.', h) } catch { ML.toast(h, 'Your browser blocked copying, so here it is.', h) } };
  $$('.sw').forEach(b => b.onclick = () => copy(b.dataset.hex));
  const img = $('[data-pick] img'); if (!img) return;
  let g = null, hex = null; const c = document.createElement('canvas');
  const ready = () => { if (g || !img.naturalWidth) return g; c.width = img.naturalWidth; c.height = img.naturalHeight; g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return g };
  const pick = e => {
    if (!ready()) return; const r = img.getBoundingClientRect(), x = Math.min(c.width - 1, Math.max(0, (e.clientX - r.left) / r.width * c.width | 0)), y = Math.min(c.height - 1, Math.max(0, (e.clientY - r.top) / r.height * c.height | 0)), d = g.getImageData(x, y, 1, 1).data;
    hex = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); $('#ichip').style.background = hex; $('#ihex').textContent = hex; $('#irgb').textContent = `R ${String(d[0]).padStart(3)} G ${String(d[1]).padStart(3)} B ${String(d[2]).padStart(3)}`;
  };
  img.addEventListener('pointermove', pick); img.addEventListener('click', e => { pick(e); if (hex) copy(hex) });
})();
