// العالم: التضاريس، النهر، الأرض والشوارع، السماء، الغيوم، المطار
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

const WORLD = { size: 36000, n: 300, limit: 15500, block: 140, air: 7200, town: { x: -7400, z: 5200, y: 40 }, base: { x: 0, z: 9500, y: 20, half: 1450 }, pad: { value: new V3(1e6, 0, 0) } };
// المدن على نفس شبكة الشوارع (140 متر). up = كثافة الأبراج. أولها العاصمة
WORLD.cities = [[0, 0, 3300, 1], [7000, 4900, 1500, .7], [8400, -5600, 1700, .9], [0, -8400, 1600, .75], [-8400, -6300, 1500, .7], [-11200, 1400, 1100, .5], [11900, 700, 1100, .5], [7000, 10500, 1100, .45], [-6440, 10920, 1000, .4]].map(([x, z, r, up]) => ({ x, z, r, up }));
WORLD.ways = [[0, 0, 7000, 4900], [0, 0, 8400, -5600], [0, 0, 0, -8400], [0, 0, -8400, -6300], [0, 0, -11200, 1400], [7000, 4900, 11900, 700], [7000, 4900, 7000, 10500], [8400, -5600, 11900, 700], [0, -8400, 8400, -5600], [0, -8400, -8400, -6300], [-7400, 5200, -11200, 1400], [-7400, 5200, -6440, 10920], [-7400, 5200, 0, 0], [0, 0, -1100, 6900], [-1100, 6900, -400, 8800]];
const SUN = new V3(-.52, .62, -.62).normalize();

// لون السماء والضباب مشترك بين كل المواد حتى يذوب الأفق طبيعيا
const SKY_GLSL = `
const vec3 SUND=vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)});
vec3 hazeCol(vec3 d){
  float s=max(dot(normalize(vec3(d.x,0.08,d.z)),normalize(vec3(SUND.x,0.08,SUND.z))),0.);
  return mix(vec3(.40,.52,.66),vec3(.66,.68,.68),pow(s,3.)*.7);
}`;
{ const F = v => v.toFixed(1), n = WORLD.cities.length;
  WORLD.glsl = `float riverC(float x){ return 1300.*sin(x/4300.)-900.+260.*sin(x/1300.); }
const vec3 CTY[${n}]=vec3[${n}](${WORLD.cities.map(c => `vec3(${F(c.x)},${F(c.z)},${F(c.r)})`)});
float cityMask(vec2 w){ float m=0.; for(int i=0;i<${n};i++){ vec2 c=floor(w/140.)*140.+70.-CTY[i].xy; m=max(m,step(length(c),CTY[i].z)); } return m; }
float seg(vec2 p,vec2 a,vec2 b){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.)); }
float wayD(vec2 w){ float d=1e5; ${WORLD.ways.map(a => `d=min(d,seg(w,vec2(${F(a[0])},${F(a[1])}),vec2(${F(a[2])},${F(a[3])})));`).join('')} return d; }`; }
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
  float k=.000056*mix(1.,.36,smoothstep(300.,5000.,h));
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
  h = lerp(b.y, h, k); { const T = WORLD.town; h = lerp(T.y, h, sstep(1400, 2700, Math.hypot(x - T.x, z - T.z))); } for (const c of WORLD.cities) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r + 1700) h = lerp(13, h, sstep(c.r + 230, c.r + 1700, d)); }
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
  const b = H[k + 1], d = H[k + HN]; let h; // نفس مثلثات الأرض المرسومة، فكل شي يلتصق بالأرض تماما
  if (u + v <= 1) h = H[k] + u * (b - H[k]) + v * (d - H[k]); else { const e = H[k + HN + 1]; h = e + (1 - u) * (d - e) + (1 - v) * (b - e); } return h > 0 ? h : 0;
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
const TEX = {};
function loadTextures(cb) {
  const L = new THREE.TextureLoader(), names = ['dirt', 'grass', 'rock', 'rock_n']; let n = 0;
  return Promise.all(names.map(k => new Promise((ok, no) => L.load('tex/' + k + '.jpg', t => { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; if (k != 'rock_n') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX[k] = t; cb(++n / names.length); ok(); }, undefined, no))));
}
const uTime = { value: 0 };

