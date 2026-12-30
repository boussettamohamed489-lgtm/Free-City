// العالم: التضاريس، المدينة المدمرة، الحرائق، الدخان، السماء
'use strict';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), a), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), a), b);
}
function fbm(x, y, o) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; } return s; }

const WORLD = { size: 36000, n: 300, limit: 15500, block: 140, cityR: 3300, base: { x: 0, z: 9500, y: 20, half: 1450 } };
const SUN = new V3(-.5, .3, -.81).normalize();

// لون السماء والضباب مشترك بين كل المواد حتى يذوب الأفق طبيعيا
const SKY_GLSL = `
const vec3 SUND=vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)});
vec3 hazeCol(vec3 d){
  float s=max(dot(normalize(vec3(d.x,0.08,d.z)),normalize(vec3(SUND.x,0.08,SUND.z))),0.);
  return mix(vec3(.235,.225,.232),vec3(.80,.43,.20),pow(s,3.)*.72)+vec3(.35,.17,.06)*pow(s,22.);
}`;
// ضباب مخصص: يتغير لونه باتجاه الشمس ويخف مع الارتفاع
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
varying vec3 vFogW;
#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
vFogW=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
#endif`;
const FOG_FN = `
float fogAmt(vec3 w){
  float d=length(w); float h=cameraPosition.y+w.y*.5;
  float k=.000088*mix(1.,.32,smoothstep(300.,5000.,h));
  float x=d*k; return 1.-exp(-x*x-x*.18);
}`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vFogW;
${SKY_GLSL}${FOG_FN}
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeCol(normalize(vFogW)),fogAmt(vFogW));
#endif`;
// الضباب قبل تصحيح الألوان
for (const k of ['meshstandard', 'meshphysical', 'meshbasic', 'meshlambert']) {
  const s = THREE.ShaderLib[k === 'meshstandard' ? 'standard' : k === 'meshphysical' ? 'physical' : k === 'meshbasic' ? 'basic' : 'lambert'];
  s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '#include <fog_fragment>\n#include <tonemapping_fragment>');
}

