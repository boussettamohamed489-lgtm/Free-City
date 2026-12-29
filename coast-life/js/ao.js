import { THREE } from './util.js';
// Contact shading from the depth buffer: half-size occlusion, then an edge-aware blur while compositing.
const vs = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const common = 'varying vec2 u; uniform sampler2D tD; uniform vec2 nf; float lin(vec2 c){ float d=texture2D(tD,c).r; return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }';
export class ContactShade extends THREE.Pass {
  constructor(cam) {
    super(); this.cam = cam; this.needsSwap = true; const nf = { value: new THREE.Vector2() }, tD = { value: null };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.a = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD, nf, px: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector2() } }, vertexShader: vs, fragmentShader: common + `
      uniform vec2 px,pr;
      vec3 P(vec2 c){ return vec3((c*2.-1.)*pr,-1.)*lin(c); }
      void main(){ vec3 p=P(u); float z=-p.z; if(z>75.){ gl_FragColor=vec4(1.); return; }
        vec3 r=P(u+vec2(px.x,0.))-p,l=p-P(u-vec2(px.x,0.)),t=P(u+vec2(0.,px.y))-p,b=p-P(u-vec2(0.,px.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0., R=.75;
        for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; a+=2.39996; vec2 s=vec2(cos(a),sin(a))*f*min(R/z,.22)/pr*.5; vec3 v=P(u+s)-p; float d=length(v)+1e-4; o+=max(0.,dot(n,v)/d-.13-z*.0015)*smoothstep(R*1.6,R*.35,d); }
        gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.3,0.,1.)),1.); }` });
    this.b = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD, nf, tC: { value: null }, tA: { value: this.rt.texture }, px: { value: new THREE.Vector2() } }, vertexShader: vs, fragmentShader: common + `
      uniform sampler2D tC,tA; uniform vec2 px;
      void main(){ float z=lin(u),s=0.,w=0.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 c=u+vec2(float(x),float(y))*px; float k=exp(-abs(lin(c)-z)*6./max(z*.12,.2)); s+=texture2D(tA,c).r*k; w+=k; }
        float a=mix(1.,s/w,smoothstep(75.,35.,z)); vec4 c=texture2D(tC,u); gl_FragColor=vec4(c.rgb*mix(vec3(.30,.20,.17),vec3(1.),a),c.a); }` });
    this.q = new THREE.FullScreenQuad(this.a);
  }
  setSize(w, h) { const x = Math.max(1, w >> 1), y = Math.max(1, h >> 1); this.rt.setSize(x, y); this.a.uniforms.px.value.set(1 / x, 1 / y); this.b.uniforms.px.value.set(1 / x, 1 / y); }
  render(r, write, read) {
    const c = this.cam, t = Math.tan(c.fov * Math.PI / 360); this.a.uniforms.tD.value = this.b.uniforms.tD.value = read.depthTexture; this.a.uniforms.nf.value.set(c.near, c.far); this.b.uniforms.nf.value.set(c.near, c.far); this.a.uniforms.pr.value.set(t * c.aspect, t); this.b.uniforms.tC.value = read.texture;
    this.q.material = this.a; r.setRenderTarget(this.rt); this.q.render(r); this.q.material = this.b; r.setRenderTarget(this.renderToScreen ? null : write); this.q.render(r);
  }
}
