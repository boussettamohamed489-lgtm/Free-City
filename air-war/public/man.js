// الجندي: شخصية واقعية بحركة مصوّرة، ويدين تمسك السلاح بحساب المفاصل. النموذج من Microsoft Rocketbox برخصة MIT
'use strict';
const MAN = {
  ok: false,
  async load() {
    const [b, T] = await Promise.all([fetch('man/man.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error('man'))), Promise.all(['body', 'head', 'helmet', 'gear', 'pistol', ...(LITE ? [] : ['body_n', 'head_n'])].map(n => new Promise((ok, no) => new THREE.TextureLoader().load('man/' + n + '.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (!n.endsWith('_n')) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, no))))]);
    const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n; this.H = H; this.T = T; this.B = H.bones.length; this.I = Object.fromEntries(H.bones.map((k, i) => [k, i]));
    this.geo = H.geo.map(g => { const e = new THREE.BufferGeometry(), A = (C, k, m, s, nm) => new THREE.BufferAttribute(new C(b.slice(o + g[k], o + g[k] + g.n * m * C.BYTES_PER_ELEMENT)), m, nm); e.setAttribute('position', A(Float32Array, 'p', 3)); e.setAttribute('normal', A(Int8Array, 'no', 3, 0, true)); e.setAttribute('uv', A(Float32Array, 'uv', 2)); e.setAttribute('skinIndex', A(Uint8Array, 'si', 4)); e.setAttribute('skinWeight', A(Uint8Array, 'sw', 4, 0, true)); e.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o + g.i, o + g.i + g.ni * 2)), 1)); let s = 0; g.g.forEach((c, i) => { e.addGroup(s, c, i); s += c; }); e.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), 2.5); return e; });
    this.anim = Object.fromEntries(H.anim.map(a => [a.n, { d: a.d, f: a.f, q: new Int16Array(b.slice(o + a.q, o + a.q + a.f * this.B * 8)), p: new Float32Array(b.slice(o + a.p, o + a.p + a.f * 12)) }]));
    // وضعية الأصل: مكان ودوران كل عظمة
    this.rm = H.rest.map(m => new THREE.Matrix4().fromArray(m)); this.rp = this.rm.map(m => new V3().setFromMatrixPosition(m)); this.rq = this.rm.map(m => new Q4().setFromRotationMatrix(m)); this.lp = this.rp.map((p, i) => { const k = H.par[i]; return k < 0 ? p.clone() : p.clone().sub(this.rp[k]).applyQuaternion(this.rq[k].clone().conjugate()); });
    this.inv = this.rm.map(m => m.clone().invert()); this.mats = new Map(); this.ok = true;
  },
  mat(tint) { // خامات مشتركة لكل لون زي
    let M = this.mats.get(tint); if (M) return M; const T = this.T, C = tint, mk = (i, c, r, n) => LITE ? new THREE.MeshLambertMaterial({ map: T[i], color: c }) : new THREE.MeshStandardMaterial({ map: T[i], color: c, roughness: r, metalness: 0, envMapIntensity: .8, normalMap: n || null });
    M = [mk(0, C, .92, T[5]), mk(1, 0xffffff, .62, T[6]), mk(2, C, .8), mk(3, C, .85), mk(4, 0xbbbbbb, .5)]; this.mats.set(tint, M); return M;
  }
};
// حلّ ذراع أو ساق من عظمتين حتى توصل النهاية لنقطة محددة
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new Q4(), _r = new Q4(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const basisQ = (x, y, o) => { const X = _a.copy(x).normalize(), Yy = _b.copy(y).addScaledVector(X, -X.dot(y)).normalize(), Zz = _c.crossVectors(X, Yy); return o.setFromRotationMatrix(_m1.makeBasis(X, Yy, Zz)); };
class Soldier {
  constructor(o = {}) {
    const lod = o.lod ?? (LITE ? 1 : 0); this.g = new THREE.Group(); const bones = MAN.H.bones.map(() => new THREE.Bone()); bones.forEach(b => { b.matrixAutoUpdate = false; });
    this.sk = new THREE.Skeleton(bones, MAN.inv); this.m = new THREE.SkinnedMesh(MAN.geo[lod], MAN.mat(o.tint || 0xffffff)); for (const b of bones) this.m.add(b); this.m.bind(this.sk, new THREE.Matrix4()); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.g.add(this.m);
    this.wq = bones.map(() => new Q4()); this.wp = bones.map(() => new V3()); this.lq = bones.map(() => new Q4()); this.ph = Math.random(); this.it = Math.random() * 3; this.v = 0; this.legY = 0; this.aim = 0; this.pit = 0; this.kick = 0; this.st = 'stand'; this.sk2 = 0; this.gun = null; this.ar = MAN.anim; this.k = {}; this.arm = 1;
  }
  hold(kind) { if (this.kind == kind) return; if (this.gun) this.g.remove(this.gun); this.kind = kind; this.gun = kind ? gunMesh(kind) : null; if (this.gun) this.g.add(this.gun); }
  sample(a, t, w, first) { // t من 0 إلى 1
    const f = t * (a.f - 1), i = Math.min(a.f - 2, f | 0), u = f - i, n = MAN.B, q = a.q, s = 1 / 32767; for (let b = 0; b < n; b++) { const j = (i * n + b) * 4, k = j + n * 4; _q.set(q[j] * s, q[j + 1] * s, q[j + 2] * s, q[j + 3] * s); _r.set(q[k] * s, q[k + 1] * s, q[k + 2] * s, q[k + 3] * s); _q.slerp(_r, u); first ? this.lq[b].copy(_q) : this.lq[b].slerp(_q, w); }
    const p = a.p, j = i * 3; _a.set(lerp(p[j], p[j + 3], u), lerp(p[j + 1], p[j + 4], u), lerp(p[j + 2], p[j + 5], u)); first ? (this.hip ||= new V3()).copy(_a) : this.hip.lerp(_a, w);
  }
  bend(k, x, y = 0, z = 0) { (this.k[k] ||= new THREE.Euler(0, 0, 0, 'YXZ')).set(x, y, z); }
  // o: move سرعة، dir اتجاه الحركة بالنسبة للنظر، pit زاوية النظر، aim هل يصوّب، st الحالة
  step(dt, o) {
    const I = MAN.I, R = MAN, A = this.ar, st = this.st = o.st || 'stand', ease = (k, v, r) => this[k] += (v - this[k]) * (1 - Math.exp(-dt * r)); ease('v', o.move || 0, 9); ease('aim', o.aim ? 1 : 0, 12); ease('pit', o.pit || 0, 20); this.kick *= Math.exp(-dt * 16); this.it += dt; ease('arm', st == 'stand' ? 1 : 0, 9);
    // الأرجل تمشي باتجاه الحركة والجذع يبقى على اتجاه النظر
    let dir = o.dir || 0, back = Math.abs(dir) > 1.75; if (back) dir -= Math.sign(dir) * Math.PI; if (this.v < .3) dir = 0; ease('legY', clamp(dir, -1.3, 1.3), 9); const v = this.v, sp = [0, 1.4, 3.07, 5.84];
    const stride = v < 1.4 ? 1.5 : v < 3.07 ? lerp(1.5, 2.36, (v - 1.4) / 1.67) : lerp(2.36, 3.5, clamp((v - 3.07) / 2.77, 0, 1)); this.ph = (this.ph + (back ? -1 : 1) * v / Math.max(stride, v > 5.84 ? v * .6 : 0) * dt + 1) % 1;
    this.sample(A.idle, this.it / A.idle.d % 1, 1, true); if (st == 'stand' && v > .05) { this.sample(A.walk, this.ph, clamp(v / 1.1, 0, 1)); if (v > sp[1]) this.sample(A.run, this.ph, clamp((v - 1.6) / 1.4, 0, 1)); if (v > sp[2]) this.sample(A.fast, this.ph, clamp((v - sp[2]) / 2.7, 0, 1)); }
    for (const k in this.k) this.k[k].set(0, 0, 0); let roll = 0, root = 0, lift = 0; const w = Math.sin(this.it * 1.7), w2 = Math.sin(this.it * 2.3 + 1);
    if (st == 'sit') { for (const s of 'LR') { this.bend(s + ' Thigh', 1.45, 0, 0); this.bend(s + ' Calf', -1.35); } root = .12; }
    else if (st == 'fall') { root = -1.32 + w * .05; this.bend('Spine', .16); this.bend('Spine1', .14); this.bend('Head', .7); for (const [s, m] of [['L', 1], ['R', -1]]) { this.bend(s + ' Thigh', -.12 + w2 * .05 * m, 0, m * -.26); this.bend(s + ' Calf', -.85 + w * .08 * m); } }
    else if (st == 'hang') { root = .06 + w * .05; for (const [s, m] of [['L', 1], ['R', -1]]) { this.bend(s + ' Thigh', .3 + w2 * .1 * m, 0, m * -.07); this.bend(s + ' Calf', -.42 - w * .1 * m); } this.bend('Head', -.12); }
    else if (st == 'swim') { root = -.95; lift = -.75; this.bend('Head', .7); for (const [s, m] of [['L', 1], ['R', -1]]) { this.bend(s + ' Thigh', Math.sin(this.it * 7) * .35 * m); this.bend(s + ' Calf', -.35 + Math.cos(this.it * 7) * .25 * m); } }
    else if (st == 'dead') { this.dt = (this.dt || 0) + dt; const k = clamp(this.dt / .75, 0, 1), e = k * k * (3 - 2 * k), s = this.fallS ||= Math.random() < .5 ? 1 : -1; root = e * 1.5 * s; lift = -e * .05; for (const [n, m] of [['L', 1], ['R', -1]]) { this.bend(n + ' Thigh', (.75 * (1 - Math.abs(2 * k - 1)) + .12 * e) * (m > 0 ? 1 : .6), 0, -m * .16 * e); this.bend(n + ' Calf', -(1 * (1 - Math.abs(2 * k - 1)) + .35 * e * (m > 0 ? 1 : .3))); this.bend(n + ' UpperArm', 0, 0, m * -.75 * e); } this.bend('Head', 0, .5 * e); }
    if (st != 'dead') this.dt = 0;
    // دورانات العالم بالترتيب من الحوض للأطراف
    const Q = this.wq, P = this.wp, ly = st == 'stand' ? -this.legY : 0, rootQ = _d.set(0, 0, 0) && new Q4().setFromEuler(new THREE.Euler(root, ly, 0, 'YXZ')), combat = st == 'stand' ? clamp(this.aim + .0, 0, 1) : 0, SP = { [I.Spine]: 1, [I.Spine1]: 1, [I.Spine2]: 1 };
    for (let i = 0; i < R.B; i++) {
      const p = R.H.par[i]; if (p < 0) { Q[i].copy(rootQ).multiply(this.lq[i]); P[i].copy(this.hip); P[i].y -= 1; P[i].applyQuaternion(st == 'stand' ? _q.identity() : rootQ); P[i].y += 1 + lift; if (st == 'dead') P[i].y = lerp(P[i].y, .16, clamp((this.dt || 0) / .75, 0, 1) ** 2); }
      else { Q[i].copy(Q[p]).multiply(this.lq[i]); P[i].copy(R.lp[i]).applyQuaternion(Q[p]).add(P[p]); }
      const n = R.H.bones[i], b = this.k[n]; if (b && (b.x || b.y || b.z)) Q[i].premultiply(_q.setFromEuler(b)); // انحناء إضافي بمحاور الجسم
      if (SP[i] && st == 'stand') { _q.setFromAxisAngle(Y, this.legY / 3); Q[i].premultiply(_q); _q.setFromAxisAngle(X, this.pit * .27 - .05 * combat); Q[i].premultiply(_q); }
      if (i == I.Head && st == 'stand') { _q.setFromAxisAngle(X, this.pit * .75).multiply(_r.setFromAxisAngle(Y, 0)).multiply(R.rq[i]); Q[i].slerp(_q, .8); if (this.kind != 'rpg') Q[i].premultiply(_q.setFromAxisAngle(Z, -.13 * this.aim)); }
    }
    if (o.free) o.free(this);
    if (this.gun) this.gunPose(st, v); else if (st == 'hang' || st == 'fall' || st == 'swim' || st == 'sit') this.armPose(st, w);
    for (let i = 0; i < R.B; i++) this.sk.bones[i].matrixWorldNeedsUpdate = true, this.sk.bones[i].matrix.compose(P[i], Q[i], this.one ||= new V3(1, 1, 1));
  }
  limb(a, b, c, T, pole, hq) { // a كتف، b كوع، c يد، T مكان الرسغ
    const R = MAN, P = this.wp, Q = this.wq, l1 = R.rp[a].distanceTo(R.rp[b]), l2 = R.rp[b].distanceTo(R.rp[c]), S = P[a], d = new V3().copy(T).sub(S), L = clamp(d.length(), .08, l1 + l2 - .004), n = d.normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pl = new V3().copy(pole).addScaledVector(n, -n.dot(pole)).normalize(), E = new V3().copy(S).addScaledVector(n, x).addScaledVector(pl, h), W = new V3().copy(S).addScaledVector(n, L);
    const set = (i, from, to, p0, p1, r0, r1) => { const q0 = basisQ(_d.copy(r1).sub(r0), p0, new Q4()), q1 = basisQ(_d.copy(to).sub(from), p1, new Q4()); Q[i].copy(q1.multiply(q0.conjugate())).multiply(R.rq[i]); }; const pr = this.pr0 ||= new V3(0, -.35, 1);
    set(a, S, E, pr, pl, R.rp[a], R.rp[b]); set(b, E, W, pr, pl, R.rp[b], R.rp[c]); P[b].copy(E); P[c].copy(W); if (hq) Q[c].copy(hq);
  }
  // اليد: h اتجاه الأصابع، p اتجاه باطن الكف
  hand(s, h, p) { const R = MAN, I = R.I, f = I[s + ' Forearm'], w = I[s + ' Hand'], h0 = new V3().copy(R.rp[w]).sub(R.rp[f]).normalize(), p0 = new V3(s == 'L' ? .75 : -.75, -.62, -.1), a = basisQ(h0, p0, new Q4()), b = basisQ(h, p, new Q4()); return b.multiply(a.conjugate()).multiply(R.rq[w]); }
  grip(s, at, h, p, q, pole) { const I = MAN.I, H = h.clone().applyQuaternion(q), N = p.clone().applyQuaternion(q), T = at.clone().applyQuaternion(q).add(this.gun ? this.gun.position : _d.set(0, 0, 0)).addScaledVector(H, -.085).addScaledVector(N, -.035); this.limb(I[s + ' UpperArm'], I[s + ' Forearm'], I[s + ' Hand'], T, pole, this.hand(s, H, N)); }
  gunPose(st, v) {
    const G = GUNS[this.kind], g = this.gun, I = MAN.I, P = this.wp; g.visible = st == 'stand' || st == 'dead'; if (st == 'dead') { const k = clamp(this.dt / .6, 0, 1); if (!k) return; g.position.set(.5, lerp(1.2, .06, k * k), -.25); g.quaternion.setFromEuler(new THREE.Euler(0, .7, 1.5 * k)); return; } if (st != 'stand') return this.armPose(st, Math.sin(this.it * 1.7));
    const sh = P[I['R UpperArm']], a = this.aim, run = clamp((v - 4.6) / 2, 0, 1) * (1 - a), bob = Math.sin(this.ph * 12.566) * .012 * clamp(v / 3, 0, 1) * (1 - a * .7);
    // وضعية التصويب: الأخمص على الكتف. وضعية الراحة: السلاح مائل على الصدر
    const S = new V3().copy(sh).add(_a.set(-.045 + G.sx, .035 + G.sy, -.09)), qa = new Q4().setFromEuler(new THREE.Euler(this.pit + this.kick * .05, 0, 0, 'YXZ')), qr = new Q4().setFromEuler(new THREE.Euler(lerp(-.55, G.rpg ? .5 : -.28, run) + this.pit * .3, lerp(.5, G.rpg ? .1 : 1.0, run), lerp(.25, .5, run), 'YXZ'));
    g.quaternion.copy(qr).slerp(qa, G.rpg ? .55 + .45 * a : a); const pa = new V3(0, 0, -G.stock + this.kick * .05).applyQuaternion(g.quaternion).add(S), pr = new V3().copy(sh).add(_a.set(-.13, G.rpg ? .03 : -.17, -.24 + run * .03)); if (G.rpg) pr.lerp(pa, .8); g.position.copy(pr).lerp(pa, a); g.position.y += bob; g.position.x += bob * .5;
    if (this.rl > 0) { const k = Math.sin(clamp(this.rl, 0, 1) * Math.PI); g.quaternion.multiply(_q.setFromEuler(new THREE.Euler(.35 * k, .1 * k, -.5 * k))); g.position.y -= .06 * k; }
    this.grip('R', G.r, G.rh, G.rp, g.quaternion, _d.set(.75, -1, .35).clone()); const lg = this.rl > 0 && !G.rpg ? _d.copy(G.l).lerp(G.mag, clamp(Math.sin(clamp(this.rl, 0, 1) * Math.PI) * 1.6, 0, 1)).clone() : G.l; this.grip('L', lg, G.lh, G.lp, g.quaternion, _d.set(-.45, -1, .1).clone());
  }
  armPose(st, w) {
    const P = this.wp, I = MAN.I, one = (s, m, t, h, p, pole) => this.limb(I[s + ' UpperArm'], I[s + ' Forearm'], I[s + ' Hand'], t, pole, this.hand(s, h, p)); if (this.gun) this.gun.visible = false;
    for (const [s, m] of [['L', -1], ['R', 1]]) { const S = P[I[s + ' UpperArm']];
      if (st == 'hang') one(s, m, new V3(S.x + m * .07, S.y + .47 + w * .015 * m, S.z - .1), new V3(-m * .1, 1, -.1), new V3(-m, 0, -.35), new V3(m, -.3, -.2));
      else if (st == 'fall') one(s, m, new V3(S.x + m * .42, S.y + .07 + w * .02, S.z - .22), new V3(m * .3, .1, -1), new V3(0, -1, 0), new V3(m, -.2, .6));
      else if (st == 'sit') one(s, m, new V3(m * .1, S.y - .52, S.z - .33), new V3(-m * .2, -.4, -1), new V3(-m, -.2, 0), new V3(m, -.4, .5));
      else if (st == 'swim') { const a = this.it * 5 + (m > 0 ? 3.14 : 0); one(s, m, new V3(S.x + m * .16, S.y + Math.sin(a) * .22, S.z - .15 - Math.cos(a) * .4), new V3(0, -.2, -1), new V3(0, -1, 0), new V3(m, .2, .3)); } }
  }
  free() { this.sk.dispose(); this.g.removeFromParent(); }
}
// ---- الأسلحة: كلاشنكوف، بندقية خرطوش للقرب، وقاذف RPG-7. نقطة الصفر عند المقبض والفوهة باتجاه -Z
const GUNS = {
  ak: { ar: 'كلاشنكوف AK', mag: [30, 180], cd: .1, dmg: 24, sp: .011, rl: 2.1, stock: .3, sx: 0, sy: -.02, r: new V3(0, -.075, .035), rh: new V3(-.25, -.35, -1), rp: new V3(-1, .1, .1), l: new V3(0, -.028, -.31), lh: new V3(.45, .35, -1), lp: new V3(.25, 1, .15), mz: .625 },
  sg: { ar: 'خرطوش للقرب', mag: [7, 35], cd: .72, dmg: 15, n: 10, sp: .055, rl: 2.4, stock: .34, sx: 0, sy: -.02, r: new V3(0, -.05, .05), rh: new V3(-.25, -.45, -1), rp: new V3(-1, .1, .1), l: new V3(0, -.045, -.33), lh: new V3(.45, .35, -1), lp: new V3(.25, 1, .15), mz: .62 },
  rpg: { ar: 'قاذف RPG-7', mag: [1, 6], cd: 1.2, dmg: 190, sp: .004, rl: 2.6, stock: 0, rpg: 1, sx: .03, sy: .12, r: new V3(0, -.12, -.1), rh: new V3(-.2, -.25, -1), rp: new V3(-1, .1, .1), l: new V3(0, -.12, -.3), lh: new V3(.3, -.2, -1), lp: new V3(1, .15, .1), mz: .62 }
};
GUNS.ak.range = 420; GUNS.sg.range = 60; GUNS.rpg.range = 600; { const m = new V3(0, -.12, -.14); for (const k in GUNS) { GUNS[k].clip = GUNS[k].mag; GUNS[k].mag = m; } }
const GUNGEO = {};
function gunMesh(kind) {
  if (!GUNGEO[kind]) {
    const L = [], col = (g, c) => { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); L.push(g); }, ST = [.035, .036, .04], DK = [.018, .018, .02], WD = [.30, .115, .035], W2 = [.23, .085, .028], OL = [.10, .115, .055], LT = [.12, .12, .125];
    // مقطع جانبي (z للأمام سالب، y) بسماكة x
    const side = (pts, w, c, b = .003) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, w - b * 2), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -w / 2 + b); g.rotateY(Math.PI / 2); g.computeVertexNormals(); col(g, c); };
    const cy = (r, z0, z1, y, c, r2 = r, x = 0, n = 16) => { const g = new THREE.CylinderGeometry(r2, r, Math.abs(z1 - z0), n); g.rotateX(-Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); col(g, c); }, bx = (w, h, d, x, y, z, c, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.translate(x, y, z); col(g, c); };
    if (kind == 'ak') {
      side([[.075, .038], [.075, -.022], [-.17, -.022], [-.17, .03], [-.14, .038]], .036, ST); side([[.07, .036], [.06, .054], [-.1, .056], [-.135, .036]], .031, ST, .006); for (let i = 0; i < 5; i++) bx(.034, .004, .006, 0, .056, .04 - i * .032, DK);
      side([[.075, .03], [.3, -.018], [.312, -.115], [.285, -.12], [.075, -.018]], .034, WD, .008); bx(.03, .118, .008, 0, -.066, .312, DK, -.14); // الأخمص الخشبي
      side([[.052, -.02], [.082, -.115], [.05, -.125], [.012, -.022]], .028, W2, .007); { const s = []; for (let i = 0; i <= 8; i++) { const t = i / 8; s.push([-.075 - t * t * .062, -.02 - t * .185]); } for (let i = 8; i >= 0; i--) { const t = i / 8; s.push([-.138 - t * t * .072, -.02 - t * .165]); } side(s, .025, [.055, .05, .045], .004); for (let i = 1; i < 6; i++) bx(.029, .004, .055, 0, -.02 - i * .03, -.108 - (i / 6) ** 2 * .062, DK, -.2 - i * .06); } // المخزن المقوس
      { const g = new THREE.TorusGeometry(.024, .0025, 5, 14, Math.PI); g.rotateY(Math.PI / 2); g.rotateX(Math.PI); g.translate(0, -.022, -.03); col(g, ST); bx(.004, .022, .005, 0, -.032, -.026, DK, .3); } side([[-.17, .004], [-.17, -.03], [-.38, -.024], [-.38, .004]], .042, WD, .009); side([[-.18, .045], [-.18, .016], [-.37, .016], [-.37, .042]], .034, WD, .008); for (const m of [1, -1]) for (let i = 0; i < 3; i++) bx(.003, .006, .03, m * .021, -.012, -.22 - i * .05, W2);
      cy(.0075, -.16, -.6, .008, ST); cy(.009, -.37, -.47, .034, ST); bx(.02, .04, .035, 0, .022, -.47, ST); bx(.012, .05, .014, 0, .035, -.57, ST); cy(.0022, .0, .001, 0, DK); bx(.003, .02, .003, 0, .068, -.57, DK); for (const m of [1, -1]) bx(.003, .024, .012, m * .009, .066, -.57, ST); cy(.012, -.6, -.635, .008, DK, .013); bx(.02, .012, .05, 0, .06, -.14, ST, .1); cy(.003, -.4, -.6, -.008, LT); bx(.018, .006, .02, .026, .022, -.06, LT); side([[.03, .012], [-.06, .006], [-.06, -.002], [.03, .002]], .042, LT, .001);
    } else if (kind == 'sg') {
      side([[.06, .036], [.06, -.03], [-.15, -.034], [-.18, -.02], [-.18, .036]], .036, [.03, .03, .032], .006); side([[.06, .026], [.13, -.012], [.33, -.02], [.345, -.135], [.31, -.14], [.17, -.075], [.09, -.075], [.04, -.03]], .036, [.028, .028, .03], .01); bx(.034, .128, .016, 0, -.076, .342, [.015, .012, .012], -.1);
      cy(.0115, -.17, -.63, .02, ST); cy(.0125, -.17, -.56, -.012, ST); cy(.0145, -.55, -.575, -.012, LT); side([[-.24, .004], [-.24, -.036], [-.42, -.036], [-.42, .004]], .04, [.026, .026, .028], .011); for (let i = 0; i < 9; i++) bx(.043, .03, .006, 0, -.016, -.25 - i * .02, DK); bx(.004, .012, .004, 0, .038, -.62, [.8, .7, .3]); bx(.018, .012, .09, 0, .042, -.06, DK); for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(.0095, .0095, .058, 10); g.translate(-.026, .002, .03 - i * .024); col(g, [.45, .04, .03]); const h = new THREE.CylinderGeometry(.0102, .0102, .014, 10); h.translate(-.026, -.026, .03 - i * .024); col(h, [.6, .42, .12]); }
      { const g = new THREE.TorusGeometry(.026, .003, 5, 14, Math.PI); g.rotateY(Math.PI / 2); g.rotateX(Math.PI); g.translate(0, -.03, -.03); col(g, ST); }
    } else {
      cy(.021, .42, -.3, 0, OL); cy(.024, -.02, .24, 0, WD, .024); for (let i = 0; i < 4; i++) cy(.0255, .02 + i * .06, .03 + i * .06, 0, W2); cy(.021, .42, .5, 0, OL, .021); cy(.047, .56, .48, 0, OL, .023, 0, 20); cy(.025, -.28, -.31, 0, OL);
      for (const [z, c] of [[-.1, W2], [-.3, W2]]) side([[z + .02, -.022], [z + .045, -.125], [z + .012, -.13], [z - .014, -.022]], .027, c, .007); bx(.006, .05, .008, 0, .045, -.27, ST); bx(.02, .055, .1, -.036, .055, -.1, DK); cy(.017, -.2, -.02, .085, DK, .017, -.036); cy(.021, -.02, .03, .085, DK, .017, -.036); bx(.006, .04, .008, 0, .04, .02, ST);
      cy(.02, -.3, -.4, 0, [.16, .17, .09]); cy(.02, -.4, -.46, 0, [.13, .15, .07], .042, 0, 20); cy(.042, -.46, -.53, 0, [.13, .15, .07], .042, 0, 20); cy(.042, -.53, -.68, 0, [.13, .15, .07], .009, 0, 20); cy(.009, -.68, -.71, 0, LT, .006); for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(.003, .05, .06); g.translate(0, .025, -.36); g.rotateZ(i * Math.PI / 2 + .78); col(g, LT); }
    }
    GUNGEO[kind] = mergeGeo(L);
  }
  GUNGEO.mat ||= LITE ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35, envMapIntensity: 1.1 }); const m = new THREE.Mesh(GUNGEO[kind], GUNGEO.mat); m.castShadow = true; return m;
}
// تجهيز الخامات مسبقا حتى ما تتقطع اللعبة أول ما يقفز الطيار
MAN.warm = function (R, cam) { const s = new Soldier({}), S = new THREE.Scene(); s.hold('ak'); s.step(.01, {}); S.add(s.g, new THREE.DirectionalLight(), new THREE.HemisphereLight()); S.fog = G.scene.fog; try { R.compile(S, cam); for (const t of Object.values(this.T)) R.initTexture(t); } catch { } s.free(); };
