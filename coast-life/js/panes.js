// Shop windows that give way: a few bullets, a car or a blast and the pane comes down.
import { THREE } from './util.js';
import { U } from './env.js';
import { CURB } from './map.js';
import { G } from './person.js';
import { play } from './audio.js';
const N = 10;
export class Panes {
  constructor(find, units) { this.find = find; this.units = units; this.hp = new Map(); this.gone = []; U.br.value = [...Array(N)].map(() => new THREE.Vector4()); this.i = 0; }
  /** 0 no glass here, 1 cracked, 2 nothing left to hit */
  hit(p, n, k) { const q = this.find(p); if (!q) return 0; if (this.gone.includes(q.k)) return 2; const h = (this.hp.get(q.k) || 0) + k; this.hp.set(q.k, h); if (h < 4) return 1; this.smash(q, n?.nx || 0, n?.nz || 0); return 2; }
  smash(q) {
    if (this.gone.includes(q.k)) return; this.gone[this.i] = q.k; U.br.value[this.i].set(q.x, q.z, q.w, 1 + Math.random() * 40); this.i = (this.i + 1) % N; this.hp.delete(q.k); const X = G.fx; X.wipe(q.x, q.z, q.n, q.w); play.shatter({ x: q.x, y: 1.5, z: q.z });
    for (let i = 0; i < 9; i++) { const s = (Math.random() * 2 - 1) * q.w * .9, y = .4 + Math.random() * 3.4, a = q.x + q.n[1] * s + q.n[0] * .12, b = q.z - q.n[0] * s + q.n[1] * .12; X.debris(a, y, b, q.n[0] * 1.2, q.n[1] * 1.2, 6, 0xcfe6e8, CURB, .1); if (i < 5) X.puff(a, y, b, 2, { c: [.85, .9, .92], s: .2, a: .28, v: .7, up: .3, life: .5, g: -3 }); }
  }
  /** Everything a blast can reach */
  blast(p, R) { const L = []; for (const u of this.units) { if (Math.abs(u[0] - p.x) > R + 9 || Math.abs(u[1] - p.z) > R + 9) continue; for (let i = 0; i < 3; i++) { const o = ((i + .5) / 3 - .5) * u[4], x = u[0] + u[2][1] * o, z = u[1] - u[2][0] * o, d = Math.hypot(x - p.x, z - p.z); if (d < R && (p.x - x) * u[2][0] + (p.z - z) * u[2][1] > 0) L.push([d, x, z, u[2]]); } } L.sort((a, b) => a[0] - b[0]); for (const [, x, z] of L.slice(0, 5)) { const q = this.find({ x, y: 2, z }); if (q) this.smash(q); } }
}
