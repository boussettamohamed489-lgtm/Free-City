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
const FX = {
  init(scene, q) {
    this.smoke = new Particles(scene, q.fx ? 2200 : 900, false); this.fire = new Particles(scene, q.fx ? 1100 : 500, true); this.shake = 0;
    // طلقات متوهجة
    this.tr = []; const g = new THREE.BoxGeometry(.1, .1, 8); this.tm = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 260); this.tm.frustumCulled = false; this.tm.setColorAt(0, new THREE.Color(1, 1, 1)); this.tm.count = 0; scene.add(this.tm);
  },
  boom(p, s, ground) {
    const v = new V3(), r = Math.random;
    this.fire.add(p, null, .22, s * 1.6, s * 2.6, 26, 17, 9, 1); for (let i = 0; i < 16; i++) { v.set(r() - .5, r() - .3, r() - .5).multiplyScalar(s * 9); this.fire.add(p, v, .5 + r() * .9, s * .035, s * .012, 14, 7, 2.2, 1, .6, -14); }
    for (let i = 0; i < 12; i++) { v.set(r() - .5, r() - .35, r() - .5).multiplyScalar(s * 3.4); this.fire.add(p, v, .5 + r() * .7, s * .35, s * (.8 + r() * .5), 2.2, .55, .07, .9, 2.6, 4); }
    for (let i = 0; i < 14; i++) { v.set(r() - .5, r() * (ground ? 1.4 : 1) - .3, r() - .5).multiplyScalar(s * 2.8); const c = .035 + r() * .06; this.smoke.add(p, v, 2.5 + r() * 4, s * .4, s * (1.3 + r()), c, c * .93, c * .88, .8, 1.7, 3); }
    if (ground) for (let i = 0; i < 10; i++) { v.set((r() - .5) * .7, 1 + r() * 1.3, (r() - .5) * .7).multiplyScalar(s * 2.6); this.smoke.add(p, v, 1.6 + r() * 1.6, s * .2, s * .7, .12, .095, .07, .9, 1.2, -16); }
    const d = p.distanceTo(CAM.position); this.shake = Math.max(this.shake, clamp(s * 9 / (d + 40), 0, 1.6)); SND.boom(d, s);
  },
  launch(p, v, s) { // وميض ودخان الإطلاق
    this.fire.add(p, v, .1, 1.6 * s, 3.4 * s, 9, 5, 2, 1); for (let i = 0; i < 7; i++) this.smoke.add(p, t1.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(13 * s).addScaledVector(v, .08), 2.4 + Math.random() * 1.6, 1.2 * s, 7 * s, .5, .47, .44, .5, 1.6, .6); },
  spark(p) { this.fire.add(p, null, .16, 1, 2.6, 12, 7, 2.5, 1); this.smoke.add(p, null, .9, .6, 3, .15, .14, .13, .5); },
  trail(p, s) { this.smoke.add(p, null, 3.4, s, s * 5, .52, .48, .45, .55); },
  tracer(p, v, team, own, dmg, life, big) { if (this.tr.length < 258) this.tr.push({ p: p.clone(), v: v.clone(), team, own, dmg, l: life || 1.7, big }); },
  update(dt) {
    this.smoke.update(dt); this.fire.update(dt); this.shake *= Math.exp(-dt * 3.5);
    const M = new THREE.Matrix4(), q = new Q4(), f = new V3(0, 0, -1), d = new V3(), c = new THREE.Color(), s = new V3(); let n = 0;
    this.tr = this.tr.filter(b => { b.l -= dt; if (b.l <= 0) { if (b.big) { this.smoke.add(b.p, null, 2, 3, 14, .05, .05, .05, .8); this.spark(b.p); } return false; }
      const pr = b.p.clone(); b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); if (G.bullet(b, pr)) return false;
      q.setFromUnitVectors(f, d.copy(b.v).normalize()); const w = 1 + b.p.distanceTo(CAM.position) / 260; M.compose(b.p, q, s.set(w, w, 1)); this.tm.setMatrixAt(n, M); this.tm.setColorAt(n++, b.team ? c.setRGB(3, 9, 1.6) : c.setRGB(14, 6, 1.6)); return true; });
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
    this.tone = c.createOscillator(); this.tone.type = 'square'; this.tg = c.createGain(); this.tg.gain.value = 0; this.tone.connect(this.tg); this.tg.connect(m); this.tone.start();
  },
  setMute(v) { this.mute = v; if (this.m) this.m.gain.value = v ? 0 : .5; },
  engine(thr, spd, on) { if (!this.c) return; const t = this.c.currentTime, s = (p, v) => p.setTargetAtTime(v, t, .12), ab = clamp((thr - 1) / .3, 0, 1); on = on ? 1 : 0;
    s(this.eng.g.gain, on * (.1 + thr * .2)); s(this.eng.F.frequency, 180 + thr * 650); s(this.ab.g.gain, on * ab * .95); s(this.wind.g.gain, on * clamp(spd / 420, 0, 1) * .13); s(this.wg.gain, on * .012 * thr); s(this.whine.frequency, 700 + thr * 1500); },
  // نغمة: 0 صمت، 1 بحث، 2 قفل، 3 إنذار صاروخ
  lock(k) { if (!this.c || k === this.lk && k < 3) return; this.lk = k; const t = this.c.currentTime; this.tone.frequency.setTargetAtTime([400, 480, 1150, (t * 9 | 0) % 2 ? 1500 : 950][k], t, .005); this.tg.gain.setTargetAtTime([0, .014, .024, .05][k], t, .02); },
  noise(dur, type, f0, f1, vol, delay) { if (!this.c) return; const c = this.c, t = c.currentTime + (delay || 0), s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(F); F.connect(g); g.connect(this.m); s.start(t, Math.random()); s.stop(t + dur + .05); },
  boom(d, s) { if (d > 5000) return; const v = clamp(s * 22 / (d + 90), 0, 1.6); if (v > .01) this.noise(1.6 + s * .03, 'lowpass', clamp(2600 - d, 260, 2600), 45, v, Math.min(d / 343, 3)); },
  gun() { this.noise(.07, 'bandpass', 420, 240, .7); }, msl() { this.noise(1.7, 'bandpass', 2300, 280, .75); }, flare() { this.noise(.3, 'highpass', 2500, 900, .28); }, hit() { this.noise(.25, 'lowpass', 1800, 120, 1.2); },
  beep(f, d) { if (!this.c) return; const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = .07; o.connect(g); g.connect(this.m); o.start(); o.stop(c.currentTime + d); }
};