const t0 = new THREE.Vector3();
function terrainMesh(cheap) {
  const g = new THREE.PlaneGeometry(WORLD.size, WORLD.size, WORLD.n, WORLD.n); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H[i]);
  g.computeVertexNormals();
  const m = cheap ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: .96, metalness: 0, envMapIntensity: .35 }), U = { tB: { value: null }, uB: { value: 1 }, tA: { value: null }, uA: { value: new THREE.Vector4(0, 0, 1, 0) }, uF: { value: 0 } }, TW = WORLD.town;
  m.onBeforeCompile = s => {
    s.uniforms.tB = U.tB; s.uniforms.uB = U.uB; s.uniforms.tA = U.tA; s.uniforms.uA = U.uA; s.uniforms.uF = U.uF; s.uniforms.nz = { value: NOISE }; s.uniforms.uT = uTime; s.uniforms.sC = { value: CITY.rt('c').texture }; s.uniforms.sT = { value: CITY.rt('t').texture }; s.uniforms.sO = { value: CITY.rt('o').texture }; s.uniforms.tD = { value: TEX.dirt }; s.uniforms.tG = { value: TEX.grass }; s.uniforms.tR = { value: TEX.rock }; s.uniforms.tN = { value: TEX.rock_n };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vN2; uniform sampler2D nz,tD,tG,tR,tN,tB,tA,sC,sT,sO; uniform vec4 uA; uniform float uB,uF; float gPave; vec3 gLift=vec3(0.);
${WORLD.glsl}
vec3 ph(sampler2D t,vec2 w,float k){ ${LITE ? 'return mix(texture2D(t,w/19.).rgb,texture2D(t,w.yx/370.+.11).rgb,1.-k);' : ''} return mix(texture2D(t,w/13.).rgb,texture2D(t,w/71.+.37).rgb,.5)*k+texture2D(t,w.yx/370.+.11).rgb*(1.-k); }
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float box(vec2 p,vec2 b,float e){vec2 d=abs(p)-b;return 1.-smoothstep(-e,e,max(d.x,d.y));}`)
      .replace('#include <color_fragment>', `
vec2 w=vW.xz; float r=length(w); gPave=0.; vec2 tw=w-vec2(${TW.x}.,${TW.z}.); float tl=length(tw);
float dst=uB>1.5?200.:uB>.5?1250.:length(vW-cameraPosition), farK=uB>.5?0.:smoothstep(${LITE ? '450.,750.' : cheap ? '450.,750.' : '820.,1150.'},dst); vec3 fcol=vec3(0.);
if(farK>0.){ fcol=texture2D(tB,vec2(w.x,-w.y)/${WORLD.size}.+.5).rgb; fcol*=fcol; fcol*=.62+1.5*dot(texture2D(tD,w/97.).rgb,vec3(.33)); }
// الأرض القريبة محسوبة مسبقا في خريطة حول الكاميرا: قراءة وحدة بدل أكثر من عشرين
vec2 ca=(w-uA.xy)/uA.z; float cK=uB>.5?0.:uA.w*(1.-smoothstep(.93,.985,max(abs(ca.x),abs(ca.y))))*(uF>0.?smoothstep(uF*.75,uF,dst):1.); vec3 ccol=vec3(0.);
if(cK>0.&&farK<1.){ vec4 q=texture2D(tA,vec2(ca.x,-ca.y)*.5+.5); vec3 col=q.rgb*q.rgb/1.2; float pv=q.a*(1.-step(.995,q.a)*0.); vec4 c=texture2D(nz,w*.021),e=texture2D(nz,w*.16); col*=.8+.4*e.g;
if(dst<140.){ ${LITE ? `float k1=1.-smoothstep(35.,140.,dst); vec4 f1=texture2D(nz,w*.9); float gm=smoothstep(.0,.035,col.g-max(col.r,col.b)*1.04); float g1=dot(texture2D(tG,w/1.6).rgb,vec3(.33)); vec3 gc=col*(.16+3.6*g1)*mix(vec3(.86,.92,.8),vec3(1.22,1.1,.9),f1.r); gc=mix(gc,vec3(.13,.095,.05),smoothstep(.60,.78,f1.g*.6+c.g*.45)*.6); vec3 hc=col*(.78+.4*f1.g);` : `float k1=1.-smoothstep(35.,140.,dst); vec4 f1=texture2D(nz,w*.9), f2=texture2D(nz,w.yx*3.7+.3); float gm=smoothstep(.0,.035,col.g-max(col.r,col.b)*1.04);
float g1=dot(texture2D(tG,w/2.3).rgb,vec3(.33)), g2=dot(texture2D(tG,w.yx/.83+.4).rgb,vec3(.33)); vec3 soil=texture2D(tD,w/2.6).rgb;
vec3 gc=col*(.16+2.1*g1+1.5*g2)*mix(vec3(.86,.92,.8),vec3(1.22,1.1,.9),f1.r); gc=mix(gc,soil*vec3(.52,.42,.30),smoothstep(.60,.78,f1.g*.6+c.g*.45)*.7);
vec3 hc=col*(.84+.2*f1.g)*(.8+.4*f2.b); float cr=abs(texture2D(nz,w*.055).r-.5)+f1.b*.012; hc*=1.-.5*(1.-smoothstep(.006,.016,cr)); hc=mix(hc,hc*.55,smoothstep(.66,.8,c.b+f1.a*.15)*.3);
`}
col=mix(col,mix(hc,gc,gm),k1); }
ccol=col*1.2; gPave=pv; }
if(farK<1.&&cK<1.){
vec4 a=texture2D(nz,w*.00021),b=texture2D(nz,w*.0023),c=texture2D(nz,w*.021),e=texture2D(nz,w*.16);
float nearK=(1.-smoothstep(300.,2600.,dst))*(uB>1.5?.8:uB>.5?.0:1.);
float slope=1.-normalize(vN2).y; float gz=max(1.-smoothstep(2000.,2900.,tl+(a.r-.5)*900.),(.3+.7*smoothstep(.34,.5,a.g+b.b*.12))*(1.-smoothstep(420.,820.,vW.y+a.r*200.)));
float pk=.65*(1.-smoothstep(200.,3500.,dst))+.1;
vec3 pd=ph(tD,w,pk),pg=ph(tG,w,pk),pr=ph(tR,w,pk);
vec3 dirt=pd*mix(.42,.72,b.r);
vec3 grass=mix(vec3(dot(pg,vec3(.35,.5,.15))),pg,.62)*mix(.5,.85,b.g);
vec3 col=mix(dirt,grass,smoothstep(.42,.62,a.r+b.b*.25-.1));
// حقول
vec2 fc=floor(w/420.+a.gb*.6); float fh=h21(fc);
col=mix(col,mix(pd*vec3(.75,.62,.42),grass*.7,step(.72,fh)),.45*smoothstep(3500.,4500.,r)*(1.-smoothstep(.02,.07,slope))*step(.45,fh));
col=mix(col,pr*mix(.6,1.05,c.r),smoothstep(.10,.26,slope+b.a*.08));
col=mix(col,vec3(.55,.55,.56),smoothstep(1050.,1500.,vW.y+b.r*500.)*(1.-smoothstep(.3,.5,slope)));
vec3 lush; { // عشب بتدرجات، حقول محروثة، وشوارع البلدة وساحتها
vec3 pg2=texture2D(tG,w/9.).rgb*.55+texture2D(tG,w.yx/43.+.2).rgb*.45; float gl=dot(pg2,vec3(.33));
lush=mix(vec3(.05,.15,.022),vec3(.145,.31,.05),clamp(b.g*.9+c.r*.5-.2,0.,1.))*(.35+2.3*gl); lush=mix(lush,vec3(.36,.31,.13)*(.4+1.7*gl),smoothstep(.62,.85,b.r+c.b*.18)*.45);
lush*=mix(1.,.62+.76*e.g,nearK); lush=mix(lush,vec3(.03,.075,.018)*(.7+c.g),smoothstep(.6,.72,b.b+c.a*.16)*step(700.,tl)*.85);
vec2 fq=mat2(.94,.34,-.34,.94)*tw; vec2 fi=floor(fq/vec2(210.,150.)); vec2 ff=fract(fq/vec2(210.,150.)); float fz=h21(fi+3.7); float edge=min(min(ff.x,1.-ff.x)*210.,min(ff.y,1.-ff.y)*150.);
if(fz>(tl<2300.?.42:.42+.9*smoothstep(.56,.44,a.b+b.g*.14-.07))&&tl>760.){ float rows=.5+.5*sin((fz>.7?fq.x:fq.y)*1.35); vec3 crop=fz>.86?vec3(.44,.34,.10):fz>.7?vec3(.10,.20,.03):fz>.56?vec3(.20,.12,.065):vec3(.17,.27,.05); crop*=(.5+1.5*gl)*mix(1.,.62+.6*rows,1.-smoothstep(250.,1100.,dst)); lush=mix(vec3(.05,.085,.022),mix(lush,crop,.88),smoothstep(3.,8.,edge)); }
vec2 rd=abs(fract(tw/110.)-.5)*110.; float mx=max(rd.x,rd.y), inT=1.-smoothstep(632.,642.,tl); float hw=(1.-step(8.,abs(tw.x)))*(1.-step(2100.,abs(tw.y)));
float rdK=max(smoothstep(49.4,49.8,mx)*inT,smoothstep(8.,7.6,abs(tw.x))*hw), walk=smoothstep(46.2,46.5,mx)*inT;
vec3 as2=vec3(.075,.076,.08)*(.75+.8*c.r)*(.7+.9*e.g*nearK+.15); float dash=smoothstep(54.75,54.82,mx)*step(.5,fract((rd.x>rd.y?tw.y:tw.x)/8.)); as2=mix(as2,vec3(.62,.6,.54),dash*nearK*.85*inT);
vec3 yard=mix(lush,vec3(.34,.27,.19)*(.5+1.5*gl),smoothstep(.5,.72,c.g+b.r*.3-.06)*.75); lush=mix(lush,yard,inT); lush=mix(lush,vec3(.40,.37,.33)*(.8+.4*e.r),walk); lush=mix(lush,as2,rdK);
vec2 pz=abs(tw-55.); float pl=1.-step(44.,max(pz.x,pz.y)); vec2 tl2=abs(fract(tw/3.)-.5); float ck=mod(floor(tw.x/3.)+floor(tw.y/3.),2.), rg=smoothstep(.7,0.,abs(length(tw-55.)-22.)); lush=mix(lush,mix(vec3(.50,.44,.36),vec3(.36,.29,.23),ck*.55+rg*.45)*(.8+.35*e.g)*(1.-.4*smoothstep(.47,.49,max(tl2.x,tl2.y))*nearK),pl);
col=mix(col,lush,gz*(1.-smoothstep(.12,.3,slope))); }
// الطرق السريعة بين المدن
float ck2=cityMask(w)*smoothstep(10.,12.4,vW.y), wd=wayD(w)*(1.-ck2)+99.*ck2; float hwy=(1.-smoothstep(10.5,11.5,wd))*step(9.,vW.y);
vec3 asph=mix(vec3(.085,.087,.092),vec3(.13,.13,.132),c.b)*(.72+.8*e.g*nearK+.1);
col=mix(col,vec3(.40,.36,.29)*(.6+c.g),(1.-smoothstep(12.,16.,wd))*.7); col=mix(col,asph,hwy);
col=mix(col,vec3(.72),hwy*(1.-smoothstep(.12,.3,min(abs(wd-10.),abs(wd-.7))))*.8*nearK);
// المدينة: رصيف، شارع بخطوطه، وكل مربع حديقة أو ساحة
if(ck2>0.){
vec2 ci=floor(w/140.), cl=(fract(w/140.)-.5)*140., g=abs(cl); float mg=max(g.x,g.y), ch=h21(ci+.37), park=step(mod(ci.x*7.+ci.y*13.,17.),.5);
vec3 pv=mix(vec3(.33,.325,.31),vec3(.47,.45,.41),clamp(c.r*.7+ch*.5,0.,1.))*(.78+.4*e.r*nearK); vec2 tq=abs(fract(w/4.)-.5); pv*=1.-.25*smoothstep(.47,.49,max(tq.x,tq.y))*nearK;
vec2 lt=abs(fract(cl/vec2(5.4,16.))-.5); float lot=step(.62,ch)*step(g.x,8.)+step(ch,.3)*step(g.y,8.); pv=mix(pv,asph*1.25,lot); pv=mix(pv,vec3(.7),lot*step(.62,ch)*smoothstep(.47,.485,lt.y)*nearK*.7);
float gr=max(park,smoothstep(.5,.56,b.g+c.g*.35+ch*.12-.1)*(1.-lot)); vec3 gg=lush*vec3(.95,1.08,.9);
float pth=park*(1.-smoothstep(2.,2.6,min(abs(length(cl)-30.),min(abs(cl.x-cl.y),abs(cl.x+cl.y))*.7))); float pool=park*(1.-smoothstep(11.,11.6,length(cl))); gg=mix(gg,vec3(.55,.49,.39),pth); gg=mix(gg,vec3(.05,.2,.27),pool); gg=mix(gg,vec3(.62,.6,.55),park*smoothstep(11.,11.3,length(cl))*(1.-smoothstep(13.,13.3,length(cl))));
vec3 blk=mix(pv,gg,gr); float walk2=smoothstep(54.6,54.9,mg); blk=mix(blk,vec3(.50,.485,.455)*(.85+.3*e.r)*(1.-.22*smoothstep(.45,.48,max(abs(fract(w.x/2.)-.5),abs(fract(w.y/2.)-.5)))*nearK),walk2); blk=mix(blk,vec3(.62),smoothstep(59.,59.15,mg)*.8*nearK);
float rd2=smoothstep(59.5,59.8,mg), jx=smoothstep(59.5,59.8,min(g.x,g.y)); vec3 st=asph; float u2=g.x>g.y?g.x:g.y, al=g.x>g.y?w.y:w.x, ac=g.x>g.y?g.y:g.x;
float ln2=(1.-jx)*(1.-smoothstep(.1,.16,abs(u2-69.6))*1.+(1.-smoothstep(.08,.14,abs(u2-65.)))*step(.55,fract(al/9.))); st=mix(st,vec3(.78,.74,.6),clamp(ln2,0.,1.)*nearK*step(ac,53.));
st=mix(st,vec3(.8),(1.-jx)*step(54.5,ac)*step(ac,58.5)*step(.5,fract(u2/1.5))*nearK*.85);
blk=mix(blk,st,rd2); col=mix(col,blk,ck2); }
// المطار
vec2 rp=w-vec2(${WORLD.base.x}.,${WORLD.base.z}.);
float apron=box(rp-vec2(-190.,0.),vec2(95.,700.),1.5)+box(rp-vec2(-65.,-600.),vec2(60.,14.),1.)+box(rp-vec2(-65.,600.),vec2(60.,14.),1.);
float rw=box(rp,vec2(30.,1450.),.6); float pave=clamp(apron+rw,0.,1.);
vec3 conc=mix(vec3(.10,.10,.10),vec3(.15,.147,.14),c.r*.6+b.g*.4)*(.72+2.*dot(pr,vec3(.33)));
vec2 sl=abs(fract(rp/vec2(7.5,7.5))-.5); conc*=1.-.35*smoothstep(.488,.495,max(sl.x,sl.y))*nearK;
conc*=1.-.5*exp(-pow(abs(rp.x)/9.,2.))*rw*smoothstep(500.,1200.,abs(rp.y));
float ln=box(rp,vec2(.45,1300.),.12)*step(.4,fract(rp.y/60.))+box(abs(rp)-vec2(28.5,0.),vec2(.4,1440.),.12)
 +step(.42,fract(rp.x/4.))*box(rp-vec2(0.,1400.),vec2(25.,18.),.2)+step(.42,fract(rp.x/4.))*box(rp-vec2(0.,-1400.),vec2(25.,18.),.2);
conc=mix(conc,vec3(.62),clamp(ln,0.,1.)*rw*(.6+.3*c.g));
col=mix(col,conc,pave);
gPave=pave;
if(uB<.5&&dst<140.){ // تفاصيل قريبة: عشب وحصى وتراب وشقوق، تظهر لما تنزل أو تمشي
${LITE ? `float k1=1.-smoothstep(35.,140.,dst); vec4 f1=texture2D(nz,w*.9); float gm=smoothstep(.0,.035,col.g-max(col.r,col.b)*1.04); float g1=dot(texture2D(tG,w/1.6).rgb,vec3(.33)); vec3 gc=col*(.16+3.6*g1)*mix(vec3(.86,.92,.8),vec3(1.22,1.1,.9),f1.r); gc=mix(gc,vec3(.13,.095,.05),smoothstep(.60,.78,f1.g*.6+c.g*.45)*.6); vec3 hc=col*(.78+.4*f1.g);` : `float k1=1.-smoothstep(35.,140.,dst); vec4 f1=texture2D(nz,w*.9), f2=texture2D(nz,w.yx*3.7+.3); float gm=smoothstep(.0,.035,col.g-max(col.r,col.b)*1.04);
float g1=dot(texture2D(tG,w/2.3).rgb,vec3(.33)), g2=dot(texture2D(tG,w.yx/.83+.4).rgb,vec3(.33)); vec3 soil=texture2D(tD,w/2.6).rgb;
vec3 gc=col*(.16+2.1*g1+1.5*g2)*mix(vec3(.86,.92,.8),vec3(1.22,1.1,.9),f1.r); gc=mix(gc,soil*vec3(.52,.42,.30),smoothstep(.60,.78,f1.g*.6+c.g*.45)*.7);
vec3 hc=col*(.84+.2*f1.g)*(.8+.4*f2.b); float cr=abs(texture2D(nz,w*.055).r-.5)+f1.b*.012; hc*=1.-.5*(1.-smoothstep(.006,.016,cr)); hc=mix(hc,hc*.55,smoothstep(.66,.8,c.b+f1.a*.15)*.3);
`}
col=mix(col,mix(hc,gc,gm),k1); }
col*=mix(1.,.8+.4*e.g,nearK);
float shd=0.; if(r<3690.) shd=texture2D(sC,w/7400.+.5).r; else if(tl<755.) shd=texture2D(sT,tw/1520.+.5).r; else if(ck2>0.) shd=texture2D(sO,w/26400.+.5).r; col*=mix(vec3(1.),vec3(.40,.46,.58),shd);
diffuseColor.rgb=mix(col*1.2,ccol,cK); } else if(farK<1.) diffuseColor.rgb=ccol;
diffuseColor.rgb=mix(diffuseColor.rgb,fcol,farK);${cheap ? ' gLift=diffuseColor.rgb*vec3(.13,.14,.16);' : ''}`)
      .replace('#include <normal_fragment_maps>', `{ float nk=1.-smoothstep(${LITE ? '90.,420.' : cheap ? '120.,800.' : '150.,1400.'},length(vW-cameraPosition)); if(nk>0.){ vec3 n1=texture2D(tN,vW.xz/13.).xyz*2.-1.,n2=texture2D(tN,vW.xz/71.+.37).xyz*2.-1.; vec2 nn=(n1.xy*.8+n2.xy*1.1)*mix(1.,.2,gPave)*nk; float nd=length(vW-cameraPosition); if(nd<70.){ vec2 n3=texture2D(tN,vW.xz/1.9).xy*2.-1.; nn+=n3*.75*(1.-smoothstep(20.,70.,nd)); } vec3 wn=normalize(vN2+vec3(nn.x,0.,-nn.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); } }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gLift;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(uB>.5) gl_FragColor=vec4(sqrt(clamp(diffuseColor.rgb,0.,1.)),uB>1.5?gPave:1.);');
  };
  const t = new THREE.Group(), n = WORLD.n, K = 10, c = n / K; // قطع تشترك في نفس الرؤوس، وكل قطعة تختفي إذا كانت خارج النظر
  for (let J = 0; J < K; J++) for (let I = 0; I < K; I++) { const ix = new Uint32Array(c * c * 6), b = new THREE.Box3(); let k = 0; for (let j = J * c; j < (J + 1) * c; j++) for (let i = I * c; i < (I + 1) * c; i++) { const a = j * (n + 1) + i, d = a + n + 1; ix.set([a, d, a + 1, d, d + 1, a + 1], k); k += 6; } const s = new THREE.BufferGeometry(); for (const q in g.attributes) s.setAttribute(q, g.attributes[q]); s.setIndex(new THREE.BufferAttribute(ix, 1)); for (let i = 0; i < ix.length; i++) b.expandByPoint(t0.fromBufferAttribute(p, ix[i])); s.boundingBox = b; s.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(s, m); o.receiveShadow = true; t.add(o); }
  t.bake = (R, n) => { // صورة علوية للأرض تُحسب مرة عند التحميل وتُستخدم للمسافات البعيدة
    const h = WORLD.size / 2, rt = new THREE.WebGLRenderTarget(n, n, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true }), c = new THREE.OrthographicCamera(-h, h, h, -h, 10, 20000), S = new THREE.Scene(), p = t.parent; rt.texture.anisotropy = 8;
    c.position.set(0, 9000, 0); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); S.add(t); U.uB.value = 1; U.tB.value = null; const o = R.getRenderTarget(); R.setRenderTarget(rt); R.render(S, c); R.setRenderTarget(o); U.tB.value = rt.texture; U.uB.value = 0; p?.add(t); };
  // الخريطة القريبة: نسختين تتبادلان، والجديدة تنرسم شرائح على عدة إطارات حتى ما يحس فيها أحد
  const cs = LITE ? 1024 : 2048, ch = LITE ? 800 : cheap ? 1000 : 1400, CN = LITE ? 10 : 16; let rt = null, S2, cc, ci = 0, job = null, cx = 1e9, cz = 1e9;
  WORLD.clip = (R, p, v, near, all) => {
    U.uF.value = near; if (!rt) { rt = [0, 1].map(() => { const r = new THREE.WebGLRenderTarget(cs, cs, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true }); r.texture.anisotropy = LITE ? 4 : 8; return r; }); S2 = new THREE.Scene(); for (const o of t.children) S2.add(new THREE.Mesh(o.geometry, m)); cc = new THREE.OrthographicCamera(-ch, ch, ch, -ch, 10, 20000); cc.up.set(0, 0, -1); }
    const lx = v ? clamp(v.x * 1.1, -ch * .2, ch * .2) : 0, lz = v ? clamp(v.z * 1.1, -ch * .2, ch * .2) : 0; if (!job && (WORLD.cd || Math.max(Math.abs(p.x + lx - cx), Math.abs(p.z + lz - cz)) > ch * .17)) { WORLD.cd = 0; job = { x: p.x + lx, z: p.z + lz, k: 0 }; } if (!job) return;
    const g = rt[1 - ci], o = R.getRenderTarget(), au = R.shadowMap.autoUpdate, b = U.uB.value, ta = U.tA.value; R.shadowMap.autoUpdate = false; U.uB.value = 2; U.tA.value = null; cc.position.set(job.x, 9000, job.z); cc.lookAt(job.x, 0, job.z); cc.updateMatrixWorld(); g.scissorTest = true; const h = Math.ceil(cs / CN);
    do { g.scissor.set(0, job.k * h, cs, h); g.texture.generateMipmaps = ++job.k >= CN; R.setRenderTarget(g); R.render(S2, cc); } while (all && job.k < CN); R.setRenderTarget(o); R.shadowMap.autoUpdate = au; U.uB.value = b; U.tA.value = ta;
    if (job.k >= CN) { ci = 1 - ci; cx = job.x; cz = job.z; job = null; U.tA.value = g.texture; U.uA.value.set(cx, cz, ch, 1); }
  }; return t;
}

