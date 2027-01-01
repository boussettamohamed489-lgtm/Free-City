p='src/chars.js';s=open(p).read()
def r(a,b):
    global s
    assert a in s,a[:80]
    s=s.replace(a,b)
r("/UpperArm|LowerArm/.test(n) ? 14 : /Wrist|Index|Middle|Ring|Pinky|Thumb/.test(n) ? 15 :","/UpperArm|LowerArm/.test(n) ? 16 : /Wrist|Index|Middle|Ring|Pinky|Thumb/.test(n) ? 17 :")
r("while (pal.length < 16)","while (pal.length < 18)");r("pal.length === 14","pal.length === 16");r("pal.length === 15","pal.length === 17")
r("while (skinId.length < 16)","while (skinId.length < 18)");r("skinId.length === 14","skinId.length === 16");r("skinId.length === 15","skinId.length === 17")
r("uPal[16]; uniform float uHide[16]; uniform float uSkin[16];","uPal[18]; uniform float uHide[18]; uniform float uSkin[18]; uniform float uAt[18]; varying float vAt;")
r("vB=position;","vB=position; vAt=uAt[mi];")
r("uSkin: { value: skinId } }","uSkin: { value: skinId }, uAt: { value: at }, uAura: { value: h.aura || 0 } }")
r("  m.onBeforeCompile = s => { Object.assign","  const at = src.mats.map(q => /^Body/.test(q.k) ? 1 : /^Legs/.test(q.k) ? 2 : /^Feet/.test(q.k) ? 3 : 0); while (at.length < 18) at.push(at.length === 16 ? 4 : at.length === 17 ? 5 : 0);\n  m.onBeforeCompile = s => { Object.assign")
r("varying vec3 vPal,vB; varying float vHide,vSkin; uniform vec3 uGlow; uniform float uHit;","""varying vec3 vPal,vB; varying float vHide,vSkin,vAt; uniform vec3 uGlow; uniform float uHit,uAura; float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); } float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); } float gB,gM,gE;""")
r("diffuseColor.rgb=vPal; ')","""diffuseColor.rgb=vPal; gB=0.; gM=0.; gE=0.; int at=int(vAt+.5); float we=(1.-vSkin);
      if(we>.5){ float th=sin(vB.x*95.)*sin(vB.z*95.); diffuseColor.rgb*=.93+.07*th+.16*(n3(vB*2.3)-.5); }
      if(at==2){ float b=smoothstep(.04,.0,abs(vB.z-4.42)-.16); float st=step(.0,sin(vB.z*16.))*.0; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.03,.03),b); gB=b; float bk=b*step(abs(vB.x),.3)*step(vB.y,0.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.6,.2),bk); gM=bk; }
      if(at==4&&uAura>0.){ float q=smoothstep(1.4,4.,abs(vB.x)), f=n3(vec3(vB.x*2.4,vB.y*3.,vB.z*3.))*.6+n3(vB*7.)*.4; gE=smoothstep(.62-q*.34,.72-q*.3,f)*uAura; }
      if(at==1&&uAura>0.&&vB.y<0.){ vec2 q=vec2(vB.x-.62,vB.z-5.9); float f=n3(vec3(q*3.2,1.)); gE=smoothstep(.9,.35,length(q*vec2(1.,.62))+f*.5)*step(.4,f)*uAura*.8; }
      ')""".replace('\n',' '))
s=s.replace("""' .replace""","'.replace")
r("float roughnessFactor=mix(.82,.52,vSkin);","float roughnessFactor=mix(mix(.84,.5,vSkin),.3,max(gB*.6,gM));")
r(".replace('#include <emissivemap_fragment>', 'float rim",".replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uGlow*gE*2.2; float rim")
# arms long sleeves and gloves
import re
def hero(i,x):
    global s
    a=s.index(f"  {i}: {{ n:"); b=s.index("gear:",a); s=s[:b]+x+s[b:]
for i,x in {'saif':'sleeve: 0x17171b, glove: 0x8a1414, aura: 1, ','layth':'sleeve: 0x1c5fb8, glove: 0x15171c, aura: 1, ','abla':'sleeve: 0xf2b90c, ','shahrazad':'glove: 0xd8a820, ','balqis':'sleeve: 0x1d2230, glove: 0x15171c, ','tariq':'sleeve: 0x2b2f38, ','khansa':'glove: 0xd02a48, ','ziryab':'sleeve: 0x1d1b2c, glove: 0x5b38d8, aura: 1, ','dabdoub':'sleeve: 0xf0f1f2, glove: 0x17181b, ','batrouq':'sleeve: 0xf0b616, glove: 0x1e7fc8, ','qirsh':'sleeve: 0x5aa2d8, glove: 0x5aa2d8, '}.items(): hero(i,x)
r("0, .35 - l / 2, Math.cos(a) * r - .06","0, .35 - l / 2, Math.cos(a) * r - .06") if 0 else None
r("Math.sin(a) * 1.02, .62, Math.cos(a) * 1.0 + .02, c, { ry: a, rx: -.22 }","Math.sin(a) * 1.0, .72, Math.cos(a) * .98 + .02, c, { ry: a, rx: -.3 }"); r("add(box(.24, .62, .1, .05)","add(box(.24, .5, .1, .05)")
r("s.y * .5, s.z * .52);","/^(dabdoub|batrouq|qirsh)$/.test(id) ? k * 1.16 : s.y * .5, s.z * .52); if (/^(dabdoub|batrouq|qirsh)$/.test(id)) m.position.y -= s.y * .06;")
open(p,'w').write(s)
p='tools/prev/chars.js';s=open(p).read()
r("f.play(window.CLIP || 'Idle_Gun', 0)","f.play(location.hash.slice(1) || ['Idle_Gun','Run','Idle_Gun_Pointing','Walk','Idle_Neutral'][i%5], 0)")
open(p,'w').write(s)
