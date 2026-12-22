/* The camera, the motion path and the lens. The worlds themselves live in worlds.js.
   Built into assets/journey.js by `npm run build` in this folder. */
import * as T from 'three';
import { WORLDS } from './worlds.js';
import { DETAIL } from './detail.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) };
export const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };

export const NOISE = `float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export const FOG = `uniform vec3 uFogC;uniform float uFogD,uTime;
vec3 haze(vec3 c,vec3 w){float d=distance(w,cameraPosition)*uFogD;return mix(uFogC,c,exp(-d*d));}
float clear(vec3 w){float d=distance(w,cameraPosition)*uFogD;return exp(-d*d);}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}`;

export function create(canvas, D) {
  const small = Math.min(innerWidth, innerHeight) < 640;
  const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
  if (!R.capabilities.isWebGL2) throw 0;
  R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(55, 1.6, .1, 900), U = { uFogC: { value: new T.Color() }, uFogD: { value: .012 }, uTime: { value: 0 } };
  scene.fog = new T.FogExp2(0, .012);

  /* ---------- one light rig, one reflection ---------- */
  const key = new T.DirectionalLight(0xffffff, 2.4), rim = new T.DirectionalLight(0xffffff, 2), amb = new T.HemisphereLight(0xffffff, 0x202028, .8); scene.add(key, key.target, rim, rim.target, amb);
  const env = (() => {
    const s = new T.Scene(), box = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) };
    s.background = new T.Color(.012, .014, .02); box('#fff', 9, 0, 9, 2, 12, 3); box('#cfe0ff', 5, -9, 2, 3, 2, 9); box('#ffe6c8', 4, 9, 1, -3, 2, 10); box('#fff', 3, 0, -1, 10, 14, 1); box('#8fb0ff', 2, 3, -8, 0, 10, 2);
    const p = new T.PMREMGenerator(R), t = p.fromScene(s, .02).texture; p.dispose(); return t;
  })(); scene.environment = env; scene.environmentIntensity = .9;

  /* ---------- helpers handed to every world ---------- */
  const tl = new T.TextureLoader(), cache = {}, maxA = Math.min(8, R.capabilities.getMaxAnisotropy());
  const tex = (url, f) => cache[url] ??= (() => { const t = tl.load(url, x => { f?.(x); K.dirty = true }); t.anisotropy = maxA; return t })();
  const black = new T.DataTexture(new Uint8Array([10, 11, 14, 255]), 1, 1); black.needsUpdate = true;
  const K = { T, R, U, D, scene, cam, small, tex, black, env, dirty: true, links: [], clips: [] };
  K.shader = (o) => new T.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });

  const box = new T.BufferGeometry();
  const planeG = {}; const plane = n => planeG[n] ??= new T.PlaneGeometry(1, 1, n, 1);
  /* A clip hung in space, like a 3D layer: the picture, a hairline frame, and a dark back. */
  K.panel = (name, w, o = {}) => {
    const m = D.media[name] || {}, ar = o.ar || m.a, h = w / ar, u = { map: { value: black }, uS: { value: new T.Vector2(w, h) }, uB: { value: o.bend || 0 }, uG: { value: o.gain || 1 }, uC: { value: new T.Color(o.color || '#fff') }, uH: { value: 0 }, uR: { value: new T.Vector4(0, 0, 1, 1) }, uQ: { value: o.round || 0 } };
    const mat = K.shader({
      uniforms: u, side: T.DoubleSide,
      vertexShader: `varying vec2 v;varying vec3 w;uniform vec2 uS;uniform float uB;void main(){v=uv;vec3 p=position;p.z+=uB*p.x*p.x*uS.x;p.xy*=uS;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `${FOG}varying vec2 v;varying vec3 w;uniform sampler2D map;uniform vec2 uS;uniform vec3 uC;uniform vec4 uR;uniform float uG,uH,uQ;void main(){vec2 e=min(v,1.-v)*uS;float d=min(e.x,e.y);if(uQ>0.){vec2 q=max(uQ-e,0.);if(length(q)>uQ)discard;d=1.;}vec3 c;
      if(gl_FrontFacing){c=lin(texture2D(map,uR.xy+v*uR.zw).rgb)*uG;c=mix(c,uC*1.6,(1.-smoothstep(.015,.04,d))*(.25+uH));}else{c=vec3(.012)+uC*.5*(1.-smoothstep(.02,.05,d));}
      gl_FragColor=vec4(haze(c,w),1.);}`
    });
    const mesh = new T.Mesh(plane(o.bend ? 24 : 1), mat); mesh.position.set(...(o.at || [0, 0, -10])); mesh.rotation.set(...(o.rot || [0, 0, 0])); mesh.userData = { hov: u.uH, href: o.href, k: K.k };
    if (o.href) { mesh.geometry = mesh.geometry.clone(); mesh.geometry.computeBoundingSphere(); mesh.raycast = rayPanel; mesh.userData.w = w; mesh.userData.h = h; K.links.push(mesh) }
    const src = o.poster ? D.base + o.poster : m && (m.v ? `${D.base}/assets/${name}.jpg` : `${D.base}/assets/${name}.webp`);
    const c = { mesh, u, src, video: m.v && o.video ? `${D.base}/assets/${name}.mp4` : null, from: o.from || 0, el: null, k: K.k, live: false }; K.clips.push(c); K.group.add(mesh); return mesh;
  };
  const inv = new T.Matrix4(), lr = new T.Ray(), hit = new T.Vector3(), pl = new T.Plane(new T.Vector3(0, 0, 1), 0);
  function rayPanel(rc, out) { inv.copy(this.matrixWorld).invert(); lr.copy(rc.ray).applyMatrix4(inv); if (!lr.intersectPlane(pl, hit)) return; if (Math.abs(hit.x) < this.userData.w / 2 && Math.abs(hit.y) < this.userData.h / 2) { hit.applyMatrix4(this.matrixWorld); out.push({ distance: hit.distanceTo(rc.ray.origin), object: this, point: hit.clone() }) } }

  /* ---------- lay the worlds end to end ---------- */
  const N = D.stops.length, seg = D.seg, S = [], pts = []; let pos = new T.Vector3(), yaw = 0;
  const idx = [];
  D.stops.forEach((s, k) => {
    const W = WORLDS[s.id], q = new T.Quaternion().setFromEuler(new T.Euler(W.pitch || 0, yaw, 0, 'YXZ')), g = new T.Group(); g.position.copy(pos); g.quaternion.copy(q); g.updateMatrixWorld(true); g.visible = false; scene.add(g);
    const st = { k, id: s.id, W, g, q, p: pos.clone(), hidden: false, bg: W.bg.map(c => new T.Color(c)), fog: W.fog ?? .012, focus: W.focus || 12, look: new T.Quaternion().setFromEuler(new T.Euler(...(W.look || [0, 0, 0]), 'YXZ')) }; S.push(st);
    const L = a => new T.Vector3(...a).applyMatrix4(g.matrixWorld);
    if (k === 0) pts.push(L([0, 0, 16])); idx.push(pts.length); pts.push(pos.clone());
    (W.via || [[0, 0, -40]]).forEach(a => pts.push(L(a)));
    const last = (W.via || [[0, 0, -40]]).at(-1), to = W.next || [0, 0, -62]; pos = L([last[0] + to[0], last[1] + to[1], last[2] + to[2]]); yaw += W.turn || 0;
  });
  pts.push(pos); const curve = new T.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 6000;
  const lens = curve.getLengths(6000), total = lens.at(-1), at = i => lens[Math.round(i / (pts.length - 1) * 6000)], stopS = idx.map(at), dur = (N - 1) * seg;
  const HOLD = .17, ease = x => { const y = clamp((x - HOLD) / (1 - 2 * HOLD)); return .055 * x + .945 * y * y * y * (y * (6 * y - 15) + 10) };
  const sAt = t => { const x = clamp(t / seg, 0, N - 1), k = Math.min(N - 2, Math.floor(x)); return mix(stopS[k], stopS[k + 1], ease(x - k)) };
  const P = (s, o = new T.Vector3()) => curve.getPointAt(clamp(s / total), o);

  /* ---------- the motion path: one dot per frame, a keyframe at every stop ---------- */
  const DROP = 1.55, frames = Math.round(dur * D.fps), pathMat = K.shader({
    uniforms: { uNow: { value: 0 }, uInk: { value: new T.Color('#fff') }, uPx: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float f;uniform float uNow,uPx;varying float a,b;varying vec3 w;void main(){w=position;vec4 q=viewMatrix*vec4(position,1.);float d=f-uNow;b=exp(-abs(mod(d-uNow*3.,72.)-36.)*.55);a=smoothstep(.6,3.,-q.z);float big=mod(f,24.)<.5?1.7:1.;float sz=uPx*(.05+.05*b)*big/-q.z;a*=min(1.,sz/1.8)*(1.-smoothstep(${(seg * D.fps * .95).toFixed(1)},${(seg * D.fps * 1.35).toFixed(1)},d));gl_PointSize=clamp(sz,1.8,26.);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `${FOG}uniform vec3 uInk;varying float a,b;varying vec3 w;void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,.36,d);gl_FragColor=vec4(uInk*(1.+b*2.6),s*a*clear(w));}`
  });
  { const p = new Float32Array(frames * 3), f = new Float32Array(frames), v = new T.Vector3(); for (let i = 0; i < frames; i++) { P(sAt(i / D.fps), v); p.set([v.x, v.y - DROP, v.z], i * 3); f[i] = i } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('f', new T.BufferAttribute(f, 1)); const m = new T.Points(g, pathMat); m.frustumCulled = false; m.renderOrder = 5; const l = new T.Line(g, K.shader({ uniforms: pathMat.uniforms, transparent: true, depthWrite: false, vertexShader: `attribute float f;uniform float uNow;varying vec3 w;varying float a;void main(){w=position;a=.34*(1.-smoothstep(${(seg * D.fps * .95).toFixed(1)},${(seg * D.fps * 1.35).toFixed(1)},f-uNow));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `${FOG}uniform vec3 uInk;varying vec3 w;varying float a;void main(){gl_FragColor=vec4(uInk,a*clear(w)*smoothstep(.6,4.,distance(w,cameraPosition)));}` })); l.frustumCulled = false; scene.add(m, l) }
  const lineMat = K.shader({ uniforms: { uInk: pathMat.uniforms.uInk, uO: { value: .34 } }, transparent: true, depthWrite: false, vertexShader: `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${FOG}uniform vec3 uInk;uniform float uO;varying vec3 w;void main(){gl_FragColor=vec4(uInk,uO*clear(w)*smoothstep(.6,4.,distance(w,cameraPosition)));}` });
  const kfs = S.map((s, k) => {
    const g = new T.Group(), sAhead = Math.min(total, stopS[k] + 5.2), p = P(sAhead), t = curve.getTangentAt(clamp(sAhead / total)); g.position.set(p.x, p.y - DROP, p.z); const col = new T.Color(D.stops[k].color);
    const d = new T.Mesh(new T.OctahedronGeometry(.24), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .55, roughness: .3, metalness: .2 })); d.scale.set(1, 1, .45); d.lookAt(t.clone().negate()); g.add(d);
    const h = [[-2.1, .5], [2.1, -.5]].map(([a, b]) => { const v = t.clone().multiplyScalar(a); v.y += b; return v }), lg = new T.BufferGeometry().setFromPoints([h[0], h[1]]); g.add(new T.Line(lg, lineMat));
    h.forEach(v => { const b = new T.Mesh(new T.SphereGeometry(.07, 10, 8), new T.MeshBasicMaterial({ color: col })); b.position.copy(v); g.add(b) }); scene.add(g); return d;
  });

  /* ---------- what rushes past: tumbling keyframe icons and dust, wrapped around the camera ---------- */
  const B = 64, r0 = rng(7), nD = small ? 220 : 620, dg = new T.InstancedBufferGeometry(); { const o = new T.OctahedronGeometry(.16); o.computeVertexNormals(); dg.setAttribute('position', o.attributes.position); dg.setAttribute('normal', o.attributes.normal); dg.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: nD * 4 }, () => r0())), 4)); dg.instanceCount = nD }
  const debU = { uA: { value: new T.Color() }, uK: { value: 1 } }, WRAP = `vec3 wrap(vec3 b){vec3 p=b*64.;return mod(p-cameraPosition,64.)-32.+cameraPosition;}`;
  const deb = new T.Mesh(dg, K.shader({ uniforms: debU, vertexShader: `attribute vec4 b;uniform float uTime,uK;varying vec3 w,n;varying float c;${WRAP}mat3 rot(vec3 a,float t){a=normalize(a);float s=sin(t),k=cos(t),q=1.-k;return mat3(q*a.x*a.x+k,q*a.x*a.y-a.z*s,q*a.z*a.x+a.y*s,q*a.x*a.y+a.z*s,q*a.y*a.y+k,q*a.y*a.z-a.x*s,q*a.z*a.x-a.y*s,q*a.y*a.z+a.x*s,q*a.z*a.z+k);}
    void main(){vec3 o=wrap(b.xyz);vec3 d=o-cameraPosition;float r=length(d);float e=1.-smoothstep(${B * .36},32.,r);mat3 m=rot(b.xyz-.5,uTime*(.3+b.w)+b.w*40.);float s=(.35+b.w*b.w*2.2)*e*uK*smoothstep(1.6,4.,r);vec3 q=position*vec3(1.,1.,.42);n=m*normal;w=o+m*q*s;c=b.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `${FOG}uniform vec3 uA;varying vec3 w,n;varying float c;void main(){float l=.5+.5*dot(normalize(n),normalize(vec3(.3,.9,.4)));vec3 k=mix(uFogC*1.6+.012,uA,.18+.82*step(.86,c));gl_FragColor=vec4(haze(k*(.18+l*l*1.25),w),1.);}` })); deb.frustumCulled = false; scene.add(deb);
  const nP = small ? 700 : 2200, pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: nP * 3 }, () => r0())), 3));
  const dust = new T.Points(pg, K.shader({ uniforms: { ...debU, uPx: pathMat.uniforms.uPx }, transparent: true, depthWrite: false, vertexShader: `uniform float uPx,uTime,uK;varying float a;${WRAP}void main(){vec3 b=position;b.y+=uTime*.0016*(b.x-.3);vec3 o=wrap(b);vec4 q=viewMatrix*vec4(o,1.);float r=-q.z;a=(1.-smoothstep(18.,32.,length(o-cameraPosition)))*smoothstep(.5,2.5,r)*(.25+.75*fract(b.x*91.));gl_PointSize=clamp(uPx*.028/r,1.,9.);gl_Position=projectionMatrix*q;}`, fragmentShader: `uniform vec3 uA;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uA*1.5,smoothstep(.5,.1,d)*a*.6);}` })); dust.frustumCulled = false; scene.add(dust);

  /* ---------- sky ---------- */
  const skyU = { a: { value: new T.Color() }, b: { value: new T.Color() }, g: { value: new T.Color() }, dir: { value: new T.Vector3(0, 0, -1) } };
  const sky = new T.Mesh(new T.SphereGeometry(400, 32, 20), K.shader({ uniforms: skyU, side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`, fragmentShader: `${NOISE}varying vec3 d;uniform vec3 a,b,g,dir;uniform float uTime;void main(){vec3 n=normalize(d);float y=n.y;float f=fbm(n*2.6+vec3(0.,uTime*.012,0.));vec3 c=mix(a,b,smoothstep(-.02,.5,abs(y)+f*.3-.12));float s=max(dot(n,dir),0.);c+=g*(pow(s,14.)*.5+pow(s,4.)*.13)*(.3+f*1.25);gl_FragColor=vec4(c,1.);}` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* ---------- the lens: depth of field, camera motion blur, bloom, grade ---------- */
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const fs = new T.Mesh(tri), oc = new T.OrthographicCamera(); fs.frustumCulled = false;
  const pass = (frag, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: `varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: 'varying vec2 v;' + frag });
  const run = (m, t) => { fs.material = m; R.setRenderTarget(t); R.render(fs, oc) };
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });
  const A = rt({ depthBuffer: true, samples: small ? 2 : 4 }); A.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); const DF = rt(), MB = rt(), mips = Array.from({ length: small ? 4 : 5 }, () => rt()), ups = mips.map(() => rt()); let FA = rt({ type: T.UnsignedByteType }), FB = rt({ type: T.UnsignedByteType });
  const res = new T.Vector2(), dU = { t: { value: A.texture }, z: { value: A.depthTexture }, r: { value: res }, n: { value: cam.near }, f: { value: cam.far }, fo: { value: 12 }, ap: { value: 1 } };
  const ZL = `uniform sampler2D z;uniform float n,f;float zl(vec2 u){float d=texture2D(z,u).x;return 2.*n*f/(f+n-(2.*d-1.)*(f-n));}`;
  const COC = `uniform float fo,ap;float coc(float d){return clamp((abs(d-fo)-fo*.38)/(d+2.)*ap*(d<fo?.32:1.),0.,1.);}`;
  const dof = pass(`uniform sampler2D t;uniform vec2 r;${ZL}${COC}void main(){float d=zl(v),c=coc(d);vec3 s=min(texture2D(t,v).rgb,6.);float w=1.;float R=c*9.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;for(int i=1;i<${small ? 14 : 30};i++){float k=float(i),a=k*2.39996+j,q=sqrt(k/${small ? '14.' : '30.'})*9.;vec2 u=v+vec2(cos(a),sin(a))*q/r;float e=zl(u),m=coc(e)*9.;if(e>d)m=min(m,R*1.6);float o=smoothstep(q-2.,q+1.,m);s+=min(texture2D(t,u).rgb,6.)*o;w+=o;}gl_FragColor=vec4(s/w,c);}`, dU);
  const mU = { t: dU.t, b: { value: DF.texture }, z: dU.z, n: dU.n, f: dU.f, fo: dU.fo, ap: dU.ap, iv: { value: new T.Matrix4() }, pv: { value: new T.Matrix4() }, sh: { value: 0 }, tm: { value: 0 }, r: { value: res } };
  const blur = pass(`uniform sampler2D t,b;uniform mat4 iv,pv;uniform float sh,tm;uniform vec2 r;${ZL}${COC}float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   vec3 S(vec2 u){vec4 d=texture2D(b,u);return mix(min(texture2D(t,u).rgb,8.),d.rgb,smoothstep(.02,.2,coc(zl(u))));}
   void main(){float d=texture2D(z,v).x;vec4 w=iv*vec4(v*2.-1.,d*2.-1.,1.);w/=w.w;vec4 q=pv*w;vec2 o=(v-(q.xy/q.w*.5+.5))*sh;if(q.w<=0.)o=vec2(0.);float l=length(o);o*=min(1.,.13/max(l,1e-5));
   if(l<.0008){vec2 h=1.6/r;vec3 e=(texture2D(b,v+h).rgb+texture2D(b,v-h).rgb+texture2D(b,v+vec2(h.x,-h.y)).rgb+texture2D(b,v+vec2(-h.x,h.y)).rgb+texture2D(b,v).rgb)*.2;gl_FragColor=vec4(mix(min(texture2D(t,v).rgb,8.),e,smoothstep(.02,.2,coc(zl(v)))),1.);return;}float j=ig(gl_FragCoord.xy+tm*17.)-.5;vec3 c=vec3(0.);const int N=${small ? 7 : 13};for(int i=0;i<N;i++){float k=(float(i)+.5+j)/float(N)-.5;c+=S(clamp(v+o*k,.001,.999));}gl_FragColor=vec4(c/float(N),1.);}`, mU);
  const dnU = { t: { value: null }, p: { value: new T.Vector2() }, th: { value: 0 } }, down = pass(`uniform sampler2D t;uniform vec2 p;uniform float th;vec3 s(float x,float y){return texture2D(t,v+vec2(x,y)*p).rgb;}void main(){vec3 c=s(0.,0.)*.125+(s(-2.,2.)+s(2.,2.)+s(-2.,-2.)+s(2.,-2.))*.03125+(s(0.,2.)+s(2.,0.)+s(0.,-2.)+s(-2.,0.))*.0625+(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.))*.125;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,1e-4);c=min(c,5.);}gl_FragColor=vec4(c,1.);}`, dnU);
  const upU = { t: { value: null }, l: { value: null }, p: { value: new T.Vector2() } }, up = pass(`uniform sampler2D t,l;uniform vec2 p;vec3 s(float x,float y){return texture2D(l,v+vec2(x,y)*p).rgb;}void main(){vec3 c=s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.);gl_FragColor=vec4(texture2D(t,v).rgb+c/16.,1.);}`, upU);
  const cU = { t: { value: MB.texture }, bl: { value: null }, P: { value: null }, r: { value: res }, tm: { value: 0 }, bm: { value: .5 }, ca: { value: 0 }, fade: { value: 0 }, as: { value: 1.7 }, m: { value: new T.Vector2(.5, .5) }, sp: { value: 0 }, gw: { value: 0 }, ec: { value: 0 }, mo: { value: 0 }, ka: { value: 0 }, tu: { value: 0 }, vg: { value: 1 } };
  const comp = pass(`uniform sampler2D t,bl,P;uniform vec2 r,m;uniform float tm,bm,ca,fade,as,sp,gw,ec,mo,ka,tu,vg;
float h(float n){return fract(sin(n*91.3)*4375.5);}float g(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+tm)*43758.5453);}
void main(){vec2 A=vec2(as,1.),q=v;float edge=1.;
 if(tu>0.){vec2 c=q*2.-1.;c*=1.+dot(c,c)*.07*tu;q=c*.5+.5;float ln=floor(q.y*90.);q.x+=(h(ln+floor(tm*24.))-.5)*.006*tu;float k=fract(tm*.23);q.x+=smoothstep(.06,0.,abs(q.y-k))*.035*tu*sin(q.y*140.+tm*40.);vec2 b=smoothstep(vec2(0.),vec2(.006),q)*smoothstep(vec2(0.),vec2(.006),1.-q);edge=b.x*b.y;}
 if(ka>0.){vec2 c=(q-.5)*A;float l=length(c),a=atan(c.y,c.x)+tm*.12,s=6.28318/(2.+floor(ka*12.)*2.);a=abs(mod(a,s)-s*.5);c=l*vec2(cos(a),sin(a));q=c/A+.5;q=1.-abs(1.-mod(q,2.));}
 if(mo>0.){vec2 n=vec2(mix(150.,12.,sqrt(mo)));n.y=floor(n.x/as);n.x=floor(n.x);q=(floor(q*n)+.5)/n;}
 vec2 e=q-.5;vec2 o=vec2(.045*sp,.006*sp)+e*dot(e,e)*ca;
 vec3 c=vec3(texture2D(t,q+o).r,texture2D(t,q).g,texture2D(t,q-o).b);c+=texture2D(bl,q).rgb*(bm+gw*2.4);
 vec2 d=(v-.5)*vec2(min(as,1.4),1.);c*=mix(1.,1.-smoothstep(.25,1.05,length(d)),vg*.55);
 c=mix(c,1.-exp(-(c-.75)*1.1)*.25+vec3(-.0),step(.75,c));c=max(c,0.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
 c+=(g(v*r)-.5)*.026;
 if(tu>0.){c*=1.-.32*tu*(.5+.5*sin(v.y*720.));c*=mix(vec3(1.),vec3(1.12,.98,1.1)*(1.-.35*dot(v-.5,v-.5)*3.),tu);c*=edge;}
 c*=1.-fade;if(ec>0.)c=max(c,texture2D(P,(v-.5)*(1.-.012*ec)+.5).rgb*(.72+.26*ec)-.004);gl_FragColor=vec4(c,1.);}`, cU);
  const copyU = { t: { value: null } }, copy = pass('uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}', copyU);

  let W = 0, H = 0, ratio = 1, base = 1; const px = () => { pathMat.uniforms.uPx.value = H * ratio * .9 / Math.tan(cam.fov * Math.PI / 360) * .5 * 2 };
  function size(w, h, dpr = base) {
    W = w; H = h; base = dpr; ratio = Math.min(dpr, Math.sqrt((small ? 1.2e6 : 2.7e6) / (w * h))) * quality; R.setPixelRatio(1); const x = Math.max(4, Math.round(w * ratio)), y = Math.max(4, Math.round(h * ratio)); R.setSize(x, y, false); res.set(x, y);
    A.setSize(x, y); MB.setSize(x, y); FA.setSize(x, y); FB.setSize(x, y); DF.setSize(x >> 1, y >> 1); mips.forEach((m, i) => { const a = Math.max(2, x >> (i + 1)), b = Math.max(2, y >> (i + 1)); m.setSize(a, b); ups[i].setSize(a, b) });
    cU.as.value = w / h; px(); cut = true;
  }
  let quality = 1, slow = 0, fast = 0, cut = true;
  /* If a machine can't keep up, trade pixels for smoothness. */
  const pace = ms => { if (ms > 26 && ms < 200) { if (++slow > 40 && quality > .6) { quality = Math.max(.6, quality * .84); slow = 0; size(W, H) } } else slow = Math.max(0, slow - 1) };

  /* ---------- build worlds as they come near ---------- */
  function near(k, rest) { for (const j of [k, k + 1, k - 1]) { const s = S[j]; if (!s || s.built || (j !== k && !rest)) continue; s.built = true; K.group = s.g; K.k = j; K.st = s; const t0 = s.W.build(K, s), t1 = DETAIL[s.id]?.(K, s); K.group = s.g; s.tick = (...a) => { t0?.(...a); t1?.(...a) }; scene.updateMatrixWorld(true); if (j !== k) { R.setRenderTarget(A); R.compileAsync?.(s.g, cam, scene).catch(() => { }); break } } }
  function load(c) { if (!c.u.map.value || c.u.map.value === black) { if (c.src) c.u.map.value = tex(c.src) } }
  function clips(x, calm) {
    for (const c of K.clips) {
      const d = Math.abs(x - c.k); if (d < 2.3) load(c); if (!c.video) continue;
      const want = d < .62 && !S[c.k].hidden && !document.hidden && !calm && c.mesh.visible;
      if (want && !c.el) { const v = c.el = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto'; v.src = c.video; if (c.from) { const skip = () => { if (v.currentTime < c.from - .1) v.currentTime = c.from }; v.addEventListener('loadedmetadata', skip); v.addEventListener('timeupdate', skip) } c.seen = false; const ok = () => { if (v.currentTime > c.from) c.seen = true; else watch() }, watch = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(ok) : setTimeout(ok, 250); watch(); c.vt = new T.VideoTexture(v); c.vt.colorSpace = T.NoColorSpace }
      if (want && !c.live) { c.live = true; c.el.play().catch(() => { }) }
      if (!want && c.live) { c.live = false; c.el.pause() }
      if (c.live && c.el.readyState > 2 && c.seen && c.u.map.value !== c.vt) { c.vt.needsUpdate = true; c.u.map.value = c.vt }
      if (c.el && d > 1.6) { c.u.map.value = tex(c.src); c.vt.dispose(); c.el.removeAttribute('src'); c.el.load(); c.el = null }
    }
  }

  /* ---------- a frame ---------- */
  const v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), qT = new T.Quaternion(), qS = new T.Quaternion(), m4 = new T.Matrix4(), UPV = new T.Vector3(0, 1, 0), vp = new T.Matrix4(), pvp = new T.Matrix4(), eu = new T.Euler(), off = [0, 0, 1, 1], mm = [0, 0], tmpC = new T.Color(); let speed = 0, lastS = null, hover = null, cur = 0;
  function pose(t, calm, dt) {
    const s = sAt(t); P(s, v0); const x = clamp(t / seg, 0, N - 1), k = Math.round(x), st = S[k];
    P(s + 7, v1); P(s + 20, v2); v1.lerp(v2, .35); m4.lookAt(v0, v1, UPV); qT.setFromRotationMatrix(m4); qS.copy(st.q).multiply(st.look);
    const d = s - stopS[k], w = d < 0 ? smooth(-46, -9, d) : 1 - smooth(3, 17, d); cam.position.copy(v0); cam.quaternion.copy(qT).slerp(qS, w);
    /* bank into the turns */
    P(s + 26, v2).sub(v0); v2.y = 0; v1.sub(v0); v1.y = 0; const c = v1.x * v2.z - v1.z * v2.x, bank = clamp(c / (v1.length() * v2.length() + 1e-4) * 1.15, -.42, .42) * (1 - w);
    const e = calm ? 0 : 1; mm[0] += (mouse[0] - mm[0]) * (1 - Math.exp(-dt * 4)); mm[1] += (mouse[1] - mm[1]) * (1 - Math.exp(-dt * 4)); const T0 = U.uTime.value;
    eu.set((mm[1] * .045 + Math.sin(T0 * .37) * .006) * e, (-mm[0] * .07 + Math.sin(T0 * .29) * .008) * e, -bank + mm[0] * -.012 * e, 'YXZ'); cam.quaternion.multiply(qT.setFromEuler(eu));
    cam.translateX(mm[0] * .5 * e); cam.translateY(mm[1] * .3 * e); return { s, x, k, w };
  }
  const mouse = [0, 0];
  function frame(o) {
    const { t, dt, calm } = o, T0 = (U.uTime.value += calm ? 0 : dt); if (o.cut) cut = true;
    const asp = W / H, hf = 2 * Math.atan(Math.tan(27.5 * Math.PI / 180) / Math.min(1, asp / .98)) * 180 / Math.PI; cam.aspect = asp; cam.fov = Math.min(84, hf); const po = pose(t, calm, dt), { s, x, k } = po; cam.fov += clamp(speed * .16, 0, 13); cam.zoom = o.zoom || 1;
    /* The picture is centred in whatever part of the window the panels leave free. */
    const [L, Tp, Rr, Bt] = o.win; cam.setViewOffset(W, H, -(L - Rr) / 2 - o.lean * W, -(Tp - Bt) / 2, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); px();
    if (lastS === null || cut) lastS = s; const sp = Math.abs(s - lastS) / Math.max(dt, .004); speed += (sp - speed) * (1 - Math.exp(-dt * 7)); lastS = s; cur = x;
    near(k, Math.abs(x - k) < .2); near(Math.min(N - 1, Math.max(0, Math.ceil(x - .28))), false); clips(x, calm);
    const a = Math.min(N - 2, Math.floor(x)), f = smooth(.36, .7, x - a), S0 = S[a], S1 = S[a + 1], C = (i, tg) => tg.copy(S0.bg[i]).lerp(S1.bg[i], f);
    C(0, skyU.a.value); C(1, skyU.b.value); C(2, skyU.g.value); { const dip = 1 - .62 * (4 * f * (1 - f)); skyU.a.value.multiplyScalar(dip); skyU.b.value.multiplyScalar(dip); skyU.g.value.multiplyScalar(dip) } C(3, debU.uA.value); C(4, pathMat.uniforms.uInk.value); U.uFogC.value.copy(skyU.a.value).lerp(skyU.b.value, .3); U.uFogD.value = mix(S0.fog, S1.fog, f); scene.fog.color.copy(U.uFogC.value); scene.fog.density = U.uFogD.value; skyU.dir.value.set(0, .12, -1).applyQuaternion(S0.q).lerp(v1.set(0, .12, -1).applyQuaternion(S1.q), f).normalize();
    key.color.copy(skyU.g.value).lerp(tmpC.set('#fff'), .72); rim.color.copy(debU.uA.value); key.position.copy(cam.position).add(v1.set(6, 10, 6).applyQuaternion(cam.quaternion)); key.target.position.copy(cam.position).add(v1.set(0, 0, -14).applyQuaternion(cam.quaternion)); rim.position.copy(cam.position).add(v1.set(-9, 3, -26).applyQuaternion(cam.quaternion)); rim.target.position.copy(key.target.position);
    K.fade = 0; for (const w of S) { const p = x - w.k, on = p > (w.W.from ?? -.72) && p < (w.W.to ?? .82) && !w.hidden; w.g.visible = on && !!w.built; if (w.g.visible) { w.tick(p, T0, dt, calm); if (w.floors) for (const [m, a] of w.floors) m.uniforms.al.value = a * smooth(-.5, -.2, p) * (1 - smooth(.6, .8, p)) } }
    kfs.forEach((d, i) => { d.parent.visible = i > 0 && Math.abs(x - i) < 1.6; const z = 1 + .35 * Math.exp(-Math.abs(x - i) * 9); d.scale.set(z, z, z * .45); d.rotateZ(dt * .5 * (calm ? 0 : 1)) });
    if (hover) hover.userData.hov.value += (1 - hover.userData.hov.value) * .2; K.links.forEach(l => { if (l !== hover && l.userData.hov.value > .001) l.userData.hov.value *= .85 });
    pathMat.uniforms.uNow.value = t * D.fps;

    R.setRenderTarget(A); R.clear(); R.render(scene, cam);
    const st = S[k]; dU.fo.value += ((st.focus * mix(1.4, 1, po.w)) - dU.fo.value) * (cut ? 1 : 1 - Math.exp(-dt * 5)); dU.ap.value += ((small ? 1.1 : 1.35) * (st.W.ap ?? 1) - dU.ap.value) * (cut ? 1 : 1 - Math.exp(-dt * 5));
    run(dof, DF); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (cut) pvp.copy(vp); mU.iv.value.copy(vp).invert(); mU.pv.value.copy(pvp); pvp.copy(vp); mU.sh.value = calm || cut ? 0 : clamp(.0165 / Math.max(dt, .004), .2, 1.6) * .95; mU.tm.value = T0 % 7; run(blur, MB);
    let src = MB; mips.forEach((m, i) => { dnU.t.value = src.texture; dnU.p.value.set(1 / src.width, 1 / src.height); dnU.th.value = i ? 0 : st.W.thr ?? .72; run(down, m); src = m });
    let low = mips.at(-1); for (let i = mips.length - 2; i >= 0; i--) { upU.t.value = mips[i].texture; upU.l.value = low.texture; upU.p.value.set(1 / low.width, 1 / low.height); run(up, ups[i]); low = ups[i] }
    cU.bl.value = low.texture; cU.tm.value = T0 % 100; cU.bm.value = mix(S0.W.bloom ?? .3, S1.W.bloom ?? .3, f); cU.vg.value = mix(S0.W.vig ?? 1, S1.W.vig ?? 1, f); cU.ca.value = .006 + clamp(speed / 60) * .026; cU.fade.value = Math.max(o.fade || 0, K.fade);
    const X = o.fx || {}; cU.sp.value = X.split || 0; cU.gw.value = X.glow || 0; cU.ec.value = X.echo || 0; cU.mo.value = X.mosaic || 0; cU.ka.value = X.kaleido || 0; cU.tu.value = X.tube || 0;
    if (X.echo) { cU.P.value = FB.texture; run(comp, FA); copyU.t.value = FA.texture; run(copy, null);[FA, FB] = [FB, FA] } else run(comp, null);
    cut = false; return { speed, k, x };
  }

  const rc = new T.Raycaster(), nd = new T.Vector2();
  return {
    size, frame, pace, dur, S, K,
    mouse: (x, y) => { mouse[0] = x; mouse[1] = y },
    pick(x, y) { nd.set(x * 2 - 1, 1 - y * 2); rc.setFromCamera(nd, cam); const l = K.links.filter(m => m.visible && S[m.userData.k].g.visible && Math.abs(cur - m.userData.k) < .45); const h = rc.intersectObjects(l, false).sort((a, b) => a.distance - b.distance)[0]; hover = h ? h.object : null; return hover?.userData.href || null },
    hide(k, on) { S[k].hidden = on }, cut() { cut = true }, ready: () => K.clips.filter(c => Math.abs(cur - c.k) < 1 && c.src).every(c => { const m = c.u.map.value; return m !== black && (c.live ? true : !!m.image?.complete) }),
    lost: f => canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); f() }),
    q: () => ({ quality, W: res.x, H: res.y, calls: R.info.render.calls, tris: R.info.render.triangles }),
  };
}
