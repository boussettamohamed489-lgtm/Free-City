// المدن السليمة: ناطحات، عمارات، فلل، حدائق، سيارات تمشي في الشوارع، وجسور فوق النهر
'use strict';
const parkCell = (i, j) => { const v = (i * 7 + j * 13) % 17; return (v + 17) % 17 == 0; }; // نفس المعادلة في رسم الأرض
const cityAt = (x, z) => { for (const c of WORLD.cities) if (Math.hypot(x - c.x, z - c.z) < c.r) return c; return null; };
const wayAt = (x, z) => { for (const [a, b, c, d] of WORLD.ways) { const u = c - a, v = d - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); if (Math.hypot(x - a - u * k, z - b - v * k) < 20) return true; } return false; };
const BRIDGES = [-12, -4, 4, 12]; // أرقام الشوارع اللي تعبر النهر في العاصمة

// واجهات: زجاج، مكاتب، سكني. لون + لمعان + ميول من نفس الرسم
function facade(kind, small) {
  const N = small ? 512 : 1024, n = 8, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.scale(N / 1024, N / 1024); return [c, x]; }, [cc, c] = mk(), [rc, r] = mk(), [hc, h] = mk(), R = rng(300 + kind), W = 1024, u = 128;
  const wall = ['#aeb6bd', '#d6d0c4', '#e4dccd'][kind]; c.fillStyle = wall; c.fillRect(0, 0, W, W); r.fillStyle = 'rgb(0,215,0)'; r.fillRect(0, 0, W, W); h.fillStyle = '#b8b8b8'; h.fillRect(0, 0, W, W);
  for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${R() < .5 ? '70,60,50' : '255,255,255'},${R() * .06})`; c.fillRect(R() * W, R() * W, 3 + R() * 40, 1 + R() * 7); }
  const pane = (x, y, w, H, t) => { // لوح زجاج يعكس السماء
    const g = c.createLinearGradient(x, y, x + w * .3, y + H), a = kind ? [[104, 122, 136], [40, 50, 60]] : [[138, 158, 172], [62, 80, 94]], f = .8 + t * .45; g.addColorStop(0, `rgb(${a[0].map(v => v * f | 0)})`); g.addColorStop(1, `rgb(${a[1].map(v => v * f | 0)})`); c.fillStyle = g; c.fillRect(x, y, w, H); r.fillStyle = `rgb(0,${22 + t * 26 | 0},${kind ? 95 : 120})`; r.fillRect(x, y, w, H); h.fillStyle = '#5a5a5a'; h.fillRect(x, y, w, H);
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * u, y = j * u;
    if (kind == 0) { for (let k = 0; k < 2; k++) pane(x + 5 + k * 64, y + 4, 56, 92, R()); c.fillStyle = '#7d8a94'; c.fillRect(x + 5, y + 100, 120, 24); r.fillStyle = 'rgb(0,90,120)'; r.fillRect(x + 5, y + 100, 120, 24); h.fillStyle = '#909090'; h.fillRect(x + 5, y + 100, 120, 24); if (i % 4 == 0) { c.fillStyle = '#d5dbe0'; c.fillRect(x, y, 10, u); h.fillStyle = '#ffffff'; h.fillRect(x, y, 10, u); r.fillStyle = 'rgb(0,120,80)'; r.fillRect(x, y, 10, u); } }
    if (kind == 1) { pane(x + 14, y + 22, 100, 66, R()); c.fillStyle = 'rgba(30,34,38,.8)'; c.fillRect(x + 62, y + 22, 4, 66); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + 14, y + 22, 100, 7); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 8, y + 88, 112, 6); h.fillStyle = '#f0f0f0'; h.fillRect(x + 8, y + 88, 112, 6); c.fillStyle = 'rgba(80,70,58,.22)'; c.fillRect(x, y + 122, u, 4); }
    if (kind == 2) {
      if (i % 2) { pane(x + 18, y + 24, 92, 80, R()); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 4, y + 12, 136, 12); c.fillStyle = '#f4efe5'; c.fillRect(x + 2, y + 100, 124, 14); c.fillStyle = '#7c858c'; for (let k = 0; k <= 15; k++) c.fillRect(x + 4 + k * 8, y + 72, 2, 30); c.fillRect(x + 2, y + 69, 124, 4); h.fillStyle = '#ffffff'; h.fillRect(x + 2, y + 100, 124, 14); }
      else { pane(x + 40, y + 32, 50, 58, R()); c.fillStyle = '#f7f2e8'; c.fillRect(x + 36, y + 90, 58, 6); c.fillRect(x + 63, y + 32, 4, 58); if (R() < .35) { c.fillStyle = 'rgba(236,222,196,.7)'; c.fillRect(x + 40, y + 32, 22, 58); } if (R() < .4) { c.fillStyle = '#c9c9c4'; c.fillRect(x + 102, y + 78, 20, 16); } }
    }
  }
  const T = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, map = T(cc, 1);
  if (LITE) return new THREE.MeshLambertMaterial({ map, vertexColors: true, emissive: 0xc8d4e4, emissiveIntensity: .3, emissiveMap: map }); const rm = T(rc);
  return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, normalMap: T(normalFrom(hc, 1.6)), envMapIntensity: 1 });
}
// كل مبنى مجسم من كتل: قاعدة، برج، تراجعات، وسطح فيه تكييف وخزانات
function towerGeo(k) {
  const P = [], N = [], U = [], C = [], T = 28;
  const quad = (a, b, c, d, uv, s0, s1, f = [1, 1, 1]) => { const e = t1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).clone(), n = t2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]).clone(), m = e.cross(n).normalize(); for (const [p, q, s] of [[a, 0, s0], [b, 1, s0], [c, 2, s1], [a, 0, s0], [c, 2, s1], [d, 3, s1]]) { P.push(...p); N.push(m.x, m.y, m.z); U.push(...uv[q]); C.push(f[0] * s, f[1] * s, f[2] * s); } };
  const flat = [[.002, .001], [.007, .001], [.007, .004], [.002, .004]]; // بقعة سادة من الصورة للسطوح
  const box = (x, y, z, w, d, h, o = {}) => {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, Y = y + h, f = o.c, s0 = o.p ? .9 : y < 1 ? .62 : .92, wall = (p, q, L, off) => quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], Y, q[1]], [p[0], Y, p[1]], o.p ? flat : [[off / T, y / T], [(off + L) / T, y / T], [(off + L) / T, Y / T], [off / T, Y / T]], s0, 1, f);
    wall([a, e], [b, e], w, 0); wall([b, c], [a, c], w, 7); wall([b, e], [b, c], d, 3.5); wall([a, c], [a, e], d, 10.5); quad([a, Y, e], [b, Y, e], [b, Y, c], [a, Y, c], flat, o.p ? 1.05 : .62, o.p ? 1.05 : .62, f);
  };
  const plain = (x, y, z, w, d, h, c) => box(x, y, z, w, d, h, { p: 1, c }), G = [.62, .64, .66], L = [.95, .95, .93];
  const top = (x, z, w, d, y) => { if (!LITE) for (const [a, b, e, f] of [[0, d / 2, w + .8, .8], [0, -d / 2, w + .8, .8], [w / 2, 0, .8, d], [-w / 2, 0, .8, d]]) plain(x + a, y - .6, z + b, e, f, 2, L); plain(x + w * .18, y, z - d * .12, w * .3, d * .34, 4, G); if (QHI) for (let i = 0; i < 3; i++) plain(x - w * .3 + i * w * .13, y, z + d * .24, w * .08, d * .1, 1.8, L); };
  const ring = (y0, r0, y1, r1, n, tw = 0, o) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318, p = (t, r, y) => [Math.cos(t) * r, y, -Math.sin(t) * r], l = 6.28 * r0 / n; quad(p(a, r0, y0), p(b, r0, y0), p(b + tw, r1, y1), p(a + tw, r1, y1), o ? flat : [[i * l / T, y0 / T], [(i + 1) * l / T, y0 / T], [(i + 1) * l / T, y1 / T], [i * l / T, y1 / T]], y0 < 1 ? .65 : .95, 1, o); } };
  let S;
  if (k == 0) { box(0, -4, 0, 44, 38, 16); top(0, 0, 44, 38, 12); box(0, 12, 0, 34, 30, 104); box(-2, 116, 0, 26, 24, 22); box(-2, 138, 0, 18, 16, 10); plain(-2, 148, 0, 8, 8, 4, L); plain(-2, 152, 0, .9, .9, 26, G); S = [44, 38, 150]; }
  if (k == 1) { box(-6, -4, 0, 24, 40, 109); box(9, -4, 3, 14, 30, 88); top(-6, 0, 24, 40, 105); top(9, 3, 14, 30, 84); if (QHI) for (let i = 0; i < 5; i++) plain(-18.4, 0, -16 + i * 8, .9, 1.4, 106, L); S = [36, 40, 105]; }
  if (k == 2) { box(-13, -4, 0, 18, 44, 68); box(13, -4, 0, 18, 44, 60); box(0, -4, 0, 10, 16, 70); top(-13, 0, 18, 44, 64); top(13, 0, 18, 44, 56); plain(0, 66, 0, 5, 5, 5, G); S = [46, 44, 64]; }
  if (k == 3) { box(0, -4, -16, 40, 16, 46); box(-13, -4, 8, 14, 32, 39); box(13, -4, 8, 14, 32, 39); top(0, -16, 40, 16, 42); top(-13, 8, 14, 32, 35); top(13, 8, 14, 32, 35); S = [40, 48, 42]; }
  if (k == 4) { box(0, -4, 0, 50, 42, 18); box(-6, 14, -4, 32, 28, 12); top(0, 0, 50, 42, 14); top(-6, -4, 32, 28, 26); plain(8, 0, 22.4, 20, 3, 4, [.75, .28, .2]); S = [50, 42, 26]; }
  if (k == 5) for (const [x, z, r] of [[-13, -14, 0], [13, -13, 1], [-12, 13, 1], [13, 14, 0]]) { // أربع فلل بسقوف قرميد
    const w = r ? 14 : 17, d = r ? 17 : 13, c = [[.72, .33, .22], [.6, .3, .22], [.42, .4, .42], [.75, .42, .26]][(x > 0) + (z > 0) * 2], a = w / 2 + .9, b = d / 2 + .9, i = Math.min(w, d) * .32, y = 6.8, Y = 10.4; box(x, -4, z, w, d, 11); quad([x - a, y, z + b], [x + a, y, z + b], [x + i * (w > d ? .8 : .05), Y, z], [x - i * (w > d ? .8 : .05), Y, z], flat, .95, 1.1, c); quad([x + a, y, z - b], [x - a, y, z - b], [x - i * (w > d ? .8 : .05), Y, z], [x + i * (w > d ? .8 : .05), Y, z], flat, .85, 1, c); quad([x + a, y, z + b], [x + a, y, z - b], [x + i * (w > d ? .8 : .05), Y, z], [x + i * (w > d ? .8 : .05), Y, z], flat, .9, 1, c); quad([x - a, y, z - b], [x - a, y, z + b], [x - i * (w > d ? .8 : .05), Y, z], [x - i * (w > d ? .8 : .05), Y, z], flat, .8, 1, c); plain(x + w * .2, 6, z + 1, 1.4, 1.4, 5, L); plain(x, 0, z + d / 2 + 1.4, 5, 2.8, .4, L); S = [46, 46, 11]; }
  if (k == 6) { box(0, -4, 0, 34, 34, 14); plain(0, 10, 0, 35, 35, 1.2, L); let r = 16, y = 10; for (const [h, q] of [[60, 15], [50, 13], [40, 11], [24, 9]]) { ring(y, r, y + h, q, 12, .26); ring(y + h - .1, q + .7, y + h + 1.6, q + .7, 12, 0, L); r = q - .6; y += h; } ring(y, 8, y + 12, .6, 12, 0, G); plain(0, y + 8, 0, .8, .8, 34, L); S = [34, 34, 196]; }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.userData = { w: S[0], d: S[1], h: S[2] }; return g;
}
const GLASS = [[1, 1, 1], [.78, .92, 1.02], [1.05, .9, .7], [.76, .98, .92], [.62, .68, .76], [1.12, 1.12, 1.1]], STONE = [[1, 1, 1], [1, .94, .84], [.96, .86, .76], [.86, .9, .94], [1, .97, .9], [.92, .8, .7]];
const FARC = []; // مجموعات المباني، والبعيد الصغير منها ينشال من الرسم
function cullCity(p, d) { for (const m of FARC) m.visible = m.cc.distanceTo(p) - m.cr < d * m.fk; }
function buildCity(scene, q) {
  const kinds = [0, 1, 2, 3, 4, 5, 6].map(towerGeo), F = [0, 1, 2].map(k => facade(k, LITE)), mats = [F[0], F[1], F[2], F[2], F[1], F[2], F[0]], B = WORLD.block, sec = {}, R = rng(4242);
  WORLD.cities.forEach((T, n) => {
    const ci = Math.round(T.x / B), cj = Math.round(T.z / B), m = Math.ceil(T.r / B) + 1;
    for (let i = ci - m; i < ci + m; i++) for (let j = cj - m; j < cj + m; j++) {
      const bx = (i + .5) * B, bz = (j + .5) * B, t = Math.hypot(bx - T.x, bz - T.z) / T.r, arr = []; if (t > 1 || parkCell(i, j)) continue;
      for (let k = 0; k < 4; k++) {
        const x = bx + (k & 1 ? 29 : -29), z = bz + (k & 2 ? 29 : -29), a = R(), b = R(), c = R(), dd = R(), f = R(); if (Math.abs(z - riverZ(x)) < 380 || a > lerp(.97, .7, t)) continue;
        const core = (1 - t) * T.up, g = b < core * .09 ? 6 : b < core * .36 ? 0 : b < core * .72 ? 1 : t > .72 && c < .75 ? 5 : c < .34 ? 2 : c < .66 ? 3 : c < .84 ? 4 : 5;
        const id = CITY.N++, S = kinds[g].userData, s = .84 + dd * .24, sy = .74 + f * .52, y = groundY(x, z), o = { id, x, z, w: S.w * s / 2, d: S.d * s / 2, y, h: S.h * sy, m: [x, y, z, s, sy, Math.floor(c * 4) % 2 * Math.PI] };
        if (!q.city && a > .6) { CITY.ghost.push([i + ',' + j, o]); continue; } // الجوال الضعيف ما يرسمه، لكن مواقع الدفاعات تنحسب معه حتى تتطابق
        const p = g == 0 || g == 6 ? GLASS : STONE, l = p[(a * 97 + f * 13) * 7 % p.length | 0], v = .86 + dd * .2; (sec[n + '|' + g + '|' + (n ? 0 : (x > 0) + (z > 0) * 2)] ||= []).push([o, l.map(e => e * v), g, n]); arr.push(o); CITY.add(o);
      }
      if (arr.length) BLD.set(i + ',' + j, arr);
    }
  });
  const M = new THREE.Matrix4(), C = new THREE.Color();
  for (const L of Object.values(sec)) { const g = L[0][2], im = new THREE.InstancedMesh(kinds[g], mats[g], L.length); L.forEach(([o, c], i) => { o.im = im; o.i = i; CITY.place(o); im.setColorAt(i, C.setRGB(...c)); }); im.computeBoundingSphere(); im.cc = im.boundingSphere.center; im.cr = im.boundingSphere.radius; im.fk = g == 5 ? 3 : g == 3 || g == 4 ? 4.2 : g == 2 ? 5.5 : 12; FARC.push(im); scene.add(im); }
  bridges(scene); traffic(scene, q);
}
function bridges(scene) { // جسور معلقة بعرض الشارع
  const g = [], add = (w, h, d, x, y, z, rx = 0) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.rotateX(rx); b.translate(x, y, z); g.push(b); };
  for (const i of BRIDGES) { const x = i * 140, zc = riverZ(x), n = Math.round(zc / 20) * 20, H = 72; add(25, 2, 740, x, 12.4, n); for (const s of [1, -1]) { add(.5, 1.2, 740, x + s * 12, 14, n); for (const e of [1, -1]) { const z = n + e * 190; add(3, H + 14, 4, x + s * 13.6, H / 2 - 2, z); for (const f of [1, -1]) for (let k = 1; k <= 7; k++) { const l = k * 24, h = H - 8 - k * 1.5 - 13, L = Math.hypot(l, h); add(.35, .35, L, x + s * 13, 13 + h / 2, z + f * l / 2, f * Math.atan2(h, l)); } } } for (const e of [1, -1]) for (const y of [H - 2, 40]) add(30, 3, 3, x, y, n + e * 190); for (const z of [-330, -260, -60, 60, 260, 330]) add(16, 24, 3, x, 0, n + z); }
  for (const b of g) for (const k of Object.keys(b.attributes)) if (!['position', 'normal', 'uv'].includes(k)) b.deleteAttribute(k); const m = new THREE.Mesh(mergeGeo(g), new THREE.MeshLambertMaterial({ color: 0xc9c5bb })); scene.add(m);
  const rd = []; for (const i of BRIDGES) { const p = new THREE.PlaneGeometry(22, 740); p.rotateX(-Math.PI / 2); p.translate(i * 140, 13.5, Math.round(riverZ(i * 140) / 20) * 20); rd.push(p.toNonIndexed()); } scene.add(new THREE.Mesh(mergeGeo(rd), new THREE.MeshLambertMaterial({ color: 0x3b3d40 })));
}
// السيارات: كلها على كرت الشاشة. شبكة ثابتة العدد حول الكاميرا، ومكان كل سيارة محسوب من رقم الشارع والوقت
function traffic(scene, q) {
  const A = q.fx ? 9 : LITE ? 5 : 8, K = q.fx ? 26 : LITE ? 10 : 18, SP = q.fx ? 95 : LITE ? 130 : 110, n = (A * 2 + 1) * 2 * K, g = new THREE.InstancedBufferGeometry(), b = [[1.95, .85, 4.6, 0, .75, 0], [1.7, .7, 2.3, 0, 1.5, .25]].map(([w, h, d, x, y, z]) => { const e = new THREE.BoxGeometry(w, h, d).toNonIndexed(); e.translate(x, y, z); return e; }), m = mergeGeo(b);
  g.setAttribute('position', m.attributes.position); g.setAttribute('normal', m.attributes.normal); const a = new Float32Array(n * 3); let k = 0; for (let ax = 0; ax < 2; ax++) for (let i = -A; i <= A; i++) for (let j = 0; j < K; j++) a.set([ax, i, j], k++ * 3); g.setAttribute('iC', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = n;
  const mt = new THREE.ShaderMaterial({ uniforms: { uT: uTime }, vertexShader: `attribute vec3 iC; uniform float uT; varying vec3 vC,vFogW; const vec3 SUND=vec3(${[SUN.x, SUN.y, SUN.z].map(v => v.toFixed(4))}); ${WORLD.glsl}
