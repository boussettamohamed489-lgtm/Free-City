// Sun, moon, sky, clouds, weather and the light that follows from them
import { THREE, clamp, lerp, smooth, damp } from './util.js';
import { H, HW, HD, HX0, HZ0, HS } from './map.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
export const U = { br: { value: [] },
  time: { value: 0 }, night: { value: 0 }, wet: { value: 0 }, fogD: { value: .0011 }, height: { value: null }, hrect: { value: new THREE.Vector4(HX0 - HS / 2, HZ0 - HS / 2, HW * HS, HD * HS) },
  sky: { uNoiseS: { value: null }, sun: { value: V(0, 1, 0) }, moon: { value: V(0, 1, 0) }, uDay: { value: 1 }, zen: { value: C(0) }, hor: { value: C(0) }, glow: { value: C(0) }, sunC: { value: C(0) }, cloud: { value: .4 }, uT: { value: 0 }, flashS: { value: 0 } },
};
// The nearest street lamps, in view space, light people and cars the way they light the road under them
export const NL = 6; U.lamps = { value: Array.from({ length: NL }, () => new THREE.Vector4()) };
U.lampGL = `uniform vec4 uLamps[${NL}]; vec3 lampLit(vec3 p,vec3 n){ float s=0.; for(int i=0;i<${NL};i++){ vec4 q=uLamps[i]; if(q.w<.01) continue; vec3 d=q.xyz-p; float r=dot(d,d); s+=q.w*max(0.,dot(n,d)/sqrt(r)*.72+.28)/(1.+r*.05); } return vec3(1.,.70,.40)*s; }\n`;
const near = []; let lampT = 0, lastX = 1e9, lastZ = 0; const LV = new THREE.Vector3();
export function lampsUp(dt, all, cam, at, on) {
  if ((lampT -= dt) < 0 || (at.x - lastX) ** 2 + (at.z - lastZ) ** 2 > 60) { lampT = .2; lastX = at.x; lastZ = at.z; near.length = 0; for (const o of all) { if (o.off) continue; const r = (o.x - at.x) ** 2 + (o.z - at.z) ** 2; if (r < 8100) near.push([r, o]); } near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, NL + 1); }
  const L = U.lamps.value, R = Math.sqrt(near[NL]?.[0] ?? 8100); for (let i = 0; i < NL; i++) { const o = near[i]?.[1]; if (!o || !on) { L[i].w = 0; continue; } LV.set(o.x + Math.sin(o.ry) * 1.9, (o.y || 0) + 7.1, o.z + Math.cos(o.ry) * 1.9).applyMatrix4(cam.matrixWorldInverse); L[i].set(LV.x, LV.y, LV.z, on * 3.4 * smooth(R, R * .72, Math.hypot(o.x - at.x, o.z - at.z))); }
}
U.rained = { value: 0 };
U.skyGL = `uniform sampler2D uNoiseS; uniform vec3 sun,moon,zen,hor,glow,sunC; uniform float uDay,cloud,uT,flashS;
  float sh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec3 skyCol(vec3 v,float full){ float y=max(v.y,0.), s=max(dot(v,sun),0.); vec3 c=mix(hor,zen,pow(smoothstep(0.,.75,y),.55)); c+=glow*(pow(s,6.)*.55+pow(s,2.)*.18)*(1.-y*.7);
    if(v.y>.015){ vec2 q=v.xz/(v.y+.12); float n=texture2D(uNoiseS,q*.045+uT*.0012).r*.6+texture2D(uNoiseS,q*.13-uT*.0018).g*.3+texture2D(uNoiseS,q*.41+uT*.003).b*.12; float k=smoothstep(1.02-cloud*.72,1.22-cloud*.6,n*1.35)*smoothstep(.015,.2,v.y); vec3 lit=mix(hor*.62+vec3(.02),vec3(1.,.97,.93)*(uDay*.95+.025)+glow*.7,smoothstep(.75,.35,n)); lit=mix(lit,hor*.62,smoothstep(.75,1.,cloud)*.7); lit+=glow*pow(s,8.)*.9; c=mix(c,lit,k*.92); c+=vec3(.7,.75,1.)*flashS*k;
      if(full>.5&&uDay<.6){ vec3 g=v*170.; vec2 id=floor(g.xz/(1.+abs(v.y))+g.y*.31); float st=step(.9965,sh(id))*(.4+.6*sin(uT*3.+sh(id+3.)*40.)); c+=vec3(.85,.9,1.)*st*(1.-k)*(1.-uDay*1.6)*smoothstep(.03,.25,v.y); } }
    if(full>.5){ c+=sunC*smoothstep(.99955,.9998,dot(v,sun))*18.*step(0.,sun.y+.05); float m=dot(v,moon); c+=vec3(.75,.82,1.)*(smoothstep(.99935,.9995,m)*(1.4+.5*texture2D(uNoiseS,v.xz*9.).r)+pow(max(m,0.),260.)*.18)*(1.-uDay); }
    return max(c,vec3(0.)); }`;
