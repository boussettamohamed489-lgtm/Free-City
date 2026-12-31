// القنبلة النووية: السقوط بالمظلة، الوميض، سحابة الفطر، وموجة تهدم المدينة وهي تمشي
'use strict';
const isBomb = k => k == 'bomb' || k == 'nuke';
const NUKE = {
  R: 4700, V: 900, on: false, fl: 0, L: [], fall: [], hot: [], n: null,
  mesh() { // قنبلة نحيفة بزعانف، ومظلة تنفتح وراها
    if (!this.bg) { const b = [], P = (g, c) => { if (g.index) g = g.toNonIndexed(); tint(g, c); b.push(g); }, pts = [[.001, 1.9], [.1, 1.82], [.19, 1.6], [.24, 1.2], [.24, -1.3], [.2, -1.75], [.001, -1.76]].reverse().map(p => new THREE.Vector2(p[0], p[1])), c = new THREE.LatheGeometry(pts, 20); c.rotateX(-Math.PI / 2); P(c, [.5, .52, .53]); for (const [z, h, q] of [[-1.35, .12, [.65, .04, .02]], [-.9, .05, [.85, .6, .03]], [.9, .05, [.1, .1, .1]]]) { const r = new THREE.CylinderGeometry(.245, .245, h, 20, 1, true); r.rotateX(Math.PI / 2); r.translate(0, 0, z); P(r, q); } for (let i = 0; i < 4; i++) { const f = new THREE.BoxGeometry(.03, .5, .62); f.translate(0, .34, 1.42); f.rotateZ(i * Math.PI / 2 + .785); P(f, [.3, .32, .33]); } this.bg = mergeGeo(b); this.bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .5, side: THREE.DoubleSide }); const d = new THREE.SphereGeometry(1.7, 18, 8, 0, 6.2832, 0, 1.25); d.rotateX(Math.PI / 2); d.translate(0, 0, 3.4); this.cg = d; this.cm = new THREE.MeshLambertMaterial({ color: 0xd9d2c2, side: THREE.DoubleSide, emissive: 0x2a2620 }); }
    const m = new THREE.Mesh(this.bg, this.bm), c = m.userData.ch = new THREE.Mesh(this.cg, this.cm); m.castShadow = true; c.visible = false; m.add(c); return m;
  },
  drag(v, l, dt) { v.y -= 9.81 * dt; v.multiplyScalar(Math.exp(-dt * (l > 1.1 ? .08 : .01))); },
  aim() { // أين تسقط لو رميتها الحين
    const m = G.me, p = m.pos.clone(), v = m.vel.clone(); let l = 0; for (let i = 0; i < 500; i++) { l += .12; this.drag(v, l, .12); p.addScaledVector(v, .12); const y = groundY(p.x, p.z); if (p.y < y) { p.y = y; return p; } } return null;
  },
  wins(p) { return Math.hypot(p.x, p.z) < 4000 || !!cityAt(p.x, p.z); },
  init(scene) {
    this.scene = scene; this.fb = new Fireball(scene, this.N = LITE ? 130 : QHI ? 360 : 250); this.fb.P.length = this.N;
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying float f; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); f=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float f; uniform float a; void main(){ gl_FragColor=vec4(vec3(.9,.95,1.)*pow(f,5.)*smoothstep(1.,.9,f)*a,1.); }' })); this.ball.visible = false; this.ball.frustumCulled = false; this.ball.renderOrder = 5; scene.add(this.ball);
    const g = new THREE.PlaneGeometry(2, 2, 44, 44); g.rotateX(-Math.PI / 2); this.burn = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: CITY.dec.material.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -20 })); this.burn.visible = false; this.burn.frustumCulled = false; this.burn.renderOrder = -2; scene.add(this.burn);
  },
  // own: 'me' أو رقم لاعب
  go(p, own) {
    this.reset(true); const r = Math.random, me = G.me; p = p.clone(); p.y = Math.max(0, groundY(p.x, p.z)); this.p = p; this.t = 0; this.on = true; this.own = own; this.fl = 1.6; this.hit = false; this.cam0 = own == 'me' || G.mode == 'coop'; const pvp = G.mode == 'pvp'; if (own == 'me') this.n = [((this.n?.[0]) | 0) + 1, Math.round(p.x), Math.round(p.z), G.epoch];
    this.L = CITY.all.filter(b => !b.dead).map(b => [Math.hypot(b.x - p.x, b.z - p.z), b]).filter(a => a[0] < this.R).sort((a, b) => a[0] - b[0]); this.i = 0; this.gr = G.grd.filter(g => !g.dead && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < this.R + 600);
    const N = this.N, P = this.fb.P; for (let i = 0; i < N; i++) { const u = i / N, k = u < .46 ? 0 : u < .66 ? 1 : 2, q = P[i], g = .8 + r() * .35; Object.assign(q, { k0: k, a: r() * 6.283, f: r() * 6.283, r: k ? r() : Math.sqrt(r()), h: r(), e: r(), vx: 0, vy: 0, vz: 0, d: 0, u: 0, g: p.y - 3000, l: 75, t: 75, x: p.x, y: p.y, z: p.z, s0: 1, s1: 1, T: k == 0 ? 1.75 : k == 1 ? 1.35 : .25, k: k == 0 ? 5.5 + r() * 2 : k == 1 ? 4.2 : 1, c: k == 2 ? [.17 * g, .14 * g, .105 * g] : [.21 * g, .17 * g, .145 * g] }); }
    { const a = this.burn.geometry.attributes.position; for (let i = 0, k = 0; i <= 44; i++) for (let j = 0; j <= 44; j++, k++) { const x = (j / 22 - 1) * 3300, z = (i / 22 - 1) * 3300; a.setXYZ(k, x, Math.max(groundY(p.x + x, p.z + z), 1) + 1.1 - p.y, z); } a.needsUpdate = true; this.burn.position.copy(p); this.burn.material.opacity = 0; this.burn.visible = true; }
    DET.blast(p, 2600); for (let i = 0; i < 90; i++) { const v = new V3(r() - .5, r() * .7, r() - .5).normalize().multiplyScalar(300 + r() * 500); FX.fire.add(p, v, 1 + r() * 1.6, 14, 3, 16, 9, 4, 1, .7, -30); }
    SND.play('blast', 2.4, .5); SND.play('boom1', 2, .45, .3); SND.play('thun', 2, .5, 1.4); SND.play('boom2', 1.8, .4, 2.4); FX.shake = 1.5;
    if (own == 'me' && !pvp && this.wins(p)) { G.safe = 60; for (const x of G.msl) if (x.team == 1) x.gone = true; G.score += 10000; G.finish('nuke'); } else if (own == 'me') G.say('انفجرت برّا المدينة', 4);
  },
  // انهيار جماعي: القريب يتبخر، والبعيد يبقى منه هيكل محروق
  drop(d, b) { if (b.dead) return; b.dead = b.cut = 1; b.hp = 0; CITY.dm.delete(b.id); CITY.bits[b.id >> 5] |= 1 << (b.id & 31); CITY.act = CITY.act.filter(x => x !== b); const im = b.im, C = this.C ||= new THREE.Color(); if (im?.instanceColor) { im.getColorAt(b.i, C); this.hot.push([b, C.clone()]); im.setColorAt(b.i, C.multiplyScalar(.09 + Math.random() * .08)); im.instanceColor.needsUpdate = true; } const k = d < 750 ? 1.05 : .5 + Math.random() * .42 - clamp((d - 2500) / 6000, 0, .25), a = Math.atan2(b.z - this.p.z, b.x - this.p.x), l = .04 + Math.random() * .12; b.s0 = b.sink; b.s1 = b.h * k; b.nt = 0; b.lx = Math.sin(a) * l; b.lz = -Math.cos(a) * l; this.fall.push(b); },
  step(dt) {
    this.fl = Math.max(0, this.fl - dt * (this.fl > 1 ? 1.1 : .42)); if (!this.on) return; const t = this.t += dt, p = this.p, w = this.V * t, E = Math.exp;
    while (this.i < this.L.length && this.L[this.i][0] < w) { this.drop(...this.L[this.i]); this.i++; }
    if (this.fall.length) this.fall = this.fall.filter(b => { b.nt += dt; const k = Math.min(1, b.nt / 1.1), e = k * k; b.sink = lerp(b.s0, b.s1, e); b.tx = b.lx * e; b.tz = b.lz * e; b.top = b.y + Math.max(0, b.h - b.sink); CITY.place(b); if (Math.random() < dt * (LITE ? .25 : .8) && CAM.position.distanceTo(t1.set(b.x, b.y, b.z)) < 5000) FX.dust(b, .25); if (k >= 1) { b.jx = 0; if (b.sink >= b.h) b.gone = 1, CITY.place(b); this.sd = 1; } return k < 1; }); else if (this.sd && this.i >= this.L.length) { this.sd = 0; CITY.shade(); }
    if (this.gr.length) this.gr = this.gr.filter(g => { if (g.dead) return false; if (Math.hypot(g.pos.x - p.x, g.pos.z - p.z) > w) return true; g.wk ? (g.dead = true, g.emp = 0, g.m.material.color.setHex(0x1a1714), G.cmdDie(g, true)) : G.grdDie(g, true); return false; });
    if (w < this.R + 1500) for (const j of G.jets.values()) if (!j.dead && j !== G.me && j.bot !== undefined && j.team == 1 && G.host && Math.abs(j.pos.distanceTo(p) - w) < this.V * dt * 2 && j.pos.distanceTo(p) < this.R) { j.by = this.own; G.botDie(j); }
    { const m = G.me, d = m && m.pos.distanceTo(p); if (m && !this.hit && w > d) { this.hit = true; FX.shake = Math.max(FX.shake, 1.7 * clamp(1.4 - d / 9000, .25, 1)); SND.play('blast', 1.8, .8); SND.play('sonic', 1.5, .7); if (G.mode == 'pvp' && d < 2600 && !m.dead && G.safe <= 0) { m.hp = 0; G.die(this.own == 'me' ? 'crash' : this.own); } } }
    this.ball.visible = w < 9000; if (this.ball.visible) { this.ball.position.copy(p); this.ball.scale.setScalar(Math.max(40, w)); this.ball.material.uniforms.a.value = 1.5 * Math.pow(1 - w / 9000, 1.5); }
    this.burn.material.opacity = clamp(t / 4, 0, .95); if (t > 74) { this.on = false; return; }
    // السحابة: كل كتلة تتبع مسارها حول حلقة الفطر أو الساق أو الغبار
    const up = 1 - E(-t * 2.6), H = 160 + 2450 * (1 - E(-t / 6.5)), Rc = (210 + 1050 * (1 - E(-t / 5.5)) + t * 4) * up, st = Math.min(1, t / 2.2), age = clamp((74 - t) / 14, 0, 1);
    for (const q of this.fb.P) {
      if (q.k0 == 0) { const f = q.f - t * .5 * E(-t / 26) - Math.min(t, 9) * .12, m = Rc * .44 * (.55 + .45 * q.r), R = q.h < .24 ? Rc * .55 * q.r : Rc * .6 + Math.cos(f) * m, a = q.a + t * .015; q.x = p.x + Math.cos(a) * R; q.z = p.z + Math.sin(a) * R; q.y = p.y + H + (q.h < .24 ? Rc * (.42 - .25 * q.r) : Math.sin(f) * m * .85); q.s0 = Rc * (.34 + .2 * q.e); q.a0 = 1; }
      else if (q.k0 == 1) { const u = (q.h + t * .03) % 1, R = (105 + 330 * (1 - u) ** 3 + u * u * 110) * (.3 + q.r) * st, a = q.a + t * .12 + u * 3; q.x = p.x + Math.cos(a) * R; q.z = p.z + Math.sin(a) * R; q.y = p.y + u * H * .97; q.s0 = (200 + 170 * q.e + (1 - u) ** 4 * 170) * (.35 + .65 * st); q.a0 = Math.min(1, u * 14, (1 - u) * 14); }
      else { const D = Math.min(w * .7, 500 + 2300 * Math.sqrt(q.r) * (1 - E(-t / 5))) * (.35 + .65 * q.r) + 60, a = q.a; q.x = p.x + Math.cos(a) * D; q.z = p.z + Math.sin(a) * D; q.y = Math.max(0, groundY(q.x, q.z)) + (70 + 130 * q.h) * st; q.s0 = (150 + 210 * q.e) * (.3 + .7 * st) * (1 + t * .02); q.a0 = .75 * E(-t / 30); }
    }
    this.up(dt, age, t);
  },
  up(dt, age, t) { // نفس رسم كرات النار، بشفافية ثابتة
    const F = this.fb, C = CAM.position, L = F.L; L.length = 0; for (const q of F.P) { q.D = (q.x - C.x) ** 2 + (q.y - C.y) ** 2 + (q.z - C.z) ** 2; L.push(q); } L.sort((a, b) => b.D - a.D); const [A, B, K] = F.b.map(b => b.array); let j = 0;
    for (const q of L) { A[j] = q.x; A[j + 1] = q.y; A[j + 2] = q.z; A[j + 3] = q.s0; B[j] = q.T * Math.exp(-t / q.k); B[j + 1] = q.a0 * .95 * age; B[j + 2] = q.e; B[j + 3] = q.g; K[j] = q.c[0]; K[j + 1] = q.c[1]; K[j + 2] = q.c[2]; K[j + 3] = t * .35; j += 4; } F.g.instanceCount = L.length; for (const b of F.b) b.needsUpdate = true;
    if (t < 5) { const k = Math.exp(-t * .9); MAGIC.put(t1.set(this.p.x, this.p.y + 160 + 2450 * (1 - Math.exp(-t / 6.5)), this.p.z), 2600, 5 * k, 3.4 * k, 1.9 * k, .5); }
  },
  cine() { return this.on && this.cam0 && this.t < 11 && !!G.me && !G.me.dead; },
  // كاميرا الانفجار: طائرتك قدامك والمدينة وراها
  camera(dt) {
    const o = this.cine(); if (o != this.co) document.body.classList.toggle('cine', this.co = o); if (!o) return false; const m = G.me, c = CAM, L = Math.min(22, m.J.L), d = t1.copy(m.pos).sub(this.p); d.y = 0; d.normalize(); const s = t2.set(-d.z, 0, d.x), H = lerp(300, 1250, sstep(0, 7, this.t)); m.mesh.visible = true; c.position.copy(m.pos).addScaledVector(d, L * 1.9).addScaledVector(s, L * .75); c.position.y += L * .32; const g = groundY(c.position.x, c.position.z) + 2; if (c.position.y < g) c.position.y = g; c.fov += (58 - c.fov) * Math.min(1, dt * 4); c.updateProjectionMatrix(); c.up.copy(Y); c.lookAt(this.p.x, this.p.y + H, this.p.z); const k = FX.shake; if (k > .01) { c.rotateX((Math.random() - .5) * k * .03); c.rotateY((Math.random() - .5) * k * .03); } return true;
  },
  hud(x, W, H, S, T, F, D) {
    if (this.fl > 0) { x.fillStyle = `rgba(255,${250 - 40 * (1 - Math.min(1, this.fl)) | 0},${238 - 120 * (1 - Math.min(1, this.fl)) | 0},${Math.min(1, this.fl * this.fl)})`; x.fillRect(0, 0, W, H); }
    const m = G.me; if (!m || m.dead || G.wpn != 'nuke' || this.on && this.t < 11) return; if ((this.at = (this.at || 0) - .02) <= 0) { this.at = .1; this.ap = m.ground ? null : this.aim(); } const a = this.ap; if (!a) return; const q = D.proj(a), ok = this.wins(a), c = ok ? '#8df0a4' : '#ffd15c'; x.direction = 'rtl'; F(15, 700); T(ok ? 'المدينة تحتك: اضغط إطلاق' : 'تقدم فوق المدينة ثم اضغط إطلاق', W / 2, H * .74, 'center', c); x.direction = 'ltr'; if (q.b) return; x.strokeStyle = c; x.lineWidth = 2.4; x.beginPath(); x.arc(q.x, q.y, 20 * S, 0, 7); x.moveTo(q.x - 30 * S, q.y); x.lineTo(q.x + 30 * S, q.y); x.moveTo(q.x, q.y - 30 * S); x.lineTo(q.x, q.y + 30 * S); x.stroke();
  },
  reset(keep) { const C = this.C ||= new THREE.Color(); for (const [b, c] of this.hot) if (!keep || !b.dead) { b.im.setColorAt(b.i, c); b.im.instanceColor.needsUpdate = true; } this.hot = keep ? this.hot.filter(a => a[0].dead) : []; this.fall = []; this.L = []; this.gr = []; this.on = false; this.fl = 0; this.co = false; document.body.classList.remove('cine'); if (!keep) this.n = null; if (this.fb) { this.fb.g.instanceCount = 0; this.ball.visible = this.burn.visible = false; } }
};
{ const u = FX.update, r = CITY.reset; FX.update = function (dt) { this.dt = dt; u.call(this, dt); NUKE.step(dt); }; CITY.reset = function () { NUKE.reset(); r.call(this); }; }
