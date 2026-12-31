// تفاصيل الواقعية: نبات وصخور قرب الأرض، قمرة القيادة، غبار الطيران المنخفض، وبخار اختراق الصوت
'use strict';
const DET = {
  
  init(scene, q) {
    this.scene = scene; this.q = q; const hi = q.fx, med = !hi && !LITE;
    // شبكة ثابتة العدد تلف حول الكاميرا: اللي يطلع من طرف يرجع من الطرف الثاني، فالكلفة ما تزيد مهما طرت
    this.N = hi ? 64 : med ? 50 : 34; this.S = hi ? 23 : med ? 25 : 27; this.R = this.N * this.S / 2; this.cx = this.cz = 1e9;
    const tree = canvasTex(512, 256, (c, _, h) => { const w = 256; // شجر محروق: جذع وأغصان
      const br = (x, y, a, l, t, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; c.strokeStyle = d > 3 ? '#4a3a30' : '#5d4a3d'; c.lineWidth = t; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (!d) return; for (let i = 0, n = d > 2 ? 3 : 2; i < n; i++) br(X, Y, a + (Math.random() - .5) * 1.5, l * (.62 + Math.random() * .2), t * .62, d - 1); };
      br(w * .25, h, -1.57, h * .3, 9, 5); br(w * .25, h * .8, -1.2, h * .2, 5, 4);
      for (let n = 0; n < 5; n++) { const bx = w * (.6 + n * .075), by = h * (.86 - Math.random() * .16), R = w * (.07 + Math.random() * .05); for (let i = 0; i < 230; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * R, k = Math.random() * .6 + .4 * (1 - (Math.sin(a) * r / R + 1) / 2); c.fillStyle = `rgb(${88 + k * 74},${80 + k * 58},${46 + k * 34})`; c.beginPath(); c.ellipse(bx + Math.cos(a) * r, by + Math.sin(a) * r * .9, 2 + k * 4, 1.5 + k * 2.5, a, 0, 7); c.fill(); } }
      for (let i = 0; i < 60; i++) { const x = w * (.55 + Math.random() * .4); c.strokeStyle = `rgb(${120 + Math.random() * 50},${100 + Math.random() * 40},60)`; c.lineWidth = 2; c.beginPath(); c.moveTo(x, h); c.lineTo(x + (Math.random() - .5) * 24, h * (.74 + Math.random() * .16)); c.stroke(); }
      // شجر أخضر: ورق كثيف وصنوبر
      const lf = (x, y, R, n, G) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * R, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q * .85, k = clamp(.75 - (Y - y) / R * .5 + Math.random() * .3 - .2, 0, 1); c.fillStyle = `rgb(${G[0] + k * 62},${G[1] + k * 78},${G[2] + k * 26})`; c.beginPath(); c.ellipse(X, Y, 2 + Math.random() * 3.4, 1.6 + Math.random() * 2.2, a, 0, 7); c.fill(); } };
      c.fillStyle = '#4b3826'; c.fillRect(w * 1.25 - 5, h * .55, 10, h * .45); for (const [x, y, R] of [[0, .36, .17], [-.1, .5, .13], [.1, .47, .14], [-.05, .24, .12], [.07, .28, .12]]) lf(w * (1.25 + x), h * y, w * R, 620, [30, 52, 18]);
      c.fillStyle = '#46331f'; c.fillRect(w * 1.75 - 4, h * .8, 8, h * .2); for (let i = 0; i < 9; i++) lf(w * 1.75, h * (.1 + i * .088), w * (.025 + i * .014), 90 + i * 45, [22, 46, 22]);
    }, true); tree.wrapS = tree.wrapT = THREE.ClampToEdgeWrapping; tree.anisotropy = 2;
    const quad = (u0, u1, W, T) => { const g = []; for (const r of [0, Math.PI / 2]) { const p = new THREE.PlaneGeometry(W, T); p.translate(0, T / 2, 0); p.rotateY(r); const u = p.attributes.uv, n = p.attributes.normal; for (let i = 0; i < u.count; i++) { u.setX(i, lerp(u0, u1, u.getX(i))); n.setXYZ(i, 0, 1, 0); } g.push(p); } return mergeGeo(g); };
    const rock = new THREE.IcosahedronGeometry(1, 1), P = rock.attributes.position; for (let i = 0; i < P.count; i++) { const k = .72 + .5 * hash2(Math.round(P.getX(i) * 9) + 40, Math.round(P.getY(i) * 9 + P.getZ(i) * 31) + 80); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * .62, P.getZ(i) * k); } rock.computeVertexNormals();
    const fade = m => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { s.uniforms.uR = { value: this.R }; s.vertexShader = 'uniform float uR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat dR=distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,cameraPosition.xz); transformed*=1.-smoothstep(uR*.72,uR*.98,dR);'); old.call(m, s, r); }; m.customProgramCacheKey = () => 'det' + (m.alphaTest ? 1 : 0); return m; };
    const leaf = fade(new THREE.MeshLambertMaterial({ map: tree, alphaTest: .35, side: THREE.DoubleSide, color: 0xffffff, emissive: 0xffe6cc, emissiveIntensity: .34, emissiveMap: tree })), stone = fade(new THREE.MeshLambertMaterial({ color: 0x8d6f58, emissive: 0x2c1f17 }));
    this.kinds = [[quad(0, .25, 8, 9), leaf, .3], [quad(.25, .5, 5.5, 4.6), leaf, .42], [quad(.5, .75, 10, 10), leaf, 0], [quad(.75, 1, 7, 13), leaf, 0], [rock, stone, .28]].map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, this.N * this.N); o.frustumCulled = false; o.receiveShadow = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceMatrix.array.fill(0); scene.add(o); return o; });
    this.o = new THREE.Object3D(); this.cockpit(); this.cone();
  },
  put(i, j, X, Z) {
    const s = this.S, h = hash2(X + 7000, Z + 9000), h2 = hash2(X + 1000, Z + 3000), h3 = hash2(X + 5000, Z + 2000), x = (X + h * .95) * s, z = (Z + h2 * .95) * s, y = groundY(x, z), k = j * this.N + i, r = Math.hypot(x, z), o = this.o;
    const patch = .5 + .5 * Math.sin(x * .0041 + Math.sin(z * .0033) * 2) * Math.cos(z * .0047), ok = y > 11 && r > 3350 && r < 16500 && !(Math.abs(x) < 420 && Math.abs(z - WORLD.base.z) < 1700) && Math.abs(groundY(x + 14, z) - groundY(x - 14, z)) < 17;
    let t = -1; if (ok) { if (h3 < .16 + patch * .5) t = h3 * 7 % 1 < .3 ? 0 : 1; else if (h3 > .86) t = 4; } if (y > 620 && t >= 0) t = h3 > .5 ? 4 : -1;
    { const T = WORLD.town, D = Math.hypot(x - T.x, z - T.z); if (D < 2150) { t = -1; const grove = Math.sin(x * .0093 + 2) * Math.cos(z * .0081) > .12; if (h3 < (D < 640 ? .3 : grove ? .62 : .09) && !TOWN.road(x, z) && !TOWN.plaza(x, z) && !hitBuilding(x, y + 1, z, 4)) t = h2 * 9 % 1 < .66 ? 2 : 3; if (t < 0 && h3 > .8 && D > 640) t = 1; } }
    for (const b of this.bl) if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r) { t = t == 2 && h2 > .5 ? 0 : -1; break; }
    for (let n = 0; n < 5; n++) { const m = this.kinds[n]; if (n == t) { const S = n == 4 ? .5 + h * h * 2.6 : .6 + h * .9; o.position.set(x, y - (n == 4 ? .1 : .15), z); o.rotation.y = h2 * 6.28; o.scale.set(S, S * (.8 + h2 * .5), S); } else o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(k, o.matrix); }
  },
  bl: [], blast(p, r) { // الانفجار يقتلع الشجر حوله
    if (r < 6 || !this.kinds) return; this.bl.push({ x: p.x, z: p.z, r }); if (this.bl.length > 60) this.bl.shift(); const N = this.N, s = this.S, md = a => (a % N + N) % N; if (this.cx > 1e8) return; let ch = 0;
    for (let Z = Math.max(this.cz, Math.floor((p.z - r) / s) - 1); Z <= Math.min(this.cz + N - 1, Math.floor((p.z + r) / s)); Z++) for (let X = Math.max(this.cx, Math.floor((p.x - r) / s) - 1); X <= Math.min(this.cx + N - 1, Math.floor((p.x + r) / s)); X++) { this.put(md(X), md(Z), X, Z); ch = 1; } if (ch) for (const m of this.kinds) m.instanceMatrix.needsUpdate = true;
  },
  scatter() {
    const p = CAM.position, high = p.y - groundY(p.x, p.z) > 750 || Math.hypot(p.x, p.z) < 2300; for (const m of this.kinds) m.visible = !high; if (high) return;
    const N = this.N, s = this.S, x0 = Math.floor(p.x / s) - N / 2, z0 = Math.floor(p.z / s) - N / 2, ox = this.cx, oz = this.cz; if (x0 == ox && z0 == oz) return; const md = a => (a % N + N) % N, all = Math.abs(x0 - ox) >= N || Math.abs(z0 - oz) >= N;
    for (let Z = z0; Z < z0 + N; Z++) for (let X = x0; X < x0 + N; X++) if (all || X < ox || X >= ox + N || Z < oz || Z >= oz + N) this.put(md(X), md(Z), X, Z);
    this.cx = x0; this.cz = z0; for (const m of this.kinds) m.instanceMatrix.needsUpdate = true;
  },
  // قمرة القيادة: مبنية أكبر وأبعد من الحقيقة لأن أقرب مسافة رسم 1.2 متر، والشكل من مكان الطيار واحد
  cockpit() {
    const g = this.cp = new THREE.Group(), M = (c, r = .8, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: .15, ...e }), dark = new THREE.MeshLambertMaterial({ color: 0x0b0c0e }), grey = new THREE.MeshLambertMaterial({ color: 0x1a1d20 }), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const sh = new THREE.Shape(); sh.moveTo(-1.75, -1.3); sh.lineTo(-1.62, -.1); sh.quadraticCurveTo(-1.3, .2, -.55, .24); sh.lineTo(.55, .24); sh.quadraticCurveTo(1.3, .2, 1.62, -.1); sh.lineTo(1.75, -1.3); const top = new THREE.ExtrudeGeometry(sh, { depth: .9, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 2, curveSegments: 10 }); add(top, dark, 0, -1.42, -4.1, .05);
    const pan = new THREE.PlaneGeometry(3.1, 1.25); add(pan, M(0xffffff, .7, { map: canvasTex(1024, 412, (c, w, h) => { c.fillStyle = '#202327'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.035)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } const scr = (x, y) => { c.fillStyle = '#0e1012'; c.fillRect(x, y, 26, 26); c.fillStyle = '#c4c9c6'; c.fillRect(x + 5, y + 11, 16, 3); }; for (const x of [96, 392, 688]) { c.fillStyle = '#121417'; c.fillRect(x - 34, 40, 308, 308); for (let i = 0; i < 6; i++) { scr(x - 32, 66 + i * 42); scr(x + 246, 66 + i * 42); } } c.fillStyle = '#c4c9c6'; for (const [x, y] of [[14, 14], [w - 22, 14], [14, h - 22], [w - 22, h - 22]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } c.font = '600 19px sans-serif'; c.fillText('MASTER ARM', 440, 384); c.fillText('ENG', 176, 384); c.fillText('STORES', 760, 384); }, true) }), 0, -1.82, -3.12, -.2);
    this.mfd = [-1, 0, 1].map(i => { const c = document.createElement('canvas'); c.width = c.height = 192; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; add(new THREE.PlaneGeometry(.72, .72), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), i * .896 , -1.745, -3.085, -.2); return { c, x: c.getContext('2d'), t }; });
    // زجاج العرض وإطار القبة
    const hud = M(0x3a4044, .5); for (const s of [1, -1]) { add(new THREE.BoxGeometry(.035, .82, .05), hud, s * .5, -.82, -3.3, -.35); add(new THREE.BoxGeometry(.16, .12, 4.4), grey, s * 1.78, -1.12, -1.6, 0, s * .03, s * -.35); add(new THREE.BoxGeometry(.1, 1.6, 4.4), dark, s * 1.86, -1.95, -1.6, 0, s * .03, s * .1); add(new THREE.BoxGeometry(1.2, .1, 3), grey, s * 1.75, -2.3, -1.6, .06, 0, 0); }
    add(new THREE.PlaneGeometry(.98, .8), new THREE.MeshBasicMaterial({ color: 0x9fe0b4, transparent: true, opacity: .05, depthWrite: false }), 0, -.82, -3.3, -.35);
    const bow = new THREE.CatmullRomCurve3([[-1.95, -1.6, -2.7], [-1.78, -.35, -2.75], [-1.2, .82, -2.62], [0, 1.32, -2.5], [1.2, .82, -2.62], [1.78, -.35, -2.75], [1.95, -1.6, -2.7]].map(p => new V3(...p))); add(new THREE.TubeGeometry(bow, 40, .085, 8), dark, 0, 0, 0); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.36, .15, .05), M(0x4a5258, .12, { metalness: 1, envMapIntensity: .8 })); m.position.set(s * 1.02, .84, -2.52); m.rotation.set(.1, -s * .28, -s * .72); g.add(m); }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = false; }); g.visible = false; this.scene.add(g); this.mt = 0; this.sway = new V3();
  },
  dials() { // عدادات عقارب لطائرات الستينات والسبعينات
    const m = G.me, [A, B, C] = this.mfd, W = 192, D = (x, a, b, r, t, k, v, n = 10) => { x.fillStyle = '#0c0d0e'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = '#8b8d88'; x.lineWidth = 3; x.stroke(); x.strokeStyle = '#e9e4d2'; x.lineWidth = 2; for (let i = 0; i <= n; i++) { const g = 2.36 + i / n * 4.71, c = Math.cos(g), s = Math.sin(g); x.beginPath(); x.moveTo(a + c * r * .92, b + s * r * .92); x.lineTo(a + c * r * .74, b + s * r * .74); x.stroke(); } x.fillStyle = '#e9e4d2'; x.textAlign = 'center'; x.font = '600 ' + Math.round(r * .27) + 'px sans-serif'; x.fillText(t, a, b - r * .28); x.fillText(v, a, b + r * .62); const g = 2.36 + clamp(k, 0, 1) * 4.71; x.strokeStyle = '#ffd98a'; x.lineWidth = 4; x.beginPath(); x.moveTo(a - Math.cos(g) * r * .2, b - Math.sin(g) * r * .2); x.lineTo(a + Math.cos(g) * r * .8, b + Math.sin(g) * r * .8); x.stroke(); };
    for (const s of [A, B, C]) { s.x.fillStyle = '#2c3a38'; s.x.fillRect(0, 0, W, W); }
    D(A.x, 62, 62, 56, 'KM/H', m.vel.length() / 420, Math.round(m.vel.length() * 3.6)); D(A.x, 138, 140, 48, 'RPM', Math.min(1, m.thr), Math.round(Math.min(1, m.thr) * 100)); D(A.x, 40, 152, 34, 'G', (m.gl + 2) / 11, m.gl.toFixed(1), 6);
    { const x = B.x, a = 96, b = 96, r = 84, up = t1.set(0, 1, 0).applyQuaternion(q1.copy(m.q).conjugate()), rl = Math.atan2(up.x, up.y), pt = Math.asin(clamp(m.fwd.y, -1, 1)); x.save(); x.beginPath(); x.arc(a, b, r, 0, 7); x.clip(); x.translate(a, b); x.rotate(rl); const h = pt * 95; x.fillStyle = '#5d8aa8'; x.fillRect(-200, -300, 400, 300 + h); x.fillStyle = '#5a4028'; x.fillRect(-200, h, 400, 300); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(-200, h); x.lineTo(200, h); for (let i = -4; i <= 4; i++) if (i) { x.moveTo(-18, h + i * 17); x.lineTo(18, h + i * 17); } x.stroke(); x.restore(); x.strokeStyle = '#ffb347'; x.lineWidth = 5; x.beginPath(); x.moveTo(a - 50, b); x.lineTo(a - 18, b); x.lineTo(a, b + 12); x.lineTo(a + 18, b); x.lineTo(a + 50, b); x.stroke(); x.strokeStyle = '#8b8d88'; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); }
    D(C.x, 130, 62, 56, 'ALT', (m.pos.y % 1000) / 1000, Math.round(m.pos.y)); D(C.x, 52, 138, 46, 'FUEL', m.hp / m.max, Math.max(0, Math.round(m.hp / m.max * 100))); D(C.x, 148, 154, 34, 'VS', .5 + m.vel.y / 300, Math.round(m.vel.y), 6);
    for (const s of this.mfd) s.t.needsUpdate = true;
  },
  screens() {
    if (G.me.J.old) return this.dials(); const m = G.me, J = m.J, [A, B, C] = this.mfd, W = 192, F = (x, t) => { x.fillStyle = '#03110a'; x.fillRect(0, 0, W, W); x.strokeStyle = '#2f8f55'; x.lineWidth = 2; x.strokeRect(2, 2, W - 4, W - 4); x.fillStyle = '#7dffa0'; x.font = '600 17px monospace'; x.textAlign = 'center'; x.fillText(t, W / 2, 20); };
    { const x = A.x; F(x, 'ENG'); const bar = (y, k, t, c) => { x.fillStyle = '#7dffa0'; x.textAlign = 'left'; x.fillText(t, 12, y); x.strokeRect(12, y + 8, W - 24, 14); x.fillStyle = c || '#7dffa0'; x.fillRect(14, y + 10, (W - 28) * clamp(k, 0, 1), 10); }; bar(48, m.thr / 1.3, 'THR ' + Math.round(Math.min(100, m.thr * 100)), m.thr > 1 ? '#ff9a3c' : 0); bar(92, m.vel.length() / J.vsl, 'SPD ' + Math.round(m.vel.length() * 3.6)); bar(136, m.hp / m.max, 'HULL ' + Math.max(0, Math.round(m.hp / m.max * 100)), m.hp < m.max * .35 ? '#ff4a36' : 0); }
    { const x = B.x, r = 74, a = W / 2, b = 110, h = Math.atan2(m.fwd.x, -m.fwd.z), co = Math.cos(h), si = Math.sin(h); F(x, 'RDR 9'); for (const k of [1, .5]) { x.beginPath(); x.arc(a, b, r * k, 0, 7); x.stroke(); } const dot = (p, c, s) => { const dx = p.x - m.pos.x, dz = p.z - m.pos.z, u = (dx * co + dz * si) / 9000 * r, v = (dz * co - dx * si) / 9000 * r; if (u * u + v * v > r * r) return; x.fillStyle = c; x.fillRect(a + u - s / 2, b + v - s / 2, s, s); }; for (const g of G.grd) if (!g.dead) dot(g.pos, g.adv ? '#ff9df2' : '#b98556', g.adv ? 6 : 4); for (const j of G.jets.values()) if (j !== m && !j.dead) dot(j.pos, G.hostile(m, j) ? '#ff4a36' : '#6cc4ff', 7); for (const s of G.msl) dot(s.p, '#fff', 3); x.fillStyle = '#7dffa0'; x.beginPath(); x.moveTo(a, b - 7); x.lineTo(a + 5, b + 5); x.lineTo(a - 5, b + 5); x.fill(); }
    { const x = C.x; F(x, 'STORES'); x.textAlign = 'left'; [['ir', 'IR'], ['rad', 'RAD'], ['lr', 'LR'], ['agm', 'AGM'], ['arm', 'ARM'], ['bomb', 'BMB'], ['gun', 'GUN']].forEach(([k, t], i) => { const on = G.wpn == k; x.fillStyle = on ? '#ffd15c' : G.ammo[k] > 0 ? '#7dffa0' : '#2f6b45'; x.fillText((on ? '>' : ' ') + t, 14, 46 + i * 21); x.fillText(String(G.ammo[k] | 0), 120, 46 + i * 21); }); }
    for (const s of this.mfd) s.t.needsUpdate = true;
  },
  cone() { // بخار التكاثف حول سرعة الصوت
    const g = new THREE.CylinderGeometry(.42, 1, 1, 36, 6, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, .5);
    this.vc = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: 0 }, uT: uTime, nz: { value: NOISE } }, vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); f=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float f; uniform float a,uT; uniform sampler2D nz; void main(){ float z=1.-u.y, n=texture2D(nz,vec2(u.x*2.,z*.5-uT*1.7)).r; float k=smoothstep(0.,.12,z)*pow(1.-z,1.4)*(.35+n)*(1.-f*.55); gl_FragColor=vec4(vec3(.93,.91,.9),k*a);\n#include <colorspace_fragment>\n}' })); this.vc.renderOrder = 5; this.vc.visible = false; this.vc.frustumCulled = false; this.scene.add(this.vc);
  },
  step(dt) {
    this.scatter(); const m = G.state == 'play' ? G.me : null, cp = this.cp, inside = !!m && !m.dead && G.cam == 1; cp.visible = inside;
    if (inside) { this.sway.lerp(t1.set(clamp(m.ctl.r, -1, 1) * -.035, clamp(1 - m.gl, -8, 3) * .012, 0), 1 - Math.exp(-dt * 6)); cp.quaternion.copy(CAM.quaternion); cp.position.copy(CAM.position).add(t2.copy(this.sway).add(t1.set(0, .34, 0)).applyQuaternion(CAM.quaternion)); if ((this.mt -= dt) <= 0) { this.mt = .16; this.screens(); } }
    this.vc.visible = false; if (!m || m.dead) return; const V = m.vel.length(), M = m.mach || 0;
    const w = clamp(1 - Math.abs(M - .985) / .055, 0, 1) * clamp((5200 - m.pos.y) / 2500, 0, 1); this.va = (this.va || 0) + ((G.cam == 1 ? 0 : w) - (this.va || 0)) * Math.min(1, dt * 4);
    if (this.va > .02) { const v = this.vc, L = m.J.L; v.visible = true; v.material.uniforms.a.value = this.va * .9; v.position.copy(m.pos).addScaledVector(m.fwd, L * .04); v.quaternion.copy(m.q); v.scale.set(L * .36, L * .3, L * .52); }
    if (M > 1.01 && this.pm <= 1.01 && this.pm > .5 && !(this.bt > G.t && this.bt < G.t + 9)) { this.bt = G.t + 8; SND.boom(120, 9); FX.shake = Math.max(FX.shake, .35); } this.pm = M;
    // غبار أو رذاذ خلف الطائرة قرب الأرض
    if (!m.ground && m.agl < 42 && V > 90) { this.dt = (this.dt || 0) + dt * (this.q.fx ? 95 : LITE ? 34 : 60); const k = 1 - m.agl / 42; while (this.dt > 1) { this.dt--; const s = (Math.random() - .5) * 14; t1.copy(m.pos).addScaledVector(m.vel, -Math.random() * .03); t1.x += s; t1.z += (Math.random() - .5) * 14; const y = groundY(t1.x, t1.z), wet = y < 1; t1.y = Math.max(y, 0) + 1; t2.set((Math.random() - .5) * 16, 4 + Math.random() * 9 * k, (Math.random() - .5) * 16).addScaledVector(m.vel, .78); wet ? FX.smoke.add(t1, t2, 1.1, 1.5, 7, .7, .72, .74, .4 * k, 1.4, -6) : FX.smoke.add(t1, t2, 1.8 + Math.random() * 1.4, 3, 17, .4, .27, .18, .62 * k, .9, -1); } FX.shake = Math.max(FX.shake, .05 * k); }
    if (Math.abs(m.aoa) > 18 && V > 60) FX.shake = Math.max(FX.shake, .1); // اهتزاز قبل فقدان الرفع
  }
};

