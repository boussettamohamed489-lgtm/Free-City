// Taking cover: behind walls, crates and vehicles, for the player and for everyone who shoots back.
import { clamp, wrapA } from './util.js';
import { near, raycast, collide, groundAt, los } from './physics.js';
import { G, dist2 } from './person.js';
const R = .46;
/** Four sides of a vehicle as [x, z, outward normal, half length of the side] in the world */
const carSides = c => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), W = c.T.W + .05, L = c.T.L; return [[W, 0, 1, 0, L], [-W, 0, -1, 0, L], [0, L, 0, 1, W], [0, -L, 0, -1, W]].map(([x, z, nx, nz, h]) => ({ x: c.pos.x + x * k + z * s, z: c.pos.z - x * s + z * k, nx: nx * k + nz * s, nz: -nx * s + nz * k, h })); };
const good = c => c.hp > -1 && !c.gone && !c.T.heli && !c.T.boat && !c.T.moto && (!c.vel || c.vel.lengthSq() < .3) && Math.abs(c.ph || 0) < .5;
/** The surface beside a person that hides them best: {x,z} touching point, normal towards them, how tall, how much of it each way */
export function wallAt(p, fx, fz, reach = 1.5) {
  let b = null, bs = 9; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, dx = Math.sin(a), dz = Math.cos(a), r = raycast(p.x, p.y + .6, p.z, dx, 0, dz, reach); if (!r || r.kind === 'road' || r.kind === 'sand' || Math.abs(r.ny) > .5) continue; const s = r.t - (dx * fx + dz * fz) * .7; if (s < bs) { bs = s; b = { x: p.x + dx * r.t, z: p.z + dz * r.t, nx: r.nx, nz: r.nz }; } }
  if (b) b.low = !raycast(b.x + b.nx * .3, p.y + 1.42, b.z + b.nz * .3, -b.nx, 0, -b.nz, .7);
  for (const c of G.cars) { if (!good(c) || dist2(c.pos, p) > 60) continue; for (const q of carSides(c)) { const rx = p.x - q.x, rz = p.z - q.z, o = rx * q.nx + rz * q.nz, t = rx * -q.nz + rz * q.nx; if (o < 0 || o > reach || Math.abs(t) > q.h + .3) continue; const s = o + (q.nx * fx + q.nz * fz) * .7; if (s < bs) { bs = s; b = { x: p.x - q.nx * o, z: p.z - q.nz * o, nx: q.nx, nz: q.nz, low: !(c.T.top0 > 1.7), car: c, side: q }; } } }
  return b;
}
/** Is there still something at the back of whoever stands t metres along? */
const covered = (c, x, z, y) => { if (c.car) { const q = c.side; return Math.abs((x - q.x) * -q.nz + (z - q.z) * q.nx) < q.h - .1; } const r = raycast(x, y + .6, z, -c.nx, 0, -c.nz, 1.25); return !!r && r.nx * c.nx + r.nz * c.nz > .8; };
/** One frame of the player pressed against something. False when they let go. */
export function hug(m, c, I, yaw, dt) {
  if (m.dead || m.down > 0 || m.car || m.swim || m.air || c.car && !good(c.car)) return false; const s = Math.sin(yaw), k = Math.cos(yaw), wx = I.x * k + I.y * s, wz = -I.x * s + I.y * k, tx = -c.nz, tz = c.nx, away = wx * c.nx + wz * c.nz, along = wx * tx + wz * tz;
  c.off = away > .75 ? (c.off || 0) + dt : 0; if (c.off > .22 || I.sprint && away > .2 || I.hit.has('jump')) return false; const aim = m.aim, A = Math.abs(along) > .25 ? along : 0; if (!c.peek) { c.px = m.pos.x; c.pz = m.pos.z; }
  // where the wall ends one can step out to look round it
  const probe = d => !covered(c, c.px + tx * d, c.pz + tz * d, m.pos.y); const fx = -s * tx + -k * tz, d = Math.sign(fx) || 1; if (!aim) c.edge = probe(.8) && (A >= 0 || !probe(-.8)) ? 1 : probe(-.8) ? -1 : 0; else if (!c.peek && !c.low) c.edge = probe(.95 * d) ? d : probe(-.95 * d) ? -d : 0;
  let gx = c.px, gz = c.pz; if (aim && !c.low && c.edge) { c.peek = true; gx += tx * c.edge * .85; gz += tz * c.edge * .85; } else if (aim) c.peek = true; else if (c.peek) { if (Math.hypot(m.pos.x - gx, m.pos.z - gz) < .12) c.peek = false; }
  const w = c.peek ? 0 : A * (c.low ? 1.7 : 1.9), step = Math.sign(w) * .34, ok = w && covered(c, c.px + tx * step, c.pz + tz * step, m.pos.y); let vx, vz; if (c.peek) { vx = (gx - m.pos.x) * 9; vz = (gz - m.pos.z) * 9; } else { const o = (m.pos.x - c.x) * c.nx + (m.pos.z - c.z) * c.nz; vx = (ok ? tx * w : 0) - c.nx * (o - R) * 9; vz = (ok ? tz * w : 0) - c.nz * (o - R) * 9; } const q = Math.hypot(vx, vz), mx = c.peek ? 4 : 3; if (q > mx) { vx *= mx / q; vz *= mx / q; }
  m.crouch = c.low && !aim; m.sprint = false; m.move(dt, vx, vz); const f = ok ? Math.atan2(-tx * Math.sign(w), -tz * Math.sign(w)) : Math.atan2(-c.nx, -c.nz); if (!aim) m.yaw += wrapA(f - m.yaw) * Math.min(1, dt * 10); c.side2 = c.edge; return true;
}
// ---------------------------------------------------------------- the others
const V = (x, y, z) => ({ x, y, z }), taken = (p, x, z) => G.people.some(q => q !== p && !q.dead && q.cov && (q.cov.x - x) ** 2 + (q.cov.z - z) ** 2 < 1.6);
/** A place nearby that f cannot see, from which one can lean out and fire */
export function findCover(p, f, far = 19) {
  const L = [], fy = f.pos.y + 1.4, y = p.pos.y, add = (x, z, nx, nz, o) => { if ((f.pos.x - x) * nx + (f.pos.z - z) * nz > -1) return; const a = Math.hypot(x - p.pos.x, z - p.pos.z), b = Math.hypot(x - f.pos.x, z - f.pos.z); if (a > far || b < 7 || b > 45) return; L.push({ x, z, nx, nz, s: a + Math.abs(b - (p.gun === 'thunder' || p.gun === 'twin' ? 9 : 18)) * .5, ...o }); };
  for (const c of G.cars) if (good(c) && !c.drv && dist2(c.pos, p.pos) < far * far) for (const q of carSides(c)) for (const t of c.T.top0 > 1.7 ? [-1, 1].map(e => e * (1 - .3 / q.h)) : [-.6, 0, .6]) add(q.x + q.nx * R - q.nz * q.h * t, q.z + q.nz * R + q.nx * q.h * t, q.nx, q.nz, { car: c, cx: c.pos.x, cz: c.pos.z, low: !(c.T.top0 > 1.7), ox: c.T.top0 > 1.7 ? -q.nz * Math.sign(t) * .95 : 0, oz: c.T.top0 > 1.7 ? q.nx * Math.sign(t) * .95 : 0 });
  near(p.pos.x, p.pos.z, far, b => { if (b.sl || b.y0 > y + .4 || b.y1 < y + .75) return; const w = b.x1 - b.x0, d = b.z1 - b.z0; if (Math.max(w, d) < .75) return; const low = b.y1 < y + 1.4, mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2; for (const [nx, nz, h, cx, cz] of [[1, 0, d / 2, b.x1, mz], [-1, 0, d / 2, b.x0, mz], [0, 1, w / 2, mx, b.z1], [0, -1, w / 2, mx, b.z0]]) { if (h < .3) continue; for (const e of low && h < 6 ? [-1, 0, 1] : [-1, 1]) { const t = e * Math.max(0, h - .35), tx = -nz, tz = nx; add(cx + nx * R + tx * t, cz + nz * R + tz * t, nx, nz, { low, ox: low ? 0 : tx * e * .95, oz: low ? 0 : tz * e * .95 }); } } });
  L.sort((a, b) => a.s - b.s); let n = 0; for (const c of L) { if (taken(p, c.x, c.z)) continue; if (++n > 14) break; const g = groundAt(c.x, c.z, y, .2, .6); if (Math.abs(g - y) > .8) continue; const ax = c.x - p.pos.x, az = c.z - p.pos.z, al = Math.hypot(ax, az); if (al > .6 && raycast(p.pos.x, y + .6, p.pos.z, ax / al, 0, az / al, al - .2)) continue; const q = V(c.x, y, c.z); if (collide(q, .3, 1.6, .4) && Math.hypot(q.x - c.x, q.z - c.z) > .12) continue; const F = V(f.pos.x, fy, f.pos.z); if (!c.car && los(V(c.x, g + (c.low ? .85 : 1.4), c.z), F)) continue; if (!los(V(c.x + (c.ox || 0), g + 1.5, c.z + (c.oz || 0)), F)) continue; c.y = g; return c; } return null;
}
/** Runs a fighter's use of cover. True while it is in charge of the legs. */
export function fromCover(p, dt, f, npc) {
  let c = p.cov; if (!p.gun || f.car && f.car.T.heli) { p.cov = null; return false; } p.covT = (p.covT ?? Math.random() * 1.2) - dt; const d = Math.sqrt(dist2(p.pos, f.pos));
  if (!c) { if (p.covT > 0 || d < 6 || d > 50) return false; p.covT = 2.5 + Math.random() * 2; c = p.cov = findCover(p, f); if (!c) return false; c.st = 'run'; c.t = 6; c.n = 0; }
  if (c.car && (c.car.gone || Math.hypot(c.car.pos.x - c.cx, c.car.pos.z - c.cz) > .8) || d < 4.5) { p.cov = null; p.covT = 1.5; return false; } c.t -= dt; const to = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)), run = c.st === 'run', X = c.st === 'peek' && c.ox !== undefined ? c.x + c.ox : c.x, Z = c.st === 'peek' && c.oz !== undefined ? c.z + c.oz : c.z, gap = Math.hypot(X - p.pos.x, Z - p.pos.z);
  if (run) { p.aim = p.see = false; p.crouch = false; p.pitch = 0; npc.toward(p, c.x, c.z, 5.4, dt); if (gap < .4) { c.st = 'hide'; c.t = .5 + Math.random() * .8; } else if (c.t < 0) { p.cov = null; p.covT = 3; } return true; }
  c.chk = (c.chk ?? .5) - dt; if (c.chk < 0) { c.chk = .6; const F = V(f.pos.x, f.pos.y + 1.4, f.pos.z), out = c.car ? (f.pos.x - c.x) * c.nx + (f.pos.z - c.z) * c.nz > 0 : los(V(c.x, p.pos.y + (c.low ? .85 : 1.4), c.z), F); if (out && (c.bad = (c.bad || 0) + 1) > 1) { p.cov = null; p.covT = .2; return false; } if (!out) c.bad = 0; }
  const k = gap > .06 ? Math.min(3.2, gap * 9) / gap : 0; p.move(dt, (X - p.pos.x) * k, (Z - p.pos.z) * k); if (!c.car && !k) p.stuck = 0; p.yaw += wrapA(to - p.yaw) * Math.min(1, dt * 9);
  if (c.st === 'hide') { p.crouch = c.low; p.aim = false; p.see = false; const g = p.guns[p.gun]; if (g.mag < (p.g?.mag || 10) * .5) p.reload(); if (c.t < 0 && !(p.reloadT > 0) && !(p.supp > G.time)) { if (c.n >= 3 && Math.random() < .5) { p.cov = null; p.covT = 3 + Math.random() * 4; return false; } c.st = 'peek'; c.n++; c.t = 1.3 + Math.random() * 1.3; p.think = .12; p.see = false; } return true; }
  p.crouch = false; if (p.think < 0) { p.think = .3; const e = V(p.pos.x, p.pos.y + 1.5, p.pos.z), was = p.see; p.see = los(e, V(f.pos.x, f.pos.y + (f.car ? 1.1 : f.crouch ? .95 : 1.5), f.pos.z)); if (p.see && (!was || p.fireT < 0)) p.fireT = .2 + Math.random() * .5; if (!p.see && c.t < .8) c.blind = (c.blind || 0) + 1; } if (c.t < 0 || p.supp > G.time || p.guns[p.gun].mag <= 0) { c.st = 'hide'; c.t = .8 + Math.random() * 1.5; if ((c.blind || 0) > 2) { p.cov = null; p.covT = 4; } } return true;
}
/** Rounds that crack past make people keep their heads down */
export function suppress(o, d, max, by) { for (const p of G.people) { if (p === by || p.dead || !p.cov) continue; const x = p.pos.x - o.x, y = p.pos.y + 1.2 - o.y, z = p.pos.z - o.z, t = clamp(x * d.x + y * d.y + z * d.z, 0, max + 1.5); if ((x - d.x * t) ** 2 + (y - d.y * t) ** 2 + (z - d.z * t) ** 2 < 1.7) p.supp = G.time + .5 + Math.random() * 1.1; } }
