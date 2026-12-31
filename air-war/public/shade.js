// ظل الشمس: خريطة عمق لكل منظومة (تُحسب مرة)، وظل حي لطائرة اللاعب على الأرض
'use strict';
const SHD = {
  L: [], glsl: `float sunHit(sampler2D m, vec3 c, float b, float e) { if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1.) return 0.; float s = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += step(unpackRGBAToDepth(texture2D(m, c.xy + vec2(float(i), float(j)) * b)), min(c.z, .9999) - e); return s / 9.; }`,
  make(size, r) {
    const rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), cam = new THREE.OrthographicCamera(-r, r, r, -r, .5, r * 4);
    return { rt, cam, r, size, scene: new THREE.Scene(), M: new THREE.Matrix4(), u: { tS: { value: rt.texture }, mS: { value: new THREE.Matrix4() }, bS: { value: 1.2 / size }, kS: { value: .62 } } };
  },
  render(s, c) {
    s.cam.position.copy(c).addScaledVector(SUN, s.r * 2); s.cam.up.set(0, 1, 0); s.cam.lookAt(c); s.cam.updateMatrixWorld(); s.u.mS.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(s.cam.projectionMatrix).multiply(s.cam.matrixWorldInverse);
    const R = this.R, o = R.getRenderTarget(), a = R.shadowMap.autoUpdate, cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.shadowMap.autoUpdate = false; R.setRenderTarget(s.rt); R.setClearColor(0xffffff, 1); R.clear(); R.render(s.scene, s.cam); R.setRenderTarget(o); R.setClearColor(cc, ca); R.shadowMap.autoUpdate = a;
  },
  patch(mat, s) {
    mat.onBeforeCompile = h => { h.uniforms.tS = s.u.tS; h.uniforms.mS = s.u.mS; h.uniforms.bS = s.u.bS; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mS; varying vec3 vS;').replace('#include <project_vertex>', '#include <project_vertex>\nvS = (mS * vec4((modelMatrix * vec4(transformed, 1.)).xyz + normalize(mat3(modelMatrix) * objectNormal) * .1, 1.)).xyz;');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tS; uniform float bS; varying vec3 vS;').replace('void main() {', this.glsl + '\nvoid main() {').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nfloat sh = 1. - sunHit(tS, vS, bS, .0012); reflectedLight.directDiffuse *= sh; reflectedLight.directSpecular *= sh; reflectedLight.indirectDiffuse *= mix(.72, 1., sh);'); }; mat.needsUpdate = true;
  },
  // شبكة تلتصق بتضاريس الأرض باتجاه الظل
  sheet(s, n, k) {
    const g = new THREE.PlaneGeometry(1, 1, n, k), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.MultiplyBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30, uniforms: { ...s.u, uC: { value: new V3() } },
      vertexShader: 'uniform mat4 mS; varying vec3 vS, vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vS = (mS * w).xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: '#include <packing>\nuniform sampler2D tS; uniform float bS, kS; uniform vec3 uC; varying vec3 vS, vW;\n' + this.glsl + '\nvoid main() { float a = sunHit(tS, vS, bS, .002) * kS * (1. - smoothstep(1800., 4200., distance(vW, cameraPosition))); if (a < .01) discard; gl_FragColor = vec4(mix(vec3(1.), vec3(.1, .1, .14), a), 1.); }' }));
    m.frustumCulled = false; m.renderOrder = -1; return m;
  },
  drape(m, c, w, l0, l1, n, k) { // c نقطة الأساس، l0..l1 على امتداد الظل
    const p = m.geometry.attributes.position, d = Math.hypot(SUN.x, SUN.z), ax = -SUN.x / d, az = -SUN.z / d; let i = 0; for (let b = 0; b <= k; b++) for (let a = 0; a <= n; a++) { const u = (a / n - .5) * w, v = l0 + (l1 - l0) * b / k, x = c.x + ax * v + az * u, z = c.z + az * v - ax * u; p.setXYZ(i++, x, groundY(x, z) + .22, z); } p.needsUpdate = true;
  },
  build(R, scene, list) {
    this.R = R; const dm = this.dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    for (const g of list) {
      const m = g.m; m.updateMatrixWorld(true); m.geometry.computeBoundingSphere(); const adv = g.adv, B = m.geometry.boundingSphere, c = B.center.clone().applyMatrix4(m.matrixWorld), r = B.radius * m.scale.x * 1.02, s = this.make(adv ? 1024 : g.kind == 'cmd' || g.kind == 'avc' ? 1024 : g.kind == 'hq' ? 512 : 256, r);
      for (const o of [m, m.userData.spin]) if (o) { const q = new THREE.Mesh(o.geometry, dm); q.matrixAutoUpdate = false; q.matrix.copy(o.matrixWorld); s.scene.add(q); }
      this.render(s, c); this.patch(m.material, s); const top = c.y - g.m.position.y + r, sh = this.sheet(s, 8, 26); this.drape(sh, m.position, r * 2, -r, Math.min(150, r + top / SUN.y * .55), 8, 26); scene.add(sh); g.shd = sh; s.scene.clear();
    }
    this.jet = this.make(512, 14); this.js = this.sheet(this.jet, 8, 24); this.js.visible = false; scene.add(this.js); this.p = new V3();
  },
  update(m, hi) { // ظل الطائرة: يخف ويتشتت كلما ارتفعت
    const js = this.js; if (!js) return; js.visible = false; if (!m || m.dead || m.J.ghost || m.agl > 420 || m.ground && hi) return; const F = JCACHE[m.type]?.far; if (!F) return;
    const s = this.jet; if (s.type != m.type) { s.type = m.type; s.scene.clear(); s.g = new THREE.Group(); s.g.matrixAutoUpdate = false; for (const [g] of F) s.g.add(new THREE.Mesh(g, this.dm)); s.scene.add(s.g); }
    s.g.matrix.compose(m.pos, m.q, t3.set(1, 1, 1)); s.g.matrixWorldNeedsUpdate = true; this.render(s, m.pos); const p = this.p.copy(m.pos); let t = 0, y = 0; for (let i = 0; i < 40; i++) { y = groundY(p.x, p.z); const h = p.y - y; if (h < .5) break; const st = Math.max(1, h * 2.2); t += st; p.addScaledVector(SUN, -st); if (t > 2200) return; }
    s.u.bS.value = clamp(.8 + t * .012, .8, 9) / s.size; s.u.kS.value = .66 * (1 - clamp(t / 2200, 0, 1) * .75); this.drape(js, p, 30, -62, 62, 8, 24); js.visible = true;
  }
};
