// Fire and heavy smoke: big soft sprites carved by noise, lit by the sun, glowing while they are hot
import { THREE } from './util.js';
import { U } from './env.js';
const MAX = 260, S = 256, P = new THREE.Vector3(), L = new THREE.Vector3(), Q = new THREE.Quaternion();
function cloudTex() { // tiling noise: soft lumps in red, finer cauliflower in green
  let sd = 77; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, lat = n => Float32Array.from({ length: n * n }, rn), out = new Uint8Array(S * S * 4), A = new Float32Array(S * S), B = new Float32Array(S * S);
  for (let o = 0; o < 5; o++) { const n = 4 << o, g = lat(n), g2 = lat(n), w = .5 ** o; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S * n, Y = y / S * n, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = j * n, b = (j + 1) % n * n, k = (i + 1) % n, f = q => (q[a + i] * (1 - u) + q[a + k] * u) * (1 - v) + (q[b + i] * (1 - u) + q[b + k] * u) * v; A[y * S + x] += f(g) * w; B[y * S + x] += (1 - Math.abs(f(g2) * 2 - 1)) * w; } }
  let a0 = 9, a1 = 0, b0 = 9, b1 = 0; for (let i = 0; i < S * S; i++) { a0 = Math.min(a0, A[i]); a1 = Math.max(a1, A[i]); b0 = Math.min(b0, B[i]); b1 = Math.max(b1, B[i]); } for (let i = 0; i < S * S; i++) { out[i * 4] = (A[i] - a0) / (a1 - a0) * 255; out[i * 4 + 1] = (B[i] - b0) / (b1 - b0) * 255; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export class Billow {
  constructor(scene, lite) {
    this.k = lite ? .55 : 1; this.l = []; this.jets = []; const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = ['a0', 'a1', 'a2'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0;
    this.u = { tx: { value: cloudTex() }, L2: { value: new THREE.Vector2(0, 1) }, amb: { value: new THREE.Color() }, sun: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: `attribute vec4 a0,a1,a2; varying vec2 u; varying vec4 k; varying vec4 t;
      void main(){ u=position.xy; k=a1; t=a2; float c=cos(a1.z*6.28+a1.x*.7*(fract(a1.z*7.)-.5)),s=sin(a1.z*6.28+a1.x*.7*(fract(a1.z*7.)-.5)); vec4 m=viewMatrix*vec4(a0.xyz,1.); m.xy+=position.xy*a0.w*vec2(1.,a2.w); gl_Position=projectionMatrix*m; k.w*=smoothstep(.4,2.6,-m.z);
      float nz=m.z+min(a0.w*.7,-m.z*.4); gl_Position.z=(projectionMatrix[2][2]*nz+projectionMatrix[3][2])/-nz*gl_Position.w; }`, fragmentShader: `uniform sampler2D tx; uniform vec2 L2; uniform vec3 amb,sun; varying vec2 u; varying vec4 k; varying vec4 t;
      void main(){ float r=length(u); if(r>1.) discard; float an=k.z*6.28+k.x*.5*(fract(k.z*7.)-.5); mat2 R=mat2(cos(an),sin(an),-sin(an),cos(an)); vec2 q=R*u, o=vec2(k.z*3.7,k.z*9.1); float n=texture2D(tx,q*.21+o+vec2(0.,-k.x*.06)).r, m=texture2D(tx,q*.42+o.yx-k.x*.05).g, nl=texture2D(tx,(R*(u+L2*.22))*.21+o+vec2(0.,-k.x*.06)).r, ml=texture2D(tx,(R*(u+L2*.12))*.42+o.yx-k.x*.05).g;
        float d=smoothstep(.02,.62,(1.-r)*1.25+(n-.5)*1.1+(m-.5)*.5-.32-k.x*.16)*smoothstep(1.,.8,r); float a=d*k.w; if(a<.004) discard;
        float sh=clamp(.55+(n-nl)*2.6+(m-ml)*1.2+dot(u,L2)*.4,.08,1.5); vec3 c=t.rgb*(amb*(.7+.5*m)+sun*sh);
        float h=k.y*clamp(d*.75+(m-.45)*1.5+(n-.5)*.8,0.,1.35); c=mix(c,c*.35,min(1.,k.y*2.)); vec3 f=vec3(1.,.24,.025)*h*3.4+vec3(1.,.62,.16)*pow(h,3.)*4.2; gl_FragColor=vec4((c+f)*a,a*mix(1.,.72,min(1.,h)));
        \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    // tone mapping has to see straight colour, the blend wants it multiplied
    m.fragmentShader = m.fragmentShader.replace('gl_FragColor=vec4((c+f)*a,a*mix(1.,.72,min(1.,h)));', 'gl_FragColor=vec4(c+f,1.); float A=a*mix(1.,.8,min(1.,h));').replace('#include <colorspace_fragment>\n}', '#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,A);\n}');
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; this.m.onBeforeRender = (r, s, cam) => { cam.getWorldPosition(this.eye ||= new THREE.Vector3()); (this.qt ||= new THREE.Quaternion()).copy(cam.quaternion); }; scene.add(this.m);
  }
  /** s: size now, s1: size when full grown, h: heat, cool: seconds until it is only smoke */
  add(x, y, z, o) { if (this.l.length >= MAX) this.l.shift(); this.l.push({ x, y, z, vx: 0, vy: 0, vz: 0, s: 1, s1: 2, h: 0, cool: .5, life: 2, a: .8, c: [.2, .18, .17], drag: 2.4, rise: 0, st: 1, ...o, t: 0, sd: Math.random() }); }
  /** A tongue of flame */
  flame(x, y, z, s) { this.add(x, y, z, { s: s * .8, s1: s * .45, h: .72, cool: .7, life: .42 + Math.random() * .25, a: .55, vy: 1.6 + s * 1.6, drag: .4, vx: (Math.random() - .5) * .5, vz: (Math.random() - .5) * .5, st: 1.5, c: [.05, .045, .04] }); }
  smoke(x, y, z, s, o) { this.add(x, y, z, { s, s1: s * 3.4, life: 3.2, a: .5, vy: 1.8, rise: .8, drag: .5, vx: .5 + (Math.random() - .5) * .5, vz: (Math.random() - .5) * .5, c: [.09, .085, .08], ...o }); }
  boom(x, y, z, R = 1) {
    const r = Math.random, N = n => Math.max(2, Math.round(n * this.k)); for (let i = 0; i < N(13); i++) { const a = r() * 6.283, e = r() * 1.3, v = (5 + r() * 6) * R, q = Math.cos(e); this.add(x + Math.cos(a) * .4, y + .5 + r() * .5, z + Math.sin(a) * .4, { vx: Math.cos(a) * q * v, vz: Math.sin(a) * q * v, vy: Math.sin(e) * v * .9 + 1, s: .9 * R, s1: (2.5 + r() * 1.5) * R, h: 1.35, cool: .55 + r() * .5, life: 2.2 + r() * 1.3, a: .95, drag: 4.2, rise: 2.4, c: [.15, .135, .125] }); }
    for (let i = 0; i < N(6); i++) this.add(x + (r() - .5) * 1.2, y + 1 + i * .35, z + (r() - .5) * 1.2, { vy: 5 + i * 1.3, s: 1.2 * R, s1: (3.2 + r()) * R, h: 1.15, cool: .8 + i * .12, life: 3.6 + r() * 1.6, a: .85, drag: 1.5, rise: 2.2, c: [.12, .11, .1] });
    for (let i = 0; i < N(12); i++) { const a = i / N(12) * 6.283 + r() * .3, v = (9 + r() * 4) * R; this.add(x + Math.cos(a) * .8, y + .35, z + Math.sin(a) * .8, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: .3, s: .7, s1: 2.6 * R, life: 1.5 + r() * .7, a: .42, drag: 3.2, rise: .5, c: [.42, .37, .31] }); }
    for (let i = 0; i < N(7); i++) { const a = r() * 6.283, v = 5 + r() * 7; this.jets.push({ x, y: y + .8, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 7 + r() * 7, f: y, t: 1.5 + r() * .8, n: 0 }); }
  }
  update(dt) {
    for (let i = this.jets.length - 1; i >= 0; i--) { const j = this.jets[i]; j.t -= dt; j.vy -= 13 * dt; j.x += j.vx * dt; j.y += j.vy * dt; j.z += j.vz * dt; if (j.t < 0 || j.y < j.f) { this.jets.splice(i, 1); continue; } if ((j.n -= dt) < 0) { j.n = .035 / this.k; this.add(j.x, j.y, j.z, { s: .2, s1: .75, h: .9 * Math.min(1, j.t), cool: .22, life: 1.1, a: .5, rise: .4, c: [.16, .15, .14] }); } }
    const l = this.l; if (!l.length) { this.m.visible = false; this.geo.instanceCount = 0; return; } const night = U.night.value, day = 1 - night, e = this.eye || P, sk = U.sky; this.u.amb.value.setRGB(.55, .6, .68).multiplyScalar(.055 + day * 1.05); this.u.amb.value.r += night * .035; this.u.sun.value.copy(sk.sunC.value).multiplyScalar(day * .9).addScalar(night * .02); if (this.qt) { L.copy(sk.sun.value).applyQuaternion(Q.copy(this.qt).invert()); this.u.L2.value.set(L.x, L.y); }
    for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; b.t += dt; if (b.t >= b.life) { l.splice(i, 1); continue; } const k = Math.exp(-b.drag * dt); b.vx *= k; b.vz *= k; b.vy = b.vy * k + b.rise * dt * (b.t < 1.4 ? 1 : .3); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.d = (b.x - e.x) ** 2 + (b.y - e.y) ** 2 + (b.z - e.z) ** 2; }
    l.sort((a, b) => b.d - a.d); const [A, B, C] = this.A.map(a => a.array); l.forEach((b, i) => { const q = b.t / b.life, g = 1 - (1 - q) ** 3, j = i * 4; A[j] = b.x; A[j + 1] = b.y; A[j + 2] = b.z; A[j + 3] = b.s + (b.s1 - b.s) * g; B[j] = b.t; B[j + 1] = b.h * Math.max(0, 1 - b.t / b.cool) ** 1.2; B[j + 2] = b.sd; B[j + 3] = b.a * Math.min(1, b.t / .05) * Math.min(1, (1 - q) * 2); C[j] = b.c[0]; C[j + 1] = b.c[1]; C[j + 2] = b.c[2]; C[j + 3] = b.st; }); for (const a of this.A) { a.clearUpdateRanges(); a.addUpdateRange(0, l.length * 4); a.needsUpdate = true; } this.geo.instanceCount = l.length; this.m.visible = true;
  }
}
