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
// الدور الأرضي: محلات وأبواب زجاج وأعمدة ولوحات، مرسومة على الجدار نفسه بدون أي مجسم زيادة، مع ظل التصاق عند الأرض
function streetWall(m, house) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vL; varying float vY;').replace('#include <begin_vertex>', `#include <begin_vertex>
float hB=0.; vec3 sB=vec3(1.);
#ifdef USE_INSTANCING
hB=fract(sin(dot(instanceMatrix[3].xz,vec2(.0129,.0782)))*437.5); sB.y=length(instanceMatrix[1].xyz);
#endif
float wl=step(abs(uv.y*28.-position.y),.02)*(1.-step(.5,abs(normal.y))); vL=vec4(uv.x*28.,position.y*sB.y,hB,wl); vY=position.y*sB.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vL; varying float vY; float gGl=0.,gSt=0.; float sh1(float n){ return fract(sin(n*91.7)*437.5); } float sq(vec2 p,vec2 c,vec2 h){ vec2 d=abs(p-c)-h; return 1.-smoothstep(0.,max(fwidth(p.x),.012),max(d.x,d.y)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float dc=length(vViewPosition); if(vL.w>.99&&vY<${house ? '3.6' : '5.6'}&&dc<900.){ gSt=1.; vec2 p=vec2(vL.x,vY); float h=vL.z;
${house ? `float id=floor(p.x/14.); vec2 q=vec2(mod(p.x,14.)-7.,p.y); vec3 base=mix(vec3(.42,.36,.30),vec3(.30,.30,.31),step(.5,h)); diffuseColor.rgb=mix(diffuseColor.rgb,base*(.8+.3*sh1(floor(p.x/.6)+floor(p.y/.3)*7.)),1.-step(.75,p.y));
vec3 wd=mix(vec3(.23,.11,.05),vec3(.07,.12,.15),step(.6,h)); float dr=sq(q,vec2(0.,1.2),vec2(.62,1.2)), fr=sq(q,vec2(0.,1.25),vec2(.78,1.32)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.70,.66),fr); diffuseColor.rgb=mix(diffuseColor.rgb,wd*(.75+.5*step(.5,fract(q.x*1.6+.5))),dr);`
: `float bay=mix(5.2,7.,step(.5,h)), id=floor(p.x/bay), kd=sh1(id+floor(h*50.)); vec2 q=vec2(mod(p.x,bay)-bay*.5,p.y); float hw=bay*.5-.42;
vec3 stone=mix(vec3(.20,.20,.21),vec3(.46,.42,.36),step(.4,fract(h*7.)))*(.88+.2*sh1(floor(p.y/.62)+id)); vec3 c=stone*(1.-.35*(1.-smoothstep(.0,.03,abs(fract(p.y/.62)-.5)*.62)));
float gl=sq(q,vec2(0.,1.98),vec2(hw,1.58)); vec2 gq=vec2(abs(q.x)/hw,(q.y-.4)/3.16); float warm=step(.35,kd);
vec3 inn=mix(vec3(.035,.045,.055),mix(vec3(.30,.20,.10),vec3(.17,.20,.22),step(.7,kd)),warm)*(.35+.9*gq.y*gq.y); inn*=1.-.6*sq(vec2(fract(q.x*.9+kd)-.5,q.y),vec2(0.,1.),vec2(.3,.55+.3*kd)); inn+=vec3(.9,.75,.5)*warm*sq(vec2(fract(q.x*.55)-.5,q.y),vec2(0.,3.25),vec2(.16,.05));
vec3 gls=mix(inn,vec3(.30,.40,.50),.20+.28*smoothstep(.2,1.,gq.y)*step(fract(p.x*.13+p.y*.09),.5)); float mul=max(1.-smoothstep(.035,.06,abs(abs(q.x)-hw*.36)),1.-smoothstep(.03,.055,abs(q.y-2.75))); gls=mix(gls,vec3(.09,.09,.095),mul*.9); gls=mix(gls,vec3(.62,.63,.64),sq(vec2(abs(q.x),q.y),vec2(.16,1.45),vec2(.03,.32))*step(.4,fract(kd*9.))); c=mix(c,gls,gl); gGl=gl*(1.-mul);
vec3 sg=kd<.2?vec3(.42,.04,.03):kd<.4?vec3(.03,.13,.26):kd<.6?vec3(.05,.20,.11):kd<.8?vec3(.10,.10,.11):vec3(.55,.36,.06); float sb=sq(q,vec2(0.,4.12),vec2(hw+.1,.36)); c=mix(c,sg,sb); float lt=step(.35,sh1(floor(q.x/.34)+id*13.))*step(abs(fract(q.x/.34)-.5),.36)*step(abs(q.x),hw*.62)*step(abs(q.y-4.12),.17); c=mix(c,vec3(.95,.92,.82),lt);
c*=1.-.45*smoothstep(3.45,3.60,q.y)*step(q.y,3.74); c=mix(c,vec3(.63,.62,.60),step(4.72,p.y)); c*=1.-.35*smoothstep(5.2,5.6,p.y); diffuseColor.rgb=mix(c,diffuseColor.rgb,smoothstep(600.,900.,dc));`}
} diffuseColor.rgb*=mix(1.,.52+.48*smoothstep(-.1,2.4,vY),step(vY,2.4)*step(.5,vL.w)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,gGl);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.25,gGl);');
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,diffuseColor.rgb*emissive*.45,gSt);\n#endif');
  }; m.customProgramCacheKey = () => 'st' + (house ? 1 : 0); return m;
}
// كل مبنى مجسم من كتل: قاعدة، برج، تراجعات، وسطح فيه تكييف وخزانات
function towerGeo(k) {
  const P = [], N = [], U = [], C = [], T = 28;
  const quad = (a, b, c, d, uv, s0, s1, f = [1, 1, 1]) => { const e = t1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).clone(), n = t2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]).clone(), m = e.cross(n).normalize(); for (const [p, q, s] of [[a, 0, s0], [b, 1, s0], [c, 2, s1], [a, 0, s0], [c, 2, s1], [d, 3, s1]]) { P.push(...p); N.push(m.x, m.y, m.z); U.push(...uv[q]); C.push(f[0] * s, f[1] * s, f[2] * s); } };
  const flat = [[.002, .001], [.007, .001], [.007, .004], [.002, .004]]; // بقعة سادة من الصورة للسطوح
  const box = (x, y, z, w, d, h, o = {}) => {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, Y = y + h, f = o.c, s0 = o.p ? .9 : y < 1 ? .62 : .92, wall = (p, q, L, off) => quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], Y, q[1]], [p[0], Y, p[1]], o.p ? flat : [[off / T, y / T], [(off + L) / T, y / T], [(off + L) / T, Y / T], [off / T, Y / T]], s0, 1, f);
    wall([a, e], [b, e], w, 0); wall([b, c], [a, c], w, 7); wall([b, e], [b, c], d, 3.5); wall([a, c], [a, e], d, 10.5); if (!o.n) quad([a, Y, e], [b, Y, e], [b, Y, c], [a, Y, c], flat, o.p ? 1.05 : .62, o.p ? 1.05 : .62, f);
  };
  const plain = (x, y, z, w, d, h, c) => box(x, y, z, w, d, h, { p: 1, c }), G = [.62, .64, .66], L = [.95, .95, .93];
  const top = (x, z, w, d, y) => { if (!LITE) for (const [a, b, e, f] of [[0, d / 2, w + .8, .8], [0, -d / 2, w + .8, .8], [w / 2, 0, .8, d], [-w / 2, 0, .8, d]]) plain(x + a, y - .6, z + b, e, f, 2, L); plain(x + w * .18, y, z - d * .12, w * .3, d * .34, 4, G); if (QHI) for (let i = 0; i < 3; i++) plain(x - w * .3 + i * w * .13, y, z + d * .24, w * .08, d * .1, 1.8, L); };
  const ring = (y0, r0, y1, r1, n, tw = 0, o) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318, p = (t, r, y) => [Math.cos(t) * r, y, -Math.sin(t) * r], l = 6.28 * r0 / n; quad(p(a, r0, y0), p(b, r0, y0), p(b + tw, r1, y1), p(a + tw, r1, y1), o ? flat : [[i * l / T, y0 / T], [(i + 1) * l / T, y0 / T], [(i + 1) * l / T, y1 / T], [i * l / T, y1 / T]], y0 < 1 ? .65 : .95, 1, o); } };
  // رصيف ملاصق لكل مبنى: غامق عند الجدار ويفتح للخارج، فما يبان المبنى طاير فوق الأرض
  const foot = (x, z, w, d, o, c = [.62, .61, .59], y = .17) => { const i = w / 2, j = d / 2, I = i + o, J = j + o, q = (a, b, e, f) => quad(a, b, e, f, flat, .46, 1, c); q([x - I, y, z + J], [x + I, y, z + J], [x + i, y, z + j], [x - i, y, z + j]); const n = C.length; for (const [a, b, e, f] of [[[x + I, y, z + J], [x + I, y, z - J], [x + i, y, z - j], [x + i, y, z + j]], [[x + I, y, z - J], [x - I, y, z - J], [x - i, y, z - j], [x + i, y, z - j]], [[x - I, y, z - J], [x - I, y, z + J], [x - i, y, z + j], [x - i, y, z - j]]]) q(a, b, e, f); for (let k = n - 18; k < C.length; k += 18) { for (const v of [0, 1, 3]) for (let e = 0; e < 3; e++) { const t = C[k + v * 3 + e]; C[k + v * 3 + e] = t / .46; } for (const v of [2, 4, 5]) for (let e = 0; e < 3; e++) C[k + v * 3 + e] *= .46; } if (QHI || k != 5) for (const [a, b] of [[[-I, J], [I, J]], [[I, J], [I, -J]], [[I, -J], [-I, -J]], [[-I, -J], [-I, J]]]) quad([x + a[0], -3, z + a[1]], [x + b[0], -3, z + b[1]], [x + b[0], y, z + b[1]], [x + a[0], y, z + a[1]], flat, .5, .85, c); };
  let S;
  if (k != 5) { const [w, d] = [[44, 38], [38, 42], [46, 46], [41, 48], [50, 42], 0, [34, 34]][k]; foot(0, 0, w, d, 3.2); } else for (const [x, z, r] of [[-13, -14, 0], [13, -13, 1], [-12, 13, 1], [13, 14, 0]]) foot(x, z, r ? 14 : 17, r ? 17 : 13, 1.5, [.66, .62, .55], .13);
  if (k == 0) { box(0, -4, 0, 44, 38, 16); top(0, 0, 44, 38, 12); box(0, 12, 0, 34, 30, 104); box(-2, 116, 0, 26, 24, 22); box(-2, 138, 0, 18, 16, 10); plain(-2, 148, 0, 8, 8, 4, L); plain(-2, 152, 0, .9, .9, 26, G); S = [44, 38, 150]; }
  if (k == 1) { box(-6, -4, 0, 24, 40, 109); box(9, -4, 3, 14, 30, 88); top(-6, 0, 24, 40, 105); top(9, 3, 14, 30, 84); if (QHI) for (let i = 0; i < 5; i++) plain(-18.4, 0, -16 + i * 8, .9, 1.4, 106, L); S = [36, 40, 105]; }
  if (k == 2) { box(-13, -4, 0, 18, 44, 68); box(13, -4, 0, 18, 44, 60); box(0, -4, 0, 10, 16, 70); top(-13, 0, 18, 44, 64); top(13, 0, 18, 44, 56); plain(0, 66, 0, 5, 5, 5, G); S = [46, 44, 64]; }
  if (k == 3) { box(0, -4, -16, 40, 16, 46); box(-13, -4, 8, 14, 32, 39); box(13, -4, 8, 14, 32, 39); top(0, -16, 40, 16, 42); top(-13, 8, 14, 32, 35); top(13, 8, 14, 32, 35); S = [40, 48, 42]; }
  if (k == 4) { box(0, -4, 0, 50, 42, 18); box(-6, 14, -4, 32, 28, 12); top(0, 0, 50, 42, 14); top(-6, -4, 32, 28, 26); plain(8, 0, 22.4, 20, 3, 4, [.75, .28, .2]); S = [50, 42, 26]; }
  if (k == 5) for (const [x, z, r] of [[-13, -14, 0], [13, -13, 1], [-12, 13, 1], [13, 14, 0]]) { // أربع فلل بسقوف قرميد
    const w = r ? 14 : 17, d = r ? 17 : 13, c = [[.72, .33, .22], [.6, .3, .22], [.42, .4, .42], [.75, .42, .26]][(x > 0) + (z > 0) * 2], a = w / 2 + .9, b = d / 2 + .9, i = Math.min(w, d) * .32, y = 6.8, Y = 10.4; box(x, -4, z, w, d, 11, { n: !QHI }); quad([x - a, y, z + b], [x + a, y, z + b], [x + i * (w > d ? .8 : .05), Y, z], [x - i * (w > d ? .8 : .05), Y, z], flat, .95, 1.1, c); quad([x + a, y, z - b], [x - a, y, z - b], [x - i * (w > d ? .8 : .05), Y, z], [x + i * (w > d ? .8 : .05), Y, z], flat, .85, 1, c); quad([x + a, y, z + b], [x + a, y, z - b], [x + i * (w > d ? .8 : .05), Y, z], [x + i * (w > d ? .8 : .05), Y, z], flat, .9, 1, c); quad([x - a, y, z - b], [x - a, y, z + b], [x - i * (w > d ? .8 : .05), Y, z], [x - i * (w > d ? .8 : .05), Y, z], flat, .8, 1, c); if (!LITE) plain(x + w * .2, 6, z + 1, 1.4, 1.4, 5, L); if (QHI) plain(x, 0, z + d / 2 + 1.4, 5, 2.8, .4, L); S = [46, 46, 11]; }
  if (k == 6) { box(0, -4, 0, 34, 34, 14); plain(0, 10, 0, 35, 35, 1.2, L); let r = 16, y = 10; for (const [h, q] of [[60, 15], [50, 13], [40, 11], [24, 9]]) { ring(y, r, y + h, q, 12, .26); ring(y + h - .1, q + .7, y + h + 1.6, q + .7, 12, 0, L); r = q - .6; y += h; } ring(y, 8, y + 12, .6, 12, 0, G); plain(0, y + 8, 0, .8, .8, 34, L); S = [34, 34, 196]; }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.userData = { w: S[0], d: S[1], h: S[2] }; return g;
}
// جدران كل نوع بالتفصيل للمشي حولها: [x, z, العرض, العمق, من, إلى]
const SUBS = [[[0, 0, 44, 38, -4, 12], [0, 0, 34, 30, 12, 116], [-2, 0, 26, 24, 116, 152]], [[-6, 0, 24, 40, -4, 105], [9, 3, 14, 30, -4, 84]], [[-13, 0, 18, 44, -4, 64], [13, 0, 18, 44, -4, 56], [0, 0, 10, 16, -4, 66]], [[0, -16, 40, 16, -4, 42], [-13, 8, 14, 32, -4, 35], [13, 8, 14, 32, -4, 35]], [[0, 0, 50, 42, -4, 14], [-6, -4, 32, 28, 14, 26]], [[-13, -14, 17, 13, -4, 7.5], [13, -13, 14, 17, -4, 7.5], [-12, 13, 14, 17, -4, 7.5], [13, 14, 17, 13, -4, 7.5]], [[0, 0, 34, 34, -4, 11], [0, 0, 29, 29, 11, 70], [0, 0, 23, 23, 70, 200]]];
const GLASS = [[1, 1, 1], [.78, .92, 1.02], [1.05, .9, .7], [.76, .98, .92], [.62, .68, .76], [1.12, 1.12, 1.1]], STONE = [[1, 1, 1], [1, .94, .84], [.96, .86, .76], [.86, .9, .94], [1, .97, .9], [.92, .8, .7]];
const FARC = []; // مجموعات المباني، والبعيد الصغير منها ينشال من الرسم
function cullCity(p, d) { for (const m of FARC) m.visible = m.cc.distanceTo(p) - m.cr < d * m.fk; }
function buildCity(scene, q) {
  const kinds = [0, 1, 2, 3, 4, 5, 6].map(towerGeo), F = [0, 1, 2].map(k => streetWall(facade(k, LITE))), mats = [F[0], F[1], F[2], F[2], F[1], streetWall(F[2].clone(), 1), F[0]], B = WORLD.block, sec = {}, R = rng(4242);
  WORLD.cities.forEach((T, n) => {
    const ci = Math.round(T.x / B), cj = Math.round(T.z / B), m = Math.ceil(T.r / B) + 1;
    for (let i = ci - m; i < ci + m; i++) for (let j = cj - m; j < cj + m; j++) {
      const bx = (i + .5) * B, bz = (j + .5) * B, t = Math.hypot(bx - T.x, bz - T.z) / T.r, arr = []; if (t > 1 || parkCell(i, j)) continue;
      for (let k = 0; k < 4; k++) {
        const x = bx + (k & 1 ? 29 : -29), z = bz + (k & 2 ? 29 : -29), a = R(), b = R(), c = R(), dd = R(), f = R(); if (Math.abs(z - riverZ(x)) < 380 || a > lerp(.97, .7, t)) continue;
        const core = (1 - t) * T.up, g = b < core * .09 ? 6 : b < core * .36 ? 0 : b < core * .72 ? 1 : t > .72 && c < .75 ? 5 : c < .34 ? 2 : c < .66 ? 3 : c < .84 ? 4 : 5;
        const id = CITY.N++, S = kinds[g].userData, s = .84 + dd * .24, sy = .74 + f * .52, y = groundY(x, z), o = { id, x, z, w: S.w * s / 2, d: S.d * s / 2, y, h: S.h * sy, m: [x, y, z, s, sy, Math.floor(c * 4) % 2 * Math.PI], sub: SUBS[g] };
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
// سيارة: مقطع جانبي حقيقي بزجاج مائل وعجلات وأنوار. c: نوع السطح (0 صبغ، 1 زجاج، 2 أسود، 3 نور أمامي، 4 نور خلفي)
function carGeo(lo) {
  const P = [], N = [], T = [], tri = (a, b, c, t) => { const n = new V3(...b).sub(t1.set(...a)).cross(new V3(...c).sub(t2.set(...a))).normalize(); for (const p of [a, b, c]) { P.push(...p); N.push(n.x, n.y, n.z); T.push(t); } }, quad = (a, b, c, d, t) => { tri(a, b, c, t); tri(a, c, d, t); };
  const pr = [[-2.25, .32], [-2.3, .62], [-2.15, .8], [-1.05, .95], [-.35, 1.42], [.85, 1.45], [1.6, 1.02], [2.2, .97], [2.27, .6], [2.22, .32]], w = [.8, .9, .88, .87, .66, .66, .86, .84, .9, .82], G = [0, 0, 0, 1, 0, 1, 0, 0, 0]; // من الأمام (-z) للخلف
  for (let i = 0; i < 9; i++) { const [z, y] = pr[i], [Z, Y] = pr[i + 1], a = w[i], b = w[i + 1]; quad([a, y, z], [-a, y, z], [-b, Y, Z], [b, Y, Z], G[i]); }
  for (const m of [1, -1]) { const p = i => [w[i] * m, pr[i][1], pr[i][0]], f = (a, b, c, t) => m > 0 ? tri(a, b, c, t) : tri(a, c, b, t), lo1 = [.9 * m, .32, -2.25], q = (a, b, c, d, t) => { f(a, b, c, t); f(a, c, d, t); }; const B0 = [.9 * m, .32, -2.2], B1 = [.9 * m, .32, 2.2]; q(p(3), p(6), B1, B0, 0); f(p(3), B0, p(2), 0); f(p(2), B0, p(1), 0); f(p(6), p(7), B1, 0); f(p(7), p(8), B1, 0); q(p(3), p(4), p(5), p(6), 1); }
  for (const m of [1, -1]) { for (const [z, t] of [[-2.31, 3], [2.28, 4]]) { const x = .62 * m, d = Math.sign(z); quad([x + .2 * -d, .56, z], [x + .2 * d, .56, z], [x + .2 * d, .74, z], [x + .2 * -d, .74, z], t); } }
  const n = lo ? 6 : 12; for (const m of [1, -1]) for (const z of [-1.42, 1.38]) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, r = .35, X = .93 * m, I = .62 * m, A = [Math.cos(a) * r + z, Math.sin(a) * r + .35], B = [Math.cos(b) * r + z, Math.sin(b) * r + .35]; const c = [X, .35, z]; m > 0 ? tri(c, [X, B[1], B[0]], [X, A[1], A[0]], 2) : tri(c, [X, A[1], A[0]], [X, B[1], B[0]], 2); if (!lo) { const s = .6, C2 = [X + .012 * m, .35, z], U = [X + .012 * m, .35 + (A[1] - .35) * s, z + (A[0] - z) * s], V = [X + .012 * m, .35 + (B[1] - .35) * s, z + (B[0] - z) * s]; m > 0 ? tri(C2, V, U, 5) : tri(C2, U, V, 5); quad([I, A[1], A[0]], [X, A[1], A[0]], [X, B[1], B[0]], [I, B[1], B[0]], 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('kd', new THREE.Float32BufferAttribute(T, 1)); return g;
}
// السيارات: كلها على كرت الشاشة. شبكة ثابتة العدد حول الكاميرا، ومكان كل سيارة محسوب من رقم الشارع والوقت
function traffic(scene, q) {
  const A = q.fx ? 9 : LITE ? 5 : 8, K = q.fx ? 26 : LITE ? 10 : 18, SP = q.fx ? 95 : LITE ? 130 : 110, n = (A * 2 + 1) * 2 * K, g = new THREE.InstancedBufferGeometry(), m = carGeo(1); g.setAttribute('kd', m.attributes.kd);
  g.setAttribute('position', m.attributes.position); g.setAttribute('normal', m.attributes.normal); const a = new Float32Array(n * 3); let k = 0; for (let ax = 0; ax < 2; ax++) for (let i = -A; i <= A; i++) for (let j = 0; j < K; j++) a.set([ax, i, j], k++ * 3); g.setAttribute('iC', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = n;
  const mt = new THREE.ShaderMaterial({ uniforms: { uT: uTime, uP: WORLD.pad }, vertexShader: `attribute vec3 iC; attribute float kd; uniform float uT; uniform vec3 uP; varying vec3 vC,vFogW; const vec3 SUND=vec3(${[SUN.x, SUN.y, SUN.z].map(v => v.toFixed(4))}); ${WORLD.glsl}
float h2(vec2 p){ p=fract(p*vec2(123.34,345.45)+.13); p+=dot(p,p+34.345); return fract(p.x*p.y); }
void main(){ vec2 cam=cameraPosition.xz; bool ew=iC.x>.5; float R=${(K * SP / 2).toFixed(1)}; float id=floor((ew?cam.y:cam.x)/140.+.5)+iC.y; float h=h2(vec2(id+iC.x*61.,iC.z)), hh=h2(vec2(iC.z*3.+7.,id-iC.x*17.)), dir=h>.5?1.:-1., along=ew?cam.x:cam.y;
float s=(iC.z+hh*.8)*${SP.toFixed(1)}+dir*uT*(11.+hh*9.); s=mod(s-along+R,2.*R)-R+along; float ln=id*140.+dir*(ew?1.:-1.)*(hh>.5?2.9:7.);
vec2 c=ew?vec2(s,ln):vec2(ln,s); float rv=abs(c.y-riverC(c.x)); bool br=!ew&&(abs(id)==4.||abs(id)==12.)&&length(c)<3300.;
float ok=step(.5,cityMask(c))*(br?1.:step(345.,rv))*step(abs(s-along),R*.96)*step(uP.z,distance(c,uP.xy)); vec3 p=position*ok*(hh>.9?vec3(1.12,1.5,1.2):vec3(1.06)); if(dir>0.) p.xz=-p.xz; vec3 nn=normal; if(dir>0.) nn.xz=-nn.xz; if(ew){ p.xz=vec2(p.z,-p.x); nn.xz=vec2(nn.z,-nn.x); }
vec3 w=vec3(c.x,br&&rv<372.?13.55:13.05,c.y)+p; float f=fract(h*17.); vec3 b=f<.3?vec3(.8):f<.5?vec3(.05):f<.65?vec3(.45,.03,.02):f<.8?vec3(.05,.14,.4):f<.92?vec3(.3,.32,.34):vec3(.75,.5,.04); vec3 bb=kd<.5?b:kd<1.5?vec3(.035,.05,.065):kd<2.5?vec3(.02):kd<3.5?vec3(1.2,1.15,1.):kd<4.5?vec3(.6,.02,.01):vec3(.35);
vC=bb*(.42+.35*max(nn.y,0.)+1.5*max(dot(nn,SUND),0.))*mix(.55,1.,smoothstep(.2,.8,position.y))+(kd<1.5?vec3(.22,.27,.33)*pow(max(nn.y,0.),2.)*(kd>.5?.9:.35):vec3(0.)); vFogW=w-cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 vC,vFogW; ${SKY_GLSL}${FOG_FN} void main(){ gl_FragColor=vec4(mix(vC,hazeCol(normalize(vFogW)),fogAmt(vFogW)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new THREE.Mesh(g, mt); o.frustumCulled = false; scene.add(o); WORLD.cars = o;
}
