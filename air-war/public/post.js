// معالجة الصورة: توهج، تدرج ألوان سينمائي، حبيبات عدسة
'use strict';
const POST = {
  init(R) {
    this.R = R; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.s = new THREE.Scene(); this.s.add(this.q); this.q.frustumCulled = false;
    const rt = (n) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: n || 0, depthBuffer: !!n }); this.a = rt(matchMedia('(pointer:coarse)').matches ? 2 : 4); this.d = [0, 1, 2, 3, 4].map(() => rt()); this.u = [0, 1, 2, 3].map(() => rt());
    const v = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', m = (f, U) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: 'varying vec2 u; ' + f, uniforms: U, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = m(`uniform sampler2D t; uniform vec2 p; uniform float first; void main(){ vec3 c=texture2D(t,u).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(t,u+o*p).rgb; } c/=8.; if(first>.5){ c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.85,2.4,l);} gl_FragColor=vec4(c,1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = m(`uniform sampler2D t,b; uniform vec2 p; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,u+vec2(float(x),float(y))*p).rgb*w; } gl_FragColor=vec4(c/16.*.85+texture2D(b,u).rgb,1.); }`, { t: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() } });
    this.fin = m(`uniform sampler2D t,b; uniform float uT,sp,as; uniform vec4 sw[2]; uniform vec3 su;
vec3 aces(vec3 v){ const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v=A*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081); return clamp(B*v,0.,1.); }
void main(){ vec2 q=u-.5; float r=dot(q,q); vec2 u0=u; vec2 uv=u; for(int i=0;i<2;i++) if(sw[i].w>0.){ vec2 e=(u0-sw[i].xy)*vec2(as,1.); float l=length(e); uv-=e/max(l,1e-3)*sw[i].w*smoothstep(.07,0.,abs(l-sw[i].z)); } vec3 c; c.r=texture2D(t,uv+q*r*.004).r; c.g=texture2D(t,uv).g; c.b=texture2D(t,uv-q*r*.004).b;
if(sp>.01){ vec3 s=c; for(int i=1;i<6;i++) s+=texture2D(t,u-q*float(i)*.012*sp*smoothstep(.04,.3,r)).rgb; c=s/6.; }
c+=texture2D(b,uv).rgb*.11; if(su.z>.01){ vec2 st=(su.xy-u)/18., p=u+st*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); vec3 g=vec3(0.); float k=1.; for(int i=0;i<18;i++){ g+=texture2D(b,p).rgb*k; k*=.93; p+=st; } c+=g*vec3(1.,.8,.55)*su.z*.0034; } c=aces(c*1.95);
float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.97); c=mix(c*vec3(.93,.985,1.06),c*vec3(1.05,1.,.93),smoothstep(.15,.75,l)); c=mix(c,c*c*(3.-2.*c),.22);
c*=1.-r*.5; c=mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));
c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, b: { value: null }, uT: uTime, sp: { value: 0 }, as: { value: 1 }, sw: { value: [new THREE.Vector4(), new THREE.Vector4()] }, su: { value: new V3() } });
  },
  size(w, h) { this.a.setSize(w, h); this.d.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); this.u.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); },
  pass(m, o) { this.q.material = m; this.R.setRenderTarget(o); this.R.render(this.s, this.cam); },
  // موجة الضغط تكسر الصورة حولها
  wave(p, Z) { if (!this.fin || Z < 14) return; (this.wv ||= []).push({ p: p.clone(), Z, t: 0 }); if (this.wv.length > 2) this.wv.shift(); },
  extra(cam) {
    const U = this.fin.uniforms, now = performance.now(), dt = Math.min(.05, (now - (this.lt || now)) / 1000), W = this.wv || []; this.lt = now; U.as.value = cam.aspect;
    for (let i = 0; i < 2; i++) { const w = W[i], o = U.sw.value[i]; o.w = 0; if (!w) continue; w.t += dt; const d = w.p.distanceTo(cam.position), T = .5 + w.Z * .012; if (w.t > T || d < 15) continue; const s = this.v3 ||= new V3(); s.copy(w.p).project(cam); if (s.z > 1) continue; o.set(s.x * .5 + .5, s.y * .5 + .5, (w.Z * 1.2 + w.t * 330) / d * .8, .011 * (1 - w.t / T) * clamp(w.Z * 30 / d, 0, 1)); } this.wv = W.filter(w => w.t < 1.6);
    const s = this.v4 ||= new V3(); s.copy(SUN).multiplyScalar(1000).add(cam.position).project(cam); const e = Math.max(Math.abs(s.x), Math.abs(s.y)); U.su.value.set(s.x * .5 + .5, s.y * .5 + .5, s.z < 1 ? 1 - sstep(.9, 1.7, e) : 0);
  },
  render(scene, cam, sp) { this.extra(cam);
    const R = this.R; R.setRenderTarget(this.a); R.render(scene, cam); let s = this.a;
    this.d.forEach((o, i) => { const U = this.down.uniforms; U.t.value = s.texture; U.p.value.set(1 / s.width, 1 / s.height); U.first.value = i ? 0 : 1; this.pass(this.down, o); s = o; });
    for (let i = 3; i >= 0; i--) { const U = this.up.uniforms; U.t.value = s.texture; U.b.value = this.d[i].texture; U.p.value.set(1 / s.width, 1 / s.height); this.pass(this.up, this.u[i]); s = this.u[i]; }
    const U = this.fin.uniforms; U.t.value = this.a.texture; U.b.value = s.texture; U.sp.value = sp; this.pass(this.fin, null);
  }
};
