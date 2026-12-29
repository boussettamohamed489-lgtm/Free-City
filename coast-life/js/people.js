import { THREE } from './util.js';
import { U as ENV } from './env.js';
import { SHOP, GLSL, uni } from './skins.js';
// People from Microsoft Rocketbox (MIT), converted offline: one mesh, one atlas and four detail levels each. Every mesh is stored in parts
// (0 head, 1 top, 2 trousers and shoes, 3 skin inside the collar, 4 trousers continued under a top, 5 neck continued under a collar), so clothes can be swapped between them.
const base = new URL('../people/', import.meta.url).href, G = {}, T = {}, RAW = {}; let opt = [true, 0];
// Slipstream: cloth ripples on everybody above uWy while the player is falling
export const flow = { w: { value: 0 }, y: { value: 1e4 }, t: { value: 0 } };
function unpack(text) {
  const raw = atob(text), by = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) by[i] = raw.charCodeAt(i); const buf = by.buffer, n = new DataView(buf).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n;
  for (const id in idx) { const e = idx[id]; RAW[id] = { hem: e.hem, face: e.face, hand: e.hand, eye: e.eye, jaw: e.jaw, lod: e.lod.map(l => ({ r: l.r, p: new Int16Array(buf, o + l.p, l.v * 4), n: new Int8Array(buf, o + l.n, l.v * 4), u: new Uint16Array(buf, o + l.u, l.v * 2), k: new Uint8Array(buf, o + l.k, l.v * 4), s: new Uint8Array(buf, o + l.s, l.v * 4), w: new Uint8Array(buf, o + l.w, l.v * 4), x: new Uint16Array(buf, o + l.x, l.i) })) }; G[id] = RAW[id].lod.map(l => geo({ ...l, x: l.x.subarray(0, l.r[3][0] + l.r[3][1]) })); }
  return Object.keys(idx);
}
function geo(l) { const g = new THREE.BufferGeometry(), A = (a, s, k) => new THREE.BufferAttribute(a, s, k); g.setAttribute('position', A(l.p, 4, true)); g.setAttribute('normal', A(l.n, 4, true)); g.setAttribute('uv', A(l.u, 2, true)); g.setAttribute('kind', A(l.k, 4, true)); g.setAttribute('skinIndex', A(l.s, 4, false)); g.setAttribute('skinWeight', A(l.w, 4, true)); g.setIndex(new THREE.BufferAttribute(l.x, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.3, -.8, -1.3), new THREE.Vector3(1.3, 2.6, 1.3)); return g; }
const HERO = /^(rayan|lina|nuran|adam)$/, hbase = new URL('../heroes/', import.meta.url).href;
const L = new THREE.TextureLoader(), get = (f, srgb) => { if (HERO.test(f.slice(0, -2))) return L.loadAsync(hbase + f + '.webp').then(t => { t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (!opt[0]) shrink(t); return t; }); const [hi, hd] = opt; return L.loadAsync((hd > 1 || hd && !/^bot/.test(f) ? new URL('../hd/people/', import.meta.url).href : base) + f + '.webp').then(t => { t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (!hi) shrink(t); return t; }); };
const skinOf = async id => { const [c, m] = await Promise.all([get(id + '_c', true), get(id + '_n')]); T[id] = { c, m }; };
export async function loadPeople(hi, hd = 0) { opt = [hi, hd]; await Promise.all(unpack((await import('./people-data.js')).default).map(skinOf)); }
// ---- separate clothes. Each set is fetched the first time somebody wears a piece of it.
const coming = new Map();
// The four heroes: own files, full-size pictures, living eyelids and jaw
export const heroSet = id => { if (!HERO.test(id) || T[id]) return null; if (!coming.has(id)) coming.set(id, import(`../heroes/${id}.js`).then(async m => { unpack(m.default); await skinOf(id); }).catch(e => { coming.delete(id); throw e; })); return coming.get(id); };
export const faces = {}; const faceOf = id => faces[id] ||= { lid: { value: 0 }, jaw: { value: 0 }, next: 2, t: 9, say: 0 };
/** Blinking every few seconds, and the mouth while a line of talk lasts */
export function faceTick(dt, now) { for (const id in faces) { const f = faces[id]; if ((f.next -= dt) < 0) { f.next = Math.random() < .18 ? .22 : 1.8 + Math.random() * 4; f.t = 0; } f.t += dt; f.lid.value = f.t < .07 ? f.t / .07 : f.t < .11 ? 1 : Math.max(0, 1 - (f.t - .11) / .12); f.say = Math.max(0, f.say - dt); const o = f.say > 0 ? Math.max(0, .35 + .4 * Math.sin(now * 17) + .35 * Math.sin(now * 27.3 + 1)) * Math.min(1, f.say * 6) : 0; f.jaw.value += (o - f.jaw.value) * Math.min(1, dt * 22); } }
export const speak = (id, t) => { if (HERO.test(id)) faceOf(id).say = t; };
export const wearSet = id => { if (T[id]) return null; if (!coming.has(id)) coming.set(id, import(`./wear/${id}.js`).then(async m => { unpack(m.default); await skinOf(id); }).catch(e => { coming.delete(id); throw e; })); return coming.get(id); };
// Two of the women's necks sit lower than the men's collars
const LOW = /^(reem|bota|lina)$/, mixes = new Map(), U = 2.2 / 32767, NA = 40;
// Head of one, top of another, trousers of a third: one geometry per detail level, with a group per person the pieces came from
export function mix(h, t, p) {
  if (h === t && t === p) return { lods: G[h], ids: [h] }; const key = h + ',' + t + ',' + p; if (mixes.has(key)) return mixes.get(key); const ids = [...new Set([h, t, p])];
  const lods = [0, 1, 2, 3].map(i => {
    const list = [[h, 0], [t, 1], [p, 2], [t, 3]]; if (p !== t) list.push([p, 4]); if (h !== t) list.push([h, 5]); list.sort((a, b) => ids.indexOf(a[0]) - ids.indexOf(b[0])); let nv = 0, ni = 0; for (const [q, k] of list) { const r = RAW[q].lod[i].r[k]; nv += r[3]; ni += r[1]; }
    const o = { p: new Int16Array(nv * 4), n: new Int8Array(nv * 4), u: new Uint16Array(nv * 2), k: new Uint8Array(nv * 4), s: new Uint8Array(nv * 4), w: new Uint8Array(nv * 4), x: new Uint16Array(ni) }, at = {}, gr = []; let v = 0, x = 0;
    for (const [q, k] of list) { const l = RAW[q].lod[i], [i0, ic, v0, vc] = l.r[k]; for (const a of ['p', 'n', 'k', 's', 'w']) o[a].set(l[a].subarray(v0 * 4, (v0 + vc) * 4), v * 4); o.u.set(l.u.subarray(v0 * 2, (v0 + vc) * 2), v * 2); for (let j = 0; j < ic; j++) o.x[x + j] = l.x[i0 + j] - v0 + v; const m = ids.indexOf(q), e = gr[gr.length - 1]; if (e && e[2] === m) e[1] += ic; else gr.push([x, ic, m]); at[k] = [v, vc]; v += vc; x += ic; }
    if (p !== t) fit(o, at, RAW[t].hem); if (LOW.test(h) && !LOW.test(t)) for (const k of [0, 5]) { const [q, n] = at[k] || [0, 0]; for (let e = q; e < q + n; e++) o.p[e * 4 + 1] += .02 / U; } if (h !== t) neck(o, at); const g = geo(o); for (const [a, c, m] of gr) g.addGroup(a, c, m); return g;
  }), r = { lods, ids }; mixes.set(key, r); return r;
}
// Whatever of the neck is below the collar stays inside it
function neck(o, at) {
  const Y0 = 1.36, DY = .02, NY = 11, N = 32, bin = (x, y, z) => { const b = Math.floor((y - Y0) / DY); return b < 0 || b >= NY ? -1 : b * N + (Math.floor((Math.atan2(z, x) / 6.28318 + 1) * N) % N); }, each = (k, f) => { const [a, n] = at[k] || [0, 0]; for (let v = a; v < a + n; v++) { const x = o.p[v * 4] * U, y = o.p[v * 4 + 1] * U, z = o.p[v * 4 + 2] * U - .015; if (y > Y0 && y < Y0 + DY * NY) f(v, x, y, z, Math.hypot(x, z)); } };
  let Q = new Float32Array(NY * N).fill(9); each(1, (v, x, y, z, r) => { const b = bin(x, y, z); if (b >= 0 && r > .035 && r < .2) Q[b] = Math.min(Q[b], r); }); for (let q = 0; q < 3; q++) { const s = Q.slice(); for (let b = 0; b < NY; b++) for (let a = 0; a < N; a++) { const i = b * N + a; if (s[i] < 9) continue; Q[i] = Math.min(s[b * N + (a + 1) % N], s[b * N + (a + N - 1) % N], b + 1 < NY ? s[i + N] : 9); } }
  for (const k of [0, 5]) each(k, (v, x, y, z, r) => { if (y > (z > 0 ? 1.56 : 1.53)) return; const b = bin(x, y, z), lim = b < 0 ? 9 : Q[b] - .008; if (lim < 8 && r > lim) { const f = Math.max(.03, lim) / r; o.p[v * 4] = Math.round(x * f / U); o.p[v * 4 + 2] = Math.round((z * f + .015) / U); } });
}
// Sizes the pieces to each other: the hem of the top goes round the trousers, and whatever of the trousers is above the hem stays inside the top
function fit(o, at, hem) {
  const Y0 = .7, DY = .025, NY = 20, bin = (x, y, z) => { const b = Math.floor((y - Y0) / DY); return b < 0 || b >= NY ? -1 : b * NA + (Math.floor((Math.atan2(z, x) / 6.28318 + 1) * NA) % NA); }, arm = v => { let a = 0; for (let j = 0; j < 4; j++) { const s = o.s[v * 4 + j]; if (s > 3 && s < 8) a += o.w[v * 4 + j]; } return a > 40; }, each = (k, f) => { const [a, n] = at[k] || [0, 0]; for (let v = a; v < a + n; v++) { const x = o.p[v * 4] * U, y = o.p[v * 4 + 1] * U, z = o.p[v * 4 + 2] * U; if (y > Y0 && y < Y0 + DY * NY) f(v, x, y, z, Math.hypot(x, z)); } }, put = (v, x, z, k) => { o.p[v * 4] = Math.round(x * k / U); o.p[v * 4 + 2] = Math.round(z * k / U); };
  // fill the gaps between sampled points from their neighbours
  const spread = (R, pick, no) => { for (let q = 0; q < 3; q++) { const s = R.slice(); for (let b = 0; b < NY; b++) for (let a = 0; a < NA; a++) { let m = s[b * NA + a]; if (m !== no && q) continue; for (const d of [-1, 1]) { const n = s[b * NA + (a + d + NA) % NA]; if (n !== no) m = m === no ? n : pick(m, n); } for (const d of [-1, 1]) if (b + d >= 0 && b + d < NY) { const n = s[(b + d) * NA + a]; if (n !== no) m = m === no ? n : pick(m, n); } R[b * NA + a] = m; } } };
  const P = new Float32Array(NY * NA).fill(-1); each(2, (v, x, y, z, r) => { const b = bin(x, y, z); if (b >= 0 && r < .235) P[b] = Math.max(P[b], r); }); spread(P, Math.max, -1);
  each(1, (v, x, y, z, r) => { if (y > hem + .12 || arm(v)) return; const b = bin(x, y, z); if (b < 0 || P[b] < 0) return; const want = P[b] + .009, w = Math.min(1, (hem + .12 - y) / .07); if (r < want && r > .02) put(v, x, z, 1 + (Math.min(want, r + .045) / r - 1) * w); });
  const Q = new Float32Array(NY * NA).fill(9); each(1, (v, x, y, z, r) => { if (arm(v)) return; const b = bin(x, y, z); if (b >= 0 && r > .05) Q[b] = Math.min(Q[b], r); }); spread(Q, Math.min, 9);
  for (const k of [2, 4]) each(k, (v, x, y, z, r) => { if (y < hem + .012) return; const b = bin(x, y, z), lim = (b >= 0 && Q[b] < 9 ? Q[b] : .13) - .012; if (r > lim) put(v, x, z, Math.max(.04, lim) / r); });
}
// Weak devices keep half-size textures
function shrink(t) { const i = t.image, c = document.createElement('canvas'); c.width = i.width / 2; c.height = i.height / 2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height); t.image = c; }
export const lods = id => G[id];
// What tells living skin and cloth from painted plastic: blood shows where light turns to shade and through thin edges, cloth fuzz catches the sky, skin has a soft sheen
const BODY = `{ vec3 vw=normalize(vViewPosition); float nv=max(dot(vw,normal),0.), up=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.5+.5, ed=pow(1.-nv,3.), sk=smoothstep(.62,.5,vK.y)*step(vK.x,.01); vec3 dc=diffuseColor.rgb;
 outgoingLight+=dc*mix(.05,.1,up); { vec3 lp=lampLit(-vViewPosition,normal); outgoingLight+=dc*lp+lp*uWet*ed*.35; } outgoingLight+=mix(dc*1.1+vec3(.02),vec3(.16,.2,.25),.3)*ed*up*(1.-sk*.6)*.75;
 #if NUM_DIR_LIGHTS > 0
 vec3 ld=directionalLights[0].direction, lc=directionalLights[0].color*.3183; float nl=dot(normal,ld); outgoingLight+=dc*lc*vec3(.17,.055,.028)*sk*smoothstep(-.4,.08,nl)*(1.-smoothstep(.08,.6,nl)); float sh=pow(max(dot(normal,normalize(ld+vw)),0.),mix(14.,34.,sk)); outgoingLight+=lc*sh*smoothstep(0.,.2,nl)*mix(.02,.075,sk);
 #endif
 outgoingLight+=dc*vec3(.1,.045,.028)*sk*(1.-nv)*(1.-nv); }
`;
const mats = new Map();
export function personMat(id, tint = 0xffffff, lite = false, skin, tone) {
  const K = SHOP.outfit.items[skin], sk = K && K.c ? K : null, key = id + tint + lite + (sk ? skin : '') + (tone || ''), TN = new THREE.Vector3(...(tone || [1, 1, 1])); if (mats.has(key)) return mats.get(key); const t = T[id], C = new THREE.Color(tint), m = lite ? new THREE.MeshLambertMaterial({ map: t.c, normalMap: t.m, normalScale: new THREE.Vector2(1.1, 1.1), alphaTest: .42, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: t.c, normalMap: t.m, normalScale: new THREE.Vector2(1.25, 1.25), alphaTest: .42, side: THREE.DoubleSide, roughness: 1 });
  const hero = HERO.test(id) && RAW[id].eye, F = hero && faceOf(id); if (hero) { m.normalScale.set(1, 1); }
  m.onBeforeCompile = s => {
    s.uniforms.tint = { value: C }; s.uniforms.uLamps = ENV.lamps; s.uniforms.uWet = ENV.rained; s.uniforms.tone = { value: TN }; s.uniforms.uW = flow.w; s.uniforms.uWy = flow.y; s.uniforms.uWt = flow.t; if (sk) Object.assign(s.uniforms, uni(sk.c)); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kind; varying vec2 vK; varying vec3 vOb; uniform float uW,uWy,uWt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind.xy; vOb=position; if(uW>.01){ float wf=uW*kind.x*step(uWy,modelMatrix[3].y); vec3 q=position*2.2; transformed+=normal*wf*(sin(q.y*38.+uWt*47.+q.x*21.)*.0034+sin(q.y*17.-uWt*31.+q.z*26.)*.0042+.002); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vK; uniform vec3 tint,tone; varying vec3 vOb; uniform float uWet; ' + ENV.lampGL + (sk ? '\n' + GLSL + '\nvec4 kp=vec4(0.); float kM=0.;' : '')).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),tint,vK.x)*mix(tone,vec3(1.),smoothstep(.0,.3,vK.x))*(1.-uWet*.34*vK.x);' + (sk ? ' kM=smoothstep(.35,.7,vK.x); { float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); kp=kPat(vOb*2.2,.35+min(1.1,l*3.2)); diffuseColor.rgb=mix(diffuseColor.rgb,kp.rgb,kM); }' : '')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vK.y,vK.y*.45,uWet);' + (sk && sk.k === 3 ? ' roughnessFactor=mix(roughnessFactor,.32,kM);' : '')).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness;' + (sk && sk.k === 3 ? ' metalnessFactor=mix(metalnessFactor,.85,kM);' : ''))
      // Light bleeds a little through skin at grazing angles
      .replace('#include <opaque_fragment>', (sk ? 'outgoingLight+=kp.rgb*kp.a*kM;\n' : '') + BODY + '#include <opaque_fragment>');
    if (sk) s.fragmentShader = `#define SK ${sk.k}\n` + s.fragmentShader;
    if (hero) { s.uniforms.uLid = F.lid; s.uniforms.uJaw = F.jaw; s.uniforms.uEy = { value: new THREE.Vector4(...RAW[id].eye, ...RAW[id].jaw) };
      s.vertexShader = s.vertexShader.replace('attribute vec4 kind;', 'attribute vec4 kind; uniform float uLid,uJaw; uniform vec4 uEy; vec3 about(vec3 p,vec2 c,float a){ float s=sin(a),k=cos(a); vec2 q=p.yz-c; return vec3(p.x,c+vec2(q.x*k-q.y*s,q.x*s+q.y*k)); }').replace('transformed+=normal*wf', 'transformed+=normal*wf').replace('vOb=position;', 'vOb=position; if(kind.z>.002) transformed=about(transformed,uEy.xy,-kind.z*uLid*.86); if(kind.w>.002) transformed=about(transformed,uEy.zw,-kind.w*uJaw*.07);');
      s.fragmentShader = s.fragmentShader.replace('float roughnessFactor=mix(vK.y,vK.y*.45,uWet);', 'float roughnessFactor=mix(texture2D(normalMap,vNormalMapUv).a,.3,uWet*.6);'); }
  }; m.customProgramCacheKey = () => 'person' + lite + (sk ? sk.k : '') + (hero ? 'h' : ''); mats.set(key, m); return m;
}

