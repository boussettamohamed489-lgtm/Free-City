// What people do in the parks: sit on blankets, lie in the sun, throw a disc, jog round.
import { THREE, rand, pick } from './util.js';
import { CURB, WALK, BLOCKS } from './map.js';
import { G } from './person.js';
import { near } from './physics.js';
const PARKS = BLOCKS.filter(b => b.k === 'park'), LOOK = ['bota', 'botb', 'botc', 'botd'];
const free = (x, z, r) => { let ok = true; near(x, z, r, o => { if (o.y1 > CURB + .1 && o.y0 < 2) ok = false; }); return ok; };
const cloth = (a, b) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 64, 64); x.globalAlpha = .55; x.fillStyle = a; for (let i = 0; i < 4; i++) { x.fillRect(i * 16, 0, 8, 64); x.fillRect(0, i * 16, 64, 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 4; return new THREE.MeshLambertMaterial({ map: t }); };
export class ParkLife {
  constructor(scene, lite) {
    this.scene = scene; this.t = 1; this.sets = []; this.max = lite ? 1 : 3; this.lite = lite; this.mats = [cloth('#b3262b', '#b9b3a6'), cloth('#28538f', '#aab2b8'), cloth('#3a7a4c', '#b8b29c')]; this.rug = new THREE.PlaneGeometry(2.6, 2.1, 6, 5).rotateX(-Math.PI / 2); const a = this.rug.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, Math.sin(i * 7.3) * .012); this.rug.computeVertexNormals();
    this.boxG = new THREE.BoxGeometry(.46, .3, .3).translate(0, .15, 0); this.lidG = new THREE.BoxGeometry(.48, .06, .32).translate(0, .33, 0); this.boxM = new THREE.MeshLambertMaterial({ color: 0x2f6fb0 }); this.lidM = new THREE.MeshLambertMaterial({ color: 0xb4b4ae }); this.discG = new THREE.CylinderGeometry(.13, .135, .025, 18); this.discM = new THREE.MeshLambertMaterial({ color: 0xff7a1a });
  }
  /** A spot on the lawn, clear of trees, paths and the fountain */
  spot(b, r) { for (let k = 0; k < 12; k++) { const x = rand(b.x0 + WALK + 4, b.x1 - WALK - 4), z = rand(b.z0 + WALK + 4, b.z1 - WALK - 4), m = G.me.pos, d = Math.hypot(x - m.x, z - m.z); if (Math.abs(x - b.cx) < 5 + r || Math.abs(z - b.cz) < 5 + r || d > 80 || d < 18 && G.time > 6 || d < 7) continue; if (this.sets.some(s => Math.hypot(s.x - x, s.z - z) < 9 + r)) continue; if (free(x, z, r)) return [x, z]; } }
  man(x, z, yaw, lie) { const p = G.npc.make({ m: pick(LOOK), tint: 0xffffff, w: {} }, x, z, yaw, 'ped'); p.pos.set(x, CURB, z); p.yaw = yaw; p.st = 'stand'; p.think = 1e9; p.beach = true; p.phone = p.o.phone = false; if (lie) { p.lie = p.o.lie = lie; } return p; }
  picnic(b) { const s = this.spot(b, 1.8); if (!s) return; const [x, z] = s, ry = rand(0, 6.28), g = new THREE.Group(), m = new THREE.Mesh(this.rug, pick(this.mats)); m.receiveShadow = true; g.add(m); g.position.set(x, CURB + .045, z); g.rotation.y = ry; const e = new THREE.Mesh(this.boxG, this.boxM), l = new THREE.Mesh(this.lidG, this.lidM); e.castShadow = !this.lite; e.position.set(.95, 0, -.7); l.position.copy(e.position); g.add(e, l); this.scene.add(g); const n = this.lite ? 1 : 2, c = Math.cos(ry), q = Math.sin(ry), P = []; for (let i = 0; i < n; i++) { const lx = i ? .55 : -.65, lz = i ? .3 : .05, k = i ? pick([7, 8]) : pick([7, 8, 9, 10]); P.push(this.man(x + c * lx + q * lz, z - q * lx + c * lz, ry + (i ? 1.0 : -.9) + rand(-.2, .2), k)); } const s2 = { x, z, g, P, k: 'rug' }; this.sets.push(s2); G.game.grass?.hole(s2); }
  disc(b) { const s = this.spot(b, 4.6); if (!s) return; const [x, z] = s, a = rand(0, 6.28), D = 4.2, dx = Math.sin(a) * D, dz = Math.cos(a) * D, P = [this.man(x + dx, z + dz, a), this.man(x - dx, z - dz, a + Math.PI)], g = new THREE.Mesh(this.discG, this.discM); this.scene.add(g); this.sets.push({ x, z, g, P, k: 'disc', i: 0, t: 1.5, u: -1 }); }
  jog(b) { const q = Math.random() * 4 | 0, x = q === 1 || q === 2 ? b.x1 - 2.2 : b.x0 + 2.2, z = q > 1 ? b.z1 - 2.2 : b.z0 + 2.2, d = Math.hypot(x - G.me.pos.x, z - G.me.pos.z); if (d < 20 || d > 85) return; const p = G.npc.make({ m: pick(LOOK), w: {} }, x, z, 0, 'ped'); p.sp = rand(2.9, 3.5); p.jog = true; p.phone = false; }
  end(s) { this.scene.remove(s.g); if (s.k === 'rug') G.game.grass?.hole(s, true); for (const p of s.P) if (!p.gone && !p.dead && p.st === 'stand' && !p.lie) { p.st = 'walk'; p.beach = false; p.think = 0; p.goal = null; } this.sets.splice(this.sets.indexOf(s), 1); }
  update(dt) {
    const m = G.me.pos; for (const s of this.sets) if (s.k === 'disc') this.fly(s, dt); if ((this.t -= dt) > 0 || G.in) return; this.t = .8;
    for (const s of [...this.sets]) { const d = Math.hypot(s.x - m.x, s.z - m.z), ok = s.P.filter(p => !p.gone && !p.dead && p.st === 'stand'); if (d > 110 || s.k === 'disc' && ok.length < 2 || s.k === 'rug' && !ok.length && d > 45) this.end(s); }
    const h = G.env.h; if (h < 7.5 || h > 20.5 || G.env.w.rain > .3 || G.police.stars > 2) return; const b = PARKS.find(b => Math.hypot(b.cx - m.x, b.cz - m.z) < 95); if (!b) return;
    if (this.sets.length < this.max) (!this.lite && !this.sets.some(s => s.k === 'disc') ? this.disc(b) : this.picnic(b)); if (G.people.filter(p => p.jog && !p.gone).length < (this.lite ? 1 : 2)) this.jog(b);
  }
  fly(s, dt) {
    const A = s.P[s.i], B = s.P[1 - s.i]; if (s.P.some(p => p.gone || p.dead || p.st !== 'stand')) return; for (const [p, q] of [[A, B], [B, A]]) p.yaw = Math.atan2(-(q.pos.x - p.pos.x), -(q.pos.z - p.pos.z));
    s.t -= dt; const hand = (p, o) => { const c = Math.cos(p.yaw), n = Math.sin(p.yaw); return o.set(p.pos.x + c * .27 - n * .3, p.pos.y + 1.12, p.pos.z - n * .27 - c * .3); };
    if (s.u < 0) { hand(A, s.g.position); if (s.t < .25 && !s.w) { s.w = 1; A.ch.s.punch = 1; } if (s.t < 0) { s.u = 0; s.w = 0; s.f = s.g.position.clone(); s.b = rand(-1.4, 1.4); s.d = rand(.9, 1.35); } return; }
    s.u += dt / s.d; const u = Math.min(1, s.u), e = hand(B, new THREE.Vector3()), k = 4 * u * (1 - u); s.g.position.lerpVectors(s.f, e, u); s.g.position.y += k * .55; const dx = e.x - s.f.x, dz = e.z - s.f.z, L = Math.hypot(dx, dz); s.g.position.x += -dz / L * k * s.b; s.g.position.z += dx / L * k * s.b; s.g.rotation.set(k * s.b * .2, G.time * 20, 0); if (u > .8) B.o.film = false, B.ch.s.punch = Math.max(B.ch.s.punch, .5); if (u >= 1) { s.u = -1; s.i = 1 - s.i; s.t = rand(.9, 2.2); }
  }
}
