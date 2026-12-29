// A city that looks after itself: ambulances for the fallen, people on benches, a dancer with a crowd
import { THREE, pick, wrapA, rand } from './util.js';
import { CITY, route, heightAt, CURB } from './map.js';
import { G, dist2 } from './person.js';
import { MEDIC } from './npc.js';
import { play } from './audio.js';
const lamp = (c, on) => { c.siren = on; if (c.fl) { const f = Math.floor(G.time * 7) % 2; c.fl[0].visible = on && !f; c.fl[1].visible = on && !!f; } }, inCity = p => p.x > CITY.x0 && p.x < CITY.x1 && p.z > CITY.z0 && p.z < CITY.z1;
export class Services {
  constructor(S, events, traffic, lite) { this.S = S; this.ev = events; this.tr = traffic; this.lite = lite; this.job = null; this.t = 3; this.show = null; this.showT = 20; }
  update(dt, fx, fz) {
    for (const c of G.cars) if (c.alarm > 0) { c.alarm -= dt; if (c.hp <= 0 || c === G.me.car && c.wired && !(c.start > 0)) c.alarm = 0; else if ((c.alT = (c.alT || 0) - dt) < 0) { c.alT = .76; play.beep?.(c.pos); } }
    if (this.job) this.ride(dt); if (this.show) this.perform(dt); if ((this.t -= dt) > 0 || G.in) return; this.t = 1; const m = G.me; if (!this.job && !m.dead && G.police.stars < 3 && inCity(m.pos)) this.call(m, fx, fz); if (G.env.h > 7 && G.env.h < 23 && G.env.w.rain < .4) { this.bench(m); if (!this.show && (this.showT -= 1) < 0) this.busk(m); }
  }
  // ---- the ambulance
  call(m, fx, fz) {
    const b = G.people.find(p => p.dead && p.npc && !p.seen && p.role !== 'cop' && G.time - p.deadT > 7 && G.time - p.deadT < 45 && p.pos.y > -.5 && inCity(p.pos) && dist2(p.pos, m.pos) < 8100); if (!b) return; const L = this.ev.lane('ambu', this.tr, m, fx, fz); if (!L) return;
    const [c, p, a] = L, q = G.npc.make(MEDIC, c.pos.x, c.pos.z, 0, 'medic'); G.enter(q, c, true); this.b = b; b.seen = true; p.free(); const d = G.npc.make(MEDIC, c.pos.x, c.pos.z, 0, 'medic'); G.enter(d, c); for (const x of [d, q]) { x.role = 'medic'; x.keep = true; x.fixed = true; }
    a.mode = 'goto'; a.pts = route(c.pos.x, c.pos.z, b.pos.x, b.pos.z); a.i = 1; a.top = 19; this.job = { c, a, d, q, b, st: 'come', t: 0 };
  }
  ride(dt) {
    const j = this.job, { c, a, b } = j, m = G.me; j.t += dt; if (!b.gone && b.dead) b.deadT = G.time - 12; if (c.gone || c.hp <= 0 || j.d.dead || j.q.dead || c === m.car || (j.st === 'come' && j.t > 60)) return this.done(); lamp(c, j.st !== 'back');
    if (j.st === 'come') { const D = Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z); if (b.gone) return this.done(); if (D < 13 || D < 34 && Math.abs(c.sp) < .5 && j.t > 6 && (j.still = (j.still || 0) + dt) > 2) { a.mode = 'stop'; if (Math.abs(c.sp) < .8) { j.st = 'out'; j.t = 0; play.door?.(); let k = 0; for (const p of [j.d, j.q]) { G.leave(p); p.home = c; const s = k++ ? 1 : -1; p.ai = (p, dt) => this.medic(p, dt, s); } } } return; }
    if (j.st === 'out' && j.work > 5.5 || j.st === 'out' && j.t > 26) { j.st = 'back'; j.t = 0; if (j.work > 5 && !b.gone && b.dead) { if (Math.random() < .62 && !b.car) { b.dead = false; b.hp = 45; b.down = 1; b.limp = 25; b.role = 'ped'; b.st = 'walk'; b.goal = null; b.foe = null; b.fixed = false; b.seen = false; if (dist2(b.pos, m.pos) < 900) G.hud.say('المسعف', pick(['إنه يتنفس! ستكون بخير.', 'النبض عاد. لا تتحرك بسرعة.', 'أنت محظوظ. ارتح قليلًا.']), 4); } else b.free(); } }
    if (j.st === 'back') { if ([j.d, j.q].every(p => p.car) || j.t > 18) { for (const p of [j.d, j.q]) if (!p.car) { p.free(); } if (!j.d.car && !c.drv) { c.keep = false; } this.done(true); } }
  }
  medic(p, dt, s) {
    const j = this.job; if (!j) { p.ai = null; return; } const { b, c } = j; if (j.st === 'out' && !b.gone) { const x = b.pos.x + s * .55, z = b.pos.z + s * .3, d = Math.hypot(x - p.pos.x, z - p.pos.z); if (d > .5) { p.crouch = false; G.npc.toward(p, x, z, 4.4, dt); } else { p.crouch = true; p.pitch = -.5; p.yaw += wrapA(Math.atan2(-(b.pos.x - p.pos.x), -(b.pos.z - p.pos.z)) - p.yaw) * Math.min(1, dt * 7); p.move(dt, 0, 0); if (s < 0) j.work = (j.work || 0) + dt; p.ch.s.punch = Math.max(p.ch.s.punch, .12 + Math.sin(G.time * 7 + s) * .1); } return; }
    p.crouch = false; p.pitch = 0; const w = c.T.W + .6, X = c.pos.x + Math.cos(c.yaw) * w * s, Z = c.pos.z - Math.sin(c.yaw) * w * s; if (Math.hypot(X - p.pos.x, Z - p.pos.z) < 1.3) { if (s < 0 && c.drv && c.drv !== p) { p.free(); return; } p.ai = null; G.enter(p, c, s > 0); } else G.npc.toward(p, X, Z, 3, dt);
  }
  done() { const j = this.job; this.job = null; if (!j) return; const { c, a } = j; if (!c.gone) { lamp(c, false); c.keep = false; c.traffic = c !== G.me.car; if (c.ai === a && c.drv === j.d) { a.mode = 'cruise'; a.ln = null; a.path = []; a.gate = null; } } for (const p of [j.d, j.q]) { p.keep = p.fixed = false; if (!p.car && !p.dead && !p.gone) { p.ai = null; p.crouch = false; p.role = 'ped'; p.st = 'walk'; p.goal = null; } } }
  // ---- somebody on a bench
  bench(m) { const I = this.S.bench.it, n = G.people.filter(p => p.sat).length; if (n >= (this.lite ? 4 : 9)) return; for (let k = 0; k < 14; k++) { const u = pick(I), r = Math.hypot(u.x - m.pos.x, u.z - m.pos.z); if (r > 85 || r < 22 && G.time > 6 || u.off || u.who && !u.who.gone && u.who.sat) continue; const s = Math.random() < .5 ? -.42 : .42, c = Math.cos(u.ry), q = Math.sin(u.ry), x = u.x + c * s + q * .04, z = u.z - q * s + c * .04; const p = G.npc.make({ m: pick(['bota', 'botb', 'botc', 'botd', 'reem', 'najm']), tint: 0xffffff, w: {} }, x, z, u.ry + Math.PI, 'ped'); p.pos.set(x, u.y, z); p.yaw = u.ry + Math.PI; p.st = 'stand'; p.think = 1e9; p.lie = p.o.lie = 4 + (Math.random() * 3 | 0); p.sat = true; p.beach = true; u.who = p; return; } }
  // ---- a dancer, and those who stop to watch
  busk(m) {
    this.showT = 12; const F = this.S.fount, o = []; for (const [x, z, R] of F) { const d = Math.hypot(x - m.pos.x, z - m.pos.z); if (d < 90 && d > 24) o.push([x, z, R]); } if (!o.length) return; const [x, z, R] = pick(o), a = rand(0, 6.28), X = x + Math.sin(a) * (R + 4), Z = z + Math.cos(a) * (R + 4), l = []; const mk = (x, z, y, k) => { const p = G.npc.make({ m: pick(['bota', 'botb', 'botc', 'botd', 'reem', 'najm']), tint: 0xffffff, w: this.lite ? {} : k ? {} : { top: 'hood', pants: 'sport' } }, x, z, y, 'ped'); p.st = 'stand'; p.think = 1e9; p.beach = true; l.push(p); return p; };
    const d = mk(X, Z, a + Math.PI, 0); d.dance = 'party'; for (let i = 0; i < (this.lite ? 3 : 5); i++) { const b = a + (i - (this.lite ? 1 : 2)) * .5, r = 3.2 + (i % 2) * .7, w = mk(X + Math.sin(b) * r, Z + Math.cos(b) * r, b, 1); if (i % 2) w.dance = 'clap'; } this.show = { l, d, x: X, z: Z, t: 0 };
  }
  perform(dt) { const s = this.show, m = G.me; s.t += dt; const far = Math.hypot(s.x - m.pos.x, s.z - m.pos.z), up = s.l.filter(p => !p.gone && !p.dead && p.st === 'stand'); if (far > 120 || s.t > 150 || up.length < s.l.length - 1 || !up.includes(s.d)) { for (const p of s.l) if (!p.gone && !p.dead && p.st === 'stand') { p.st = 'walk'; p.beach = false; p.dance = null; p.goal = null; p.think = 0; } this.show = null; this.showT = 60; return; } if ((s.n = (s.n || 0) - dt) < 0) { s.n = 9 + Math.random() * 6; s.d.dance = pick(['party', 'soul', 'cool', 'fun']); for (const p of up) if (p !== s.d) p.dance = Math.random() < .5 ? pick(['clap', 'clap', 'laugh']) : null; } if (far < 3.5 && !m.car && !s.tip && m.vel.lengthSq() < 1) { s.tip = 1; G.game.cash(-5); G.hud.toast('تركت ‎$5 للراقص'); s.d.dance = 'wave'; s.n = 3; } }
}
