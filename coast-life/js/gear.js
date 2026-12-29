// What a fighter carries besides the gun in hand: the slung rifle, the holster, a bat, and things to throw.
import { THREE, clamp } from './util.js';
import { G, dist2 } from './person.js';
import { gunGeo, gunMat, merge } from './weapons.js';
import { SKINS } from './skins.js';
import { groundAt, raycast, haze } from './physics.js';
import { waterAt } from './water.js';
import { play } from './audio.js';
const cy = (r, h, y, r2 = r, n = 16) => [new THREE.CylinderGeometry(r2, r, h, n), 0, y, 0], box = (w, h, d, x, y, z, c) => [new THREE.RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .3), x, y, z, c], PI = Math.PI;
const lathe = (p, c, n = 22) => [new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), 0, 0, 0, c];
const WOODY = 0x3d2415, DARK = 0x191b1c, STEEL = 0x6d7376, OLIVE = 0x383e2b, CLOTH = 0x6a5840;
/** bat: the knob sits at the origin and the barrel runs up */
export const propGeo = {
  bat: merge([lathe([[0, -.02], [.024, -.02], [.026, -.008], [.018, .004], [.0145, .02], [.0145, .27], [.018, .38], [.029, .56], [.0335, .68], [.0335, .79], [.027, .825], [0, .835]], 0x462c1b), ...[...Array(11).keys()].map(i => [...cy(.0158, .017, .03 + i * .021), i % 2 ? DARK : 0x222426])]),
  knife: merge([(() => { const s = new THREE.Shape([[-.0135, .066], [.0135, .066], [.0145, .15], [.012, .19], [.002, .238], [-.0045, .224], [-.0115, .19], [-.0135, .15]].map(q => new THREE.Vector2(...q))); return [new THREE.ExtrudeGeometry(s, { depth: .0012, bevelEnabled: true, bevelSize: .003, bevelThickness: .0016, bevelSegments: 1 }), 0, 0, -.0006, 0x9aa2a6]; })(), box(.058, .009, .016, 0, .06, 0, 0x2b2e31), box(.027, .11, .021, 0, .002, 0, DARK), ...[-.04, -.024, -.008, .008, .024, .04].map(y => box(.0285, .005, .0225, 0, y, 0, 0x2b2e31)), box(.03, .012, .024, 0, -.058, 0, STEEL)]).rotateY(PI / 2),
  frag: merge([lathe([[0, -.045], [.02, -.043], [.031, -.026], [.034, 0], [.031, .026], [.018, .042], [0, .043]], OLIVE), ...[-.024, 0, .024].map(y => [new THREE.TorusGeometry(y ? .0315 : .0345, .0016, 6, 22).rotateX(PI / 2), 0, y, 0, 0x272b1d]), [...cy(.0125, .022, .05), STEEL], box(.013, .008, .02, 0, .063, .004, STEEL), box(.011, .062, .003, 0, .035, .031, OLIVE), [new THREE.TorusGeometry(.011, .0015, 6, 16), .018, .056, 0, 0xb0843a]]),
  fire: merge([lathe([[0, -.1], [.034, -.1], [.037, -.093], [.037, .02], [.03, .045], [.015, .07], [.0135, .115], [.016, .118], [.016, .126], [0, .126]], 0x2d4a1c), lathe([[.0375, -.06], [.0378, -.06], [.0378, .0], [.0375, .0]], 0xdfe3e0), box(.018, .05, .014, 0, .142, 0, 0xdfe3e0), box(.03, .05, .006, .018, .13, .004, CLOTH)]),
  smoke: merge([[...cy(.029, .11, 0), 0x373b3f], [...cy(.0296, .02, .02), 0xdfe3e0], [...cy(.0296, .008, -.03), 0xa81c14], [...cy(.022, .01, .059), STEEL], [...cy(.011, .024, .072), STEEL], box(.012, .07, .003, .0, .045, .029, STEEL), [new THREE.TorusGeometry(.011, .0015, 6, 16), .018, .078, 0, 0xb0843a]]),
};
export const THROW = { frag: 'قنبلة يدوية', fire: 'زجاجة حارقة', smoke: 'قنبلة دخان' };
const holster = merge([box(.05, .15, .03, 0, -.045, .0, DARK), box(.056, .02, .07, 0, .02, 0, DARK), box(.012, .16, .034, -.03, .06, 0, 0x222426)]);
const SMALL = ['star', 'flash', 'titan'], q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), Q0 = new THREE.Vector3(), Q1 = new THREE.Vector3();
/** Shows the long gun on the back and the pistol on the thigh while they are not in hand */
export function carry(p) {
  const ch = p.ch; if (!ch.sling) { const mk = b => { const m = new THREE.Mesh(gunGeo.star, gunMat); m.castShadow = true; m.visible = false; b.add(m); return m; }; ch.sling = mk(ch.b.chest); ch.side = mk(ch.b.thR); ch.hol = mk(ch.b.thR); ch.hol.geometry = holster; ch.hol.position.set(.118, -.09, .0); ch.side.position.set(.122, -.035, .012); ch.side.quaternion.setFromAxisAngle(X, -PI / 2); }
  if (p.gun && !SMALL.includes(p.gun)) p.long = p.gun; else if (p.gun) p.short = p.gun; const own = p.guns || {}, longs = Object.keys(own).filter(k => gunGeo[k] && !SMALL.includes(k)), sh = SMALL.filter(k => own[k]); let a = p.gun === p.long || !own[p.long] ? longs.find(k => k !== p.gun) : p.long, b = own[p.short] ? p.short : sh[0];
  const open = !p.car || p.car.T.moto || p.car.T.boat, S = ch.sling; S.visible = !!a && open && !p.o.glide && !p.fp; if (S.visible && S.gk !== a + (p.mods?.[a]?.skin || '')) { S.gk = a + (p.mods?.[a]?.skin || ''); const g = gunGeo[a]; S.geometry = g; S.material = SKINS.gunMat(p.mods?.[a]?.skin); g.computeBoundingBox(); const B = g.boundingBox, c = (B.max.z + B.min.z) / 2; S.quaternion.setFromAxisAngle(Z, .62).multiply(q1.setFromAxisAngle(X, PI / 2)).multiply(q2.setFromAxisAngle(Z, PI / 2)); Q0.set(0, (B.max.y + B.min.y) / 2, c).applyQuaternion(S.quaternion); S.position.set(-Q0.x, .06 - Q0.y, .205 - Q0.z); }
  ch.hol.visible = !!b && open && !p.fp; ch.side.visible = ch.hol.visible && b !== p.gun; if (ch.side.visible && ch.side.gk !== b) { ch.side.gk = b; ch.side.geometry = gunGeo[b]; ch.side.material = SKINS.gunMat(p.mods?.[b]?.skin); }
}
// ---- the throw: hold to see where it will land, let go to throw
let dots; const N = 26, V = new THREE.Vector3(), M = new THREE.Matrix4();
export function aimThrow(p, fwd, on) {
  if (!dots) { dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, .5), transparent: true, opacity: .9, depthWrite: false }), N + 1); dots.frustumCulled = false; dots.visible = false; G.scene.add(dots); } dots.visible = on; if (!on) return;
  const [o, v] = launch(p, fwd); let n = 0; for (; n < N; n++) { const L = v.length(), dt = .055, d = V.copy(v).divideScalar(L), h = raycast(o.x, o.y, o.z, d.x, d.y, d.z, L * dt); if (h) { o.addScaledVector(d, h.t); break; } o.addScaledVector(v, dt); v.y -= 11 * dt; const s = clamp(o.distanceTo(G.view.pos) * .0075, .012, .14); dots.setMatrixAt(n, M.makeScale(s, s, s).setPosition(o)); } dots.setMatrixAt(n, M.makeScale(.34, .05, .34).setPosition(o)); dots.count = n + 1; dots.instanceMatrix.needsUpdate = true;
}
function launch(p, fwd) { const o = new THREE.Vector3(p.pos.x, p.pos.y + 1.65, p.pos.z), d = fwd.clone(); d.y += .28; o.addScaledVector(d, .5); return [o, d.multiplyScalar(17)]; }
export function toss(p, fwd, kind) { const [o, v] = launch(p, fwd); p.ch.s.punch = 1; G.lob(p, o, v, 130, kind === 'smoke' ? 1.7 : kind === 'fire' ? 9 : 2.4, propGeo[kind], kind); play.gust(.5); }
// ---- fire on the ground and smoke in the air
const flames = [], clouds = []; let glow, scT; const scorch = [];
export function initGear() { G.fx.scorch = (x, y, z, r) => { const g = groundAt(x, z, y + 1, .2, .6); if (Math.abs(g - y) < 1.8 && g > waterAt(x, z)) mark(x, g, z, r); }; glow = new THREE.PointLight(0xff8a35, 0, 16, 1.7); G.scene.add(glow); G.burst = (kind, p, by) => kind === 'fire' ? ignite(p, by) : smoke(p); }
function mark(x, y, z, r) { scT ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = (i % 7) * 5, R = 20 + i * 7 % 22, X = 64 + Math.cos(a) * d, Y = 64 + Math.sin(a) * d, g = q.createRadialGradient(X, Y, 1, X, Y, R); g.addColorStop(0, 'rgba(12,10,9,.34)'); g.addColorStop(1, 'rgba(12,10,9,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })(); const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: scT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.set(x, y + .025, z); m.renderOrder = 2; G.scene.add(m); scorch.push(m); if (scorch.length > 6) { const o = scorch.shift(); G.scene.remove(o); o.geometry.dispose(); o.material.dispose(); } }
export function ignite(p, by, R = 2.7, n = 11) {
  play.glass(p); play.whoof(p); G.fx.shards(p, 0, 1, 0, 6); for (let i = 0; i < 9; i++) { const a = i * .7, v = 3 + Math.random() * 3; G.fx.bl.add(p.x, p.y + .35, p.z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.5, s: .5, s1: 1.5, h: 1.3, cool: .7, life: .9, drag: 3.4, rise: 2, c: [.08, .07, .06] }); } let wet = 0;
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = R * Math.sqrt(i / n), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = groundAt(x, z, p.y + .6, .1, .6); if (y < waterAt(x, z) - .02) { wet++; continue; } if (Math.abs(y - p.y) > 2) continue; if (raycast(p.x, p.y + .35, p.z, (x - p.x) / (r || 1), 0, (z - p.z) / (r || 1), r)) continue; flames.push({ x, y, z, t: 7 + Math.random() * 5, by, k: .6 + Math.random() * .6 }); if (flames.length > 44) flames.shift(); }
  if (wet < n) mark(p.x, groundAt(p.x, p.z, p.y + .6, .1, .6), p.z, R * 1.25); G.noise?.(by, 45, true);
}
function smoke(p) { const h = { x: p.x, y: p.y + 1.2, z: p.z, r: .5, t: 15 }; clouds.push(h); haze.push(h); play.hiss(p); }
const fire = (x, y, z, k, s) => G.fx.bl.flame(x, y + .1, z, s * k * 1.15);
let tickT = 0;
export function stepGear(dt) {
  let bx = 0, bz = 0, by = 0, n = 0; tickT -= dt; const hot = tickT <= 0; if (hot) tickT = .25;
  for (let i = flames.length - 1; i >= 0; i--) { const f = flames[i]; f.t -= dt; if (f.t < 0) { flames.splice(i, 1); continue; } const k = f.k * clamp(f.t / 2, .25, 1), r = Math.random; if (r() < dt * 17) fire(f.x + (r() - .5) * .7, f.y + .12, f.z + (r() - .5) * .7, k, .62); if (r() < dt * 1.3) G.fx.bl.smoke(f.x, f.y + 1.2, f.z, .5, { a: .34 }); bx += f.x; by += f.y; bz += f.z; n++;
    if (hot) { for (const p of G.people) if (!p.dead && !p.car && !p.swim && dist2(p.pos, f) < .95 && Math.abs(p.pos.y - f.y) < 1.2) { if (!p.burn) p.burnBy = f.by; p.burn = Math.max(p.burn || 0, 2.6); } for (const c of G.cars) if (c.hp > 0 && dist2(c.pos, f) < (c.T.L * .8) ** 2 && Math.abs(c.pos.y - f.y) < 1.5) c.damage(5, f.by, G); } }
  for (const p of G.people) if (p.burn > 0) { p.burn -= dt; if (p.swim || p.gone) { p.burn = 0; continue; } if (Math.random() < dt * 26) fire(p.pos.x + (Math.random() - .5) * .4, p.pos.y + (p.dead ? .15 : .3 + Math.random() * 1.1), p.pos.z + (Math.random() - .5) * .4, .8, .42); if (hot && !p.dead) { G.hurt(p, p === G.me ? 3.5 : 7, p.burnBy, false, 'حريق'); if (p.npc && p.role === 'ped') G.npc.scare(p, p.burnBy?.pos || p.pos, p.burnBy); } }
  if (glow) { const w = n ? 26 + Math.sin(G.time * 23) * 5 + Math.sin(G.time * 37) * 4 : 0; glow.intensity += (w * Math.min(1, n / 6) - glow.intensity) * Math.min(1, dt * 9); if (n) glow.position.set(bx / n, by / n + 1.3, bz / n); }
  for (let i = clouds.length - 1; i >= 0; i--) { const c = clouds[i]; c.t -= dt; c.r = Math.min(4.3, c.r + dt * 1.7) * (c.t < 3 ? .995 : 1); if (c.t < 0) { clouds.splice(i, 1); haze.splice(haze.indexOf(c), 1); continue; } if (c.t > 1.8 && Math.random() < dt * 32) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * c.r * .8, g = .2 + Math.random() * .16; G.fx.add(c.x + Math.cos(a) * r, c.y - .6 + Math.random() * 1.9, c.z + Math.sin(a) * r, Math.cos(a) * .3, .15, Math.sin(a) * .3, g, g, g * 1.02, .5, 1.9 + Math.random() * 1.4, 2.8, 0, .7); } }
}
