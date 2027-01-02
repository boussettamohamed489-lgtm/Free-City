// The blue line: the way along real streets from you to the place you have to go to. On the small map and on the big one.
import { clamp } from './util.js';
export class Route {
  constructor(W) {
    this.W = W; this.pts = null; this.t = 0; this.goal = null; this.len = 0;
  }
  clear() { this.pts = null; this.goal = null; this.len = 0; }
  shift(x, z) { if (this.pts) for (const p of this.pts) { p[0] -= x; p[1] -= z; } if (this.goal) { this.goal[0] -= x; this.goal[1] -= z; } }
  /** The streets that are loaded between here and there, as points and links. */
  graph(ax, az, bx, bz, car) {
    const X = [], Z = [], L = [], key = new Map(), M = 380, x0 = Math.min(ax, bx) - M, x1 = Math.max(ax, bx) + M, z0 = Math.min(az, bz) - M, z1 = Math.max(az, bz) + M, near = new Map();
    const node = (x, z) => { const k = Math.round(x * 2) + ',' + Math.round(z * 2); let i = key.get(k); if (i == null) { i = X.length; X.push(x); Z.push(z); L.push([]); key.set(k, i); } return i; }, ends = [];
    for (const c of this.W.cells.values()) { const s = c.S * c.k; if (!c.lines || c.x > x1 || c.z > z1 || c.x + s < x0 || c.z + s < z0) continue;
      for (const r of c.lines) { if (r.k < 1 || r.k > 13 || car && r.k > 8) continue; const q = r.c, w = (r.k < 5 ? .82 : r.k < 7 ? 1 : r.k < 9 ? 1.15 : car ? 3 : 1.05); let a = -1; for (let i = 0; i < q.length; i += 2) { const b = node(q[i] * c.k + c.x, q[i + 1] * c.k + c.z); if (a >= 0 && a !== b) { const d = Math.hypot(X[a] - X[b], Z[a] - Z[b]) * w; L[a].push(b, d); L[b].push(a, d * (r.ow && car ? 6 : 1)); } if (i === 0 || i === q.length - 2) ends.push(b); a = b; } } }
    // ends that nearly touch belong together (tile borders, rounded corners)
    for (let i = 0; i < X.length; i++) { const k = (X[i] / 7 | 0) + ',' + (Z[i] / 7 | 0), l = near.get(k); l ? l.push(i) : near.set(k, [i]); }
    for (const e of ends) { const cx = X[e] / 7 | 0, cz = Z[e] / 7 | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of near.get((cx + a) + ',' + (cz + b)) || []) { if (j === e) continue; const d = Math.hypot(X[j] - X[e], Z[j] - Z[e]); if (d < 6) { L[e].push(j, d * 1.5 + .5); L[j].push(e, d * 1.5 + .5); } } }
    return { X, Z, L };
  }
  find(ax, az, bx, bz, car) {
    const { X, Z, L } = this.graph(ax, az, bx, bz, car); if (!X.length) return null;
    // both ends join the street at the nearest spot of it, not at the nearest corner
    const join = (x, z) => { let m = 1e12, r = null; for (let i = 0; i < X.length; i++) for (let k = 0; k < L[i].length; k += 2) { const j = L[i][k], dx = X[j] - X[i], dz = Z[j] - Z[i], l = dx * dx + dz * dz; if (l < .01) continue; const t = clamp(((x - X[i]) * dx + (z - Z[i]) * dz) / l, 0, 1), d = (X[i] + dx * t - x) ** 2 + (Z[i] + dz * t - z) ** 2; if (d < m - 1e-6) { m = d; r = [i, j, t, k]; } } if (!r) return -1; const [i, j, t, k] = r, n = X.length, w = L[i][k + 1]; let back = null, bq = 0; for (let q = 0; q < L[j].length; q += 2) if (L[j][q] === i) { back = L[j][q + 1]; bq = q; break; } X.push(X[i] + (X[j] - X[i]) * t); Z.push(Z[i] + (Z[j] - Z[i]) * t); L.push([j, w * (1 - t)]); L[i][k] = n; L[i][k + 1] = w * t; if (back != null) { L[n].push(i, back * t); L[j][bq] = n; L[j][bq + 1] = back * (1 - t); } return n; }, s = join(ax, az), e = join(bx, bz), n = X.length; if (s < 0) return null;
    const D = new Float64Array(n).fill(1e12), F = new Int32Array(n).fill(-1), done = new Uint8Array(n), H = [], hp = [], h = i => Math.hypot(X[i] - X[e], Z[i] - Z[e]) * .8;
    const push = (i, f) => { let k = H.length; H.push(i); hp.push(f); while (k) { const p = k - 1 >> 1; if (hp[p] <= hp[k]) break; [H[p], H[k]] = [H[k], H[p]]; [hp[p], hp[k]] = [hp[k], hp[p]]; k = p; } }, pop = () => { const r = H[0], a = H.pop(), b = hp.pop(); if (H.length) { H[0] = a; hp[0] = b; let k = 0; for (;;) { let c = k * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && hp[c + 1] < hp[c]) c++; if (hp[k] <= hp[c]) break; [H[c], H[k]] = [H[k], H[c]]; [hp[c], hp[k]] = [hp[k], hp[c]]; k = c; } } return r; };
    D[s] = 0; push(s, h(s)); let best = s, bm = h(s); while (H.length) { const i = pop(); if (done[i]) continue; done[i] = 1; const g = h(i); if (g < bm) { bm = g; best = i; } if (i === e) break; const l = L[i]; for (let k = 0; k < l.length; k += 2) { const j = l[k], d = D[i] + l[k + 1]; if (d < D[j]) { D[j] = d; F[j] = i; push(j, d + h(j)); } } }
    const o = []; for (let i = best; i >= 0; i = F[i]) o.push([X[i], Z[i]]); o.reverse(); if (o.length > 1) { const [p, q] = o, dx = q[0] - p[0], dz = q[1] - p[1], t = ((ax - p[0]) * dx + (az - p[1]) * dz) / (dx * dx + dz * dz || 1); if (t > 0) o[0] = [p[0] + dx * Math.min(t, 1), p[1] + dz * Math.min(t, 1)]; }
    o.unshift([ax, az]); const l = o.at(-1); if (Math.hypot(l[0] - bx, l[1] - bz) < 700 || best !== e) o.push([bx, bz]); return o;
  }
  /** p: where you are, to: the goal or null. */
  update(p, to, car, dt, inside) {
    if (!to || inside) { if (!to) this.clear(); return; } this.t -= dt; this.cool = (this.cool || 0) - dt; const G = this.goal, moved = !G || Math.hypot(G[0] - to.x, G[1] - to.z) > 4 || this.car !== !!car; if (this.t > 0 && !moved) return; this.t = .2;
    // the part already done goes away; away from the line, a new one
    let off = 1e9, k = 0, px = 0, pz = 0; if (this.pts && !moved) { const P = this.pts; for (let i = 0; i + 1 < Math.min(P.length, 60); i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], t = clamp(((p.x - P[i][0]) * dx + (p.z - P[i][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = P[i][0] + dx * t, z = P[i][1] + dz * t, d = Math.hypot(p.x - x, p.z - z); if (d < off - .5) { off = d; k = i; px = x; pz = z; } } if (off < 1e9) { P.splice(0, k); P[0] = [px, pz]; } }
    const far = Math.hypot(to.x - p.x, to.z - p.z); if (moved || (off > (car ? 16 : 13) || this.age++ > 60 && far > 300) && this.cool <= 0) { this.pts = this.find(p.x, p.z, to.x, to.z, !!car); this.goal = [to.x, to.z]; this.car = !!car; this.cool = 2.5; this.age = 0; }
    const P = this.pts; if (!P || P.length < 2) return; this.len = 0; for (let i = 0; i + 1 < P.length; i++) this.len += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); 
  }
}
