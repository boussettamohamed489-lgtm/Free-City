// Rubber left on the road by sliding wheels: one long strip of quads that is written over from the start when it is full.
import { THREE } from './util.js';
const N = 420;
export class Marks {
  constructor(scene) { const g = this.g = new THREE.BufferGeometry(), I = []; this.p = new Float32Array(N * 12); this.c = new Float32Array(N * 16); for (let i = 0; i < N; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.renderOrder = 1; scene.add(this.m); this.i = 0; this.l = [null, null]; }
  /** w: which rear wheel, x y z: where it touches, a: how black, dx dz: sideways direction of the tyre */
  put(w, x, y, z, a, dx, dz, r = .1) { const l = this.l[w]; if (!a) { this.l[w] = null; return; } const q = [x - dx * r, y, z - dz * r, x + dx * r, y, z + dz * r, a]; if (!l) { this.l[w] = q; return; } const d = Math.hypot(x - (l[0] + l[3]) / 2, z - (l[2] + l[5]) / 2); if (d < .22) return; this.l[w] = q; if (d > 3) return; const i = this.i++ % N, o = i * 12; for (let k = 0; k < 6; k++) { this.p[o + k] = l[k]; this.p[o + 6 + k] = q[k]; } for (let k = 0; k < 4; k++) { const e = i * 16 + k * 4; this.c[e] = this.c[e + 1] = .012; this.c[e + 2] = .014; this.c[e + 3] = k < 2 ? l[6] : a; } this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; }
  /** The world moved by x, z. */
  shift(x, z) { for (let i = 0; i < N * 4; i++) { this.p[i * 3] -= x; this.p[i * 3 + 2] -= z; } this.g.attributes.position.needsUpdate = true; this.l = [null, null]; }
  clear() { this.c.fill(0); this.g.attributes.color.needsUpdate = true; this.l = [null, null]; }
}
