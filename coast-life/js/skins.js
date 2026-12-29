import { THREE } from './util.js';
import { gunMat } from './weapons.js';
// Clothes are real garments in three separate pieces. m: whose; p: price in gold; r: how rare (1 to 3) when it only comes from the central market.
// Everything the gold shop sells. Outfits and gun finishes are shader patterns; wings are painted cloth.
// k: pattern (0 dye, 1 camouflage, 2 neon, 3 metal, 4 night sky, 5 zellige mosaic); c: its three colours.
export const SHOP = {
  head: { n: 'الرأس', items: {
    base: { n: 'الأصلي', p: 0 }, wood: { n: 'قبعة الحطّاب', m: 'wood', p: 300 }, build: { n: 'خوذة البنّاء', m: 'build', p: 350 }, surg: { n: 'قناع الجرّاح', m: 'surg', p: 500 }, hood: { n: 'القلنسوة', m: 'hood', p: 700 },
    pilot: { n: 'قبعة الطيّار', m: 'pilot', r: 1 }, camo: { n: 'خوذة الجندي', m: 'camo', r: 2 }, visor: { n: 'خوذة الواقي', m: 'visor', r: 2 }, blaze: { n: 'خوذة الإنقاذ', m: 'blaze', r: 3 }, fire: { n: 'خوذة اللهب', m: 'fire', r: 3 }, swat: { n: 'قناع الظل', m: 'swat', r: 3 } } },
  top: { n: 'الملابس', items: {
    base: { n: 'الأصلي', p: 0 }, sport: { n: 'قميص رياضي', m: 'sport', p: 200 }, botd: { n: 'سترة رياضية', m: 'botd', p: 250 }, botb: { n: 'جاكيت جينز', m: 'botb', p: 300 }, wood: { n: 'قميص الحطّاب', m: 'wood', p: 350 }, botc: { n: 'جاكيت أسود', m: 'botc', p: 400 }, hood: { n: 'هودي', m: 'hood', p: 450 }, surg: { n: 'زيّ الجرّاح', m: 'surg', p: 500 }, najm: { n: 'سترة ريان', m: 'najm', p: 600 }, jabal: { n: 'صدرية جبل', m: 'jabal', p: 600 },
    build: { n: 'سترة عاكسة', m: 'build', r: 1 }, visor: { n: 'قميص الورشة', m: 'visor', r: 1 }, medic: { n: 'سترة المسعف', m: 'medic', r: 2 }, pilot: { n: 'بدلة الطيّار', m: 'pilot', r: 2 }, suit: { n: 'بدلة رسمية', m: 'suit', r: 2 }, camo: { n: 'درع الجندي', m: 'camo', r: 2 }, blaze: { n: 'سترة الإنقاذ', m: 'blaze', r: 3 }, fire: { n: 'سترة اللهب', m: 'fire', r: 3 }, swat: { n: 'درع الظل', m: 'swat', r: 3 } } },
  pants: { n: 'السراويل', items: {
    base: { n: 'الأصلي', p: 0 }, sport: { n: 'شورت رياضي', m: 'sport', p: 150 }, wood: { n: 'جينز وبوت', m: 'wood', p: 250 }, botb: { n: 'جينز فاتح', m: 'botb', p: 250 }, najm: { n: 'جينز غامق', m: 'najm', p: 250 }, reem: { n: 'سروال كارغو', m: 'reem', p: 300 }, botd: { n: 'سروال رياضي', m: 'botd', p: 300 }, hood: { n: 'سروال أسود', m: 'hood', p: 300 }, surg: { n: 'سروال الجرّاح', m: 'surg', p: 350 },
    build: { n: 'سروال العمل', m: 'build', r: 1 }, visor: { n: 'حزام الأدوات', m: 'visor', r: 1 }, pilot: { n: 'سروال الطيّار', m: 'pilot', r: 1 }, medic: { n: 'سروال المسعف', m: 'medic', r: 2 }, camo: { n: 'سروال الجندي', m: 'camo', r: 2 }, blaze: { n: 'سروال الإنقاذ', m: 'blaze', r: 2 }, fire: { n: 'سروال اللهب', m: 'fire', r: 3 }, swat: { n: 'سروال الظل', m: 'swat', r: 3 } } },
  dance: { n: 'الرقصات', items: {
    base: { n: 'تصفيق', d: 'clap', p: 0 }, cheer: { n: 'تشجيع', d: 'cheer', p: 200 }, laugh: { n: 'ضحكة', d: 'laugh', p: 250 }, champ: { n: 'قبضة الفوز', d: 'champ', p: 350 }, step: { n: 'خطوات', d: 'step', p: 500 }, chill: { n: 'هادئة', d: 'chill', p: 500 },
    glory: { n: 'المجد', d: 'glory', r: 1 }, fun: { n: 'مرحة', d: 'fun', r: 1 }, cool: { n: 'رايقة', d: 'cool', r: 2 }, wave: { n: 'الموجة', d: 'wave', r: 2 }, soul: { n: 'من القلب', d: 'soul', r: 2 }, party: { n: 'الحفلة', d: 'party', r: 3 }, storm: { n: 'العاصفة', d: 'storm', r: 3 }, jump: { n: 'قفزة النصر', d: 'jump', r: 3 } } },
  outfit: { n: 'الألوان', items: {
    base: { n: 'الأصلي', p: 0 }, olive: { n: 'زيتوني', p: 150, k: 0, c: [0x8a9a5c] }, crimson: { n: 'قرمزي', p: 200, k: 0, c: [0xc8483c] }, azure: { n: 'أزرق المحيط', p: 200, k: 0, c: [0x4a86d8] },
    forest: { n: 'تمويه الأطلس', p: 450, k: 1, c: [0x3f5230, 0x7a7a4c, 0x23291c] }, sahara: { n: 'تمويه الصحراء', p: 450, k: 1, c: [0xb8925c, 0x8a6538, 0xd8bd8c] }, snow: { n: 'تمويه الثلج', p: 600, k: 1, c: [0xdfe6ea, 0x9fb0bb, 0x66757f] },
    santa: { n: 'أحمر الشتاء', p: 400, k: 1, c: [0xb5121f, 0xf2efe8, 0x8c0d18] }, neon: { n: 'نيون', p: 1100, k: 2, c: [0x10151c, 0x18e0ff, 0xff2bd0] }, lava: { n: 'حمم', p: 1300, k: 2, c: [0x170d0a, 0xff5a12, 0xffc21a] }, zellige: { n: 'زليج فاس', p: 1600, k: 5, c: [0x0f5fa8, 0xf0eee2, 0x0f8a5a] }, galaxy: { n: 'سماء الليل', p: 2000, k: 4, c: [0x120a34, 0x6a2bd0, 0x1f9be0] }, gold: { n: 'الذهبي', p: 3000, k: 3, c: [0xf2b632] } } },
  gun: { n: 'الأسلحة', items: {
    base: { n: 'الأصلي', p: 0 }, sand: { n: 'رملي', p: 150, k: 0, c: [0xc9a66b] }, red: { n: 'أحمر ناري', p: 250, k: 0, c: [0xc22b1f] }, camo: { n: 'مموّه', p: 400, k: 1, c: [0x46552f, 0x86804f, 0x23281c] },
    candy: { n: 'حلوى الشتاء', p: 400, k: 1, c: [0xc4121f, 0xf4f1ea, 0x12803f] }, ice: { n: 'جليد', p: 800, k: 3, c: [0xa8e4ff] }, neon: { n: 'نيون', p: 1000, k: 2, c: [0x10151c, 0x18e0ff, 0xff2bd0] }, zellige: { n: 'زليج', p: 1400, k: 5, c: [0x0f5fa8, 0xf0eee2, 0x0f8a5a] }, gold: { n: 'الذهبي', p: 2500, k: 3, c: [0xf2b632] } } },
  wing: { n: 'الأجنحة', items: {
    base: { n: 'الأصلي', p: 0 }, orange: { n: 'برتقالي', p: 120, c: [0xe8641c, 0xf6efe2] }, blue: { n: 'أزرق', p: 120, c: [0x1f63b8, 0xf6efe2] }, candy: { n: 'حلوى الشتاء', p: 200, c: [0xc4121f, 0xffffff] }, morocco: { n: 'علم المغرب', p: 300, d: 'flag' }, zellige: { n: 'زليج', p: 700, d: 'zel' }, night: { n: 'ليل مرصّع', p: 900, d: 'night' }, phoenix: { n: 'العنقاء', p: 1500, d: 'fire' } } },
};
// Order of the pictures in people/icons.webp
export const ICONS = ['head', 'top', 'pants', 'dance'].flatMap(t => Object.keys(SHOP[t].items).filter(k => t === 'dance' || k !== 'base').map(k => t + ':' + k));
const time = { value: 0 };
export const GLSL = `
  uniform vec3 kA,kB,kC; uniform float kT;
  float kh(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
  float kn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }
  // rgb and glow for a point on the surface; l is how bright the cloth was there
  vec4 kPat(vec3 p,float l){
  #if SK==0
    return vec4(kA*l,0.);
  #elif SK==1
    float a=kn(p*7.)*.65+kn(p*17.)*.35,b=kn(p*6.+9.)*.65+kn(p*19.+4.)*.35; return vec4(mix(mix(kA,kB,smoothstep(.5,.53,a)),kC,smoothstep(.56,.59,b))*l,0.);
  #elif SK==2
    vec2 g=abs(fract(vec2(p.x*4.+p.z*2.,p.y*4.5)+.5)-.5); float n=kn(p*3.+vec3(0.,-kT*.8,0.)), e=smoothstep(.035,.0,min(g.x,g.y))+smoothstep(.09,.0,abs(fract(p.y*1.1-kT*.22)-.5))*.6; return vec4(mix(kA*l,mix(kB,kC,n),clamp(e,0.,1.)),e*1.5);
  #elif SK==3
    return vec4(kA*(.45+.75*l),0.);
  #elif SK==4
    float n=kn(p*3.+kT*.05)*.6+kn(p*8.)*.4; vec3 q=floor(p*34.); float s=step(.985,kh(q))*(.6+.4*sin(kT*3.+kh(q+3.)*30.)); return vec4(mix(kA,mix(kB,kC,kn(p*2.+5.)),smoothstep(.42,.75,n))*(.5+l*.6)+s,s*2.5+smoothstep(.55,.8,n)*.35);
  #else
    vec2 q=vec2(p.x+p.z*.6,p.y)*7.; vec2 f=fract(q)-.5; vec2 a=abs(f); float sq=max(a.x,a.y),di=(a.x+a.y)*.7071,st=min(sq,di); vec3 c=mix(kB,kA,smoothstep(.31,.29,st)); c=mix(c,kC,smoothstep(.17,.15,st)); c=mix(c,kB,smoothstep(.07,.05,st)); c=mix(c,vec3(.93,.9,.82),smoothstep(.018,.0,abs(st-.3))); return vec4(c*(.4+l*.75),0.);
  #endif
  }`;
