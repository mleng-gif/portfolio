/* One small world per career stop. Each is built around a camera at the origin looking down -z.
   bg: horizon, zenith, glow, accent, path ink. via: where the camera goes next. build() returns a function called every frame with
   p, the distance from this stop (-1 at the one before, 0 here, 1 at the next). */
import * as T from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import GLYPHS from './glyphs.json';
import { FOG, NOISE, rng, smooth, clamp, mix } from './engine.js';

const TAU = Math.PI * 2, V = (x, y, z) => new T.Vector3(x, y, z);
const WV = `varying vec2 v;varying vec3 w;void main(){v=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`;
const add = (K, geo, mat, at, rot) => { const m = new T.Mesh(geo, mat); if (at) m.position.set(...at); if (rot) m.rotation.set(...rot); K.group.add(m); return m };
const inst = (geo, n, attrs) => { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in attrs) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(attrs[k][1]), attrs[k][0])); g.instanceCount = n; return g };
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t };
/* Solids wind one way, holes the other. Overlapping strokes stay separate solids, which is what the lettering needs. */
const shapes = d => new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap(p => {
  const C = p.subPaths.map(c => { const pts = c.getPoints(10), s = new T.Shape(); s.curves = c.curves; s.currentPoint = c.currentPoint; return { s, pts, a: T.ShapeUtils.area(pts) } }).filter(c => Math.abs(c.a) > 1), big = C.reduce((m, c) => Math.abs(c.a) > Math.abs(m.a) ? c : m), S = C.filter(c => c.a * big.a > 0), inside = (q, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > q.y) !== (P[j].y > q.y) && q.x < (P[j].x - P[i].x) * (q.y - P[i].y) / (P[j].y - P[i].y) + P[i].x) r = !r; return r };
  C.filter(c => c.a * big.a < 0).forEach(h => { const o = S.filter(c => inside(h.pts[0], c.pts)).sort((x, y) => Math.abs(x.a) - Math.abs(y.a))[0]; o?.s.holes.push(h.s) }); return S.map(c => c.s);
});
const std = o => new T.MeshPhysicalMaterial({ roughness: .3, metalness: .1, clearcoat: .6, clearcoatRoughness: .2, ...o });
/* light shaft */
const beam = (K, at, rot, len, r, col, o = .16) => { const g = new T.CylinderGeometry(.15, r, len, 20, 1, true); g.translate(0, -len / 2, 0); return add(K, g, K.shader({ uniforms: { c: { value: new T.Color(col) }, o: { value: o } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: `varying vec2 v;varying vec3 w,n;void main(){v=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}uniform vec3 c;uniform float o;varying vec2 v;varying vec3 w,n;void main(){float e=abs(dot(normalize(n),normalize(cameraPosition-w)));gl_FragColor=vec4(c*o*pow(max(v.y,1e-3),1.7)*pow(max(e,1e-3),1.6)*clear(w)*smoothstep(1.,8.,distance(w,cameraPosition)),1.);}` }), at, rot) };

export const WORLDS = {
  /* ---------- the lettering, drawn, extruded, then flown through ---------- */
  start: {
    bg: ['#0c1119', '#040507', '#345a9c', '#5ba4ff', '#8fc0ff'], fog: .011, focus: 15, bloom: .34, via: [[0, .3, -14], [0, .4, -26], [3, 0, -44]], turn: -.32, next: [4, -3, -26],
    build(K) {
      const g = new T.Group(), all = shapes(K.D.logo), m = std({ color: '#93a6cb', metalness: .45, roughness: .32, envMapIntensity: .9 }), parts = [], r = rng(3); g.position.set(0, .1, -15); g.scale.set(.0186, -.0186, .0186); K.group.add(g);
      const lm = new T.LineBasicMaterial({ color: '#9cc6ff', transparent: true });
      all.forEach((s, i) => { const e = new T.ExtrudeGeometry(s, { depth: 46, bevelEnabled: true, bevelThickness: 3, bevelSize: 1.4, bevelSegments: 2, curveSegments: K.small ? 6 : 12 }); e.translate(-309.5, -288, -23); const o = new T.Mesh(toCreasedNormals(e, .7), m), pt = [s, ...s.holes].flatMap(h => { const a = h.getPoints(8); return a.flatMap((p, j) => [p, a[(j + 1) % a.length]]) }).map(p => V(p.x - 309.5, p.y - 288, 26)), l = new T.LineSegments(new T.BufferGeometry().setFromPoints(pt), lm); g.add(o, l); parts.push({ o, l, n: pt.length, d: V((r() - .5) * 900, (r() - .5) * 700, (r() - .2) * 900), a: V((r() - .5) * 4, (r() - .5) * 4, (r() - .5) * 4), i }) });
      let t0 = null; const ez = x => 1 - (1 - x) ** 3;
      return (p, t, dt, calm) => {
        t0 ??= t; const a = calm ? 9 : t - t0, q = ez(smooth(.12, .62, p)); lm.opacity = clamp(2.6 - a) * .9 + .0001;
        for (const x of parts) { const b = ez(clamp((a - x.i * .02) / 1.3)), c = ez(clamp((a - 1 - x.i * .03) / .9)); x.l.geometry.setDrawRange(0, Math.floor(x.n * b / 2) * 2); x.l.visible = a < 2.7 && p < .05; x.o.visible = c > 0; x.o.scale.z = Math.max(.001, c); x.o.position.copy(x.d).multiplyScalar(q); x.o.rotation.set(x.a.x * q, x.a.y * q, x.a.z * q) }
        g.rotation.y = calm ? .16 : Math.sin(t * .4) * .13;
      };
    }
  },

  /* ---------- 28 of the forum signatures in a slow helix ---------- */
  tags: {
    bg: ['#330a2c', '#0a0210', '#ff3f98', '#ff8fc6', '#ffd3ea'], fog: .0135, focus: 13, bloom: .26, via: [[0, 0, -26], [0, 0, -52], [0, 1, -70]], turn: .42, next: [-6, 2, -24],
    build(K) {
      const P = []; for (let i = 0; i < 28; i++) { const m = K.panel('trip/tags', 5.6, { ar: 500 / 170, color: '#ffd3ea', gain: 1.15, href: K.D.stops[K.k].href }); K.clips.at(-1).u.uR.value.set((i % 4) / 4, 1 - (Math.floor(i / 4) + 1) / 7, .25, 1 / 7); P.push(m) }
      K.panel('trip/c4d', 5.2, { at: [4.9, 2.2, -11.5], rot: [0, -.35, .03], color: '#ffd3ea' });
      return (p, t) => P.forEach((m, i) => { const a = i * .86 + t * .06, r = 6 + (i % 3) * 1.5; m.position.set(Math.cos(a) * r, Math.sin(a) * r * .72 + .6, -9 - i * 2.05); m.rotation.set(Math.sin(t * .5 + i) * .08, -Math.cos(a) * .55, Math.sin(t * .4 + i * 2) * .06) });
    }
  },

  /* ---------- a letter as the type designer sees it, then through the bowl of the g ---------- */
  parsons: {
    bg: ['#8d0a17', '#2b0208', '#ff3a2c', '#ffffff', '#ffffff'], fog: .0115, focus: 14, bloom: .22, via: [[0, 0, -14], [0, 0, -34], [-2, 1, -56]], turn: -.38, next: [5, 1, -26],
    build(K) {
      const G = GLYPHS.g, k = .0165, on = [], hd = [], ends = []; let q = [0, 0], first = q;
      for (const [o, a] of G.ops) { if (o === 'moveTo') { q = first = a[0]; on.push(q) } else if (o === 'lineTo') { q = a[0]; on.push(q) } else if (o === 'curveTo' || o === 'qCurveTo') { const e = a.at(-1), c = a.slice(0, -1); hd.push(q, c[0], e, c.at(-1)); ends.push(c[0], c.at(-1)); q = e; on.push(q) } }
      const sh = shapes(G.d), box = new T.Box2().setFromPoints(sh.flatMap(s => s.getPoints(12))), holes = sh.flatMap(s => s.holes).map(h => new T.Box2().setFromPoints(h.getPoints(12))).sort((a, b) => b.max.y - a.max.y), c = (holes[0] || box).getCenter(new T.Vector2());
      const at = ([x, y], z = 0) => V((x - c.x) * k, (y - c.y) * k, z), root = new T.Group(); root.position.set(0, .2, -14); K.group.add(root);
      const line = (o, col = '#fff') => K.shader({ uniforms: { o: { value: o }, c: { value: new T.Color(col) } }, transparent: true, depthWrite: false, vertexShader: `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}uniform float o;uniform vec3 c;varying vec3 w;void main(){gl_FragColor=vec4(c*1.2,o*clear(w)*smoothstep(1.,5.,distance(w,cameraPosition)));}` });
      const outline = new T.BufferGeometry().setFromPoints(sh.flatMap(s => [s, ...s.holes]).flatMap(h => { const a = h.getPoints(14); return a.flatMap((p, i) => [p, a[(i + 1) % a.length]]) }).map(p => at([p.x, p.y])));
      const onion = Array.from({ length: 15 }, (_, i) => { const l = new T.LineSegments(outline, line(i ? .5 * (1 - i / 16) : 1)); l.position.z = -i * 2.3; root.add(l); return l });
      root.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(hd.map(p => at(p, .05))), line(.75, '#ffb3aa')));
      const sq = new T.InstancedMesh(new T.BoxGeometry(.2, .2, .06), new T.MeshBasicMaterial({ color: '#fff' }), on.length), dt = new T.InstancedMesh(new T.SphereGeometry(.1, 10, 8), new T.MeshBasicMaterial({ color: '#ffb3aa' }), ends.length), M = new T.Matrix4(); on.forEach((p, i) => sq.setMatrixAt(i, M.setPosition(at(p, .06)))); ends.forEach((p, i) => dt.setMatrixAt(i, M.setPosition(at(p, .06)))); root.add(sq, dt);
      const e = new T.ExtrudeGeometry(sh, { depth: 30, bevelEnabled: false, curveSegments: 10 }); e.translate(-c.x, -c.y, 0); e.scale(k, k, k); const body = new T.Mesh(e, std({ color: '#7c0a16', roughness: .5, emissive: '#3a0309' })); body.position.z = -.6; root.add(body);
      add(K, new T.PlaneGeometry(140, 90), K.shader({ transparent: true, depthWrite: false, vertexShader: WV, fragmentShader: `${FOG}varying vec2 v;varying vec3 w;void main(){vec2 g=v*vec2(70.,45.),d=fwidth(g),a=abs(fract(g-.5)-.5)/d,b=abs(fract(g/5.-.5)-.5)/fwidth(g/5.);float l=max((1.-min(min(a.x,a.y),1.))*.12,(1.-min(min(b.x,b.y),1.))*.3);gl_FragColor=vec4(vec3(1.,.75,.7),l*clear(w)*2.2);}` }), [0, 0, -52]);
      return (p, t) => { root.rotation.y = Math.sin(t * .3) * .12 * (1 - smooth(.1, .3, p)); onion.forEach((l, i) => { l.rotation.z = i * .02 * Math.sin(t * .5) }) };
    }
  },

  /* ---------- a stadium at night. The yard lines count years. ---------- */
  cbs: {
    bg: ['#081a50', '#01030c', '#3f7bff', '#ffffff', '#cfe0ff'], fog: .0095, focus: 14, bloom: .42, via: [[-3.8, -.3, -15], [0, .2, -34], [0, 2.4, -74]], turn: .34, next: [-4, 8, -26],
    build(K) {
      const nums = paint(1024, 128, (g, w, h) => { g.fillStyle = '#fff'; g.font = '600 116px "Plex Mono",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';['14', '15', '16', '17', '18', '19'].forEach((s, i) => g.fillText(s, (i + .5) * w / 8, h / 2 + 6)) });
      add(K, new T.PlaneGeometry(52, 180), K.shader({ uniforms: { n: { value: nums } }, vertexShader: WV, fragmentShader: `${FOG}${NOISE}varying vec2 v;varying vec3 w;uniform sampler2D n;void main(){float x=(v.x-.5)*52.,z=v.y*180.;float s=step(.5,fract(z/20.));vec3 c=mix(vec3(.006,.04,.022),vec3(.009,.056,.03),s);c*=.7+.6*n3(vec3(x*9.,z*9.,0.));
        float aa=fwidth(z);float l=1.-smoothstep(.1,.1+aa,abs(fract(z/10.+.5)-.5)*10.);float hs=(1.-smoothstep(.06,.06+aa,abs(fract(z/2.+.5)-.5)*2.))*step(abs(abs(x)-3.4),.45);l=max(l,hs)*step(abs(x),23.);l=max(l,step(abs(abs(x)-23.4),.4));
        float k=floor(z/20.+.5),zz=z-k*20.;vec2 q=vec2((abs(x)-13.)/6.+.5,zz/5.+.5);if(x<0.)q.x=1.-q.x;if(x>0.)q=vec2(1.-q.x,q.y);q=vec2(x<0.?(x+13.)/6.+.5:(x-13.)/6.+.5,q.y);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&k>0.&&k<7.)l=max(l,texture2D(n,vec2((k-1.+q.x)/8.,q.y)).a);
        c=mix(c,vec3(.75,.85,1.),l*.8);float d=distance(w.xz,cameraPosition.xz);c*=.5+1.6*exp(-d*.03);gl_FragColor=vec4(haze(c,w),1.);}` }), [0, -3.4, -72], [-Math.PI / 2, 0, 0]);
      const r = rng(11), n = K.small ? 5000 : 13000, a = [], b = []; for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, tier = r(), z = 14 - r() * 170, y = tier * 22; a.push(sd * (28 + tier * 26 + r() * .8), y - 2 + (tier > .52 ? 3 : 0), z); b.push(r()) }
      const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(a, 3)); cg.setAttribute('b', new T.Float32BufferAttribute(b, 1));
      const crowd = new T.Points(cg, K.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float b;uniform float uTime;varying float f,c;varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 m=viewMatrix*q;float k=fract(b*97.+uTime*(.05+b*.12));f=smoothstep(.015,0.,k)*step(.35,fract(b*31.));c=b;gl_PointSize=clamp((90.+f*420.)/-m.z,1.5,26.);gl_Position=projectionMatrix*m;}`, fragmentShader: `${FOG}varying float f,c;varying vec3 w;void main(){float d=length(gl_PointCoord-.5);vec3 k=mix(vec3(.1,.2,.6),vec3(.55,.62,.8),step(.8,c));gl_FragColor=vec4((k*.42+f*6.)*smoothstep(.5,.05,d)*clear(w),1.);}` })); crowd.frustumCulled = false; K.group.add(crowd);
      const lamp = new T.MeshBasicMaterial({ color: new T.Color(5, 5.6, 7) }), pole = std({ color: '#0a1330' }); for (const [x, z] of [[-31, -26], [31, -40], [-31, -78], [31, -92]]) { add(K, new T.CylinderGeometry(.4, .6, 34, 8), pole, [x, 12, z]); const im = new T.InstancedMesh(new T.CircleGeometry(.62, 14), lamp, 15), m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(.35, x < 0 ? 1 : -1, 0, 'YXZ')); for (let i = 0; i < 15; i++) { m.compose(V((i % 5 - 2) * 1.6, (Math.floor(i / 5) - 1) * 1.6, 0).applyQuaternion(q).add(V(x, 28, z)), q, V(1, 1, 1)); im.setMatrixAt(i, m) } K.group.add(im); beam(K, [x, 28, z], [.1, 0, x < 0 ? .82 : -.82], 46, 13, '#7fa8ff', .2) }
      const h = K.D.stops[K.k].href; K.panel('cbs/nfl', 10.5, { at: [2.9, 2.5, -14.5], rot: [0, -.1, 0], color: '#6f9bff', video: 1, gain: 1.25, href: h, bend: .012 });
      [['cbs/studio', 13, [-11, 3.6, -33], .5], ['cbs/packers', 8, [9, 2.4, -40], -.5], ['cbs/seahawks', 8, [-8.5, 2.6, -52], .5], ['cbs/cardinals', 8, [9, 3, -64], -.5], ['cbs/player', 8, [-9, 3, -76], .5]].forEach(([n, w, at, y], i) => K.panel(n, w, { at, rot: [0, y, 0], color: '#6f9bff', video: i === 1 || i === 2, gain: 1.2, href: h }));
    }
  },

  /* ---------- a gravity well ---------- */
  pbs: {
    bg: ['#0e0830', '#020109', '#6a4cff', '#c9b8ff', '#e4dbff'], fog: .0095, focus: 15, bloom: .36, via: [[-5.4, -.6, -17], [-3.4, -1.6, -32], [4.5, 0, -46], [5, 1, -68]], turn: -.36, next: [2, -2, -24],
    build(K) {
      const w0 = V(5.4, -4.2, -27), mass = { value: V(w0.x, w0.z, 13) };
      add(K, new T.PlaneGeometry(150, 150, K.small ? 90 : 170, K.small ? 90 : 170), K.shader({ uniforms: { m: mass }, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `uniform vec3 m;uniform float uTime;varying vec2 g;varying vec3 w;varying float h;void main(){vec3 p=vec3(position.x,0.,position.y-40.);float r=length(p.xz-m.xy);h=m.z*4.2/sqrt(r*r*.55+18.);p.y-=h;p.y+=sin(r*.55-uTime*1.6)*.22*exp(-r*.04);g=position.xy;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}varying vec2 g;varying vec3 w;varying float h;void main(){vec2 a=g/2.5,d=fwidth(a),l=abs(fract(a-.5)-.5)/d;float k=1.-min(min(l.x,l.y),1.);vec3 c=mix(vec3(.28,.2,1.),vec3(1.,.62,.95),smoothstep(2.,12.,h));gl_FragColor=vec4(c*(.7+h*.16),k*clear(w)*.85+.03*clear(w));}` }), [0, -2.6, 0]);
      const pl = add(K, new T.SphereGeometry(3.5, 64, 40), K.shader({ vertexShader: `varying vec3 n,w,o;void main(){o=normal;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}${NOISE}varying vec3 n,w,o;void main(){vec3 N=normalize(n),E=normalize(cameraPosition-w);float b=o.y*7.+fbm(vec3(o.x*2.,o.y*9.,o.z*2.))*2.2;vec3 k=mix(vec3(.05,.03,.3),vec3(.75,.42,.95),.5+.5*sin(b));k=mix(k,vec3(1.,.85,.8),smoothstep(.6,1.,sin(b*1.9+1.))*.6);float l=clamp(dot(N,normalize(vec3(-.6,.7,.5))),0.,1.);float f=pow(1.-max(dot(N,E),0.),2.6);gl_FragColor=vec4(haze(k*(.06+l*1.15)+vec3(.42,.3,1.)*f*1.6,w),1.);}` }), [w0.x, w0.y, w0.z]);
      const ring = new T.MeshBasicMaterial({ color: '#cfc2ff', transparent: true, opacity: .55, side: T.DoubleSide }), o1 = add(K, new T.TorusGeometry(5.6, .018, 6, 120), ring, [w0.x, w0.y, w0.z], [1.25, .2, 0]), o2 = add(K, new T.TorusGeometry(7.4, .014, 6, 140), ring, [w0.x, w0.y, w0.z], [1.5, -.3, 0]);
      const sat = new T.Group(), sm = std({ color: '#f1eeff', metalness: .5 }), sp = std({ color: '#5a3cff', emissive: '#2a12a0' }); sat.add(new T.Mesh(new T.BoxGeometry(.5, .5, .8), sm)); for (const s of [-1, 1]) { const a = new T.Mesh(new T.BoxGeometry(1.5, .04, .62), sp); a.position.x = s * 1.1; sat.add(a) } K.group.add(sat); add(K, new T.RingGeometry(4.6, 6.6, 120, 1), K.shader({ side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: `varying vec2 o;varying vec3 w;void main(){o=position.xy;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}${NOISE}varying vec2 o;varying vec3 w;void main(){float r=length(o);float b=n3(vec3(r*9.,0.,0.))*.7+n3(vec3(r*31.,0.,3.))*.4;gl_FragColor=vec4(vec3(.8,.62,1.)*(.5+b),b*b*1.3*smoothstep(4.6,4.8,r)*smoothstep(6.6,6.3,r)*clear(w));}` }), [w0.x, w0.y, w0.z], [1.32, .22, 0]);
      const h = K.D.stops[K.k].href; K.panel('pbs/title', 7.6, { at: [2.6, 3.3, -14], rot: [.04, -.12, 0], color: '#c9b8ff', video: 1, href: h });
      [['pbs/ep-edge', [-9.5, 2.6, -31], .6], ['pbs/ep-illusion', [-6, 4.4, -46], .4], ['pbs/ep-holes', [13, 4, -52], -.6]].forEach(([n, at, y]) => K.panel(n, 6.5, { at, rot: [0, y, 0], color: '#c9b8ff', href: h }));
      return (p, t) => { pl.rotation.y = t * .1; o1.rotation.z = t * .1; o2.rotation.z = -t * .07; const a = t * .45; sat.position.set(w0.x + Math.cos(a) * 5.6, w0.y + Math.sin(a) * 1.7 + .6, w0.z + Math.sin(a) * 5.3); sat.rotation.set(t * .3, t * .5, 0) };
    }
  },

  /* ---------- Super Bowl 50: straight through the zero, in a storm of confetti ---------- */
  sb50: {
    bg: ['#3a1d02', '#0a0401', '#ffa51e', '#ffd36b', '#ffe9b0'], fog: .011, focus: 15, bloom: .5, via: [[0, 0, -16], [0, 0, -32], [-3, 1, -58]], turn: .4, next: [-5, 0, -26],
    build(K) {
      const k = .0148, gold = std({ color: '#ffbf47', metalness: 1, roughness: .19, clearcoat: 1, envMapIntensity: 2.4, emissive: '#5a2c00', emissiveIntensity: .5 }), root = new T.Group(); root.position.set(0, 0, -16.5); K.group.add(root);
      const zero = shapes(GLYPHS['0'].d).sort((a, b) => Math.abs(T.ShapeUtils.area(b.getPoints())) - Math.abs(T.ShapeUtils.area(a.getPoints())))[0], bb = new T.Box2().setFromPoints(zero.getPoints(12)), c = bb.getCenter(new T.Vector2()); zero.holes = zero.holes.sort((a, b) => Math.abs(T.ShapeUtils.area(b.getPoints())) - Math.abs(T.ShapeUtils.area(a.getPoints()))).slice(0, 1);
      const ex = { depth: 190, bevelEnabled: true, bevelThickness: 14, bevelSize: 9, bevelSegments: 4, curveSegments: 22 }; const mk = (s, dx) => { const e = new T.ExtrudeGeometry(s, ex); e.translate(-c.x + dx, -c.y, -95); e.scale(k, k, k); const m = new T.Mesh(toCreasedNormals(e, .6), gold); root.add(m); return m }; mk([zero], 0); mk(shapes(GLYPHS['5'].d), -GLYPHS['5'].w * 1.02);
      const n = K.small ? 500 : 1500, r = rng(5), b = Array.from({ length: n * 4 }, () => r()); const conf = new T.Mesh(inst(new T.PlaneGeometry(.5, .3), n, { b: [4, b] }), K.shader({ side: T.DoubleSide, vertexShader: `attribute vec4 b;uniform float uTime;varying vec3 w,c;varying float l;void main(){vec3 o=vec3((b.x-.5)*44.,mod(b.y*34.-uTime*(1.2+b.w*1.8),34.)-14.,-b.z*62.+4.);o.x+=sin(uTime*1.3+b.w*40.)*.9;float a=uTime*(2.+b.x*4.)+b.w*50.,q=b.y*6.28+uTime;vec3 p=position;p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;p.xz=mat2(cos(q),sin(q),-sin(q),cos(q))*p.xz;l=.45+.9*abs(cos(a));c=b.w<.5?vec3(1.,.62,.12):b.w<.72?vec3(1.,.95,.85):b.w<.88?vec3(.1,.3,1.):vec3(.9,.3,.06);vec4 s=modelMatrix*vec4(o+p,1.);w=s.xyz;gl_Position=projectionMatrix*viewMatrix*s;}`, fragmentShader: `${FOG}varying vec3 w,c;varying float l;void main(){gl_FragColor=vec4(haze(c*l,w),1.);}` })); conf.frustumCulled = false; K.group.add(conf);
      const bs = [-14, -7, 7, 14].map((x, i) => beam(K, [x, 20, -34], [0, 0, x * .02], 44, 5, '#ffb640', .34));
      const h = K.D.stops[K.k].href; K.panel('cbs/brady', 6, { at: [7.4, 1.6, -35], rot: [0, -.45, 0], color: '#ffd36b', video: 1, href: h }); K.panel('cbs/eye', 9, { at: [-9, 2.4, -44], rot: [0, .5, 0], color: '#ffd36b', video: 1, href: h });
      return (p, t) => { root.rotation.y = Math.sin(t * .5) * .09 * (1 - smooth(.08, .25, p)); bs.forEach((b, i) => b.rotation.set(Math.sin(t * .6 + i) * .18, 0, Math.sin(t * .45 + i * 1.7) * .45)) };
    }
  },

  /* ---------- the museum wall at its true scale, then through the globe it turns into ---------- */
  max: {
    bg: ['#06181d', '#010405', '#1f8a9c', '#9fe9f5', '#c8f4fb'], fog: .0095, focus: 21, bloom: .34, via: [[-7.5, .2, -9], [-15, .4, -26], [-8, 0, -48], [0, 0, -66], [2, 0, -84]], turn: -.3, next: [4, 2, -20],
    build(K) {
      const h = K.D.stops[K.k].href; const a = K.panel('max/wall', 33, { at: [3.6, 3.6, -23.5], rot: [0, -.1, 0], bend: .0032, color: '#9fe9f5', video: 1, gain: 1.35, href: h });
      const b = a.clone(); b.material = a.material.clone(); b.material.uniforms = { ...a.material.uniforms, uG: { value: .16 }, uR: { value: new T.Vector4(0, 1, 1, -1) } }; b.raycast = () => { }; b.position.y = 3.6 - 33 / 2.667 - .5; K.group.add(b);
      const who = paint(256, 512, (g, w, H) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 48, 34, 0, 7); g.fill(); g.beginPath(); g.roundRect(80, 92, 96, 200, 40); g.fill(); g.fillRect(88, 260, 34, 240); g.fillRect(134, 260, 34, 240) }), sm = K.shader({ uniforms: { t: { value: who } }, transparent: true, vertexShader: WV, fragmentShader: `${FOG}varying vec2 v;varying vec3 w;uniform sampler2D t;void main(){float a=texture2D(t,v).a;if(a<.5)discard;float e=a-texture2D(t,v+vec2(-.018,.006)).a;gl_FragColor=vec4(vec3(.004,.012,.014)+vec3(.3,.8,.9)*max(e,0.)*.7,1.);}` });
      [[-3.2, 1], [-.6, .74], [7.6, 1.02], [13, .96]].forEach(([x, s], i) => add(K, new T.PlaneGeometry(3.55 * s, 7.1 * s), sm, [x, -2.95 + 3.55 * s, -20.6 + (i % 2)]));
      const n = K.small ? 5000 : 15000, r = rng(9), p0 = [], p1 = [], c = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), th = i * 2.39996; p1.push(Math.cos(th) * q * 11, y * 11, Math.sin(th) * q * 11); p0.push((r() - .5) * 60, (r() - .5) * 26, (r() - .5) * 8 + 14); c.push(r()) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p1, 3)); g.setAttribute('q', new T.Float32BufferAttribute(p0, 3)); g.setAttribute('b', new T.Float32BufferAttribute(c, 1)); const u = { k: { value: 0 } };
      const globe = new T.Points(g, K.shader({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `${NOISE}attribute vec3 q;attribute float b;uniform float k,uTime;varying float a;varying vec3 w;void main(){float e=clamp(k*1.7-b*.7,0.,1.);e=e*e*(3.-2.*e);float t=uTime*.12;vec3 s=position;float land=smoothstep(.46,.54,fbm(normalize(s)*1.8+1.7));s.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*s.xz;vec3 p=mix(q,s,e);p+=sin(uTime*.7+b*50.)*.1;vec4 m=modelMatrix*vec4(p,1.);w=m.xyz;a=mix(.6,.14+land*1.1,e);vec4 v=viewMatrix*m;gl_PointSize=clamp(95./-v.z,1.3,9.);gl_Position=projectionMatrix*v;}`, fragmentShader: `${FOG}varying float a;varying vec3 w;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.42,.92,1.)*a*smoothstep(.5,.1,d)*clear(w)*1.5,1.);}` })); globe.position.set(-1, 0, -62); globe.frustumCulled = false; K.group.add(globe);
      K.panel('max/freeman', 12, { at: [-26, 3, -44], rot: [0, .9, 0], color: '#9fe9f5', href: h });
      return p => { u.k.value = smooth(-.1, .42, p) };
    }
  },

  /* ---------- the channel's ring system as a tunnel ---------- */
  fubo: {
    bg: ['#b02a0c', '#3c0719', '#ff8a1f', '#ffe27a', '#fff3cf'], fog: .0125, focus: 13, bloom: .26, thr: .95, via: [[-2.6, 0, -13], [0, 0, -30], [0, 0, -56], [0, -1, -76]], turn: .34, next: [-6, -2, -24],
    build(K) {
      const cols = ['#ff5a1f', '#ffb21f', '#e8175d', '#ffe27a', '#8f1240', '#ff8a5a'], rs = []; for (let i = 0; i < 24; i++) { const R0 = 7.6 + (i % 4) * 1.15, th = .55 + (i % 3) * .75, len = TAU * (i % 5 === 0 ? 1 : .42 + (i % 4) * .15); const m = add(K, new T.RingGeometry(R0, R0 + th, 90, 1, 0, len), K.shader({ side: T.DoubleSide, uniforms: { c: { value: new T.Color(cols[i % 6]) } }, vertexShader: WV, fragmentShader: `${FOG}uniform vec3 c;varying vec2 v;varying vec3 w;void main(){gl_FragColor=vec4(haze(c*1.15,w),1.);}` }), [0, .6, -7 - i * 3.1]); rs.push([m, (i % 2 ? 1 : -1) * (.12 + (i % 5) * .05), i]) }
      for (let i = 0; i < 9; i++) add(K, new T.TorusGeometry(9.4, .05, 8, 100), new T.MeshBasicMaterial({ color: new T.Color('#ffe9b8').multiplyScalar(1.6) }), [0, .6, -10 - i * 8]);
      const h = K.D.stops[K.k].href; K.panel('fubo/channel', 9, { at: [3, 1.7, -13], rot: [0, -.14, 0], color: '#fff3cf', href: h, bend: .01 });
      [['fubo/slate', 7.4, [-5, 1.6, -26], .5, 1], ['fubo/night-open', 7.4, [5, 1, -36], -.5, 1], ['fubo/mancave', 7.4, [-5, .8, -45], .5], ['fubo/football', 7.4, [5, 1.4, -54], -.5], ['fubo/type-ring', 5, [-4.6, 1, -64], .5]].forEach(([n, w, at, y, v]) => K.panel(n, w, { at, rot: [0, y, 0], color: '#fff3cf', video: v, href: h }));
      return (p, t) => rs.forEach(([m, s, i]) => { m.rotation.z = t * s + i * .7 + p * (i % 2 ? 1.2 : -1.2) });
    }
  },

  /* ---------- green screen on one side, code on the other ---------- */
  intuit: {
    bg: ['#03222a', '#000506', '#17c3d8', '#9ff3ff', '#d2fbff'], fog: .0125, focus: 15, bloom: .4, via: [[-3.4, 0, -15], [0, -.4, -32], [2, 0, -66]], turn: -.4, next: [6, 3, -26],
    build(K) {
      const words = ['const talent = await film("home")', 'key(green, { spill: .4 })', 'comp.add(codeLayer, "screen")', 'for (const e of engineers) light(e)', 'ring.rotation = time * 12', 'export default futures', 'if (deadline) render(16)', 'track(camera).solve()', 'grade(shot, "teal")', 'return hero.map(finish)'], code = paint(1024, 1024, (g) => { g.font = '500 25px "Plex Mono",monospace'; const r = rng(4); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${.35 + r() * .65})`; g.fillText('  '.repeat(r() * 5 | 0) + words[r() * words.length | 0], 20 + r() * 220, 34 * i + 28) } });
      const cm = (o, s) => K.shader({ uniforms: { t: { value: code }, o: { value: o }, s: { value: s } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: WV, fragmentShader: `${FOG}uniform sampler2D t;uniform float o,s;varying vec2 v;varying vec3 w;void main(){float a=texture2D(t,vec2(v.x,v.y*1.4+uTime*s)).a;float e=smoothstep(0.,.14,v.y)*smoothstep(1.,.86,v.y);gl_FragColor=vec4(vec3(.16,.86,1.)*a*o*e*clear(w)*smoothstep(1.5,7.,distance(w,cameraPosition)),1.);}` });
      for (let i = 0; i < 12; i++) add(K, new T.PlaneGeometry(15, 21), cm(.7 + (i % 3) * .3, (i % 2 ? 1 : -1) * (.012 + i * .002)), [(i % 2 ? 1 : -1) * (9 + (i % 3) * 3), 1.5, -8 - i * 5.5], [0, (i % 2 ? -1 : 1) * 1.05, 0]);
      add(K, new T.PlaneGeometry(44, 30), cm(.5, .01), [0, 2, -44]);
      const arcs = [6.4, 7.1, 8.3].map((r, i) => add(K, new T.RingGeometry(r, r + .05 + i * .06, 120, 1, 0, TAU * (.72 - i * .16)), new T.MeshBasicMaterial({ color: new T.Color('#7deeff').multiplyScalar(1.5), side: T.DoubleSide, transparent: true, opacity: .8 }), [3, 1.7, -16.5 - i * .4]));
      const h = K.D.stops[K.k].href; K.panel('intuit/justin-b', 10, { at: [3, 1.7, -15], rot: [0, -.1, 0], color: '#9ff3ff', gain: 1.15, href: h });
      const green = add(K, new T.PlaneGeometry(8.6, 7), new T.MeshBasicMaterial({ color: '#0a9c33', side: T.DoubleSide }), [-9, 1.8, -21.5], [0, .5, 0]); K.panel('intuit/justin-raw', 6.4, { at: [-8.6, 1.7, -20.8], rot: [0, .5, 0], color: '#6dff93', href: h });
      K.panel('intuit/topper', 15, { at: [1, 4.8, -37], rot: [.1, 0, 0], color: '#9ff3ff', video: 1, href: h }); K.panel('intuit/notifications', 8, { at: [7.6, .8, -50], rot: [0, -.5, 0], color: '#9ff3ff', video: 1, href: h }); K.panel('intuit/taxi', 8, { at: [-7.6, 1.4, -56], rot: [0, .5, 0], color: '#9ff3ff', href: h });
      return (p, t) => arcs.forEach((a, i) => a.rotation.z = t * (i % 2 ? -.35 : .22) + i);
    }
  },

  /* ---------- every card in the matrix, and the line that ties them together ---------- */
  cash: {
    bg: ['#eef763', '#dff04a', '#ffffff', '#101010', '#101010'], fog: .0105, focus: 13, bloom: .06, thr: 1.6, vig: .25, via: [[-4.4, .2, -15], [0, 1, -34], [-3, 2, -58]], turn: .36, next: [-4, 0, -26],
    build(K) {
      const r = rng(21), n = 98, a = []; for (let i = 0; i < n; i++) a.push(i % 14, Math.floor(i / 14), [0, 1, 2, 3, 4, 1, 2, 5][r() * 8 | 0], r()); const at = K.tex(`${K.D.base}/assets/trip/cash.webp`);
      const wall = new T.Mesh(inst(new T.PlaneGeometry(2.5, 4.44), n, { b: [4, a] }), K.shader({ side: T.DoubleSide, uniforms: { t: { value: at } }, vertexShader: `attribute vec4 b;uniform float uTime;varying vec2 v;varying vec3 w;varying float f;void main(){float an=(b.x-6.5)*.115,R=27.;float fl=smoothstep(0.,1.,sin(uTime*.55-b.x*.42-b.y*.3)*4.-3.)*3.14159;vec3 p=position;p.xz=mat2(cos(fl),-sin(fl),sin(fl),cos(fl))*p.xz;vec3 q=vec3(p.x,p.y+(b.y-2.6)*4.9,p.z);float c=cos(an),s=sin(an);vec3 o=vec3(q.x*c+sin(an)*(R-q.z),q.y,-(R-q.z)*c+q.x*s);v=vec2((uv.x+b.z)/6.,uv.y);f=cos(fl);vec4 m=modelMatrix*vec4(o,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`, fragmentShader: `${FOG}uniform sampler2D t;varying vec2 v;varying vec3 w;varying float f;void main(){vec3 c=f>0.?lin(texture2D(t,v).rgb):vec3(0.,.7,.1);gl_FragColor=vec4(haze(c,w),1.);}` })); wall.position.set(1, 0, -8); wall.frustumCulled = false; K.group.add(wall);
      const pts = [[-26, 7, -20], [-13, -1.2, -17], [-4, 6.4, -20], [7, 8, -17], [13, 1.5, -15], [4.5, -2.4, -11.5], [-5, 1, -14], [-7, 7.5, -26], [6, 5, -34], [10, -2, -42], [-6, -2.4, -46], [-14, 5, -54], [4, 7, -66]].map(p => V(...p)), tg = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 420, .17, 10);
      add(K, tg, K.shader({ vertexShader: WV, fragmentShader: `${FOG}varying vec2 v;varying vec3 w;void main(){float x=fract(v.x*2.6-uTime*.11);vec3 c=x<.16?vec3(0.,.68,.09):x<.26?vec3(1.):vec3(.008);gl_FragColor=vec4(haze(c,w),1.);}` }));
      const h = K.D.stops[K.k].href; [['cash/card', 4.7, [2.6, 1.3, -12], -.08], ['cash/bitcoin', 4, [7.3, 1.1, -14], -.3], ['cash/boost', 4, [-3.4, 2.7, -20], .2]].forEach(([n, w, at, y]) => K.panel(n, w, { at, rot: [0, y, 0], color: '#101010', video: 1, href: h })); K.panel('cash/invest', 9, { at: [7.5, 2, -46], rot: [0, -.5, 0], color: '#101010', href: h });
    }
  },

  /* ---------- type, turning ---------- */
  careerbuilder: {
    bg: ['#0a37f0', '#021a9a', '#2f7bff', '#ffb224', '#ffffff'], fog: .0105, focus: 13, bloom: .12, thr: 1.2, vig: .6, via: [[-4.6, 0, -13.5], [0, 0, -28], [0, 0, -46], [2, 0, -62]], turn: -.34, next: [4, -2, -26],
    build(K) {
      const row = (s, bg, fg) => paint(2048, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = '900 250px "Helvetica Neue Condensed","Arial Narrow",Impact,sans-serif'; g.textBaseline = 'middle'; const m = g.measureText(s).width; const k = Math.max(1, Math.round(w / m)); g.save(); g.scale(w / (m * k), 1); for (let i = 0; i < k; i++) g.fillText(s, i * m, h / 2 + 12); g.restore() });
      const ds = [['WORK LIFE ', '#ffb224', '#ffffff'], ['CRITICAL THINKING ', '#0a2ad0', '#5fa0ff'], ['DE-STRESS ', '#0b9a6d', '#ffffff'], ['LEADERSHIP ', '#ffffff', '#0a37f0'], ['FLEXIBILITY ', '#ff7a1f', '#ffffff'], ['SELF-STARTER ', '#04135e', '#ffb224']], drums = [];
      ds.forEach(([s, a, b], i) => { const t = row(s, a, b), y = (i % 2 ? 1 : -1) * (4.9 + Math.floor(i / 2) * 0), z = -22 - Math.floor(i / 2) * 13, g = new T.CylinderGeometry(3.1, 3.1, 46, 64, 1, true); const m = add(K, g, K.shader({ uniforms: { t: { value: t } }, vertexShader: `varying vec2 v;varying vec3 w,n;void main(){v=uv;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}uniform sampler2D t;varying vec2 v;varying vec3 w,n;void main(){vec3 c=lin(texture2D(t,vec2(-v.y*2.2+floor(v.x*6.)*.17,fract(v.x*6.))).rgb);c*=.42+.75*clamp(dot(normalize(n),normalize(cameraPosition-w)),0.,1.);gl_FragColor=vec4(haze(c,w),1.);}` }), [0, y + .4, z], [0, 0, Math.PI / 2]); const p = new T.Group(); p.position.copy(m.position); m.position.set(0, 0, 0); p.add(m); K.group.add(p); drums.push([p, (i % 2 ? 1 : -1) * .32]) });
      const h = K.D.stops[K.k].href; [['careerbuilder/stress', [1, 1.3, -12], -.02], ['careerbuilder/balance', [6.1, 1.3, -13], -.2], ['careerbuilder/hunt', [-8.6, 1, -16.5], .3]].forEach(([n, at, y]) => K.panel(n, 4.7, { at, rot: [0, y, 0], color: '#ffffff', video: 1, href: h }));
      return (p, t) => drums.forEach(([g, s]) => g.rotation.x = t * s);
    }
  },

  /* ---------- the voice of an AI, as light ---------- */
  verneek: {
    bg: ['#1b0630', '#040108', '#b03cff', '#f0b8ff', '#f6dcff'], fog: .011, focus: 15, bloom: .5, via: [[1.6, .5, -13], [1.8, .6, -26], [0, 0, -58]], turn: .32, next: [-5, 0, -26],
    build(K) {
      const orb = add(K, new T.IcosahedronGeometry(5, K.small ? 20 : 48), K.shader({ side: T.DoubleSide, transparent: true, vertexShader: `${NOISE}uniform float uTime;varying vec3 n,w,o;void main(){o=normal;float d=fbm(normal*1.7+uTime*.22);vec3 p=position*(1.+(d-.45)*.34);n=normalize(mat3(modelMatrix)*normalize(normal+(d-.45)*.5));vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}${NOISE}varying vec3 n,w,o;vec3 pal(float t){return .5+.5*cos(6.28318*(t+vec3(0.,.28,.58)));}void main(){vec3 E=normalize(cameraPosition-w);float f=1.-abs(dot(normalize(n),E));float k=fbm(o*2.4+vec3(uTime*.12,0.,uTime*.2));float s=fbm(vec3(atan(o.y,o.x)*2.2,length(o.xy)*2.-uTime*.35,uTime*.1));vec3 c=pal(k*1.3+f*.7+uTime*.03)*(.2+pow(f,1.7)*1.9)+pal(s+.4)*pow(s,3.)*1.6;gl_FragColor=vec4(c*vec3(1.05,.75,1.25),clamp(.42+f*.7,0.,.96)*smoothstep(.4,3.,distance(w,cameraPosition)));}` }), [2.2, .8, -15]);
      const n = K.small ? 3000 : 9000, r = rng(31), a = [], b = []; for (let i = 0; i < n; i++) { const th = r() * TAU, q = 5.6 + r() ** 2.2 * 9; a.push(Math.cos(th) * q, (r() - .5) * 1.3 * (q - 4) * .55, Math.sin(th) * q); b.push(r()) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('b', new T.Float32BufferAttribute(b, 1));
      const halo = new T.Points(g, K.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float b;uniform float uTime;varying float c;varying vec3 w;void main(){float r=length(position.xz),a=uTime*1.7/r+b*.2;vec3 p=position;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;p.y+=sin(uTime+b*30.)*.15;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;c=b;vec4 m=viewMatrix*q;gl_PointSize=clamp(70./-m.z,1.2,8.);gl_Position=projectionMatrix*m;}`, fragmentShader: `${FOG}varying float c;varying vec3 w;void main(){float d=length(gl_PointCoord-.5);vec3 k=mix(vec3(.95,.3,1.),vec3(.3,.55,1.),c);gl_FragColor=vec4(k*smoothstep(.5,.05,d)*clear(w)*1.1,1.);}` })); halo.position.copy(orb.position); halo.rotation.set(.35, 0, .28); halo.frustumCulled = false; K.group.add(halo);
      const h = K.D.stops[K.k].href; [['verneek/scene-1', 8, [-7, 1.6, -33], .5], ['verneek/scene-2', 8, [8.4, 1.4, -41], -.5], ['verneek/loop', 5, [-6.4, 1.2, -52], .5, 1]].forEach(([n, w, at, y, v]) => K.panel(n, w, { at, rot: [0, y, 0], color: '#f0b8ff', video: v, href: h }));
      return (p, t) => { orb.rotation.y = t * .1 };
    }
  },

  /* ---------- a swarm of agents deciding, and an index of 44 stocks ---------- */
  public: {
    bg: ['#06124c', '#01020a', '#2f6bff', '#9cc6ff', '#d4e6ff'], fog: .0105, focus: 14, bloom: .42, via: [[-4, 0, -14.5], [0, .4, -34], [0, 1, -68]], turn: -.36, next: [5, 1, -26],
    build(K) {
      const r = rng(17), hub = V(0, 6.5, -44), N = 150, nodes = Array.from({ length: N }, (_, i) => V((r() - .5) * 46, 1 + r() * 17, -16 - r() * 54)), hubs = Array.from({ length: 7 }, (_, i) => V(Math.cos(i / 7 * TAU) * 11, 7 + Math.sin(i / 7 * TAU) * 5, -44 + (r() - .5) * 12)), a = [], b = [], link = (p, q, s) => { a.push(p.x, p.y, p.z, q.x, q.y, q.z); b.push(0, s, 1, s) };
      nodes.forEach(n => link(n, hubs.reduce((m, h) => h.distanceTo(n) < m.distanceTo(n) ? h : m), r())); hubs.forEach(h => link(h, hub, r()));
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('b', new T.Float32BufferAttribute(b, 2)); K.group.add(new T.LineSegments(g, K.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec2 b;varying vec2 k;varying vec3 w;void main(){k=b;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}varying vec2 k;varying vec3 w;void main(){float p=fract(uTime*.32+k.y*7.);float d=p-k.x;float s=smoothstep(.22,0.,d)*step(0.,d);gl_FragColor=vec4(vec3(.3,.55,1.)*(.22+s*3.4)*clear(w),1.);}` })));
      const im = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 1), new T.MeshBasicMaterial({ color: new T.Color('#a9ccff').multiplyScalar(1.6) }), N + 8), M = new T.Matrix4();[...nodes, ...hubs, hub].forEach((n, i) => { const s = i < N ? .6 + r() : i < N + 7 ? 3 : 6; im.setMatrixAt(i, M.makeScale(s, s, s).setPosition(n)) }); K.group.add(im);
      const hs = Array.from({ length: 44 }, () => 1 + r() ** 2 * 7), c = hs.flatMap((h, i) => [i % 2 ? 1 : -1, Math.floor(i / 2), h, r()]);
      const bars = new T.Mesh(inst(new T.BoxGeometry(1.5, 1, 1.5).translate(0, .5, 0), 44, { b: [4, c] }), K.shader({ vertexShader: `attribute vec4 b;uniform float uTime;varying vec3 w,n;varying float y;void main(){float h=b.z*(.82+.18*sin(uTime*.9+b.w*20.));vec3 p=position;y=p.y;p.y*=h;p+=vec3(b.x*(9.4+mod(b.y,3.)*2.6),0.,-6.-b.y*3.);n=normal;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}varying vec3 w,n;varying float y;void main(){float t=step(.5,n.y);vec3 c=mix(vec3(.006,.02,.11),vec3(.03,.13,.7),y*y*y)*(.65+.5*abs(n.z));c=mix(c,vec3(.55,.8,1.)*1.3,t);gl_FragColor=vec4(haze(c,w),1.);}` })); bars.position.y = -4.4; bars.frustumCulled = false; K.group.add(bars);
      const h = K.D.stops[K.k].href; K.panel('public/keynote', 10.2, { at: [3.1, 1.9, -14.5], rot: [0, -.1, 0], color: '#9cc6ff', video: 1, href: h });
      [['public/frame-prompt', 9, [-7.6, 2.4, -29], .5], ['public/assets-spot', 9, [8, 2.4, -38], -.5, 1], ['public/ad-1', 4.4, [-6, 2.4, -46], .5], ['public/ad-3', 4.4, [6, 2.6, -55], -.5], ['public/swarms', 9, [-8, 3, -62], .5, 1]].forEach(([n, w, at, y, v]) => K.panel(n, w, { at, rot: [0, y, 0], color: '#9cc6ff', video: v, href: h }));
    }
  },

  /* ---------- today: a landscape made of live lines ---------- */
  yahoo: {
    bg: ['#1d0b4c', '#040210', '#a070ff', '#d8c8ff', '#ffffff'], fog: .009, focus: 24, bloom: .5, look: [-.04, 0, 0], via: [[0, .6, -24], [2, 1.4, -56], [0, 3, -80]], turn: .3, next: [-4, 4, -24],
    build(K) {
      const seg = K.small ? 110 : 220, rows = 40, p = [], ix = []; for (let i = 0; i <= seg; i++) for (let j = 0; j < 2; j++) p.push(i / seg, j, 0); for (let i = 0; i < seg; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix);
      const VS = lift => `${NOISE}attribute float r;uniform float uTime;varying vec3 w;varying float y,x,q;float H(float x,float r){float t=x*9.+uTime*.16+r*3.7;float a=n3(vec3(t,r*1.7,0.))*.9+n3(vec3(t*3.1,r,4.))*.34+n3(vec3(t*9.,r,9.))*.12;float m=smoothstep(.02,.32,abs(x-.5));return pow(a,1.7)*(1.1+m*11.);}void main(){x=position.x;q=r;float h=H(x,r);y=position.y;vec3 p=vec3((x-.5)*96.,${lift ? 'h+(position.y-.5)*.085' : 'mix(-3.,h,position.y)'},4.-r*2.5${lift ? '+.01' : ''});vec4 m=modelMatrix*vec4(p,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`;
      const ig = inst(g, rows, { r: [1, Array.from({ length: rows }, (_, i) => i)] }), f = new T.Mesh(ig, K.shader({ side: T.DoubleSide, vertexShader: VS(false), fragmentShader: `${FOG}varying vec3 w;varying float y,x,q;void main(){vec3 c=mix(vec3(.004,.002,.014),vec3(.07,.03,.2),y*y);gl_FragColor=vec4(haze(c,w),1.);}` })), l = new T.Mesh(ig, K.shader({ side: T.DoubleSide, vertexShader: VS(true), fragmentShader: `${FOG}varying vec3 w;varying float y,x,q;void main(){float p=fract(uTime*.1+q*.377),d=p-x;float s=smoothstep(.12,0.,d)*step(0.,d);vec3 c=mix(vec3(.5,.36,1.),vec3(1.,.95,1.),s)*(.85+s*3.4);gl_FragColor=vec4(mix(uFogC,c,clear(w)),1.);}` })); f.frustumCulled = l.frustumCulled = false; f.position.y = l.position.y = -4.6; K.group.add(f, l);
    }
  },

  /* ---------- keyframes that aren't filled in yet ---------- */
  next: {
    bg: ['#122650', '#03060f', '#ff9a5a', '#ffffff', '#ffffff'], fog: .0085, focus: 19, bloom: .4, via: [[0, 2, -40], [0, 8, -90], [0, 22, -170]],
    build(K) {
      K.panel('reel', 15.5, { from: 2.3, ar: 16 / 9, at: [4.4, 3, -19.5], rot: [0, -.12, 0], bend: .004, color: '#ffffff', video: 1, poster: '/assets/reel-poster.jpg', gain: 1.15 });
      const V0 = []; for (let i = 0; i < 10; i++) { const m = K.panel('trip/vibe', 5.4, { ar: 1.6, color: '#ffffff', href: K.D.stops[K.k].href }); K.clips.at(-1).u.uR.value.set((i % 5) / 5, i < 5 ? .5 : 0, .2, .5); V0.push(m) }
      const e = new T.EdgesGeometry(new T.OctahedronGeometry(1)), lm = new T.LineBasicMaterial({ color: new T.Color('#ffffff').multiplyScalar(1.4), transparent: true, opacity: .9 }), ks = [[0, .2, -31], [0, 2.4, -46], [0, 5, -64], [0, 8.5, -84], [0, 13, -108]].map((p, i) => { const l = new T.LineSegments(e, lm); l.position.set(p[0], p[1], p[2]); l.scale.set(1 + i * .35, 1 + i * .35, .45 + i * .15); K.group.add(l); return l });
      return (p, t) => { V0.forEach((m, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); m.position.set(s * (13.5 + k * 1.6) + (s > 0 ? 6 : -1), 1 + Math.sin(k * 2.1 + (s > 0 ? 1 : 0)) * 4.4 + Math.sin(t * .5 + i) * .25, -17 - k * 8); m.rotation.y = -s * .55 }); ks.forEach((l, i) => { l.rotation.z = t * .4 + i; l.scale.y = (1 + i * .35) * (1 + .06 * Math.sin(t * 2 - i)) }) };
    }
  },
};