// Palette over sun height: [height, zenith, horizon, glow, sun colour, sun power, sky power]
const KEY = [
  [-.30, 0x0a1226, 0x222b46, 0x000000, 0xa9c0ff, 1.5, .42], [-.10, 0x141f3e, 0x3d3d5e, 0x301820, 0xa9c0ff, 1.1, .45], [-.02, 0x2c3f74, 0xc98a74, 0xff6a3a, 0xff7a45, .15, .6],
  [.07, 0x35568f, 0xf0a070, 0xff8a3c, 0xff9a55, 2.0, .8], [.20, 0x3f78b8, 0xe6cfb4, 0xffb060, 0xffc890, 3.4, .95], [.5, 0x3a78bd, 0xbfd6e4, 0x8a7a58, 0xfff0d8, 4.1, 1.05], [1, 0x3575bb, 0xbcd6e8, 0x6a6450, 0xfff6e8, 4.3, 1.1],
].map(k => [k[0], ...k.slice(1, 5).map(C), k[5], k[6]]);
export const WX = { clear: { n: 'صحو', cl: .34, wet: 0, fog: .0009, rain: 0, dim: 1 }, cloudy: { n: 'غائم', cl: .72, wet: 0, fog: .0013, rain: 0, dim: .62 }, rain: { n: 'ممطر', cl: .97, wet: 1, fog: .0024, rain: 1, dim: .34 }, fog: { n: 'ضباب', cl: .6, wet: .25, fog: .0062, rain: 0, dim: .6 } };
export class Env {
  constructor(scene, R, tex) {
    this.scene = scene; this.R = R; this.h = 17.2; this.wx = 'clear'; this.w = { ...WX.clear }; this.nextWx = 240; this.flash = 0; this.thunder = 14; U.sky.uNoiseS.value = tex.noise;
    const ht = new THREE.DataTexture(H, HW, HD, THREE.RedFormat, THREE.FloatType); ht.minFilter = ht.magFilter = R.extensions.has('OES_texture_float_linear') ? THREE.LinearFilter : THREE.NearestFilter; ht.needsUpdate = true; U.height.value = ht;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; scene.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight(0xffffff, 0x554a40, .4); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .001);
    const mk = full => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: full, fog: false, uniforms: U.sky, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 d; ${U.skyGL} void main(){ vec3 v=normalize(d); vec3 c=skyCol(v,${full ? '1.' : '0.'}); ${full ? '' : 'c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),.5); c=mix(c,vec3(.30,.275,.25)*(uDay*.75+.04),smoothstep(.0,-.12,v.y));'} gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), mk(true)); this.dome.frustumCulled = false; this.dome.renderOrder = -1; scene.add(this.dome);
    this.ps = new THREE.Scene(); this.ps.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), mk(false)));
    { // what paint and glass mirror after dark: a ring of lit windows and signs just above the horizon
      const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 64); let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) { x.fillStyle = r() < .72 ? `rgba(255,${190 + r() * 40 | 0},${110 + r() * 60 | 0},${.25 + r() * .5})` : `hsla(${r() * 360},85%,60%,.7)`; x.fillRect(r() * 512, 22 + r() * 34, 3 + r() * 12, 2 + r() * 5); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.glowRing = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 3.4, 32, 1, true).translate(0, 1.1, 0), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.ps.add(this.glowRing); } this.pm = new THREE.PMREMGenerator(R); this.envT = 0; this.last = -9;
    // rain: streaks living in a box round the camera
    const N = 1400, p = new Float32Array(N * 6), s = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = Math.random() * 40, y = Math.random() * 24, z = Math.random() * 40; p.set([x, y, z, x, y, z], i * 6); s[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(s, 1));
    this.rainM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, a: { value: 0 }, lum: { value: 1 } }, vertexShader: 'attribute float e; uniform float uTime; varying float k; void main(){ vec3 q=position; q.y-=uTime*21.; q.x+=uTime*2.4; vec3 o=cameraPosition-vec3(20.,9.,20.); q=mod(q-o,vec3(40.,24.,40.))+o; q.y+=e*.55; q.x-=e*.06; k=e; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }', fragmentShader: 'uniform float a,lum; varying float k; void main(){ gl_FragColor=vec4(vec3(.72,.78,.86)*lum,a*.34*k); }' }); this.rain = new THREE.LineSegments(g, this.rainM); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 5; scene.add(this.rain); this.apply(true);
  }
  setShadow(size, range) { const s = this.sun.shadow; this.sun.castShadow = size > 0; if (!size) return; s.mapSize.set(size, size); this.rng = range; const c = s.camera; c.left = c.bottom = -range; c.right = c.top = range; c.near = 1; c.far = 420; c.updateProjectionMatrix(); s.bias = -.0004; s.normalBias = .05; s.map?.dispose(); s.map = null; }
  get clock() { const m = Math.floor(this.h * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  set(wx) { this.wx = wx; this.nextWx = 200 + Math.random() * 260; }
  update(dt, cam, fwd) {
    this.h = (this.h + dt / 60) % 24; // a minute outside is an hour in town
    if ((this.nextWx -= dt) < 0) { const r = Math.random(); this.set(r < .52 ? 'clear' : r < .74 ? 'cloudy' : r < .92 ? 'rain' : 'fog'); }
    const W = WX[this.wx]; for (const k of ['cl', 'wet', 'fog', 'rain', 'dim']) this.w[k] = damp(this.w[k], W[k], k === 'wet' ? (W.wet > this.w.wet ? .12 : .035) : .16, dt);
    this.flash = Math.max(0, this.flash - dt * 3.5); this.bang = false; if (this.w.rain > .7 && (this.thunder -= dt) < 0) { this.thunder = 9 + Math.random() * 22; this.flash = 1; this.bang = true; }
    this.apply(false, dt); U.rained.value = damp(U.rained.value, this.inside ? 0 : this.w.rain > .3 ? 1 : 0, this.w.rain > .3 && !this.inside ? .16 : .05, dt);
    const s = this.sun, D = this.key, r = this.rng || 60, st = r * 2 / 1024, cx = Math.round((cam.x + fwd.x * r * .55) / st) * st, cz = Math.round((cam.z + fwd.z * r * .55) / st) * st, cy = this.inside ? cam.y : Math.min(cam.y, 60); s.target.position.set(cx, cy - 2, cz); if (this.inside) { s.position.set(cx + 52, cy + 190, cz + 66); s.intensity = 1.5; s.color.setHex(0xfff0dc); this.hemi.color.setHex(0xfff3e4); this.hemi.groundColor.setHex(0x9a8a78); this.hemi.intensity = 1.55; this.scene.environmentIntensity = .5; } else s.position.set(cx + D.x * 200, cy - 2 + D.y * 200, cz + D.z * 200);
    this.rain.visible = this.w.rain > .04 && !this.inside; this.rainM.uniforms.a.value = this.w.rain; this.rainM.uniforms.lum.value = .3 + this.day * .7;
  }
  skyC() { return (this.sc ||= new THREE.Color()).copy(U.sky.hor.value).lerp(U.sky.zen.value, .35); }
  apply(force, dt = 0) {
    const a = (this.h - 6) / 24 * 6.2832, S = U.sky, el = Math.sin(a) * .9 + .15; S.sun.value.set(Math.cos(a) * .86, el, .42 + .08 * el).normalize(); const y = S.sun.value.y; S.moon.value.set(-Math.cos(a) * .7, Math.max(.35, -el), -.45).normalize();
    let i = 0; while (i < KEY.length - 2 && y > KEY[i + 1][0]) i++; const A = KEY[i], B = KEY[i + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), w = this.w, gray = smooth(.5, 1, w.cl), day = smooth(-.12, .22, y); this.day = day; S.uDay.value = day; S.uT.value = U.time.value; S.cloud.value = w.cl;
    S.zen.value.lerpColors(A[1], B[1], t); S.hor.value.lerpColors(A[2], B[2], t); S.glow.value.lerpColors(A[3], B[3], t).multiplyScalar(1 - gray * .85); S.sunC.value.lerpColors(A[4], B[4], t); const g = TMP.setRGB(.42, .47, .53).multiplyScalar(.06 + day * .72); S.zen.value.lerp(g, gray * .85); S.hor.value.lerp(g.multiplyScalar(1.15), gray * .8); S.flashS.value = this.flash;
    const night = 1 - smooth(-.03, .16, y); U.night.value = Math.max(night, smooth(.55, 1, w.rain) * .35); U.wet.value = w.wet; U.fogD.value = w.fog; this.scene.fog.density = w.fog; this.scene.fog.color.copy(S.hor.value).lerp(S.zen.value, .18).multiplyScalar(.92);
    const moonlit = y < -.03; this.key = moonlit ? S.moon.value : S.sun.value; const pw = lerp(A[5], B[5], t) * (moonlit ? 1 : smooth(-.03, .05, y)) * w.dim * (moonlit ? .8 : 1); this.sun.intensity = pw + this.flash * 2; this.sun.color.copy(S.sunC.value); { const h = this.hemi.color.copy(S.zen.value).lerp(S.hor.value, .4), l = h.r * .3 + h.g * .59 + h.b * .11; h.lerp(TMP.setRGB(l, l, l), .5 * day); } this.hemi.groundColor.setRGB(.34, .30, .26).multiplyScalar(.10 + day * .9); { const q = (1 - day) * .1; this.hemi.groundColor.r += q; this.hemi.groundColor.g += q * .72; this.hemi.groundColor.b += q * .46; } this.hemi.intensity = lerp(3.1, 1.25, day) + this.flash * 2.5; this.night = U.night.value;
    // reflections follow the sky, but only as often as it visibly changes
    this.envT -= dt; const sig = y * 6 + w.cl * 2; if (force || this.envT < 0 && Math.abs(sig - this.last) > .12) { this.last = sig; this.envT = 2.5; this.glowRing.visible = night > .05; this.glowRing.material.color.setScalar(night * 7); const old = this.rt, tm = this.R.toneMapping; this.R.toneMapping = THREE.NoToneMapping; this.rt = this.pm.fromScene(this.ps, .02, .1, 100); this.R.toneMapping = tm; this.scene.environment = this.rt.texture; old?.dispose(); }
    this.scene.environmentIntensity = lerp(.75, 1.05, day) * lerp(1, .85, gray);
  }
}
const TMP = new THREE.Color();