export const uni = c => ({ kA: { value: new THREE.Color(c[0]) }, kB: { value: new THREE.Color(c[1] ?? c[0]) }, kC: { value: new THREE.Color(c[2] ?? c[0]) }, kT: time });
const gm = new Map(), wm = new Map();
const flag = x => { x.fillStyle = '#c1121f'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#0b7a40'; x.lineWidth = 11; x.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 4 / 5; x[i ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * 62, 128 + Math.sin(a) * 86); } x.closePath(); x.stroke(); };
const zel = x => { x.fillStyle = '#f0eee2'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const X = i * 64, Y = j * 64; for (const [r, c] of [[27, '#0f5fa8'], [17, '#0f8a5a'], [8, '#e8b23a']]) { x.fillStyle = c; for (const a of [0, Math.PI / 4]) { x.save(); x.translate(X, Y); x.rotate(a); x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); } } x.fillStyle = '#b5371f'; x.save(); x.translate(X + 32, Y + 32); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore(); } };
const night = x => { const g = x.createLinearGradient(0, 0, 512, 256); g.addColorStop(0, '#0b0a2a'); g.addColorStop(.5, '#3a1a86'); g.addColorStop(1, '#0d4a7a'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.3 + Math.random() * .7})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 256, Math.random() * 1.8, 0, 7); x.fill(); } x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(256, 128, 44, 0, 7); x.fill(); x.fillStyle = '#3a1a86'; x.beginPath(); x.arc(274, 120, 38, 0, 7); x.fill(); };
const fire = x => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ffd23a'); g.addColorStop(.4, '#ff6a12'); g.addColorStop(1, '#8a1208'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? 'rgba(120,10,5,.75)' : 'rgba(255,226,120,.8)'; x.beginPath(); const X = 256 + s * i * 28; x.moveTo(X, 40); x.quadraticCurveTo(X + s * 60, 110, X + s * 34, 256); x.quadraticCurveTo(X + s * 8, 150, X, 40); x.fill(); } };
export const SKINS = {
  time,
  gunMat(id) { const s = SHOP.gun.items[id]; if (!s || !s.c) return gunMat; if (gm.has(id)) return gm.get(id); const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.7 }); m.onBeforeCompile = q => { gunMat.onBeforeCompile(q); Object.assign(q.uniforms, uni(s.c)); q.fragmentShader = `#define SK ${s.k}\n` + q.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', '#include <color_fragment>\nvec4 kp=vec4(0.); float kM=step(-.5,vMR.y)*smoothstep(-.1,.02,.09-abs(vOP.y-.04)); { float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); kp=kPat(vOP*3.2,.75+l*1.4); kM*=smoothstep(.02,.05,l)*.92; }').replace('float roughnessFactor=', 'diffuseColor.rgb=mix(diffuseColor.rgb,kp.rgb,kM); float roughnessFactor=').replace('totalEmissiveRadiance+=', 'totalEmissiveRadiance+=kp.rgb*kp.a*kM; totalEmissiveRadiance+=').replace('float metalnessFactor=max(0.,vMR.y);', s.k === 3 ? 'float metalnessFactor=mix(max(0.,vMR.y),1.,kM); roughnessFactor=mix(roughnessFactor,.24,kM);' : 'float metalnessFactor=max(0.,vMR.y)*(1.-kM*.6);'); }; m.customProgramCacheKey = () => 'gun' + s.k; gm.set(id, m); return m; },
  wingMat(id) { const s = SHOP.wing.items[id]; if (!s || !(s.c || s.d)) return null; if (wm.has(id)) return wm.get(id); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); if (s.c) { for (let i = 0; i < 16; i++) { x.fillStyle = '#' + s.c[(i >> 1) % 2].toString(16).padStart(6, 0); x.fillRect(i * 32, 0, 33, 256); } } else ({ flag, zel, night, fire })[s.d](x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .85 }); wm.set(id, m); return m; },
};
