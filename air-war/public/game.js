// قلب اللعبة: فيزياء الطيران، الأسلحة، الأعداء، المزامنة
'use strict';
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), F0 = new V3(0, 0, -1);
const t1 = new V3(), t2 = new V3(), t3 = new V3(), q1 = new Q4();
const num = (v, d = 0) => typeof v == 'number' && isFinite(v) ? v : d;
const rho = y => 1.225 * Math.exp(-y / 8800), sos = y => 340 - Math.min(y, 11000) * .0041;

class Jet {
  constructor(id, type, team) {
    this.id = id; this.type = type; this.J = JETS[type]; this.team = team; this.pos = new V3(); this.vel = new V3(); this.q = new Q4(); this.w = new V3();
    this.ch = 0; this.thr = .8; this.aoa = 0; this.gl = 1; this.hp = this.max = this.J.hp || 100; this.dead = false; this.fl = 0; this.mesh = makeJet(type); this.mesh.rotation.order = 'YXZ'; G.scene.add(this.mesh);
    this.ctl = { p: 0, r: 0, y: 0, thr: .8, brk: 0 }; this.gun = false; this.name = this.J.name; this.trail = 0; this.vap = 0; this.fwd = new V3(0, 0, -1);
  }
  spawn(p, hdg, v) { this.pos.copy(p); this.q.setFromAxisAngle(Y, hdg); this.fwd.copy(F0).applyQuaternion(this.q); this.vel.copy(this.fwd).multiplyScalar(v); this.w.set(0, 0, 0); this.hp = this.max; this.dead = false; this.mesh.visible = true; this.ground = v < 5; this.aoaT = 0; this.sync(); }
  sync() { this.mesh.position.copy(this.pos); this.mesh.quaternion.copy(this.q); }
  step(dt) {
    const J = this.J, c = this.ctl, P = this.pos, vel = this.vel; let V = Math.max(1, vel.length());
    this.thr += clamp(c.thr - this.thr, -dt * .7, dt * .7);
    const v = t1.copy(vel).applyQuaternion(q1.copy(this.q).conjugate()), aoa = Math.atan2(-v.y, Math.max(1, -v.z)), beta = Math.atan2(v.x, Math.max(1, -v.z));
    const qs = .5 * rho(P.y) * V * V * J.S, W = J.mass * 9.81, M = V / sos(P.y), alim = (J.aoa || 26) / 57.3, cla = 3.9;
    let CL = Math.abs(aoa) < alim ? cla * aoa : cla * alim * Math.sign(aoa) * Math.max(.25, 1 - (Math.abs(aoa) - alim) * 2.4);
    let L = clamp(qs * CL, -W * 4, W * (J.g + .8)); if (V < 40) L *= V / 40;
    // معامل السحب مشتق من السرعة القصوى الحقيقية عند سطح البحر
    const qm = .5 * 1.225 * J.vsl * J.vsl * J.S, tot = J.ab * 1000 / qm, sup = J.vsl > 330, cd0 = sup ? tot * .5 : tot, wave = sup ? tot * .5 * sstep(.86, 1.12, M) : .12 * sstep(.68, .85, M);
    const D = qs * (cd0 + wave + .125 * CL * CL + c.brk * .055 + (this.gearDown ? .025 : 0) + Math.abs(beta) * .3);
    const T = 1000 * (this.thr <= 1 ? J.mil * this.thr : lerp(J.mil, J.ab, (this.thr - 1) / .3)) * Math.pow(rho(P.y) / 1.225, .72);
    const up = t2.copy(Y).applyQuaternion(this.q), fw = this.fwd.copy(F0).applyQuaternion(this.q), rt = t3.copy(X).applyQuaternion(this.q), vd = vel.clone().divideScalar(V), ld = new V3().crossVectors(rt, vd).normalize();
    const a = new V3(0, -9.81, 0).addScaledVector(ld, L / J.mass).addScaledVector(vd, -D / J.mass).addScaledVector(fw, T / J.mass).addScaledVector(rt, -qs * 1.1 * beta / J.mass);
    this.gl = L / W; this.aoa = aoa * 57.3; this.mach = M;
    // تحكم إلكتروني: العصا تطلب حمولة G والحاسب يحدد زاوية الهجوم
    const g1 = clamp(up.y, -1, 1), nz = c.p >= 0 ? g1 + c.p * (J.g - g1) : g1 - c.p * (-3 - g1), tgt = clamp(nz * W / (qs * cla + 1), -.16, alim * .97);
    const auth = clamp(V / 130, .12, 1), pr = clamp((tgt - aoa) * 3.4 + (L / J.mass - 9.81 * up.y) / V, -1.1, 1.5) * auth;
    const k = 1 - Math.exp(-dt * 7);
    this.w.x += (pr - this.w.x) * k; this.w.z += (-c.r * J.roll * auth * clamp(1.15 - Math.abs(aoa), .4, 1) - this.w.z) * (1 - Math.exp(-dt * 5)); this.w.y += (clamp(-beta * 2.6 - c.y * .28, -.8, .8) * auth - this.w.y) * k;
    vel.addScaledVector(a, dt); P.addScaledVector(vel, dt);
    if (this.ground) this.w.z = 0;
    q1.set(this.w.x * dt / 2, this.w.y * dt / 2, this.w.z * dt / 2, 1).normalize(); this.q.multiply(q1).normalize();
    // المدرج
    const gy = groundY(P.x, P.z), h = P.y - gy; this.agl = h; if (this.strip && h > 45) this.strip = null; this.gearDown = this.ground || !!this.strip || h < 220 && V < 125 && Math.hypot(P.x - WORLD.base.x, P.z - WORLD.base.z) < 5000;
    if (this.gearDown && (onRunway(P.x, P.z) || this.strip && this.onStrip(P)) && h < gearH(this.type) + .1) {
      const e = new THREE.Euler().setFromQuaternion(this.q, 'YXZ');
      if (this.ground || vel.y > -8 && Math.abs(e.z) < .35) {
        P.y = gy + gearH(this.type); if (vel.y < 0) vel.y = 0; this.ground = true;
        if (e.x < 0 || V < 60) e.x = Math.max(e.x * .9, 0); e.z *= .85; e.y -= (c.y || c.r) * dt * .4 * clamp(V / 20, 0, 1) * clamp(1.6 - V / 60, .15, 1); this.q.setFromEuler(e);
        const f = t1.copy(F0).applyQuaternion(this.q); f.y = 0; f.normalize(); let s = Math.hypot(vel.x, vel.z); s = Math.max(0, s - (this.thr < .12 || c.brk ? 9 : .2) * dt); if (this.strip && this.thr > .6) s += 11 * dt; // صواريخ مساعدة للإقلاع القصير
        vel.x = f.x * s; vel.z = f.z * s; if (vel.y > 2 && V > 65) this.ground = false;
      }
    } else if (h > 3.2) this.ground = false;
    if (h < (this.ground ? .5 : Math.min(2, gearH(this.type) - .4)) || !this.ground && P.y < 260 && hitBuilding(P.x, P.y, P.z, 3)) this.crash = true;
  }
  onStrip(P) { const s = this.strip, x = P.x - s.x, z = P.z - s.z, a = -Math.sin(s.h) * x - Math.cos(s.h) * z, b = Math.cos(s.h) * x - Math.sin(s.h) * z; return Math.abs(b) < 15 && a > -30 && a < s.len + 60; }
  look(dt) { // مؤثرات بصرية مشتركة
    const m = this.mesh; m.userData.gear.visible = !!this.gearDown; setEngine(m, this.thr, dt);
    const V = this.vel.length(), d = this.pos.distanceTo(CAM.position); if (d > 6000) return;
    if (this.hp < this.max * .55) { this.trail += dt * 26; while (this.trail > 1) { this.trail--; t1.copy(this.pos).addScaledVector(this.fwd, -5).addScaledVector(this.vel, -Math.random() * dt); FX.smoke.add(t1, t2.copy(this.vel).multiplyScalar(.12), 2.4, 1.2, 9, .05, .045, .045, .8, 1); if (this.hp < this.max * .28) FX.fire.add(t1, t2.copy(this.vel).multiplyScalar(.6), .35, 1.4, 2.6, 2.4, .8, .15, .9); } }
    if (d < 1500) { // خيوط متصلة: بخار أطراف الجناح ودخان خفيف من المحرك
      const U = m.userData, R = this.rib ||= [...[1, -1].map(k => [new Ribbon(this.mesh.parent, .55, .1, .5, .9), new V3(U.tip[0] * k, U.tip[1], U.tip[2])]), ...U.eng.map(e => [new Ribbon(this.mesh.parent, this.J.smk ? 2.6 : .8, e[3] * .5, e[3] * (this.J.smk ? 5 : 1.5), this.J.smk ? .05 : .34), new V3(e[0], e[1], e[2] + 1.5)])], gz = this.J.ghost ? 0 : 1, va = gz && V > 120 ? clamp((this.gl - 4.6) * .15, 0, .5) : 0, ex = this.ground || !gz ? 0 : .05 + clamp(this.thr - .5, 0, .5) * .16 + (this.J.smk && !this.ground && this.thr <= 1.02 ? .26 : 0);
      R.forEach(([r, o], i) => r.step(dt, t1.copy(o).applyQuaternion(this.q).add(this.pos), i < 2 ? va : ex)); }
    else if (this.rib) this.unrib();
    if (this.gl > 7 && V > 120 && d < 1500) { const T = m.userData.tip;
      t1.set((Math.random() - .5) * T[0] * 1.2, .5, 1 + Math.random() * 2).applyQuaternion(this.q).add(this.pos); FX.smoke.add(t1, t2.copy(this.vel).multiplyScalar(.93), .13, 1, 2.2, .85, .82, .8, .28); }
  }
  ghost(on) { // جسم شبه شفاف وقت التخفي، والخامات الأصلية ترجع بعده
    this.gh = on; const M = Jet.GH ||= new THREE.ShaderMaterial({ transparent: true, side: THREE.FrontSide, vertexShader: 'varying float f; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); f=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float f; void main(){ gl_FragColor=vec4(vec3(.78,.8,.78),.07+.5*f*f*f);\n#include <colorspace_fragment>\n}' });
    this.mesh.traverse(o => { if (!o.isMesh || this.mesh.userData.cones.includes(o)) return; if (on) { if (!o.m0) { o.m0 = o.material; o.c0 = o.castShadow; o.material = M; o.castShadow = false; } } else if (o.m0) { o.material = o.m0; o.castShadow = o.c0; o.m0 = null; } });
  }
  unrib() { if (this.rib) for (const r of this.rib) r[0].drop(); this.rib = null; }
  remove() { this.dead = true; if (this.man) FOOT.unremote(this); this.unrib(); G.scene.remove(this.mesh); this.mesh.userData.flame.dispose(); this.mesh.userData.glow.dispose(); }
}
// طيار آلي: يوجّه الأنف نحو اتجاه في العالم
function steer(j, dir, hard, lo) {
  const d = t1.copy(dir).applyQuaternion(q1.copy(j.q).conjugate()), off = Math.acos(clamp(-d.z, -1, 1)), rt = t2.copy(X).applyQuaternion(j.q), V = j.vel.length();
  const lvl = clamp(rt.y * 1.8, -1, 1), ag = clamp(Math.atan2(d.x, Math.max(d.y, -.02)) * 1.5, -1, 1), k = sstep(.015, .16, off);
  j.ctl.r = lerp(lvl + clamp(d.x * 3, -.5, .5), ag, k); j.ctl.y = clamp(d.x * 5, -1, 1) * (1 - k);
  const align = clamp(1 - Math.abs(Math.atan2(d.x, Math.max(d.y, .02))) * k * .75, .08, 1);
  j.ctl.p = clamp(d.y * (hard ? 7 : 4.5) + (off > .5 && d.y > 0 ? .5 : 0), lo || -.35, 1) * (d.y > 0 ? align : 1); return off;
}
function avoidGround(j, dir) { // يعدّل الاتجاه إذا كان الاصطدام قريبا
  const V = j.vel.length(); let need = -1; for (const t of [1.5, 3, 5]) { t3.copy(j.pos).addScaledVector(j.vel, t); need = Math.max(need, (groundY(t3.x, t3.z) + (Math.hypot(t3.x, t3.z) < 3400 ? 190 : 115) - t3.y) / (V * t)); }
  if (need > -.02) { dir.y = Math.max(dir.y, clamp(need * 2.5 + .12, .1, .85)); dir.normalize(); return true; } return false;
}

// أخفض زاوية نزول آمنة للاعب: يقدر ينزل لين يلامس الأرض تقريبا، والطائرة تستوي لحالها على 18 متر أو فوق المبنى اللي قدامه
function floorPitch(m) {
  const V = Math.max(60, m.vel.length()), P = m.pos, sp = Math.hypot(m.vel.x, m.vel.z), h0 = Math.atan2(m.vel.x, m.vel.z), dh = m.lh == null ? 0 : Math.atan2(Math.sin(h0 - m.lh), Math.cos(h0 - m.lh)) / Math.max(.004, G.t - m.lt), down = Math.max(0, -m.vel.y); m.lh = h0; m.lt = G.t; m.tr = (m.tr || 0) + (clamp(dh, -.5, .5) - (m.tr || 0)) * .2; let n = -1.2, x = P.x, z = P.z, pt = 0;
  for (let i = 1; i < 60; i++) { const t = i < 48 ? i * .08 : 3.8 + (i - 47) * .25;
    const a = h0 + m.tr * t; x += Math.sin(a) * sp * (t - pt); z += Math.cos(a) * sp * (t - pt); pt = t; let top = groundY(x, z) + 20; const b = P.y < 320 && t < 3.9 && buildingTop(x, z, 18); if (b) top = Math.max(top, b + 16); const c = P.y - top;
    n = Math.max(n, c < 0 ? Math.atan2(-c, V * Math.max(.4, t - .7)) + .06 : -Math.acos(Math.max(.3, 1 - Math.max(0, c - down * .75) * 26 / (V * V))), t < 2.2 ? Math.atan2(-c, V * (t + .5)) : -9); // قوس الخروج من الغطسة عند 2.6G
  }
  return Math.min(n, 1.1) + clamp(m.aoa / 57.3, 0, .2);
}

