import { THREE, solidMat } from './util.js';
// Every weapon: numbers first, then the models: a light one for everybody, and the finest one, with its own pictures, for the weapon in front of your eyes.
export const AMMO = { ar: { n: 'ذخيرة رشاش', c: 0x3fae5a, max: 240 }, smg: { n: 'ذخيرة خفيفة', c: 0xe0a92a, max: 240 }, sg: { n: 'خرطوش', c: 0xd04a2a, max: 45 }, sr: { n: 'ذخيرة قنص', c: 0x3a7fd0, max: 45 }, hg: { n: 'ذخيرة مسدس', c: 0xb9c2cc, max: 120 }, gl: { n: 'قنابل', c: 0x8a5ad0, max: 18 } };
const INK = 0x17181b, GR = 0x3a3d42, ST = 0x6f757c, TAN = 0xa48a5c, OD = 0x4c5a3a, WD = 0x8a5230, WH = 0xd6dade, RED = 0xb3261e, BL = 0x2c5fa8, PUR = 0x6a3fc0, YE = 0xd8a520;
// n name, c class, a ammo, d damage, r shots per second, m magazine, l reload, s spread, k kick, f range [full, end], z zoom, t rarity 0..3
const G = (n, c, a, d, r, m, l, s, k, f, z, t, v, o = {}) => ({ n, c, a, d, r, m, l, s, rk: k, f, z, t, v, auto: 1, ...o });
const LONG = { ar: .72, smg: .9, sg: .85, sr: .85, gl: 1, hg: 1 };
export const GUNS = {
  m4: G('M4A1', 'بندقية هجومية', 'ar', 25, 9.5, 30, 2, .009, .0075, [55, 200], 2, 1, { L: .56, bar: .34, st: 'car', mg: 'curve', c: INK, c2: GR, sg: 'dot' }),
  ak: G('AK47', 'بندقية هجومية', 'ar', 30, 8.3, 30, 2.2, .012, .0115, [55, 200], 1.8, 1, { L: .5, bar: .4, st: 'wood', mg: 'banana', c: GR, c2: WD, sg: 'iron' }),
  scar: G('SCAR', 'بندقية هجومية', 'ar', 26, 9, 30, 2, .007, .007, [55, 200], 2, 1, { L: .6, bar: .28, st: 'solid', mg: 'box', c: TAN, c2: INK, sg: 'dot' }),
  famas: G('FAMAS', 'بندقية هجومية', 'ar', 26, 15, 30, 2, .008, .008, [55, 190], 2, 1, { L: .5, bar: .3, st: 'bull', mg: 'curve', c: GR, c2: INK, sg: 'rail' }, { burst: 3, gap: .22 }),
  groza: G('GROZA', 'بندقية هجومية', 'ar', 30, 8.8, 30, 2.1, .008, .0088, [60, 210], 2, 3, { L: .46, bar: .3, st: 'bull', mg: 'banana', c: INK, c2: WD, sg: 'rail' }),
  xm8: G('XM8', 'بندقية هجومية', 'ar', 25, 9.3, 30, 1.9, .008, .007, [60, 210], 2.4, 1, { L: .58, bar: .26, st: 'solid', mg: 'curve', c: 0x50545a, c2: INK, sg: 'rail' }),
  an94: G('AN94', 'بندقية هجومية', 'ar', 28, 8.8, 30, 2.1, .009, .0092, [60, 210], 1.8, 1, { L: .52, bar: .4, st: 'solid', mg: 'banana', c: INK, c2: GR, sg: 'iron' }),
  aug: G('AUG', 'بندقية هجومية', 'ar', 25, 10.2, 35, 2, .007, .0068, [60, 205], 2.6, 2, { L: .5, bar: .36, st: 'bull', mg: 'box', c: OD, c2: INK, sg: 'scope1' }),
  parafal: G('PARAFAL', 'بندقية هجومية', 'ar', 32, 7.4, 20, 2.1, .009, .012, [65, 220], 1.9, 1, { L: .56, bar: .42, st: 'wire', mg: 'box', c: INK, c2: OD, sg: 'iron' }),
  g36: G('G36', 'بندقية هجومية', 'ar', 26, 9.4, 30, 2, .008, .0072, [60, 205], 2.4, 1, { L: .58, bar: .28, st: 'wire', mg: 'curve', c: INK, c2: INK, sg: 'rail' }),
  plasma: G('PLASMA', 'بندقية طاقة', 'ar', 24, 10, 50, 2.2, .007, .005, [55, 200], 1.9, 3, { L: .6, bar: .22, st: 'solid', mg: 'cell', c: WH, c2: 0x22c8ff, sg: 'rail', glow: 0x22c8ff }, { beam: 0x35d0ff }),
  ac80: G('AC80', 'بندقية رماية', 'ar', 52, 3.6, 12, 2.2, .003, .019, [120, 320], 3.4, 2, { L: .62, bar: .44, st: 'snip', mg: 'short', c: GR, c2: OD, sg: 'scope1' }, { auto: 0 }),
  sks: G('SKS', 'بندقية رماية', 'ar', 50, 3.5, 10, 2.1, .004, .02, [110, 300], 2.8, 0, { L: .5, bar: .5, st: 'wood', mg: 'short', c: GR, c2: WD, sg: 'scope1' }, { auto: 0 }),
  woodm14: G('M14', 'بندقية رماية', 'ar', 48, 4.2, 15, 2.2, .004, .019, [100, 300], 2.6, 1, { L: .54, bar: .46, st: 'wood', mg: 'box', c: INK, c2: WD, sg: 'iron' }, { auto: 0 }),
  svd: G('SVD', 'بندقية رماية', 'sr', 66, 2.6, 10, 2.4, .002, .03, [160, 380], 4.5, 2, { L: .56, bar: .58, st: 'skel', mg: 'short', c: INK, c2: WD, sg: 'scope2' }, { auto: 0 }),
  vss: G('VSS', 'بندقية كاتمة', 'ar', 24, 8.5, 20, 1.9, .006, .006, [70, 220], 3.2, 1, { L: .46, bar: .34, st: 'skel', mg: 'box', c: INK, c2: 0x5a3a24, sg: 'scope1', sup: 1 }, { quiet: 1 }),
  mp40: G('MP40', 'رشاش خفيف', 'smg', 22, 14.5, 22, 1.5, .017, .0055, [18, 90], 1.4, 2, { L: .36, bar: .2, st: 'wire', mg: 'stick', c: INK, c2: GR, sg: 'iron' }),
  mp5: G('MP5', 'رشاش خفيف', 'smg', 21, 12.5, 30, 1.6, .013, .005, [26, 110], 1.6, 1, { L: .4, bar: .14, st: 'solid', mg: 'banana', c: INK, c2: INK, sg: 'iron' }),
  ump: G('UMP', 'رشاش خفيف', 'smg', 24, 10.2, 30, 1.7, .012, .006, [28, 115], 1.6, 1, { L: .42, bar: .12, st: 'wire', mg: 'stick', c: GR, c2: INK, sg: 'dot' }),
  p90: G('P90', 'رشاش خفيف', 'smg', 20, 13.5, 50, 1.9, .014, .0048, [24, 100], 1.6, 1, { L: .4, bar: .08, st: 'bull', mg: 'top', c: OD, c2: INK, sg: 'rail' }),
  vector: G('VECTOR', 'رشاش خفيف', 'smg', 19, 17, 25, 1.5, .018, .0046, [16, 80], 1.4, 2, { L: .34, bar: .1, st: 'car', mg: 'stick', c: INK, c2: RED, sg: 'dot' }),
  thompson: G('THOMPSON', 'رشاش خفيف', 'smg', 22, 12.8, 42, 1.9, .016, .0062, [22, 95], 1.4, 1, { L: .42, bar: .22, st: 'wood', mg: 'drum', c: ST, c2: WD, sg: 'iron' }),
  mac10: G('MAC10', 'رشاش خفيف', 'smg', 20, 15.5, 30, 1.4, .02, .0055, [14, 70], 1.3, 0, { L: .24, bar: .18, st: 'none', mg: 'stick', c: INK, c2: GR, sg: 'none', sup: 1 }, { quiet: 1 }),
  bizon: G('BIZON', 'رشاش خفيف', 'smg', 20, 12, 60, 2.1, .014, .005, [26, 110], 1.5, 1, { L: .42, bar: .14, st: 'skel', mg: 'helix', c: INK, c2: GR, sg: 'iron' }),
  m1014: G('M1014', 'بندقية صيد', 'sg', 14, 2.4, 7, 2.6, .05, .04, [9, 40], 1.3, 1, { L: .42, bar: .46, st: 'solid', mg: 'tube', c: INK, c2: GR, sg: 'iron', fat: 1 }, { pel: 8, auto: 0 }),
  spas: G('SPAS12', 'بندقية صيد', 'sg', 16, 1.6, 6, 2.6, .045, .046, [10, 42], 1.3, 1, { L: .42, bar: .42, st: 'wire', mg: 'tube', c: GR, c2: INK, sg: 'iron', fat: 1 }, { pel: 8, auto: 0 }),
  m1887: G('M1887', 'بندقية صيد', 'sg', 21, 1.5, 2, 1.7, .035, .055, [12, 44], 1.3, 3, { L: .3, bar: .44, st: 'wood', mg: 'tube', c: ST, c2: WD, sg: 'none', fat: 1 }, { pel: 8, auto: 0 }),
  mag7: G('MAG-7', 'بندقية صيد', 'sg', 13, 2.9, 8, 2.1, .055, .034, [8, 34], 1.3, 2, { L: .34, bar: .26, st: 'none', mg: 'stick', c: INK, c2: OD, sg: 'none', fat: 1 }, { pel: 8, auto: 0 }),
  trogon: G('TROGON', 'بندقية صيد', 'sg', 17, 1.9, 6, 2.4, .042, .042, [11, 44], 1.4, 2, { L: .42, bar: .36, st: 'bull', mg: 'drum', c: GR, c2: YE, sg: 'rail', fat: 1 }, { pel: 8, auto: 0 }),
  awm: G('AWM', 'قناصة', 'sr', 150, .62, 5, 3, .0008, .07, [260, 520], 7, 3, { L: .62, bar: .68, st: 'snip', mg: 'short', c: OD, c2: INK, sg: 'scope3' }, { auto: 0, scope: 1, bolt: 1 }),
  kar98: G('KAR98K', 'قناصة', 'sr', 120, .75, 5, 2.8, .001, .06, [220, 460], 6, 2, { L: .5, bar: .62, st: 'wood', mg: 'none', c: GR, c2: WD, sg: 'scope2' }, { auto: 0, scope: 1, bolt: 1 }),
  m82: G('M82B', 'قناصة', 'sr', 108, 1.15, 8, 3.2, .0012, .075, [260, 520], 6.5, 3, { L: .7, bar: .7, st: 'snip', mg: 'box', c: TAN, c2: INK, sg: 'scope3', fat: 1 }, { auto: 0, scope: 1, wall: 2 }),
  m24: G('M24', 'قناصة', 'sr', 112, .85, 6, 2.6, .001, .056, [230, 470], 6, 2, { L: .54, bar: .6, st: 'snip', mg: 'none', c: GR, c2: GR, sg: 'scope2' }, { auto: 0, scope: 1, bolt: 1 }),
  m249: G('M249', 'رشاش ثقيل', 'ar', 25, 11.5, 100, 4.2, .014, .0085, [60, 210], 1.6, 3, { L: .62, bar: .42, st: 'solid', mg: 'can', c: INK, c2: OD, sg: 'iron', bi: 1 }, { slow: .86 }),
  m60: G('M60', 'رشاش ثقيل', 'ar', 24, 9.5, 60, 3.6, .013, .0085, [60, 200], 1.6, 1, { L: .6, bar: .44, st: 'solid', mg: 'can', c: GR, c2: INK, sg: 'iron', bi: 1 }, { slow: .9 }),
  kord: G('KORD', 'رشاش ثقيل', 'ar', 27, 9.8, 80, 4, .015, .0095, [60, 210], 1.6, 2, { L: .66, bar: .5, st: 'wire', mg: 'can', c: INK, c2: INK, sg: 'rail', bi: 1, fat: 1 }, { slow: .86 }),
  gatling: G('GATLING', 'رشاش دوّار', 'ar', 19, 22, 200, 5.5, .024, .006, [45, 170], 1.3, 3, { L: .5, bar: .5, st: 'mini', mg: 'can', c: GR, c2: YE, sg: 'none' }, { slow: .72 }),
  deagle: G('DESERT EAGLE', 'مسدس', 'hg', 52, 3, 7, 1.6, .009, .035, [35, 120], 1.6, 1, { p: 1, L: .24, c: ST, c2: INK, big: 1 }, { auto: 0 }),
  usp: G('USP', 'مسدس', 'hg', 24, 5.6, 12, 1.2, .01, .012, [28, 100], 1.5, 0, { p: 1, L: .2, c: INK, c2: INK }, { auto: 0 }),
  g18: G('G18', 'مسدس', 'hg', 20, 9.5, 17, 1.3, .015, .009, [22, 85], 1.4, 0, { p: 1, L: .18, c: INK, c2: GR }),
  m500: G('M500', 'مسدس', 'hg', 60, 1.9, 5, 2, .006, .05, [50, 160], 2.2, 1, { p: 1, L: .28, c: WH, c2: INK, rev: 1 }, { auto: 0 }),
  m1873: G('M1873', 'مسدس خرطوش', 'sg', 10, 1.9, 2, 1.6, .06, .05, [6, 26], 1.2, 0, { p: 1, L: .26, c: ST, c2: WD, rev: 1, big: 1 }, { auto: 0, pel: 7 }),
  crossbow: G('CROSSBOW', 'قوس', 'gl', 75, .9, 1, 1.6, .003, .02, [90, 200], 2.2, 1, { bow: 1, L: .5, c: INK, c2: RED, sg: 'dot', st: 'skel' }, { auto: 0, quiet: 1, boom: 2.6 }),
  mgl: G('MGL140', 'قاذف قنابل', 'gl', 90, 1.1, 6, 3.6, .01, .04, [60, 120], 1.4, 3, { L: .4, bar: .3, st: 'wire', mg: 'wheel', c: OD, c2: INK, sg: 'dot', tube: 1 }, { auto: 0, lob: 42, boom: 5.5 }),
  m79: G('M79', 'قاذف قنابل', 'gl', 100, .6, 1, 2.2, .008, .05, [60, 120], 1.4, 1, { L: .26, bar: .34, st: 'wood', mg: 'none', c: GR, c2: WD, sg: 'none', tube: 1 }, { auto: 0, lob: 44, boom: 5.5 }),
  rgs: G('RGS50', 'قاذف قذائف', 'gl', 85, .7, 1, 2, .006, .05, [70, 140], 1.6, 2, { L: .4, bar: .34, st: 'solid', mg: 'none', c: TAN, c2: INK, sg: 'rail', tube: 1 }, { auto: 0, lob: 58, boom: 4.5 }),
  katana: G('كاتانا', 'سلاح قريب', '', 62, 1.9, 0, 0, 0, 0, [2.9, 2.9], 1, 1, { me: 'katana', c: WH, c2: RED }, { melee: 1 }),
  parang: G('سيف دمشقي', 'سلاح قريب', '', 58, 2.1, 0, 0, 0, 0, [2.6, 2.6], 1, 1, { me: 'sword', c: 0xc9d2da, c2: YE }, { melee: 1 }),
  bat: G('مضرب', 'سلاح قريب', '', 50, 2, 0, 0, 0, 0, [2.6, 2.6], 1, 0, { me: 'bat', c: WD, c2: INK }, { melee: 1 }),
  pan: G('مقلاة', 'سلاح قريب', '', 54, 1.8, 0, 0, 0, 0, [2.3, 2.3], 1, 0, { me: 'pan', c: GR, c2: INK }, { melee: 1 }),
  scythe: G('منجل', 'سلاح قريب', '', 66, 1.5, 0, 0, 0, 0, [3.1, 3.1], 1, 2, { me: 'scythe', c: ST, c2: PUR }, { melee: 1 }),
};
for (const k in GUNS) { GUNS[k].k = k; if (GUNS[k].v.bar) GUNS[k].v.bar *= LONG[GUNS[k].a] || 1; }
export const TIER = ['#b9c6d2', '#4fc3ff', '#b36bff', '#ffb52e'], TIERN = ['عادي', 'نادر', 'ملحمي', 'أسطوري'];
// gun/lod.bin: two light models of every weapon, coloured by their corners. gun/<k>.bin with <k>_c, _n, _o.webp: the finest one.
let U = null, META = null, BIN = null, SZ = 1; const cache = {}, fine = new Map();
export async function loadGuns(url, big = 1) { U = url; SZ = big; const [m, b] = await Promise.all([fetch(url('gun/guns.json')).then(r => r.json()), fetch(url('gun/lod.bin')).then(r => r.arrayBuffer())]); META = m; BIN = b; }
function geo(buf, [o, n, ni, wide, uv], s) { const g = new THREE.BufferGeometry(), P = new Int16Array(buf, o, n * 4), a = o + n * 8, N = new Int8Array(buf, a, n * 4), C = new Uint8Array(buf, a + n * 4, n * 4), O = new Uint8Array(buf, a + n * 8, n * 4), p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[i * 4 + j] / 32767 * s; q[i * 3 + j] = N[i * 4 + j] / 127; c[i * 3 + j] = (C[i * 4 + j] / 255) ** 2; if (j < 2) b[i * 3 + j] = O[i * 4 + j + 1] / 255; } let e = a + n * 12; const set = (k, A, w, z) => g.setAttribute(k, new THREE.BufferAttribute(A, w, z)); set('position', p, 3); set('normal', q, 3); set('color', c, 3); set('pbr', b, 3); if (uv) { set('uv', new Uint16Array(buf.slice(e, e + n * 4)), 2, true); e += n * 4; } g.setIndex(new THREE.BufferAttribute(wide ? new Uint32Array(buf.slice(e, e + ni * 4)) : new Uint16Array(buf.slice(e, e + ni * 2)), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
/** g: for a few steps away, lo: for far away and the ground; m: the muzzle, f: where the other hand holds. */
export const gunModel = k => cache[k] ||= (() => { const e = META[k], [mx, my, fx, fy] = e.info; return { k, g: geo(BIN, e.l1, e.s), lo: geo(BIN, e.l2, e.s), m: [0, my, -mx], f: [0, fy, -fx] }; })();
export const gunMat = solidMat({ envMapIntensity: 1.25 });
const tex = async (k, w) => { const r = await fetch(U(`gun/${k}_${w}.webp`)), z = SZ ? (w === 'o' ? 512 : 1024) : 512, i = await createImageBitmap(await r.blob(), { resizeWidth: z, resizeHeight: z, resizeQuality: 'medium', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), t = new THREE.Texture(i); t.flipY = false; t.anisotropy = 4; if (w === 'c') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
/** The finest model with its pictures; paint: a skin that recolours it. Twelve things stay in memory. */
export function gunFine(k, paint, key = '') {
  let e = fine.get(k); if (e) fine.delete(k); else { e = { m: {} }; e.p = Promise.all([fetch(U(`gun/${k}.bin`)).then(r => r.arrayBuffer()), tex(k, 'c'), tex(k, 'n'), tex(k, 'o')]).then(([b, c, n, o]) => { e.g = geo(b, META[k].l0, META[k].s); e.t = [c, n, o]; return e; }); e.p.catch(() => fine.delete(k)); } fine.set(k, e);
  if (fine.size > 12) { const [q, old] = fine.entries().next().value; fine.delete(q); old.p.then(x => { x.g.dispose(); x.t.forEach(t => t.dispose()); }).catch(() => 0); }
  return e.p.then(x => ({ g: x.g, mat: x.m[key] ||= (() => { const [c, n, o] = x.t, m = new THREE.MeshStandardMaterial({ map: c, normalMap: n, normalScale: new THREE.Vector2(1, -1), roughnessMap: o, metalnessMap: o, aoMap: o, roughness: 1, metalness: 1, envMapIntensity: 1.25 }); if (k === 'plasma') { m.emissiveMap = c; m.emissive.set(.05, .5, .8); } if (paint) { m.onBeforeCompile = paint; m.customProgramCacheKey = () => 'gs' + key; } return m; })() }));
}
