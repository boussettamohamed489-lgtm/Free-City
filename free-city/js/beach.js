// Life on the sand: two volleyball courts with a real game going, and people out for a run by the water
import { THREE, wrapA, pick, clamp } from './util.js';
import { heightAt } from './map.js';
import { G, dist2 } from './person.js';
import { play } from './audio.js';
export const COURTS = [[604, -120], [604, 170]], HL = 8, HW = 4;
const GR = 9.81, TOP = 2.15, kit = ['sport', 'hood', 'botb', 'najm'];
export class Beach {
  constructor(scene, lite) {
    this.scene = scene; this.lite = lite; this.g = []; this.run = []; this.t = 0; const tape = new THREE.MeshLambertMaterial({ color: 0x2f6fc0, side: THREE.DoubleSide }), wood = new THREE.MeshLambertMaterial({ color: 0x8a6a48 });
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const q = cv.getContext('2d'); q.strokeStyle = '#1d1f22'; q.lineWidth = 5; q.strokeRect(0, 0, 64, 64); const nt = new THREE.CanvasTexture(cv); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(80, 9); const net = new THREE.MeshLambertMaterial({ map: nt, transparent: true, alphaTest: .25, side: THREE.DoubleSide });
    const bg = new THREE.SphereGeometry(.12, 18, 12), C = [], P = bg.attributes.position, cols = [[.95, .93, .86], [.95, .72, .1], [.1, .3, .75]]; for (let i = 0; i < P.count; i++) C.push(...cols[Math.floor((Math.atan2(P.getZ(i), P.getX(i)) / 6.2832 + 1) * 6 + Math.abs(P.getY(i)) * 9) % 3]); bg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const bm = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const [x, z] of COURTS) {
      const s = new THREE.Group(), y0 = heightAt(x, z); for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 3.2, 8), wood); m.position.set(x + e * (HW + .5), heightAt(x + e * (HW + .5), z) + 1.1, z); m.castShadow = true; s.add(m); }
      const n = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + 1, 1), net); n.position.set(x, y0 + 1.95, z); s.add(n); for (const h of [1.45, 2.45]) { const t = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 1, .06, .02), new THREE.MeshLambertMaterial({ color: h > 2 ? 0xf2efe6 : 0x2f6fc0 })); t.position.set(x, y0 + h, z); s.add(t); }
      const v = [], ix = [], line = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), k = Math.ceil(L / .8), nx = (bz - az) / L * .035, nz = -(bx - ax) / L * .035; for (let i = 0; i <= k; i++) { const X = ax + (bx - ax) * i / k, Z = az + (bz - az) * i / k, b = v.length / 3; v.push(X - nx, heightAt(X, Z) + .025, Z - nz, X + nx, heightAt(X, Z) + .025, Z + nz); if (i < k) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } };
      line(x - HW, z - HL, x + HW, z - HL); line(x - HW, z + HL, x + HW, z + HL); line(x - HW, z - HL, x - HW, z + HL); line(x + HW, z - HL, x + HW, z + HL); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); lg.setIndex(ix); lg.computeVertexNormals(); const lm = new THREE.Mesh(lg, tape); lm.receiveShadow = true; s.add(lm);
      const ball = new THREE.Mesh(bg, bm); ball.castShadow = true; ball.visible = false; s.add(ball); s.traverse(o => { if (o !== ball) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); scene.add(s); this.g.push({ x, z, y: y0, ball, v: new THREE.Vector3(), p: null, side: 0, touch: 0, at: null, T: 0, wait: 0, score: [0, 0], s });
    }
  }
  /** Sends the ball so that it comes down to reach height at (x, z) after T seconds */
  send(c, x, z, T) { const b = c.ball.position, y = heightAt(x, z) + TOP; c.v.set((x - b.x) / T, (y - b.y + .5 * GR * T * T) / T, (z - b.z) / T); c.at = [x, z]; c.T = T; }
  serve(c) { const p = c.p[c.side * 2 + (Math.random() * 2 | 0)]; c.ball.position.set(p.pos.x, p.pos.y + TOP, p.pos.z); c.touch = 3; c.by = p; this.hit(c, p); }
  hit(c, p) {
    const s = c.side ? 1 : -1, over = c.touch >= 2 || Math.random() < .25; if (p) p.up = .34; play.thud(c.ball.position, .3); if (over) { c.side = 1 - c.side; c.touch = 0; const t = c.side ? 1 : -1; this.send(c, c.x + (Math.random() - .5) * 6.6, c.z + t * (2.4 + Math.random() * 4.6), 1.25 + Math.random() * .35); } else { c.touch++; this.send(c, c.x + (Math.random() - .5) * 5, c.z + s * (1.4 + Math.random() * 2.6), 1.15 + Math.random() * .3); }
    const q = c.p.slice(c.side * 2, c.side * 2 + 2).filter(o => o !== p); c.who = q.sort((a, b) => dist2(a.pos, { x: c.at[0], z: c.at[1] }) - dist2(b.pos, { x: c.at[0], z: c.at[1] }))[0]; c.miss = Math.random() < .1; c.meT = 0;
  }
  open(c) {
    c.p = [0, 1, 2, 3].map(i => { const t = i < 2 ? -1 : 1, k = this.lite ? {} : { top: i % 2 ? 'sport' : kit[i], pants: 'sport' }, p = G.npc.make({ m: pick(['bota', 'botb', 'botc', 'botd', 'reem', 'najm']), tint: t < 0 ? 0xffd9b0 : 0xb9d8ff, w: k }, c.x + (i % 2 ? 1.9 : -1.9), c.z + t * 4.2, t < 0 ? Math.PI : 0, 'beach'); p.home = [p.pos.x, p.pos.z]; p.up = 0; p.ai = (o, dt) => this.play(c, o, dt); return p; }); c.wait = 1; c.ball.visible = true; c.live = false;
  }
  close(c, scared) { for (const p of c.p) { if (p.gone) continue; p.ai = null; p.o.hands = false; if (scared) { p.role = 'ped'; if (!p.dead && p.st !== 'flee') { p.st = 'flee'; p.think = 9; p.goal = [p.pos.x - 60, p.pos.z + (Math.random() - .5) * 80]; } } else p.free(); } c.p = null; c.live = false; c.rest = G.time + (scared ? 90 : 0); if (!scared) c.ball.visible = false; }
  play(c, p, dt) {
    p.up -= dt; p.o.hands = p.up > 0 || c.live && c.who === p && c.T < .45; const b = c.ball.position; let x = p.home[0], z = p.home[1], sp = 0; if (c.live && c.who === p) { x = c.at[0]; z = c.at[1]; if (c.miss) { x += 1.7; z += .8; } } const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz); if (d > .22) sp = Math.min(c.who === p ? 5 : 2.4, d * 5); const a = Math.atan2(-(b.x - p.pos.x), -(b.z - p.pos.z)); p.yaw += wrapA(a - p.yaw) * Math.min(1, dt * 8); p.move(dt, dx / (d || 1) * sp, dz / (d || 1) * sp);
  }
  step(c, dt) {
    const b = c.ball.position, m = G.me, fl = heightAt(b.x, b.z) + .12;
    if (c.p && c.p.some(p => p.dead || p.gone || p.down > 0 || p.st === 'flee')) return this.close(c, true);
    if (c.wait > 0 && c.p) { if ((c.wait -= dt) <= 0) { c.live = true; this.serve(c); } }
    if (c.live || b.y > fl + .02 || c.v.lengthSq() > .02) {
      c.v.y -= GR * dt; b.addScaledVector(c.v, dt); c.ball.rotation.x += c.v.z * dt * 3; c.ball.rotation.z -= c.v.x * dt * 3; c.T -= dt; c.meT = (c.meT || 0) - dt;
      if (!m.car && !m.dead && c.meT < 0 && b.y < m.pos.y + 2.4 && b.y > m.pos.y && Math.hypot(b.x - m.pos.x, b.z - m.pos.z) < 1.05) { // the player joins in
        if (c.live) { const s = m.pos.z > c.z ? 1 : 0; c.side = s; c.touch = 2; this.hit(c, null); this.good = (this.good || 0) + 1; if (this.good === 1 || this.good % 5 === 0) G.hud.toast(this.good === 1 ? 'ضربة جميلة! ابقَ والعب معهم' : `${this.good} ضربات!`); } else { const k = Math.hypot(m.vel.x, m.vel.z); c.v.set(-Math.sin(m.yaw) * (2.5 + k), 3 + k * .4, -Math.cos(m.yaw) * (2.5 + k)); play.thud(b, .3); } c.meT = .5;
      } else if (c.live && c.T <= 0 && !c.miss && c.who && Math.hypot(c.who.pos.x - b.x, c.who.pos.z - b.z) < 1.2) { b.set(c.at[0], heightAt(...c.at) + TOP, c.at[1]); this.hit(c, c.who); }
      if (b.y < fl) { b.y = fl; if (Math.abs(c.v.y) > 1) G.fx.puff(b.x, fl - .08, b.z, 4, { c: [.62, .53, .38], s: .18, a: .4, v: .6, up: .7, life: .5, g: -3 }); c.v.y *= -.34; c.v.x *= .55; c.v.z *= .55; if (Math.abs(c.v.y) < .5) { c.v.set(0, 0, 0); } if (c.live) { c.live = false; c.score[1 - c.side]++; c.side = 1 - c.side; c.wait = 2.6; for (const p of c.p.slice(c.side * 2, c.side * 2 + 2)) p.up = 1.4; } }
    }
  }
  update(dt, me, env) {
    const day = env.h > 6.8 && env.h < 19.4 && env.w.rain < .4; for (const c of this.g) { const r = Math.hypot(me.x - c.x, me.z - c.z); c.s.visible = r < 330; if (!c.p && day && r < 95 && G.time > (c.rest || 0) && !G.police.stars) this.open(c); else if (c.p && (r > 125 || !day)) this.close(c); if (c.p || c.live || c.ball.visible && r < 130) this.step(c, dt); }
    if ((this.t -= dt) < 0) { this.t = 1.5; this.run = this.run.filter(p => { if (p.gone || p.dead || p.st === 'flee') { if (!p.gone) { p.ai = null; p.role = 'ped'; } return false; } if (dist2(p.pos, me) > 1.6e4) { p.free(); return false; } return true; });
      if (day && me.x > 470 && Math.abs(me.z) < 520 && this.run.length < (this.lite ? 1 : 3)) { const s = Math.random() < .5 ? 1 : -1, z = clamp(me.z - s * (62 + Math.random() * 30), -500, 520), x = 586 + Math.random() * 6, p = G.npc.make({ m: pick(['bota', 'botb', 'reem', 'najm']), tint: 0xffffff, w: this.lite ? {} : { top: 'sport', pants: 'sport' } }, x, z, s > 0 ? Math.PI : 0, 'beach'); const v = 3.3 + Math.random(); p.ai = (o, d) => { if (Math.abs(o.pos.z) > 515) { o.free(); return; } G.npc.toward(o, x, o.pos.z + s * 8, v, d); }; this.run.push(p); } }
  }
}
