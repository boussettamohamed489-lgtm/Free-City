import * as THREE from '../vendor/three.js';
export { THREE };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapA = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
// Game rules draw from rnd(), which a match can seed; three.js itself uses Math.random for ids, so that one stays untouched
let src = Math.random; export const rnd = () => src(); export const withSeed = (n, f) => { const m = src; src = rng(n); try { return f(); } finally { src = m; } };
export const rand = (a = 1, b) => b === undefined ? src() * a : a + src() * (b - a);
export const pick = a => a[Math.floor(src() * a.length)];
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const P = new Uint8Array(512);
{ const r = rng(7741), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
// Gradient noise in about -1..1; `per` makes it tile.
export function noise(x, y, per = 256) {
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
  const m = v => ((v % per) + per) % per, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (ix, iy, dx, dy) => { const a = P[P[m(ix) & 255] + (m(iy) & 255)] / 256 * Math.PI * 2; return Math.cos(a) * dx + Math.sin(a) * dy; };
  return 1.5 * lerp(lerp(g(X, Y, fx, fy), g(X + 1, Y, fx - 1, fy), u), lerp(g(X, Y + 1, fx, fy - 1), g(X + 1, Y + 1, fx - 1, fy - 1), u), v);
}
export function fbm(x, y, o = 4, per = 256) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y, per); x *= 2; y *= 2; per *= 2; a *= .5; } return s; }
