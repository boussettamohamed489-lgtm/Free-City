// A front door that really opens: cut out of the finished body along its seams, hung on its front edge.
import { THREE } from './util.js';
const C = new Map();
function cut(g, test, planes) {
  const A = ['position', 'normal', 'color', 'pbr'].filter(k => g.attributes[k]), N = A.map(k => g.attributes[k].itemSize), F = A.map(k => g.attributes[k]), I = g.index, n = I ? I.count : F[0].count, W = N.reduce((a, b) => a + b, 0), at = i => { const v = []; F.forEach((f, k) => { for (let j = 0; j < N[k]; j++) v.push(f.getComponent(i, j)); }); return v; }, out = [], door = [], keep = [];
  const fan = (P, L) => { for (let i = 1; i + 1 < P.length; i++) L.push(P[0], P[i], P[i + 1]); }, split = (P, f) => { const a = [], b = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = f(p), v = f(q); (u >= 0 ? a : b).push(p); if (u >= 0 !== v >= 0) { const t = u / (u - v), m = p.map((x, k) => x + (q[k] - x) * t); a.push(m); b.push(m); } }); return [a, b]; };
  for (let i = 0; i < n; i += 3) { const ix = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k), T = ix.map(j => [F[0].getX(j), F[0].getY(j), F[0].getZ(j)]); if (!test(T) || planes.some(f => T.every(p => f(p) < 0))) { keep.push(...ix); continue; } let P = ix.map(at); for (const f of planes) { const [a, b] = split(P, f); if (b.length > 2) fan(b, out); P = a; if (P.length < 3) break; } if (P.length > 2) fan(P, door); }
  const make = (L, base) => { const r = new THREE.BufferGeometry(), c = base ? F[0].count : 0; let o = 0; A.forEach((k, j) => { const s = N[j], a = new Float32Array((c + L.length) * s); if (base) for (let i = 0; i < c; i++) for (let q = 0; q < s; q++) a[i * s + q] = F[j].getComponent(i, q); L.forEach((v, i) => { for (let q = 0; q < s; q++) a[(c + i) * s + q] = v[o + q]; }); r.setAttribute(k, new THREE.BufferAttribute(a, s)); o += s; }); r.setIndex([...(base || []), ...L.map((_, i) => c + i)]); return r; };
  return { rest: make(out, keep), door: make(door) };
}
/** sg: 1 left, -1 right. Gives null for bodies without doors. */
export function doorOf(key, S, T, s, sg) {
  const id = key + sg; if (C.has(id)) return C.get(id); let r = null; if (s?.doors?.length > 1) { const dz = s.dz || 0, a = s.doors[0] + dz, b = s.doors[1] + dz, y0 = s.y0 + .07, R = s.gh.roof.map(p => [p[0] + dz, p[1]]).sort((p, q) => p[0] - q[0]), roof = z => { let k = 0; while (k < R.length - 2 && z > R[k + 1][0]) k++; const [p, q] = [R[k], R[k + 1]], t = Math.max(0, Math.min(1, (z - p[0]) / (q[0] - p[0] || 1))); return p[1] + (q[1] - p[1]) * t - .05; };
    const test = P => { const x = (P[0][0] + P[1][0] + P[2][0]) / 3 * sg, y = (P[0][1] + P[1][1] + P[2][1]) / 3; return x > s.W / 2 - (y > s.y0 + .6 ? .28 : .15); }, pl = [p => a - p[2], p => p[2] - b, p => p[1] - y0, p => roof(p[2]) - p[1]];
    r = { g: cut(S.g, test, pl), gl: cut(S.gl, test, pl), x: sg * (s.W / 2 - .05), z: a - .02 }; } C.set(id, r); return r; }