// sk: نوع الباحث، h حراري تخدعه الشعلات، r راداري تخدعه الرقائق
const WPN = {
  ir: { sk: 'h', ar: 'جو-جو حراري', r: 7500, cone: .42, burn: 3.2, acc: 260, g: 42, dmg: 72, life: 17, lock: .8, cd: .9 },
  rad: { sk: 'r', ar: 'جو-جو راداري', r: 15000, cone: .7, burn: 6.5, acc: 190, g: 32, dmg: 92, life: 38, lock: 1.7, cd: 1.2 },
  agm: { ar: 'جو-أرض موجّه', r: 10000, cone: .6, burn: 5, acc: 120, g: 18, dmg: 130, life: 38, lock: 1, cd: 1, rad: 30, gnd: 1 },
  lr: { sk: 'r', ar: 'جو-جو بعيد المدى', r: 22000, cone: .6, burn: 9, acc: 215, g: 24, dmg: 100, life: 52, lock: 2.4, cd: 1.6, sm: 1.3 },
  arm: { ar: 'مضاد للرادارات', r: 13000, cone: .8, burn: 6, acc: 230, g: 24, dmg: 150, life: 32, lock: .8, cd: 1.2, rad: 28, gnd: 1, emit: 1, sm: 1.1 },
  sead: { ar: 'صائد المنظومات', r: 11000, burn: 7, acc: 250, g: 40, dmg: 420, life: 40, rad: 34, gnd: 1, emit: 1, sm: 1.2 },
  aam: { ar: 'صاروخ الاعتراض', r: 1200, burn: 3, acc: 0, g: 99, dmg: 0, life: 4, sm: .7 },
  bomb: { ar: 'قنبلة ثقيلة', dmg: 330, rad: 115, cd: .7, gnd: 1 },
  nuke: { ar: 'قنبلة نووية', dmg: 0, cd: 6, gnd: 1, r: 12000 },
  art: { ar: 'قصف مدفعي', dmg: 95, rad: 60, cd: 22, gnd: 1 },
  manpad: { sk: 'h', ar: 'كتف حراري', r: 4200, burn: 2.4, acc: 300, g: 24, dmg: 38, life: 11, sm: .5 },
  sam: { sk: 'r', ar: 'أرض-جو متوسط', r: 9000, burn: 5, acc: 185, g: 26, dmg: 58, life: 21, sm: 1.4 },
  lsam: { sk: 'r', ar: 'أرض-جو بعيد', r: 14000, burn: 7, acc: 240, g: 21, dmg: 85, life: 32, sm: 2.1 },
  // det: مدى كشف الرادار لهدف بصمته 1، hard: مقاومة الرقائق، vl: إطلاق عمودي، sec: قطاع الرادار (باتريوت لا يرى خلفه)
  patriot: { sk: 'r', adv: 1, ar: 'باتريوت PAC-3', tag: 'P', r: 9500, det: 15000, sec: 1.05, hard: .7, burn: 6, acc: 265, g: 31, dmg: 88, life: 26, sm: 1.8, h: 9 },
  barak: { sk: 'r', adv: 1, ar: 'باراك MX', tag: 'B', r: 8500, det: 14000, vl: 1, hard: .75, burn: 5.5, acc: 260, g: 34, dmg: 72, life: 25, sm: 1.4, h: 12 },
  sling: { sk: 'r', adv: 1, ar: 'مقلاع داوود', tag: 'S', r: 10500, det: 16000, vl: 1, hard: .5, burn: 7, acc: 255, g: 36, dmg: 85, life: 30, sm: 1.6, h: 12 },
  mega: { sk: 'r', adv: 1, ar: 'راجمة الألف', tag: 'M', r: 15000, det: 20000, hard: .9, burn: 6, acc: 300, g: 40, dmg: 200, life: 20, sm: 1, h: 12 },
  thaad: { sk: 'r', adv: 1, ar: 'ثاد THAAD', tag: 'T', r: 14000, det: 20000, hard: .85, burn: 8, acc: 330, g: 40, dmg: 190, life: 34, sm: 2, h: 10 },
  s400: { sk: 'r', adv: 1, ar: 'إس-400', tag: 'S4', r: 12500, det: 19000, vl: 1, hard: .7, burn: 7.5, acc: 290, g: 35, dmg: 120, life: 33, sm: 2, h: 12 },
  pantsir: { sk: 'r', adv: 1, ar: 'بانتسير', tag: 'N', r: 6000, det: 10000, hard: .8, burn: 3.4, acc: 330, g: 36, dmg: 60, life: 15, sm: .9, h: 7 },
  beam: { adv: 1, ar: 'الشعاع الحديدي', tag: 'L', r: 5000, det: 10000, dmg: 45, life: 1, h: 8 },
  dome: { sk: 'r', adv: 1, ar: 'القبة الحديدية', tag: 'D', r: 4300, det: 9000, hard: .9, burn: 3.6, acc: 300, g: 34, dmg: 46, life: 14, sm: .9, h: 7 }
};
const ADV = ['patriot', 'barak', 'sling', 'dome'], ELITE = ['tsar', 'b21', 'uavk', 'uavm', 'irifi', 'tb2', 'akinci', 'x77', 'j20', 'f35', 'f22', 'f22x', 'f15x', 'rafale'], DANGER = ['sling', 'patriot', 'barak', 'dome', 'lsam', 'sam'], CLOAK = { on: 12, cd: 40, r: 15000 }, EMP = { r: 9000, v: 2600, off: 30, cd: 45 };
let mid = 1;
class Missile {
  constructor(kind, p, v, tgt, own, team) {
    this.id = mid++; this.k = kind; this.W = WPN[kind]; this.p = p.clone(); this.v = v.clone(); this.t = tgt; this.own = own; this.team = team; this.l = 0; this.d = 1e9; this.tr = 0; this.cf = this.W.sk == 'h' ? 'fl' : 'ch'; this.fl = tgt?.[this.cf] | 0;
    if (this.W.hard == null) this.hard = 1; else this.hard = this.W.hard;
    this.big = kind == 'nuke' && own == 'me' && G.me.J.tsar; this.m = this.big ? NUKE.mesh(1) : G.mslMesh(kind); if (['ir', 'rad', 'lr', 'agm', 'arm', 'sead'].includes(kind)) { this.ej = kind == 'ir' ? .12 : .5; this.f0 = v.clone().normalize(); } else if (!isBomb(kind)) { FX.launch(this.p, this.v, this.W.sm || .8); PLUME.on(this.m, kind); } G.scene.add(this.m);
  }
  get pos() { return this.p; }
  get vel() { return this.v; }
  // الانفصال محسوب بالنسبة للطائرة نفسها: يُدفع بعيدا عن بطنها، يشتعل، ويمشي تحتها لين يعدّي أنفها. فمستحيل يخترقها مهما لفّت
  part(dt) {
    const S = this.sep, j = S.j, o = S.o, v = S.v, W = this.W, k = Math.exp(-dt * 3.2); S.t += dt; if (j.dead || !j.mesh.parent) { this.free(); return false; }
    if (!S.puf) { S.puf = 1; if (!S.rail) FX.cold(j, o, this.k == 'nuke' ? 1.6 : 1); }
    v.y = (S.rail ? -1.5 : -3.4) + (v.y + (S.rail ? 1.5 : 3.4)) * k; if (S.rail) v.x += Math.sign(o.x || 1) * 3 * dt; if (!S.bomb && S.t > (S.rail ? .05 : S.d)) { if (!S.lit) { S.lit = 1; this.light(); } v.z -= (S.rail ? 170 : 125) * dt; }
    const pr = t3.copy(this.p); o.addScaledVector(v, dt); this.p.copy(o).applyQuaternion(j.q).add(j.pos); this.v.copy(v).applyQuaternion(j.q).add(j.vel); this.m.position.copy(this.p); this.m.quaternion.copy(j.q).multiply(q1.setFromAxisAngle(X, S.rail ? 0 : -.07 * Math.min(1, S.t * 2)));
    if (S.lit) { const n = Math.min(6, Math.ceil(this.p.distanceTo(pr) / 6)); for (let i = 0; i < n; i++) FX.trail(t1.copy(this.p).lerp(pr, i / n).addScaledVector(j.fwd, -3), .8 * (W.sm || .8), this); }
    if (S.bomb ? S.t > S.d : o.z < -(j.J.L * .6 + 5)) this.free(); else if (this.p.y < groundY(this.p.x, this.p.z) + 1) return this.hit(null); return false;
  }
  free() { const b = this.sep.bomb; this.sep = null; this.ej = 0; this.l = 0; if (!b && !this.m.userData.pl) this.light(); }
  light() { FX.ignite(this.p, this.v, this.sep ? this.sep.j.fwd : t1.copy(this.v).normalize().clone(), (this.W.sm || .8)); PLUME.on(this.m, this.k); if (this.own == 'me') SND.msl(); }
  step(dt) {
    if (this.gone) return true; const W = this.W, p = this.p, v = this.v; this.m.scale.setScalar(clamp(p.distanceTo(CAM.position) / 110, isBomb(this.k) ? 1 : 1.3, 5)); if (this.sep) return this.part(dt); if (this.t?.gone) this.t = null;
    if (this.ej > 0) { // انفصال: يسقط بعيدا عن الطائرة ثم يشتعل محركه
      this.ej -= dt; v.y -= 16 * dt; p.addScaledVector(v, dt); this.m.position.copy(p); this.m.quaternion.setFromUnitVectors(F0, this.f0); if (this.ej <= 0) { v.addScaledVector(this.f0, 45); this.light(); } return p.y < groundY(p.x, p.z) + 1 ? this.hit(null) : false;
    }
    this.l += dt; const pr = p.clone();
    if (this.k == 'aam') { // توجيه مباشر على الصاروخ القادم
      const x = this.icpt; if (x.gone || this.l > W.life) { FX.boom(p, 3); return true; } const r = t1.copy(x.pos).sub(p), R = r.length(), s = 950 * dt; v.copy(r).multiplyScalar(950 / R); for (let i = 0; i < 4; i++) FX.trail(t2.copy(p).addScaledVector(v, dt * i / 4), .7, this); FX.fire.add(p, null, .07, 1.2, 2.2, 13, 7, 2.6, 1);
      if (R < s + 12) { x.gone = true; p.copy(x.pos); FX.boom(p, 13); G.log('اعترضنا ' + (WPN[x.k]?.ar || 'صاروخا'), 1); if (this.out) { (G.xk ||= []).push(this.out); if (G.xk.length > 6) G.xk.shift(); } return true; }
      p.add(t2.copy(v).multiplyScalar(dt)); this.m.position.copy(p); this.m.quaternion.setFromUnitVectors(F0, r.divideScalar(R)); return false;
    }
    if (this.k == 'nuke') { NUKE.drag(v, this.l, dt, this.big); if (this.big && p.y - groundY(p.x, p.z) < this.dh) return this.hit(null); const c = this.m.userData.ch; if (c) { c.visible = this.l > 1.1; c.scale.setScalar(clamp((this.l - 1.1) * 2, .1, 1)); } } else if (this.k == 'bomb') v.y -= 9.81 * dt;
    else {
      let V = v.length(); const burn = this.l < W.burn;
      if (this.t && this.t.dead) this.t = null;
      if (this.t && (this.t[this.cf] | 0) != this.fl && !this.t.gnd) { this.fl = this.t[this.cf] | 0; if (p.distanceTo(this.t.pos) < 4500 && Math.random() < this.hard * (this.W.sk == 'h' ? (this.t.thr > 1 ? .38 : .66) : lerp(.7, .32, Math.abs(t1.copy(v).normalize().dot(this.t.fwd))))) { this.decoy = this.t.pos.clone().addScaledVector(this.t.vel, -.35); this.decoy.y -= 45; this.t = null; } }
      let tp = this.t ? this.t.pos : this.decoy; if (tp && this.t?.gnd && W.gnd) { const R = Math.hypot(tp.x - p.x, tp.z - p.z); (tp = this.ap ||= new V3()).copy(this.t.pos).setY(this.t.pos.y + clamp((R - 650) / 900, 0, 1) * 75); } // يرتفع فوق المباني ثم ينقض من فوق
      if (tp && this.l > .35) { // ملاحة تناسبية
        const r = t1.copy(tp).sub(p), R = r.length(), tv = this.t?.vel || G.zero, rel = t2.copy(tv).sub(v), vc = Math.max(80, -rel.dot(r) / R), om = t3.crossVectors(r, rel).divideScalar(R * R);
        const a = om.cross(t1.copy(v).divideScalar(V)).multiplyScalar(4 * vc); // عمودي على السرعة
        const e = r.copy(tp).sub(p).divideScalar(R).addScaledVector(t2.copy(v).divideScalar(V), -1); a.addScaledVector(e, V * .7); a.y += 9.81; const mx = W.g * 9.81 * clamp(V / 420, .25, 1); if (a.length() > mx) a.setLength(mx); v.addScaledVector(a, dt); const nv = v.length(); if (nv > 1) v.multiplyScalar(V / nv);
      }
      V = v.length(); const nV = V + ((burn ? W.acc : 0) - V * V * (burn ? .00007 : .00011)) * dt; v.multiplyScalar(nV / V);
      if (burn || this.l < W.burn + 1) { this.tr += nV * dt; const s = 5; if (this.tr > s) { this.tr = 0; FX.trail(t1.copy(p).addScaledVector(t2.copy(v).normalize(), -2.4), 1.05 * (W.sm || .8), this); } if (this.tr > s) this.tr = 0; if (this.m.userData.pl) { const g = this.m.userData.pl, z = 1 + Math.random() * .22; g.visible = burn; g.scale.set(g.r, g.r, g.r * z * clamp(this.l * 3 + .5, .5, 1)); } if (burn && p.distanceTo(CAM.position) > 220) { const z = clamp(p.distanceTo(CAM.position) / 500, 1, 4) * (W.sm || .8); FX.fire.add(t1.copy(p).addScaledVector(v, -.006), null, .07, 1.5 * z, 2.7 * z, 13, 7, 2.6, 1); }; }
    }
    p.addScaledVector(v, dt); this.m.position.copy(p); this.m.quaternion.setFromUnitVectors(F0, t1.copy(v).normalize());
    // أقرب نقطة خلال الخطوة لمنع القفز فوق الهدف
    if (this.t) { const s = t1.copy(p).sub(pr), u = clamp(t2.copy(this.t.pos).sub(pr).dot(s) / s.lengthSq(), 0, 1), d = t2.copy(pr).addScaledVector(s, u).distanceTo(this.t.pos); if (d < (this.t.gnd ? 14 : 13)) { p.copy(t2); return this.hit(this.t); } if (d > this.d + 30 && this.l > 3 && d < 500) this.t = null; else this.d = Math.min(d, this.d); }
    if (this.own == 'me') { if (G.inCmd(p, 2)) return this.hit(G.cmd); if (G.inCentre(p, 2, G.avc)) return this.hit(G.avc); } const gy = groundY(p.x, p.z); if (p.y < gy + 1 || p.y < 260 && hitBuilding(p.x, p.y, p.z, 1)) { p.y = Math.max(p.y, gy + 1); return this.hit(null); }
    if (this.l > (W.life || 60)) { if (!isBomb(this.k)) FX.boom(p, 4); return true; } return false;
  }
  hit(t) { const W = this.W; if (this.k == 'nuke') { NUKE.go(this.p, this.own, this.big); return true; } if (this.icpt) { if (t) { FX.boom(this.p, 16); this.icpt.gone = true; if (this.own == 'me') { G.score += 150; G.stats.gnd++; G.log('اعترضت صاروخ العدو  +150', 1); SND.beep(880, .08); return true; } G.log(WPN[this.k].ar + ' اعترضت ' + (this.icpt.k ? 'سلاحك' : 'قذيفة'), 0); } return true; } FX.boom(this.p, this.k == 'bomb' ? 48 : t && !t.gnd ? 12 : 18, !t || t.gnd); if (t && !t.pt) G.damage(t, W.dmg, this.k, this.own); if (W.rad) G.splash(this.p, W.rad, W.dmg, this.k, this.own, t); return true; }
  remove() { G.scene.remove(this.m); }
}

