from pack import *
from PIL import Image
BM,B=load('base.pack'); TM,TA=load('targets.pack'); CAT=json.load(open(A+'catalog.json')); TEX=A+'textures/'
P0=B['positions'].reshape(-1,3).astype('f8'); FV=B['faceVerts'].reshape(-1,4); FU=B['faceUVs'].reshape(-1,4); UV=B['uvs'].reshape(-1,2); REG=B['regions'].astype('i4'); FV=FV.astype('i8'); FU=FU.astype('i8'); NV=len(P0)
def tgt(name):
    o,n,s=TM['targets'][name]; f=lambda a:(TA[a+'lo'][o:o+n].astype('i4')|(TA[a+'hi'][o:o+n].astype('i4')<<8)).astype('u2').view('i2')*s
    i=np.cumsum(TA['idx'][o:o+n].astype('i8')); return i,np.cumsum(np.stack([f('x'),f('y'),f('z')],1),0)
def shape(w):
    p=P0.copy()
    for k,v in w.items():
        if abs(v)>1e-4: i,d=tgt(k); p[i]+=d*v
    return p
def macro(g,muscle=.5,weight=.5,height=.5,race='caucasian',ideal=1.,age='young'):
    """g 'male'/'female'. The same mixing rules MakeHuman uses, for a grown-up body."""
    def tri(v,lo,mid,hi): return {lo:max(0,1-2*v),mid:1-abs(2*v-1),hi:max(0,2*v-1)}
    w={}; races=race if isinstance(race,dict) else {race:1}
    for r,x in races.items(): w[f'macrodetails/{r}-{g}-{age}']=x
    for m,a in tri(muscle,'minmuscle','averagemuscle','maxmuscle').items():
        for q,b in tri(weight,'minweight','averageweight','maxweight').items():
            if a*b<1e-4: continue
            for k,c in ((f'macrodetails/universal-{g}-{age}-{m}-{q}',1),(f'macrodetails/height/{g}-{age}-{m}-{q}-'+('maxheight' if height>.5 else 'minheight'),abs(height-.5)*2),(f'macrodetails/proportions/{g}-{age}-{m}-{q}-idealproportions',ideal)):
                if k in TM['targets']: w[k]=w.get(k,0)+a*b*c
                elif c: print('missing',k)
    return w
def proxy(f):
    m,a=load(f); d={k:a[k] for k in a}; d['meta']=m; d['refs']=a['refs'].reshape(-1,3); d['weights']=a['weights'].reshape(-1,3); d['offsets']=a['offsets'].reshape(-1,3) if 'offsets' in a else 0; d['uvs']=a['uvs'].reshape(-1,2); return d
def fit(px,p):
    s=np.ones(3)
    if px['meta'].get('scale'):
        for i,q in enumerate(px['meta']['scale']):
            if q: s[i]=abs(p[int(q[0])][i]-p[int(q[1])][i])/q[2]
    return (p[px['refs']]*px['weights'][:,:,None]).sum(1)+px['offsets']*s
def tris(px):
    n=px['faceSizes'].astype('i8'); fv,fu=px['faceVerts'].astype('i8'),px['faceUVs'].astype('i8'); V=[];U=[]
    if len(fv)==len(n)*4: fv=fv.reshape(-1,4); fu=fu.reshape(-1,4); q=n==4; V=np.concatenate([fv[:,:3],fv[q][:,[0,2,3]]]); U=np.concatenate([fu[:,:3],fu[q][:,[0,2,3]]]); return V,U
    o=0
    for k in n:
        for j in range(1,k-1): V.append([fv[o],fv[o+j],fv[o+j+1]]); U.append([fu[o],fu[o+j],fu[o+j+1]])
        o+=k
    return np.array(V),np.array(U)
def split(p,V,U,uv):
    """One vertex per (position, uv) pair; returns positions' indices, uvs, triangles."""
    k=V.astype('i8')*1000003+U; u,inv=np.unique(k.ravel(),return_inverse=True); return u//1000003,uv[u%1000003],inv.reshape(-1,3)
def comps(V,n):
    par=np.arange(n)
    while 1:
        m=np.minimum(np.minimum(par[V[:,0]],par[V[:,1]]),par[V[:,2]]); q=par.copy()
        for i in range(3): np.minimum.at(q,V[:,i],m)
        q=q[q]
        if (q==par).all(): return par
        par=q
def normals(p,V):
    n=np.zeros_like(p); a=np.cross(p[V[:,1]]-p[V[:,0]],p[V[:,2]]-p[V[:,0]])
    for i in range(3): np.add.at(n,V[:,i],a)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def glb(path,meshes,nodes=None,skins=None,anims=None,imgs=(),extra=None):
    """meshes: {name:{attr:array,'idx':array,'mat':i}}"""
    bin=[];bv=[];ac=[];off=0
    def add(b,t=None):
        nonlocal off; b=bytes(b); p=(-len(b))%4; bin.append(b+b'\0'*p); bv.append({'buffer':0,'byteOffset':off,'byteLength':len(b),**({'target':t} if t else {})}); off+=len(b)+p; return len(bv)-1
    CT={'float32':5126,'uint16':5123,'uint32':5125,'uint8':5121,'int16':5122,'int8':5120}; TY={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}
    def acc(a,t=None,norm=False,mm=False):
        a=np.ascontiguousarray(a); q={'bufferView':add(a.tobytes(),t),'componentType':CT[str(a.dtype)],'count':len(a),'type':TY[1 if a.ndim==1 else a.shape[1]]}
        if norm: q['normalized']=True
        if mm: q['min']=a.min(0).reshape(-1).tolist(); q['max']=a.max(0).reshape(-1).tolist()
        ac.append(q); return len(ac)-1
    J={'asset':{'version':'2.0'},'scene':0}; J['images']=[{'bufferView':add(b),'mimeType':m} for b,m in imgs]; J['textures']=[{'source':i} for i in range(len(imgs))]
    J['meshes']=[];nd=list(nodes or []);root=[i for i,n in enumerate(nd) if not any(i in q.get('children',[]) for q in nd)]
    for n,m in meshes.items():
        prim=[]
        for q in (m if isinstance(m,list) else [m]): prim.append({'attributes':{k:acc(v,34962,k.startswith('WEIGHTS') and v.dtype!=np.float32 or (k=='NORMAL' and v.dtype==np.int8),k=='POSITION') for k,v in q.items() if k not in('idx','mat')},'indices':acc(q['idx'],34963),'material':q.get('mat',0)})
        J['meshes'].append({'name':n,'primitives':prim}); nd.append({'name':n,'mesh':len(J['meshes'])-1,**({'skin':0} if skins else {})}); root.append(len(nd)-1)
    J['nodes']=nd; J['scenes']=[{'nodes':root}]
    if skins: J['skins']=[{'joints':s['joints'],'inverseBindMatrices':acc(s['ibm'])} for s in skins]
    J['materials']=extra or [{}]
    if anims:
        J['animations']=[]
        for n,ch in anims.items():
            s=[];c=[]
            for node,path_,t,v in ch: s.append({'input':acc(t,mm=True),'output':acc(v,norm=v.dtype!=np.float32)}); c.append({'sampler':len(s)-1,'target':{'node':node,'path':path_}})
            J['animations'].append({'name':n,'samplers':s,'channels':c})
    J['bufferViews']=bv;J['accessors']=ac;J['buffers']=[{'byteLength':off}]; J={k:v for k,v in J.items() if v!=[]}
    j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*((-len(j))%4); b=b''.join(bin); open(path,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(b),len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+b)
