// Things that happen in the street while nobody gave you a mission: a bag snatcher, a police chase you can join, a cash van
import { THREE, pick, wrapA } from './util.js';
import { G } from './person.js';
import { makeCar, dropCar, Driver } from './traffic.js';
import { play } from './audio.js';
import { COP } from './npc.js';
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Events {
  constructor(game, drop) { this.g = game; this.drop = drop; this.e = null; this.t = 55; this.last = ''; this.marks = []; }
  say(w, t, s = 5) { G.hud.say(w, t, s); }
  update(dt, traffic, fx, fz) {
    const m = G.me, e = this.e; this.marks.length = 0;
    if (e) { e.t += dt; if (m.dead || G.mis.m) return this.end(); e.step(dt, m); if (this.e) for (const o of e.at()) this.marks.push({ x: o[0].x, z: o[0].z, k: o[1], far: 1, s: 8 }); return; }
    if (G.mis.m || G.police.stars || m.dead || m.swim || m.car && (m.car.T.heli || m.car.T.boat)) return;
    if ((this.t -= dt) > 0) return; const k = pick(['thief', 'chase', 'van'].filter(q => q !== this.last)); this.t = 12; this[k](m, traffic, fx, fz);
    if (this.e) { this.last = k; this.t = 95 + Math.random() * 90; play.ring?.(); }
  }
  end() { const e = this.e; this.e = null; this.marks.length = 0; e?.clean(); }
  win(n, t) { this.g.cash(n); play.cash(); G.hud.toast(`${t}  ‎+$${n}`); this.end(); }
  let(p) { if (!p || p.gone) return; p.ai = null; p.keep = false; p.fixed = false; p.role = 'ped'; p.st = 'walk'; p.goal = null; p.thief = false; }
  /** A bag is snatched right in front of you */
  thief(m) {
    if (m.car) return; let b = null;
    for (let i = 0; i < 12 && !b; i++) { const k = G.mis.kerb(16, 42); if (Math.hypot(k[2] - m.pos.x, k[3] - m.pos.z) < 48) b = k; } if (!b) return;
    const v = G.npc.make({ m: pick(['bota', 'reem']), tint: 0xffffff }, b[2], b[3], 0, 'victim'), t = G.npc.make({ m: pick(['botc', 'botd']), tint: 0x707070 }, b[2] + 1, b[3] + 1, 0, 'thief');
    v.fixed = true; t.thief = true; t.keep = v.keep = true; let bag = 0, tired = 0; const a = Math.atan2(b[2] - m.pos.x, b[3] - m.pos.z) + (Math.random() - .5); let go = [b[2] + Math.sin(a) * 45, b[3] + Math.cos(a) * 45];
    v.ai = (p, dt) => { p.yaw += wrapA(Math.atan2(-(t.pos.x - p.pos.x), -(t.pos.z - p.pos.z)) - p.yaw) * Math.min(1, dt * 4); p.o.hands = this.e?.t < 6; p.move(dt, 0, 0); };
    t.ai = (p, dt) => {
      if (bag) { p.o.hands = true; p.move(dt, 0, 0); return; } tired += dt;
      if (Math.hypot(go[0] - p.pos.x, go[1] - p.pos.z) < 5 || p.stuck > 2) { const q = Math.atan2(p.pos.x - m.pos.x, p.pos.z - m.pos.z) + (Math.random() - .5) * 1.4; go = [p.pos.x + Math.sin(q) * 45, p.pos.z + Math.cos(q) * 45]; }
      G.npc.toward(p, go[0], go[1], tired > 22 ? 4.2 : 5.3, dt);
    };
    const e = this.e = { k: 'thief', a: t, b: v, t: 0, at: () => [bag ? [v.pos, 'goal'] : [t.pos, 'foe']], clean: () => { v.o.hands = t.o.hands = false; this.let(v); if (!t.dead) this.let(t); }, step: () => {
      if (v.dead) { G.hud.toast('أصيبت صاحبة الحقيبة'); return this.end(); }
      if (!bag) {
        if (t.dead || t.down > 0 || !m.car && D(t.pos, m.pos) < 1.35) { bag = 1; play.pick(); G.hud.toast('استعدت الحقيبة. أعدها إلى صاحبتها'); if (!t.dead) this.say('النشّال', pick(['حسنًا حسنًا! خذها!', 'لم أكن أنوي ذلك، أقسم!']), 3); }
        else if (e.t > 75 || D(t.pos, m.pos) > 130) { G.hud.toast('هرب النشّال'); this.end(); }
      } else if (D(v.pos, m.pos) < 2.6) { this.say('صاحبة الحقيبة', pick(['حقيبتي! شكرًا لك، لا أعرف كيف أكافئك.', 'ما زال في هذه المدينة ناس طيبون. تفضّل.']), 4.5); this.win(120 + (Math.random() * 18 | 0) * 10, 'مكافأة'); }
      else if (e.t > 170) this.end();
    } };
    this.say('امرأة', 'حقيبتي! أوقفوا هذا النشّال!', 5);
  }
  /** Take over a car that is already in a lane */
  lane(type, traffic, m, fx, fz) {
    const s = traffic.spawn(m.pos, fx, fz); if (!s) return null; const c = makeCar(type, s.pos.x, s.pos.z, s.yaw), p = G.npc.driver(c), a = new Driver(c), o = s.ai;
    a.ln = o.ln; a.path = o.path.map(q => [...q]); a.gate = o.gate; c.vel.copy(s.vel); c.sp = s.sp; c.keep = true; dropCar(s); return [c, p, a];
  }
  /** Two police cars after a runaway. Stop him and the reward is yours */
  chase(m, traffic, fx, fz) {
    if (!m.car && Math.random() < .5) return; const L = this.lane(pick(['aero', 'sedan', 'suv']), traffic, m, fx, fz); if (!L) return; const [c, p, a] = L, cs = []; a.mode = 'panic'; p.thief = true;
    for (let i = 1; i < 3; i++) { const q = makeCar('police', c.pos.x + Math.sin(c.yaw) * 13 * i, c.pos.z + Math.cos(c.yaw) * 13 * i, c.yaw), r = new Driver(q, 'chase'); G.npc.driver(q, COP); r.target = p; q.keep = true; q.vel.copy(c.vel); q.sp = c.sp; cs.push(q); }
    let slow = 0; const hp = c.hp, lamp = (q, on, f) => { q.siren = on; if (q.fl) { q.fl[0].visible = on && !f; q.fl[1].visible = on && !!f; } };
    const e = this.e = { k: 'chase', a: c, b: cs, t: 0, at: () => [[c.pos, 'foe'], ...cs.map(q => [q.pos, 'cop1'])], clean: () => {
      for (const q of cs) { lamp(q, false); q.keep = false; q.traffic = q !== m.car; if (q.ai && q.drv && q.drv !== m) { q.ai.mode = 'cruise'; q.ai.ln = null; q.ai.path = []; } }
      c.keep = false; c.traffic = c !== m.car; if (c.ai && c.drv && c.drv !== m) c.ai.mode = 'cruise'; p.thief = false;
    }, step: dt => {
      const f = Math.floor(G.time * 7) % 2; for (const q of cs) lamp(q, q.hp > 0 && !!q.drv, f); slow = Math.abs(c.sp) < 2.5 ? slow + dt : 0; const d = D(c.pos, m.pos);
      if (c.hp < hp * .45 || p.dead || slow > 3.5 || !c.drv) {
        if (c.by === m || d < 24) { this.say('الشرطة', 'توقف المشتبه به. شكرًا على المساعدة أيها المواطن.', 4.5); G.police.set(0); return this.win(450, 'مكافأة الشرطة'); }
        G.hud.toast('أمسكت الشرطة بالهارب'); return this.end();
      }
      if (d > 320 || e.t > 120) { G.hud.toast('ابتعدت المطاردة'); this.end(); }
    } };
    this.say('لاسلكي الشرطة', 'سيارة هاربة في منطقتكم. من يوقفها له مكافأة.', 5.5);
  }
  /** Shoot it open and the money flies, but everybody will see it */
  van(m, traffic, fx, fz) {
    const L = this.lane('van', traffic, m, fx, fz); if (!L) return; const [c, , a] = L; a.v = 11; c.T = { ...c.T, hp: 1500 }; c.hp = 1500;
    const e = this.e = { k: 'van', a: c, t: 0, at: () => [[c.pos, 'goal']], clean: () => { c.keep = false; c.traffic = c !== m.car; }, step: () => {
      if (c.hp < 1000 || c.drv === m) {
        play.warn(); const b = c.local(0, 0, c.T.L + 1, new THREE.Vector3()); let n = 0;
        for (let i = 0; i < 9; i++) { const v = 90 + (Math.random() * 16 | 0) * 10; n += v; this.drop({ pos: new THREE.Vector3(b.x + (Math.random() - .5) * 4, b.y + .3, b.z + (Math.random() - .5) * 4) }, 'cash', v); }
        if (c.drv !== m) a.mode = 'panic'; G.police.set(Math.max(2, G.police.stars)); G.hud.toast(`انفتحت الشاحنة: نحو ‎$${n} على الأرض`); this.end();
      } else if (D(c.pos, m.pos) > 280 || e.t > 130) this.end();
    } };
    this.say('كريم', 'شاحنة نقود تمرّ قربك الآن. القرار لك، والشرطة أيضًا قريبة.', 5.5);
  }
}
