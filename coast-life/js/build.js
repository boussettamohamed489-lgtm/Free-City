// Mesh accumulators and distance-sorted instances
import { THREE, clamp } from './util.js';
const CH = 220;
/** Collects triangles per material and per map square, so whole squares can be culled. */
export class Builder {
  constructor() { this.m = new Map(); this.C = new THREE.Color(); }
  acc(mat, x, z) { const k = mat + '|' + Math.floor(x / CH) + '|' + Math.floor(z / CH); let a = this.m.get(k); if (!a) this.m.set(k, a = { mat, p: [], n: [], u: [], c: [], ix: [] }); return a; }
  quad(a, P, n, uv, col, col2 = col) { const k = a.p.length / 3; for (let i = 0; i < 4; i++) { a.p.push(...P[i]); a.n.push(...n); a.u.push(...uv[i]); const c = i < 2 ? col : col2; a.c.push(c.r, c.g, c.b); } a.ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  /** Box with walls in one material and a lid in another. cell: window module the wall length is rounded to. */
  box(mat, x0, y0, z0, x1, y1, z1, color, o = {}) {
    const a = this.acc(mat, (x0 + x1) / 2, (z0 + z1) / 2), c = new THREE.Color(color), W = o.cell || 0, fit = l => W ? Math.max(1, Math.round(l / W)) * W : l, lx = fit(x1 - x0), lz = fit(z1 - z0), h = y1 - y0, v0 = o.v0 || 0, dk = o.dark === undefined ? c : c.clone().multiplyScalar(o.dark), s = o.seed || 0;
    const w = (p, q, n, L) => this.quad(a, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], n, [[s, v0], [s + L, v0], [s + L, v0 + h], [s, v0 + h]], dk, c);
    const no = d => o.skip?.includes(d); no(2) || w([x0, z1], [x1, z1], [0, 0, 1], lx); no(1) || w([x1, z1], [x1, z0], [1, 0, 0], lz); no(0) || w([x1, z0], [x0, z0], [0, 0, -1], lx); no(3) || w([x0, z0], [x0, z1], [-1, 0, 0], lz);
    if (o.top !== null) { const t = this.acc(o.topMat || 'plain', (x0 + x1) / 2, (z0 + z1) / 2), tc = new THREE.Color(o.top ?? color); this.quad(t, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], tc); }
    if (o.bottom) { const t = this.acc('plain', (x0 + x1) / 2, (z0 + z1) / 2); this.quad(t, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], c); }
  }
  /** One shop unit of a front: the bay number says what is sold inside */
  unit(ax, az, bx, bz, h, n, bay, color) { (this.units ||= []).push([(ax + bx) / 2, (az + bz) / 2, n, bay % 9, Math.hypot(bx - ax, bz - az)]); const c = new THREE.Color(color), a = this.acc('shop', (ax + bx) / 2, (az + bz) / 2), u0 = bay * 13.2 + .004, u1 = bay * 13.2 + 13.196; this.quad(a, [[ax, .15, az], [bx, .15, bz], [bx, .15 + h, bz], [ax, .15 + h, az]], [n[0], 0, n[1]], [[u0, .004], [u1, .004], [u1, h - .004], [u0, h - .004]], c.clone().multiplyScalar(.92), c); }
  /** Any geometry, moved into place */
  geo(mat, g, x, y, z, color, ry = 0) { const a = this.acc(mat, x, z), q = g.clone(); if (ry) q.rotateY(ry); q.translate(x, y, z); const k = a.p.length / 3, c = this.C.set(color), N = q.attributes.position.count; a.p.push(...q.attributes.position.array); a.n.push(...q.attributes.normal.array); for (let i = 0; i < N; i++) { a.c.push(c.r, c.g, c.b); a.u.push(q.attributes.uv ? q.attributes.uv.getX(i) : 0, q.attributes.uv ? q.attributes.uv.getY(i) : 0); } if (q.index) for (const i of q.index.array) a.ix.push(k + i); else for (let i = 0; i < N; i++) a.ix.push(k + i); }
  build(mats, noShadow = /^$/) { const G = new THREE.Group(); for (const a of this.m.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(a.c, 3)); g.setIndex(a.ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mats[a.mat]); m.castShadow = !noShadow.test(a.mat); m.receiveShadow = m.castShadow; m.matrixAutoUpdate = false; m.userData.k = a.mat; G.add(m); } this.m.clear(); return G; }
}
/** Many copies of a model; the nearest use the finest level and far ones vanish. lods: [[geometry, up to metres], ...] */
export class Scatter {
  constructor(scene, mat, lods, o = {}) { this.lods = lods; this.mat = mat; this.it = []; this.scene = scene; this.o = o; this.far = lods.at(-1)[1]; this.M = null; }
  add(x, y, z, ry = 0, s = 1, col) { const i = { x, y, z, ry, s, col, m: new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z) }; this.it.push(i); return i; }
  finish() { const cap = this.it.length; this.M = this.lods.map(([g], i) => { const n = Math.min(cap, i === 0 ? this.o.near || 160 : cap), m = new THREE.InstancedMesh(g, Array.isArray(this.mat) ? this.mat[i] : this.mat, Math.max(1, n)); m.count = 0; m.frustumCulled = false; m.castShadow = this.o.shadow !== false && i < 2; m.receiveShadow = true; m.userData.cap = n; this.scene.add(m); if (this.o.color) m.setColorAt(0, new THREE.Color(1, 1, 1)); return m; }); this.grid = new Map(); for (const t of this.it) { const k = Math.floor(t.x / 60) + ',' + Math.floor(t.z / 60); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(t); } return this; }
  /** Sort into levels around the camera; things well behind it are skipped, except close by where they throw shadows. */
  update(cam, fx, fz, k = 1) {
    const n = this.M.map(() => 0), R = this.far * k, c0 = Math.floor((cam.x - R) / 60), c1 = Math.floor((cam.x + R) / 60), d0 = Math.floor((cam.z - R) / 60), d1 = Math.floor((cam.z + R) / 60);
    for (let i = c0; i <= c1; i++) for (let j = d0; j <= d1; j++) { const l = this.grid.get(i + ',' + j); if (!l) continue; const gx = (i + .5) * 60 - cam.x, gz = (j + .5) * 60 - cam.z; if (gx * fx + gz * fz < -75) continue;
      for (const t of l) { if (t.off) continue; const d = Math.hypot(t.x - cam.x, t.z - cam.z); for (let q = 0; q < this.lods.length; q++) if (d < this.lods[q][1] * k) { const m = this.M[q]; if (n[q] >= m.userData.cap) continue; if (this.o.color) m.setColorAt(n[q], t.col || WHITE); m.setMatrixAt(n[q]++, t.m); break; } } }
    this.M.forEach((m, q) => { m.count = n[q]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }
}
const WHITE = new THREE.Color(1, 1, 1);
export const signTexture = (names) => { // neon shop signs, four across and eight down
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'), H = [345, 190, 45, 210, 28, 280, 120, 0]; x.textAlign = 'center'; x.textBaseline = 'middle';
  names.forEach((t, i) => { const X = i % 4 * 512, Y = (i >> 2) * 128, h = H[(i * 5 + (i >> 2)) % 8], k = i % 3; x.save(); x.beginPath(); x.rect(X, Y, 512, 128); x.clip(); x.fillStyle = k === 0 ? `hsl(${h} 70% 12%)` : k === 1 ? `hsl(${h} 75% 42%)` : '#f1ede4'; x.fillRect(X, Y, 512, 128); x.font = '78px Lalezar, sans-serif'; const col = k === 0 ? `hsl(${h} 100% 70%)` : k === 1 ? '#fff' : `hsl(${h} 80% 34%)`; if (k === 0) { x.shadowColor = `hsl(${h} 100% 55%)`; x.shadowBlur = 26; x.strokeStyle = col; x.lineWidth = 5; x.strokeRect(X + 12, Y + 12, 488, 104); } x.fillStyle = col; x.fillText(t, X + 256, Y + 70, 460); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