const riverZ = x => 1300 * Math.sin(x / 4300) - 900 + 260 * Math.sin(x / 1300);
function rawHeight(x, z) {
  const r = Math.hypot(x, z), rv = Math.abs(z - riverZ(x));
  const hills = fbm(x / 2600 + 5, z / 2600 + 9, 5);
  const ridge = 1 - Math.abs(2 * fbm(x / 5200 + 40, z / 5200 + 12, 5) - 1);
  const wild = sstep(3600, 7500, r), far = sstep(8500, 15500, r);
  let h = 13 + wild * (hills * 330 - 60) + far * Math.pow(ridge, 3) * 2300;
  h = Math.max(h, 9);
  h = lerp(13, h, sstep(300, 2300, rv));
  const b = WORLD.base, k = Math.max(sstep(700, 2200, Math.abs(x - b.x)), sstep(3900, 6400, Math.abs(z - b.z)));
  h = lerp(b.y, h, k);
  return lerp(-9, h, sstep(150, 330, rv));
}
let H, HN;
function buildHeights() {
  HN = WORLD.n + 1; H = new Float32Array(HN * HN);
  const c = WORLD.size / WORLD.n, o = -WORLD.size / 2;
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) H[j * HN + i] = rawHeight(o + i * c, o + j * c);
}
function groundY(x, z) {
  const c = WORLD.size / WORLD.n, fx = clamp((x + WORLD.size / 2) / c, 0, WORLD.n - .001), fz = clamp((z + WORLD.size / 2) / c, 0, WORLD.n - .001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * HN + i;
  return Math.max(0, lerp(lerp(H[k], H[k + 1], u), lerp(H[k + HN], H[k + HN + 1], u), v));
}
const onRunway = (x, z) => Math.abs(x - WORLD.base.x) < 34 && Math.abs(z - WORLD.base.z) < WORLD.base.half + 40;

function canvasTex(w, h, draw, srgb) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// ضوضاء تتكرر بلا حواف: أربع قنوات مختلفة
function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4);
  const tn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = q => (q % p + p) % p;
    return lerp(lerp(hash2(m(i) + s, m(j)), hash2(m(i + 1) + s, m(j)), a), lerp(hash2(m(i) + s, m(j + 1)), hash2(m(i + 1) + s, m(j + 1)), a), b); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    let s = 0, a = .5, p = 4 << (c & 1);
    for (let o = 0; o < 6 && p <= 256; o++) { s += a * tn(x / n * p, y / n * p, p, c * 1000 + o * 77); a *= .52; p *= 2; }
    d[(y * n + x) * 4 + c] = clamp((s - .5) * 1.7 + .5, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
let NOISE;
const uTime = { value: 0 };

function terrainMesh() {
  const g = new THREE.PlaneGeometry(WORLD.size, WORLD.size, WORLD.n, WORLD.n); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H[i]);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: .96, metalness: 0, envMapIntensity: .35 });
  m.onBeforeCompile = s => {
    s.uniforms.nz = { value: NOISE }; s.uniforms.uT = uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vN2; uniform sampler2D nz; uniform float uT; vec3 ember;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float box(vec2 p,vec2 b,float e){vec2 d=abs(p)-b;return 1.-smoothstep(-e,e,max(d.x,d.y));}`)
      .replace('#include <color_fragment>', `
vec2 w=vW.xz; float r=length(w); ember=vec3(0.);
vec4 a=texture2D(nz,w*.00021),b=texture2D(nz,w*.0023),c=texture2D(nz,w*.021),e=texture2D(nz,w*.16);
float dst=length(vW-cameraPosition), nearK=1.-smoothstep(300.,2600.,dst);
float slope=1.-normalize(vN2).y;
vec3 dirt=mix(vec3(.115,.09,.066),vec3(.19,.155,.115),b.r);
vec3 grass=mix(vec3(.065,.072,.038),vec3(.125,.115,.062),b.g);
vec3 col=mix(dirt,grass,smoothstep(.42,.62,a.r+b.b*.25-.1));
// حقول
vec2 fc=floor(w/420.+a.gb*.6); float fh=h21(fc);
col=mix(col,mix(vec3(.15,.12,.07),vec3(.07,.08,.04),fh),.45*smoothstep(3500.,4500.,r)*(1.-smoothstep(.02,.07,slope))*step(.45,fh));
col=mix(col,mix(vec3(.12,.11,.105),vec3(.21,.195,.18),c.r),smoothstep(.10,.26,slope+b.a*.08));
col=mix(col,vec3(.55,.55,.56),smoothstep(1050.,1500.,vW.y+b.r*500.)*(1.-smoothstep(.3,.5,slope)));
// أرض محروقة
float burn=smoothstep(.52,.68,a.b+b.r*.22-.06);
float cityK=1.-smoothstep(3100.,3900.,r+b.r*500.);
burn=max(burn*.85,cityK*smoothstep(.45,.75,b.g)*.7);
col=mix(col,vec3(.022,.02,.019),burn*.86);
// حطام المدينة والشوارع
vec3 rub=mix(vec3(.095,.09,.085),vec3(.21,.195,.18),c.g*.7+e.r*.3*nearK);
rub=mix(rub,vec3(.03),burn*.6);
col=mix(col,rub,cityK);
vec2 g=abs(fract(w/140.)-.5)*140.; float road=smoothstep(59.,61.,max(g.x,g.y))*cityK;
vec3 asph=mix(vec3(.05),vec3(.085),c.b); 
float mid=smoothstep(69.3,69.6,max(g.x,g.y))*step(.5,fract((g.x>g.y?w.y:w.x)/14.));
asph=mix(asph,vec3(.35),mid*.6*nearK);
asph=mix(asph,rub,smoothstep(.5,.62,c.r+b.a*.3-.12));
col=mix(col,asph,road);
// حفر القصف
for(int k=0;k<2;k++){ float cs=k==0?95.:310.; vec2 q=w/cs+float(k)*7.3; vec2 id=floor(q); float hh=h21(id+float(k)*3.1);
 vec2 cp=(fract(q)-.5-(vec2(h21(id+1.7),h21(id+9.2))-.5)*.5)*cs; float rad=(k==0?9.:24.)*(.5+hh); float dd=length(cp)+c.a*4.;
 float on=step(k==0?.55:.45,hh)*(1.-smoothstep(9000.,12500.,r));
 col=mix(col,vec3(.018,.016,.015),on*(1.-smoothstep(rad*.3,rad*1.5,dd))*.9);
 col=mix(col,vec3(.22,.18,.14),on*smoothstep(rad*.75,rad*.95,dd)*(1.-smoothstep(rad*.95,rad*1.25,dd))*.35);
}
// جمر مشتعل
float em=smoothstep(.70,.86,c.g+b.b*.3-.08)*burn*smoothstep(.50,.62,b.r);
em*=.55+.45*sin(uT*3.+w.x*.07+c.r*20.);
ember=vec3(1.,.23,.03)*em*2.2*(1.-smoothstep(500.,2600.,dst));
// المطار
vec2 rp=w-vec2(${WORLD.base.x}.,${WORLD.base.z}.);
float apron=box(rp-vec2(-190.,0.),vec2(95.,700.),1.5)+box(rp-vec2(-65.,-600.),vec2(60.,14.),1.)+box(rp-vec2(-65.,600.),vec2(60.,14.),1.);
float rw=box(rp,vec2(30.,1450.),.6); float pave=clamp(apron+rw,0.,1.);
vec3 conc=mix(vec3(.10,.10,.10),vec3(.15,.147,.14),c.r*.6+b.g*.4);
conc*=1.-.5*exp(-pow(abs(rp.x)/9.,2.))*rw*smoothstep(500.,1200.,abs(rp.y));
float ln=box(rp,vec2(.45,1300.),.12)*step(.4,fract(rp.y/60.))+box(abs(rp)-vec2(28.5,0.),vec2(.4,1440.),.12)
 +step(.42,fract(rp.x/4.))*box(rp-vec2(0.,1400.),vec2(25.,18.),.2)+step(.42,fract(rp.x/4.))*box(rp-vec2(0.,-1400.),vec2(25.,18.),.2);
conc=mix(conc,vec3(.62),clamp(ln,0.,1.)*rw*(.6+.3*c.g));
col=mix(col,conc,pave); ember*=1.-pave;
col*=mix(1.,.72+.56*e.g,nearK);
diffuseColor.rgb=col*1.25;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=ember;');
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; return t;
}

