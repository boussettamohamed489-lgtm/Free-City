import { THREE, noise, fbm, clamp, smooth } from './util.js';
// Ground, wall and foliage surfaces come from CC0 photo scans (ambientCG, Poly Haven) in img/.
const base = new URL('../img/', import.meta.url).href, TS = 256;
function surface(height, shade, strength) {
  const h = new Float32Array(TS * TS), col = new Uint8Array(TS * TS * 4), nor = new Uint8Array(TS * TS * 4);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const u = x / TS, v = y / TS, i = y * TS + x; h[i] = height(u, v); const c = clamp(shade(u, v, h[i]), 0, 1) * 255; col.set([c, c, c, 255], i * 4); }
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const X = (a, b) => h[((b + TS) % TS) * TS + (a + TS) % TS], dx = (X(x - 1, y) - X(x + 1, y)) * strength, dy = (X(x, y - 1) - X(x, y + 1)) * strength, l = 1 / Math.hypot(dx, dy, 1); nor.set([(dx * l * .5 + .5) * 255, (dy * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], (y * TS + x) * 4); }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, TS, TS); wrap(t); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: mk(col, true), normalMap: mk(nor), mean: [.72, .72, .72] };
}
const wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const f = (u, v, s, o = 4) => fbm(u * s, v * s, o, s);
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = (HD.on && HD.has.has(src) ? HD.base : base) + src + '.webp'; });
// Double-size scans, present only in the installed app
const HD = { on: false, base: new URL('../hd/img/', import.meta.url).href, has: new Set('sand_c sand_n paving_c paving_n dirt_c dirt_n grass_c grass_n rock_c rock_n cliff_c cliff_n asphalt_c asphalt_n plaster_c plaster_n bricks_c bricks_n stones_c stones_n wood_c wood_n metal_c cloth_c'.split(' ')) };
const canvas = (i, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h); return c; };
const lin = v => { v /= 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const mean = i => { const d = canvas(i, 24, 24).getContext('2d').getImageData(0, 0, 24, 24).data, m = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) m[j] += lin(d[k + j]) / (d.length / 4); return m; };
export const LAYERS = ['sand', 'paving', 'dirt', 'grass', 'rock', 'cliff', 'asphalt'];
// small: weak devices take half-size pictures
export async function loadTextures(small, step, hd) {
  HD.on = !!hd;
  const get = async (n, srgb) => { let i = await load(n); const m = srgb ? mean(i) : null; if (small && i.width > 256) i = canvas(i, i.width / 2, i.height / 2); const t = wrap(new THREE.Texture(i)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.userData.mean = m; return t; };
  const pair = async (n, nor = true) => { const [map, normalMap] = await Promise.all([get(n + '_c', true), nor ? get(n + '_n') : null]); return { map, normalMap, mean: map.userData.mean }; };
  const E = small ? 512 : hd ? 2048 : 1024, arr = async (names, srgb) => { const im = await Promise.all(names.map(load)), d = new Uint8Array(E * E * 4 * im.length); im.forEach((i, k) => d.set(canvas(i, E, E).getContext('2d').getImageData(0, 0, E, E).data, k * E * E * 4)); const t = new THREE.DataArrayTexture(d, E, E, im.length); wrap(t); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t; };
  const [plaster, bricks, stones, wood, metal, cloth, alb, nor, foliage, sky, waterN, bark] = await Promise.all([pair('plaster'), pair('bricks'), pair('stones'), pair('wood'), pair('metal', false), pair('cloth', false), arr(LAYERS.map(l => l + '_c'), true), arr(LAYERS.map(l => l + '_n')), get('foliage', true), get('sky', true), get('water_n'), get('bark', true)]); step?.();
  foliage.wrapS = foliage.wrapT = THREE.ClampToEdgeWrapping; sky.wrapT = THREE.ClampToEdgeWrapping; sky.generateMipmaps = false; sky.minFilter = THREE.LinearFilter;
  const tile = surface((u, v) => { const x = (u * 4) % 1 - .5, y = (v * 4) % 1 - .5, a = Math.max(Math.abs(x), Math.abs(y)), b = (Math.abs(x) + Math.abs(y)) * .72, s = Math.min(a, b); return smooth(.0, .03, Math.abs(s - .3)) * smooth(0, .03, .5 - a); }, (u, v, h) => { const x = (u * 4) % 1 - .5, y = (v * 4) % 1 - .5, s = Math.min(Math.max(Math.abs(x), Math.abs(y)), (Math.abs(x) + Math.abs(y)) * .72); return (s < .3 ? .92 : .66) * (.72 + h * .28) * (.88 + f(u, v, 12) * .25); }, 1.6);
  const n = new Uint8Array(TS * TS * 4); for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const u = x / TS, v = y / TS, q = k => clamp(k * .5 + .5, 0, 1) * 255; n.set([q(f(u, v, 6, 5) * 1.5), q(f(u + .5, v, 16, 4) * 1.5), q(f(u, v + .5, 40, 2) * 1.5), 255], (y * TS + x) * 4); }
  const nt = wrap(new THREE.DataTexture(n, TS, TS)); nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.needsUpdate = true;
  return { plaster, bricks, stones, wood, metal, tile, cloth, noise: nt, alb, nor, foliage, sky, waterN, bark };
}
