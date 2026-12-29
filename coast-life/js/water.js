import { THREE, clamp, smooth } from './util.js';
import { heightAt, SEA } from './map.js';
// The same travelling waves drive the picture and the physics, so swimmers and boats ride what you see.
const WV = [[.8, .6, 23, .16], [-.35, .94, 13, .1], [.97, -.25, 7.1, .05], [.2, -.98, 4.1, .024]].map(([x, z, L, a]) => [x, z, 6.2832 / L, a, Math.sqrt(9.81 * 6.2832 / L)]);
export const sea = { t: 0 };
export function waterAt(x, z) { const d = SEA - heightAt(x, z); if (d < -3) return SEA; const A = clamp(d / 3.2, .1, 1); let h = 0; for (const [a, b, k, m, w] of WV) h += Math.sin((a * x + b * z) * k + w * sea.t) * m; return SEA + h * A; }
export const depthAt = (x, z) => waterAt(x, z) - heightAt(x, z);
export function makeWater(scene, tex, U) {
  const R = [], S = 80, p = [0, 0, 0], ix = []; for (let r = 1; r < 5200; r *= 1.13) R.push(r); R.forEach(r => { for (let i = 0; i < S; i++) p.push(Math.cos(i / S * 6.2832) * r, 0, Math.sin(i / S * 6.2832) * r); });
  for (let i = 0; i < S; i++) ix.push(0, 1 + (i + 1) % S, 1 + i); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < S; i++) { const a = 1 + j * S + i, b = 1 + j * S + (i + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const W = WV.map(([a, b, k, m, w]) => `{ float q=dot(vec2(${a},${b}),p)*${k.toFixed(4)}+${w.toFixed(4)}*uTime; h+=sin(q)*${m}; s+=vec2(${a},${b})*cos(q)*${(m * k).toFixed(5)}; }`).join('\n');
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U.sky, uH: U.height, uHR: U.hrect, uN: { value: tex.waterN }, uNoise: { value: tex.noise }, uTime: U.time, fogC: { value: scene.fog.color }, fogD: U.fogD },
    vertexShader: `uniform float uTime; varying vec3 w; varying vec2 sl; varying float cr; void main(){ vec2 p=position.xz+modelMatrix[3].xz; float d=length(position.xz),h=0.; vec2 s=vec2(0.); ${W} float A=smoothstep(700.,200.,d); sl=s*A; cr=h*A; w=vec3(p.x,${SEA.toFixed(2)}+h*A,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `uniform float uTime; uniform sampler2D uN,uNoise,uH; uniform vec4 uHR; uniform vec3 fogC; uniform float fogD; varying vec3 w; varying vec2 sl; varying float cr; ${U.skyGL}
    void main(){ vec3 V=cameraPosition-w; float dist=length(V); V/=dist; vec2 hu=(w.xz-uHR.xy)/uHR.zw; float gh=any(lessThan(hu,vec2(0.)))||any(greaterThan(hu,vec2(1.)))?-14.:texture2D(uH,hu).r; float dep=w.y-gh; if(dep<.004) discard;
      vec2 p=w.xz; float far=exp(-dist*.011); vec2 a=texture2D(uN,p*.045+uTime*vec2(.012,.008)).xy-.5, b=texture2D(uN,p*.13-uTime*vec2(.021,-.014)).xy-.5, c=texture2D(uN,p*.41+uTime*vec2(-.03,.034)).xy-.5;
      vec2 r2=(a*.55+b*.5*(.35+.65*far)+c*.42*far)*.6; vec3 n=normalize(vec3(-sl.x-r2.x,1.,-sl.y-r2.y)); float nv=max(dot(n,V),0.), fr=.02+.98*pow(1.-nv,5.); fr=mix(fr,min(fr,.6),smoothstep(60.,500.,dist)); vec3 r=reflect(-V,n); r.y=abs(r.y)+.02; r=normalize(r); vec3 sk=skyCol(r,0.);
      float lum=uDay*.95+.05; vec3 trans=exp(-vec3(.62,.17,.13)*min(dep/max(.28,V.y),40.)); float al=1.-dot(trans,vec3(.34,.38,.28)); vec3 deep=mix(vec3(.02,.20,.21),vec3(.008,.075,.11),smoothstep(1.,9.,dep))*lum;
      float sp=pow(max(dot(r,sun),0.),420.)*9.+pow(max(dot(r,sun),0.),60.)*.16; vec3 nz=texture2D(uNoise,p*.11+uTime*.012).rgb, nq=texture2D(uNoise,p*.37-uTime*.02).rgb; float br=sin(dep*3.4-uTime*1.15+nz.r*6.);
      float foam=smoothstep(.95,.08,dep)*smoothstep(.15,.85,br*.5+nz.g*.9-.12)*smoothstep(.36,.62,nq.g)+smoothstep(.2,.01,dep)*.6; foam+=smoothstep(.2,.38,cr+(nz.g-.5)*.3)*smoothstep(.5,.7,nq.b)*.5; foam=clamp(foam,0.,.85)*mix(.4,1.,smoothstep(420.,40.,dist));
      vec3 col=mix(deep,sk,fr)+sunC*sp*(1.-foam); col=mix(col,vec3(.78,.80,.78)*lum,foam); al=clamp(max(max(al,fr),foam)+min(sp,1.),0.,1.)*smoothstep(.004,.07,dep); float fg=1.-exp(-fogD*fogD*dist*dist); gl_FragColor=vec4(mix(col,fogC,fg),max(al,fg));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 1; scene.add(q); return q;
}
