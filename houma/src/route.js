// The blue line: the way along real streets from you to the place you have to go to. On the ground, on the small map and on the big one.
import { THREE, clamp } from './util.js';
const NP = 130, STEP = 2.2;
export class Route {
  constructor(W, scene) {
    this.W = W; this.pts = null; this.t = 0; this.goal = null; this.len = 0;
    const g = this.g = new THREE.BufferGeometry(), n = NP * 2; this.P = new Float32Array(n * 3); this.U = new Float32Array(n * 2); const I = []; for (let i = 0; i + 1 < NP; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(this.U, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { t: { value: 0 }, far: { value: NP * STEP } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; uniform float t,far; void main(){ float x=abs(v.x); float core=smoothstep(1.,.72,x); float a=fract(v.y*.22-t*.9+x*.28); float ch=smoothstep(.0,.06,a)*smoothstep(.34,.22,a); vec3 c=mix(vec3(.03,.34,1.),vec3(.45,.8,1.),ch*.85); float f=smoothstep(far,far*.7,v.y)*smoothstep(.2,2.6,v.y); gl_FragColor=vec4(c,(.34+.5*core)*f*.92); }' });
    this.m = new THREE.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 2; scene.add(this.m);
  }
  clear() { this.pts = null; this.goal = null; this.m.visible = false; this.len = 0; }
  shift(x, z) { if (this.pts) for (const p of this.pts) { p[0] -= x; p[1] -= z; } if (this.goal) { this.goal[0] -= x; this.goal[1] -= z; } for (let i = 0; i < this.P.length; i += 3) { this.P[i] -= x; this.P[i + 2] -= z; } this.g.attributes.position.needsUpdate = true; }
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
    const { X, Z, L } = this.graph(ax, az, bx, bz, car), n = X.length; if (!n) return null; const close = (x, z) => { let b = -1, m = 1e9; for (let i = 0; i < n; i++) { if (!L[i].length) continue; const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < m) { m = d; b = i; } } return b; }, s = close(ax, az), e = close(bx, bz); if (s < 0) return null;
    const D = new Float64Array(n).fill(1e12), F = new Int32Array(n).fill(-1), done = new Uint8Array(n), H = [], hp = [], h = i => Math.hypot(X[i] - X[e], Z[i] - Z[e]) * .8;
    const push = (i, f) => { let k = H.length; H.push(i); hp.push(f); while (k) { const p = k - 1 >> 1; if (hp[p] <= hp[k]) break; [H[p], H[k]] = [H[k], H[p]]; [hp[p], hp[k]] = [hp[k], hp[p]]; k = p; } }, pop = () => { const r = H[0], a = H.pop(), b = hp.pop(); if (H.length) { H[0] = a; hp[0] = b; let k = 0; for (;;) { let c = k * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && hp[c + 1] < hp[c]) c++; if (hp[k] <= hp[c]) break; [H[c], H[k]] = [H[k], H[c]]; [hp[c], hp[k]] = [hp[k], hp[c]]; k = c; } } return r; };
    D[s] = 0; push(s, h(s)); let best = s, bm = h(s); while (H.length) { const i = pop(); if (done[i]) continue; done[i] = 1; const g = h(i); if (g < bm) { bm = g; best = i; } if (i === e) break; const l = L[i]; for (let k = 0; k < l.length; k += 2) { const j = l[k], d = D[i] + l[k + 1]; if (d < D[j]) { D[j] = d; F[j] = i; push(j, d + h(j)); } } }
    const o = []; for (let i = best; i >= 0; i = F[i]) o.push([X[i], Z[i]]); o.reverse(); if (o.length > 1) { const [p, q] = o, dx = q[0] - p[0], dz = q[1] - p[1], t = ((ax - p[0]) * dx + (az - p[1]) * dz) / (dx * dx + dz * dz || 1); if (t > 0) o[0] = [p[0] + dx * Math.min(t, 1), p[1] + dz * Math.min(t, 1)]; }
    o.unshift([ax, az]); const l = o.at(-1); if (Math.hypot(l[0] - bx, l[1] - bz) < 700 || best !== e) o.push([bx, bz]); return o;
  }
  /** p: where you are, to: the goal or null. */
  update(p, to, car, dt, inside) {
    this.mat.uniforms.t.value += dt; if (!to || inside) { this.m.visible = false; if (!to) this.clear(); return; } this.t -= dt; this.cool = (this.cool || 0) - dt; const G = this.goal, moved = !G || Math.hypot(G[0] - to.x, G[1] - to.z) > 4 || this.car !== !!car; if (this.t > 0 && !moved) return; this.t = .2;
    // the part already done goes away; away from the line, a new one
    let off = 1e9, k = 0, px = 0, pz = 0; if (this.pts && !moved) { const P = this.pts; for (let i = 0; i + 1 < Math.min(P.length, 60); i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], t = clamp(((p.x - P[i][0]) * dx + (p.z - P[i][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = P[i][0] + dx * t, z = P[i][1] + dz * t, d = Math.hypot(p.x - x, p.z - z); if (d < off - .5) { off = d; k = i; px = x; pz = z; } } if (off < 1e9) { P.splice(0, k); P[0] = [px, pz]; } }
    const far = Math.hypot(to.x - p.x, to.z - p.z); if (moved || (off > (car ? 16 : 13) || this.age++ > 60 && far > 300) && this.cool <= 0) { this.pts = this.find(p.x, p.z, to.x, to.z, !!car); this.goal = [to.x, to.z]; this.car = !!car; this.cool = 2.5; this.age = 0; }
    const P = this.pts; if (!P || P.length < 2) { this.m.visible = false; return; } this.len = 0; for (let i = 0; i + 1 < P.length; i++) this.len += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); this.ribbon(P, car ? .95 : .5);
  }
  ribbon(P, w) {
    const W = this.W, O = []; let i = 0, t = 0, n = 0; while (n < NP && i + 1 < P.length) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az); if (t > l) { t -= l; i++; continue; } O.push([ax + (bx - ax) * t / (l || 1), az + (bz - az) * t / (l || 1)]); t += STEP; n++; } if (O.length < 2) { this.m.visible = false; return; }
    for (let r = 0; r < 2; r++) for (let j = 1; j + 1 < O.length; j++) { O[j][0] = O[j][0] * .5 + (O[j - 1][0] + O[j + 1][0]) * .25; O[j][1] = O[j][1] * .5 + (O[j - 1][1] + O[j + 1][1]) * .25; }
    for (let j = 0; j < NP; j++) { const q = O[Math.min(j, O.length - 1)], a = O[Math.max(0, Math.min(j, O.length - 1) - 1)], b = O[Math.min(O.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w; for (const s of [0, 1]) { const x = q[0] + nx * (s ? 1 : -1), z = q[1] + nz * (s ? 1 : -1), e = (j * 2 + s); this.P[e * 3] = x; this.P[e * 3 + 1] = W.height(x, z) + .17; this.P[e * 3 + 2] = z; this.U[e * 2] = s ? 1 : -1; this.U[e * 2 + 1] = j * STEP; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.uv.needsUpdate = true; this.mat.uniforms.far.value = NP * STEP; this.g.setDrawRange(0, (O.length - 1) * 6); this.m.visible = true;
  }
}
