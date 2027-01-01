// تفاصيل الأرض القريبة: عشب حقيقي ثلاثي الأبعاد، أعمدة إنارة، وسيارات واقفة. كلها حول الكاميرا وتختفي لما ترتفع
'use strict';
const NEAR = {
  init(scene, q) {
    const hi = q.fx, med = !hi && !LITE, n = WORLD.n + 1, ht = this.ht = new THREE.DataTexture(H, n, n, THREE.RedFormat, THREE.FloatType); ht.magFilter = ht.minFilter = THREE.NearestFilter; ht.needsUpdate = true;
    this.g = [this.grass(hi ? 150 : med ? 100 : 56, hi ? .36 : med ? .42 : .5, 1, 4, hi ? 2 : 1)]; if (!LITE) this.g.push(this.grass(hi ? 104 : 72, hi ? 1.9 : 2.2, 2.6, hi ? 5 : 4, 1)); for (const o of this.g) scene.add(o); this.street(scene, hi, med); HOME.init(scene);
  },
  // شبكة ثابتة تلف حول الكاميرا، والارتفاع واللون ينحسبون على كرت الشاشة فما تكلف المعالج شي
  grass(N, S, k, B, seg) {
    const P = [], T = [], ix = [], R = rng(77); for (let b = 0; b < B; b++) { const a = R() * 6.283, d = R() * .42, x = Math.cos(b * 2.4) * d, z = Math.sin(b * 2.4) * d, h = .55 + R() * .6, l = .12 + R() * .4, s = P.length / 3; for (let i = 0; i <= seg; i++) { const t = i / (seg + 1); for (const m of [1, -1]) { P.push(x, t * h, z); T.push(m * (1 - t * .75), a, l * t * t, t); } if (i) { const e = s + i * 2; ix.push(e - 2, e - 1, e, e - 1, e + 1, e); } } P.push(x, h, z); T.push(0, a, l, 1); const e = P.length / 3 - 1; ix.push(e - 2, e - 1, e); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('bl', new THREE.Float32BufferAttribute(T, 4)); g.setIndex(ix); const c = new Float32Array(N * N * 2); for (let i = 0; i < N * N; i++) { c[i * 2] = i % N; c[i * 2 + 1] = i / N | 0; } g.setAttribute('iC', new THREE.InstancedBufferAttribute(c, 2)); g.instanceCount = N * N;
    const TW = WORLD.town, W = WORLD.size, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: uTime, uP: WORLD.pad, uC: { value: new V3() }, uM: { value: new THREE.Vector4(0, 0, -1, 0) }, nz: { value: NOISE }, tH: { value: this.ht } }, vertexShader: `attribute vec4 bl; attribute vec2 iC; uniform float uT; uniform vec3 uP,uC; uniform vec4 uM; uniform sampler2D nz; uniform highp sampler2D tH; varying vec3 vC,vFogW; ${WORLD.glsl}
float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float hq(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float gh(vec2 w){ vec2 f=(w/${W}.+.5)*${n0()}.; ivec2 i=ivec2(floor(f)); vec2 u=f-floor(f); float b=texelFetch(tH,i+ivec2(1,0),0).r,d=texelFetch(tH,i+ivec2(0,1),0).r,a; if(u.x+u.y<=1.){ a=texelFetch(tH,i,0).r; return a+u.x*(b-a)+u.y*(d-a); } a=texelFetch(tH,i+ivec2(1,1),0).r; return a+(1.-u.x)*(d-a)+(1.-u.y)*(b-a); }
void main(){ float N=${N}., S=${S.toFixed(3)}; vec2 o=floor(uC.xz/S)-N*.5, id=o+mod(iC-o,vec2(N)); float r1=hs(id+.5), r2=hs(id+71.3), r3=hs(id+133.7); vec2 w=(id+vec2(r1,r2))*S; float ds=distance(w,uC.xz), R=N*S*.5;
gl_Position=vec4(2.,2.,2.,1.); vC=vec3(0.); vFogW=vec3(0.); if(ds>R*.98) return;
vec4 a=textureLod(nz,w*.00021,0.), b=textureLod(nz,w*.0023,0.), c=textureLod(nz,w*.021,0.); float ok=1., tall=.55+.9*c.g; vec3 gc=mix(vec3(.05,.15,.022),vec3(.145,.31,.05),clamp(b.g*.9+c.r*.5-.2,0.,1.)); gc=mix(gc,vec3(.36,.31,.13),smoothstep(.62,.85,b.r+c.b*.18)*.45);
float y=gh(w); vec2 tw=w-vec2(${TW.x}.,${TW.z}.); float tl=length(tw); if(y<10.5) return;
float sl=max(abs(gh(w+vec2(6.,0.))-gh(w-vec2(6.,0.))),abs(gh(w+vec2(0.,6.))-gh(w-vec2(0.,6.))))/12.; if(sl>.42) return;
float gz=max(1.-smoothstep(2000.,2900.,tl+(a.r-.5)*900.),(.3+.7*smoothstep(.34,.5,a.g+b.b*.12))*(1.-smoothstep(420.,820.,y+a.r*200.))); ok*=step(r3,gz*1.15);
vec2 fq=mat2(.94,.34,-.34,.94)*tw, fd=fq/vec2(210.,150.), fi=floor(fd), ff=fract(fd); float fz=hq(fi+3.7), cy=cityMask(w)*smoothstep(10.,12.4,y);
if(cy<.5&&tl>760.&&fz>(tl<2300.?.42:.42+.9*smoothstep(.56,.44,a.b+b.g*.14-.07))){ float ed=min(min(ff.x,1.-ff.x)*210.,min(ff.y,1.-ff.y)*150.); if(ed>5.){ float row=.5+.5*sin((fz>.7?fq.x:fq.y)*1.35); if(fz>.86){ gc=vec3(.50,.37,.11); tall=1.15; } else if(fz>.7){ gc=vec3(.09,.21,.03); ok*=step(.55,row); tall=.9; } else if(fz>.56) ok*=step(.93,r3); else { gc=vec3(.17,.28,.05); tall=.6; } } }
if(wayD(w)<13.&&cy<.5) return; vec2 bp=abs(w-vec2(${WORLD.base.x}.,${WORLD.base.z}.)); if(bp.x<34.&&bp.y<1455.||w.x<${WORLD.base.x}.+5.&&w.x>${WORLD.base.x}.-290.&&bp.y<710.) return;
if(tl<650.){ vec2 rd=abs(fract(tw/110.)-.5)*110.; if(max(rd.x,rd.y)>45.8||max(abs(tw.x-55.),abs(tw.y-55.))<45.) return; ok*=1.-smoothstep(.5,.62,c.g+b.r*.3-.06); tall*=.55; } if(abs(tw.x)<9.&&abs(tw.y)<2100.) return;
if(cy>.5){ vec2 ci=floor(w/140.), cl=(fract(w/140.)-.5)*140., g=abs(cl); float mg=max(g.x,g.y), ch=hq(ci+.37), park=step(mod(ci.x*7.+ci.y*13.,17.),.5); if(mg>54.) return; float lot=step(.62,ch)*step(g.x,8.6)+step(ch,.3)*step(g.y,8.6);
if(max(park,step(.545,b.g+c.g*.35+ch*.12-.1)*(1.-lot))<.5) return; float lc=length(cl); if(park>.5&&(lc<13.8||abs(lc-30.)<2.7||min(abs(cl.x-cl.y),abs(cl.x+cl.y))*.7<2.7)) return; if(park<.5&&abs(g.x-29.)<27.4&&abs(g.y-29.)<27.4&&abs(mod(cl.x,58.)-29.)<0.) return; tall*=.5; gc*=vec3(.95,1.08,.9); }
if(uM.z>=0.){ vec2 q=w-uM.xy; float f=dot(q,vec2(-sin(uM.w),-cos(uM.w))), s=dot(q,vec2(cos(uM.w),-sin(uM.w))); if(abs(s)<14.&&f>-40.&&f<uM.z+30.) return; }
if(ok<.5) return; float k=${k.toFixed(1)}*(.24+.34*tall*(.6+.7*r2))*(1.-smoothstep(R*.55,R*.97,ds))${k > 1 ? `*smoothstep(${LITE ? 4 : 16}.,${LITE ? 8 : 34}.,ds)*.72` : ''}; if(k<.03) return;
float t=bl.w, an=bl.y+r1*6.283; vec2 dr=vec2(cos(an),sin(an)), sd=vec2(-dr.y,dr.x); float cd=distance(vec3(w.x,y,w.y),cameraPosition), wd=max(.011*${k > 1 ? '2.2' : '1.'},cd*.0011); vec3 p=vec3(w.x,y-.02,w.y); vec2 rp=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xz*S*1.25; p.xz+=rp+sd*bl.x*wd+dr*bl.z*k; p.y+=position.y*k;
float g1=sin(uT*1.7+w.x*.35+w.y*.21)*.5+sin(uT*3.9+w.x*1.3-w.y*.9)*.22; p.xz+=vec2(.8,.6)*g1*k*.22*t*t;
gc*=(.42+1.35*t)*(.75+.5*r3); gc+=vec3(.05,.05,.0)*t*r1; float sun=.62+.75*max(dot(normalize(vec3(sd.x*.55,.8,sd.y*.55)),vec3(${[SUN.x, SUN.y, SUN.z].map(v => v.toFixed(4))})),0.); vec3 V=normalize(p-cameraPosition); sun+=.5*t*pow(max(dot(V,vec3(${[SUN.x, SUN.y, SUN.z].map(v => v.toFixed(4))})),0.),4.);
vC=gc*sun*1.25; vFogW=p-cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`.replace(/^\n/gm, ''),
      fragmentShader: `varying vec3 vC,vFogW; ${SKY_GLSL}${FOG_FN} void main(){ gl_FragColor=vec4(mix(vC,hazeCol(normalize(vFogW)),fogAmt(vFogW)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; return o;
  },
  street(scene, hi, med) {
    const part = (g, x, y, z, c, rx = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, D = [.11, .12, .125], cy = (r, r1, h, n) => new THREE.CylinderGeometry(r, r1, h, n), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // عمود إنارة، سلة، مقعد
    const lamp = mergeGeo([part(cy(.07, .13, 8, LITE ? 5 : 8), 0, 4, 0, D), part(cy(.2, .24, .7, LITE ? 5 : 8), 0, .35, 0, D), part(bx(.09, .09, 2.6), 0, 7.95, 1.2, D, -.12), part(bx(.34, .13, .95), 0, 8.1, 2.5, D, -.06), part(bx(.24, .03, .7), 0, 8.02, 2.5, [1.3, 1.25, 1.1], -.06)]), bench = mergeGeo([...[0, .17, .34].map(z => part(bx(2, .05, .13), 0, .46, z, [.32, .17, .08])), ...[.62, .8].map(y => part(bx(2, .13, .05), 0, y, .47, [.32, .17, .08])), ...[-.8, .8].map(x => part(bx(.07, .85, .5), x, .43, .2, D)), part(cy(.26, .22, .85, 10), 1.75, .43, .2, [.08, .16, .11]), part(cy(.29, .29, .06, 10), 1.75, .88, .2, D)]);
    const car = carGeo(LITE), n = car.attributes.position.count, cc = new Float32Array(n * 3), PAL = [[1, 1, 1], [.05, .065, .08], [.025, .025, .025], [1.3, 1.3, 1.2], [.7, .02, .01], [.5, .5, .5]]; for (let i = 0; i < n; i++) cc.set(PAL[car.attributes.kd.getX(i)], i * 3); car.setAttribute('color', new THREE.BufferAttribute(cc, 3)); car.deleteAttribute('kd');
    const M = () => LITE ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .25, envMapIntensity: 1.2 }), mk = (g, c, sh) => { const m = new THREE.InstancedMesh(g, M(), c); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = hi && sh; scene.add(m); return m; };
    this.r = hi ? 2 : 1; const b = (this.r * 2 + 1) ** 2; this.im = [mk(lamp, b * 12, 1), mk(bench, b * 8, 1), mk(car, LITE ? 70 : 150, 1)]; this.k = ''; this.o = new THREE.Object3D(); this.col = new THREE.Color();
  },
  // صف الشوارع حول الكاميرا، ينعاد حسابه فقط لما تتغير المربعات
  fill(ci, cj) {
    const o = this.o, put = (m, x, z, r, s = 1) => { if (m.count >= m.instanceMatrix.count) return -1; if (FOOT.pad && FOOT.clearAt(x, z)) return -1; o.position.set(x, groundY(x, z), z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); return m.count++; }, [L, B, C] = this.im; for (const m of this.im) m.count = 0;
    const PC = [0xd8d8d6, 0x0e0f11, 0x7a1512, 0x1a3458, 0x5a5e62, 0xb9b2a2, 0x8d9094, 0x274d3a];
    for (let dj = -this.r; dj <= this.r; dj++) for (let di = -this.r; di <= this.r; di++) { const i = ci + di, j = cj + dj, x = (i + .5) * 140, z = (j + .5) * 140; if (!cityAt(x, z) || Math.abs(z - riverZ(x)) < 420) continue; const pk = parkCell(i, j);
      for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, c = Math.cos(a), d = Math.sin(a), at = (u, v) => [x + u * c + v * d, z - u * d + v * c]; for (const u of [-42, 0, 42]) put(L, ...at(u, 58.6), a); for (const u of [-21, 21]) if (hash2(i * 4 + s + 500, j * 9 + u + 700) < .7) put(B, ...at(u, 55.6), a);
        for (let e = 0; e < 7; e++) { const h = hash2(i * 13 + s * 5 + 900, j * 11 + e + 900); if (h > (pk ? .35 : .55) || Math.abs(di) > 1 || Math.abs(dj) > 1) continue; const k = put(C, ...at(-39 + e * 13 + h * 4, 61.4), a + Math.PI / 2 + (h * 91 % 1 < .5 ? Math.PI : 0), 1.04); if (k >= 0) C.setColorAt(k, this.col.setHex(PC[h * 997 % 8 | 0])); } } }
    for (const m of this.im) m.instanceMatrix.needsUpdate = true; if (C.instanceColor) C.instanceColor.needsUpdate = true;
  },
  step() {
    HOME.step(); const p = CAM.position, h = p.y - groundY(p.x, p.z), on = G.state == 'play', a = on && h < (LITE ? 60 : 120); this.g.forEach((o, i) => { o.visible = a && h < (i ? 120 : LITE ? 25 : 34); if (o.visible) { const u = o.material.uniforms, q = FOOT.pad; u.uC.value.copy(p); q ? u.uM.value.set(q.x, q.z, q.len, q.h) : u.uM.value.set(0, 0, -1, 0); } });
    const s = on && h < (LITE ? 160 : 420) && !!cityAt(p.x, p.z); for (const m of this.im) m.visible = s; if (!s) return; const i = Math.floor(p.x / 140), j = Math.floor(p.z / 140), k = i + ',' + j + ',' + !!FOOT.pad; if (k != this.k) { this.k = k; this.fill(i, j); }
  }
};
function n0() { return WORLD.n; }
