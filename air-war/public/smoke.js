// دخان واقعي: كتل تضيئها الشمس من جهة وتظلل نفسها من الجهة الثانية، حوافها تتفتت مع العمر، وذيول صواريخ متصلة
'use strict';
const SMOKE_LIT = `
vec3 smokeLit(vec3 alb, vec3 N, float sh, float thin, vec3 V, float heat){
  float li=dot(N,SUND)*.5+.5; li=li*li*sh; float f=max(dot(V,SUND),0.), fw=pow(f,5.)*.55+pow(f,40.)*1.6;
  vec3 amb=mix(vec3(.34,.32,.29),vec3(.56,.63,.76),N.y*.5+.5)*(.62+.38*sh);
  return alb*(amb+vec3(1.24,1.1,.9)*li+vec3(1.3,1.05,.75)*fw*thin*thin)+vec3(3.4,1.15,.24)*heat;
}`;
class Smoke {
  constructor(scene, max) {
    this.max = max; this.i = 0; this.P = Array.from({ length: max }, () => ({ l: 0, t: 1 })); const g = this.g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.b = ['iA', 'iC', 'iD'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); this.nx = new Int32Array(max); this.hd = new Int32Array(200);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { nz: { value: NOISE } },
      vertexShader: `attribute vec4 iA,iC,iD; varying vec4 vC,vD; varying vec2 vQ,vU; varying vec3 vFogW,vR,vP; varying float vG; ${BB_VERT} void main(){ vC=iC; vC.a*=smoothstep(.5,2.6,distance(iA.xyz,cameraPosition)/iA.w); vD=iD; vQ=position.xy; float a=iD.x*6.283+iD.y*(iD.x-.5)*1.6, s=sin(a), o=cos(a); vU=mat2(o,-s,s,o)*position.xy; vR=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x); vP=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y); vG=(iA.y+iA.w*position.y*vP.y-iD.w)/iA.w; gl_Position=projectionMatrix*bb(iA.xyz,position.xy*.94,iA.w,0.); if(vC.a<${LITE?'.045':'.015'}) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform sampler2D nz; varying vec4 vC,vD; varying vec2 vQ,vU; varying vec3 vFogW,vR,vP; varying float vG; ${SKY_GLSL}${FOG_FN}${SMOKE_LIT}
float den(vec2 p, float r2){ vec2 w=p*.2+vec2(vD.x*7.31,vD.x*3.77); float n=texture2D(nz,w+vec2(vD.y*.012,0.)).r*.6+texture2D(nz,w*2.9-vec2(0.,vD.y*.02)).g*${LITE ? '.4' : '.27+texture2D(nz,w*7.1).b*.13'}; return clamp((1.-r2)*1.55+(n-.5)*(1.9+vD.z*1.5)-.42-vD.z*.3,0.,1.); }
void main(){ float r2=dot(vQ,vQ); if(r2>1.) discard; float d=den(vU,r2)*smoothstep(1.,.7,r2)*smoothstep(-.05,.22,vG); if(d<.006) discard;
vec3 V=normalize(vFogW), S=vec3(dot(SUND,vR),dot(SUND,vP),0.); float a=vD.x*6.283+vD.y*(vD.x-.5)*1.6, s=sin(a), o=cos(a); ${LITE ? 'float sh=clamp(.5+d*.18+dot(vQ,S.xy)*.42,.2,1.1);' : 'vec2 q=S.xy*.3; float d2=den(vU+mat2(o,-s,s,o)*q,dot(vQ+q,vQ+q)); float sh=clamp(.62+(d-d2)*1.5,.14,1.12);'}
vec3 N=normalize(vR*vQ.x+vP*vQ.y-V*sqrt(1.-r2)*.8); vec3 c=smokeLit(vC.rgb,N,sh,1.-d,V,0.); float f=fogAmt(vFogW), al=smoothstep(0.,.62,d)*vC.a*smoothstep(1.,6.,length(vFogW)); c=mix(c,hazeCol(V),f); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*al,al); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; scene.add(o);
  }
  add(p, v, life, s0, s1, r, g, b, a, drag, up) { if (FX.K < .98 && Math.random() > FX.K) return; const q = this.P[this.i]; this.i = (this.i + 1) % this.max; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v ? v.x : 0; q.vy = v ? v.y : 0; q.vz = v ? v.z : 0; q.l = q.t = life; q.s0 = s0; q.s1 = s1; q.r = r; q.g = g; q.b = b; q.a = a; q.d = drag || 0; q.u = up || 0; q.e = Math.random(); q.gy = p.y < 700 ? groundY(p.x, p.z) : -9999; }
  update(dt) { // ترتيب من البعيد للقريب بسلال، بلا فرز ثقيل
    const P = this.P, C = CAM.position, H = this.hd, X = this.nx, T = this.T = (this.T || 0) + dt; H.fill(-1);
    for (let i = 0; i < this.max; i++) {
      const q = P[i]; if (q.l <= 0 || (q.l -= dt) <= 0) continue; const k = Math.exp(-q.d * dt), e = q.t - q.l, w = Math.min(1, e * .5) * (q.t > 1 ? 1 : 0), f = q.e * 40; q.vx *= k; q.vz *= k; q.vy = q.vy * k + q.u * dt;
      q.x += (q.vx + (2.6 + Math.sin(e * 1.3 + f) * 1.5) * w) * dt; q.y += (q.vy + Math.sin(e * 1.7 + f * 2) * .8 * w) * dt; q.z += (q.vz + (1 + Math.cos(e * 1.1 + f * 3) * 1.5) * w) * dt; const t = 1 - q.l / q.t; q.s = lerp(q.s0, q.s1, 1 - (1 - t) * (1 - t)); if (q.y < q.gy + q.s * .3) { q.y = q.gy + q.s * .3; if (q.vy < 0) q.vy = 0; }
      const D = (q.x - C.x) ** 2 + (q.y - C.y) ** 2 + (q.z - C.z) ** 2, b = Math.min(199, Math.log2(D + 1) * 7 | 0); X[i] = H[b]; H[b] = i;
    }
    const [A, B, K] = this.b.map(b => b.array); let j = 0; for (let b = 199; b >= 0; b--) for (let i = H[b]; i >= 0; i = X[i]) { const q = P[i], t = 1 - q.l / q.t, nz = Math.sqrt((q.x - C.x) ** 2 + (q.y - C.y) ** 2 + (q.z - C.z) ** 2) / q.s, nf = nz > .95 ? 1 : (nz - .4) / .55; if (nf <= .02) continue; A[j] = q.x; /* كتلة تغطي الشاشة كلها: ثقيلة وما تنشاف */ A[j + 1] = q.y; A[j + 2] = q.z; A[j + 3] = q.s; B[j] = q.r; B[j + 1] = q.g; B[j + 2] = q.b; B[j + 3] = Math.min(1, q.a * 1.25) * Math.pow(1 - t, 1.15) * Math.min(1, t * 14 + .25) * nf; K[j] = q.e; K[j + 1] = q.t - q.l; K[j + 2] = t; K[j + 3] = q.gy; j += 4; }
    this.g.instanceCount = j / 4; if (j) for (const b of this.b) { b.clearUpdateRanges(); b.addUpdateRange(0, j); b.needsUpdate = true; }
  }
}
// ذيول الصواريخ: شريط أسطواني متصل. المعالج يضيف النقاط فقط، والتمدد والتموج والتلاشي على كرت الشاشة
const TRAIL = {
  M: 0, N: 0, L: 17,
  init(scene) {
    const M = this.M = LITE ? 26 : 48, N = this.N = LITE ? 64 : 110, g = this.g = new THREE.BufferGeometry(), V = M * N * 2, ix = []; this.t = 0; this.A = [['aP', 4], ['aT', 4], ['aM', 4]].map(([n, k]) => { const a = new THREE.BufferAttribute(new Float32Array(V * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    for (let m = 0; m < M; m++) for (let i = 0; i < N; i++) { const a = (m * N + i) * 2, b = (m * N + (i + 1) % N) * 2; ix.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); this.S = Array.from({ length: M }, (_, i) => ({ i, n: 0, h: 0, o: null, at: -99, e: Math.random() * 90, p: new V3(), u: 0 })); this.k = 0; this.lo = 1e9; this.hi = -1;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { nz: { value: NOISE }, uN: this.uN = { value: 0 } },
      vertexShader: `attribute vec4 aP,aT,aM; uniform float uN; varying vec3 vFogW,vS,vN; varying vec4 vI; varying float vK; void main(){ float age=max(0.,uN-aP.w), k=abs(aT.w), sd=sign(aT.w);
vec3 p=aP.xyz; float u=aM.x*.013+aM.y, w=min(age,9.); p+=vec3(sin(u)+sin(u*2.7+1.),sin(u*1.4+2.)*.7,cos(u*1.2)+sin(u*3.1))*(.12*w+.018*w*w)*aM.z+vec3(2.6,.25,1.)*age;
vec3 c=p-cameraPosition; float L=length(c); vec3 s=normalize(cross(aT.xyz,c)+vec3(1e-5,0.,0.)); float r=max(aM.z*(.42+2.1*sqrt(age)+.32*age),L*.0011); vFogW=c+s*sd*r; vS=s; vN=-normalize(cross(s,aT.xyz)+c*1e-6); if(dot(vN,c)>0.) vN=-vN;
vK=k; vI=vec4(sd,aM.x,age,aM.w*mix(1.,smoothstep(.04,.42,length(cross(aT.xyz,c))/L),smoothstep(.3,1.5,age))); gl_Position=projectionMatrix*viewMatrix*vec4(p+s*sd*r,1.); }`,
      fragmentShader: `uniform sampler2D nz; varying vec3 vFogW,vS,vN; varying vec4 vI; varying float vK; ${SKY_GLSL}${FOG_FN}${SMOKE_LIT}
float den(float v, float u, float t){ vec2 w=vec2(u*.011,v*.13+u*.0021); float n=texture2D(nz,w).r*.6+texture2D(nz,w*vec2(3.3,2.6)+.37).g*.4; return clamp((1.-v*v)*1.5+(n-.5)*(1.3+t*2.3)-.3-t*.45,0.,1.); }
void main(){ if(vK<.999) discard; float v=vI.x, t=clamp(vI.z/${this.L.toFixed(1)},0.,1.); if(t>=1.) discard; float d=den(v,vI.y,t)*smoothstep(1.,.75,abs(v)); if(d<.006) discard; float sv=dot(vS,SUND)*.35, sh=clamp(.66+(d-den(v+sv,vI.y+3.,t))*1.4,.16,1.12);
vec3 V=normalize(vFogW), N=normalize(vS*v+vN*sqrt(1.-v*v)); float hot=exp(-vI.z*9.)*(1.-abs(v)*.6)*d; vec3 c=smokeLit(vec3(.8,.785,.76),N,sh,1.-d,V,hot*.8); c=mix(c,hazeCol(V),fogAmt(vFogW)*.9); float a=smoothstep(0.,.5,d)*vI.w*(1.-t)*(1.-t*.35)*smoothstep(1.,9.,length(vFogW))*min(1.,.35+vI.z*6.); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; scene.add(o); for (const s of this.S) this.wipe(s); this.flush();
  },
  wipe(s) { const [P, T] = this.A.map(a => a.array); for (let i = s.i * this.N * 2, e = i + this.N * 2; i < e; i++) { P[i * 4 + 3] = -99; T[i * 4 + 3] = 0; } this.mark(s.i * this.N * 2, this.N * 2); s.n = 0; s.h = 0; s.u = 0; },
  mark(a, n) { this.lo = Math.min(this.lo, a); this.hi = Math.max(this.hi, a + n); const D = this.D ||= new Map(), k = a / (this.N * 2) | 0, r = D.get(k); if (r) { r[0] = Math.min(r[0], a); r[1] = Math.max(r[1], a + n); } else D.set(k, [a, a + n]); },
  put(o, p, s, a = 1) { // o: صاحب الذيل
    let S = o.trl; if (!S || S.o !== o) { S = this.S.reduce((m, q) => q.at < m.at ? q : m); this.wipe(S); S.o = o; o.trl = S; S.p.copy(p); S.c = 0; } const L = p.distanceTo(S.p); if (S.n && L < .5) return; S.at = this.t; const gap = LITE ? Math.min(110, 16 + S.u * .045) : Math.min(60, 9 + S.u * .022); if (!S.n || S.c > gap) { this.node(S, S.p, S.n ? S.d : o.v && o.v.lengthSq() > 1 ? t3.copy(o.v).normalize() : t3.set(0, 1, 0), s, a); S.h = (S.h + 1) % this.N; S.n++; S.c = 0; } const d = S.d ||= new V3(); if (L > .01) d.copy(p).sub(S.p).normalize(); S.u += L; S.c += L; S.p.copy(p); this.node(S, p, d, s, a); this.node(S, p, d, 0, 0, 1);
  },
  node(S, p, d, s, a, nx) { const [P, T, M] = this.A.map(a => a.array), i = (S.i * this.N + (S.h + (nx ? 1 : 0)) % this.N) * 2; for (let k = 0; k < 2; k++) { const j = (i + k) * 4, m = k ? -1 : 1; P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; P[j + 3] = this.t; T[j] = d.x; T[j + 1] = d.y; T[j + 2] = d.z; T[j + 3] = nx ? 0 : m; M[j] = S.u; M[j + 1] = S.e; M[j + 2] = s; M[j + 3] = a; } this.mark(i, 2); },
  flush() { if (this.hi < 0) return; for (const a of this.A) { a.clearUpdateRanges(); if (this.D.size < 7) for (const r of this.D.values()) a.addUpdateRange(r[0] * 4, (r[1] - r[0]) * 4); else a.addUpdateRange(this.lo * 4, (this.hi - this.lo) * 4); a.needsUpdate = true; } this.D.clear(); this.lo = 1e9; this.hi = -1; },
  update(dt) { this.t += dt; this.uN.value = this.t; this.flush(); },
  reset() { for (const s of this.S) { this.wipe(s); s.at = -99; s.o = null; } this.t = 0; }
};
{
  const r = Math.random, v = new V3(), w = new V3(), i = FX.init, u = FX.update;
  FX.init = function (s, q) { i.call(this, s, q); TRAIL.init(s); }; FX.update = function (dt) { u.call(this, dt); TRAIL.update(dt); };
  // ذيل متصل، وفوقه كتل متفرقة قريب من الكاميرا تكسر انتظام الشريط
  FX.trail = function (p, s, o) { if (!o) return this.smoke.add(p, null, 3.4, s, s * 5.2, .72, .7, .68, .6); TRAIL.put(o, p, s); o.tpf = (o.tpf | 0) + 1; if (o.tpf % (LITE ? 5 : 3) == 0 && p.distanceTo(CAM.position) < 900) { v.set(r() - .5, r() - .5, r() - .5).multiplyScalar(3 * s); this.smoke.add(p, v, 3 + r() * 4, s * .7, s * (4 + r() * 3), .8, .785, .76, .5, .5, .1); } };
  // إطلاق من الأرض: عمود عادم يضرب الأرض وينتشر حلقة كثيفة تتدحرج وتجر معها الغبار
  FX.launch = function (p, V, s) {
    const n = LITE ? .5 : 1, S = this.smoke, gy = groundY(p.x, p.z), near = p.y - gy < 30, dir = w.copy(V).normalize().clone(); if (p.distanceTo(CAM.position) > 9000) return; this.fire.add(p, V, .09, 1.6 * s, 3.2 * s, 12, 8, 4, 1); this.fire.add(p, V, .2, 1.1 * s, 2.4 * s, 12, 5.5, 1.6, 1);
    for (let i = 0; i < 14 * n; i++) { v.copy(dir).multiplyScalar(-(12 + r() * 30)); v.x += (r() - .5) * 12 * s; v.y += (r() - .5) * 8; v.z += (r() - .5) * 12 * s; const c = .78 + r() * .12; S.add(p, v, 3.5 + r() * 4, 1.2 * s, (6 + r() * 5) * s, c, c * .98, c * .95, .72, 2, .7); }
    if (!near) return; const b = p.clone().setY(gy + 1.5), N = Math.round(34 * n); for (let i = 0; i < N; i++) { const a = i / N * 6.283 + r() * .4, q = 11 + r() * 15, k = r(); v.set(Math.cos(a) * q, 1 + r() * 4, Math.sin(a) * q); const c = lerp(.8, .58, k); S.add(b, v, (3.6 + r() * 3.4) * (LITE ? .65 : QHI ? 1 : .75), 2, (7 + r() * 7) * (LITE ? .85 : 1), c, c * lerp(.98, .9, k), c * lerp(.95, .76, k), .7, 1.25, .35); }
    for (let i = 0; i < 9 * n; i++) { v.set((r() - .5) * 7, 5 + r() * 9, (r() - .5) * 7); S.add(b, v, (4 + r() * 3.5) * (LITE ? .65 : QHI ? 1 : .75), 2.6, (10 + r() * 6) * (LITE ? .85 : 1), .8, .785, .755, .66, .7, .5); }
  };
}