// اختيار الجودة حسب معالج الرسوم، ثم يتعلم من الأداء الفعلي للمرات الجاية
const TIER = {
  names: { 0: 'خفيفة', 2: 'متوسطة', 1: 'عالية' }, order: ['0', '2', '1'],
  gpu() { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), s = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return s; } catch { return ''; } },
  guess(s, touch) {
    const mem = navigator.deviceMemory || 4, a = +(/Adreno\D*(\d{3})/i.exec(s) || [])[1], m = +(/Mali-G(\d+)/i.exec(s) || [])[1]; let t = touch ? '2' : '1';
    if (/swiftshader|llvmpipe|software/i.test(s)) t = '0'; else if (a) t = a >= 730 ? '1' : a >= 618 && a < 700 || a >= 700 ? '2' : '0'; else if (m) t = m >= 100 ? m >= 710 ? '1' : m >= 610 ? '2' : '0' : m >= 77 ? '1' : m >= 57 ? '2' : '0'; else if (/Immortalis|Xclipse|Apple/i.test(s)) t = '1'; else if (/PowerVR|Mali-[4T]/i.test(s)) t = '0';
    if (touch && mem <= 3) t = '0'; else if (touch && mem <= 4 && t == '1') t = '2'; return t;
  },
  pick(touch) { let l; try { l = JSON.parse(localStorage.getItem('ash_auto') || 'null'); } catch { } if (!l || !this.order.includes(l.t)) l = { t: this.guess(this.gpu(), touch), up: 0 }; this.l = l; return l.t; },
  // بعد كل دقيقة لعب: بطيء حتى مع أقل دقة ينزل درجة، ومرتاح تماما 3 دقائق يطلع درجة مرة وحدة
  learn(dt, avg, scale) {
    if (!this.l || document.hidden) return; this.t = (this.t || 0) + dt; this.a = (this.a || 0) + (avg > 30 && scale <= .62 ? dt : 0); this.g = (this.g || 0) + (avg < 18 && scale > .98 ? dt : 0); if (this.t < 60) return; const i = this.order.indexOf(this.l.t);
    if (this.a > 30 && i > 0) { this.l = { t: this.order[i - 1], up: 9 }; this.save(); } else if (this.g > 54 && i < 2 && this.l.up < 9 && ++this.l.up >= 3) { this.l = { t: this.order[i + 1], up: 0 }; this.save(); } else if (this.g > 54) this.save(); this.t = this.a = this.g = 0;
  },
  save() { try { localStorage.setItem('ash_auto', JSON.stringify(this.l)); } catch { } }
};
