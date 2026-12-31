// انفجارات فيزيائية: كرة وقود ملتهبة تبرد وتتحول لدخان أسود، تراب مقذوف، حطام يحترق، وانفجارات ثانوية
'use strict';
class Fireball { // كل جزيء له حرارة: أبيض ثم برتقالي ثم أحمر داكن ثم دخان
  constructor(scene, max) {
    this.max = max; this.i = 0; this.P = Array.from({ length: max }, () => ({ l: 0 })); this.L = []; const g = this.g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.b = ['iA', 'iB', 'iC'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { map: { value: PUFF }, nz: { value: NOISE } },
      vertexShader: `attribute vec4 iA,iB,iC; varying vec4 vB,vC; varying vec2 vU,vQ; varying vec3 vFogW,vS; varying float vG; ${SKY_GLSL}${BB_VERT} void main(){ vB=iB; vG=iA.y+iA.w*position.y*viewMatrix[1].y-iB.w;  vC=iC; vQ=position.xy; float a=iB.z*6.28+iC.w*(iB.z-.5)*1.1, s=sin(a),o=cos(a); vU=mat2(o,-s,s,o)*position.xy*.5+.5; vS=(viewMatrix*vec4(SUND,0.)).xyz; gl_Position=projectionMatrix*bb(iA.xyz,position.xy,iA.w,0.); }`,
      fragmentShader: `uniform sampler2D map,nz; varying vec4 vB,vC; varying vec2 vU,vQ; varying vec3 vFogW,vS; varying float vG; ${SKY_GLSL}${FOG_FN}
void main(){ float r=length(vQ); if(r>1.) discard; vec4 t=texture2D(map,clamp((vU-.5)*.92+.5,0.,1.)); float age=vC.w, T0=vB.x;
vec2 w=vU*.42+vec2(vB.z*7.3,vB.z*3.7); float n=texture2D(nz,w+vec2(0.,-age*.03)).r*.62+texture2D(nz,w*2.7+vec2(age*.05,vB.z)).g*.38; n=clamp((n-.5)*2.3+.5,0.,1.);
float d=clamp((1.-r)*2.1-(1.-n)*1.25+.12,0.,1.); d*=smoothstep(1.,.78,r)*smoothstep(-.4,3.2,vG+n*2.4-1.2); if(d<.004) discard;
float core=1.-r*.75, g=clamp(T0*(.42+n*.95)*core*(.55+.6*d)+(T0-1.)*.6,0.,1.4)*smoothstep(.02,.1,T0);
vec3 em=mix(vec3(.05,.003,0.),vec3(.95,.13,.012),smoothstep(.1,.36,g)); em=mix(em,vec3(2.6,.82,.11),smoothstep(.34,.66,g)); em=mix(em,vec3(4.2,2.05,.62),smoothstep(.66,1.02,g)); em=mix(em,vec3(8.,5.6,3.),smoothstep(1.08,1.4,g)); float hot=smoothstep(.07,.34,g);
vec3 N=normalize(vec3(vQ+(vec2(n,t.g)-.5)*.9,.55)); float li=max(dot(N,vS)*.75+.25,0.); vec3 s=vC.rgb*(vec3(.52,.52,.6)*(.55+.45*N.y)+vec3(2.5,1.45,.85)*li*li)*(.55+n*.8); s+=vec3(1.,.27,.04)*T0*.22*(1.-hot)*n;
float f=fogAmt(vFogW), nr=smoothstep(1.,9.,length(vFogW)); s=mix(s,hazeCol(normalize(vFogW)),f); float a=smoothstep(0.,.55,d)*vB.y*nr; gl_FragColor=vec4(s*a*(1.-hot)+em*hot*smoothstep(0.,.4,d)*min(1.,vB.y*1.3)*nr*(1.-f*.7),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o);
  }
  // T: حرارة البداية، cool: زمن البرود، c: لون الدخان بعد ما يبرد
  add(p, v, life, s0, s1, T, cool, c, a, drag, up) { const q = this.P[this.i]; this.i = (this.i + 1) % this.max; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v.x; q.vy = v.y; q.vz = v.z; q.l = q.t = life; q.s0 = s0; q.s1 = s1; q.T = T; q.k = cool; q.c = c; q.a = a; q.d = drag; q.u = up; q.e = Math.random(); q.g = groundY(p.x, p.z); }
  update(dt) {
    const L = this.L, C = CAM.position; L.length = 0; for (const q of this.P) { if (q.l <= 0 || (q.l -= dt) <= 0) continue; const k = Math.exp(-q.d * dt); q.vx = q.vx * k + 1.6 * dt; q.vz *= k; q.vy = q.vy * k + q.u * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const t = 1 - q.l / q.t; q.s = lerp(q.s0, q.s1, 1 - Math.pow(1 - t, 2.4)); if (q.y < q.g + q.s * .35) { q.y = q.g + q.s * .35; if (q.vy < 0) q.vy = 0; } q.D = (q.x - C.x) ** 2 + (q.y - C.y) ** 2 + (q.z - C.z) ** 2; L.push(q); }
    L.sort((a, b) => b.D - a.D); const [A, B, K] = this.b.map(b => b.array); let j = 0;
    for (const q of L) { const t = 1 - q.l / q.t, e = q.t - q.l; A[j] = q.x; A[j + 1] = q.y; A[j + 2] = q.z; A[j + 3] = q.s; B[j] = q.T * Math.exp(-e / q.k); B[j + 1] = q.a * Math.min(1, e * 14 + .35) * (1 - t * t) * Math.min(1, (1 - t) * 2.2); B[j + 2] = q.e; B[j + 3] = q.g; K[j] = q.c[0]; K[j + 1] = q.c[1]; K[j + 2] = q.c[2]; K[j + 3] = e; j += 4; }
    this.g.instanceCount = L.length; if (L.length) for (const b of this.b) b.needsUpdate = true; 
  }
}
{
  const r = Math.random, v = new V3(), w = new V3(), init = FX.init, upd = FX.update, SOOT = [.035, .031, .029], GREY = [.16, .15, .145], DIRT = [.3, .215, .145], CONC = [.5, .46, .41], S2 = [.075, .068, .063];
  Object.assign(FX, {
    init(scene, q) {
      init.call(this, scene, q); this.scene = scene; this.Q = q.fx ? 1 : LITE ? .4 : .66; this.fb = new Fireball(scene, q.fx ? 900 : LITE ? 240 : 440); this.lt = []; this.sites = []; this.wr = []; this.pc = []; if (q.fx) { this.pl = new THREE.PointLight(0xff8b3d, 0, 1400, 1.7); scene.add(this.pl); }
      // قطع حطام حقيقية تطير وترتطم وتبقى
      const g = [], A = rng(12), tri = (a, b, c) => { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1], 2)); e.computeVertexNormals(); g.push(e); }; for (let i = 0; i < 12; i++) { const p = () => [(A() - .5) * 2, (A() - .5) * .7, (A() - .5) * 1.8]; tri(p(), p(), p()); } const b = new THREE.BoxGeometry(1.1, .12, .7).toNonIndexed(); g.push(b);
      this.pm = new THREE.InstancedMesh(mergeGeo(g), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), q.fx ? 150 : LITE ? 36 : 80); this.pm.frustumCulled = false; this.pm.count = 0; this.pm.setColorAt(0, new THREE.Color()); scene.add(this.pm);
    },
    later(t, f) { this.lt.push({ t, f }); },
    piece(p, vel, z, c, hot) { this.pc.push({ p: p.clone(), v: vel.clone(), q: new Q4().random(), a: new V3(r() - .5, r() - .5, r() - .5).normalize(), w: 4 + r() * 14, z, c, hot, l: 26 + r() * 20, e: 0 }); if (this.pc.length > this.pm.instanceMatrix.count) this.pc.shift(); },
    site(p, s, t) { this.sites.push({ p, s, l: t, t, e: 0 }); if (this.sites.length > (this.Q == 1 ? 14 : this.Q > .5 ? 8 : 4)) this.sites.shift(); },
    flash(p, Z) { for (let i = 0; i < 3; i++) { v.set(r() - .5, r() * .6, r() - .5).multiplyScalar(Z * 1.2); this.fb.add(w.copy(p).setY(p.y + Z * .35), v, .16 + r() * .1, Z * .7, Z * (1.25 + r() * .4), 2.1, .09, SOOT, 1, 1, 0); } this.fire.add(w.copy(p).setY(Math.max(p.y, groundY(p.x, p.z) + Z * 1.5)), null, .13, Z * 1.3, Z * 1.5, 1.6, .8, .3, .8); if (this.pl && Z * 400 / (p.distanceTo(CAM.position) + 60) > 12) { this.pl.position.copy(p).y += Z * .6; this.pl.intensity = this.pi = Z * Z * 110; this.pt = .45 + Z * .028; } if (POST.wave) POST.wave(p, Z); },
    boom(p, s, ground) {
      p = p.clone(); const Z = s * 1.25, B = this.fb, d = p.distanceTo(CAM.position), Q = this.Q * (.45 + .55 * this.K) * (d > 3500 ? .4 : d > 1500 ? .7 : FOOT.on && d < 120 ? .6 : 1), gy = groundY(p.x, p.z), wet = gy < 1; if (!ground && p.y - gy < Z * .5) ground = true;
      this.flash(p, Z); const n = Math.max(5, (s > 30 ? 26 : 17) * Q);
      for (let i = 0; i < n; i++) { v.set(r() - .5, ground ? r() * .85 : r() - .5, r() - .5).normalize().multiplyScalar(Z * (.8 + r() * 2.6)); w.copy(p).addScaledVector(v, .05); B.add(w, v, 1.7 + r() * 1.7 + s * .02, Z * .28, Z * (.62 + r() * .5), 1.12 + r() * .28, .7 + r() * .5 + s * .009, SOOT, .95, 2.5, ground ? 7 + s * .1 : 2.5); } // قلب النار
      const ft = FOOT.on && d < 120 ? .4 : 1; for (let i = 0; i < 11 * Q * ft; i++) { v.set(r() - .5, ground ? .3 + r() * .7 : r() - .4, r() - .5).multiplyScalar(Z * 1.7); B.add(p, v, (5 + r() * 5) * ft, Z * .5, Z * (1.3 + r() * .9), .55, .5, S2, .72 * (ft < 1 ? .7 : 1), 1.3, 4.5); } // دخان يبقى
      for (let k = 0, K = Math.round((ground ? 7 : 5) * Q); k < K; k++) { v.set(r() - .5, ground ? .35 + r() * .9 : r() - .5, r() - .5).normalize(); const u = Z * (3 + r() * 3.4), c = ground ? wet ? [.6, .63, .66] : DIRT : SOOT; for (let i = 0; i < 5; i++) { w.copy(v).multiplyScalar(u * (.4 + i * .17)); B.add(p, w, 1.1 + r() * .9 + i * .1, Z * .16, Z * (.44 - i * .05), ground ? .35 : 1.05, .16, c, .85, 1.9, -13); } } // ألسنة مقذوفة
      for (let i = 0; i < 20 * Q; i++) { v.set(r() - .5, r() - .2, r() - .5).normalize().multiplyScalar(Z * (3 + r() * 6)); this.fire.add(p, v, .3 + r() * 1.1, Z * .02 + .05, .03, 14, 6, 1.6, 1, .9, -18); }
      if (ground && !wet) { for (let i = 0, N = 15 * Q; i < N; i++) { const a = i / N * 6.283 + r() * .3; v.set(Math.cos(a), .06, Math.sin(a)).multiplyScalar(Z * (3 + r() * 1.6)); w.copy(p).setY(gy + 1); B.add(w, v, 1.8 + r() * 1.6, Z * .22, Z * (.6 + r() * .4), 0, 1, DIRT, .5, 2.3, .4); } CITY.mark(p, Z * 1.05); DET.blast(p, Z * .9); }
      const m = Math.round((s > 14 ? 9 : 4) * Q); for (let i = 0; i < m; i++) { v.set(r() - .5, ground ? .4 + r() : r() - .4, r() - .5).normalize().multiplyScalar(Z * (1.6 + r() * 2.4)); if (i < m / 2) this.deb.push({ p: p.clone(), v: v.clone(), l: .8 + r() * 1.3, z: Z * .03, t: 0 }); else if (d < 1600) this.piece(p, v, .35 + r() * .7, ground ? .16 : .3, r() < .4); } if (this.deb.length > 60) this.deb.splice(0, this.deb.length - 60);
      if (s > 34) { const o = this.sw[this.swi = (this.swi + 1) % this.sw.length]; o.position.copy(p); o.l = o.t = .8; o.s = Z * 6; o.visible = true; }
      this.shake = Math.max(this.shake, clamp(s * 12 / (d + 40), 0, 1.9)); SND.boom(d, s); CITY.blast(p, s * 1.45, s * 14);
    },
    // سقوط طائرة: الوقود ينتشر باتجاه الحركة ويشتعل، ثم انفجارات ثانوية وعمود دخان
    crash(p, vel, J) {
      p = p.clone(); const k = clamp((J?.mass || 15000) / 17000, .75, 1.5), Z = 35 * k, V = vel.length(), gy = groundY(p.x, p.z), B = this.fb, d = p.distanceTo(CAM.position), Q = this.Q * (d > 4000 ? .4 : 1), dir = vel.clone().setY(0); if (dir.length() < 1) dir.set(1, 0, 0); dir.normalize(); const sd = new V3(-dir.z, 0, dir.x), push = clamp(V * .55, 25, 150), wet = gy < 1; if (p.y < gy + 2) p.y = gy + 2;
      this.boom(p, 24 * k, true); CITY.blast(p, 34, 420 + V); 
      if (!wet) for (let i = 0; i < 38 * Q; i++) { const u = r(), l = (r() - .5) * (.5 + u) * 34 * k; v.copy(dir).multiplyScalar(push * (.12 + u)).addScaledVector(sd, l * .9); v.y = 6 + r() * 20 * (1.2 - u); w.copy(p).addScaledVector(dir, u * 8).addScaledVector(sd, l * .15); B.add(w, v, 2.4 + r() * 2.4, Z * .16, Z * (.42 + r() * .34), 1.2 + r() * .25, 1.5 + r() * 1.5, SOOT, .96, 1.55, 11 + r() * 5); } // موجة الكيروسين
      this.later(.55, () => { for (let i = 0; i < 16 * Q; i++) { v.copy(dir).multiplyScalar(push * .3 * r()); v.x += (r() - .5) * 16; v.z += (r() - .5) * 16; v.y = 14 + r() * 24; B.add(p, v, 7 + r() * 7, Z * .35, Z * (1.1 + r() * .7), wet ? 0 : .9, .8, wet ? [.6, .63, .66] : SOOT, .9, .75, 5); } }); // الفطر الأسود
      for (let i = 0; i < 26 * Q; i++) { v.copy(dir).multiplyScalar(V * (.1 + r() * .5)).addScaledVector(sd, (r() - .5) * 60); v.y = 8 + r() * 42; this.piece(p, v, .5 + r() * 1.7, .22 + r() * .25, r() < .55); }
      if (wet) return; for (let i = 0; i < 4; i++) CITY.mark(w.copy(p).addScaledVector(dir, i * push * .16), Z * (.6 - i * .08)); this.site(p.clone(), 7 * k, 50); this.site(p.clone().addScaledVector(dir, push * .3), 5 * k, 34);
      for (const [t, s] of [[.35, 13], [.95, 17], [1.9, 9]]) this.later(t + r() * .3, () => { w.copy(p).addScaledVector(dir, r() * push * .4).addScaledVector(sd, (r() - .5) * 16); w.y = groundY(w.x, w.z) + 2; this.boom(w, s * k, true); });
    },
    // طائرة مصابة في الجو: تنفجر ثم يسقط هيكلها مشتعلا حتى الأرض
    down(j) { const m = makeJet(j.type); m.position.copy(j.pos); m.quaternion.copy(j.q); this.scene.add(m); setEngine(m, 0, 1); const s = r() < .5 ? 1 : -1; this.wr.push({ m, j, p: j.pos.clone(), v: j.vel.clone().multiplyScalar(.85), J: j.J, w: new V3((r() - .5) * 1.4, (r() - .5) * 1.1, s * (1.4 + r() * 2.6)), e: 0, t: 0 }); if (this.wr.length > (LITE ? 2 : 5)) this.wrDrop(this.wr.shift()); },
    wrDrop(x) { this.scene.remove(x.m); x.m.userData.flame.dispose(); x.m.userData.glow.dispose(); },
    clear() { for (const x of this.wr) this.wrDrop(x); this.wr = []; this.sites = []; this.lt = []; this.pc = []; },
    dust(b, k) { const n = 26 * this.Q * k, h = b.h; for (let i = 0; i < n; i++) { const a = r() * 6.283; v.set(Math.cos(a), .12 + r() * .2, Math.sin(a)).multiplyScalar(9 + r() * 14 + h * .12); w.set(b.x + Math.cos(a) * b.w, b.y + r() * h * .7, b.z + Math.sin(a) * b.d); this.fb.add(w, v, 4 + r() * 4, 3 + b.w * .25, 7 + b.w * .7 + h * .1, 0, 1, CONC, .8, 1.1, .6); } },
    curtain(b) { const a = r() * 6.283, R = b.w + b.d; v.set(Math.cos(a), .15, Math.sin(a)).multiplyScalar(10 + r() * 12); w.set(b.x + Math.cos(a) * b.w * 1.1, r() < .6 ? b.y + 2 : lerp(b.y, b.top, r()), b.z + Math.sin(a) * b.d * 1.1); this.fb.add(w, v, 4 + r() * 5, 2.5 + R * .1, 8 + R * .42, 0, 1, CONC, .78, 1, .8); },
    rubble(b) { for (let i = 0; i < 12 * this.Q; i++) { v.set(r() - .5, r() * .9, r() - .5).multiplyScalar(34); w.set(b.x + (r() - .5) * b.w * 2, b.y + b.h * r(), b.z + (r() - .5) * b.d * 2); this.piece(w, v, .7 + r() * 1.6, .5, false); } },
    update(dt) {
      for (const x of this.lt) x.t -= dt; const go = this.lt.filter(x => x.t <= 0); if (go.length) { this.lt = this.lt.filter(x => x.t > 0); for (const x of go) x.f(); }
      this.wr = this.wr.filter(x => { x.t += dt; x.v.y -= 9.8 * dt; x.v.multiplyScalar(1 - .12 * dt); x.p.addScaledVector(x.v, dt); q1.set(x.w.x * dt / 2, x.w.y * dt / 2, x.w.z * dt / 2, 1).normalize(); x.m.quaternion.multiply(q1).normalize(); x.m.position.copy(x.p); if (x.j) { if (x.j.dead) x.j.pos.copy(x.p); else x.j = null; }
        x.e += dt * 42 * this.Q; while (x.e > 1) { x.e--; w.copy(x.p).addScaledVector(x.v, -r() * dt); w.x += (r() - .5) * 3; w.y += (r() - .5) * 2; w.z += (r() - .5) * 3; v.copy(x.v).multiplyScalar(.35); this.fb.add(w, v, 1.8 + r() * 2.6, 1.6, 5 + r() * 5, 1.3, .24, SOOT, .85, 1.6, 2); }
        const hit = x.p.y < 260 && hitBuilding(x.p.x, x.p.y, x.p.z, 2); if (hit || x.p.y < groundY(x.p.x, x.p.z) + 2) { this.wrDrop(x); this.crash(x.p, x.v, x.J); return false; } if (x.t > 40) { this.wrDrop(x); return false; } return true; });
      this.sites = this.sites.filter(s => { s.l -= dt; const D = s.p.distanceTo(CAM.position); if (D < 5000) { const k = Math.min(1, s.l / s.t * 1.6); s.e += dt * 13 * this.Q * (D > 1800 ? .4 : 1); while (s.e > 1) { s.e--; w.copy(s.p); w.x += (r() - .5) * s.s * 1.6; w.z += (r() - .5) * s.s * 1.6; if (r() < .62) { v.set((r() - .5) * 2, 4 + r() * 4, (r() - .5) * 2); this.fb.add(w, v, .7 + r() * .7, s.s * .3 * k, s.s * .5 * k, 1.1, .5, SOOT, .9, .4, 7); } else { v.set((r() - .5) * 2 + 2, 8 + r() * 5, (r() - .5) * 2); w.y += s.s * .7; this.fb.add(w, v, 8 + r() * 6, s.s * .5, s.s * (2 + r() * 1.4), .3, .4, SOOT, .7 * k, .25, 1.2); } } } return s.l > 0; });
      const M = this.M ||= new THREE.Matrix4(), C = this.C ||= new THREE.Color(); let n = 0; this.pc = this.pc.filter(b => { b.l -= dt; if (b.l <= 0) return false; const h = groundY(b.p.x, b.p.z) + .3; if (!b.s) { b.v.y -= 9.8 * dt; b.v.multiplyScalar(1 - .35 * dt); b.p.addScaledVector(b.v, dt); b.q.multiply(q1.setFromAxisAngle(b.a, b.w * dt)); if (b.p.y < h) { b.p.y = h; b.v.y *= -.32; b.v.x *= .55; b.v.z *= .55; b.w *= .5; if (b.v.length() < 3) b.s = 1; } if (b.hot && (b.e += dt * 24 * this.Q) > 1) { b.e = 0; this.fb.add(b.p, w.copy(b.v).multiplyScalar(.2), 1.2 + r(), b.z * .8, b.z * 2.4, 1.1, .2, SOOT, .7, 1, 2); } } M.compose(b.p, b.q, w.setScalar(b.z * Math.min(1, b.l))); this.pm.setMatrixAt(n, M); this.pm.setColorAt(n++, C.setScalar(b.c)); return true; });
      this.pm.count = n; if (n) this.pm.instanceMatrix.needsUpdate = this.pm.instanceColor.needsUpdate = true;
      if (this.pl) { this.pt = Math.max(0, (this.pt || 0) - dt); this.pi = (this.pi || 0) * Math.exp(-dt * 5); this.pl.intensity = this.pt > 0 ? this.pi * (.85 + r() * .3) : 0; }
      CITY.step(dt); this.fb.update(dt); upd.call(this, dt);
    }
  });
}