let liteOn = false; const live = new Set();
// Heads that show no face; their colour says nothing about the hands
const MASKED = /^(fire|blaze|swat|camo)$/, lin = c => Math.pow(c / 255, 2.2);
function paint(mesh) { const { ids, tint, skin } = mesh.userData, h = mesh.userData.id; const m = ids.map(id => { let tone = null; if (id !== h && !MASKED.test(h) && !MASKED.test(id)) tone = HERO.test(h) && RAW[id].hand ? RAW[h].hand.map((c, i) => +Math.min(6, Math.max(.06, lin(c) / lin(RAW[id].hand[i]))).toFixed(2)) : RAW[h].face.map((c, i) => +Math.min(1.8, Math.max(.3, lin(c) / lin(RAW[id].face[i]))).toFixed(2)); return personMat(id, tint, liteOn, skin, tone); }); mesh.material = m.length > 1 ? m : m[0]; }
export function setLite(on) { liteOn = on; for (const m of live) paint(m); }
// id is whose head it is; ids are all the people the clothes came from
export function dress(mesh, id, tint = 0xffffff, skin, ids = [id]) { Object.assign(mesh.userData, { skin, id, tint, ids }); paint(mesh); live.add(mesh); return mesh; }
export const undress = m => live.delete(m);
// Triangles of one part of a person, for the shop's pictures
export const partOf = (id, k) => { const l = RAW[id].lod[0], ix = [...l.x.subarray(l.r[k][0], l.r[k][0] + l.r[k][1])]; if (k === 1) ix.push(...l.x.subarray(l.r[3][0], l.r[3][0] + l.r[3][1])); return new Uint16Array(ix); };
