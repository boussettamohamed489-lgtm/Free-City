import { THREE } from './util.js';
import { U } from './env.js';
// Building skins. Windows are not a picture: each pane looks into a small room worked out per pixel, and the glass mirrors the sky.
const CELL = { curtain: [1.6, 3.6, 0], punch: [3.1, 3.4, 1], band: [2.4, 3.6, 2], shop: [4.4, 4.4, 3] };
export function facade(style, std, tex) {
  const [W, FH, K] = CELL[style], m = new (std ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ vertexColors: true }); if (std) { m.envMapIntensity = 1.25; m.metalness = 0; }
  m.onBeforeCompile = s => { s.uniforms.uNoise = { value: tex.noise }; s.uniforms.uNight = U.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWn; varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vWn=normal; vF=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vWn; varying vec2 vF; uniform sampler2D uNoise; uniform float uNight; float gGl=0.,gFr=0.; vec3 gIn=vec3(0.); vec2 gId;
      float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 N=normalize(vWn), T=normalize(cross(vec3(0.,1.,0.),N)+vec3(1e-5,0.,0.)), V=normalize(vW-cameraPosition); vec2 cs=vec2(${W.toFixed(2)},${FH.toFixed(2)}), c=vF/cs, id=floor(c), f=fract(c), fw=fwidth(c)+1e-4; gId=id; float fd=smoothstep(.25,.75,max(fw.x,fw.y));
      vec3 dx=dFdx(vW),dy=dFdy(vW); T*=sign(dx.x*T.x+dx.z*T.z>dy.x*T.x+dy.z*T.z?dFdx(vF.x)*(dot(dx,T)):dFdy(vF.x)*(dot(dy,T)));
      #define BX(a,lo,hi,w) (smoothstep(lo-w,lo+w,a)*(1.-smoothstep(hi-w,hi+w,a)))
      float gx=${K === 1 ? 'BX(f.x,.17,.83,fw.x)' : K === 2 ? 'BX(f.x,.03,.97,fw.x)' : 'BX(f.x,.035,.965,fw.x)'}, gy=${K === 1 ? 'BX(f.y,.27,.84,fw.y)' : K === 2 ? 'BX(f.y,.34,.95,fw.y)' : 'BX(f.y,.03,.97,fw.y)'}; float gl=mix(gx*gy,${K === 1 ? '.38' : K === 2 ? '.57' : '.86'},fd)*step(abs(N.y),.6);
      vec3 g2=texture2D(uNoise,vec2(vF.x*.021+vF.y*.003,vF.y*.012)).rgb, g3=texture2D(uNoise,vF*.13).rgb; vec3 wall=diffuseColor.rgb*mix(.9,1.06,g2.r)*(.96+g3.g*.08)*(1.-.12*smoothstep(.5,.75,g3.b)*smoothstep(.45,.7,g2.g));
      ${K === 1 ? 'wall*=1.-.45*(BX(f.x,.13,.87,fw.x)*BX(f.y,.22,.89,fw.y))*(1.-fd);' : ''}
      float sp=${K === 0 ? '(1.-smoothstep(.24-fw.y,.24+fw.y,f.y))*(1.-fd)' : '0.'}; vec3 gt=mix(diffuseColor.rgb*vec3(.62,.74,.82),diffuseColor.rgb*vec3(.20,.25,.29),sp); gt*=.88+.24*h1(id+7.);
      gFr=pow(1.-abs(dot(N,V)),4.); gGl=gl; diffuseColor.rgb=mix(wall,gt,gl);
      ${std ? `if(gl>.02&&fd<.98){ vec2 rs=vec2(cs.x*${K === 1 ? '1.' : '3.'},cs.y), rc=vF/rs, ri=floor(rc), p=fract(rc); vec3 d=vec3(dot(V,T)/rs.x,V.y/rs.y,max(.02,-dot(V,N))/6.); d.xy+=1e-5; vec2 t2=(step(0.,d.xy)-p)/d.xy; float tz=1./d.z, t=min(tz,min(t2.x,t2.y)); vec3 q=vec3(p,0.)+d*t; float rn=h1(ri+3.), lit=step(${style==='shop'?'.12':style==='curtain'?'.55':'.60'},h1(ri+19.)); vec3 k; float dep=1.-q.z*.55;
        if(t==t2.y) k=d.y>0.?vec3(.62)+lit*2.6*BX(fract(q.x*2.),.38,.62,.03)*BX(fract(q.z*3.),.15,.85,.03):vec3(.16,.13,.11); else if(t==tz){ k=mix(vec3(.42,.40,.37),vec3(.25,.33,.40),rn); ${style==='shop'?`vec2 sg=floor(vec2(q.x*26.,q.y*9.)); float sv=step(q.y,.62)*step(.12,fract(q.y*9.)); vec3 pc=.35+.65*cos(6.2832*(h1(sg+ri*7.)+vec3(0.,.33,.67))); pc=mix(vec3(dot(pc,vec3(.33))),pc,.42); vec2 sf=fract(vec2(q.x*26.,q.y*9.)); float it=step(.1,sf.x)*step(sf.x,.92)*step(sf.y,.62+.33*h1(sg+9.)); k=mix(k,mix(vec3(.12),pc*.62,it),sv*step(.25,h1(ri+61.))); k*=step(.06,fract(q.y*9.)*step(q.y,.62)+step(.62,q.y));`:'k*=1.-.75*step(q.y,.22+.2*h1(vec2(floor(q.x*5.),ri.y+ri.x)));'} } else k=vec3(.38,.37,.35)*(.8+rn*.4); float bl=step(1.-.55*h1(ri+41.)*step(.62,h1(ri+5.)),p.y); k=mix(k*dep*mix(.16*(1.-uNight*.9),mix(.75,${style==='shop'?'1.25':'1.7'},uNight),lit)*mix(vec3(1.),mix(vec3(1.25,1.05,.8),vec3(1.3,.86,.5),uNight),step(.35,rn)),vec3(.36,.355,.34)*mix(1.,.12+lit*.9,uNight),bl); gIn=k*gl*(1.-fd)*(1.-sp)*(1.-gFr)*.55; } gIn+=gl*fd*uNight*vec3(.62,.42,.24)*(.25+.9*g2.r);` : 'vec3 rf=reflect(V,N); gIn=(1.-uNight)*gl*mix(vec3(.16,.19,.18),mix(vec3(.62,.70,.76),vec3(.22,.38,.62),clamp(rf.y*1.5,0.,1.)),smoothstep(-.12,.06,rf.y))*(.30+.6*gFr)*(.8+.4*h1(id)); gIn+=gl*uNight*mix(step(.6,h1(id+19.)),.3,fd)*vec3(1.1,.75,.42);'}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.62,.045,gGl);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gGl*mix(.72,.95,gFr);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gIn;')
      .replace('#include <normal_fragment_maps>', std ? 'normal=normalize(normal+gGl*(1.-smoothstep(30.,220.,length(vViewPosition)))*vec3(h1(gId+1.)-.5,h1(gId+2.)-.5,0.)*.022);' : ''); };
  m.customProgramCacheKey = () => 'fac' + style + std; return m;
}
