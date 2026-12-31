// جزيئات: انفجارات، ذيول صواريخ، دخان، طلقات + الصوت
'use strict';
class Particles {
  constructor(scene, max, add) {
    this.max = max; this.i = 0; this.P = Array.from({ length: max }, () => ({ l: 0, t: 1 }));
    const g = this.g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new Float32Array(max * 4); this.c = new Float32Array(max * 4);
    g.setAttribute('iA', this.ia = new THREE.InstancedBufferAttribute(this.a, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iC', this.ic = new THREE.InstancedBufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: PUFF } },
      vertexShader: `attribute vec4 iA,iC; varying vec4 vC; varying vec2 vU; varying vec3 vFogW; ${BB_VERT} void main(){ vC=iC; vU=position.xy*.5+.5; gl_Position=projectionMatrix*bb(iA.xyz,position.xy,iA.w,fract(sin(iC.b*91.7+float(gl_InstanceID))*437.5)*6.28); }`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vU; varying vec3 vFogW; ${SKY_GLSL}${FOG_FN} void main(){ vec4 t=texture2D(map,vU);
${add ? 'float core=smoothstep(1.,0.,length(vU-.5)*2.); float a=mix(t.a,core*core,.45)*vC.a; gl_FragColor=vec4(vC.rgb*a*(1.-fogAmt(vFogW)*.8),1.);' : 'vec3 c=vC.rgb*(.55+t.r*.9); c=mix(c,hazeCol(normalize(vFogW)),fogAmt(vFogW)); gl_FragColor=vec4(c,t.a*vC.a*smoothstep(1.,12.,length(vFogW)));'}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = add ? 6 : 4; scene.add(o);
  }
  add(p, v, life, s0, s1, r, g, b, a, drag, up) {
    const q = this.P[this.i]; this.i = (this.i + 1) % this.max;
    q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v ? v.x : 0; q.vy = v ? v.y : 0; q.vz = v ? v.z : 0; q.l = q.t = life; q.s0 = s0; q.s1 = s1; q.r = r; q.g = g; q.b = b; q.a = a; q.d = drag || 0; q.u = up || 0;
  }
  update(dt) {
    let n = 0; const A = this.a, C = this.c;
    for (let i = 0; i < this.max; i++) {
      const q = this.P[(this.i + i) % this.max]; if (q.l <= 0) continue; q.l -= dt; if (q.l <= 0) continue;
      const k = Math.max(0, 1 - q.d * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * k + q.u * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const t = 1 - q.l / q.t, j = n++ * 4; A[j] = q.x; A[j + 1] = q.y; A[j + 2] = q.z; A[j + 3] = lerp(q.s0, q.s1, Math.sqrt(t));
      C[j] = q.r; C[j + 1] = q.g; C[j + 2] = q.b; C[j + 3] = q.a * (1 - t) * Math.min(1, t * 12 + .3);
    }
    this.g.instanceCount = n; this.ia.needsUpdate = this.ic.needsUpdate = true;
  }
}
// شريط دخان متصل يواجه الكاميرا، بدل نقط متفرقة
class Ribbon {
  constructor(scene, life, w0, w1, shade) {
    this.N = 40; this.life = life; this.w0 = w0; this.w1 = w1; this.p = []; const N = this.N, g = this.g = new THREE.BufferGeometry(), ix = [];
    g.setAttribute('position', this.a = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('s', this.b = new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.m = new THREE.Mesh(g, Ribbon['M' + shade] ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: shade } }, vertexShader: 'attribute vec2 s; varying vec2 v; void main(){ v=s; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float c; void main(){ float e=1.-v.x*v.x; gl_FragColor=vec4(vec3(c,c*.98,c*.95),v.y*e*e);\n#include <colorspace_fragment>\n}' }));
    this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; scene.add(this.m);
  }
  step(dt, at, alpha) {
    const P = this.p; for (const q of P) q.t += dt; while (P.length && P[P.length - 1].t > this.life) P.pop();
    if (P[0]?.a > 0 || alpha > 0) { P.unshift({ x: at.x, y: at.y, z: at.z, a: alpha, t: 0 }); if (P.length > this.N) P.pop(); }
    const n = P.length; this.m.visible = n > 2 && P.some(q => q.a > 0); if (!this.m.visible) { if (!alpha) P.length = 0; return; } const A = this.a.array, B = this.b.array, C = CAM.position;
    for (let i = 0; i < n; i++) {
      const q = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, ex = C.x - q.x, ey = C.y - q.y, ez = C.z - q.z; let sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex; const k = q.t / this.life, l = lerp(this.w0, this.w1, Math.sqrt(k)) / (Math.hypot(sx, sy, sz) || 1), j = i * 6, h = i * 4, f = q.a * (1 - k) * (1 - k) * Math.min(1, i / 2); sx *= l; sy *= l; sz *= l;
      A[j] = q.x + sx; A[j + 1] = q.y + sy; A[j + 2] = q.z + sz; A[j + 3] = q.x - sx; A[j + 4] = q.y - sy; A[j + 5] = q.z - sz; B[h] = 1; B[h + 1] = f; B[h + 2] = -1; B[h + 3] = f;
    }
    this.g.setDrawRange(0, (n - 1) * 6); this.a.needsUpdate = this.b.needsUpdate = true;
  }
  drop() { this.m.removeFromParent(); this.g.dispose(); }
}
const FX = {
  K: 1, // حمل المؤثرات: ينزل لحاله إذا تعب الجهاز
  init(scene, q) {
    this.smoke = new Smoke(scene, q.fx ? 2000 : LITE ? 480 : 1000); this.fire = new Particles(scene, q.fx ? 2200 : 800, true); this.shake = 0;
    // موجات صدمة: كرة شفافة تتمدد وحلقة على الأرض
    this.sw = []; for (let i = 0; i < 8; i++) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'varying float f; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); f=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float f; uniform float a; void main(){ gl_FragColor=vec4(vec3(1.,.82,.62)*pow(f,7.)*smoothstep(1.,.82,f)*a*1.6,1.); }' }), o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); o.visible = false; o.frustumCulled = false; o.l = 0; scene.add(o); this.sw.push(o); } this.swi = 0; this.deb = [];
    // طلقات متوهجة
    this.tr = []; const g = new THREE.BoxGeometry(.1, .1, 8); this.tm = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 260); this.tm.frustumCulled = false; this.tm.setColorAt(0, new THREE.Color(1, 1, 1)); this.tm.count = 0; scene.add(this.tm);
  },
  // الموجة الكهرومغناطيسية: قشرة زرقاء تتمدد بخيوط كهرباء، وحلقة تمشي على الأرض
  emp(p, R, v) {
    if (!this.em) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { a: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 o; varying float f; void main(){ o=position; vec4 p=modelViewMatrix*vec4(position,1.); f=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: `varying vec3 o; varying float f; uniform float a,t; float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); } float n(vec3 p){ vec3 i=floor(p),u=fract(p); u=u*u*(3.-2.*u); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),u.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),u.x),u.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),u.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),u.x),u.y),u.z); }
void main(){ vec3 d=normalize(o); float w=n(d*5.+t*1.7)*.6+n(d*12.-t*2.3)*.4; float z=pow(1.-abs(w-.5)*2.,18.); float e=pow(f,3.5); gl_FragColor=vec4((vec3(.12,.5,1.3)*e*.7+vec3(.5,1.3,2.)*z*(.25+e))*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); this.em = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m.clone()); o.visible = false; o.frustumCulled = false; o.renderOrder = 6; G.scene.add(o); return o; }); }
    const o = this.em[this.emi = ((this.emi | 0) + 1) % 2]; o.position.copy(p); o.R = R; o.v = v; o.t = 0; o.visible = true; POST.wave(p, 90); for (let i = 0; i < 60; i++) { const w = new V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(160 + Math.random() * 340); this.fire.add(p, w, .35 + Math.random() * .5, 1.6, .2, 2, 7, 14, 1, .8); } this.fire.add(p, null, .28, 40, 130, 2, 6, 13, 1);
  },
  empStep(dt) { for (const o of this.em || []) if (o.visible) { o.t += dt; const r = 12 + o.v * o.t; o.scale.setScalar(r); o.material.uniforms.t.value = o.t * 2; o.material.uniforms.a.value = (QHI ? 1.5 : .65) * Math.pow(Math.max(0, 1 - r / o.R), .7) + .05; if (r > o.R) o.visible = false; else if (Math.random() < dt * 60) { const a = Math.random() * 6.283, x = o.position.x + Math.cos(a) * r, z = o.position.z + Math.sin(a) * r, y = groundY(x, z) + 6; if (Math.hypot(x - CAM.position.x, z - CAM.position.z) < 6000) this.fire.add(new V3(x, y, z), null, .35, 14, 40, .6, 2.2, 5, .8); } } },
  zap(p, s, big) { const r = Math.random, w = new V3(); for (let k = 0; k < (big ? 4 : 1); k++) { const q = new V3(p.x + (r() - .5) * s, p.y + (r() - .2) * s, p.z + (r() - .5) * s); for (let i = 0; i < 7; i++) { this.fire.add(q, null, .14 + r() * .1, .9, .5, 3, 9, 18, 1); q.add(w.set(r() - .5, r() - .5, r() - .5).multiplyScalar(s * .35)); } } if (big) this.fire.add(p, null, .2, s, s * 2.6, 1.2, 4, 9, .9); },
  // سحابة التخفي: كتلة كثيفة حول الطائرة وموجة تنتشر، ثم ذيل يستمر معها
  cloud(p, v, k) {
    const w = new V3(), r = Math.random, S = this.smoke, hi = QHI ? 1 : .6, n = (k ? 6 : 130) * hi;
    for (let i = 0; i < n; i++) { w.set(r() - .5, (r() - .5) * .7, r() - .5).normalize().multiplyScalar(k ? 12 : 30 + r() * 95).addScaledVector(v, k ? .25 : .5); const c = .5 + r() * .22; S.add(p, w, k ? 3 + r() * 2 : 5 + r() * 5, k ? 5 : 10, k ? 26 : 34 + r() * 40, c, c * .97, c * .93, k ? .4 : .62, k ? .6 : .9, .5); }
    if (!k) { for (let i = 0; i < 40 * hi; i++) { w.set(r() - .5, (r() - .5) * .6, r() - .5).normalize().multiplyScalar(140 + r() * 160).add(v); this.fire.add(p, w, .5 + r() * .8, .5, .1, 9, 7, 4, 1, 1.4); } const o = this.sw[this.swi = (this.swi + 1) % this.sw.length]; o.position.copy(p); o.l = o.t = 1.3; o.s = 900; o.visible = true; }
  },
  boom(p, s, ground) {
    const v = new V3(), r = Math.random, d = p.distanceTo(CAM.position), F = this.fire, S = this.smoke, hi = QHI ? 1 : .55, Z = s * 1.25; p = p.clone();
    F.add(p, null, .1, Z * 3.4, Z * 5.5, 30, 22, 14, 1); F.add(p, null, .24, Z * 1.3, Z * 2.3, 16, 8, 2.6, 1); // وميض ثم قلب أبيض
    for (let i = 0; i < 34 * hi; i++) { v.set(r() - .5, r() - .3, r() - .5).normalize().multiplyScalar(Z * (3 + r() * 6)); F.add(p, v, .5 + r() * 1.3, Z * .045, Z * .012, 18, 8, 2.2, 1, .5, -16); }
    for (let i = 0; i < 24 * hi; i++) { v.set(r() - .5, r() - .35, r() - .5).multiplyScalar(Z * 4); F.add(p, v, .6 + r() * 1.1, Z * .4, Z * (1 + r() * .7), 1.9, .5, .06, .95, 2.6, 5); }
    for (let i = 0; i < 26 * hi; i++) { v.set(r() - .5, r() * (ground ? 1.5 : 1) - .3, r() - .5).multiplyScalar(Z * 3.2); const c = .03 + r() * .06; S.add(p, v, 3.5 + r() * 5, Z * .45, Z * (1.6 + r() * 1.3), c, c * .93, c * .88, .88, 1.6, 3.6); }
    for (let i = 0; i < (s > 10 ? 9 : 4) * hi; i++) { v.set(r() - .5, ground ? .35 + r() * .8 : r() - .35, r() - .5).normalize().multiplyScalar(Z * (2.4 + r() * 2.6)); this.deb.push({ p: p.clone(), v: v.clone(), l: 1 + r() * 1.4, z: Z * .05, t: 0 }); } // شظايا تجر دخانا ونارا
    if (this.deb.length > 90) this.deb.splice(0, this.deb.length - 90);
    if (ground) { for (let i = 0; i < 22 * hi; i++) { v.set((r() - .5) * .8, 1 + r() * 1.6, (r() - .5) * .8).multiplyScalar(Z * 2.8); S.add(p, v, 1.8 + r() * 2, Z * .22, Z * .85, .13, .1, .075, .95, 1.1, -16); } for (let i = 0; i < 22 * hi; i++) { const a = i / 22 / hi * 6.28; v.set(Math.cos(a) * Z * 4.4, Z * .25, Math.sin(a) * Z * 4.4); S.add(p, v, 1.6 + r(), Z * .3, Z * 1.1, .2, .16, .125, .6, 2.4, .5); } }
    const o = this.sw[this.swi = (this.swi + 1) % this.sw.length]; o.position.copy(p); o.l = o.t = .55 + s * .006; o.s = Z * (s > 20 ? 6 : 5); o.visible = true; this.shake = Math.max(this.shake, clamp(s * 12 / (d + 40), 0, 1.9)); SND.boom(d, s);
  },
  launch(p, v, s) { // وميض ودخان الإطلاق
    this.fire.add(p, v, .1, 1.6 * s, 3.4 * s, 9, 5, 2, 1); this.fire.add(p, v, .22, 1.2 * s, 2.4 * s, 14, 8, 3, 1); for (let i = 0; i < 16; i++) this.smoke.add(p, t1.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(13 * s).addScaledVector(v, .08), 2.4 + Math.random() * 1.6, 1.2 * s, 7 * s, .5, .47, .44, .5, 1.6, .6); },
  spark(p) { this.fire.add(p, null, .16, 1, 2.6, 12, 7, 2.5, 1); this.smoke.add(p, null, .9, .6, 3, .15, .14, .13, .5); },
  trail(p, s) { this.smoke.add(p, null, 3.4, s, s * 5.2, .62, .58, .54, .7); },
  tracer(p, v, team, own, dmg, life, big) { if (this.tr.length < 258) this.tr.push({ p: p.clone(), v: v.clone(), team, own, dmg, l: life || 1.7, big }); },
  update(dt) { this.empStep(dt);
    for (const o of this.sw) if (o.visible) { o.l -= dt; const t = 1 - o.l / o.t; if (o.l <= 0) { o.visible = false; continue; } o.scale.setScalar(o.s * (.15 + .85 * Math.pow(t, .55))); o.material.uniforms.a.value = 1.3 * (1 - t) * (1 - t); }
    this.deb = this.deb.filter(b => { b.l -= dt; b.v.y -= 22 * dt; b.v.multiplyScalar(1 - .5 * dt); b.p.addScaledVector(b.v, dt); if ((b.t -= dt) <= 0) { b.t = .016; this.fire.add(b.p, null, .14, b.z * 1.2, b.z * .5, 7, 2.6, .5, 1); this.smoke.add(b.p, null, 1.5, b.z * 1.4, b.z * 6, .06, .055, .05, .7); } return b.l > 0 && b.p.y > groundY(b.p.x, b.p.z); });
    this.smoke.update(dt); this.fire.update(dt); this.shake *= Math.exp(-dt * 3.5);
    const M = new THREE.Matrix4(), q = new Q4(), f = new V3(0, 0, -1), d = new V3(), c = new THREE.Color(), s = new V3(); let n = 0;
    this.tr = this.tr.filter(b => { b.l -= dt; if (b.l <= 0) { if (b.big) { this.smoke.add(b.p, null, 2, 3, 14, .05, .05, .05, .8); this.spark(b.p); } return false; }
      const pr = b.p.clone(); b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); if (G.bullet(b, pr)) return false;
      q.setFromUnitVectors(f, d.copy(b.v).normalize()); const w = 1 + b.p.distanceTo(CAM.position) / 260; M.compose(b.p, q, s.set(w * (b.thin || 1), w * (b.thin || 1), b.thin ? .45 : 1)); this.tm.setMatrixAt(n, M); this.tm.setColorAt(n++, b.team ? c.setRGB(3, 9, 1.6) : c.setRGB(14, 6, 1.6)); return true; });
    this.tm.count = n; this.tm.instanceMatrix.needsUpdate = true; this.tm.instanceColor.needsUpdate = true;
  }
};
const SND = {
  on() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C(), m = this.m = c.createGain(); m.gain.value = this.mute ? 0 : .5; const l = c.createDynamicsCompressor(); m.connect(l); l.connect(c.destination);
    const b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(F); F.connect(g); g.connect(m); s.start(); return { F, g }; };
    this.eng = loop('lowpass', 300, .7); this.ab = loop('lowpass', 110, 1.2); this.wind = loop('bandpass', 1400, .5);
    const o = this.whine = c.createOscillator(); o.type = 'triangle'; const g = this.wg = c.createGain(); g.gain.value = 0; o.connect(g); g.connect(m); o.start();
    this.load();
    this.tone = c.createOscillator(); this.tone.type = 'square'; this.tg = c.createGain(); this.tg.gain.value = 0; this.tone.connect(this.tg); this.tg.connect(m); this.tone.start();
  },
  // تسجيلات حقيقية من FlightGear، والمولّد يبقى احتياطا إذا لم تُحمّل
  B: {}, load() { const c = this.c; for (const n of ['eng', 'ab', 'whine', 'wind', 'eng22', 'ab22', 'engsu', 'gun', 'gau', 'msl2', 'blast', 'reheat', 'rel', 'bay', 'flare', 'boom1', 'boom2', 'boom3', 'boom4', 'thun', 'sonic', 'flyby']) fetch('snd/' + n + '.wav').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b)).then(b => { const d = b.getChannelData(0); let e = 0; for (let i = 0; i < d.length; i += 7) e += d[i] * d[i]; b.nv = clamp(.14 / Math.sqrt(e / (d.length / 7) + 1e-7), .2, 6); this.B[n] = b; }).catch(() => { }); },
  play(n, vol, rate, delay, cut) { const b = this.B[n]; if (!this.c || !b) return false; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol * b.nv; if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; s.connect(f); f.connect(g); } else s.connect(g); g.connect(this.m); s.start(c.currentTime + (delay || 0)); return true; },
  loopOf(n) { this.LP ||= {}; if (this.LP[n]) return this.LP[n]; const b = this.B[n]; if (!b) return null; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = b.duration - .05; g.gain.value = 0; s.connect(g); g.connect(this.m); s.start(); return this.LP[n] = { s, g, nv: b.nv }; },
  setMute(v) { this.mute = v; if (this.m) this.m.gain.value = v ? 0 : .5; },
  engine(thr, spd, on, type) { if (!this.c) return; if (type) this.ty = type; const ty = this.ty, E = /^(su|mig)/.test(ty) ? 'engsu' : /^(f22|j2|x77)/.test(ty) ? 'eng22' : 'eng', A = E == 'eng22' ? 'ab22' : 'ab', T0 = this.c.currentTime;
    if (this.loopOf(E) && this.loopOf(A)) { const a = clamp((thr - 1) / .3, 0, 1), set = { [E]: [.55 + thr * .5, .62 + thr * .42], [A]: [a * 1.5, .92 + a * .12], whine: [.16 * thr, .7 + thr * .4], wind: [clamp(spd / 420, 0, 1) * .4, .8 + spd / 900] }; for (const n of [...Object.keys(this.LP), 'whine', 'wind']) { const l = this.loopOf(n); if (!l || n == 'gun' || n == 'gau') continue; const w = set[n]; l.g.gain.setTargetAtTime(on && w ? w[0] * l.nv * .7 : 0, T0, .12); if (w) l.s.playbackRate.setTargetAtTime(w[1], T0, .15); } if (on && a > .05 && !this.wasAB) this.play('reheat', .5, 1.6); this.wasAB = a > .05; for (const n of ['gun', 'gau']) if (this.LP[n] && T0 - this.gT > .13) this.LP[n].g.gain.setTargetAtTime(0, T0, .03); on = 0; } const t = this.c.currentTime, s = (p, v) => p.setTargetAtTime(v, t, .12), ab = clamp((thr - 1) / .3, 0, 1); on = on ? 1 : 0;
    s(this.eng.g.gain, on * (.1 + thr * .2)); s(this.eng.F.frequency, 180 + thr * 650); s(this.ab.g.gain, on * ab * .95); s(this.wind.g.gain, on * clamp(spd / 420, 0, 1) * .13); s(this.wg.gain, on * .012 * thr); s(this.whine.frequency, 700 + thr * 1500); },
  // نغمة: 0 صمت، 1 بحث، 2 قفل، 3 إنذار صاروخ
  lock(k) { if (!this.c || k === this.lk && k < 3) return; this.lk = k; const t = this.c.currentTime; this.tone.frequency.setTargetAtTime([400, 480, 1150, (t * 9 | 0) % 2 ? 1500 : 950][k], t, .005); this.tg.gain.setTargetAtTime([0, .014, .024, .05][k], t, .02); },
  noise(dur, type, f0, f1, vol, delay) { if (!this.c) return; const c = this.c, t = c.currentTime + (delay || 0), s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(F); F.connect(g); g.connect(this.m); s.start(t, Math.random()); s.stop(t + dur + .05); },
  boom(d, s) { if (d > 5000) return; const v = clamp(s * 22 / (d + 90), 0, 1.6), dl = Math.min(d / 343, 3); if (this.B.boom4 && this.B.boom1) { if (v < .012) return; this.nb1 = (this.nb1 || 0) + 1; if (this.c.currentTime - (this.bT || 0) < .05) return; this.bT = this.c.currentTime; this.play(s > 20 ? 'boom4' : ['boom1', 'boom3', 'boom2'][this.nb1 % 3], v * 1.5, .75 + Math.random() * .3, dl, clamp(9000 - d * 3, 500, 9000)); if (v > .15) { this.play('boom4', v * .8, .6 + Math.random() * .15, dl, 700); this.noise(1.4, 'lowpass', 180, 32, v * 1.4, dl); } if (d > 900) this.play('thun', v * .9, .8, dl, 900); return; } if (v > .01) this.noise(1.6 + s * .03, 'lowpass', clamp(2600 - d, 260, 2600), 45, v, Math.min(d / 343, 3)); },
  gun() { const n = this.ty == 'a10' ? 'gau' : 'gun', l = this.loopOf(n); if (l) { this.gT = this.c.currentTime; l.g.gain.setTargetAtTime(1.5 * l.nv, this.gT, .01); return; } this.noise(.07, 'bandpass', 420, 240, .7); }, msl() { if (this.play('msl2', 1.7, 1.15)) { this.play('blast', .9, 1.5); return; } this.noise(1.7, 'bandpass', 2300, 280, .75); }, flare() { if (this.play('flare', .8)) return; this.noise(.3, 'highpass', 2500, 900, .28); }, hit() { this.noise(.25, 'lowpass', 1800, 120, 1.2); },
  beep(f, d) { if (!this.c) return; const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = .07; o.connect(g); g.connect(this.m); o.start(); o.stop(c.currentTime + d); }
};
