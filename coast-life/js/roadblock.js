// Two cars across the road, officers behind them and a strip of spikes in front
import { THREE } from './util.js';
import { XR, ZR, CITY, heightAt } from './map.js';
import { G, dist2 } from './person.js';
import { PILLARS } from './metro.js';
import { makeCar, dropCar, Driver } from './traffic.js';
import { COP, SWAT } from './npc.js';
import { play } from './audio.js';
let geo, mat;
function strip(w) {
  if (!geo) { const p = [], q = new THREE.BoxGeometry(1, .035, .34).toNonIndexed(); q.translate(0, .02, 0); const c = new THREE.ConeGeometry(.022, .11, 5).toNonIndexed(), a = []; const put = (g, x, z) => { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i) + x, P.getY(i), P.getZ(i) + z); a.push(N.getX(i), N.getY(i), N.getZ(i)); } }; put(q, 0, 0); c.translate(0, .09, 0); for (let i = 0; i < 9; i++) for (const z of [-.1, .02, .12]) put(c, -.46 + i * .113 + z * .2, z); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(a, 3)); mat = new THREE.MeshStandardMaterial({ color: 0x23262a, metalness: .7, roughness: .4 }); }
  const n = Math.round(w), m = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(i - (n - 1) / 2, 0, 0)); m.receiveShadow = true; m.frustumCulled = false; return m;
}
export class Block {
  /** Ahead of a car that is running, square to its road; null when there is no straight stretch there */
  static ahead(c) {
    const p = c.pos, v = c.vel, z = Math.abs(v.z) > Math.abs(v.x), A = z ? XR : ZR, B = z ? ZR : XR, at = z ? p.x : p.z, r = A.find(r => Math.abs(r.c - at) < r.w / 2 + 2); if (!r) return null; const s = Math.sign(z ? v.z : v.x); let t = (z ? p.z : p.x) + s * 125;
    for (const o of B) if (Math.abs(o.c - t) < o.w / 2 + 24) t = o.c + s * (o.w / 2 + 25); if (z ? t < CITY.z0 + 20 || t > CITY.z1 - 20 : t < CITY.x0 + 20 || t > CITY.x1 - 20) return null; for (const q of PILLARS) if (Math.hypot(q.x - (z ? r.c : t), q.z - (z ? t : r.c)) < 5) { t += s * 8; break; } const x = z ? r.c : t, Z = z ? t : r.c; if (G.cars.some(q => q.keep && dist2(q.pos, { x, z: Z }) < 900)) return null; return new Block(x, Z, z ? [0, s] : [s, 0], r.w);
  }
  constructor(x, z, f, w) { // f: the way the runaway is heading
    this.x = x; this.z = z; this.cars = []; this.men = []; this.f = f; this.w = w; const at = (a, b) => [x - f[1] * a + f[0] * b, z + f[0] * a + f[1] * b], yaw = Math.atan2(-f[0], -f[1]), hot = G.police.stars > 3;
    for (const c of [...G.cars]) if (c !== G.me.car && !c.keep && Math.hypot(c.pos.x - x, c.pos.z - z) < 13) dropCar(c);
    const n = w > 14 ? 3 : 2; for (let i = 0; i < n; i++) { const [X, Z] = at((i - (n - 1) / 2) * 5.1, i % 2 ? 1.2 : 0), c = makeCar(hot && i === 0 ? 'swat' : 'police', X, Z, yaw + Math.PI / 2 + (i % 2 ? .22 : -.18)); c.cop = c.keep = c.block = true; new Driver(c).mode = 'stop'; this.cars.push(c); }
    for (let i = 0; i < n; i++) { const [X, Z] = at((i - (n - 1) / 2) * 4.6 + 1, 3.6), p = G.npc.make(hot ? SWAT : COP, X, Z, yaw + Math.PI, 'cop'); G.police.arm(p); if (p.gunId) p.equip(p.gunId); p.home = this.cars[i]; p.foe = G.me; p.keep = true; this.men.push(p); }
    const side = Math.random() < .5 ? -1 : 1, W = w * .62; this.sx = side * w * .17; this.sw = W; [this.px, this.pz] = at(this.sx, -15); this.m = strip(W); this.m.position.set(this.px, heightAt(this.px, this.pz) + .01, this.pz); this.m.rotation.y = Math.atan2(-f[0], -f[1]); G.scene.add(this.m); this.t = 0;
  }
  update(dt) {
    this.t += dt; const { f } = this; for (const c of G.cars) { if (c.cop || c.T.boat || c.T.heli || c.hp <= 0 || Math.abs(c.sp) < 1.5 || dist2(c.pos, { x: this.px, z: this.pz }) > 260) continue; const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); for (let i = 0; i < c.off.length; i++) { const [lx, lz] = c.off[i], X = c.pos.x + cs * lx + sn * lz - this.px, Z = c.pos.z - sn * lx + cs * lz - this.pz; if (Math.abs(X * f[0] + Z * f[1]) < .25 + Math.abs(c.sp) * dt && Math.abs(-X * f[1] + Z * f[0]) < this.sw / 2 && c.pos.y - this.m.position.y < .6 && c.pop(i)) { play.pop(c.pos); G.shake = Math.max(G.shake, .25); } } }
    for (const c of this.cars) if (c.ai?.mode !== 'stop' || c.hp <= 0) c.block = false; const d = Math.hypot(G.me.pos.x - this.x, G.me.pos.z - this.z), s = G.police.stars; return !(d > 190 && this.t > 8 || !s && d > 60 || !s && this.t > 40);
  }
  clear() { G.scene.remove(this.m); this.m.dispose(); for (const c of this.cars) if (!c.gone && c !== G.me.car) { c.keep = c.block = false; if (!c.drv) dropCar(c); } for (const p of this.men) { p.keep = false; if (!p.car && !p.dead && !p.gone) p.free(); } }
}
