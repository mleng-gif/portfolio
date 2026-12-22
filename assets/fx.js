/* Live effects on the reel, the expression box, the shy layers list, and everything the reel does when nobody's watching.
   Needs eggs.js (ML) and site.js (ML.reel). If WebGL is missing the reel simply plays clean. */
(() => {
  const R = ML.reel; if (!R) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { v, layers, cuts, fps, dur } = R, view = $('#viewer'), cv = $('#fxc'), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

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
  const gl = (() => { try { return cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }) } catch { return null } })();
  if (!gl) { bar.hidden = true }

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

  /* ---------- the shader ---------- */
  let draw = () => {}, clear = () => {};
  const W = innerWidth < 760 ? 720 : 1280, H = W * 9 / 16; cv.width = W; cv.height = H;
  if (gl) {
    const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const FS = `precision highp float;varying vec2 u;uniform sampler2D V,P;uniform vec2 m,mv;uniform float t,sp,gw,ec,mo,ka,tu;
const vec2 A=vec2(1.7778,1.);
float h(float n){return fract(sin(n*91.3)*4375.5);}
vec3 S(vec2 q){return texture2D(V,q).rgb;}
void main(){
 vec2 q=u,d=(u-m)*A;float g=exp(-dot(d,d)*16.);q-=mv*g;float edge=1.;
 if(tu>0.){vec2 c=q*2.-1.;c*=1.+dot(c,c)*.07*tu;q=c*.5+.5;float ln=floor(q.y*90.);q.x+=(h(ln+floor(t*24.))-.5)*.006*tu;float r=fract(t*.23);q.x+=smoothstep(.06,0.,abs(q.y-r))*.035*tu*sin(q.y*140.+t*40.);vec2 b=smoothstep(vec2(0.),vec2(.006),q)*smoothstep(vec2(0.),vec2(.006),1.-q);edge=b.x*b.y;}
 if(ka>0.){vec2 c=(q-.5)*A;float r=length(c),a=atan(c.y,c.x)+t*.12,s=6.28318/(2.+floor(ka*12.)*2.);a=abs(mod(a,s)-s*.5);c=r*vec2(cos(a),sin(a));q=c/A+.5;q=1.-abs(1.-mod(q,2.));}
 if(mo>0.){vec2 n=vec2(mix(150.,12.,sqrt(mo)));n.y=floor(n.x*.5625);n.x=floor(n.x);q=(floor(q*n)+.5)/n;}
 vec2 o=vec2(.045*sp,.006*sp)+mv*g*.45;
 vec3 c=vec3(S(q+o).r,S(q).g,S(q-o).b);
 if(gw>0.){vec3 b=vec3(0.);for(int i=0;i<20;i++){float f=float(i);vec2 w=vec2(cos(f*2.4),sin(f*2.4))*sqrt(f+.5)*.021/A;b+=max(S(q+w)-.38,0.);}c+=b*.1*gw;}
 if(tu>0.){c*=1.-.32*tu*(.5+.5*sin(u.y*720.));c*=mix(vec3(1.),vec3(1.12,.98,1.1)*(1.-.35*dot(u-.5,u-.5)*3.),tu);c+=.05*tu*(h(u.x*812.+u.y*371.+t)-.5);c*=edge;}
 if(ec>0.)c=max(c,texture2D(P,(u-.5)*(1.-.012*ec)+.5).rgb*(.72+.26*ec)-.004);
 gl_FragColor=vec4(c,1.);}`;
    const CP = 'precision mediump float;varying vec2 u;uniform sampler2D V;void main(){gl_FragColor=texture2D(V,u);}';
    const prog = f => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); gl.attachShader(p, o) }); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p };
    const main = prog(FS), copy = prog(CP), U = {}; 'V P m mv t sp gw ec mo ka tu'.split(' ').forEach(n => U[n] = gl.getUniformLocation(main, n));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return x };
    const src = tex(); let fb = [0, 1].map(() => { const x = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return { x, f } });
    gl.viewport(0, 0, W, H); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    clear = () => fb.forEach(b => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT) });
    /* The lettering is drawn, not filmed, so it gets its own frame when an effect needs it. */
    const lc = document.createElement('canvas'); lc.width = W; lc.height = H; const lx = lc.getContext('2d');
    const paths = $$('#lettering path').map(p => ({ p: new Path2D(p.getAttribute('d')), n: p.getTotalLength() }));
    const letter = () => {
      const { dash, fill } = R.letter, s = H * .78 / 576; lx.setTransform(1, 0, 0, 1, 0, 0); lx.fillStyle = '#000'; lx.fillRect(0, 0, W, H); lx.setTransform(s, 0, 0, s, W / 2 - 309.5 * s, H * .11);
      for (const { p, n } of paths) { lx.globalAlpha = 1; lx.strokeStyle = '#fff'; lx.lineWidth = 1.6; lx.setLineDash([n]); lx.lineDashOffset = dash * n; lx.stroke(p); lx.globalAlpha = fill; lx.fillStyle = '#fff'; lx.fill(p) } lx.globalAlpha = 1; return lc;
    };
    draw = (time, A, m, mv) => {
      const from = R.inLogo() ? letter() : v; if (from === v && v.readyState < 2) return;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, R.blank() ? (lx.setTransform(1, 0, 0, 1, 0, 0), lx.fillStyle = '#000', lx.fillRect(0, 0, W, H), lc) : from);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb[0].x); gl.useProgram(main);
      gl.uniform1i(U.V, 0); gl.uniform1i(U.P, 1); gl.uniform2f(U.m, m[0], m[1]); gl.uniform2f(U.mv, mv[0], mv[1]); gl.uniform1f(U.t, time % 1000);
      gl.uniform1f(U.sp, A.split); gl.uniform1f(U.gw, A.glow); gl.uniform1f(U.ec, A.echo); gl.uniform1f(U.mo, A.mosaic); gl.uniform1f(U.ka, A.kaleido); gl.uniform1f(U.tu, A.tube);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1].f); gl.drawArrays(gl.TRIANGLES, 0, 3); fb.reverse();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(copy); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb[0].x); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); draw = () => {}; cv.hidden = true; bar.hidden = true });
  }

  /* ---------- run only while something is happening ---------- */
  const m = [.5, .5], tgt = [.5, .5], mv = [0, 0]; let live = false, shown = false, t0 = performance.now(), prev = t0, inside = false;
  const amounts = time => { const A = {}; for (const id in FX) { const e = FX[id]; let x = 0; if (e.on) { x = e.f({ time, value: e.v, mouse, seed: e.seed }); x = Number.isFinite(x) ? clamp(x, 0, 100) : 0; e.out = x; x = Math.max(x / 100, .001) } A[id] = Math.max(x, burst[id] || 0) } return A };
  function loop(now) {
    const dt = Math.min(3, (now - prev) / 16.7); prev = now; const time = (now - t0) / 1000;
    for (let i = 0; i < 2; i++) { const d = (tgt[i] - m[i]) * (1 - .7 ** dt); m[i] += d; mv[i] += (clamp(d * 3.4, -.22, .22) - mv[i]) * (1 - .8 ** dt) }
    const A = amounts(time), any = Object.values(A).some(x => x > 0), en = Math.hypot(...mv);
    const on = R.onscreen() && !saver && (any || en > .0006);
    if (on) { draw(time, A, m, mv); if (sel) num.textContent = Math.round(sel.out) }
    if (on !== shown) { shown = on; cv.classList.toggle('on', on); view.classList.toggle('fx', on); if (!on) clear() }
    if (any || en > .0006) requestAnimationFrame(loop); else live = false;
  }
  function wake() { if (!live && gl) { live = true; prev = performance.now(); requestAnimationFrame(loop) } }
  view.addEventListener('pointermove', e => {
    const r = view.getBoundingClientRect(), w = Math.min(r.width, r.height * 16 / 9), h = w * 9 / 16; const x = (e.clientX - r.left - (r.width - w) / 2) / w, y = 1 - (e.clientY - r.top - (r.height - h) / 2) / h;
    if (!inside) { m[0] = x; m[1] = y; inside = true } tgt[0] = x; tgt[1] = y; mouse = clamp(x * 100, 0, 100); if (!ML.calm()) wake();
  });
  view.addEventListener('pointerleave', () => { inside = false; tgt[0] = m[0]; tgt[1] = m[1] });
  addEventListener('scroll', wake, { passive: true });

  /* ---------- save the frame you made ---------- */
  $('#fxsave').onclick = () => {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'), time = (performance.now() - t0) / 1000;
    if (gl) { draw(time, amounts(time), m, [0, 0]); g.drawImage(cv, 0, 0, 1280, 720) } else g.drawImage(v, 0, 0, 1280, 720);
    c.toBlob(b => { if (!b) return; const a = document.createElement('a'), name = `michael-leng_${$('#tc').textContent.replace(/:/g, '-')}.png`; a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ML.save(name) }, 'image/png');
  };

  /* ---------- rewind: shake the playhead ---------- */
  let turns = [], lastX = 0, dir = 0, rewinding = false;
  const tl = $('#tl');
  tl.addEventListener('pointermove', e => { if (!R.held()) { turns = []; lastX = e.clientX; return } const d = e.clientX - lastX; if (Math.abs(d) < 14) return; lastX = e.clientX; const s = Math.sign(d); if (s !== dir) { dir = s; const n = performance.now(); turns = turns.filter(t => n - t < 1900); turns.push(n); if (turns.length >= 6) rewind() } });
  function rewind() {
    if (rewinding) return; rewinding = true; turns = []; ML.found('rewind'); R.drop(); const was = !v.paused; v.pause(); burst = { tube: 1, split: .35 }; wake(); let t = Math.max(R.now(), 9), n = performance.now();
    (function back(now) { t -= (now - n) / 1000 * 9; n = now; if (t > 0) { R.seek(t); requestAnimationFrame(back) } else { R.seek(0); burst = {}; rewinding = false; if (was) R.play() } })(n);
  }

  /* ---------- hide every layer and it all falls over ---------- */
  const dlg = $('#crash');
  R.onempty = () => { v.pause(); ML.bleat(); dlg.showModal(); ML.found('crash') };
  dlg.addEventListener('close', () => { R.showAll(); R.seek(0); R.play() });

  /* ---------- screensaver ---------- */
  let saver = null, idle = performance.now(); const IDLE = +new URLSearchParams(location.search).get('idle') || 50000;
  function sleep() {
    const el = document.createElement('div'); el.className = 'saver'; el.innerHTML = $('#lettering').innerHTML; view.append(el); saver = el; v.pause(); ML.found('saver');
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
  const stir = () => { idle = performance.now(); if (saver) { saver.remove(); saver = null; view.classList.remove('asleep'); R.play() } };
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, stir, { passive: true }));
  setInterval(() => { if (!saver && !party && !document.hidden && R.onscreen() && !ML.calm() && !v.paused && !dlg.open && !Object.values(FX).some(f => f.on) && performance.now() - idle > IDLE) sleep() }, 1000);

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
    const a = ML.audio(); if (!a) return; party = { n: 0, next: a.currentTime + .08 }; pb.textContent = 'Stop the party'; showP(false); R.play();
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
        if (n % 4 === 0) setTimeout(() => { if (!party) return; R.seek(cuts[1 + Math.random() * (cuts.length - 1) | 0] / fps + .3 + Math.random() * .4); burst = { [ids[Math.random() * ids.length | 0]]: .35 + Math.random() * .5, split: Math.random() * .3 }; wake(); view.animate([{ transform: 'scale(1.035)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' }) }, Math.max(0, (t - a.currentTime) * 1000));
      }
      if (party && !R.onscreen()) stopParty();
    }, 30);
    ML.toast('The party cut', 'Press the shy layers button to stop it, or scroll away.', '#ff5c8d');
  }
  function stopParty() { if (!party) return; clearInterval(party.iv); party.out.gain.linearRampToValueAtTime(0, ML.audio().currentTime + .15); party = null; burst = {}; pb.textContent = 'Play the party cut' }
  addEventListener('visibilitychange', () => document.hidden && stopParty());
})();
