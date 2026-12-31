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

const WORLD = { size: 36000, n: 300, limit: 15500, block: 140, cityR: 3300, town: { x: -7400, z: 5200, y: 40 }, base: { x: 0, z: 9500, y: 20, half: 1450 } };
const SUN = new V3(-.5, .235, -.82).normalize();

// لون السماء والضباب مشترك بين كل المواد حتى يذوب الأفق طبيعيا
const SKY_GLSL = `
const vec3 SUND=vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)});
vec3 hazeCol(vec3 d){
  float s=max(dot(normalize(vec3(d.x,0.08,d.z)),normalize(vec3(SUND.x,0.08,SUND.z))),0.);
  return mix(vec3(.25,.25,.28),vec3(.66,.42,.27),pow(s,3.)*.75)+vec3(.55,.25,.08)*pow(s,18.);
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
  h = lerp(b.y, h, k); { const T = WORLD.town; h = lerp(T.y, h, sstep(1400, 2700, Math.hypot(x - T.x, z - T.z))); }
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
const TEX = {};
function loadTextures(cb) {
  const L = new THREE.TextureLoader(), names = ['sky', 'dirt', 'grass', 'rock', 'rock_n']; let n = 0;
  return Promise.all(names.map(k => new Promise((ok, no) => L.load('tex/' + k + '.jpg', t => { t.wrapS = THREE.RepeatWrapping; t.wrapT = k == 'sky' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (k != 'rock_n') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = k == 'sky' ? 1 : 8; if (k == 'sky') { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } TEX[k] = t; cb(++n / names.length); ok(); }, undefined, no))));
}
const uTime = { value: 0 };

const t0 = new THREE.Vector3();
function terrainMesh(cheap) {
  const g = new THREE.PlaneGeometry(WORLD.size, WORLD.size, WORLD.n, WORLD.n); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H[i]);
  g.computeVertexNormals();
  const m = cheap ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: .96, metalness: 0, envMapIntensity: .35 }), U = { tB: { value: null }, uB: { value: 1 } }, TW = WORLD.town;
  m.onBeforeCompile = s => {
    s.uniforms.tB = U.tB; s.uniforms.uB = U.uB; s.uniforms.nz = { value: NOISE }; s.uniforms.uT = uTime; s.uniforms.sC = { value: CITY.rt('c').texture }; s.uniforms.sT = { value: CITY.rt('t').texture }; s.uniforms.tD = { value: TEX.dirt }; s.uniforms.tG = { value: TEX.grass }; s.uniforms.tR = { value: TEX.rock }; s.uniforms.tN = { value: TEX.rock_n };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vN2; uniform sampler2D nz,tD,tG,tR,tN,tB,sC,sT; uniform float uT,uB; vec3 ember; float gPave;
vec3 ph(sampler2D t,vec2 w,float k){ ${LITE ? 'return mix(texture2D(t,w/19.).rgb,texture2D(t,w.yx/370.+.11).rgb,1.-k);' : ''} return mix(texture2D(t,w/13.).rgb,texture2D(t,w/71.+.37).rgb,.5)*k+texture2D(t,w.yx/370.+.11).rgb*(1.-k); }
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float box(vec2 p,vec2 b,float e){vec2 d=abs(p)-b;return 1.-smoothstep(-e,e,max(d.x,d.y));}`)
      .replace('#include <color_fragment>', `
vec2 w=vW.xz; float r=length(w); ember=vec3(0.); gPave=0.; vec2 tw=w-vec2(${TW.x}.,${TW.z}.); float tl=length(tw);
float dst=uB>.5?1250.:length(vW-cameraPosition), farK=uB>.5?0.:smoothstep(${cheap ? '450.,750.' : '1100.,1500.'},dst); vec3 fcol=vec3(0.);
if(farK>0.){ fcol=texture2D(tB,vec2(w.x,-w.y)/${WORLD.size}.+.5).rgb; fcol*=fcol; fcol*=.62+1.5*dot(texture2D(tD,w/97.).rgb,vec3(.33)); }
if(farK<1.){
vec4 a=texture2D(nz,w*.00021),b=texture2D(nz,w*.0023),c=texture2D(nz,w*.021),e=texture2D(nz,w*.16);
float nearK=1.-smoothstep(300.,2600.,dst);
float slope=1.-normalize(vN2).y; float gz=1.-smoothstep(2000.,2900.,tl+(a.r-.5)*900.);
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
// أرض محروقة
if(gz>0.){ // وادي أخضر: عشب بتدرجات، حقول محروثة، شوارع وساحة
vec3 pg2=texture2D(tG,w/9.).rgb*.55+texture2D(tG,w.yx/43.+.2).rgb*.45; float gl=dot(pg2,vec3(.33));
vec3 lush=mix(vec3(.05,.15,.022),vec3(.145,.31,.05),clamp(b.g*.9+c.r*.5-.2,0.,1.))*(.35+2.3*gl); lush=mix(lush,vec3(.36,.31,.13)*(.4+1.7*gl),smoothstep(.62,.85,b.r+c.b*.18)*.45);
lush*=mix(1.,.62+.76*e.g,nearK); lush=mix(lush,vec3(.03,.075,.018)*(.7+c.g),smoothstep(.6,.72,b.b+c.a*.16)*step(700.,tl)*.85);
vec2 fq=mat2(.94,.34,-.34,.94)*tw; vec2 fi=floor(fq/vec2(210.,150.)); vec2 ff=fract(fq/vec2(210.,150.)); float fz=h21(fi+3.7); float edge=min(min(ff.x,1.-ff.x)*210.,min(ff.y,1.-ff.y)*150.);
if(fz>.42&&tl>760.){ float rows=.5+.5*sin((fz>.7?fq.x:fq.y)*1.35); vec3 crop=fz>.86?vec3(.44,.34,.10):fz>.7?vec3(.10,.20,.03):fz>.56?vec3(.20,.12,.065):vec3(.17,.27,.05); crop*=(.5+1.5*gl)*mix(1.,.62+.6*rows,1.-smoothstep(250.,1100.,dst)); lush=mix(vec3(.05,.085,.022),mix(lush,crop,.88),smoothstep(3.,8.,edge)); }
vec2 rd=abs(fract(tw/110.)-.5)*110.; float mx=max(rd.x,rd.y), inT=1.-smoothstep(632.,642.,tl); float hw=(1.-step(8.,abs(tw.x)))*(1.-step(2100.,abs(tw.y)));
float rdK=max(smoothstep(49.4,49.8,mx)*inT,smoothstep(8.,7.6,abs(tw.x))*hw), walk=smoothstep(46.2,46.5,mx)*inT;
vec3 as2=vec3(.075,.076,.08)*(.75+.8*c.r)*(.7+.9*e.g*nearK+.15); float dash=smoothstep(54.75,54.82,mx)*step(.5,fract((rd.x>rd.y?tw.y:tw.x)/8.)); as2=mix(as2,vec3(.62,.6,.54),dash*nearK*.85*inT);
vec3 yard=mix(lush,vec3(.34,.27,.19)*(.5+1.5*gl),smoothstep(.5,.72,c.g+b.r*.3-.06)*.75); lush=mix(lush,yard,inT); lush=mix(lush,vec3(.40,.37,.33)*(.8+.4*e.r),walk); lush=mix(lush,as2,rdK);
vec2 pz=abs(tw-55.); float pl=1.-step(44.,max(pz.x,pz.y)); vec2 tl2=abs(fract(tw/3.)-.5); float ck=mod(floor(tw.x/3.)+floor(tw.y/3.),2.), rg=smoothstep(.7,0.,abs(length(tw-55.)-22.)); lush=mix(lush,mix(vec3(.50,.44,.36),vec3(.36,.29,.23),ck*.55+rg*.45)*(.8+.35*e.g)*(1.-.4*smoothstep(.47,.49,max(tl2.x,tl2.y))*nearK),pl);
col=mix(col,lush,gz*(1.-smoothstep(.12,.3,slope))); }
float burn=smoothstep(.52,.68,a.b+b.r*.22-.06)*(1.-gz);
float cityK=1.-smoothstep(3100.,3900.,r+b.r*500.);
burn=max(burn*.85,cityK*smoothstep(.45,.75,b.g)*.7);
col=mix(col,vec3(.022,.02,.019),burn*.86);
// حطام المدينة والشوارع
vec3 rub=vec3(dot(pr,vec3(.4,.4,.2)))*mix(vec3(.62,.6,.58),vec3(1.35,1.27,1.18),c.g*.7+e.r*.3*nearK);
rub=mix(rub,vec3(.03),burn*.6);
col=mix(col,rub,cityK);
vec2 g=abs(fract(w/140.)-.5)*140.; float road=smoothstep(59.,61.,max(g.x,g.y))*cityK;
vec3 asph=mix(vec3(.05),vec3(.085),c.b)*(.6+3.2*dot(pr,vec3(.33)));
float mid=smoothstep(69.3,69.6,max(g.x,g.y))*step(.5,fract((g.x>g.y?w.y:w.x)/14.));
asph=mix(asph,vec3(.35),mid*.6*nearK);
asph=mix(asph,rub,smoothstep(.5,.62,c.r+b.a*.3-.12));
col=mix(col,asph,road);
// حفر القصف
for(int k=0;k<2;k++){ float cs=k==0?95.:310.; vec2 q=w/cs+float(k)*7.3; vec2 id=floor(q); float hh=h21(id+float(k)*3.1);
 vec2 cp=(fract(q)-.5-(vec2(h21(id+1.7),h21(id+9.2))-.5)*.5)*cs; float rad=(k==0?9.:24.)*(.5+hh); float dd=length(cp)+c.a*4.;
 float on=step(k==0?.55:.45,hh)*(1.-smoothstep(9000.,12500.,r))*(1.-gz);
 col=mix(col,vec3(.018,.016,.015),on*(1.-smoothstep(rad*.3,rad*1.5,dd))*.9);
 col=mix(col,vec3(.22,.18,.14),on*smoothstep(rad*.75,rad*.95,dd)*(1.-smoothstep(rad*.95,rad*1.25,dd))*.35);
}
// جمر مشتعل
float em=smoothstep(.70,.86,c.g+b.b*.3-.08)*burn*smoothstep(.50,.62,b.r);
em*=1.-gz; em*=.55+.45*sin(uT*3.+w.x*.07+c.r*20.);
ember=vec3(1.,.2,.02)*em*em*c.a*1.1*(1.-smoothstep(150.,900.,dst));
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
col=mix(col,conc,pave); ember*=1.-pave;
gPave=pave;
col*=mix(1.,.8+.4*e.g,nearK);
float shd=0.; if(r<3690.) shd=texture2D(sC,w/7400.+.5).r; else if(tl<755.) shd=texture2D(sT,tw/1520.+.5).r; col*=mix(vec3(1.),vec3(.42,.47,.58),shd);
diffuseColor.rgb=col*1.2; }
diffuseColor.rgb=mix(diffuseColor.rgb,fcol,farK);${cheap ? ' ember+=diffuseColor.rgb*vec3(.16,.155,.17);' : ''}`)
      .replace('#include <normal_fragment_maps>', `{ float nk=1.-smoothstep(150.,1400.,length(vW-cameraPosition)); if(nk>0.){ vec3 n1=texture2D(tN,vW.xz/13.).xyz*2.-1.,n2=texture2D(tN,vW.xz/71.+.37).xyz*2.-1.; vec2 nn=(n1.xy*.8+n2.xy*1.1)*mix(1.,.2,gPave)*nk; vec3 wn=normalize(vN2+vec3(nn.x,0.,-nn.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); } }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=ember;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(uB>.5) gl_FragColor=vec4(sqrt(clamp(diffuseColor.rgb,0.,1.)),1.);');
  };
  const t = new THREE.Group(), n = WORLD.n, K = 10, c = n / K; // قطع تشترك في نفس الرؤوس، وكل قطعة تختفي إذا كانت خارج النظر
  for (let J = 0; J < K; J++) for (let I = 0; I < K; I++) { const ix = new Uint32Array(c * c * 6), b = new THREE.Box3(); let k = 0; for (let j = J * c; j < (J + 1) * c; j++) for (let i = I * c; i < (I + 1) * c; i++) { const a = j * (n + 1) + i, d = a + n + 1; ix.set([a, d, a + 1, d, d + 1, a + 1], k); k += 6; } const s = new THREE.BufferGeometry(); for (const q in g.attributes) s.setAttribute(q, g.attributes[q]); s.setIndex(new THREE.BufferAttribute(ix, 1)); for (let i = 0; i < ix.length; i++) b.expandByPoint(t0.fromBufferAttribute(p, ix[i])); s.boundingBox = b; s.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(s, m); o.receiveShadow = true; t.add(o); }
  t.bake = (R, n) => { // صورة علوية للأرض تُحسب مرة عند التحميل وتُستخدم للمسافات البعيدة
    const h = WORLD.size / 2, rt = new THREE.WebGLRenderTarget(n, n, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true }), c = new THREE.OrthographicCamera(-h, h, h, -h, 10, 20000), S = new THREE.Scene(), p = t.parent; rt.texture.anisotropy = 8;
    c.position.set(0, 9000, 0); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); S.add(t); U.uB.value = 1; U.tB.value = null; const o = R.getRenderTarget(); R.setRenderTarget(rt); R.render(S, c); R.setRenderTarget(o); U.tB.value = rt.texture; U.uB.value = 0; p?.add(t); }; return t;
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

function facadeSet() { // لون + عمق + توهج من نفس المخطط
  const N = 1024, n = 8, u = N / n, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, cc = mk(), hc = mk(), ec = mk(), c = cc.getContext('2d'), h = hc.getContext('2d'), e = ec.getContext('2d'), R = rng(77);
  c.filter = 'grayscale(.82) brightness(1.25) contrast(.9)'; c.drawImage(TEX.rock.image, 0, 0, N, N); c.filter = 'none'; c.globalAlpha = .45; c.fillStyle = '#9a9082'; c.fillRect(0, 0, N, N); c.globalAlpha = 1;
  h.fillStyle = '#b0b0b0'; h.fillRect(0, 0, N, N); h.globalAlpha = .35; h.filter = 'grayscale(1)'; h.drawImage(TEX.rock.image, 0, 0, N, N); h.filter = 'none'; h.globalAlpha = 1; e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  for (let j = 0; j < n; j++) {
    const y0 = j * u; h.fillStyle = '#e4e4e4'; h.fillRect(0, y0, N, 13); c.fillStyle = 'rgba(255,245,230,.10)'; c.fillRect(0, y0, N, 12); c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, y0 + 13, N, 5);
    for (let i = 0; i < n; i++) {
      const x0 = i * u, q = R(), q2 = R(), x = x0 + 24, y = y0 + 34, w = u - 48, H = u - 58;
      if (i % 2 == 0) { h.fillStyle = '#d2d2d2'; h.fillRect(x0 - 6, y0, 12, u); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x0 + 6, y0, 4, u); }
      const poly = new Path2D(); if (q < .22) { const k = 9; for (let a = 0; a < k; a++) { const t = a / k * 6.283, rr = .62 + R() * .5; poly.lineTo(x + w / 2 + Math.cos(t) * w * .72 * rr, y + H / 2 + Math.sin(t) * H * .78 * rr); } poly.closePath(); } else poly.rect(x, y, w, H);
      const g = c.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, '#040404'); g.addColorStop(1, '#1b1815'); c.fillStyle = g; c.fill(poly); h.fillStyle = '#080808'; h.fill(poly);
      c.save(); c.clip(poly); // عمق الغرفة
      c.fillStyle = 'rgba(120,108,95,.28)'; c.fillRect(x - 20, y + H - 9, w + 40, 9); c.fillStyle = 'rgba(80,72,64,.25)'; c.fillRect(x + w - 8, y, 8, H); if (q2 > .6) { c.fillStyle = 'rgba(150,135,118,.22)'; c.fillRect(x + R() * w * .5, y + H * .55, w * .4, H * .45); }
      if (q > .62) { c.fillStyle = `rgba(${70 + R() * 40},${88 + R() * 35},${100 + R() * 30},.5)`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * R(), y); c.lineTo(x + w * R() * .6, y + H * R()); c.lineTo(x, y + H); c.fill(); }
      c.restore(); if (q > .22) { c.strokeStyle = q > .6 ? '#5d5851' : '#2b2825'; c.lineWidth = 3; c.strokeRect(x, y, w, H); if (q > .5) { c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + H); c.stroke(); } c.fillStyle = 'rgba(230,218,200,.35)'; c.fillRect(x - 5, y + H, w + 10, 5); h.fillStyle = '#efefef'; h.fillRect(x - 5, y + H, w + 10, 6); }
      if (q < .45) { const s = c.createLinearGradient(0, y - 60, 0, y + 6); s.addColorStop(0, 'rgba(6,5,5,0)'); s.addColorStop(1, 'rgba(6,5,5,.8)'); c.fillStyle = s; c.beginPath(); c.moveTo(x - 2, y + 6); c.quadraticCurveTo(x - 12, y - 30, x + w * .25, y - 62); c.lineTo(x + w * .8, y - 55); c.quadraticCurveTo(x + w + 12, y - 28, x + w + 2, y + 6); c.fill(); }
      if (q > .985) { e.save(); e.clip(poly); const s = e.createRadialGradient(x + w / 2, y + H, 3, x + w / 2, y + H * .8, H * .9); s.addColorStop(0, '#ff9a3c'); s.addColorStop(.45, '#a8340a'); s.addColorStop(1, '#0a0200'); e.fillStyle = s; e.fillRect(x, y, w, H); e.restore(); }
    }
  }
  for (let i = 0; i < 90; i++) { const x = R() * N, y = R() * N, a = R() * 6.28, l = 20 + R() * 90; c.strokeStyle = 'rgba(15,12,10,.35)'; c.lineWidth = .8 + R(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l * .5 + R() * 12, y + Math.sin(a) * l * .5); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l + R() * 14); c.stroke(); }
  for (let i = 0; i < 170; i++) { const x = R() * N, y = R() * N, k = 2 + R() * 6; c.fillStyle = 'rgba(20,17,15,.6)'; c.beginPath(); c.arc(x, y, k, 0, 7); c.fill(); h.fillStyle = '#555'; h.beginPath(); h.arc(x, y, k, 0, 7); h.fill(); }
  const T = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: T(cc, 1), emis: T(ec, 1), nor: T(normalFrom(hc, 2.4)) };
}
function normalFrom(cv, k) { // خريطة ارتفاع => خريطة ميول
  const w = cv.width, h = cv.height, s = cv.getContext('2d').getImageData(0, 0, w, h).data, o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'), im = x.createImageData(w, h), d = im.data, at = (a, b) => s[(((b + h) % h) * w + (a + w) % w) * 4];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = (at(i - 1, j) - at(i + 1, j)) / 255 * k, dy = (at(i, j + 1) - at(i, j - 1)) / 255 * k, l = 1 / Math.hypot(dx, dy, 1), p = (j * w + i) * 4; d[p] = (dx * l * .5 + .5) * 255; d[p + 1] = (dy * l * .5 + .5) * 255; d[p + 2] = (l * .5 + .5) * 255; d[p + 3] = 255; }
  x.putImageData(im, 0, 0); return o;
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
      quad([p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], yq, q[1]], [p[0], yp, p[1]], nn, [u0 / T, u1 / T, u1 / T, u0 / T], [lo / T, lo / T, yq / T, yp / T], [dt * 1.25, dt * 1.25, dt * .95, dt * .8]); };
    wall(at(i, j - 1), [x1, z0], [x0, z0], b, a, [0, 0, -1], x1, x0); wall(at(i, j + 1), [x0, z1], [x1, z1], e, c, [0, 0, 1], x0, x1);
    wall(at(i - 1, j), [x0, z0], [x0, z1], a, e, [-1, 0, 0], z0, z1); wall(at(i + 1, j), [x1, z1], [x1, z0], c, b, [1, 0, 0], z1, z0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.userData = { h: hs.reduce((a, b) => a + b) / hs.length, top: Math.max(...hs), w, d }; return g;
}
const RUB = []; function cullRubble(p, d) { for (const m of RUB) m.visible = m.cc.distanceTo(p) - m.cr < d; }
let LITE = false;
const BLD = new Map(); // تصادم المباني حسب المربع
function buildCity(scene, q) {
  const kinds = [ruinGeo(1, 44, 38, 150, .75, 4), ruinGeo(2, 36, 40, 105, .8, 4), ruinGeo(3, 46, 44, 64, .85, 3), ruinGeo(4, 40, 48, 42, .7, 3), ruinGeo(5, 50, 42, 26, .9, 3), ruinGeo(6, 48, 50, 13, .9, 4), ruinGeo(7, 34, 34, 190, .5, 4)];
  const fs = facadeSet(), mat = new THREE.MeshStandardMaterial({ map: fs.map, normalMap: fs.nor, normalScale: new THREE.Vector2(1.1, 1.1), emissiveMap: fs.emis, emissive: 0xffffff, emissiveIntensity: 2.2, vertexColors: true, roughness: .9, envMapIntensity: .9, side: THREE.DoubleSide }), piles = [];
  const sec = {}, fires = [], B = WORLD.block, m = Math.ceil(WORLD.cityR / B) + 1, R = rng(4242);
  for (let i = -m; i < m; i++) for (let j = -m; j < m; j++) {
    const bx = (i + .5) * B, bz = (j + .5) * B, r = Math.hypot(bx, bz), arr = [];
    if (r > WORLD.cityR) continue;
    for (let k = 0; k < 4; k++) {
      const x = bx + (k & 1 ? 29 : -29), z = bz + (k & 2 ? 29 : -29), a = R(), b = R(), c = R(), dd = R(), f = R();
      if (Math.abs(z - riverZ(x)) < 380 || a > lerp(.93, .5, r / WORLD.cityR)) continue;
      const t = r / WORLD.cityR, core = 1 - t;
      let g = b < core * .10 ? 6 : b < core * .33 ? 0 : b < core * .62 ? 1 : c < .3 ? 2 : c < .58 ? 3 : c < .8 ? 4 : 5;
      const id = CITY.N++; if (!q.city && a > .6) continue; // الرقم قبل التخفيف حتى يتطابق بين الجوالات
      const s = .8 + dd * .32, sy = .75 + f * .5, y = groundY(x, z) - 1, key = g + '|' + Math.floor((i + m) / m * 2) + '|' + Math.floor((j + m) / m * 2);
      const G = kinds[g].userData, o = { id, x, z, w: G.w * s / 2, d: G.d * s / 2, y, h: (G.h * .6 + G.top * .4) * sy, m: [x, y, z, s, sy, Math.floor(c * 4) % 2 * Math.PI] };
      (sec[key] ||= []).push([x, y, z, s, sy, o.m[5], .72 + dd * .5, o]); arr.push(o); CITY.add(o);
      piles.push([x + (c - .5) * 34, z + (dd - .5) * 34, 11 + f * 15, a * 60]); if (dd > .5) piles.push([x + (b - .5) * 58, z + (f - .5) * 58, 5 + c * 9, b * 60]);
      if (f < .075) fires.push([x, y + G.h * sy * (.5 + c * .5), z, 14 + G.w * .4 * (1 + dd)]);
    }
    if (arr.length) BLD.set(i + ',' + j, arr);
  }
  const M = new THREE.Matrix4(), Q = new Q4(), up = new V3(0, 1, 0), C = new THREE.Color();
  for (const k in sec) {
    const L = sec[k], im = new THREE.InstancedMesh(kinds[+k.split('|')[0]], mat, L.length);
    L.forEach((b, i) => { b[7].im = im; b[7].i = i; M.compose(new V3(b[0], b[1], b[2]), Q.setFromAxisAngle(up, b[5]), new V3(b[3], b[4], b[3])); im.setMatrixAt(i, M); im.setColorAt(i, C.setRGB(b[6], b[6] * .97, b[6] * .93)); });
    im.computeBoundingSphere(); scene.add(im);
  }
  // أكوام الركام حول المباني
  const pg = new THREE.IcosahedronGeometry(1, q.fx ? 3 : 2), pp = pg.attributes.position, uv = pg.attributes.uv; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), k = .55 + .8 * fbm(x * 2.6 + 9, z * 2.6 + y * 2 + 5, 4) + (noise2(x * 9 + 40, z * 9 + y * 7 + 40) > .62 ? .16 : 0); pp.setXYZ(i, x * k, y * k * .34, z * k); uv.setXY(i, x * 1.1, z * 1.1); } pg.computeVertexNormals();
  const pmat = new THREE.MeshStandardMaterial({ map: TEX.rock, normalMap: TEX.rock_n, color: 0xb9b2a8, roughness: 1, envMapIntensity: .8 }), cells = {}; for (const b of piles) (cells[Math.floor(b[0] / 700) + '|' + Math.floor(b[1] / 700)] ||= []).push(b);
  for (const c of Object.values(cells)) { const pm = new THREE.InstancedMesh(pg, pmat, c.length); c.forEach((b, i) => { M.compose(new V3(b[0], groundY(b[0], b[1]) - .5, b[1]), Q.setFromAxisAngle(up, b[3]), new V3(b[2], b[2], b[2])); pm.setMatrixAt(i, M); }); pm.computeBoundingSphere(); pm.cc = pm.boundingSphere.center; pm.cr = pm.boundingSphere.radius; scene.add(pm); RUB.push(pm); }
  return fires;
}
function hitBuilding(x, y, z, pad) {
  const B = WORLD.block, a = BLD.get(Math.floor(x / B) + ',' + Math.floor(z / B)); if (!a) return false;
  for (const b of a) if (y < b.top + pad && Math.abs(x - b.x) < b.w + pad && Math.abs(z - b.z) < b.d + pad) return b;
  return false;
}
function buildingTop(x, z, pad) {
  const B = WORLD.block, a = BLD.get(Math.floor(x / B) + ',' + Math.floor(z / B)); let t = 0; if (a) for (const b of a) if (Math.abs(x - b.x) < b.w + pad && Math.abs(z - b.z) < b.d + pad) t = Math.max(t, b.top); return t;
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
// أعمدة دخان ونار تتحرك بالكامل على كرت الشاشة
function columns(src, per, fire) {
  const n = src.length * per, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 3), R = rng(fire ? 5 : 6);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  let k = 0; for (const s of src) for (let i = 0; i < per; i++, k++) { a.set([s[0] + (R() - .5) * s[3] * (fire ? 1.3 : .7), s[1], s[2] + (R() - .5) * s[3] * (fire ? 1.3 : .7), s[3]], k * 4); b.set([(i + R() * .5) / per, R(), R()], k * 3); }
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: uTime, map: { value: PUFF }, nz: { value: NOISE } },
    vertexShader: `attribute vec4 iA; attribute vec3 iB; uniform float uT; varying vec2 vU; varying float vL,vA,vS; varying vec3 vFogW; ${BB_VERT}
void main(){ vU=position.xy*.5+.5; float s=iA.w; vec3 c=iA.xyz;
${fire ? `float l=0.; vL=0.; vS=iB.x*7.+iB.y; vA=.75+.25*sin(uT*(5.+iB.y*4.)+iB.x*40.); float z=s*(.45+.65*iB.z); c.y+=z*.8;
if(iB.y>.86){ z=s*3.4; vA=.17+.04*sin(uT*9.+iB.x*50.); vL=2.; c=iA.xyz+vec3(0.,s*.6,0.);} `
      : `float l=fract(iB.x+uT*(.016+.004*iB.y)); vL=l; vS=0.; vA=smoothstep(0.,.05,l)*pow(1.-l,1.3); c.y+=pow(l,.8)*s*26.; c.x+=(l*l*20.+(iB.y-.5)*l*4.)*s; c.z+=((iB.z-.5)*4.*l+l*l*5.)*s; float z=s*(.8+l*7.5);`}
gl_Position=projectionMatrix*bb(c,position.xy,z,${fire ? '(iB.z-.5)*.25-.12' : 'iB.y*6.28+uT*(iB.z-.5)*.12'});
}`,
    fragmentShader: `uniform sampler2D map,nz; uniform float uT; varying vec2 vU; varying float vL,vA,vS; varying vec3 vFogW; ${SKY_GLSL}${FOG_FN}
void main(){ vec4 t=texture2D(map,vU); float near=smoothstep(10.,90.,length(vFogW));
${fire ? `vec3 c; float a; if(vL>1.5){ a=smoothstep(1.,0.,length(vU-.5)*2.); a*=a*vA; c=vec3(.9,.21,.035); }
else { vec2 p=vU-vec2(.5,0.); float n=texture2D(nz,vec2(vU.x*.32+vS,vU.y*.24-uT*.34-vS)).r*.62+texture2D(nz,vec2(vU.x*.8+vS*3.,vU.y*.55-uT*.8)).g*.38;
n=clamp((n-.5)*2.6+.5,0.,1.); p.x+=(n-.5)*.42*vU.y; float w=.52*sqrt(max(0.,1.-vU.y))*smoothstep(-.04,.16,vU.y); float b=1.-smoothstep(w*.25,w+.02,abs(p.x));
float f=clamp(b*1.25-(1.-n)*1.05-vU.y*.75+.22,0.,1.)*smoothstep(0.,.3,b); a=smoothstep(.02,.42,f)*vA; c=mix(vec3(.16,.012,.001),vec3(.62,.085,.004),smoothstep(.05,.5,f)); c=mix(c,vec3(1.25,.36,.03),smoothstep(.5,1.,f)); }
gl_FragColor=vec4(c*a*near*(1.-fogAmt(vFogW)),1.);`
      : `float s=max(dot(normalize(vFogW),SUND),0.); vec3 c=mix(vec3(.012,.011,.011),vec3(.13,.118,.115),t.r*t.r*1.1+vL*.22); c+=vec3(1.,.28,.05)*.35*(1.-smoothstep(0.,.09,vL)); c+=vec3(.5,.22,.08)*pow(s,6.)*(1.-t.a)*.6;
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
  const off = .83 - (Math.atan2(SUN.z, SUN.x) / 6.28318 + .5); // محاذاة غروب الصورة مع شمس اللعبة
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { sk: { value: TEX.sky }, nz: { value: NOISE }, uT: uTime },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform sampler2D sk,nz; uniform float uT; ${SKY_GLSL}
void main(){ vec3 v=normalize(d); float s=max(dot(v,SUND),0.),y=max(v.y,0.);
vec3 c=texture2D(sk,vec2(atan(v.z,v.x)/6.28318+.5+${off.toFixed(4)},asin(y)/1.5708)).rgb;
float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.82)*vec3(1.,.93,.88); c=c*.62+c*pow(l,3.)*2.6; c*=mix(.62,1.,pow(max(dot(normalize(v.xz+1e-5),normalize(SUND.xz)),0.),.7));
vec2 p=v.xz/(y+.12); float n=texture2D(nz,p*.03+uT*.0005).r*.7+texture2D(nz,p*.11+uT*.001).g*.3; c=mix(c,vec3(.10,.09,.095)+hazeCol(v)*.35,smoothstep(.45,.8,n)*.62*smoothstep(.02,.2,y));
c+=vec3(1.5,.62,.2)*pow(s,40.)*.5+vec3(24.,13.,5.)*smoothstep(.99985,.99993,s);
c=mix(c,hazeCol(v),clamp(exp(-y*7.5)*1.12,0.,1.)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
function buildWorld(scene, renderer, q) {
  buildHeights(); NOISE = noiseTexture(); PUFF = puffTexture();
  scene.fog = new THREE.FogExp2(0x888888, .0001);
  const sky = skyDome(); { const s = new THREE.Scene(); s.add(sky); const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0, .1, 100).texture; }
  const ter = terrainMesh(!q.fx); scene.add(sky, ter, waterMesh()); 
  const fires = buildCity(scene, q), R = rng(808); TOWN.build(scene, q); CITY.init(scene, renderer, q); ter.bake(renderer, Math.min(LITE ? 2048 : 4096, renderer.capabilities.maxTextureSize));
  for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = 3600 + R() * 8500, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - WORLD.base.x, (z - WORLD.base.z) * .5) < 1200 || groundY(x, z) < 8 || Math.hypot(x - WORLD.town.x, z - WORLD.town.z) < 2700) { R(); continue; } fires.push([x, groundY(x, z) + 1, z, 14 + R() * 24]); }
  const F = fires.filter((_, i) => q.fx || i % 2 == 0);
  scene.add(columns(F, q.fx ? 10 : LITE ? 4 : 6, true), columns(F.filter((_, i) => i % (q.fx ? 3 : 4) == 0).map((f, i) => [f[0], f[1], f[2], f[3] * (i % 4 ? 1 : 1.9)]), q.fx ? 22 : LITE ? 8 : 13, false), clouds(q.fx ? 46 : 18));
  buildBase(scene);
  const sun = new THREE.DirectionalLight(0xffa565, 4.2); sun.position.copy(SUN).multiplyScalar(60); scene.add(sun, sun.target, new THREE.HemisphereLight(0x9aa3bd, 0x6b5443, 1.9));
  return { sun };
}
