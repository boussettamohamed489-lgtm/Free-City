// لمسات خرافية: توهج المحركات والأنوار والصواريخ، حلقات الصدمة، وشرر الألعاب النارية من الانفجارات
'use strict';
const MAGIC = {
  init(scene) {
    this.b = LITE ? .45 : 1; const n = this.n = LITE ? 40 : 110, g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const b of [this.a, this.c]) b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.c);
    // بقعة ضوء بهالة ناعمة وشعاع عدسة أفقي للأضواء القوية (w)
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 iA,iB; varying vec2 u; varying vec4 c; void main(){ u=position.xy; c=iB; vec4 p=viewMatrix*vec4(iA.xyz,1.); p.z+=min(iA.w*.6,1.6); p.xy+=u*iA.w*vec2(1.+iB.w*2.2,1.); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying vec4 c; void main(){ float k=1.+c.w*2.2; vec2 q=vec2(u.x*k,u.y); float r=length(q), e=max(0.,1.-r); float g=e*e*e*.55+exp(-r*r*26.); float s=c.w*exp(-abs(u.y)*42.)*pow(max(0.,1.-abs(u.x)),2.5)*.6; gl_FragColor=vec4(c.rgb*(g+s),1.); }' });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 6; scene.add(this.o); this.k = 0; this.fl = [];
    this.rg = []; for (let i = 0; i < (LITE ? 3 : 8); i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; uniform vec3 c; void main(){ float r=length(u), w=.16*(1.-t)+.02; float a=smoothstep(w,0.,abs(r-.86))+.18*smoothstep(.86,.3,r)*step(.3,r)*(1.-t); float f=.75+.25*sin(atan(u.y,u.x)*23.+sin(atan(u.y,u.x)*7.)*3.); gl_FragColor=vec4(c*a*f*pow(1.-t,1.6),1.); }' })); o.visible = false; o.renderOrder = 5; scene.add(o); this.rg.push(o); } this.ri = 0;
  },
  put(p, s, r, g, b, w = 0) { if (this.k >= this.n) return; this.a.setXYZW(this.k, p.x, p.y, p.z, s); this.c.setXYZW(this.k++, r, g, b, w); },
  ring(p, R, l, flat, r, g, b) { const o = this.rg[this.ri = (this.ri + 1) % this.rg.length]; o.position.copy(p); flat ? o.rotation.set(-Math.PI / 2, 0, 0) : (o.lookAt(CAM.position), o.rotateX((Math.random() - .5) * 1.4), o.rotateY((Math.random() - .5) * 1.4)); o.R = R; o.l = o.t = l; o.visible = true; o.material.uniforms.c.value.setRGB(r, g, b); },
  boom(p, s, gnd) {
    const d = p.distanceTo(CAM.position); if (s < 9 || d > 6000) return; const Z = s * 1.25, r = Math.random; this.fl.push({ p: p.clone(), s: Z * 9, l: .32, t: .32 }); if (this.fl.length > 10) this.fl.shift();
    const q = p.clone(); if (gnd) q.y = groundY(p.x, p.z) + 1.5; this.ring(q, Z * (gnd ? 7 : 8), .55 + s * .008, gnd, 2.2, 1.15, .45); if (s > 18 && !LITE) this.ring(q, Z * 11, .95, gnd, .55, .7, 1);
    if (s < 13) return; const n = Math.round((s > 20 ? 46 : 26) * FX.Q); for (let i = 0; i < n; i++) { t1.set(r() - .5, gnd ? .15 + r() * .8 : r() - .35, r() - .5).normalize().multiplyScalar(Z * (4 + r() * 5)); FX.fire.add(p, t1, 1.2 + r() * 1.6, Z * .035 + .08, .05, 16, 7.5, 1.9, 1, .55, -15); }
    for (let k = 0; k < 4 * FX.Q; k++) { const v = new V3(r() - .5, gnd ? .5 + r() * .6 : r() - .2, r() - .5).normalize().multiplyScalar(Z * (3 + r() * 2.5)), P = p.clone(), t = .5 + r() * .6; FX.later(t, () => { P.addScaledVector(v, t * .75); P.y -= 5 * t * t; FX.fire.add(P, null, .16, Z * .1, Z * .3, 14, 8, 3, 1); for (let i = 0; i < 12; i++) { t1.set(r() - .5, r() - .4, r() - .5).normalize().multiplyScalar(Z * (.7 + r())); FX.fire.add(P, t1, .5 + r() * .7, Z * .022 + .05, .03, 15, 9, 3.5, 1, .8, -14); } }); } // شرر ينفجر بعد شرر
  },
  jet(j) {
    const u = j.mesh.userData, d = j.pos.distanceTo(CAM.position); if (d > 3500 || !j.mesh.visible || j.ck > 0) return; const ab = clamp((j.thr - 1) / .3, 0, 1), inside = j === G.me && G.cam == 1; if (inside) return;
    const k = Math.max(1, d / 260), P = (x, y, z) => t1.set(x, y, z).applyQuaternion(j.q).add(j.pos); if (!u.blue && j.J.unseen) return;
    if (ab > .05 && !j.J.noAB) for (const e of u.eng) { const f = ab * (.85 + Math.random() * .3); this.put(P(e[0], e[1], e[2] + 1.2), e[3] * 3.4, .5 * f, .24 * f, .1 * f); if (u.blue) this.c.setXYZW(this.k - 1, .12 * f, .3 * f, .6 * f, 0); }
    if (d > 1600 && j !== G.me) return; const T = u.tip, on = (G.t + j.pos.length() * 0 + (j.nv ??= Math.random())) % 1.2; if (j.J.stealth && !j.ground) return; for (const m of [1, -1]) this.put(P(T[0] * m, T[1], T[2]), .5 * k, m > 0 ? .05 : .9, m > 0 ? .8 : .05, m > 0 ? .2 : .04); if (on < .06 || on > .16 && on < .22) this.put(P(0, 1.5, j.J.L * .42), 1.3 * k, 1.3, 1.3, 1.4);
  },
  step(dt) {
    this.k = 0; if (G.state == 'play') {
      for (const f of this.fl) { f.l -= dt; const t = Math.max(0, f.l / f.t); this.put(f.p, f.s * (1.25 - .25 * t), 1.7 * t * t * this.b, 1.05 * t * t * this.b, .5 * t * t * this.b, 1); } this.fl = this.fl.filter(f => f.l > 0);
      for (const x of G.msl) if (x.l < 7 && !x.gone && !isBomb(x.k) && (!x.sep || x.sep.lit)) this.put(t2.copy(x.p).addScaledVector(t3.copy(x.v).normalize(), -2.2), clamp(CAM.position.distanceTo(x.p) * .012, 1.4, 14), 1, .6, .26, .35); for (const j of G.jets.values()) j.dead || this.jet(j);
      for (const r of FOOT.rk) this.put(r.p, 1.8, 1, .55, .2, .3);
    } else this.fl.length = 0;
    this.g.instanceCount = this.k; this.o.visible = this.k > 0; if (this.k) this.a.needsUpdate = this.c.needsUpdate = true;
    for (const o of this.rg) if (o.visible) { o.l -= dt; if (o.l <= 0) { o.visible = false; continue; } const t = 1 - o.l / o.t; o.scale.setScalar(o.R * (1 - Math.pow(1 - t, 2.2)) + .1); o.material.uniforms.t.value = t; }
  }
};
// هواء القاذف المضغوط: نفثتين بيض تدفع الصاروخ من أوله وآخره، وبخار بارد يتبدد
FX.cold = function (j, o, k) {
  const d = j.pos.distanceTo(CAM.position), r = Math.random, n = (LITE ? 7 : 16) * k; if (d > 1500) return; const a = new V3(), v = new V3(), k0 = -(this.dt || .016), P0 = j.pos.clone().addScaledVector(j.vel, k0);
  for (const z of [-.9, .9]) for (let i = 0; i < n; i++) { const u = i / n; a.set(o.x + (r() - .5) * .2, o.y + .15, o.z + z + (r() - .5) * .2).applyQuaternion(j.q).add(P0); v.set((r() - .5) * 13 * (.4 + u), -7 - r() * 13, (r() - .5) * 8 + 4).applyQuaternion(j.q).addScaledVector(j.vel, .97); FX.smoke.add(a, v, .28 + r() * .5, .16 * k, (1.3 + r() * 1.5) * k, .95, .97, 1, .62, .15, 0); }
  for (let i = 0; i < n * .6; i++) { a.set(o.x + (r() - .5) * .8, o.y + .2, o.z + (r() - .5) * 3).applyQuaternion(j.q).add(P0); v.set((r() - .5) * 5, -2 - r() * 3, 9 + r() * 9).applyQuaternion(j.q).add(j.vel); FX.smoke.add(a, v, .7 + r() * .5, .3, 2.4, .85, .88, .92, .3, .2); }
};
// اشتعال المحرك: وميض أبيض، لهب يندفع للخلف، شرر، وكتلة دخان كثيفة
FX.ignite = function (p, v, f, s) {
  const r = Math.random, w = new V3(), a = new V3(), n = LITE ? .45 : 1, F = this.fire; a.copy(p).addScaledVector(f, -2.4).addScaledVector(v, -(this.dt || .016)); F.add(a, v, .06, 1.6 * s, 3.1 * s, 14, 11, 7, 1); F.add(a, v, .15, 1 * s, 2.3 * s, 12, 5.5, 1.6, 1);
  for (let i = 0; i < 16 * n; i++) { w.copy(f).multiplyScalar(-35 - r() * 75).add(v); w.x += (r() - .5) * 16; w.y += (r() - .5) * 16; w.z += (r() - .5) * 16; F.add(a, w, .1 + r() * .16, .7 * s, 1.7 * s, 9, 3.6, .8, 1, 2); }
  for (let i = 0; i < 18 * n; i++) { w.copy(f).multiplyScalar(-40 - r() * 60).addScaledVector(v, .8); w.x += (r() - .5) * 40; w.y += (r() - .5) * 40; w.z += (r() - .5) * 40; F.add(a, w, .3 + r() * .6, .12, .03, 18, 10, 3, 1, .8, -16); }
  for (let i = 0; i < 20 * n; i++) { w.copy(f).multiplyScalar(-14 - r() * 34).addScaledVector(v, .35 * r()); w.x += (r() - .5) * 11; w.y += (r() - .5) * 11; w.z += (r() - .5) * 11; const c = .66 + r() * .2; this.smoke.add(a, w, 1.6 + r() * 1.8, .9 * s, (5 + r() * 4) * s, c, c * .97, c * .93, .6, 1.8, .5); }
};
{ const i = FX.init, u = FX.update, b = FX.boom; FX.init = function (s, q) { i.call(this, s, q); MAGIC.init(s); }; FX.update = function (dt) { u.call(this, dt); MAGIC.step(dt); }; FX.boom = function (p, s, g) { b.call(this, p, s, g); MAGIC.boom(p, s, g || p.y - groundY(p.x, p.z) < s * .6); }; }
