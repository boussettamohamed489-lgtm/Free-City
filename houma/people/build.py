"""Dresses a MakeHuman (CC0) body as one of the game's fighters and writes a small GLB: opaque atlas, hair atlas, 32 bones."""
from mh import *
import io,sys,os
H=lambda c:((np.array([(c>>16)&255,(c>>8)&255,c&255])/255.))
lum=lambda a:a@np.array([.3,.59,.11])
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def vn(p,f,seed=0):
    q=p*f+seed*17.3; i=np.floor(q).astype('i8'); u=q-i; u=u*u*(3-2*u)
    def h(a,b,c): n=(a*374761393+b*668265263+c*2147483647)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
    r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+h(i[...,0]+a,i[...,1]+b,i[...,2]+c)*(u[...,0] if a else 1-u[...,0])*(u[...,1] if b else 1-u[...,1])*(u[...,2] if c else 1-u[...,2])
    return r
def fbm(p,f,o=4,s=0): return sum(vn(p,f*2.03**k,s+k)*.5**(k+1) for k in range(o))
# --- skeleton: 32 bones, all with no rotation in the bind pose
MAP=[('Hips',None,'root',['root','pelvis','spine05']),('Spine','Hips','spine04',['spine04','spine03']),('Chest','Spine','spine02',['spine02','spine01','breast']),('Neck','Chest','neck01',['neck']),('Head','Neck','head',['head'])]
for s in 'LR': MAP+=[('Clav'+s,'Chest','clavicle.'+s,['clavicle','shoulder01']),('Arm'+s,'Clav'+s,'upperarm01.'+s,['upperarm']),('Fore'+s,'Arm'+s,'lowerarm01.'+s,['lowerarm']),('Hand'+s,'Fore'+s,'wrist.'+s,['wrist','metacarpal']),('ThA'+s,'Hand'+s,'finger1-1.'+s,['finger1-1']),('ThB'+s,'ThA'+s,'finger1-2.'+s,['finger1-2','finger1-3']),('IxA'+s,'Hand'+s,'finger2-1.'+s,['finger2-1']),('IxB'+s,'IxA'+s,'finger2-2.'+s,['finger2-2','finger2-3']),('FgA'+s,'Hand'+s,'finger3-1.'+s,['finger3-1','finger4-1','finger5-1']),('FgB'+s,'FgA'+s,'finger3-2.'+s,['finger3-','finger4-','finger5-']),('Leg'+s,'Hips','upperleg01.'+s,['upperleg']),('Shin'+s,'Leg'+s,'lowerleg01.'+s,['lowerleg']),('Foot'+s,'Shin'+s,'foot.'+s,['foot']),('Toe'+s,'Foot'+s,'toe3-1.'+s,['toe'])]
BN=[m[0] for m in MAP]; NB=len(BN)
def bone_of(n):
    side=n[-1] if n[-2:] in('.L','.R') else ''
    for i,(k,_,_,pre) in enumerate(MAP):
        if k[-1] in 'LR' and k not in('Spine',) and k!='Hips' and len(k)>1 and k[:-1] in('Clav','Arm','Fore','Hand','ThA','ThB','IxA','IxB','FgA','FgB','Leg','Shin','Foot','Toe'):
            if k[-1]!=side: continue
        if any(n.startswith(q) for q in pre): return i
    return BN.index('Head')