float h2(vec2 p){ p=fract(p*vec2(123.34,345.45)+.13); p+=dot(p,p+34.345); return fract(p.x*p.y); }
void main(){ vec2 cam=cameraPosition.xz; bool ew=iC.x>.5; float R=${(K * SP / 2).toFixed(1)}; float id=floor((ew?cam.y:cam.x)/140.+.5)+iC.y; float h=h2(vec2(id+iC.x*61.,iC.z)), hh=h2(vec2(iC.z*3.+7.,id-iC.x*17.)), dir=h>.5?1.:-1., along=ew?cam.x:cam.y;
float s=(iC.z+hh*.8)*${SP.toFixed(1)}+dir*uT*(11.+hh*9.); s=mod(s-along+R,2.*R)-R+along; float ln=id*140.+dir*(ew?1.:-1.)*(hh>.5?2.9:7.);
vec2 c=ew?vec2(s,ln):vec2(ln,s); float rv=abs(c.y-riverC(c.x)); bool br=!ew&&(abs(id)==4.||abs(id)==12.)&&length(c)<3300.;
float ok=step(.5,cityMask(c))*(br?1.:step(345.,rv))*step(abs(s-along),R*.96); vec3 p=position*ok*(hh>.9?vec3(1.25,1.9,2.):vec3(1.)); if(dir*(ew?1.:1.)>0.) p.xz=-p.xz; vec3 nn=normal; if(dir>0.) nn.xz=-nn.xz; if(ew){ p.xz=vec2(p.z,-p.x); nn.xz=vec2(nn.z,-nn.x); }
vec3 w=vec3(c.x,br&&rv<372.?13.55:13.05,c.y)+p; float f=fract(h*17.); vec3 b=f<.3?vec3(.8):f<.5?vec3(.05):f<.65?vec3(.45,.03,.02):f<.8?vec3(.05,.14,.4):f<.92?vec3(.3,.32,.34):vec3(.75,.5,.04); if(position.y>1.2&&abs(normal.y)<.5) b=vec3(.03,.045,.06);
vC=b*(.55+1.5*max(dot(nn,SUND),0.)); vFogW=w-cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 vC,vFogW; ${SKY_GLSL}${FOG_FN} void main(){ gl_FragColor=vec4(mix(vC,hazeCol(normalize(vFogW)),fogAmt(vFogW)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new THREE.Mesh(g, mt); o.frustumCulled = false; scene.add(o); WORLD.cars = o;
}