function waterMesh() {
  const g = new THREE.PlaneGeometry(90000, 90000); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: .16, metalness: .35, envMapIntensity: 1.1 });
  m.onBeforeCompile = s => {
    s.uniforms.nz = { value: NOISE }; s.uniforms.uT = uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D nz; uniform float uT;')
      .replace('#include <normal_fragment_maps>', `
vec2 u=vW.xz; vec2 n1=texture2D(nz,u*.006+uT*.004).rg-.5, n2=texture2D(nz,u*.03-uT*.012).ba-.5;
float fk=1.-smoothstep(500.,6000.,length(vW-cameraPosition));
vec3 wn=normalize(vec3((n1.x+n2.x)*.35*fk,1.,(n1.y+n2.y)*.35*fk)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`);
  };
  return new THREE.Mesh(g, m);
}

function facade(emis) {
  const R = rng(77);
  return canvasTex(512, 512, (c, w) => {
    c.fillStyle = emis ? '#000' : '#b3a999'; c.fillRect(0, 0, w, w);
    if (!emis) for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${R() < .5 ? '20,18,16' : '190,180,165'},${R() * .13})`; const s = R() * 14; c.fillRect(R() * w, R() * w, s, s * (R() * 3)); }
    const n = 8, s = w / n;
    for (let j = 0; j < n; j++) {
      if (!emis) { c.fillStyle = 'rgba(25,22,20,.45)'; c.fillRect(0, j * s, w, 5); }
      for (let i = 0; i < n; i++) {
        const q = R(), x = i * s + 12, y = j * s + 16, ww = s - 24, hh = s - 26;
        if (emis) { if (q > .978) { const g = c.createRadialGradient(x + ww / 2, y + hh, 2, x + ww / 2, y + hh / 2, s * .55); g.addColorStop(0, '#ffb040'); g.addColorStop(.5, '#d8490c'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(i * s, j * s, s, s); } }
        else {
          c.fillStyle = q > .85 ? '#4c5459' : '#0c0b0b'; c.fillRect(x, y, ww, hh);
          if (q < .3) { c.beginPath(); c.moveTo(x - 6, y + 4); c.lineTo(x + ww * .3, y - 9); c.lineTo(x + ww + 7, y + 2); c.lineTo(x + ww + 3, y + hh * .8); c.lineTo(x + ww * .5, y + hh + 9); c.lineTo(x - 7, y + hh * .7); c.fill(); }
          if (q > .3 && q < .7) { const g = c.createLinearGradient(0, y - 34, 0, y + 8); g.addColorStop(0, 'rgba(8,7,6,0)'); g.addColorStop(1, 'rgba(8,7,6,.85)'); c.fillStyle = g; c.fillRect(x - 4, y - 34, ww + 8, 40); }
        }
      }
    }
  }, true);
}
// مبنى مهدّم: شبكة خلايا بارتفاعات مختلفة
function ruinGeo(seed, w, d, h, dmg, n) {
  const R = rng(seed), pos = [], nor = [], uv = [], col = [], T = 28;
  const cx = R() * n, cz = R() * n, hs = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = clamp(1.25 - Math.hypot(i + .5 - cx, j + .5 - cz) / n * 1.1, 0, 1);
    hs.push(Math.max(2.5, h * (1 - dmg * k * (.55 + R() * .5)) - R() * 4));
  }
  const quad = (a, b, c, e, nn, us, vs, sh) => { for (const i of [0, 1, 2, 0, 2, 3]) { const p = [a, b, c, e][i]; pos.push(...p); nor.push(...nn); uv.push(us[i], vs[i]); const f = sh[i]; col.push(f, f * .97, f * .93); } };
  const cw = w / n, cd = d / n, at = (i, j) => i < 0 || j < 0 || i >= n || j >= n ? 0 : hs[j * n + i];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const y = hs[j * n + i], x0 = i * cw - w / 2, z0 = j * cd - d / 2, x1 = x0 + cw, z1 = z0 + cd;
    const t = () => y - R() * Math.min(4, y * .3), a = t(), b = t(), c = t(), e = t(), dk = .28 + R() * .25;
    quad([x0, a, z0], [x0, e, z1], [x1, c, z1], [x1, b, z0], [0, 1, 0], [.01, .01, .03, .03], [.005, .02, .02, .005], [dk, dk, dk, dk]);
    const wall = (nb, p, q, yp, yq, nn, u0, u1) => { if (nb >= y - .5) return; const lo = Math.max(-6, nb - 6), dt = nb > 0 ? .8 : 1.1;
      quad([p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], yq, q[1]], [p[0], yp, p[1]], nn, [u0 / T, u1 / T, u1 / T, u0 / T], [lo / T, lo / T, yq / T, yp / T], [dt, dt, dt * .62, dt * .55]); };
    wall(at(i, j - 1), [x1, z0], [x0, z0], b, a, [0, 0, -1], x1, x0); wall(at(i, j + 1), [x0, z1], [x1, z1], e, c, [0, 0, 1], x0, x1);
    wall(at(i - 1, j), [x0, z0], [x0, z1], a, e, [-1, 0, 0], z0, z1); wall(at(i + 1, j), [x1, z1], [x1, z0], c, b, [1, 0, 0], z1, z0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.userData = { h: hs.reduce((a, b) => a + b) / hs.length, top: Math.max(...hs), w, d }; return g;
}
const BLD = new Map(); // تصادم المباني حسب المربع
function buildCity(scene, q) {
  const kinds = [ruinGeo(1, 44, 38, 150, .75, 4), ruinGeo(2, 36, 40, 105, .8, 4), ruinGeo(3, 46, 44, 64, .85, 3), ruinGeo(4, 40, 48, 42, .7, 3), ruinGeo(5, 50, 42, 26, .9, 3), ruinGeo(6, 48, 50, 13, .9, 4), ruinGeo(7, 34, 34, 190, .5, 4)];
  const mat = new THREE.MeshStandardMaterial({ map: facade(false), emissiveMap: facade(true), emissive: 0xffffff, emissiveIntensity: 1.7, vertexColors: true, roughness: .93, envMapIntensity: .9, side: THREE.DoubleSide });
  const sec = {}, fires = [], B = WORLD.block, m = Math.ceil(WORLD.cityR / B) + 1, R = rng(4242);
  for (let i = -m; i < m; i++) for (let j = -m; j < m; j++) {
    const bx = (i + .5) * B, bz = (j + .5) * B, r = Math.hypot(bx, bz), arr = [];
    if (r > WORLD.cityR) continue;
    for (let k = 0; k < 4; k++) {
      const x = bx + (k & 1 ? 29 : -29), z = bz + (k & 2 ? 29 : -29), a = R(), b = R(), c = R(), dd = R(), f = R();
      if (Math.abs(z - riverZ(x)) < 380 || a > lerp(.93, .5, r / WORLD.cityR)) continue;
      const t = r / WORLD.cityR, core = 1 - t;
      let g = b < core * .10 ? 6 : b < core * .33 ? 0 : b < core * .62 ? 1 : c < .3 ? 2 : c < .58 ? 3 : c < .8 ? 4 : 5;
      if (!q.city && a > .6) continue;
      const s = .8 + dd * .32, sy = .75 + f * .5, y = groundY(x, z) - 1, key = g + '|' + Math.floor((i + m) / m * 2) + '|' + Math.floor((j + m) / m * 2);
      (sec[key] ||= []).push([x, y, z, s, sy, Math.floor(c * 4) % 2 * Math.PI, .72 + dd * .5]);
      const G = kinds[g].userData;
      arr.push({ x, z, w: G.w * s / 2, d: G.d * s / 2, top: y + (G.h * .6 + G.top * .4) * sy });
      if (f < .075) fires.push([x, y + G.h * sy * (.5 + c * .5), z, 14 + G.w * .4 * (1 + dd)]);
    }
    if (arr.length) BLD.set(i + ',' + j, arr);
  }
  const M = new THREE.Matrix4(), Q = new Q4(), up = new V3(0, 1, 0), C = new THREE.Color();
  for (const k in sec) {
    const L = sec[k], im = new THREE.InstancedMesh(kinds[+k.split('|')[0]], mat, L.length);
    L.forEach((b, i) => { M.compose(new V3(b[0], b[1], b[2]), Q.setFromAxisAngle(up, b[5]), new V3(b[3], b[4], b[3])); im.setMatrixAt(i, M); im.setColorAt(i, C.setRGB(b[6], b[6] * .97, b[6] * .93)); });
    im.computeBoundingSphere(); scene.add(im);
  }
  return fires;
}
function hitBuilding(x, y, z, pad) {
  const B = WORLD.block, a = BLD.get(Math.floor(x / B) + ',' + Math.floor(z / B)); if (!a) return false;
  for (const b of a) if (y < b.top + pad && Math.abs(x - b.x) < b.w + pad && Math.abs(z - b.z) < b.d + pad) return true;
  return false;
}
function buildBase(scene) {
  const g = new THREE.Group(), b = WORLD.base, conc = new THREE.MeshStandardMaterial({ color: 0x4c4a45, roughness: .95 }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 1 });
  const arch = new THREE.CylinderGeometry(20, 20, 46, 20, 1, false, 0, Math.PI); arch.rotateX(Math.PI / 2); arch.rotateZ(0);
  for (let i = 0; i < 9; i++) {
    const h = new THREE.Mesh(arch, conc); h.rotation.set(0, Math.PI / 2, 0); h.position.set(b.x - 305, b.y - 6, b.z - 560 + i * 140); h.scale.y = 1; g.add(h);
    const d = new THREE.Mesh(new THREE.CircleGeometry(17, 20), dark); d.rotation.y = Math.PI / 2; d.position.set(b.x - 281.8, b.y - 6, b.z - 560 + i * 140); g.add(d);
  }
  const t = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 34, 10), conc); t.position.set(b.x - 330, b.y + 17, b.z - 720); g.add(t);
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(9, 6, 8, 10), new THREE.MeshStandardMaterial({ color: 0x222a2e, roughness: .2, metalness: .6 })); t2.position.set(b.x - 330, b.y + 37, b.z - 720); g.add(t2);
  const L = new THREE.InstancedMesh(new THREE.SphereGeometry(.7, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), 120), M = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { M.setPosition(b.x + (i & 1 ? 33 : -33), b.y + .7, b.z - b.half + (i >> 1) * b.half * 2 / 59); L.setMatrixAt(i, M); }
  L.computeBoundingSphere(); g.add(L); scene.add(g);
}

const BB_VERT = `
vec4 bb(vec3 c,vec2 k,float size,float rot){ float s=sin(rot),o=cos(rot); vec4 mv=viewMatrix*vec4(c,1.); vFogW=c-cameraPosition; mv.xy+=mat2(o,s,-s,o)*k*size; return mv; }`;
function puffTexture() {
  return canvasTex(256, 256, (c, w) => {
    const im = c.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const u = x / w - .5, v = y / w - .5, r = Math.hypot(u, v) * 2, n = fbm(x / 34 + 3, y / 34 + 8, 5);
      const a = clamp((1 - r) * 1.5 - (1 - n) * .95 + .12, 0, 1) * sstep(1, .72, r), i = (y * w + x) * 4;
      const n2 = fbm(x / 34 + 2.6, y / 34 + 7.5, 5), l = clamp(.55 + (n - n2) * 2.4 + (n - .5) * .5, 0, 1);
      im.data[i] = l * 255; im.data[i + 1] = n * 255; im.data[i + 2] = 0; im.data[i + 3] = a * 255;
    }
    c.putImageData(im, 0, 0);
  });
}
let PUFF;
// أعمدة دخان ونار تتحرك بالكامل على كرت الشاشة
function columns(src, per, fire) {
  const n = src.length * per, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 3), R = rng(fire ? 5 : 6);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  let k = 0; for (const s of src) for (let i = 0; i < per; i++, k++) { a.set([s[0] + (R() - .5) * s[3] * .7, s[1], s[2] + (R() - .5) * s[3] * .7, s[3]], k * 4); b.set([(i + R() * .5) / per, R(), R()], k * 3); }
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: uTime, map: { value: PUFF } },
    vertexShader: `attribute vec4 iA; attribute vec3 iB; uniform float uT; varying vec2 vU; varying float vL,vA; varying vec3 vFogW; ${BB_VERT}
void main(){ vU=position.xy*.5+.5; float s=iA.w; vec3 c=iA.xyz;
${fire ? `float l=fract(iB.x+uT*(.55+iB.y*.35)); vL=l; vA=smoothstep(0.,.12,l)*(1.-l); c.y+=l*s*2.1; c.x+=l*l*s*.5; float z=s*(.75-.45*l)*(.7+.6*iB.z);
if(iB.y>.86){ z=s*3.2; vA=.10+.03*sin(uT*9.+iB.x*50.); vL=.5; c=iA.xyz+vec3(0.,s*.6,0.);} `
      : `float l=fract(iB.x+uT*(.016+.004*iB.y)); vL=l; vA=smoothstep(0.,.05,l)*pow(1.-l,1.3); c.y+=pow(l,.8)*s*26.; c.x+=(l*l*20.+(iB.y-.5)*l*4.)*s; c.z+=((iB.z-.5)*4.*l+l*l*5.)*s; float z=s*(.8+l*7.5);`}
gl_Position=projectionMatrix*bb(c,position.xy,z,iB.y*6.28+uT*(iB.z-.5)*${fire ? '1.5' : '.12'});
}`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying float vL,vA; varying vec3 vFogW; ${SKY_GLSL}${FOG_FN}
void main(){ vec4 t=texture2D(map,vU); float near=smoothstep(10.,90.,length(vFogW));
${fire ? `vec3 c=mix(vec3(3.2,1.5,.35),vec3(1.7,.28,.03),clamp(vL*1.3+(.5-t.g),0.,1.)); gl_FragColor=vec4(c*t.a*vA*near*(1.-fogAmt(vFogW)),1.);`
      : `float s=max(dot(normalize(vFogW),SUND),0.); vec3 c=mix(vec3(.018,.016,.016),vec3(.105,.095,.092),t.r*.8+vL*.25); c+=vec3(1.,.28,.05)*.35*(1.-smoothstep(0.,.09,vL)); c+=vec3(.5,.22,.08)*pow(s,6.)*(1.-t.a)*.6;
c=mix(c,hazeCol(normalize(vFogW)),fogAmt(vFogW)); gl_FragColor=vec4(c,min(1.,t.a*1.35)*vA*near);`}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = fire ? 3 : 2; return o;
}
function clouds(n) {
  const src = [], R = rng(99); for (let i = 0; i < n; i++) { const x = (R() - .5) * 34000, z = (R() - .5) * 34000, y = 2300 + R() * 900, s = 260 + R() * 420; for (let k = 0; k < 7; k++) src.push([x + (R() - .5) * s * 4, y + R() * s * .45, z + (R() - .5) * s * 3, s * (.6 + R() * .7)]); }
  const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(src.flat());
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = src.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: PUFF } },
    vertexShader: `attribute vec4 iA; varying vec2 vU; varying vec3 vFogW; ${BB_VERT} void main(){ vU=position.xy*.5+.5; gl_Position=projectionMatrix*bb(iA.xyz,position.xy*vec2(1.3,.8),iA.w,sin(iA.x)*.3); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec3 vFogW; ${SKY_GLSL}${FOG_FN}
void main(){ vec4 t=texture2D(map,vU); float d=length(vFogW); float s=max(dot(vFogW/d,SUND),0.);
vec3 c=mix(vec3(.17,.16,.17),vec3(.62,.50,.42),clamp(t.r*.6+vU.y*.45,0.,1.)); c+=vec3(1.,.5,.2)*pow(s,8.)*(1.1-t.a);
c=mix(c,hazeCol(vFogW/d),fogAmt(vFogW)); gl_FragColor=vec4(c,t.a*.55*smoothstep(60.,700.,d));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; return o;
}
function skyDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { nz: { value: NOISE }, uT: uTime },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p; }',
    fragmentShader: `varying vec3 d; uniform sampler2D nz; uniform float uT; ${SKY_GLSL}
void main(){ vec3 v=normalize(d); float s=max(dot(v,SUND),0.); float y=max(v.y,0.);
vec3 c=mix(hazeCol(v),vec3(.085,.115,.17),1.-exp(-y*3.4)); c+=vec3(.9,.42,.14)*pow(s,9.)*.55;
vec2 p=v.xz/(y+.10); float n=texture2D(nz,p*.035+uT*.0004).r*.65+texture2D(nz,p*.13+uT*.0009).g*.35;
float k=smoothstep(.40,.72,n)*smoothstep(.015,.16,y); float n2=texture2D(nz,(p+SUND.xz*.55)*.035+uT*.0004).r;
vec3 cl=mix(vec3(.085,.08,.09),vec3(.50,.36,.27),clamp((n-n2)*3.+.42,0.,1.)); cl+=vec3(1.4,.62,.2)*pow(s,7.)*(1.-k*.75);
c=mix(c,cl,k*.86); c+=vec3(9.,5.2,2.4)*smoothstep(.99975,.9999,s)*(1.-k*.7)+vec3(1.2,.62,.25)*pow(s,260.);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
function buildWorld(scene, renderer, q) {
  buildHeights(); NOISE = noiseTexture(); PUFF = puffTexture();
  scene.fog = new THREE.FogExp2(0x888888, .0001);
  const sky = skyDome(); { const s = new THREE.Scene(); s.add(sky); const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0, .1, 100).texture; }
  scene.add(sky, terrainMesh(), waterMesh());
  const fires = buildCity(scene, q), R = rng(808);
  for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = 3600 + R() * 8500, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - WORLD.base.x, (z - WORLD.base.z) * .5) < 1200 || groundY(x, z) < 8) { R(); continue; } fires.push([x, groundY(x, z) + 1, z, 14 + R() * 24]); }
  const F = fires.filter((_, i) => q.fx || i % 2 == 0);
  scene.add(columns(F, q.fx ? 9 : 6, true), columns(F.filter((_, i) => i % (q.fx ? 3 : 4) == 0).map((f, i) => [f[0], f[1], f[2], f[3] * (i % 4 ? 1 : 1.9)]), q.fx ? 22 : 13, false), clouds(q.fx ? 46 : 18));
  buildBase(scene);
  const sun = new THREE.DirectionalLight(0xffb27a, 3.6); sun.position.copy(SUN).multiplyScalar(60); scene.add(sun, sun.target, new THREE.HemisphereLight(0x93a3bd, 0x59412f, 1.15));
  return { sun };
}