B2=np.array([bone_of(b['name']) for b in BM['bones']]); W=np.zeros((NV,NB)); _vi=np.repeat(np.arange(NV),np.diff(B['wOff'].astype('i8'))); np.add.at(W,(_vi,B2[B['wBone']]),B['wVal']); W/=np.maximum(W.sum(1,keepdims=True),1e-9)
def joints(p): return np.array([p[BM['joints'][m[2]+'____head']].mean(0) for m in MAP])
BODY=(REG[FV]<10).all(1); ADJ=None
def lap(p,V,keep,n,k=.5):
    """Smooths a cloth shell; `keep` are vertices that stay."""
    e=np.concatenate([V[:,[0,1]],V[:,[1,2]],V[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); d=np.zeros(len(p)); np.add.at(d,e[:,0],1); d=np.maximum(d,1)
    for _ in range(n):
        a=np.zeros_like(p); np.add.at(a,e[:,0],p[e[:,1]]); q=p+k*(a/d[:,None]-p); p=np.where(keep[:,None],p,q)
    return p
class Part:
    """p,V,uv per vertex; w weights; slot size; base texture; zone colours the painter"""
    def __init__(s,name,p,V,uv,w,size,tex=None,nrm=None,z=0,two=False): s.__dict__.update(name=name,p=p,V=V,uv=uv,w=w,size=size,tex=tex,nrm=nrm,z=z,two=two)
def mk(name,p,V,U,uv,w,size,**k):
    vi,u,t=split(p,V,U,uv); n=normals(p,V); q=Part(name,p[vi],t,np.array(u),w[vi],size,**k); q.n=n[vi]; return q
def fromproxy(f,p,name,size,comp=None,z=0,push=0):
    px=proxy(f); q=fit(px,p); V,U=tris(px); w=(W[px['refs']]*np.clip(px['weights'],0,1)[:,:,None]).sum(1); w/=np.maximum(w.sum(1,keepdims=True),1e-9)
    if push: q=q+normals(q,V)*push
    if comp is not None:
        c=comps(V,len(q)); keep=np.array([comp(q[c==c[v]]) if False else 0 for v in []]); good={k for k in np.unique(c) if comp(q[c==k])}; m=np.isin(c[V[:,0]],list(good)); V,U=V[m],U[m]
    m=px['meta'].get('material') or {'diffuse':None}; return mk(name,q,V,U,px['uvs'],w,size,tex=m['diffuse'],nrm=m.get('normal'),z=z),px['deleteVerts'].astype('i8')
def clip(V,U,A,f):
    """Cuts triangles along f=0 and keeps f>0. A: list of per-vertex arrays, uv handled per corner (U holds uv pairs)."""
    f=np.where(np.abs(f)<1e-5,1e-5,f); ins=f[V]>0; k=ins.sum(1); keep=k==3; OV=[V[keep]];OU=[U[keep]]; new={}; add=[[] for _ in A]; n=len(f)
    def cut(a,b):
        key=(a,b) if a<b else (b,a)
        if key not in new:
            t=f[key[0]]/(f[key[0]]-f[key[1]]); new[key]=(n+len(new),t)
            for l,x in zip(add,A): l.append(x[key[0]]*(1-t)+x[key[1]]*t)
        i,t=new[key]; return i,(t if a<b else 1-t)
    ev=[];eu=[]
    for v,u,m in zip(V[(k==1)|(k==2)],U[(k==1)|(k==2)],ins[(k==1)|(k==2)]):
        r=int(np.argmax(m)) if m.sum()==1 else int(np.argmin(m)); v=np.roll(v,-r);u=np.roll(u,-r,0); i,t=cut(v[0],v[1]); j,s_=cut(v[0],v[2]); ui=u[0]*(1-t)+u[1]*t; uj=u[0]*(1-s_)+u[2]*s_
        if m.sum()==1: ev.append([v[0],i,j]); eu.append([u[0],ui,uj])
        else: ev+=[[i,v[1],v[2]],[i,v[2],j]]; eu+=[[ui,u[1],u[2]],[ui,u[2],uj]]
    if ev: OV.append(np.array(ev)); OU.append(np.array(eu))
    A=[np.concatenate([x,np.array(l)]) if l else x for x,l in zip(A,add)]; return np.concatenate(OV),np.concatenate(OU),A
def shell(name,p,J,sel,off,size,smooth=4,cuts=(),thick=.06,z=1):
    """Cloth cut out of the body along clean lines (cuts: functions of position, >0 keeps), pushed out along the normals."""
    f=BODY&sel[FV].all(1); F,FF=FV[f],FU[f]; V=np.concatenate([F[:,:3],F[:,[0,2,3]]]); U=UV[np.concatenate([FF[:,:3],FF[:,[0,2,3]]])]; n0=normals(p,np.concatenate([FV[BODY][:,:3],FV[BODY][:,[0,2,3]]])); A_=[p,W,n0]
    for c in cuts: V,U,A_=clip(V,U,A_,c(A_[0]))
    used=np.unique(V); m=np.full(len(A_[0]),-1); m[used]=np.arange(len(used)); V=m[V]; p0,w,n0=[x[used] for x in A_]; n0=n0/np.linalg.norm(n0,axis=1,keepdims=True); o=off(p0) if callable(off) else np.full(len(p0),off); q=p0+n0*o[:,None]
    if smooth:
        q=lap(q,V,np.zeros(len(q),bool),smooth,.5); dn=((q-p0)*n0).sum(1); q+=n0*np.maximum(0,o*.72-dn)[:,None]
    e=np.concatenate([V[:,[0,1]],V[:,[1,2]],V[:,[2,0]]]); k=np.sort(e,1); kk=k[:,0]*1000003+k[:,1]; u,cn=np.unique(kk,return_counts=True); bd=e[np.isin(kk,u[cn==1])]
    # the rim runs smoothly
    nb_={}; 
    for a,b in bd: nb_.setdefault(a,[]).append(b); nb_.setdefault(b,[]).append(a)
    for _ in range(10):
        q2=q.copy()
        for a,l in nb_.items():
            if len(l)==2: q2[a]=q[a]*.5+(q[l[0]]+q[l[1]])*.25
        q=q2
    nb=len(q); n1=normals(q,V); b=np.unique(bd); mm=np.full(nb,-1); mm[b]=nb+np.arange(len(b)); S=np.concatenate([np.stack([bd[:,1],bd[:,0],mm[bd[:,0]]],1),np.stack([bd[:,1],mm[bd[:,0]],mm[bd[:,1]]],1)]); vuv=np.zeros((nb,2)); vuv[V.ravel()]=U.reshape(-1,2); US=vuv[np.where(S<nb,S,b[np.maximum(S-nb,0)])]; P=np.concatenate([q,(q-n1*thick)[b]]); w=np.concatenate([w,w[b]])
    AV=np.concatenate([V,S]); AU=np.concatenate([U,US]).reshape(-1,2); key=np.round(AU*1e5).astype('i8'); uu,inv=np.unique(key,axis=0,return_inverse=True); uv=np.zeros((len(uu),2)); uv[inv.ravel()]=AU
    r=mk(name,P,AV,inv.reshape(-1,3),uv,w,size,z=z,two=True); r.bd=bd; return r
def raster(pt,S):
    """Texture-space maps of bind position and normal for one part: S = (h,w)"""
    h,w=S; P=np.zeros((h,w,3),'f4'); N=np.zeros((h,w,3),'f4'); M=np.zeros((h,w),bool); uv=pt.suv*np.array([w,h])-.5
    for t in pt.V:
        a,b,c=uv[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,w-1);y1=min(y1,h-1); d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if x1<x0 or y1<y0 or abs(d)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); u=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d; v=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d; e=.7*max(1,(abs(b-a).sum()+abs(c-a).sum()))/max(abs(d),1); e=min(e,.6); m=(u>=-e)&(v>=-e)&(u+v<=1+e)
        ins=(u>=-.001)&(v>=-.001)&(u+v<=1.001); sub=M[y0:y1+1,x0:x1+1]; m&=ins|~sub
        if not m.any(): continue
        u=np.clip(u,0,1)[m][:,None];v=np.clip(v,0,1)[m][:,None]; P[Y[m],X[m]]=pt.p[t[0]]*(1-u-v)+pt.p[t[1]]*u+pt.p[t[2]]*v; N[Y[m],X[m]]=pt.n[t[0]]*(1-u-v)+pt.n[t[1]]*u+pt.n[t[2]]*v; M[Y[m],X[m]]|=ins[m]; M[Y[m],X[m]]=True
    return P,N,M
def grow(a,m,n=6):
    a=a.copy(); m=m.copy()
    for _ in range(n):
        for ax,s in((0,1),(0,-1),(1,1),(1,-1)):
            r=np.roll(m,s,ax)&~m; a[r]=np.roll(a,s,ax)[r]; m|=r
    return a
def crop(img,uv0,uv1,S,mode='RGB'):
    w,h=img.size; b=(uv0[0]*w,(1-uv1[1])*h,uv1[0]*w,(1-uv0[1])*h); return np.asarray(img.convert(mode).resize((S[1],S[0]),Image.LANCZOS,box=(max(0,b[0]),max(0,b[1]),min(w,b[2]),min(h,b[3]))),'f4')/255
def hnormal(hm,P,M):
    """Height in decimetres over the cloth -> tangent normal (glTF: green up)."""
    dx=np.linalg.norm(np.roll(P,-1,1)-np.roll(P,1,1),axis=2); dy=np.linalg.norm(np.roll(P,-1,0)-np.roll(P,1,0),axis=2); med=np.median(dx[M]) if M.any() else 1; dx=np.clip(dx,med*.3,med*3); dy=np.clip(dy,med*.3,med*3)
    gx=(np.roll(hm,-1,1)-np.roll(hm,1,1))/dx; gy=(np.roll(hm,-1,0)-np.roll(hm,1,0))/dy; n=np.stack([-gx,gy,np.ones_like(gx)],2); return n/np.linalg.norm(n,axis=2,keepdims=True)
def pack(parts,size):
    """Skyline packing of slots into a square of `size`; shrinks everything a little until it fits."""
    k=1.
    while 1:
        sky=[0]*(size//16); ok=True; z={}
        for q in sorted(parts,key=lambda q:-(q.size[1]*1000+q.size[0])):
            w,h=[max(1,round(v*k/16)) for v in q.size]; best=min(((max(sky[x:x+w]),x) for x in range(len(sky)-w+1)),default=(999,0)); y,x=best
            if y+h>len(sky): ok=False; break
            sky[x:x+w]=[y+h]*w; z[id(q)]=((x*16,y*16),(w*16,h*16))
        if ok: break
        k*=.96
    for q in parts: q.at,q.size=z[id(q)]
SRC={}
def timg(f):
    if f not in SRC: SRC[f]=Image.open(TEX+f); SRC[f].load()
    return SRC[f]
KK=int(__import__('os').environ.get('K','1'))
def atlas(parts,paint,size,alpha=False):
    size*=KK
    for q in parts: q.size=(q.size[0]*KK,q.size[1]*KK)
    pack(parts,size); col=np.zeros((size,size,4),'f4'); col[...,3]=0 if alpha else 1; nr=np.zeros((size,size,4),'f4'); nr[...]=(.5,.5,.8,1)
    for q in parts:
        u0=q.uv.min(0);u1=q.uv.max(0); pad=(u1-u0)*3/np.array(q.size); u0=u0-pad;u1=u1+pad; q.suv=np.stack([(q.uv[:,0]-u0[0])/(u1[0]-u0[0]),1-(q.uv[:,1]-u0[1])/(u1[1]-u0[1])],1); S=(q.size[1],q.size[0]); P,N,M=raster(q,S)
        b=crop(timg(q.tex),u0,u1,S,'RGBA' if alpha else 'RGB') if q.tex else np.ones(S+(4 if alpha else 3,),'f4')
        r=paint(q,P,N/np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-6),b); c=r['c']; x,y=q.at
        n=hnormal(r.get('h',np.zeros(S))+0.,P,M)
        if q.nrm and not r.get('nonrm'): t=crop(timg(q.nrm),u0,u1,S)*2-1; n=n+np.stack([t[...,0],t[...,1],t[...,2]*0],2)*1.0; n/=np.linalg.norm(n,axis=2,keepdims=True)
        gl=np.zeros(S)+r.get('glow',0); ro=np.zeros(S)+r.get('r',.8); me=np.zeros(S)+r.get('m',0); rb=np.where(me>.5,ro*.3,.34+ro*.66)
        o=np.concatenate([np.clip(c[...,:3],0,1),(b[...,3:4] if alpha else 1-gl[...,None]*.9)],2); o2=np.concatenate([n[...,:2]*.5+.5,rb[...,None],np.ones(S+(1,))],2)
        if not alpha: o,o2=grow(o,M),grow(o2,M)
        col[y:y+S[0],x:x+S[1]]=o; nr[y:y+S[0],x:x+S[1]]=o2; q.auv=(q.suv*np.array(q.size)+np.array(q.at))/size
    return col,nr
def img(a,q,ex=True):
    b=io.BytesIO(); Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(b,'WEBP',quality=q,exact=True,alpha_quality=90,method=4); return b.getvalue(),'image/webp'
def join(parts,J):
    P=np.concatenate([q.p for q in parts]);N=np.concatenate([q.n for q in parts]);T=np.concatenate([q.auv for q in parts]);w=np.concatenate([q.w for q in parts]); o=0;I=[]
    for q in parts: I.append(q.V+o); o+=len(q.p)
    k=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,k,1); ww/=ww.sum(1,keepdims=True); wi=np.round(ww*255).astype('i4'); wi[:,0]+=255-wi.sum(1); k=np.where(wi>0,k,0)
    return {'POSITION':(P*.1).astype('f4'),'NORMAL':N.astype('f4'),'TEXCOORD_0':T.astype('f4'),'JOINTS_0':k.astype('u1'),'WEIGHTS_0':wi.astype('u1'),'idx':np.concatenate(I).astype('u4').ravel()}
