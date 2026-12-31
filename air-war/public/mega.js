// راجمة الألف: ضغطة وحدة تطلق 1000 صاروخ. مسار كل صاروخ وذيله وانفجاره محسوب على كرت الشاشة، والمعالج يتابع الإصابات فقط
'use strict';
const SALVO = {
  N: 1000, on: false, t: 0, L: 13, H: [], hi: 0, live: [], fxT: 0,
  init(scene) {
    const N = this.N, u = this.u = { uN: { value: 0 }, nz: { value: NOISE } }, I = ['iS', 'iE', 'iM'].map(() => new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage)); this.I = I; this.M = [];
    const PATH = `attribute vec4 iS,iE,iM; uniform float uN; vec3 path(float k){ float e=k*(.32+.68*k); vec3 p=mix(mix(iS.xyz,iM.xyz,e),mix(iM.xyz,iE.xyz,e),e); float a=iM.w*6.283+k*19.; return p+vec3(cos(a),sin(a*.7),sin(a))*7.*k*(1.-k); }`, geo = (g, n) => { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); ['iS', 'iE', 'iM'].forEach((k, i) => q.setAttribute(k, I[i])); q.instanceCount = n; return q; }, put = (g, m, o) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.visible = false; x.renderOrder = o; scene.add(x); this.M.push(x); return x; };
    // الذيول
    const K = LITE ? 8 : QHI ? 18 : 12, P = [], ix = []; for (let i = 0; i <= K; i++) P.push(i / K, 1, 0, i / K, -1, 0); for (let i = 0; i < K; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setIndex(ix); this.nt = LITE ? 200 : QHI ? 700 : 400;
    put(geo(tg, this.nt), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: `${PATH} varying vec4 vI; varying vec3 vFogW,vS,vN; void main(){ float t=uN-iS.w, k1=clamp(t/iE.w,0.,1.), k0=iM.w<.14?0.:.17+iM.w*.16, k=k0+max(0.,k1-k0)*position.x, age=max(0.,t-k*iE.w); vec3 p=path(k), d=normalize(path(k+.006)-path(k-.006)+vec3(0.,1e-4,0.)); p+=vec3(2.6,.2,1.)*age+vec3(sin(k*31.+iM.w*90.),cos(k*23.+iM.w*40.),sin(k*27.))*min(age,8.)*.55;
vec3 c=p-cameraPosition; float L=length(c), on=step(0.,t)*step(k0,k1); vec3 s=normalize(cross(d,c)+vec3(1e-5,0.,0.)); float r=max(.4+1.35*sqrt(age)+.3*age,L*.0009)*on; vFogW=c; vS=s; vN=-normalize(cross(s,d)+c*1e-6); if(dot(vN,c)>0.) vN=-vN; vI=vec4(position.y,k*iE.w*300.+iM.w*900.,age,on*smoothstep(12.,60.,L)); gl_Position=projectionMatrix*viewMatrix*vec4(p+s*position.y*r,1.); }`,
      fragmentShader: `uniform sampler2D nz; varying vec4 vI; varying vec3 vFogW,vS,vN; ${SKY_GLSL}${FOG_FN}${SMOKE_LIT} void main(){ float v=vI.x,t=vI.z/${this.L.toFixed(1)}; if(t>=1.) discard; float n=texture2D(nz,vec2(vI.y*.009,v*.14+vI.y*.0017)).r*.65+texture2D(nz,vec2(vI.y*.031,v*.37)).g*.35; float d=clamp((1.-v*v)*1.4+(n-.5)*(1.4+t*2.4)-.3-t*.45,0.,1.); if(d<.01) discard; vec3 V=normalize(vFogW),N=normalize(vS*v+vN*sqrt(max(0.,1.-v*v))); vec3 c=smokeLit(vec3(.8,.785,.76),N,clamp(.45+n*.75-v*dot(vS,SUND)*.0,.2,1.1),1.-d,V,exp(-vI.z*7.)*.7*d); c=mix(c,hazeCol(V),fogAmt(vFogW)*.9); float a=smoothstep(0.,.55,d)*vI.w*(1.-t)*(1.-t)*.78; gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a); }` }), 3);
    // الأجسام
    const b = new THREE.CylinderGeometry(.16, .16, 2.6, 6); b.rotateX(Math.PI / 2); const c = new THREE.ConeGeometry(.16, .7, 6); c.rotateX(Math.PI / 2); c.translate(0, 0, 1.65); const f = new THREE.BoxGeometry(.9, .03, .4); f.translate(0, 0, -1.1); const f2 = new THREE.BoxGeometry(.03, .9, .4); f2.translate(0, 0, -1.1); const bg = mergeGeo([b, c, f, f2].map(g => { g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; }));
    put(geo(bg, N), new THREE.ShaderMaterial({ uniforms: u, vertexShader: `${PATH} varying vec3 n; void main(){ float t=uN-iS.w,k=t/iE.w,on=step(0.,t)*step(k,1.); k=clamp(k,0.,1.); vec3 p=path(k),d=normalize(path(k+.004)-path(k-.004)+vec3(0.,1e-4,0.)),x=normalize(cross(vec3(.01,1.,.02),d)),y=cross(d,x); mat3 R=mat3(x,y,d); n=R*normal; float s=clamp(length(p-cameraPosition)/110.,1.,4.)*on; gl_Position=projectionMatrix*viewMatrix*vec4(p+R*position*s,1.); }`, fragmentShader: `varying vec3 n; ${SKY_GLSL} void main(){ gl_FragColor=vec4(vec3(.62,.64,.62)*(.35+1.5*max(dot(normalize(n),SUND),0.)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }), 0);
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    // لهب المحركات
    put(geo(q, N), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `${PATH} varying vec2 v; varying float a; void main(){ float t=uN-iS.w,k=t/iE.w; a=step(0.,t)*step(k,1.)*(.8+.2*sin(uN*80.+iM.w*99.)); k=clamp(k,0.,1.); vec3 p=path(k),d=normalize(path(k+.004)-path(k-.004)+vec3(0.,1e-4,0.)); vec4 m=viewMatrix*vec4(p-d*2.,1.); v=position.xy; m.xy+=position.xy*clamp(-m.z*.0052,1.3,16.)*step(.01,a); gl_Position=projectionMatrix*m; }`, fragmentShader: 'varying vec2 v; varying float a; void main(){ float r=length(v), c=smoothstep(.34,.05,r), g=pow(max(0.,1.-r),3.); gl_FragColor=vec4((vec3(9.,6.5,3.8)*c+vec3(2.4,.9,.2)*g)*a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), 6);
    // الانفجارات: وميض، كرة نار، ثم كتلة دخان داكنة
    put(geo(q, N), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: `attribute vec4 iS,iE,iM; uniform float uN; varying vec3 v,vFogW; void main(){ float t=uN-iS.w-iE.w, on=step(0.,t)*step(t,5.5); vec3 c=iE.xyz+vec3(2.6,1.2,1.)*t; vFogW=c-cameraPosition; vec4 m=viewMatrix*vec4(c,1.); float s=(9.+17.*(1.-exp(-t*7.))+t*4.)*(.7+iM.w*.7)*on; v=vec3(position.xy,t); m.xy+=position.xy*max(s,-m.z*.0062*on); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform sampler2D nz; varying vec3 v,vFogW; ${SKY_GLSL}${FOG_FN} void main(){ float r=length(v.xy),t=v.z; if(r>1.) discard; vec2 w=v.xy*.24+fract(vFogW.xz*.013); float n=texture2D(nz,w).r*.6+texture2D(nz,w*2.8+t*.03).g*.4,d=clamp((1.-r)*1.9+(n-.5)*2.4-.25-t*.12,0.,1.); float h=exp(-t*3.4)*(.45+n*1.1)*(1.3-r*.7); vec3 e=mix(vec3(.9,.1,.01),vec3(5.,2.3,.6),smoothstep(.25,.75,h)); e=mix(e,vec3(12.,9.,6.),smoothstep(.8,1.2,h)); float k=smoothstep(.1,.32,h),a=smoothstep(0.,.5,d)*(1.-t/5.5); vec3 s=vec3(.12,.112,.105)*(.55+n*.9+.5*v.y); s=mix(s,hazeCol(normalize(vFogW)),fogAmt(vFogW)); vec3 c=mix(s,e,k)*a+vec3(16.,12.,7.)*exp(-t*26.)*pow(1.-r,2.); gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }), 5);
  },
  // o: نقطة وضع الخلية العالمية، T: أهداف [{pos, at(t), kill()}]
  fire(cells, dir, T, done) {
    if (!this.I) return; const [S, E, M] = this.I.map(a => a.array), N = this.N, r = Math.random, a = new V3(), e = new V3(); this.t = 0; this.on = true; this.H = []; this.live = []; this.hi = 0; this.done = done; const rows = 40;
    for (let i = 0; i < N; i++) { // أول الصواريخ تروح لكل الأهداف وحدة وحدة، والباقي يغطي السماء حولهم
      const c = cells[i], q = T[i % T.length], first = i < T.length, t0 = .25 + i / N * 3.6 + r() * .05, j = i * 4; let R = c.distanceTo(q.pos), fl = .9 + R / 1400 + r() * .35; q.at(t0 + fl, e); R = c.distanceTo(e); fl = .9 + R / 1400 + r() * .25; q.at(t0 + fl, e); const o = first ? null : new V3(r() - .5, (r() - .4) * .6, r() - .5).multiplyScalar(60 + r() * Math.min(420, 70 + 5200 / T.length)); if (o) { e.add(o); e.y = Math.max(e.y, groundY(e.x, e.z) + 40); }
      a.set(r() - .5, r() * .5, r() - .5).multiplyScalar(R * .3); S[j] = c.x; S[j + 1] = c.y; S[j + 2] = c.z; S[j + 3] = t0; E[j] = e.x; E[j + 1] = e.y; E[j + 2] = e.z; E[j + 3] = fl; M[j] = c.x + dir.x * R * .42 + a.x; M[j + 1] = c.y + dir.y * R * .5 + a.y; M[j + 2] = c.z + dir.z * R * .42 + a.z; M[j + 3] = r();
      const h = { i, t: t0 + fl, q, first, o }; this.H.push(h); if (!q.st) this.live.push(h);
    }
    this.H.sort((a, b) => a.t - b.t); for (const b of this.I) { b.clearUpdateRanges(); b.needsUpdate = true; } for (const m of this.M) m.visible = true; this.fxT = 0; this.sT = 0; this.end = this.H[N - 1].t; this.M[3].geometry.instanceCount = Math.min(N, Math.max(T.length, LITE ? 260 : QHI ? 620 : 420));
  },
  out() { return clamp((this.t - .25) / 3.6, 0, 1) * this.N | 0; },
  step(dt) {
    if (!this.on) return; const t = this.t += dt, E = this.I[1].array, e = t1; this.u.uN.value = t; let ch = 0; for (const h of this.live) if (h.t > t && !h.q.dead()) { h.q.at(0, e); if (h.o) e.add(h.o); const j = h.i * 4, k = Math.min(1, dt * 6); E[j] += (e.x - E[j]) * k; E[j + 1] += (e.y - E[j + 1]) * k; E[j + 2] += (e.z - E[j + 2]) * k; if (h.first && h.t - t < .2) { E[j] = e.x; E[j + 1] = e.y; E[j + 2] = e.z; } ch = 1; } if (ch) this.I[1].needsUpdate = true;
    this.fxT -= dt; while (this.hi < this.H.length && this.H[this.hi].t <= t) { const h = this.H[this.hi++]; if (h.first) h.q.kill(); if (this.fxT <= 0) { this.fxT = .11; const p = new V3(E[h.i * 4], E[h.i * 4 + 1], E[h.i * 4 + 2]); SND.boom(p.distanceTo(CAM.position) * .6, 16); FX.shake = Math.max(FX.shake, .22); MAGIC.put(p, 260, 3, 1.7, .6, .4); } }
    if (t < 3.9 && (this.sT -= dt) <= 0) { this.sT = .12; SND.msl(); FX.shake = Math.max(FX.shake, .75); } if (this.done && t > this.end + .3) { this.done(); this.done = null; } if (t > this.end + this.L) this.reset();
  },
  reset() { this.on = false; this.H = []; this.live = []; this.done = null; for (const m of this.M || []) m.visible = false; }
};
// السرب المختلط: درونات وصواريخ جوالة وطائرات، مئات الأهداف بثلاثة مجسمات مكررة
const SWARM = {
  D: [], max: 300, t: 0, NM: ['درون', 'صاروخ جوال', 'طائرة'],
  init(scene) {
    const mk = (T, C, n, c) => { const V = []; for (const t of T) V.push(...t.flat()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); const L = C.map(q => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); return q; }), m = new THREE.InstancedMesh(mergeGeo([g, ...L]), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }, two = f => [1, -1].flatMap(f), cyl = (a, b, l, z, n = 7) => { const q = new THREE.CylinderGeometry(a, b, l, n); q.rotateX(-Math.PI / 2); q.translate(0, 0, z); return q; };
    this.m = [
      mk(two(m => [[[0, .1, -1.6], [2.3 * m, 0, 1.3], [0, .06, 1]], [[2.2 * m, 0, .7], [2.2 * m, .75, 1.35], [2.2 * m, 0, 1.4]]]), [cyl(.34, .3, 4.6, 0), cyl(.01, .34, 1, -2.8)], this.max, 0x8d8f88),
      mk(two(m => [[[.2 * m, 0, -.5], [1.7 * m, 0, .2], [.2 * m, 0, .35]], [[.15 * m, 0, 2.2], [.8 * m, .5, 2.75], [.15 * m, 0, 2.75]]]), [cyl(.32, .32, 5, 0, 9), cyl(.03, .32, .9, -2.95, 9)], this.max, 0xb9bab2),
      mk(two(m => [[[.7 * m, 0, -2.6], [5.6 * m, 0, 3.4], [.7 * m, 0, 4.4]], [[.6 * m, .05, -5], [.9 * m, .05, -2], [.4 * m, .05, -2]], [[.8 * m, 0, 4.6], [3.1 * m, 0, 7], [.8 * m, 0, 6.8]], [[1 * m, .5, 3.6], [1.7 * m, 3.1, 6.6], [1 * m, .5, 6.4]]]), [cyl(.75, .95, 8, 2, 9), cyl(.05, .75, 6.6, -5.2, 9), cyl(.5, .55, 2, 7, 8)], this.max, 0x7f8890)];
  },
  // B: المنظومات المستهدفة. من كل عشرة: ستة درونات وصاروخين وطائرتين
  spawn(n, B) {
    const r = Math.random, h = (r() - .5) * .9, b = WORLD.base; this.t = 0; this.D = Array.from({ length: Math.min(n, this.max) }, (_, i) => {
      const kd = [0, 1, 0, 2, 0, 0, 1, 0, 2, 0][i % 10], T = B[i % B.length], R = (kd == 2 ? 9200 : kd ? 8800 : 7400) + r() * 1700, x = b.x + Math.sin(h) * R + (r() - .5) * 3600, z = b.z - 800 - Math.cos(h) * R, s = new V3(x, groundY(x, z) + (kd == 2 ? 1100 + r() * 1100 : kd ? 160 + r() * 160 : 330 + r() * 420), z), e = T.pos.clone().add(new V3((r() - .5) * 18, 0, (r() - .5) * 18)), L = Math.hypot(s.x - e.x, s.z - e.z), V = kd == 2 ? 235 + r() * 25 : kd ? 215 + r() * 30 : 118 + r() * 22;
      return { sw: 1, kd, nm: this.NM[kd], s, e, L, V, T, f: r() * 6.28, dead: false, pos: s.clone(), vel: new V3(e.x - s.x, 0, e.z - s.z).setLength(V) };
    });
  },
  at(d, t, o) { const k = clamp(t * d.V / d.L, 0, d.kd == 2 ? 1.5 : 1), m = d.L * (1 - k), g = d.kd == 2 ? 0 : sstep(900, 60, m); o.lerpVectors(d.s, d.e, k); o.y = lerp(Math.max(d.kd == 2 ? lerp(d.s.y, 620, Math.min(1, k)) : d.s.y, groundY(o.x, o.z) + 150) + Math.sin(t * .7 + d.f) * 16, d.e.y, g); const w = Math.sin(t * .5 + d.f * 2) * (d.kd == 1 ? 8 : 22) * (1 - g); o.x += w * (d.e.z - d.s.z) / d.L; o.z -= w * (d.e.x - d.s.x) / d.L; return o; },
  live(k) { let n = 0; for (const d of this.D) if (!d.dead && (k === undefined || d.kd == k)) n++; return n; },
  step(dt) {
    if (!this.D.length) return; const t = this.t += dt, M = this.M4 ||= new THREE.Matrix4(), q = this.q4 ||= new Q4(), s = this.v3 ||= new V3(), n = [0, 0, 0]; this.bT = (this.bT || 0) - dt;
    for (const d of this.D) {
      if (d.dead) continue; const p = s.copy(d.pos); this.at(d, t, d.pos); d.vel.copy(d.pos).sub(p).divideScalar(Math.max(dt, .001)); const go = t * d.V >= d.L;
      if (d.kd == 2) { // الطائرة ترمي قنبلتها فوق المنظومة وتكمل طريقها
        if (go && !d.bm) { d.bm = 1; ADF.hurt(d.T, 26); if (this.bT <= 0) { this.bT = .12; FX.boom(d.e, 24, true); } } if (t * d.V > d.L * 1.45) { d.dead = true; continue; }
      } else if (d.pos.distanceTo(d.e) < 14 || go) { d.dead = true; ADF.hurt(d.T, d.kd ? 26 : 14); if (this.bT <= 0) { this.bT = .12; FX.boom(d.pos, 22, true); } else FX.spark(d.pos); continue; }
      q.setFromUnitVectors(F0, s.copy(d.vel).normalize()); const k = clamp(d.pos.distanceTo(CAM.position) / 300, 1, d.kd == 2 ? 3.4 : 5); M.compose(d.pos, q, s.set(k, k, k)); this.m[d.kd].setMatrixAt(n[d.kd]++, M);
    }
    this.m.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.clearUpdateRanges(); if (n[i]) { m.instanceMatrix.addUpdateRange(0, n[i] * 16); m.instanceMatrix.needsUpdate = true; } }); if (!(n[0] + n[1] + n[2])) this.D = [];
  },
  reset() { this.D = []; for (const m of this.m || []) m.count = 0; }
};
{ const u = FX.update; FX.update = function (dt) { u.call(this, dt); SALVO.step(dt); }; }