function waterMesh() {
  const g = new THREE.PlaneGeometry(90000, 90000); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0x15475a, roughness: .24, metalness: .25, envMapIntensity: 1.1 });
  m.onBeforeCompile = s => {
    s.uniforms.nz = { value: NOISE }; s.uniforms.uT = uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D nz; uniform float uT;')
      .replace('#include <normal_fragment_maps>', `
vec2 u=vW.xz; vec2 n1=texture2D(nz,u*.006+uT*.004).rg-.5, n2=texture2D(nz,u*.03-uT*.012).ba-.5;
float fk=1.-smoothstep(500.,6000.,length(vW-cameraPosition));
vec3 wn=normalize(vec3((n1.x+n2.x)*.15*fk,1.,(n1.y+n2.y)*.15*fk)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`);
  };
  return new THREE.Mesh(g, m);
}

function normalFrom(cv, k) { // خريطة ارتفاع => خريطة ميول
  const w = cv.width, h = cv.height, s = cv.getContext('2d').getImageData(0, 0, w, h).data, o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'), im = x.createImageData(w, h), d = im.data, at = (a, b) => s[(((b + h) % h) * w + (a + w) % w) * 4];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = (at(i - 1, j) - at(i + 1, j)) / 255 * k, dy = (at(i, j + 1) - at(i, j - 1)) / 255 * k, l = 1 / Math.hypot(dx, dy, 1), p = (j * w + i) * 4; d[p] = (dx * l * .5 + .5) * 255; d[p + 1] = (dy * l * .5 + .5) * 255; d[p + 2] = (l * .5 + .5) * 255; d[p + 3] = 255; }
  x.putImageData(im, 0, 0); return o;
}
let LITE = false;
const BLD = new Map(); // تصادم المباني حسب المربع
function hitBuilding(x, y, z, pad) {
  const B = WORLD.block, a = BLD.get(Math.floor(x / B) + ',' + Math.floor(z / B)); if (!a) return false;
  for (const b of a) if (y < b.top + pad && Math.abs(x - b.x) < b.w + pad && Math.abs(z - b.z) < b.d + pad) return b;
  return false;
}
function buildingTop(x, z, pad) {
  const B = WORLD.block, a = BLD.get(Math.floor(x / B) + ',' + Math.floor(z / B)); let t = 0; if (a) for (const b of a) if (Math.abs(x - b.x) < b.w + pad && Math.abs(z - b.z) < b.d + pad) t = Math.max(t, b.top); return t;
}
function buildBase(scene) {
  const g = new THREE.Group(), b = WORLD.base, conc = new THREE.MeshStandardMaterial({ color: 0x8d8b83, roughness: .95 }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 1 });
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
  return canvasTex(512, 512, (c, w) => {
    const im = c.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const u = x / w - .5, v = y / w - .5, r = Math.hypot(u, v) * 2, n = fbm(x / 62 + 3, y / 62 + 8, 6);
      const a = clamp((1 - r) * 1.5 - (1 - n) * .95 + .12, 0, 1) * sstep(1, .72, r), i = (y * w + x) * 4;
      const n2 = fbm(x / 62 + 2.75, y / 62 + 7.7, 6), l = clamp(.55 + (n - n2) * 2.4 + (n - .5) * .5, 0, 1);
      im.data[i] = l * 255; im.data[i + 1] = n * 255; im.data[i + 2] = 0; im.data[i + 3] = a * 255;
    }
    c.putImageData(im, 0, 0);
  });
}
let PUFF;
function clouds(n) {
  const src = [], R = rng(99); for (let i = 0; i < n; i++) { const x = (R() - .5) * 34000, z = (R() - .5) * 34000, y = 2300 + R() * 900, s = 260 + R() * 420; for (let k = 0; k < 7; k++) src.push([x + (R() - .5) * s * 4, y + R() * s * .45, z + (R() - .5) * s * 3, s * (.6 + R() * .7)]); }
  const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(src.flat());
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = src.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: PUFF } },
    vertexShader: `attribute vec4 iA; varying vec2 vU; varying vec3 vFogW; ${BB_VERT} void main(){ vU=position.xy*.5+.5; gl_Position=projectionMatrix*bb(iA.xyz,position.xy*vec2(1.3,.8),iA.w,sin(iA.x)*.3); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec3 vFogW; ${SKY_GLSL}${FOG_FN}
void main(){ vec4 t=texture2D(map,vU); float d=length(vFogW); float s=max(dot(vFogW/d,SUND),0.);
vec3 c=mix(vec3(.50,.55,.63),vec3(1.12,1.1,1.06),clamp(t.r*.75+vU.y*.45,0.,1.)); c+=vec3(.6,.55,.45)*pow(s,8.)*(1.1-t.a);
c=mix(c,hazeCol(vFogW/d),fogAmt(vFogW)); gl_FragColor=vec4(c,t.a*.62*smoothstep(60.,700.,d));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; return o;
}
function skyDome() { // سماء نهارية محسوبة: تدرج أزرق، شمس، وغيوم بعيدة
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { nz: { value: NOISE }, uT: uTime },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D nz; uniform float uT; ${SKY_GLSL}
float cl(vec2 p){ return texture2D(nz,p*.022+uT*.0004).r*.62+texture2D(nz,p*.075-uT*.0003).g*.26+texture2D(nz,p*.24).b*.12; }
void main(){ vec3 v=normalize(d); float s=max(dot(v,SUND),0.),y=max(v.y,0.);
vec3 c=mix(vec3(.23,.42,.72),vec3(.055,.155,.43),pow(y,.55)); c+=vec3(.9,.8,.62)*(pow(s,6.)*.10+pow(s,90.)*.35);
vec2 p=v.xz/(y+.1); float n=cl(p), k=smoothstep(.52,.74,n)*smoothstep(.03,.22,y), l=clamp(.72+(n-cl(p+normalize(SUND.xz)*.55))*2.6,0.,1.); c=mix(c,mix(vec3(.46,.51,.60),vec3(1.06,1.04,1.),l)+vec3(.5,.45,.36)*pow(s,12.),k*.88);
c+=vec3(30.,27.,22.)*smoothstep(.99985,.99993,s); c=mix(c,hazeCol(v),clamp(exp(-y*9.)*1.08,0.,1.)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
function buildWorld(scene, renderer, q) {
  buildHeights(); NOISE = noiseTexture(); PUFF = puffTexture();
  scene.fog = new THREE.FogExp2(0x888888, .0001);
  const sky = skyDome(); { const s = new THREE.Scene(); s.add(sky); const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0, .1, 100).texture; }
  const ter = terrainMesh(!q.fx); scene.add(sky, ter, waterMesh()); sky.renderOrder = 60; for (const o of ter.children) o.renderOrder = 20; // الأجسام أول، ثم الأرض، ثم السماء: ما ينرسم شي مغطى 
  buildCity(scene, q); TOWN.build(scene, q); CITY.init(scene, renderer, q); ter.bake(renderer, Math.min(LITE ? 2048 : 4096, renderer.capabilities.maxTextureSize));
  scene.add(clouds(q.fx ? 46 : 18));
  buildBase(scene);
  const sun = new THREE.DirectionalLight(0xfff0dc, 4.1); sun.position.copy(SUN).multiplyScalar(60); scene.add(sun, sun.target, new THREE.HemisphereLight(0xb9d2f5, 0x86826f, 1.55));
  return { sun };
}
