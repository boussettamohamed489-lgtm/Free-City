// Policemen on foot: they get out of the car, run after you, follow your path round the corners, take hold of you, and go back to the car.
import { damp, clamp, wrapA } from './util.js'; import { Fighter, ready, loadHero } from './chars.js';
const R = Math.random;
export class Foot {
  constructor(G, scene) { this.G = G; this.scene = scene; this.L = []; this.trail = []; this.tt = 0; this.hold = 0; this.say = 0; }
  /** The crew of a car steps out, one on each side. */
  out(c) {
    const G = this.G, W = G.W; if (c.crew) return; if (!ready('police')) { loadHero('police').catch(() => 0); return; }
    c.crew = []; c.v = 0; if (c.drv) c.drv.root.visible = false;
    for (const s of this.L.length > 4 ? [1] : [1, -1]) {
      const d = c.T.W / 2 + .5, p = { x: c.pos.x + Math.cos(c.yaw) * d * s + Math.sin(c.yaw) * .3, y: 0, z: c.pos.z - Math.sin(c.yaw) * d * s + Math.cos(c.yaw) * .3 }; W.push(p, .35, c.pos.y); const f = new Fighter('police'); this.scene.add(f.root);
      const P = { f, x: p.x, z: p.z, y: W.height(p.x, p.z), yaw: c.yaw + s * 1.2, sp: 0, v: 0, cop: 1, keep: 1, st: 'walk', w: 0, hp: 3, car: c, side: s, wait: .25 + R() * .35, go: (P, dt) => this.go(P, dt) };
      c.crew.push(P); this.L.push(P); G.life.peds.push(P); }
    this.G.talk.says(c.crew[0], this.G.talk.line(G.me.car ? 'copcar' : 'cop', c.crew[0])); this.say = 5;
  }
  drop(P) { const l = this.G.life.peds, i = l.indexOf(P); if (i >= 0) l.splice(i, 1); this.L = this.L.filter(x => x !== P); if (P.car?.crew) P.car.crew = P.car.crew.filter(x => x !== P); P.f.dispose(); }
  /** They are back in: the car can drive again. */
  in(P) { const c = P.car; this.drop(P); if (c && c.crew && !c.crew.length) { c.crew = null; if (c.drv) c.drv.root.visible = true; } }
  clear() { for (const P of [...this.L]) this.in(P); this.trail = []; this.hold = 0; }
  shift(x, z) { for (const p of this.trail) { p.x -= x; p.z -= z; } }
  see(P, x, z) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return d < .6 || this.G.W.ray(P.x, P.y + .9, P.z, dx / d, 0, dz / d, d) > d - .45; }
  /** The next point to run to: straight at you when the way is free, else along the way you went. */
  path(P, x, z) { if (this.see(P, x, z)) return { x, z }; const T = this.trail; for (let i = T.length - 1; i >= 0; i--) { const p = T[i], d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 32 && d > .8 && this.see(P, p.x, p.z)) return p; } return null; }
  go(P, dt) {
    const G = this.G, { me, W } = G, c = P.car; if (P.wait > 0) { P.wait -= dt; return 0; }
    // inside a house
    if (P.inn) { const h = G.house; if (!me.inn || me.inn.jail || !h) { const b = P.bk; P.inn = 0; P.x = b.x; P.z = b.z; P.y = W.height(P.x, P.z); P.tp = null; return 0; } if (P.h_ !== h) { P.h_ = h; P.x = h.at.x; P.z = h.at.z + h.door.z; P.y = h.at.y; P.wait = .9; return 0; } if (!G.stars) { this.in(P); return 0; } const dx = me.pos.x - P.x, dz = me.pos.z - P.z, d = Math.hypot(dx, dz), sp = d > 1 ? 3.6 : 0; P.yaw += wrapA(Math.atan2(dx, dz) - P.yaw) * Math.min(1, dt * 8); if (sp) { const p = { x: P.x + Math.sin(P.yaw) * sp * dt, z: P.z + Math.cos(P.yaw) * sp * dt }; h.push(p, .28); P.x = p.x - Math.sin(P.yaw) * sp * dt; P.z = p.z - Math.cos(P.yaw) * sp * dt; } if (d < 1.35) this.grab(P, dt); return sp; }
    const gx = me.inn ? me.inn.back.x : me.pos.x, gz = me.inn ? me.inn.back.z : me.pos.z, D = Math.hypot(gx - P.x, gz - P.z), fast = me.car && Math.abs(me.car.v) > 6, home = !G.stars || me.inn?.jail || D > 62 || fast && D > 14;
    if (home) {
      P.ret = (P.ret || 0) + dt; if (!c || c.dead || me.car === c || P.ret > 14) { if (D > 30 || P.ret > 14 || fast) { this.in(P); return 0; } return 0; }
      const q = { x: c.pos.x + Math.cos(c.yaw) * (c.T.W / 2 + .6) * P.side, z: c.pos.z - Math.sin(c.yaw) * (c.T.W / 2 + .6) * P.side }, d = Math.hypot(q.x - P.x, q.z - P.z); if (d < .9) { this.in(P); return 0; } return this.run(P, q.x, q.z, G.stars ? 5.6 : 1.7, dt, d);
    }
    P.ret = 0;
    if (me.car) { const k = me.car, s = Math.sign((P.x - k.pos.x) * Math.cos(k.yaw) - (P.z - k.pos.z) * Math.sin(k.yaw)) || 1, o = k.T.W / 2 + .55, x = k.pos.x + Math.cos(k.yaw) * o * s, z = k.pos.z - Math.sin(k.yaw) * o * s, d = Math.hypot(x - P.x, z - P.z); if (d > .7) { P.pull = 0; return this.run(P, x, z, 5.6, dt, d); } P.yaw += wrapA(Math.atan2(k.pos.x - P.x, k.pos.z - P.z) - P.yaw) * Math.min(1, dt * 8); if (Math.abs(k.v) < 2.5) { P.pull = (P.pull || 0) + dt; if (P.pull > 1.1) { P.pull = 0; k.v = 0; G.leaveCar(); } } return 0; }
    if (me.inn) { if (D > .9) return this.run(P, gx, gz, 5.4, dt, D); P.dw = (P.dw || 0) + dt; if (P.dw > 1.4) { P.dw = 0; P.inn = 1; P.bk = { x: P.x, z: P.z }; P.h_ = null; } return 0; }
    if (D < 1.35 && Math.abs(me.pos.y - P.y) < 1.6) { P.yaw += wrapA(Math.atan2(gx - P.x, gz - P.z) - P.yaw) * Math.min(1, dt * 10); this.grab(P, dt); return D > .95 ? Math.min(3, Math.hypot(me.v.x, me.v.z) + .8) : 0; }
    return this.run(P, gx, gz, D > 4 ? 5.7 : 4.6, dt, D);
  }
  grab(P, dt) { const me = this.G.me; this.hold = .25; const k = Math.exp(-5 * dt); me.v.x *= k; me.v.z *= k; if ((P.gt = (P.gt || 0) - dt) < 0) { P.gt = 1.3; P.f.act('Interact', 1.1); } }
  run(P, x, z, sp, dt, D) {
    const W = this.G.W; P.pt = (P.pt || 0) - dt; if (P.pt <= 0 || !P.tp) { P.pt = .28; const t = this.path(P, x, z); P.tp = t || P.tp; P.lost = !t; }
    let want = P.tp ? Math.atan2(P.tp.x - P.x, P.tp.z - P.z) : Math.atan2(x - P.x, z - P.z); if (P.lost || P.side_ > 0) { P.side_ = Math.max(0, (P.side_ || 0) - dt); want = this.G.life.freeWay(P, P.side_ > 0 ? P.sy : want); }
    // stuck: try round the other side for a moment
    P.stk = (P.av ?? sp) < sp * .25 && D > 1.5 ? (P.stk || 0) + dt : 0; if (P.stk > .7) { P.stk = 0; P.fl = !P.fl; P.side_ = .8; P.sy = want + (P.fl ? 1.5 : -1.5); }
    P.yaw += wrapA(want - P.yaw) * Math.min(1, dt * 9); return sp * clamp(1 - Math.abs(wrapA(want - P.yaw)) * .45, .25, 1);
  }
  /** True while somebody holds you. */
  update(dt) {
    const G = this.G, { me } = G; this.hold = Math.max(0, this.hold - dt); this.tt -= dt; if (this.tt < 0 && G.stars && !me.inn) { this.tt = .3; const a = this.trail.at(-1); if (!a || Math.hypot(a.x - me.pos.x, a.z - me.pos.z) > 1.1) { this.trail.push({ x: me.pos.x, z: me.pos.z }); if (this.trail.length > 90) this.trail.shift(); } }
    this.say -= dt; if (this.L.length && this.say < 0 && G.stars) { this.say = 5 + R() * 4; const P = this.L.filter(P => P.st === 'walk').sort((a, b) => Math.hypot(a.x - me.pos.x, a.z - me.pos.z) - Math.hypot(b.x - me.pos.x, b.z - me.pos.z))[0]; if (P && !P.ret) G.talk.says(P, G.talk.line(me.car ? 'copcar' : 'cop', P)); }
    return this.hold > 0;
  }
}