const GKIND = { tank: [70, 'دبابة', 100], sam: [80, 'دفاع جوي متوسط', 250], lsam: [110, 'دفاع جوي بعيد', 400], manpad: [22, 'فريق صواريخ كتف', 120], aaa: [70, 'مدفع مضاد', 150], art: [70, 'مدفعية', 150], radar: [80, 'رادار', 200], hq: [380, 'مركز قيادة', 600], patriot: [130, 'باتريوت', 900], barak: [120, 'باراك MX', 900], sling: [130, 'مقلاع داوود', 1000], dome: [100, 'القبة الحديدية', 800], cmd: [380, 'مركز الأنظمة', 2500], avc: [320, 'قيادة الطيران', 2500] };
const AVB = [[1, 7, 13.4, 5.9, 8], [-17.5, 6, 3.7, 3.7, 19.5], [-10, -7.5, 6.5, 6.6, 6.2], [8, -7.5, 6.5, 6.6, 6.2]].map(b => b.map(v => v * 1.5));
// الجولة الواحدة: أسراب محدودة ومنظومات محدودة. لما يخلصون تنتهي المباراة بالفوز
const SYS = ['sam', 'lsam', 'radar', 'patriot', 'barak', 'sling', 'dome', 'cmd'], SQUAD = [[2, 3, 3], [3, 4, 4], [4, 5, 6]];
const G = {
  zero: new V3(), jets: new Map(), msl: [], grd: [], shells: [], ev: [], evn: 0, seen: new Map(), state: 'menu', keys: {}, stick: { x: 0, y: 0 }, msgs: [], feed: [], flares: [], t: 0,
  init(scene) {
    this.scene = scene; const b = new THREE.CylinderGeometry(.22, .2, 2.4, 10); b.rotateX(Math.PI / 2); const n = new THREE.ConeGeometry(.2, .7, 10); n.rotateX(-Math.PI / 2); n.translate(0, 0, -1.5); const f1 = new THREE.BoxGeometry(1, .03, .5); f1.translate(0, 0, 1.1); const f2 = new THREE.BoxGeometry(.03, 1, .5); f2.translate(0, 0, 1.1); this.bombGeo = mergeGeo([b, n, f1, f2]); this.bombMat = new THREE.MeshStandardMaterial({ color: 0x4a5040, roughness: .7 }); this.mslMesh = k => k == 'nuke' ? NUKE.mesh() : k == 'bomb' || !MSHAPE[k] ? new THREE.Mesh(this.bombGeo, this.bombMat) : mslMesh(k);
    // مواقع ثابتة متطابقة عند كل اللاعبين
    const R = rng(31337), put = (k, x, z) => { const m = groundModel(k), y = groundY(x, z); m.position.set(x, y, z); m.rotation.y = R() * 6.28; if (k == 'patriot') m.rotation.y = 0; scene.add(m); this.grd.push({ i: this.grd.length, gnd: 1, kind: k, name: GKIND[k][1], hp: GKIND[k][0], max: GKIND[k][0], pos: new V3(x, y + 3, z), vel: this.zero, m, adv: ADV.includes(k) ? 1 : 0, trk: 0, st: 0, face: Math.atan2(WORLD.base.x - x, WORLD.base.z - z) + (R() - .5) * .8, cd: 4 + R() * 9, team: 1, dead: false, burn: 0 }); };
    const spot = (r0, r1, road) => { for (let i = 0; i < 80; i++) { const a = R() * 6.28, r = r0 + R() * (r1 - r0); let x = Math.cos(a) * r, z = Math.sin(a) * r; if (road) { if (R() < .5) x = Math.round(x / 140) * 140; else z = Math.round(z / 140) * 140; } if (groundY(x, z) > 9 && !hitBuilding(x, groundY(x, z) + 2, z, 5) && z < 5500 && Math.abs(groundY(x + 25, z) - groundY(x - 25, z)) < 9) return [x, z]; } return [0, 2000]; };
    for (let i = 0; i < 3; i++) { const [x, z] = spot(3700, 5600); put('hq', x, z); put('radar', x + 70, z + 30); }
    for (let i = 0; i < 14; i++) put('tank', ...spot(600, 3100, 1)); for (let i = 0; i < 2; i++) put('sam', ...spot(2500, 6000)); for (let i = 0; i < 6; i++) put('aaa', ...spot(1500, 5200, 1)); for (let i = 0; i < 5; i++) put('art', ...spot(3500, 6000)); for (let i = 0; i < 6; i++) put('manpad', ...spot(900, 4800, 1));
    // المنظومات المتطورة: قبة حديدية قرب كل مركز قيادة، والبقية تغطي المدينة
    const far = (r0, r1) => { let p; for (let i = 0; i < 30; i++) { p = spot(r0, r1); if (p[1] < 1500 && this.grd.every(g => !g.adv || Math.hypot(g.pos.x - p[0], g.pos.z - p[1]) > 2200)) break; } return p; };
    for (const h of this.grd.filter(g => g.kind == 'hq')) { let x, z; for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = 220 + i * 12; x = h.pos.x + Math.cos(a) * d; z = h.pos.z + Math.sin(a) * d; if (groundY(x, z) > 9 && !hitBuilding(x, groundY(x, z) + 3, z, 22) && Math.abs(groundY(x + 25, z) - groundY(x - 25, z)) < 8) break; } put('dome', x, z); }
    for (const k of ['patriot', 'barak', 'sling', 'patriot', 'barak', 'sling']) put(k, ...far(2300, 6300));
    for (const g of this.grd) if (g.kind == 'patriot') g.m.rotation.y = g.face + Math.PI;
    { // مركز الأنظمة: آخر واحد في القائمة حتى ما تتغير أرقام الأهداف القديمة
      let b = [0, 4200], s = -1e9; for (let i = 0; i < 60; i++) { const [x, z] = spot(3500, 4900); let h = 0; for (let a = 0; a < 8; a++) h = Math.max(h, Math.abs(groundY(x + Math.cos(a * .785) * 30, z + Math.sin(a * .785) * 30) - groundY(x, z))); const n = this.grd.reduce((m, g) => Math.min(m, Math.hypot(g.pos.x - x, g.pos.z - z)), 700), v = n * .1 - h * 14 + Math.min(z, 1500) * .05 - (hitBuilding(x, groundY(x, z) + 2, z, 36) ? 400 : 0); if (v > s) { s = v; b = [x, z]; } }
      put('cmd', ...b); const c = this.cmd = this.grd.at(-1); c.pos.y += 11; c.y0 = c.m.position.y; c.wk = wreckMesh(); c.wk.position.set(b[0], c.y0 - .6, b[1]); scene.add(c.wk); c.ry = c.m.rotation.y = Math.atan2(WORLD.base.x - b[0], WORLD.base.z - b[1]) + Math.PI;
    }
    { // قيادة الطيران: بعيدة عن مركز الأنظمة. إذا سقط الاثنين انتهت الحرب
      let b = [0, -4200], s = -1e9; const C = this.cmd.pos; for (let i = 0; i < 90; i++) { const [x, z] = spot(4000, 6000); let h = 0; for (const r of [28, 45]) for (let a = 0; a < 8; a++) h = Math.max(h, Math.abs(groundY(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r) - groundY(x, z))); const n = this.grd.reduce((m, g) => Math.min(m, Math.hypot(g.pos.x - x, g.pos.z - z)), 500), v = n * .1 - h * 14 + Math.min(Math.hypot(C.x - x, C.z - z), 4500) * .05 - (hitBuilding(x, groundY(x, z) + 2, z, 45) || cityAt(x, z) ? 400 : 0); if (v > s) { s = v; b = [x, z]; } }
      put('avc', ...b); const c = this.avc = this.grd.at(-1); c.pos.y += 5; c.y0 = c.m.position.y; c.wk = wreckMesh(); c.wk.position.set(b[0], c.y0 - .6, b[1]); scene.add(c.wk); c.ry = c.m.rotation.y = Math.atan2(WORLD.base.x - b[0], WORLD.base.z - b[1]) + Math.PI;
    }
  },
  // هل النقطة داخل مركز الأنظمة؟ (المبنى، والدور الثاني، والبرج مع الرادار)
  inCmd(p, pad) { const c = this.cmd; if (!c || c.dead) return false; const x = p.x - c.pos.x, z = p.z - c.pos.z, y = p.y - c.y0; if (y > 44 + pad || x * x + z * z > 900 + pad * 90) return false; const a = Math.cos(c.ry), b = Math.sin(c.ry), u = Math.abs(x * a - z * b), v = Math.abs(x * b + z * a); return y < 14 + pad && u < 21 + pad && v < 14.5 + pad || y < 20 + pad && u < 14 + pad && v < 10 + pad || u * u + v * v < (y > 29 ? 105 : 22) + pad * 14; },
  inCentre(p, pad, c) { if (!c || c.dead) return false; if (c.kind == 'cmd') return this.inCmd(p, pad); const x = p.x - c.pos.x, z = p.z - c.pos.z, y = p.y - c.y0; if (y > 30 + pad || x * x + z * z > 1500 + pad * 90) return false; const a = Math.cos(c.ry), b = Math.sin(c.ry), u = x * a - z * b, v = x * b + z * a; for (const q of AVB) if (y < q[4] + pad && Math.abs(u - q[0]) < q[2] + pad && Math.abs(v - q[1]) < q[3] + pad) return true; return false; },
  inG(g, p, pad, r) { return g.kind == 'cmd' || g.kind == 'avc' ? this.inCentre(p, pad, g) : g.pos.distanceTo(p) < (g.kind == 'hq' ? r[1] : r[0]); },
  // اقتحام المركز بالطائرة: نصر كامل حتى لو بقيت منظومات
  ram() {
    const m = this.me, c = this.cmd; if (!c.dead) { this.grdDie(c); this.stats.gnd++; this.score += GKIND.cmd[2]; } this.score += 5000; this.wonT = 6; this.rm = [this.epoch, 1]; m.hp = 0; this.die('ram'); this.deaths--; this.respT = 6; this.log('اقتحمت مركز الأنظمة  +7500', 1); if (this.mode != 'pvp') this.finish('ram'); SND.beep(660, .3); setTimeout(() => SND.beep(990, .5), 280);
  },
  // ---- المباراة: كم باقي، ومتى الفوز
  squads() { const s = this.role == 'uav' ? [1, 1, 1] : SQUAD[this.opt.diff]; return this.mode == 'coop' ? s.map(n => n + 1) : s; },
  left() { // [منظومات، طائرات] الباقية
    const el = this.elite() || [...this.jets.values()].some(j => j.peer && ELITE.includes(j.type)); let a = 0; for (const s of this.squads().slice(this.wave)) a += s; if (!this.host && this.airN != null) a = this.airN; else for (const b of this.bots()) if (b.team == 1 && !b.dead) a++;
    return [this.cmd.dead ? 0 : this.grd.filter(g => !g.dead && SYS.includes(g.kind) && (el || !g.adv)).length, this.avc.dead ? 0 : a];
  },
  inAir(p) { return Math.hypot(p.x, p.z) < WORLD.air; },
  finish(how) { if (this.over) { if (how == 'nuke') this.over.t = Math.max(this.over.t, 12); return; } this.over = { how, t: how == 'ram' ? 6 : 4 }; this.wn = [this.epoch, 1]; this.wonT = 6; if (how == 'nuke') this.over.t = 13; if (how != 'ram') { this.score += 5000; this.say(how == 'team' ? 'انتصر فريقك!' : how == 'nuke' ? 'انتصار! المدينة تدمرت' : how == 'def' ? 'انتصار! حميت القاعدة' : how == 'atk' ? 'انتصار! دمّرت كل المحطات' : 'انتصار! سقطت الدفاعات وسقط طيران العدو', 6); SND.beep(660, .3); setTimeout(() => SND.beep(990, .5), 280); } },
  cmdDie(c, quiet) { // انهيار المبنى وانطفاء كل الدفاعات
    const av = c.kind == 'avc'; c.fall = quiet ? 9 : 0; if (!av) { this.cmdT = quiet ? -99 : this.t; for (const x of this.msl) if (x.t && WPN[x.own]) { x.t = null; x.decoy = null; } for (const g of this.grd) g.trk = g.st = 0; } if (quiet) return;
    const p = c.pos.clone().setY(c.y0 + 8), R = Math.random; FX.boom(p, 62, true); for (let i = 0; i < 9; i++) FX.later(.25 + i * .33 + R() * .2, () => { const q = new V3(p.x + (R() - .5) * 44, c.y0 + 3 + R() * 18, p.z + (R() - .5) * 34); FX.boom(q, 14 + R() * 20, true); }); for (let i = 0; i < 40; i++) FX.piece(p, new V3((R() - .5) * 90, 20 + R() * 60, (R() - .5) * 90), .8 + R() * 2.4, .3, R() < .5); FX.site(p.clone().setY(c.y0 + 2), 14, 160);
    this.say(av ? 'قيادة الطيران انهارت: طائرات العدو تنسحب!' : 'مركز الأنظمة انهار: كل الدفاعات توقفت!', 5); if (av && this.mode != 'pvp') for (const b of this.bots()) if (b.team == 1) { b.ai.tg = null; b.outT = 0; }
  },
  // موجة كهرومغناطيسية: تطفي المنظومات ضمن 9 كم وتفصل توجيه الصواريخ
  emp() {
    const m = this.me; if (!m || m.dead || !m.J.emp) return; if (this.ckCd > 0) return this.say('الموجة تجهز بعد ' + Math.ceil(this.ckCd) + ' ثانية', 1.2);
    this.ckCd = EMP.cd; this.emN = [((this.emN?.[0]) | 0) + 1, Math.round(m.pos.x), Math.round(m.pos.y), Math.round(m.pos.z), this.epoch]; this.pulse(m.pos, m); this.say('موجة كهرومغناطيسية', 2);
  },
  pulse(p, j) { FX.emp(p, EMP.r, EMP.v); SND.play('blast', 1.2, 1.5); SND.beep(1700, .5); if (p.distanceTo(CAM.position) < 3000) FX.shake = Math.max(FX.shake, .6); (this.em ||= []).push({ p: p.clone(), j, r: 0, n: 0, s: new Set() }); },
  emps(dt) {
    this.jam = Math.max(0, (this.jam || 0) - dt); for (const g of this.grd) if (g.emp > 0) { g.emp -= dt; g.see = false; g.trk = g.st = 0; if (!g.dead && Math.random() < dt * 9 && g.pos.distanceTo(CAM.position) < 4000) FX.zap(g.pos, g.kind == 'cmd' ? 16 : 5); }
    this.em = (this.em || []).filter(e => {
      e.r += EMP.v * dt; const mine = e.j === this.me, foe = j => j !== e.j && (this.mode == 'pvp' || j.team != e.j.team), hit = (o, q) => !e.s.has(o) && q.distanceTo(e.p) < e.r && e.s.add(o);
      for (const g of this.grd) if (!g.dead && hit(g, g.pos)) { g.emp = EMP.off; g.trk = g.st = 0; FX.zap(g.pos, 12, 1); if (g.adv || g.kind == 'sam' || g.kind == 'radar') e.n++; }
      for (const x of this.msl) if (!x.gone && x.t && !x.t.gnd && (x.own != (mine ? 'me' : e.j.id)) && (this.mode == 'pvp' || x.team != e.j.team) && hit(x, x.p)) { x.t = x.decoy = null; x.l = Math.max(x.l, (x.W.life || 9) - 1.2); FX.zap(x.p, 4, 1); }
      for (const b of this.bots()) if (!b.dead && foe(b) && hit(b, b.pos)) { b.ai.tg = null; b.ai.t = 9; b.ai.cd = Math.max(b.ai.cd, 14); FX.zap(b.pos, 9, 1); }
      if (!mine && foe(this.me) && !this.me.dead && hit(this.me, this.me.pos)) { this.jam = 7; this.lk = null; this.lt = 0; this.say('موجة كهرومغناطيسية عطّلت راداركم', 3); FX.zap(this.me.pos, 9, 1); }
      if (e.r < EMP.r) return true; if (mine) this.log('الموجة عطّلت ' + e.n + ' منظومة لمدة ' + EMP.off + ' ثانية', 1); return false; });
  },
  onover() { },
  isHost() { if (this.mode == 'solo') return true; if (this.t < 2.5 || !NET.id) return false; for (const [id, p] of NET.P) if (p.s?.in && Date.now() - p.at < 5000 && id < NET.id) return false; return true; },
  start(mode, type, opt) {
    if (opt.role != 'uav' && JETS[type]?.uav || !JETS[type] || type == 'f16' && !ADMIN || !WAL.has(type)) type = 'f16b';
    this.stop(); CITY.reset(); Object.assign(this, { mode, type, t: 0, score: 0, kills: 0, deaths: 0, wave: 0, waveT: 3, ev: [], state: 'play', respT: 0, opt, killer: null, arty: 3, sent: 0, out: 0, stats: { air: 0, gnd: 0 }, cam: 0, msgs: [], feed: [], epoch: mode == 'solo' ? 0 : mode == 'pvp' ? this.ep() : Math.floor(Date.now() / 1000), over: null, wn: null, cmdT: -99, type0: null, fmsg: 0, alert: mode == 'pvp', airN: null });
    this.role = opt.role || 'jet'; this.lives = this.role == 'uav' ? JETS[type].uav - 1 : this.role == 'sam' || this.role == 'atk' ? 3 : LIVES; this.nkU = 0; this.wpn = this.role == 'uav' ? 'agm' : JETS[type].nuke ? 'nuke' : 'ir';
    TRAIL.reset(); this.seen.clear(); this.em = []; this.jam = this.wonT = this.rmT = 0; this.rmG = false; this.rm = this.emN = null; this.lostSaid = 0; this.lw = 0; this.grdReset(); const me = this.me = new Jet('me', type, 0); me.me = true; me.name = opt.nick; this.jets.set('me', me); this.respawn(true); if (this.role == 'sam') { ADF.start(opt.sam); return this.say('احم القاعدة: وجّه الشاشة على الهدف واضغط إطلاق', 5); } if (this.role == 'atk') { ATK.start(opt.sam); return this.say('وجّه الشاشة على محطة واضغط إطلاق. دمّرها كلها وتفوز', 5); } if (this.role == 'uav') return this.say(type == 'uavk' ? 'وجّه الدرون نحو المركز الأصفر أو الأزرق واضغط انقضاض' : 'اقترب من المركز الأصفر أو الأزرق واضربه بالصواريخ', 5);
    this.say(JETS[type].nuke && mode != 'pvp' ? JETS[type].tsar ? 'طر فوق المدينة وارم القيصر وتنتصر' : 'طر فوق المدينة وارم القنبلة النووية وتنتصر' : mode == 'solo' ? 'دمّر مركز الأنظمة (الأصفر) وقيادة الطيران (الأزرق) وتنتصر' : mode == 'pvp' ? 'قتال اللاعبين: كل من في السماء عدو' : 'تعاون: دمّروا مركز الأنظمة وقيادة الطيران وتنتصرون', 5);
  },
  stop() { FOOT.clear(); ADF.clear(); ATK.clear(); NUKE.reset(); for (const j of this.jets.values()) j.remove(); this.jets.clear(); this.msl.forEach(m => m.remove()); this.msl = []; this.shells = []; this.flares = []; this.me = null; this.lk = null; FX.tr = []; FX.clear(); },
  ep: () => Math.floor(Date.now() / 900000),
  grdReset() { for (const g of this.grd) { g.hp = g.max; g.dead = false; g.cd = 14 + g.i * 1.7 % 22; g.trk = g.st = 0; g.m.material.color.setHex(g.m.userData.col); g.m.rotation.x = 0; g.emp = 0; g.fc = null; if (g.wk) { g.m.position.y = g.y0; g.m.rotation.z = 0; g.m.scale.y = 1.5; g.m.userData.spin.rotation.set(0, 0, 0); g.m.userData.spin.position.y = 0; g.m.visible = true; g.wk.visible = false; if (g.shd) g.shd.visible = true; } } this.rm = null; },
  respawn(first) {
    if (this.type0) { const n = this.me.name; this.me.remove(); this.type = this.type0; this.type0 = null; const j = this.me = new Jet('me', this.type, 0); j.me = true; j.name = n; this.jets.set('me', j); } const m = this.me, b = WORLD.base, J = m.J; m.crash = false; m.strip = null;
    if (this.role == 'uav') { m.spawn(new V3(b.x + (Math.random() - .5) * 500, groundY(0, 8100) + 420, 8100), 0, m.type == 'uavk' ? 160 : 115); this.thr = 1; m.thr = 1; m.dive = null; }
    else if (first && this.opt.runway) { m.spawn(new V3(b.x, b.y + gearH(m.type), b.z + b.half - 60), 0, 0); this.thr = 0; m.thr = 0; }
    else if (this.mode == 'pvp') { const a = Math.random() * 6.28, r = 6500; m.spawn(new V3(Math.cos(a) * r, 1900 + Math.random() * 900, Math.sin(a) * r), Math.PI / 2 - a, 230); this.thr = .9; }
    else { m.spawn(new V3(b.x + (Math.random() - .5) * 700, 1150, b.z - 500), 0, 215); this.thr = .9; }
    m.ck = this.ckCd = 0; this.rearm(); this.camQ = m.q.clone(); this.camP = null; this.wi ??= 0; this.lk = null; this.lt = 0; this.safe = 3;
  },
  rearm() { const J = this.me.J; this.ammo = { gun: J.gun ? J.gun[1] : 0, ir: J.load[0], rad: J.load[1], agm: J.load[2], nuke: Math.max(0, (J.nuke | 0) - this.nkU), sead: J.auto | 0, aam: J.guard | 0, fl: 30, ch: 30 }; this.ackd = 3; this.cd = 0; this.wpn = this.ammo[this.wpn] ? this.wpn : this.weapons.find(w => this.ammo[w]) || 'ir'; this.me.hp = this.me.max; this.pend = null; ARMS.sync(this.me, this.ammo); },
  say(s, t) { this.msgs = [{ s, t: t || 3 }]; }, log(s, c) { this.feed.unshift({ s, c, t: 7 }); this.feed.length = Math.min(this.feed.length, 5); },
  hostile(a, b) { return a !== b && (this.mode == 'pvp' ? true : a.team != b.team); },
  // ---- ضرر
  splash(p, r, dmg, k, own, skip) { const L = [...this.grd]; for (const j of this.jets.values()) if (own == 'me' ? j !== this.me && this.hostile(this.me, j) : j.id === 'me' || this.host) L.push(j); for (const t of L) { if (t === skip || t.dead) continue; const d = t.pos.distanceTo(p); if (d < r) this.damage(t, dmg * (1 - d / r * .75), k, own); } },
  damage(t, d, k, own) {
    if (t.dead || this.state != 'play') return; if (t.sw) return ADF.swHit(t); if (t.bat) return ADF.hurt(t, d * .55); const mine = own == 'me';
    if (mine && t !== this.me) { this.hitT = .25; }
    if (t.gnd) { if (!mine) return; if (t.adv && !this.elite()) { if (!(this.advT > this.t)) { this.advT = this.t + 6; this.say(t.name + ' محصّنة: يقدر عليها X-77 وJ-20 وF-35 وF-22 ورافال F5 فقط', 4); } return; } t.hp -= d; if (t.hp <= 0) { this.grdDie(t); this.score += GKIND[t.kind][2]; this.stats.gnd++; this.log('دمّرت ' + t.name + '  +' + GKIND[t.kind][2], 1); } return; }
    if (t === this.me) { if (this.safe > 0 || this.respT > 0) return; t.hp -= d; FX.shake = Math.max(FX.shake, .5); SND.hit(); this.hurt = .5; if (t.hp <= 0 && !this.bail(own)) this.die(own); return; }
    if (t.bot && this.host) { t.by = own; t.hp -= d; if (t.hp <= 0) this.botDie(t); return; }
    if (mine) { this.ev.push([++this.evn, t.bot ? t.id : t.peer, Math.round(d), 'h']); if (this.ev.length > 14) this.ev.shift(); }
  },
  elite() { return ATK.on || ELITE.includes(this.type); },
  grdDie(t, quiet) { t.dead = true; t.emp = 0; if (t.wk) { t.m.material.color.setHex(0x4a4642); return this.cmdDie(t, quiet); } t.trk = t.st = 0; t.m.material.color.setHex(0x0b0a09); t.m.rotation.x = .12; if (!quiet) FX.boom(t.pos, t.kind == 'hq' ? 55 : 22, true); },
  // الطيار يقفز من الطائرة المكسورة: ما تنحسب موتة إلا إذا انقتل على الأرض
  bail(by) {
    const m = this.me; if (!m || m.dead || m.ground || this.role != 'jet' || m.agl < 4 && by != 'gnd' || !FOOT.can()) return false; m.dead = true; m.hp = 0; m.mesh.visible = false; m.crash = false; this.lk = null; this.pend = null; this.killer = by; FOOT.eject(by); if (by == 'gnd') { m.pos.y = Math.max(m.pos.y, groundY(m.pos.x, m.pos.z) + 3); FX.down(m); } else this.fall(m, false); const w = FX.wr[FX.wr.length - 1]; if (w?.j === m) w.j = null; return true;
  },
  // الارتطام صار أكيد؟ يقذف الطيار قبله بلحظة
  doom(m) {
    if (m.ground || m.gearDown || this.rmG || this.t < 1) return false; for (const c of [this.cmd, this.avc]) if (!c.dead && m.pos.distanceTo(c.pos) < 420) return false; const P = m.pos, v = m.vel; if (m.agl > 260) return false;
    const a = Math.max(0, t1.copy(Y).applyQuaternion(m.q).y) * Math.min(m.J.g, 7) * 7.6 - 9.81; for (let t = .12; t < .95; t += .1) { const x = P.x + v.x * t, y = P.y + v.y * t + Math.max(-9.81, a) * t * t * .5, z = P.z + v.z * t; if (y < 260 && hitBuilding(x, y, z, 2)) return t < .6; if (y < groundY(x, z) + 1) return v.y < -9 || groundY(x, z) > groundY(P.x, P.z) + 6; } return false;
  },
  // نهاية الدرون: ينفجر على هدفه أو يتحطم، ويطلع لك غيره
  uavHit(t) {
    const m = this.me, k = m.type == 'uavk', p = m.pos.clone(); if (m.dead) return; m.dead = true; m.hp = 0; m.dive = null; m.mesh.visible = false; m.crash = false; this.lk = null; this.pend = null; this.killer = null; if (k) p.y = Math.max(p.y, groundY(p.x, p.z) + 2); FX.boom(p, k ? 44 : 20, true); if (t && !t.dead) this.damage(t, k ? 480 : 60, 'agm', 'me'); if (k) this.splash(p, 80, 330, 'agm', 'me', t); this.deaths++; this.respT = 2.6; const n = this.lives + 1 - this.deaths; if (n > 0 && !this.over) this.say(t ? 'إصابة مباشرة! باقي لك ' + n + ' درونات' : 'تحطم الدرون. باقي لك ' + n, 3);
  },
  // ركوب طائرة العدو من الأرض
  steal(ty, s) {
    const o = this.me, n = o.name; this.type0 ??= this.type; o.remove(); this.type = ty; const m = this.me = new Jet('me', ty, 0); m.me = true; m.name = n; this.jets.set('me', m); m.spawn(new V3(s.x, groundY(s.x, s.z) + gearH(ty), s.z), s.h, 0); m.strip = s; this.thr = 1.3; m.thr = .8; m.ck = 0; this.rearm(); this.camQ = m.q.clone(); this.lt = 0; this.safe = 7; this.score += 500; this.log('سرقت ' + m.J.name + '  +500', 1); this.say('الطائرة صارت لك! تقلع الحين، كمّل القتال فيها', 5); SND.play('reheat', .8, 1.2);
  },
  lifeLost(q) { this.deaths++; this.respT = q ? 1.2 : 1; this.me.dead = true; this.killer = null; if (q) this.say('طائرة إنقاذ رجّعتك للقاعدة', 3); },
  lose() { this.over = { how: 'lose', t: .4 }; this.say('انتهت محاولاتك', 3); },
  die(by) {
    const m = this.me; m.dead = true; m.mesh.visible = false; this.fall(m, by == 'crash' || by == 'ram' || by == 'ram2'); this.deaths++; this.respT = 4.5; this.killer = by; m.crash = false; this.lk = null;
    const k = this.jets.get(by); this.say(by == 'ram' ? 'انتصار! اقتحمت مركز الأنظمة وسقطت كل الدفاعات' : k ? 'أسقطك ' + k.name : by == 'manpad' ? 'أصابك صاروخ كتف حراري' : WPN[by]?.adv ? 'أسقطتك منظومة ' + WPN[by].ar : by == 'sam' || by == 'lsam' ? 'أصابك صاروخ دفاع جوي' : by == 'aaa' ? 'أسقطتك المضادات الأرضية' : by == 'ram2' ? 'اقتحمت قيادة الطيران! طائرات العدو تنسحب' : 'تحطمت الطائرة', by == 'ram' ? 6 : 4);
    if (k?.peer) { this.ev.push([++this.evn, k.peer, 0, 'k']); if (this.ev.length > 14) this.ev.shift(); }
  },
  credit(n) { this.kills++; this.stats.air++; this.score += 300; this.log('أسقطت ' + n + '  +300', 1); this.say('إصابة مؤكدة', 2); SND.beep(880, .12); },
  // تحطم على الأرض أو إصابة في الجو يسقط بعدها الهيكل
  fall(j, hit) { if (hit || j.pos.y - groundY(j.pos.x, j.pos.z) < 14) FX.crash(j.pos, j.vel, j.J); else { FX.boom(j.pos, 15); FX.down(j); } },
  botDie(j) { j.dead = true; j.deadT = 3; j.mesh.visible = false; this.fall(j, j.crash); if (j.team == 0 && this.mode != 'pvp') this.log('سقط رفيقك ' + j.J.name, 0); else if (j.by == 'me') this.credit(j.J.name); else { const p = this.jets.get(j.by); if (p?.peer) { this.ev.push([++this.evn, p.peer, 0, 'k']); if (this.ev.length > 14) this.ev.shift(); } } },
  bullet(b, pr) { // تصادم الطلقة؛ true = تنتهي
    if (b.own == 'fx') return false;
    const p = b.p; if (p.y < groundY(p.x, p.z) + .5 || p.y < 260 && hitBuilding(p.x, p.y, p.z, 0)) { FX.spark(p); if (p.y < 260) { const b0 = hitBuilding(p.x, p.y, p.z, 1); if (b0 && b.own != 'fx') CITY.hit(b0, b.dmg * .4, p); } if (b.own == 'me') for (const g of this.grd) if (!g.dead && this.inG(g, p, 1, [9, 22])) { this.damage(g, b.dmg, 'gun', 'me'); break; } return true; }
    const s = t1.copy(p).sub(pr), L2 = s.lengthSq(), test = (o, r) => { const u = clamp(t2.copy(o).sub(pr).dot(s) / L2, 0, 1); return t2.copy(pr).addScaledVector(s, u).distanceTo(o) < r; };
    if (b.own == 'me') { for (const j of this.jets.values()) if (!j.dead && this.hostile(this.me, j) && test(j.pos, 8.5)) { FX.spark(j.pos); this.damage(j, b.dmg, 'gun', 'me'); return true; } for (const g of this.grd) if (!g.dead && (g.wk ? this.inCentre(p, 1, g) : test(g.pos, g.kind == 'hq' ? 20 : 6))) { FX.spark(p); this.damage(g, b.dmg, 'gun', 'me'); return true; } }
    else { const j = this.me, shooter = this.jets.get(b.own); if (j && !j.dead && (b.own == 'aaa' || shooter?.bot && this.hostile(shooter, j)) && test(j.pos, b.big ? 26 : 6)) { this.damage(j, b.dmg, 'gun', b.own); return true; }
      if (this.host && shooter?.bot) for (const o of this.jets.values()) if (o.bot && !o.dead && this.hostile(shooter, o) && test(o.pos, 7)) { this.damage(o, b.dmg, 'gun', b.own); return true; } }
    return false;
  },
  shoot(j, dt, own) { // المدفع: كل طلقة مرئية تمثل عدة طلقات حقيقية
    const g = j.J.gun; if (!g) return; j.gt = (j.gt || 0) + dt * 26; while (j.gt > 1) { j.gt--; const p = t1.set(.6, 0, -j.J.L * .5).applyQuaternion(j.q).add(j.pos), v = t2.set((Math.random() - .5) * .007, (Math.random() - .5) * .007, -1).normalize().applyQuaternion(j.q).multiplyScalar(1030).add(j.vel); FX.tracer(p, v, j.team, own, g[3] * (own == 'me' ? .9 : .32)); FX.fire.add(p, j.vel, .05, .5, 1.3, 3, 1.8, .7, 1); }
    if (own == 'me') { this.ammo.gun = Math.max(0, this.ammo.gun - g[2] * dt); if ((this.gs = (this.gs || 0) + dt) > .055) { this.gs = 0; SND.gun(); } FX.shake = Math.max(FX.shake, .1); }
  },
  // ---- أسلحة اللاعب
  weapons: ['ir', 'rad', 'agm', 'nuke'],
  cycle() { let i = this.weapons.indexOf(this.wpn); for (let k = 0; k < 4; k++) { i = (i + 1) % 4; if (this.ammo[this.weapons[i]] > 0) break; } this.pick(this.weapons[i]); },
  pick(w) { if (!(this.ammo[w] > 0)) return this.say('لا يوجد: ' + WPN[w].ar, 1.2); this.wpn = w; this.lk = null; this.lt = 0; SND.beep(520, .05); },
  targets() {
    const m = this.me, W = WPN[this.wpn], out = []; if (this.jam > 0) return out; const add = t => { const d = t.pos.distanceTo(m.pos), c = t1.copy(t.pos).sub(m.pos).normalize().dot(m.fwd); if (c > Math.cos(W.cone || .7) && d < (W.r || 9000) * (t.J ? lerp(.62, 1, clamp(t.J.rcs, 0, 1)) : 1)) out.push([Math.acos(c) + d / 40000, t]); };
    if (W.gnd) for (const g of this.grd) g.dead || g.adv && !this.elite() || W.emit && !g.adv && !['sam', 'lsam', 'radar', 'cmd'].includes(g.kind) || add(g); else for (const j of this.jets.values()) !j.dead && !(j.ck > 0) && !j.J.unseen && this.hostile(m, j) && add(j); return out.sort((a, b) => a[0] - b[0]).map(a => a[1]);
  },
  nextTarget() { const T = this.targets(); if (!T.length) return; this.lk = T[(T.indexOf(this.lk) + 1) % T.length]; this.lt = 0; this.manual = true; SND.beep(700, .04); },
  impact() { // نقطة سقوط القنبلة
    const p = this.me.pos.clone(), v = this.me.vel.clone(); for (let i = 0; i < 400; i++) { v.y -= 9.81 * .1; p.addScaledVector(v, .1); if (p.y < groundY(p.x, p.z)) return p; } return null;
  },
  // سحابة التخفي: 12 ثانية ما يشوفك أحد، وكل صاروخ معادي ضمن 15 كم ينفجر لما توصله الموجة
  cloak() {
    const m = this.me; if (m?.J.emp) return this.emp(); if (!m || m.dead || !m.J.cloak || m.ck > 0) return; if (this.ckCd > 0) return this.say('سحابة التخفي تجهز بعد ' + Math.ceil(this.ckCd) + ' ثانية', 1.2);
    m.ck = CLOAK.on; this.ckCd = CLOAK.on + CLOAK.cd; this.ckN = 0; FX.cloud(m.pos, m.vel); SND.play('blast', 1.4, .6); FX.shake = Math.max(FX.shake, .5); this.say('وضع التخفي: 12 ثانية', 2);
  },
  cloaks(dt) {
    this.ckCd = Math.max(0, (this.ckCd || 0) - dt);
    for (const j of this.jets.values()) {
      const gh = (j.ck > 0 || j.J.ghost) && !j.dead, on = j.ck > 0 && !j.dead; if (!gh !== !j.gh) j.ghost(gh); if (!on) { j.ck = 0; continue; } j.ck -= dt; const age = CLOAK.on - j.ck, R = Math.min(CLOAK.r, age * 9000), own = j === this.me ? 'me' : j.id; if (age < 4 && j.pos.distanceTo(CAM.position) < 5000) FX.cloud(t3.copy(j.pos).addScaledVector(j.fwd, -9), j.vel, 1);
      for (const x of this.msl) if (!x.gone && x.own !== own && (this.mode == 'pvp' || x.team != j.team) && x.p.distanceTo(j.pos) < R) { x.gone = true; FX.boom(x.p, 11); if (j === this.me) { this.ckN++; this.log('السحابة فجّرت ' + (x.W.ar || 'صاروخ'), 2); } }
      for (const b of this.bots()) if (b.ai.tg === j) b.ai.tg = null;
    }
  },
  // حارس الطائرة: أول ما يقرب صاروخ معادي 1.2 كم ينطلق له صاروخ اعتراض
  guard() {
    const m = this.me; if (!(this.ammo.aam > 0) || m.dead || m.ground) return; const go = (x, o) => { this.ammo.aam--; const d = t1.copy(x.pos).sub(m.pos).normalize().clone(), q = new Missile('aam', m.pos.clone().addScaledVector(d, 7), m.vel.clone().addScaledVector(d, 260), x, 'me', m.team); q.icpt = x; q.out = o; this.msl.push(q); SND.msl(); this.log('اعتراض تلقائي', 2); };
    for (const x of this.msl) if (x.t === m && !x.gone && !x.held && this.ammo.aam > 0 && x.p.distanceTo(m.pos) < WPN.aam.r) { x.held = 1; go(x); }
    for (const j of this.jets.values()) if (j.rm) for (const [id, r] of j.rm) if (r.at && !r.held && this.ammo.aam > 0 && r.p.distanceTo(m.pos) < WPN.aam.r) { r.held = 1; go({ get pos() { return r.p; }, vel: this.zero, k: r.k }, [j.peer, id]); }
  },
  // صواريخ صيد المنظومات: تختار أخطر منظومة قريبة وتنطلق لحالها
  autoSead(dt) {
    const m = this.me; this.ackd = (this.ackd || 0) - dt; if (!(this.ammo.sead > 0) || m.dead || m.ground || m.agl < 25 || this.ackd > 0 || this.pend || this.t < 3) return;
    let T = null, b = 1e9; const H = m.J.hunt || DANGER; for (const g of this.grd) { const i = H.indexOf(g.kind); if (g.dead || i < 0 || this.msl.some(x => x.k == 'sead' && x.own == 'me' && x.t === g)) continue; const r = t1.copy(g.pos).sub(m.pos), d = r.length(); if (d > WPN.sead.r || d < 900 || r.dot(m.fwd) / d < .1) continue; const s = i * 1e5 + d; if (s < b) { b = s; T = g; } }
    if (!T) { this.ackd = .3; return; } this.ammo.sead--; this.ackd = 2.6; this.cd = Math.max(this.cd, 1.1); this.lcT = 1.7; this.pend = { w: 'sead', t: .5, tg: T }; ARMS.open(m, 'sead', 1.5); SND.play('bay', .5, 1.5); this.log('إطلاق تلقائي على ' + T.name, 2);
  },
  fire() {
    const m = this.me, w = this.wpn, W = WPN[w]; if (!m || m.dead || this.pend || this.cd > 0 || m.ground) return;
    if (!(this.ammo[w] > 0)) { this.say('نفد السلاح: اهبط في القاعدة لإعادة التسليح', 2.5); return this.cycle(); }
    if (w == 'nuke') { const mh = 250; if (m.agl < mh) return this.say('ارتفع فوق ' + mh + ' متر أول', 1.8); if (NUKE.on && NUKE.t < (NUKE.big ? 18 : 12) || this.msl.some(x => x.k == 'nuke')) return; if (this.role == 'jet' && this.mode != 'pvp' && (NUKE.ap = NUKE.aim()) && !NUKE.wins(NUKE.ap)) return this.say('تقدم فوق المدينة أول، حتى ما تضيع القنبلة', 2); this.nkU++; }
    if (m.type == 'uavk') { if (m.dive) { m.dive = null; return this.say('توقف الانقضاض', 1.2); } if (!this.lk) return this.say('وجّه الدرون نحو هدف', 1.2); m.dive = this.lk; SND.beep(980, .15); return this.say('ينقض على ' + this.lk.name, 2); }
    let spot = null; if (w == 'agm' && !this.lk) { // بلا قفل: يضرب المكان اللي قدام الأنف، أرض أو مبنى
      const a = m.pos.clone(), h = (x, y, z) => y < groundY(x, z) || this.inCmd(a, 0) || this.inCentre(a, 0, this.avc) || y < 260 && hitBuilding(x, y, z, 0); for (let i = 0; i < 500 && !spot; i++) { a.addScaledVector(m.fwd, 14); if (h(a.x, a.y, a.z)) spot = { pos: a, gnd: 1, pt: 1, id: null }; } if (!spot) return this.say('وجّه أنف الطائرة نحو مبنى أو الأرض', 1.6); }
    if (!isBomb(w) && !spot && !(this.lk && this.lt >= W.lock)) return this.say(this.lk ? 'انتظر القفل' : 'لا يوجد هدف في المدى', 1.2);
    const bay = m.mesh.userData.bay; this.ammo[w]--; this.cd = Math.max(W.cd, bay ? 1.1 : .5); this.lcT = w == 'ir' && !bay ? 0 : bay ? 1.7 : 1.1; this.pend = { w, t: bay ? .5 : 0, tg: isBomb(w) ? null : spot || this.lk };
    if (bay) { ARMS.open(m, w, 1.5); SND.play('bay', .5, 1.5); } else this.release();
  },
  release() { // من نقطة التعليق الحقيقية أو من مخزن البطن
    const m = this.me, P = this.pend, b = m.mesh.userData.bay; this.pend = null; this.side = -(this.side || 1); const o = b ? b.held : ARMS.take(m, P.w), lp = o ? o.position.clone() : new V3(isBomb(P.w) ? 0 : this.side * 2.2, -1.3, 0), rail = P.w == 'ir' && !b;
    const x = new Missile(P.w, t1.copy(lp).applyQuaternion(m.q).add(m.pos), m.vel, P.tg && !P.tg.dead ? P.tg : null, 'me', m.team); x.sep = { j: m, o: lp, v: new V3(0, rail ? -.5 : P.w == 'nuke' ? m.J.tsar ? -12 : -9 : -13, 0), t: 0, d: P.w == 'nuke' ? m.J.tsar ? 1 : .7 : .42, rail, bomb: isBomb(P.w) }; x.ej = 0; if (P.w == 'nuke') { x.rl = 1; if (x.big) { x.dh = Math.min(350, m.agl * .5); NUKE.follow(x); } else this.say('القنبلة سقطت! ابتعد', 4); } if (P.w == 'sead') x.rl = 1; this.msl.push(x); if (b?.held) { b.remove(b.held); b.held = null; } SND.play('rel', .8);
  },
  flare() { const m = this.me; if (!m || m.dead || this.ammo.fl <= 0 || this.flT > 0) return; this.flT = .7; this.ammo.fl -= 2; this.dropFlares(m); },
  chaff() { const m = this.me; if (!m || m.dead || this.ammo.ch <= 0 || this.chT > 0) return; this.chT = .7; this.ammo.ch -= 2; this.dropChaff(m); },
  dropFlares(j) { j.fl++; if (j.pos.distanceTo(CAM.position) < 6000) for (let i = 0; i < 8; i++) this.flares.push({ j, w: (i >> 1) * .11, s: i & 1 ? 1 : -1, l: 3.4 + Math.random() }); },
  dropChaff(j) { j.ch++; if (j.pos.distanceTo(CAM.position) > 5000) return; SND.flare(); for (let i = 0; i < 46; i++) { t1.copy(j.pos).addScaledVector(j.fwd, -5 - Math.random() * 9); t2.set((Math.random() - .5) * 26, (Math.random() - .5) * 18 - 4, (Math.random() - .5) * 26).addScaledVector(j.vel, .22); FX.fire.add(t1, t2, .8 + Math.random() * 1.6, .22, .12, 1.5, 1.45, 1.35, 1, 2.2, -2); if (i % 4 == 0) FX.smoke.add(t1, t2, 2.4, 1, 6, .5, .5, .52, .22, 2); } },
  // ---- البوتات
  addBot(i, type, team, at) { const j = new Jet('b' + i, type, team); j.bot = i; j.msn = 0; j.ai = { t: 0, cd: 5 + Math.random() * 5, fl: 0, w: Math.random() * 6 }; if (at) j.spawn(at, Math.random() * 6.28, 220); this.jets.set(j.id, j); return j; },
  bots() { return [...this.jets.values()].filter(j => j.bot !== undefined); },
  spawnWave() {
    const pvp = this.mode == 'pvp', n = pvp ? 2 : this.squads()[this.wave - 1] | 0, pool = [['mig21', 'mig29', 'su35'], ['mig29', 'su35', 'su57'], ['su35', 'su57', 'j20', 'j25']][Math.min(this.wave, 3) - 1] || ['su35']; let id = 1;
    const slot = () => { while (this.jets.has('b' + id)) id++; return id; }, a = Math.random() * 6.28;
    if (!pvp) { // ينطلقون من جهة العاصمة ووجيههم عليك
      const p = this.me.pos, h = Math.atan2(-p.x, -p.z) + (Math.random() - .5) * 1.3, r = 5600 + Math.random() * 900; for (let i = 0; i < n; i++) { const g = h + (i - (n - 1) / 2) * .09, x = p.x + Math.sin(g) * r, z = p.z + Math.cos(g) * r, b = this.addBot(slot(), pool[Math.random() * pool.length | 0], 1, new V3(x, Math.max(groundY(x, z) + 700, clamp(p.y, 900, 5000) + (Math.random() - .3) * 700), z)); b.spawn(b.pos.clone(), g, 250); b.ai.tg = this.me.J.unseen || this.me.J.stealth || this.me.J.small ? null : this.me; b.ai.t = 3; }
    } else for (let i = 0; i < n; i++) { const r = 9500; this.addBot(slot(), pool[Math.random() * pool.length | 0], 1, new V3(Math.cos(a + i * .12) * r * .8, 1700 + Math.random() * 1500, -Math.abs(Math.sin(a + i * .12)) * r)); }
    if (this.mode == 'solo' && this.role == 'jet' && !this.bots().some(b => b.team == 0)) this.addBot(slot(), this.type == 'f35' ? 'f16b' : 'f35', 0, this.me.pos.clone().add(new V3(160, 60, 200)));
  },
  think(j, dt) {
    if (this.avc.dead && j.team == 1 && this.mode != 'pvp') { // بلا قيادة: ينسحبون من المعركة
      const d = new V3(j.pos.x, 0, j.pos.z).normalize(); d.y = .28; avoidGround(j, d); steer(j, d.normalize(), true); j.ctl.thr = 1.3; j.gun = false; j.ai.tg = null; if ((j.outT = (j.outT || 0) + dt) > 16 && j.pos.distanceTo(CAM.position) > 1500 || j.outT > 30) { j.remove(); this.jets.delete(j.id); } return;
    }
    const A = j.ai, D = [.55, .8, 1][this.opt.diff], hunt = this.alert && this.mode == 'solo' && j.team == 1 && !this.me.dead && !this.me.J.unseen && !this.me.J.small && !(this.me.ck > 0); A.t -= dt; A.cd -= dt; A.fl -= dt;
    if (A.t <= 0 || A.tg?.dead) { A.t = 2 + Math.random() * 2; let b = 1e9; A.tg = null; for (const o of this.jets.values()) if (!o.dead && !(o.ck > 0) && !o.J.unseen && this.hostile(j, o)) { const d = o.pos.distanceTo(j.pos) * (o === this.me && this.mode == 'solo' ? .4 : 1); if (d < b && d < (o.J.stealth ? 2500 : o.J.small ? 1300 : 16000)) { b = d; A.tg = o; } } }
    const dir = new V3(), T = A.tg; let thr = .9; j.gun = false;
    if (T) {
      dir.copy(T.pos).sub(j.pos); const R = dir.length(), cl = dir.clone().normalize().dot(j.fwd);
      if (R < 2600) dir.addScaledVector(T.vel, R / 1100).addScaledVector(j.vel, -R / 1100); dir.normalize();
      if (R < 220 && cl > .5) { dir.set(-j.fwd.z, .5, j.fwd.x).normalize(); } // تفادي الاصطدام
      const beh = T.fwd ? t1.copy(j.pos).sub(T.pos).normalize().dot(T.fwd) : 0; if (beh < -.4 && R < 1200 && cl < 0) { A.w += dt; dir.set(j.fwd.x + Math.cos(A.w * 1.7) * 1.4, Math.sin(A.w * 2.3) * .7, j.fwd.z + Math.sin(A.w * 1.7) * 1.4).normalize(); }
      thr = R > 2500 || j.vel.length() < 190 ? 1.3 : j.vel.length() > 300 ? .6 : 1;
      j.gun = R < 1000 && cl > .9975 - (1 - D) * .002 && Math.random() < .9; const st = T.J ? lerp(.45, 1, clamp(T.J.rcs, 0, 1)) : 1;
      if (A.cd < 0 && cl > .9 && R > 700 && R < (R > 5500 ? 11000 : 5500) * st * (.6 + D * .4)) { A.cd = lerp(20, 9, D) + Math.random() * 7; j.msn++; j.mt = T; this.botLaunch(j, T); }
      if (A.fl < 0 && this.msl.some(m => m.t === j && m.p.distanceTo(j.pos) < 1700)) { A.fl = lerp(5, 2.2, D); if (Math.random() < .35 + D * .45) this.msl.some(m => m.t === j && m.cf == 'fl') ? this.dropFlares(j) : this.dropChaff(j); }
    } else { const f = j.team == 0 && this.mode == 'solo' && !this.me.dead ? this.me.pos : null; if (hunt) { dir.copy(this.me.pos).sub(j.pos).normalize(); thr = 1.3; } else f ? dir.copy(f).add(t1.set(130, 40, 160)).sub(j.pos).normalize() : dir.set(-j.pos.x - j.pos.z * .8, (1800 - j.pos.y) * 2, -j.pos.z + j.pos.x * .8).normalize(); if (f) thr = j.pos.distanceTo(f) > 500 ? 1.3 : .75; }
    if (Math.hypot(j.pos.x, j.pos.z) > WORLD.limit) dir.set(-j.pos.x, 0, -j.pos.z).normalize(); if (j.pos.y > 7500) dir.y = -.3;
    avoidGround(j, dir); steer(j, dir, true); if (T) j.ctl.p *= lerp(.68, 1, D); j.ctl.thr = thr;
  },
  botLaunch(j, T) { ARMS.open(j, null, 1.3); const k = T.pos.distanceTo(j.pos) > 5000 ? 'rad' : 'ir'; if (T === this.me || T.bot !== undefined) { const x = new Missile(k, j.pos, j.vel, T, j.id, j.team), s = (j.sd = -(j.sd || 1)); x.sep = { j, o: new V3(s * (j.J.bays ? .4 : 2.7), -1.5, 0), v: new V3(0, k == 'ir' ? -.5 : -12, 0), t: 0, d: .42, rail: k == 'ir' && !j.J.bays }; x.ej = 0; this.msl.push(x); } },
  // الرادار: هل يرى الطائرة؟ المدى حسب بصمتها، ويحجبه الجبل أو الطيران المنخفض
  sees(g, m, det) {
    if (this.off || g.emp > 0 || m.J.unseen || m.ck > 0 || m.J.stealth && g.kind != 'sling') return false; // F-35 وF-22: مقلاع داوود فقط
    const d = g.pos.distanceTo(m.pos); if (d > det * Math.pow(m.J.rcs, .35) * (m.gearDown ? 1.2 : 1)) return false; const W = WPN[g.kind];
    if (W.sec) { let a = Math.atan2(m.pos.x - g.pos.x, m.pos.z - g.pos.z) - g.face; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > W.sec) return false; }
    if (d > 2200 && m.pos.y - groundY(m.pos.x, m.pos.z) < 75) return false; // ضائع في تشويش الأرض
    for (let i = 1; i < 12; i++) { const u = i / 12, x = lerp(g.pos.x, m.pos.x, u), z = lerp(g.pos.z, m.pos.z, u), y = lerp(g.pos.y + 14, m.pos.y, u); if (groundY(x, z) > y || y < 260 && hitBuilding(x, y, z, 0)) return false; } return true;
  },
  advanced(g, dt, D, m, d) {
    const W = WPN[g.kind]; if (g.m.userData.spin && !this.off && !(g.emp > 0)) g.m.userData.spin.rotation.y += dt * 1.6;
    if ((g.ck = (g.ck || g.i * .03) - dt) <= 0) { g.ck = .25; const D = g.m.userData.lod; g.see = !m.dead && !m.ground && m.pos.distanceTo(WORLD.base) > 3400 && this.sees(g, m, W.det * (this.net ? 1 : .72)); }
    if (m.ck > 0 || this.off || g.emp > 0) g.see = false, g.trk = 0; g.trk = clamp(g.trk + (g.see ? dt * D / 5 : -dt / 3.5), 0, 1); const st = g.trk >= 1 ? 2 : g.see && g.trk > .08 ? 1 : 0;
    if (st > g.st) { if (st == 1 && !(this.rwT > this.t)) { this.rwT = this.t + 5; this.log('رادار ' + W.ar + ' كشفك', 0); SND.beep(420, .1); } if (st == 2) { this.log(W.ar + ' يتتبعك: انزل خلف التضاريس أو ابتعد', 0); SND.beep(980, .16); } } g.st = st;
    if (this.off || g.emp > 0) return;
    // اعتراض القنابل والصواريخ والقذائف
    if (g.kind == 'dome' || g.kind == 'sling') {
      const el = this.elite(), R = g.kind == 'dome' ? 2600 : 1700, go = (t, x) => { const q = new Missile(g.kind, t1.copy(g.pos).setY(g.pos.y + g.m.userData.muz - 3).clone(), t2.copy(t.pos).sub(g.pos).normalize().add(Y).normalize().multiplyScalar(190).clone(), t, g.kind, 1); q.icpt = x; q.hard = 0; this.msl.push(q); };
      for (const x of this.msl) if (x.own == 'me' && x.W.gnd && !x.gone && !x.rl && x.p.distanceTo(g.pos) < R && x.l > .8) { x.rl = 1; if (Math.random() < (el ? .22 : .45)) go(x, x); }
      for (const s of this.shells) if (!s.rl && s.t < 2.2 && s.t > 1 && Math.hypot(s.p.x - g.pos.x, s.p.z - g.pos.z) < 1500) { s.rl = 1; if (Math.random() < .55) go({ pos: new V3(s.p.x, groundY(s.p.x, s.p.z) + 420, s.p.z), vel: this.zero }, s); }
    }
    if (g.st < 2 || g.cd > 0 || d > W.r * (m.J.rcs < .4 ? .8 : 1) || this.inb >= [1, 2, 3][this.opt.diff]) return;
    g.cd = (g.kind == 'dome' ? 17 : 26) + Math.random() * 10; this.inb++; const v = t1.copy(m.pos).sub(g.pos).normalize(); W.vl ? v.multiplyScalar(.12).setY(1) : v.setY(v.y + .55); this.msl.push(new Missile(g.kind, t2.copy(g.pos).setY(g.pos.y + g.m.userData.muz - 3).clone(), v.normalize().multiplyScalar(75).clone(), m, g.kind, 1)); FX.fire.add(g.pos, null, .3, 12, 20, 9, 5, 2, 1); this.log(W.ar + ' أطلقت عليك', 0);
  },
  ground(dt) {
    const m = this.me, D = [.5, .8, 1.15][this.opt.diff]; this.net = this.grd.some(r => r.kind == 'radar' && !r.dead && !(r.emp > 0)); this.off = !!this.cmd?.dead; this.inb = this.msl.filter(x => x.t === m && x.W.sk == 'r' && WPN[x.own]).length; for (const g of this.grd) {
      if (g.wk) { this.cmdStep(g, dt); continue; }
      if (g.dead) { if ((g.burn += dt) > .16) { g.burn = 0; if (g.pos.distanceTo(CAM.position) < 5000) { t1.copy(g.pos); FX.fire.add(t1, t2.set(1, 7, 0), .7, 3, 5, 2.2, .7, .12, .7); FX.smoke.add(t1, t2.set(3, 13, 1), 5, 3, 17, .035, .032, .03, .7, .2); } } continue; }
      const d = g.pos.distanceTo(m.pos); g.cd -= dt * D; if (g.adv) { this.advanced(g, dt, D, m, d); continue; } if (this.off || g.emp > 0) continue; if (g.m.userData.spin && g.kind != 'tank') g.m.userData.spin.rotation.y += dt; if (m.dead || m.ground || m.J.stealth || m.ck > 0) continue; if (g.cd > 0) continue; const st = lerp(.5, 1, clamp(m.J.rcs, 0, 1)), alt = m.pos.y - g.pos.y, rd = this.net ? 1 : .6;
      if (g.kind == 'manpad') { if (d < 4200 * (m.thr > 1 ? 1 : .62) && alt > 25) { g.cd = 13 + Math.random() * 9; this.msl.push(new Missile('manpad', t2.copy(g.pos).clone(), t1.copy(m.pos).sub(g.pos).normalize().multiplyScalar(60).clone(), m, 'manpad', 1)); } }
      else if ((g.kind == 'sam' || g.kind == 'lsam') && d < WPN[g.kind].r * st * rd && alt > 260 && this.inb < 3) { this.inb++; g.cd = 17 + Math.random() * 9; const v = t1.copy(m.pos).sub(g.pos).normalize(); v.y += .5; this.msl.push(new Missile(g.kind, t2.copy(g.pos).setY(g.pos.y + 6).clone(), v.normalize().multiplyScalar(70).clone(), m, g.kind, 1)); }
      else if (g.kind == 'aaa' && d < 2700 * (.6 + st * .4)) { g.cd = (g.b = ((g.b | 0) + 1) % 14) ? .13 : 3.5; const T = d / 900, v = t1.copy(m.pos).addScaledVector(m.vel, T).sub(g.pos); v.y += 4.9 * T * T; const s = d * .03; v.x += (Math.random() - .5) * s; v.y += (Math.random() - .5) * s; v.z += (Math.random() - .5) * s; FX.tracer(t2.copy(g.pos).setY(g.pos.y + 3), v.divideScalar(T), 1, 'aaa', 5, T * 1.15, g.b % 3 == 0); }
    }
  },
  cmdStep(g, dt) {
    const s = g.m.userData.spin; if ((g.ck = (g.ck || 0) - dt) <= 0) { g.ck = .3; const D = g.m.userData.lod; g.m.geometry = g.pos.distanceTo(CAM.position) > 1500 ? D.far : D.near; } if (!g.dead) { if (!(g.emp > 0)) s.rotation.y += dt * .9; return; }
    g.wk.visible = true; if (g.shd) g.shd.visible = false; if (g.fall >= 9) { g.m.visible = false; g.wk.position.y = g.y0 - .6; return; }
    g.fall += dt; const k = clamp(g.fall / 3, 0, 1), e = k * k; g.m.position.y = g.y0 - e * 30; g.m.rotation.z = Math.sin(k * 40) * .008 * (1 - k) + e * .07; g.wk.position.y = g.y0 - .6 - (1 - e) * 9; s.rotation.z = Math.min(1.2, e * 2.4); if (Math.random() < dt * 26) FX.dust({ x: g.pos.x, z: g.pos.z, y: g.y0, w: 21, d: 17, h: 20 }, .12); if (k >= 1) g.fall = 9;
  },
  // ---- المزامنة
  sync() {
    const E = !this.host, now = Date.now();
    for (const [id, p] of NET.P) {
      const s = p.s; let j = this.jets.get(id); if (!s?.in || now - p.at > 9000 || !Object.hasOwn(JETS, s.t)) { if (j) { j.remove(); this.jets.delete(id); } continue; }
      if (j && j.type != s.t) { j.remove(); this.jets.delete(id); j = null; }
      if (!j) { j = new Jet(id, s.t, 0); j.peer = id; j.fl = num(s.fl); j.ch = num(s.ch); this.jets.set(id, j); this.log((String(s.n || 'لاعب').slice(0, 16)) + ' دخل المعركة', 2); }
      if (j.at !== s.q9) { j.at = s.q9; j.age = 0; this.read(j, s.p, s.q, s.v); j.name = String(s.n || 'لاعب').slice(0, 16); j.hp = num(s.hp, 100); j.thr = clamp(num(s.th), 0, 1.3); j.gun = !!s.g; if (num(s.fl) > j.fl) this.dropFlares(j); j.fl = num(s.fl); if (num(s.ch) > j.ch) this.dropChaff(j); j.ch = num(s.ch); j.gl = num(s.gl, 1); j.gearDown = !!s.gd; { const c = clamp(num(s.ck), 0, CLOAK.on); if (c > 0 && !(j.ck > 0)) { FX.cloud(j.pos, j.vel); j.ck = c; } } j.kills = num(s.k) | 0; j.deaths = num(s.dt) | 0; const d = !!s.d; if (d && !j.dead) { j.dead = true; this.fall(j, j.pos.y - groundY(j.pos.x, j.pos.z) < 25); } j.dead = d; j.mesh.visible = !d; FOOT.remote(j, this.mode == 'coop' && d ? s.pl : null); }
      // مباراة التعاون وحدة للكل: اللي دخل متأخر يأخذ جولة اللي قبله
      if (this.mode == 'coop' && Array.isArray(s.gr) && Number.isInteger(s.gr[0]) && s.gr[0] > 1e9 && s.gr[0] !== this.epoch && !this.over && !Array.isArray(s.wn)) { const a = num(s.ag) - this.t; if (a > 1.5 || a > -1.5 && s.gr[0] < this.epoch) { this.epoch = s.gr[0]; this.wave = 0; this.grdReset(); CITY.reset(); } }
      if (this.mode == 'coop' && s.gr?.[0] === this.epoch) { if (s.al) this.alert = true; if (E && Number.isInteger(s.an)) this.airN = clamp(s.an, 0, 99); if (Array.isArray(s.wn) && s.wn[0] === this.epoch) this.finish('team'); }
      // الأحداث الموجهة لي
      const ev = Array.isArray(s.ev) ? s.ev : []; let last = this.seen.get(id); if (last === undefined) { last = ev.reduce((a, e) => Math.max(a, num(e?.[0])), 0); this.seen.set(id, last); }
      for (const e of ev) if (Array.isArray(e) && num(e[0]) > last) { last = num(e[0]); const d = clamp(num(e[2]), 0, 340); if (e[1] === NET.id) { if (e[3] == 'k') this.credit(j.name); else if (this.mode == 'pvp') this.damage(this.me, d, 'n', id); } else if (this.host && e[3] == 'h') { const b = this.jets.get(String(e[1])); if (b?.bot !== undefined) this.damage(b, d, 'n', id); } } this.seen.set(id, last);
      if (Array.isArray(s.xk)) for (const a of s.xk.slice(0, 6)) if (Array.isArray(a) && a[0] === NET.id) for (const x of this.msl) if (x.own == 'me' && x.id === a[1] && !x.gone) { x.gone = true; FX.boom(x.p, 11); }
      // صواريخه
      const ms = Array.isArray(s.ms) ? s.ms.slice(0, 8) : []; j.rm ||= new Map(); const live = new Set();
      for (const a of ms) { if (!Array.isArray(a)) continue; const k = num(a[0]); live.add(k); let r = j.rm.get(k); if (!r) { r = { m: a[5] == 'nuke' && j.J.tsar ? NUKE.mesh(1) : this.mslMesh(String(a[5])), p: new V3(num(a[1]), num(a[2]), num(a[3])), g: new V3(), k: a[5] }; r.m.position.copy(r.p); if (!isBomb(r.k)) PLUME.on(r.m, r.k); else if (r.m.userData.ch) r.m.userData.ch.visible = true; this.scene.add(r.m); j.rm.set(k, r); } r.g.set(num(a[1]), num(a[2]), num(a[3])); r.at = a[4] === NET.id; }
      for (const [k, r] of j.rm) if (!live.has(k)) { this.scene.remove(r.m); if (r.k != 'nuke') FX.boom(r.g, r.k == 'bomb' ? 48 : WPN[r.k]?.gnd ? 18 : 12); j.rm.delete(k); }
      // دمار الأهداف مشترك
      if (Array.isArray(s.gr) && s.gr[0] === this.epoch) for (const g of this.grd) if (!g.dead && (num(s.gr[1 + (g.i >> 5)]) >>> (g.i & 31) & 1)) this.grdDie(g);
      j.won ??= num(s.rm?.[0]); if (Array.isArray(s.rm) && s.rm[0] === this.epoch && j.won !== this.epoch) { j.won = this.epoch; this.say(this.mode == 'coop' ? 'انتصار! ' + j.name + ' اقتحم مركز الأنظمة' : j.name + ' اقتحم مركز الأنظمة وانتصر', 5); if (this.mode == 'coop') { this.score += 2500; this.wonT = 5; this.finish('team'); } }
      { const n = num(s.em?.[0]); if (j.emn === undefined) j.emn = n; else if (n > j.emn) { j.emn = n; if (j.J.emp) this.pulse(new V3(clamp(num(s.em[1]), -3e4, 3e4), clamp(num(s.em[2]), -100, 3e4), clamp(num(s.em[3]), -3e4, 3e4)), j); } }
      { const n = num(s.nk?.[0]); if (j.nkn === undefined) j.nkn = n; else if (n > j.nkn) { j.nkn = n; if (j.J.nuke && (this.mode == 'pvp' || s.nk[3] === this.epoch)) { this.log(j.name + (s.nk[4] ? ' رمى القيصر!' : ' رمى قنبلة نووية'), 0); NUKE.go(new V3(clamp(num(s.nk[1]), -2e4, 2e4), 0, clamp(num(s.nk[2]), -2e4, 2e4)), id, !!s.nk[4] && j.J.tsar); } } }
      CITY.merge(s.bd);
      if (this.mode == 'coop' && s.gr?.[0] === this.epoch && num(s.wv) > this.wave && num(s.wv) <= 3) this.wave = num(s.wv);
      if (E && Array.isArray(s.b)) { const ids = new Set(); let lowest = true; for (const [o, q] of NET.P) if (q.s?.in && now - q.at < 5000 && o < id) lowest = false; if (!lowest) continue; for (const a of s.b.slice(0, 9)) if (Array.isArray(a) && Object.hasOwn(JETS, a[1])) { const bid = 'b' + (num(a[0]) | 0); ids.add(bid); let b = this.jets.get(bid); if (b && b.type != a[1]) { b.remove(); this.jets.delete(bid); b = null; } b ||= this.addBot(num(a[0]) | 0, a[1], num(a[2])); if (b.at !== s.q9) { b.at = s.q9; b.age = 0; this.read(b, a[3], a[4], a[5]); b.hp = num(a[6], 100); b.gun = a[7] === 1; b.mt = a[8]; if (b.msn0 !== undefined && num(a[9]) > b.msn && a[8] === NET.id && !this.me.dead) this.botLaunch(b, this.me); b.msn = num(a[9]); b.msn0 = 1; const f = num(a[10]); if (f > b.fl) this.dropFlares(b); b.fl = f; if (num(a[13]) > b.ch) this.dropChaff(b); b.ch = num(a[13]); b.ai.tgp = a[11]; if (!!a[12] && !b.dead) FX.boom(b.pos, 20); b.dead = !!a[12]; b.mesh.visible = !b.dead; } } for (const b of this.bots()) if (!ids.has(b.id)) { b.remove(); this.jets.delete(b.id); } }
    }
    for (const j of [...this.jets.values()]) if (j.peer && !NET.P.has(j.peer)) { this.log(j.name + ' خرج', 2); if (j.rm) for (const r of j.rm.values()) this.scene.remove(r.m); j.remove(); this.jets.delete(j.id); }
  },
  read(j, p, q, v) { if (!Array.isArray(p) || !Array.isArray(q) || !Array.isArray(v)) return; j.np ||= new V3(); j.nq ||= new Q4(); const f = !j.init; j.np.set(...[0, 1, 2].map(i => clamp(num(p[i]), -3e4, 3e4))); j.nq.set(num(q[0]), num(q[1]), num(q[2]), num(q[3], 1)).normalize(); j.vel.set(...[0, 1, 2].map(i => clamp(num(v[i]), -900, 900))); if (f || j.pos.distanceTo(j.np) > 900) { j.pos.copy(j.np); j.q.copy(j.nq); j.init = 1; } },
  remote(j, dt) { j.age = (j.age || 0) + dt; if (j.np && j.age < 1.5) { j.np.addScaledVector(j.vel, dt); j.pos.addScaledVector(j.vel, dt).lerp(j.np, 1 - Math.exp(-dt * 9)); j.q.slerp(j.nq, 1 - Math.exp(-dt * 12)); } j.fwd.copy(F0).applyQuaternion(j.q); if (j.gun && !j.dead) this.shoot(j, dt, j.id); if (j.rm) for (const r of j.rm.values()) { t1.copy(r.g).sub(r.p); const L = t1.length(); r.p.lerp(r.g, 1 - Math.exp(-dt * 10)); if (L > .5) r.m.quaternion.setFromUnitVectors(F0, t1.divideScalar(L)); r.m.position.copy(r.p); if (!isBomb(r.k)) FX.trail(r.p, .9, r); } },
  publish() {
    const m = this.me, r1 = v => Math.round(v * 10) / 10, r4 = v => Math.round(v * 1e4) / 1e4, a3 = v => [r1(v.x), r1(v.y), r1(v.z)], a4 = q => [r4(q.x), r4(q.y), r4(q.z), r4(q.w)], gr = [this.epoch, 0, 0]; for (const g of this.grd) if (g.dead) gr[1 + (g.i >> 5)] = (gr[1 + (g.i >> 5)] | 1 << (g.i & 31)) >>> 0;
    const pid = t => t === m ? NET.id : t?.peer || t?.id || 0;
    NET.send({ in: 1, q9: ++this.sent, n: this.opt.nick, t: this.type, p: a3(m.pos), q: a4(m.q), v: a3(m.vel), hp: Math.round(m.hp), th: r1(m.thr), fl: m.fl, ch: m.ch, g: m.gun ? 1 : 0, gl: r1(m.gl), gd: m.gearDown ? 1 : 0, ck: r1(m.ck || 0), xk: this.xk, k: this.kills, dt: this.deaths, d: m.dead ? 1 : 0, pl: this.mode == 'coop' ? FOOT.pub() : null, ev: this.ev, gr, bd: CITY.pub(), rm: this.rm, wn: this.wn, ag: Math.round(this.t * 10) / 10, al: this.alert ? 1 : 0, an: this.host ? this.left()[1] : null, em: this.emN, nk: NUKE.n, wv: this.wave,
      ms: this.msl.filter(x => x.own == 'me' && x.k != 'aam').slice(-6).map(x => [x.id, r1(x.p.x), r1(x.p.y), r1(x.p.z), pid(x.t), x.k]), b: this.host ? this.bots().slice(0, 8).map(b => [b.bot, b.type, b.team, a3(b.pos), a4(b.q), a3(b.vel), Math.round(b.hp), b.gun ? 1 : 0, pid(b.mt), b.msn, b.fl, pid(b.ai.tg), b.dead ? 1 : 0, b.ch]) : null });
  },
  // ---- الحلقة
  control(dt) {
    const m = this.me, K = this.keys, c = m.ctl, s = this.stick, easy = !this.opt.real; let x = s.x, y = s.y;
    if (K.KeyA || K.ArrowLeft) x = -1; if (K.KeyD || K.ArrowRight) x = 1; const up = K.KeyW || K.ArrowUp, dn = K.KeyS || K.ArrowDown; if (up) y = easy ? 1 : 1; if (dn) y = -1;
    if (K.ShiftLeft || K.ShiftRight) this.thr = Math.min(1.3, this.thr + dt * .55); if (K.KeyZ) this.thr = Math.max(0, this.thr - dt * .55); c.thr = this.thr > 1 && this.thr < 1.06 ? 1 : this.thr; c.brk = K.KeyB || this.brk ? 1 : 0;
    const yaw = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0); this.pull = false; const out = Math.hypot(m.pos.x, m.pos.z) > WORLD.limit; if (out && this.out <= 0) this.say('خرجت من منطقة العمليات: عد فورا', 3); this.out = out ? this.out + dt : 0;
    if (m.dive) { const T = m.dive; if (T.dead) m.dive = null; else { const d = t3.copy(T.pos).sub(m.pos), H = Math.hypot(d.x, d.z); d.y += H > 900 ? clamp((H - 900) * .12, 0, 160) : -1; const v = d.clone().normalize().multiplyScalar(1.6).addScaledVector(t1.copy(m.vel).normalize(), -.6).normalize(); if (H > 900) avoidGround(m, v); steer(m, v, true, -1); c.thr = this.thr = 1.3; return; } }
    if (m.ground) { c.r = x; c.y = yaw || x; c.p = m.vel.length() > 68 ? clamp(easy ? y : -y, 0, 1) * .45 : 0; if (easy && m.vel.length() > 82) c.p = .3; return; }
    const forced = this.out > 9 || m.pos.y > 14000;
    if (easy || forced) {
      const h = Math.atan2(-m.fwd.x, -m.fwd.z), pt = Math.asin(clamp(m.fwd.y, -1, 1)); let nh = h - x * 1.35, np = clamp(pt + y * .85, -1.35, 1.35); if (forced) { nh = Math.atan2(m.pos.x, m.pos.z); np = m.pos.y > 13000 ? -.3 : 0; }
      let rm = false; const C = this.cmd; if (C && !C.dead && !m.gearDown && !forced && !m.J.uav) { // المساعد يستوي قبل المباني، إلا إذا اللاعب قاصد يقتحم المركز
        const to = t3.copy(C.pos).sub(m.pos); to.y += 1; const R = to.length(), an = to.angleTo(m.fwd); if (R < 2600 && an < .4 && !(this.rmT > this.t)) { this.rmT = this.t + 25; this.say('للاقتحام: وجّه الطائرة للمركز وانزل بالعصا', 3); }
        rm = this.rmG ? y < .3 && an < .7 : R < 4000 && an < .35 && y < -.1 || R < 700 && an < .07 && y < .25; if (rm) { nh = Math.atan2(-to.x, -to.z) - x * .5; const V = Math.max(60, m.vel.length()), dp = Math.asin(clamp(to.y / R, -1, 1)), vp = Math.asin(clamp(m.vel.y / V, -1, 1)); np = dp + clamp((dp - vp) * 1.6, -.35, .5); const T = (R - 30) / V, sink = m.agl + m.vel.y * Math.min(T, 1.6); if (R > 90 && sink < 14) np = Math.max(np, (14 - sink) / 60 + .04); } } this.rmG = rm;
      const fl = rm || m.type == 'uavk' && y < -.55 ? -9 : floorPitch(m), low = np < fl; if (fl > .2 && m.agl < 400) nh = h - x * .4; if (low) { np = fl; if (m.vel.y < -12 && m.agl < -m.vel.y * 5 + 40) nh = Math.atan2(-m.vel.x, -m.vel.z); } const d = new V3(-Math.sin(nh) * Math.cos(np), Math.sin(np), -Math.cos(nh) * Math.cos(np)); steer(m, d, low, y < -.06 ? -1 : 0); if (rm) { m.ctl.y = 0; } this.pull = fl > .12 && m.vel.y < -8 && !m.gearDown; if (Math.abs(x) < .06 && Math.abs(y) < .06 && !low && !forced && !rm) { c.p = clamp(-m.w.x * .1, -.1, .1); c.r = clamp(t2.copy(X).applyQuaternion(m.q).y * 1.8, -1, 1); } if (yaw) c.y = yaw;
      if (m.gearDown) { // مساعد الهبوط: دفع منخفض = نزول هادئ، دفع عال = صعود
        const want = this.thr > .6 ? 7 + y * 10 : m.agl < 14 ? -1.6 + Math.max(0, y) * 9 : -4 + y * (y > 0 ? 12 : 7); c.p = clamp((want - m.vel.y) * .09, -.3, .7); this.pull = false; if (Math.abs(x) < .06) c.r = clamp(t2.copy(X).applyQuaternion(m.q).y * 1.8, -1, 1); }
    } else { c.r = x; c.p = -y; c.y = yaw; t3.copy(m.pos).addScaledVector(m.vel, 3.5); this.pull = !m.gearDown && t3.y < groundY(t3.x, t3.z) + 25 && m.vel.y < -20; }
  },
  update(dt) {
    if (this.state != 'play') return; const m = this.me; this.t += dt; this.cd -= dt; this.flT = (this.flT || 0) - dt; this.chT = (this.chT || 0) - dt; this.safe -= dt; this.hitT = (this.hitT || 0) - dt; this.hurt = (this.hurt || 0) - dt; this.host = this.isHost();
    if (this.mode != 'solo') { this.sync(); if (NET.lost && !this.lostSaid) { this.lostSaid = 1; this.say('انقطع الاتصال بالغرفة', 5); } const e = this.mode == 'pvp' ? this.ep() : this.epoch; if (e != this.epoch) { this.epoch = e; this.grdReset(); CITY.reset(); this.say('جولة جديدة: عادت الأهداف والمباني', 3); } }
    if (m.dead) { if (ADF.on) ADF.step(dt); else if (ATK.on) ATK.step(dt); else if (FOOT.on) { FOOT.step(dt); if (this.me !== m) return; if (FOOT.on) { m.pos.copy(FOOT.p); m.vel.set(0, 0, 0); } } else if (!this.over && (this.respT -= dt) <= 0) this.deaths > this.lives ? this.lose() : this.respawn(false); }
    else { this.control(dt); const n = dt > .02 ? 3 : 2; for (let i = 0; i < n; i++) { m.step(dt / n); if (m.J.uav) { const T = m.dive, c = this.inCmd(m.pos, 3) ? this.cmd : this.inCentre(m.pos, 3, this.avc) ? this.avc : T && !T.dead && m.pos.distanceTo(T.pos) < 15 ? T : null; if (c || m.crash && this.t > .5) { this.uavHit(c || (T && m.pos.distanceTo(T.pos) < 45 ? T : null)); break; } continue; } if (!m.crash && this.t > .5 && this.inCmd(m.pos, 3)) { this.ram(); break; } if (this.inCentre(m.pos, 3, this.avc)) { this.grdDie(this.avc); this.stats.gnd++; this.score += GKIND.avc[2]; this.log('اقتحمت قيادة الطيران  +2500', 1); m.hp = 0; this.die('ram2'); this.deaths--; break; } } if (m.dead) ; else if (m.crash && this.t > .5 && (this.inCmd(m.pos, 9) || (this.rmG && !this.cmd.dead || this.cmd.dead && this.t - this.cmdT < 4 && !this.over) && m.pos.distanceTo(this.cmd.pos) < 60)) this.ram(); else if ((m.crash && this.t > .5 || this.doom(m)) && !this.bail('gnd') && m.crash && this.t > .5) { m.hp = 0; this.die('crash'); } m.gun = !!(this.trig || this.keys.Space) && this.ammo.gun >= 1 && !m.ground; if (m.gun && !m.dead) this.shoot(m, dt, 'me');
      if (m.ground && !m.strip && m.vel.length() < 6 && this.t > 5 && (m.hp < m.max || this.ammo.ir < m.J.load[0] || this.ammo.rad < m.J.load[1] || this.ammo.agm < m.J.load[2] || this.ammo.gun < (m.J.gun?.[1] | 0))) { this.rearm(); this.say('تم الإصلاح وإعادة التسليح. أقلع!', 3); SND.beep(660, .2); } }
    if (!this.alert && this.role != 'sam' && !m.dead && !m.ground && this.inAir(m.pos)) { this.alert = true; this.waveT = 2; this.say('دخلت المجال الجوي للعدو! طائراتهم انطلقت تطاردك', 5); SND.beep(520, .25); setTimeout(() => SND.beep(520, .25), 380); setTimeout(() => SND.beep(520, .25), 760); }
    if (this.over && (this.over.t -= dt) <= 0 && !this.over.up) { this.over.up = 1; this.onover(this.over.how); }
    // قفل
    if (!m.dead) { const W = WPN[this.wpn]; if (isBomb(this.wpn)) this.lk = null; else { const T = this.targets(); if (this.lk && !T.includes(this.lk)) { this.lk = null; this.lt = 0; this.manual = false; } if (!this.lk && T.length) { this.lk = T[0]; this.lt = 0; } else if (this.lk && !this.manual && this.lt < .15 && T[0] !== this.lk) this.lk = T[0]; if (this.lk) this.lt += dt; } }
    if (this.role == 'sam') ADF.run(dt); else if (this.role == 'atk') ; else if (this.host) {
      const B = this.bots(), foes = B.filter(b => b.team == 1); if (this.mode != 'solo') for (const b of B) if (b.ai.tg && b.ai.tg.remote) b.ai.tg = null;
      if (!foes.length && this.alert && !this.over && (this.mode == 'pvp' || this.wave < 3 && !this.avc.dead)) { this.waveT -= dt; if (this.waveT <= 0) { this.wave++; this.waveT = this.mode == 'pvp' ? 12 : 7; if (this.wave > 1 && this.mode != 'pvp') { this.score += 500; if (!m.dead) this.rearm(); } this.spawnWave(); this.mode != 'pvp' && this.wave > 1 && this.say(this.wave == 3 ? 'السرب الأخير يطاردك، وتسلّحت من جديد' : 'سرب ثاني انطلق يطاردك، وتسلّحت من جديد', 4); } }
      if (this.mode != 'pvp' && !this.over && this.t > 3) { const [a, b] = this.left(); if (!a && !b) this.finish('all'); else { const s = !a ? 1 : !b ? 2 : 0; if (s != this.fmsg) { this.fmsg = s; if (s) setTimeout(() => this.state == 'play' && !this.over && this.say(s == 1 ? 'سقطت كل الدفاعات! باقي قيادة الطيران' : 'انتهى طيران العدو! باقي مركز الأنظمة', 5), 2600); } } }
      for (const b of B) { if (b.dead) { if ((b.deadT = (b.deadT ?? 3) - dt) <= 0) { b.remove(); this.jets.delete(b.id); } continue; } this.think(b, dt); b.step(dt / 2); b.step(dt / 2); if (b.gun) this.shoot(b, dt, b.id); if (b.crash) this.botDie(b); }
    } else { const w = this.wave; if (w != this.lw) { if (this.mode == 'coop' && w > 1) { this.say('سرب جديد، وتسلّحت من جديد', 3); if (this.lw) this.rearm(); } this.lw = w; } }
    for (const j of this.jets.values()) { if (j.peer || j.bot !== undefined && !this.host) this.remote(j, dt); if (j.man) FOOT.stepRemote(j, dt); j.sync(); if (!j.dead) j.look(dt); else j.unrib(); }
    for (let i = 0; i < 1; i++) this.msl = this.msl.filter(x => { const n = Math.max(1, Math.ceil(dt / .017)); for (let k = 0; k < n; k++) if (x.step(dt / n)) { x.remove(); return false; } return true; });
    this.shells = this.shells.filter(s => { s.t -= dt; if (s.gone) return false; if (s.t > 0) return true; s.p.y = groundY(s.p.x, s.p.z) + 1; FX.boom(s.p, 26, true); this.splash(s.p, WPN.art.rad, WPN.art.dmg, 'art', 'me'); return false; });
    this.flares = this.flares.filter(f => { if (f.w >= 0) { if ((f.w -= dt) > 0) return true; f.w = -1; f.p = f.j.pos.clone().addScaledVector(f.j.fwd, -4); f.v = t1.set(f.s * (30 + Math.random() * 16), -20 - Math.random() * 18, 8).applyQuaternion(f.j.q).addScaledVector(f.j.vel, .9).clone(); SND.flare(); }
      f.l -= dt; f.v.multiplyScalar(1 - dt * 1.1); f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt); const k = .8 + Math.random() * .5; FX.fire.add(f.p, null, .05, 1.1 * k, 1.5 * k, 26, 17, 9, 1); FX.fire.add(f.p, null, .09, 3.4 * k, 5 * k, 1.6, .8, .3, .8); if (Math.random() < .3) FX.fire.add(f.p, t2.set((Math.random() - .5) * 14, (Math.random() - .5) * 14, (Math.random() - .5) * 14).addScaledVector(f.v, .5), .5, .28, .1, 9, 5, 2, 1, 1, -9); FX.smoke.add(f.p, t2.copy(f.v).multiplyScalar(.12), 2.6, .7, 4.2, .62, .59, .57, .5, 1); return f.l > 0; });
    this.cloaks(dt); this.emps(dt); this.wonT = Math.max(0, this.wonT - dt); this.autoSead(dt); this.guard(); if (this.pend) { if (m.dead) this.pend = null; else if ((this.pend.t -= dt) <= 0) this.release(); } for (const j of this.jets.values()) ARMS.step(j, dt);
    this.ground(dt); this.threat = null; let td = 1e9; if (!m.dead) { for (const x of this.msl) if (x.t === m) { const d = x.p.distanceTo(m.pos); if (d < td) { td = d; this.threat = { p: x.p, d, h: x.W.sk == 'h', n: x.W.ar }; } } for (const j of this.jets.values()) if (j.rm) for (const r of j.rm.values()) if (r.at) { const d = r.p.distanceTo(m.pos); if (d < td) { td = d; this.threat = { p: r.p, d, h: WPN[r.k]?.sk == 'h', n: WPN[r.k]?.ar || 'صاروخ' }; } } }
    // الطائرة تدافع عن نفسها: شعلات ورقائق تلقائية، وتصلح نفسها ببطء
    if (!m.dead && !m.ground) { this.atT = Math.max(0, (this.atT || 0) - dt); const T = this.threat; if (T && T.d < 1000 && this.atT <= 0) { const n = T.h ? this.ammo.fl : this.ammo.ch; if (n > 0) { this.atT = 2.6; T.h ? this.flare() : this.chaff(); } } if (m.hp < (this.hpL ?? m.hp)) this.hurtT = this.t; this.hpL = m.hp; if (m.hp < m.max * .7 && this.t - (this.hurtT || 0) > 7) this.hpL = m.hp = Math.min(m.max * .7, m.hp + m.max * .025 * dt); }
    SND.engine(m.thr, m.vel.length(), !m.dead, this.type); SND.lock(m.dead ? 0 : this.threat ? 3 : this.lk && this.wpn != 'art' && !m.gun ? this.lt >= (WPN[this.wpn].lock || 9) ? 2 : 1 : 0);
    for (const x of this.msgs) x.t -= dt; for (const x of this.feed) x.t -= dt;
    if (this.mode != 'solo' && NET.id && (this.pt = (this.pt || 0) + dt) > .066) { this.pt = 0; this.publish(); }
  },
  camera(dt) {
    if (ADF.on) return ADF.camera(dt); if (NUKE.camera(dt)) return; if (ATK.on) return ATK.camera(dt); if (FOOT.on) return FOOT.camera(dt);
    const m = this.me, c = CAM, V = m.vel.length(); this.lcT = Math.max(0, (this.lcT || 0) - dt); const under = this.lcT > 0 && !this.cam && m.agl > 60 ? m.mesh.userData.bay ? 1 : .6 : 0; this.lcK = (this.lcK || 0) + (under - (this.lcK || 0)) * (1 - Math.exp(-dt * (under ? 7 : 3)));
    if (m.dead) { const k = this.jets.get(this.killer); if (this.dp) c.position.add(t2.copy(m.pos).sub(this.dp)); (this.dp ||= new V3()).copy(m.pos); t1.copy(m.pos).add(t2.set(74, 34, 104)); c.position.lerp(t1, 1 - Math.exp(-dt * 1.5)); if (c.position.y < groundY(c.position.x, c.position.z) + 5) c.position.y = groundY(c.position.x, c.position.z) + 5; c.up.copy(Y); c.lookAt(m.pos); return; } this.dp = null;
    const tq = m.q.clone(); if (!this.opt.real && this.cam == 0) { const e = new THREE.Euler().setFromQuaternion(tq, 'YXZ'); e.z *= .45; if (Math.abs(e.x) < 1.2) tq.setFromEuler(e); }
    this.camQ.slerp(tq, 1 - Math.exp(-dt * (this.cam ? 40 : 6.5))); const L = m.J.L, ab = clamp((m.thr - 1) / .3, 0, 1), fov = (this.cam ? 68 : 62) + clamp(V / 500, 0, 1) * 9 + ab * 4; c.fov += (fov - c.fov) * Math.min(1, dt * 3); c.updateProjectionMatrix();
    m.mesh.visible = this.cam != 1; const q = this.cam ? m.q : this.camQ, o = this.cam ? m.J.uav ? t1.set(0, -.1, -L * .56) : t1.set(0, 1.1, -L * .34) : t1.set(L * .2 * this.lcK, L * lerp(.27, -.27, this.lcK), L * (1.38 + ab * .16 - .28 * this.lcK)); o.applyQuaternion(q); c.position.copy(m.pos).add(o); c.quaternion.copy(q); if (this.cam == 2 && this.lk) { t2.copy(this.lk.pos).sub(m.pos).normalize(); c.position.copy(m.pos).addScaledVector(t2, -L * 1.6); c.position.y += L * .32; c.up.copy(Y); c.lookAt(this.lk.pos); }
    const gy = groundY(c.position.x, c.position.z) + 1.4; if (c.position.y < gy) c.position.y = gy;
    const s = FX.shake + (m.gl > 7 ? .07 : 0) + ab * .025; if (s > .01) { c.rotateX((Math.random() - .5) * s * .035); c.rotateY((Math.random() - .5) * s * .035); }
  }
};
