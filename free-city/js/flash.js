// Burning gas at a muzzle: a ragged plume along the bore, a small hot ball seen from behind, and jets to the sides from a brake.
import { THREE } from './util.js';
import { U } from './env.js';
const X = new THREE.Vector3(1, 0, 0), D = new THREE.Vector3(), Q = new THREE.Quaternion();
export class Muzzles {
  constructor(scene, noise) {
    const P = [], K = [], ix = [], quad = (o, ax, up, k) => { const b = K.length / 3; for (const [x, y] of [[0, -1], [1, -1], [1, 1], [0, 1]]) { P.push(o[0] + ax[0] * x + up[0] * y, o[1] + ax[1] * x + up[1] * y, o[2] + ax[2] * x + up[2] * y); K.push(x, y, k); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; quad([-.02, 0, 0], [1, 0, 0], [0, Math.cos(a) * .3, Math.sin(a) * .3], i * .31); }
    for (const s of [-1, 1]) for (const a of [.35, 1.9]) quad([-.03, 0, 0], [.28, 0, s * .62], [Math.cos(a) * .13, Math.sin(a) * .13, 0], 2 + s * .2 + a * .1);
    quad([-1, 0, 0], [2, 0, 0], [0, 1, 0], 5); // the ball, turned to the camera
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(ix);
    const mat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { tx: { value: noise }, uNight: U.night, sd: { value: 0 }, pw: { value: 1 }, sz: { value: 1 }, jet: { value: 0 }, ball: { value: .1 }, col: { value: new THREE.Color(1, .5, .16) } },
      vertexShader: 'attribute vec3 k; varying vec3 v; uniform float sz,jet,ball; void main(){ v=k; vec4 m; if(k.z>4.5){ m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=vec2(k.x*2.-1.,k.y)*ball; } else { m=modelViewMatrix*vec4(position*sz*(k.z>1.5?jet:1.),1.); } gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform sampler2D tx; uniform float sd,pw,uNight; uniform vec3 col; varying vec3 v; void main(){ float h; if(v.z>4.5){ vec2 q=vec2(v.x*2.-1.,v.y); float r=length(q),n=texture2D(tx,q*.16+sd).r,m=texture2D(tx,q*.33+sd*1.7).g; h=clamp((1.-r)*1.5+(n-.5)*1.5+(m-.5)*.7-.42,0.,1.)*smoothstep(1.,.7,r); h=h*h*.95; }
        else { float x=v.x,n=texture2D(tx,vec2(x*.22+sd+v.z,v.y*.1+v.z*.37)).r,m=texture2D(tx,vec2(x*.5+sd*2.,v.y*.22+v.z)).g; float w=.16+.62*sin(3.14*pow(x,.55))*(.7+.6*n); float e=1.-abs(v.y)/w; h=clamp(e*1.3+(m-.5)*.9-x*.55,0.,1.)*smoothstep(1.,.55,x+(n-.5)*.5)*smoothstep(0.,.05,x); h*=h; }
        if(h<.004) discard; vec3 c=col*h*1.9+vec3(1.,.8,.5)*pow(h,3.)*2.1; gl_FragColor=vec4(c*pw*mix(.6,.9,uNight),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.l = [...Array(6)].map(() => { const m = new THREE.Mesh(g, mat()); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return { m, t: 0 }; }); this.i = 0;
  }
  fire(p, d, size, jet, col) {
    const f = this.l[this.i = (this.i + 1) % this.l.length], r = Math.random(), s = size * (.62 + r * .6), u = f.m.material.uniforms; f.t = f.life = .034 + r * .016; f.m.visible = true; f.m.position.copy(p); f.m.quaternion.setFromUnitVectors(X, D.copy(d).normalize()).multiply(Q.setFromAxisAngle(X, jet ? (Math.random() - .5) * .3 : r * 6.28)); u.sd.value = Math.random() * 9; u.sz.value = s; u.jet.value = jet; u.ball.value = (.06 + Math.min(s, .7) * .15); u.col.value.setRGB(...(col || [1, .5, .16])); f.f = 0; u.pw.value = 1;
  }
  update(dt) { for (const f of this.l) if (f.m.visible) { if (f.f++ && (f.t -= dt) <= 0) f.m.visible = false; else f.m.material.uniforms.pw.value = .35 + .65 * f.t / f.life; } }
}
