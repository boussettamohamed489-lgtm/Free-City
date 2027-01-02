// People who see you break or steal: the brave ones come for you, the others ring the police. Nobody saw it, nothing happens.
import { HEROES } from './chars.js'; import { wrapA } from './util.js';
export class Witness {
  constructor(G, W, A) { this.G = G; this.W = W; this.A = A; this.lt = -99; }
  /** Does P see the spot where you are? */
  sees(P, x, z, r = 24) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > r) return 0; if (d > 6 && Math.abs(wrapA(Math.atan2(dx, dz) - P.yaw)) > 1.55) return 0; return d < 1.5 || this.W.ray(P.x, P.y + 1.5, P.z, dx / d, 0, dz / d, d) > d - 1.4 ? d + .01 : 0; }
  /** k: thief or breaker. n: stars when somebody gets through to the police. Gives how many saw it. */
  crime(k, n = 1, not) { const { me, life } = this.G, L = []; for (const P of life.peds) { if (P === not || P.keep || P.inn || /down|flee|fight|call|hurt/.test(P.st)) continue; const d = this.sees(P, me.pos.x, me.pos.z); if (d) L.push([d, P]); } L.sort((a, b) => a[0] - b[0]); let f = 0, c = 0; const h = this.G.bonds?.get('hood') ?? 50; if (L.length) { this.G.bonds?.add('hood', -5, 4, 'crime'); this.G.bonds?.add('cop', -2, 4, 'crime2'); } for (const [, P] of L.slice(0, h < 30 ? 6 : 4)) { if (h > 75 && Math.random() < .45) continue; const b = this.brave(P) && f < 2; if (b) f++; else if (c++ > 1) continue; this.react(P, k, n, b); } return L.length; }
  brave(P) { return !(this.A.gun() || this.G.stars > 1) && (P.bv ??= Math.random() < (HEROES[P.f.id]?.f ? .15 : .55)); }
  react(P, k, n = 1, b = this.brave(P)) { P.kd = k; P.kn = n; P.nt = 0; P.fy = null; P.want = null; P.face = 0; P.hn = 0; P.ht = .25; P.f.mvn = null; if (b) { P.st = 'fight'; P.w = 16; this.A.shout(P, k); } else { P.st = 'call'; P.w = 12; P.ct = 0; } }
  call(P) { P.st = 'call'; P.w = 12; P.ct = 0; P.nt = 0; }
  done(P) { P.st = 'flee'; P.w = 4; P.fy = null; const t = this.at(); P.yaw = Math.atan2(P.x - t.x, P.z - t.z); }
  at() { const m = this.G.me; return m.car ? m.car.pos : m.pos; }
  /** One step of an angry or a frightened witness; gives the walking speed. */
  go(P, dt) { const { me, life } = this.G, t = this.at(), dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), turn = (a, k = 8) => { P.yaw += wrapA(a - P.yaw) * Math.min(1, dt * k); }; if (me.inn || me.pose || P.w < 0) { this.done(P); return 0; }
    if (P.st === 'call') { if (!P.ct && d < 8 && P.w > 9) { P.nt -= dt; if (P.nt <= 0) { P.nt = .25; P.fy = life.freeWay(P, to + Math.PI); } turn(P.fy ?? to + Math.PI); return 4.6; } if (!P.ct) { P.f.go('phone', 5.2); this.A.shout(P, 'callpol'); if (this.G.t - this.lt > 9) { this.lt = this.G.t; this.G.toast('كاين اللي كيعيّط للبوليس. حبسو ولا بعّد!'); } } P.ct += dt; turn(to, 5); if (P.ct > 4.2) { this.A.wanted(P.kn, 'عيّطو عليك للبوليس'); this.done(P); } return 0; }
    const c = me.car, r = c ? c.T.W / 2 + .75 : 1.25; if (d > 32) { this.call(P); return 0; } P.nt -= dt; if (P.nt <= 0) { P.nt = .2; P.fy = d > 2.5 ? life.freeWay(P, to) : to; } turn(P.fy ?? to, 10); if (d > r) return d > 4 ? 5.1 : 3.4; P.ht -= dt; if (P.ht < 0) { P.ht = 1.05; P.hn++; P.f.act(P.hn % 2 ? 'Punch_Right' : 'Punch_Left', 1.4); setTimeout(() => { if (P.st !== 'fight') return; const q = this.at(), e = Math.hypot(q.x - P.x, q.z - P.z); if (e > r + .5) return; this.A.struck(P, Math.sin(P.yaw), Math.cos(P.yaw)); }, 240); if (P.hn > 3) { if (this.G.stars) this.done(P); else this.call(P); } } return 0; }
}
