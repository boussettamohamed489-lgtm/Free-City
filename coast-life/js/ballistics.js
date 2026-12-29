// What happens around a shot: ricochets, rounds that go through, wounded limbs, spent magazines, a smoking barrel, the echo of the street.
import { THREE, clamp } from './util.js';
import { G, dist2 } from './person.js';
import { gunSplit, gunMat, GUNS } from './weapons.js';
import { groundAt, raycast } from './physics.js';
import { play } from './audio.js';
const D = new THREE.Vector3(), E = new THREE.Vector3(), A = new THREE.Vector3(), Q1 = new THREE.Quaternion(), mags = [], TUBE = { thunder: .46, volcano: .58, titan: .34, twin: .62 };
export const tube = k => TUBE[k];
/** After a hit has been dealt with: does the round fly on? h is a copy of the hit */
export function onward(who, h, e, g, d, deep) {
  if (deep > 1 || g.beam || g.lob) return;
  if (h.who) { if (g.ammo !== 'heavy' || g.dmg < 26 || Math.random() > (g.dmg > 60 ? 1 : .45)) return; E.copy(e).addScaledVector(d, .75); D.copy(d); go(who, g, .5, deep); return; }
  const n = h.nx * d.x + h.ny * d.y + h.nz * d.z, k = h.car ? 'metal' : h.kind;
  if ((k === 'wood' || k === 'leaf') && !h.car && !g.pellets) { const T = k === 'leaf' ? 2.2 : .5; E.copy(e).addScaledVector(d, T); const b = raycast(E.x, E.y, E.z, -d.x, -d.y, -d.z, T); if (b && b.t > .02 && b.t < T && b.kind === k) { E.addScaledVector(d, -b.t + .03); D.copy(d); if (k === 'wood') G.fx.impact(E.x, E.y, E.z, { kind: 'wood', nx: d.x, ny: d.y, nz: d.z }); go(who, g, k === 'leaf' ? .9 : .55, deep); } return; }
  if (n < 0 && -n < (k === 'metal' ? .5 : .32) && k !== 'sand' && k !== 'wood' && k !== 'leaf' && !h.glass && Math.random() < (g.pellets ? .12 : .7)) { D.set(d.x - 2 * n * h.nx, d.y - 2 * n * h.ny, d.z - 2 * n * h.nz); const j = .09; D.x += (Math.random() - .5) * j; D.y += (Math.random() - .3) * j; D.z += (Math.random() - .5) * j; D.normalize(); E.copy(e).addScaledVector(D, .08); G.fx.spark(e.x, e.y, e.z, D.x, D.y, D.z, 7); play.ric?.(e); go(who, g, .35, deep); }
}
function go(who, g, k, deep) { const f = E.clone(), d = D.clone(), h = G.trace(f, d, 90, who), e = f.clone().addScaledVector(d, h.t); G.fx.tracer(f, e); if (h.kind) who.land(h, e, { ...g, dmg: g.dmg * k }, d, f, deep + 1); }
/** Legs give way, a hit gun hand lets go */
export function limb(p, e, dm, by) {
  if (p === G.me || p.dead || p.car || p.boss || p.role === 'ally' || p.keep && p.role !== 'gang') return; const h = (e.y - p.pos.y) / (p.crouch ? .7 : 1), x = (e.x - p.pos.x) * Math.cos(p.yaw) - (e.z - p.pos.z) * Math.sin(p.yaw);
  if (h < .84) { p.limp = 14; if (Math.random() < .25 + dm / 45 && !(p.down > 0)) { p.down = 1.2; p.ch.hitA = Math.atan2(by.pos.x - p.pos.x, by.pos.z - p.pos.z) - p.yaw + Math.PI; } }
  else if (h < 1.42 && x > .1 && p.gun && Math.random() < .3 + dm / 90) { const id = p.gun; G.drop?.(p, 'gun', id); p.equip(null); if (p.guns) delete p.guns[id]; p.rearm = id !== 'star' || p.role === 'cop' ? 2.4 + Math.random() * 1.5 : 0; p.ch.hit(1.2, 26); G.fx.spark(e.x, e.y, e.z, 0, .5, 0, 5); }
}
/** The empty magazine leaves the gun */
export function dropMag(p) {
  const id = p.gun, ch = p.ch; if (TUBE[id] || id === 'hawk' || GUNS[id].beam || !ch.gm.visible) return; let m = mags.length > 9 ? mags.shift() : null; if (!m) { m = { o: new THREE.Mesh(gunSplit.star.mag, gunMat), v: new THREE.Vector3(), c: new THREE.Vector3() }; m.o.castShadow = true; m.o.matrixAutoUpdate = true; G.scene.add(m.o); }
  m.o.visible = true; m.o.geometry = gunSplit[id].mag; m.o.material = ch.gm.material; ch.gm.updateWorldMatrix(true, false); ch.gm.matrixWorld.decompose(m.o.position, m.o.quaternion, m.o.scale); m.o.geometry.computeBoundingBox(); m.o.geometry.boundingBox.getCenter(m.c); m.v.set(p.vel.x * .5 + (Math.random() - .5) * .5, -.4, p.vel.z * .5 + (Math.random() - .5) * .5); m.w = 2 + Math.random() * 3; m.ax = new THREE.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize(); m.t = 25; m.on = 0; mags.push(m);
}
let echoT = 0, smoke = 0;
export function stepShots(dt, me) {
  for (let i = mags.length - 1; i >= 0; i--) { const m = mags[i], o = m.o; if ((m.t -= dt) < 0) { o.visible = false; continue; } if (m.on) continue; m.v.y -= 9.8 * dt; A.copy(m.c).applyQuaternion(o.quaternion).add(o.position); const g = groundAt(A.x, A.z, A.y + .1, .03, .3) + .022; Q1.setFromAxisAngle(m.ax, m.w * dt); o.quaternion.premultiply(Q1); A.addScaledVector(m.v, dt); if (A.y < g && m.v.y < 0) { A.y = g; if (m.v.y < -1) { play.magDrop?.(A); m.v.y *= -.25; m.v.x *= .5; m.v.z *= .5; m.w *= .6; } else { m.on = 1; E.set(1, 0, 0).applyQuaternion(o.quaternion); if (Math.abs(E.y) < .1) E.y = .1; Q1.setFromUnitVectors(E, D.set(0, Math.sign(E.y), 0)); o.quaternion.premultiply(Q1); A.y = groundAt(A.x, A.z, A.y + .1, .03, .3) + .014; } } o.position.copy(m.c).applyQuaternion(o.quaternion).negate().add(A); }
  for (const p of G.people) { if (p.limp > 0) p.limp -= dt; if (p.rearm > 0 && !p.dead && !(p.down > 0) && (p.rearm -= dt) <= 0) { p.give('star', 60); p.equip('star'); if (p.gunId) p.gunId = 'star'; } }
  // barrel smoke once a long burst ends
  const n = me.shotN || 0, since = G.time - (me.shotT || 0); if (me.gun && since > .12 && since < 1.6 && n > 7 && !me.car && !G.in && (smoke -= dt) < 0) { smoke = .05; me.muzzle(A); G.fx.add(A.x, A.y, A.z, (Math.random() - .5) * .08, .35, (Math.random() - .5) * .08, .62, .61, .6, .16 * (1 - since / 1.6), .05, .9, 0, .22); }
  if ((echoT -= dt) < 0) { echoT = .6; if (G.in) play.space(3.5, .5); else { let s = 0, c = 0; for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, h = raycast(me.pos.x, me.pos.y + 2.2, me.pos.z, Math.cos(a), .12, Math.sin(a), 90); if (h && h.kind !== 'sand' && h.kind !== 'road') { s += h.t; c++; } } play.space(c ? s / c : 90, c ? .1 + c * .05 : .05); } }
}
G.onward = onward; G.limb = limb; G.dropMag = dropMag; G.tube = tube;
