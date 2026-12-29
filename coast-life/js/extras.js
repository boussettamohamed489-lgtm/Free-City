// Things to do for their own sake: stunt ramps with a trackside camera, and thirty golden palms hidden around town.
import { THREE, clamp, rng } from './util.js';
import { G, dist2 } from './person.js';
import { addBox, groundAt, near, raycast } from './physics.js';
import { heightAt, HILL } from './map.js';
import { merge } from './weapons.js';
import { play } from './audio.js';
const L = 11, W = 5.2, H = 2.5, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// x, z, direction of travel (0 north, 1 east, 2 south, 3 west), name
export const JUMPS = [[52, -600, 1, 'ساحة الطائرات'], [-140, -756, 3, 'طرف المطار'], [340, -540, 1, 'خلف المطار'], [-500, 576, 1, 'رصيف الحاويات'], [-272, 576, 1, 'مخازن الميناء'], [-150, 576, 3, 'بوابة الميناء'], [592, -200, 0, 'رمال الشمال'], [604, 560, 2, 'شاطئ الجنوب'], [614, -384, 0, 'المدرجات'], [-632, 252, 0, 'سفح التلال'], [136, 552, 1, 'الكورنيش'], [-512, -552, 3, 'خلف الفلل']];
const PAL = 30, PRIZE = { 10: 2500, 20: 6000, 30: 20000 };
const up = t => H * Math.pow(clamp(t, 0, 1), 1.35), box = (w, h, d, x, y, z, c, rx = 0) => [new THREE.BoxGeometry(w, h, d).rotateX(rx), x, y, z, c];
/** Timber deck on a scaffold, travelling towards -z, the lip at z = -L/2 */
function rampGeo() {
  const P = [], N = 22; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, y = (up(a) + up(b)) / 2, sl = Math.atan2(up(b) - up(a), L / N); P.push(box(W, .05, L / N * 1.01 / Math.cos(sl) - .012, 0, y - .025, L / 2 - (a + b) / 2 * L, i > N - 4 ? (i % 2 ? 0xd8b21a : 0x1a1a1a) : [0x8a6a45, 0x7d5f3d, 0x957350][i * 7 % 3], sl)); for (const s of [-1, 1]) P.push(box(.1, .1, L / N * 1.05 / Math.cos(sl), s * (W / 2 - .02), y + .05, L / 2 - (a + b) / 2 * L, i % 2 ? 0xb52a20 : 0xe9e6df, sl)); }
  const pole = (x0, y0, z0, x1, y1, z1, c = 0x8b9195) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), l = d.length(), g = new THREE.CylinderGeometry(.03, .03, l, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); P.push([g, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c]); };
  const zs = [.3, .5, .7, .85, .99]; zs.forEach((t, i) => { const z = L / 2 - t * L, y = up(t) - .06; for (const s of [-1, 0, 1]) pole(s * (W / 2 - .15), 0, z, s * (W / 2 - .15), y, z); pole(-W / 2 + .15, y - .06, z, W / 2 - .15, y - .06, z); if (i) { const q = zs[i - 1], Z = L / 2 - q * L; for (const s of [-1, 1]) pole(s * (W / 2 - .15), .08, z, s * (W / 2 - .15), up(q) - .08, Z); } }); pole(-W / 2 + .15, .1, -L / 2 + .11, W / 2 - .15, H - .2, -L / 2 + .11); pole(W / 2 - .15, .1, -L / 2 + .11, -W / 2 + .15, H - .2, -L / 2 + .11); return merge(P);
}
function palmGeo() { // the statuette: a round foot, a leaning trunk, seven fronds
  const P = [[new THREE.CylinderGeometry(.13, .16, .06, 20), 0, .03, 0], [new THREE.CylinderGeometry(.1, .12, .05, 20), 0, .085, 0]]; for (let i = 0; i < 9; i++) P.push([new THREE.CylinderGeometry(.028 - i * .0012, .034 - i * .0012, .052, 9), Math.pow(i / 9, 2) * .06, .13 + i * .045, 0]);
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, r = t * .22, y = .545 + Math.sin(t * 2.3) * .055 - t * t * .11; P.push([new THREE.BoxGeometry(.052, .008, .05 * (1.25 - Math.abs(t - .45))).rotateZ(.75 - t * 1.75).rotateY(-a), .06 + Math.cos(a) * r, y, Math.sin(a) * r]); } } for (const a of [0, 2.1, 4.2]) P.push([new THREE.SphereGeometry(.022, 8, 6), .06 + Math.cos(a) * .03, .515, Math.sin(a) * .03]); return merge(P.map(q => [...q, 0xffffff]));
}
const clear = (x, z, y, r) => { let ok = true; near(x, z, r, b => { if (b.y1 > y + .3 && b.y0 < y + 1.8 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) ok = false; }); return ok; };
export class Extras {
  constructor(scene, S, game, mat) {
    this.g = game; const sv = this.sv = game.sv; sv.jumps ||= {}; sv.palms ||= []; this.k = 1; this.fly = null; this.arm = null; const g = rampGeo();
    this.jumps = JUMPS.map(([x, z, d, n], i) => { const [a, b] = DIR[d], y = heightAt(x, z), hx = a ? L / 2 : W / 2, hz = a ? W / 2 : L / 2, m = new THREE.Mesh(g, mat); m.position.set(x, y - .02, z); m.rotation.y = -d * Math.PI / 2; m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(); m.matrixAutoUpdate = false; scene.add(m); const bx = addBox(x - hx, y - 1, z - hz, x + hx, y + H, z + hz, 'wood'); bx.sl = (X, Z) => y + up(((X - x) * a + (Z - z) * b) / L + .5); return { i, x, z, y, d, n, a, b, m }; });
    // the palms stand where few people look
    const r = rng(777), at = [], put = (x, z, y0, far = 70) => { const y = groundAt(x, z, y0 ?? heightAt(x, z) + .2, .15, .4); if (y < -.6 || heightAt(x, z) === 0 || at.some(p => Math.hypot(p.x - x, p.z - z) < far) || !clear(x, z, y, .45)) return false; at.push({ x, y, z }); return true; }, from = (list, n, f) => { for (let k = 0, c = 0; k < 400 && c < n && list?.length; k++) { const v = f(list[Math.floor(r() * list.length)]); if (v && put(...v)) c++; } };
    from(S.dump?.it, 9, t => [t.x + (r() - .5) * 9, t.z + (r() - .5) * 2.6, undefined, 160]); from(S.pool, 5, p => [r() < .5 ? p[0] - .9 : p[2] + .5, p[3] + .4, undefined, 90]); from(S.umb?.it, 4, t => [t.x + .5, t.z + .6, undefined, 170]); from(HILL, 4, p => [p[0] + (r() - .5) * 26, p[1] + (r() - .5) * 26, undefined, 160]); from(S.palm?.it, 40, t => at.length < 28 && [t.x + 1 + r(), t.z + (r() - .5) * 3, undefined, 190]); put(-90, -776); put(420, -770);
    this.p = at.slice(0, PAL).map((p, i) => ({ ...p, i })); this.mat = new THREE.MeshStandardMaterial({ color: 0xffb52e, metalness: 1, roughness: .22, emissive: 0x7a4a08, emissiveIntensity: .5 }); this.M = new THREE.InstancedMesh(palmGeo(), this.mat, 6); this.M.count = 0; this.M.frustumCulled = false; this.M.castShadow = true; scene.add(this.M); this.t = 0; this.near = []; this.ch = 0;
  }
  get got() { return this.sv.palms.length; } get done() { return Object.keys(this.sv.jumps).length; }
  update(dt, raw) {
    const m = G.me, p = m.pos; if (m.dead || G.in) { this.k = 1; this.fly = null; return; }
    if ((this.t -= dt) < 0) { this.t = .5; this.near = this.p.filter(q => !this.sv.palms.includes(q.i) && dist2(q, p) < 130 * 130).slice(0, 6); }
    const T = G.time, O = this.O ||= new THREE.Object3D(); let n = 0, best = 1e9; for (const q of this.near) { const d = Math.hypot(q.x - p.x, q.z - p.z, (q.y - p.y) * 1.2); if (d < (m.car ? 2.6 : 1.4)) { this.take(q); break; } best = Math.min(best, d); O.position.set(q.x, q.y + .5 + Math.sin(T * 2 + q.i) * .07, q.z); O.rotation.set(0, T * 1.4 + q.i, 0); O.scale.setScalar(1.15); O.updateMatrix(); this.M.setMatrixAt(n++, O.matrix); if (Math.random() < dt * 3 && d < 60) G.fx?.add?.(q.x + (Math.random() - .5) * .6, q.y + .5 + Math.random() * .7, q.z + (Math.random() - .5) * .6, 0, .25, 0, 2.2, 1.5, .5, .8, .05, .9); } this.M.count = n; this.M.instanceMatrix.needsUpdate = true;
    if (best < 28 && (this.ch -= dt) < 0) { this.ch = .5 + best * .07; play.shine?.(clamp(1 - best / 30, .1, 1)); }
    this.jump(dt, raw, m);
  }
  take(q) { const s = this.sv; s.palms.push(q.i); this.t = 0; this.near = this.near.filter(v => v !== q); const n = s.palms.length, all = this.p.length, z = PRIZE[n] || (n === all ? PRIZE[30] : 0); play.pick(); play.shine?.(1, 1.5); this.g.cash(200 + z); if (n === all) { s.gold = true; G.hud.card('النخيل الذهبي', 'جمعتها كلها! الطلاء الذهبي للأسلحة صار لك'); } else G.hud.card(`نخلة ذهبية ${n} من ${all}`, z ? `مكافأة ‎$${200 + z}` : '‎+$200', '', 2.6); this.g.save?.(); }
  jump(dt, raw, m) {
    const c = m.car, ok = c && !c.T.heli && !c.T.boat && c.hp > 0; if (!ok) { this.k = 1; this.fly = this.arm = null; return; } const p = c.pos;
    if (!this.fly) {
      for (const j of this.jumps) { const dx = p.x - j.x, dz = p.z - j.z; if (dx * dx + dz * dz > 80) continue; const s = dx * j.a + dz * j.b, w = Math.abs(dx * -j.b + dz * j.a), v = c.vel.x * j.a + c.vel.z * j.b; if (w < W / 2 && s > 0 && v > 11) this.arm = { j, t: .6 }; }
      if (this.arm) { if ((this.arm.t -= dt) < 0) this.arm = null; else if (c.on < .1) { const j = this.arm.j; this.fly = { j, x: p.x, z: p.z, t: 0, dn: 0, hi: 0, cam: c.sp > 16 && !G.mis.m?.race }; this.arm = null; G.hud.use(null); play.whoof?.(); const F = this.fly, D = 13 + c.sp * .35; for (const s of [1, -1]) { const x = j.x + j.a * D - j.b * 9 * s, z = j.z + j.b * D + j.a * 9 * s, y = Math.max(groundAt(x, z, j.y + 1, .4, 2), -1.5) + 1.1; F.C = [x, y, z]; if (!raycast(x, y, z, (p.x - x) / 16, .1, (p.z - z) / 16, 10)) break; } } }
      this.k = 1; return;
    }
    const F = this.fly, gr = groundAt(p.x, p.z, p.y, .5, .5); F.t += dt; F.hi = Math.max(F.hi, p.y - gr); if (c.on > .2 && F.t > .15) F.dn += dt; this.k = F.cam && F.dn === 0 && F.t > .1 ? .38 : 1;
    if (F.dn === 0) { F.d = Math.hypot(p.x - F.x, p.z - F.z); F.wet = gr < -1.6; } if (F.dn > .12 || F.t > 6 || c.wade > .3) this.land(F, c);
  }
  land(F, c) {
    this.fly = null; this.k = 1; if (!F.wet && F.d > 14) this.last = { i: F.j.i, d: F.d }; const d = Math.round(F.d || 0), s = this.sv.jumps, old = s[F.j.i] || 0; if (d < 18 || F.wet) { G.hud.toast(F.wet ? 'انتهت القفزة في الماء' : `قفزة قصيرة: ${d} م، تحتاج إلى سرعة أكبر`); return; }
    const first = !old, rec = d > old; if (rec) s[F.j.i] = d; const n = this.done, pay = first ? 400 + d * 10 : rec ? d * 4 : 60; G.deed?.('air', { now: 1 }); play.cash(); this.g.cash(pay); G.hud.card(`${F.j.n}: ${d} م`, `${first ? `قفزة جديدة، ${n} من ${JUMPS.length}` : rec ? 'رقم قياسي جديد' : `أفضل قفزة لك ${old} م`}  ‎+$${pay}`, '', 3); if (first && n === JUMPS.length) { this.g.cash(12000); setTimeout(() => G.hud.card('ملك القفزات', 'أكملت كل القفزات  ‎+$12000'), 3400); } this.g.save?.();
  }
  /** Trackside camera while in the air */
  cam(cam) { const F = this.fly; if (!F?.cam || F.dn > 0 || F.t < .1 || !G.me.car) return false; const p = G.me.car.pos; cam.position.set(...F.C); cam.lookAt(p.x, p.y + .5, p.z); const f = clamp(520 / Math.hypot(p.x - F.C[0], p.y - F.C[1], p.z - F.C[2]), 16, 58); if (Math.abs(cam.fov - f) > .1) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); return true; }
  marks(b) { const p = G.me.pos; for (const j of this.jumps) if (dist2(j, p) < 300 * 300) b.push({ x: j.x, z: j.z, k: 'jump', s: 6 }); }
}
