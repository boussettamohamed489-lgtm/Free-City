import { GAIT, IDLE } from './loco-data.js';
import { THREE, clamp, lerp } from './util.js';
// A gait is one step cycle measured on a real person: how each foot travels, lifts and rolls, and what the pelvis, chest, head and arms do meanwhile.
// Phase 0 is the left foot touching down. Four gaits (stroll, brisk walk, run, sprint) are blended by speed.
const FINE = 64, cat = (a, i, u, wrap) => { const n = a.length, g = j => wrap ? a[(j % n + n) % n] : a[clamp(j, 0, n - 1)], p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); return p1 + .5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))); };
const fine = (a, wrap) => { const o = new Float32Array(FINE + 1), n = wrap ? a.length : a.length - 1; for (let i = 0; i <= FINE; i++) { const x = i / FINE * n, k = Math.min(Math.floor(x), n - (wrap ? 0 : 1)); o[i] = cat(a, k, x - k, wrap); } return o; };
const C = GAIT.map(g => ({ ...g, st: g.st.map(a => fine(a)), sw: g.sw.map(a => fine(a)), b: g.b.map(a => fine(a, true)), ua: g.ua.map(a => fine(a, true)), fa: g.fa.map(a => fine(a, true)) }));
const at = (a, p) => { const x = clamp(p, 0, 1) * FINE, i = Math.min(FINE - 1, x | 0); return lerp(a[i], a[i + 1], x - i); }, HIP = [.018, .024, 0, .085];
export class Gait {
  constructor() { this.i = 0; this.u = 0; this.f = 1; this.d = .5; this.A = .3; this.c = 0; this.drop = 0; }
  /** Picks the two gaits either side of a speed; reach is how far the legs can stride. */
  set(sp, reach) { let i = 0; while (i < 2 && sp > C[i + 1].v) i++; const a = C[i], b = C[i + 1], u = clamp((sp - a.v) / (b.v - a.v), 0, 1), L = k => lerp(a[k], b[k], u); this.i = i; this.u = u; this.f = L('f') * (sp < a.v ? Math.sqrt(Math.max(.25, sp / a.v)) : sp > b.v ? Math.pow(sp / b.v, .7) : 1); this.d = Math.min(L('d'), 2 * this.f * reach / Math.max(sp, .1)); this.A = Math.min(reach, sp * this.d / (2 * this.f)); this.k = Math.min(1, this.A / L('A')); this.c = L('c') * this.k; this.drop = lerp(HIP[i], HIP[i + 1], u); return this; }
  mix(k, j, p) { return lerp(at(C[this.i][k][j], p), at(C[this.i + 1][k][j], p), this.u); }
  body(j, p) { return this.mix('b', j, p); }
  /** Foot at phase q: [along the way of travel, ankle lift, pitch, distance from the middle] */
  foot(q, o) { if (q < this.d) { const u = q / this.d; o[0] = lerp(this.A, -this.A, u) + this.c; o[2] = this.mix('st', 0, u); o[3] = this.mix('st', 1, u); o[1] = floor(o[2]); } else { const u = (q - this.d) / (1 - this.d); o[0] = this.mix('sw', 0, u) * this.A + this.c; o[2] = this.mix('sw', 2, u); o[3] = this.mix('sw', 3, u); o[1] = Math.max(floor(o[2]), this.mix('sw', 1, u) * lerp(.55, 1, this.k)); } return o; }
  arm(k, p, out) { p %= 1; return out.set(this.mix(k, 0, p), this.mix(k, 1, p), this.mix(k, 2, p), this.mix(k, 3, p)).normalize(); }
}
/** How far the ankle rises above its place so that the tip of a tilted shoe just rests on the ground. */
export const floor = t => { const s = Math.sin(t), c = Math.cos(t); return Math.max(.09 * c - .17 * s, .09 * c + .06 * s) - .09; };
/** Standing person shifting their weight: hip x y z, then pitch yaw roll of hips, chest and head. */
export const idle = (j, t) => { const a = IDLE[j], n = a.length, x = t * 5 % n, i = x | 0; return cat(a, i, x - i, true); };
export const flip = q => q.set(q.x, -q.y, -q.z, q.w);
