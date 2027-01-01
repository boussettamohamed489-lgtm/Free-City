import pyarrow.parquet as pq,pyarrow.compute as pc,shapely,numpy as np,sys,os,zlib,struct,re,json,time,math,pickle
from multiprocessing import Pool
os.chdir(os.path.dirname(os.path.abspath(__file__))); t0=time.time(); log=lambda *a:print(round(time.time()-t0),*a,flush=True)
OUT='out/t/'; os.makedirs(OUT,exist_ok=True); Z=15; N=1<<Z; E=8192; rad=np.pi/180
def merc(c): x=(c[:,0]+180)/360; s=np.sin(c[:,1]*rad); return np.stack([x,.5-np.log((1+s)/(1-s))/(4*np.pi)],1)
mg=lambda g:shapely.transform(g,merc)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
AR=re.compile(r'[\u0600-\u06ff][\u0600-\u06ff0-9 \-–،.()]*'); LA=re.compile(r"[0-9A-Za-zÀ-ÿ][0-9A-Za-zÀ-ÿ '’\-–.()°&/]*")
def nm(o):
    if not o or not o.get('primary'): return ''
    s=o['primary']; d=dict(o.get('common') or []); ar=d.get('ar') or (AR.findall(s) or [''])[0]; la=d.get('fr') or d.get('en') or (LA.findall(re.sub(r'[\u2d30-\u2d7f]+','',s)) or [''])[0]
    ar,la=ar.strip(' -–()'),la.strip(' -–()'); return ar+('|'+la if la and la!=ar else '') if ar else ('|'+la if la else '')
def zz(a): a=a.astype('i8'); return ((a<<1)^(a>>63)).astype('u8')
def vi(u):
    u=np.asarray(u,'u8'); 
    if not len(u): return b''
    n=np.ones(len(u),int)
    for k in(7,14,21,28): n+=u>=(1<<k)
    o=np.zeros((len(u),5),'u1'); 
    for k in range(5): o[:,k]=((u>>np.uint64(7*k))&np.uint64(127))|np.where(k<n-1,128,0).astype('u8')
    return o[np.arange(5)[None]<n[:,None]].tobytes()
def load():
    a=pq.read_table('area.parquet'); G=[shapely.from_wkb(a['geometry'][i].as_py()) for i in range(len(a)) if a['country'][i].as_py() in('MA','EH') and a['subtype'][i].as_py()=='country']; M=shapely.union_all(G).simplify(.002).buffer(.012); shapely.prepare(M); D={'M':M}
    def rd(f,c,mk=None):
        t=pq.read_table(f+'.parquet',columns=c+['geometry','bbox']); b=t['bbox'].combine_chunks(); q=lambda k:pc.struct_field(b,k).to_numpy(zero_copy_only=False).astype('f8'); x,y=(q('xmin')+q('xmax'))/2,(q('ymin')+q('ymax'))/2; k=shapely.contains_xy(M,x,y)
        if f in('water','landuse','land','segment'): w=np.where(~k&((q('xmax')-q('xmin')>.01)|(q('ymax')-q('ymin')>.01)))[0]; g=shapely.from_wkb(t['geometry'].take(w).to_numpy(zero_copy_only=False)); k[w]=shapely.intersects(M,g)
        return t.filter(pc.field('__k')) if 0 else t.take(np.where(k)[0])
    t=rd('building',['height','num_floors','class','subtype','names']); g=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); ty=shapely.get_type_id(g); g[ty==6]=shapely.get_geometry(g[ty==6],0); k=shapely.get_type_id(g)==3; t=t.take(np.where(k)[0]); g=g[k]; log('b',len(g)); r=mg(shapely.get_exterior_ring(g)); c=shapely.get_coordinates(shapely.centroid(r)); lat=np.arctan(np.sinh(np.pi*(1-2*c[:,1]))); S=40075016.7*np.cos(lat); ar=shapely.area(shapely.polygons(r))*S*S
    r=shapely.simplify(r,.35/40075016.7/.85,preserve_topology=False); cl=np.array([x or '' for x in t['class'].to_pylist()]); st=np.array([x or '' for x in t['subtype'].to_pylist()]); h=t['height'].to_numpy(zero_copy_only=False).astype('f8'); f=t['num_floors'].to_numpy(zero_copy_only=False).astype('f8'); log('geom')
    # how dense the surroundings are and how large the town is
    def grid(z,w,rad_):
        k=1<<z; gx,gy=(c*k).astype(int).T; x0,y0=gx.min()-5,gy.min()-5; W=gx.max()-x0+6;H=gy.max()-y0+6; a=np.bincount((gy-y0)*W+gx-x0,w,minlength=W*H).reshape(H,W)
        for _ in range(rad_): a=(a+np.roll(a,1,0)+np.roll(a,-1,0))/3; a=(a+np.roll(a,1,1)+np.roll(a,-1,1))/3
        return a[gy-y0,gx-x0],(x0,y0,W,H)
    cov=grid(18,ar,1)[0]/(S/(1<<18))**2; town=grid(13,np.ones(len(c)),1)[0]*9
    s=rd('segment',['subtype','class','names','road_flags','access_restrictions']); sg=mg(shapely.from_wkb(s['geometry'].to_numpy(zero_copy_only=False))); sc=np.array([x or '' for x in s['class'].to_pylist()]); log('roads',len(sg))
    big=np.isin(sc,['primary','secondary','tertiary','trunk']); p=shapely.get_coordinates(shapely.segmentize(sg[big],15/S.mean())); rk=np.unique((p[:,1]*(1<<20)).astype('i8')*(1<<20)+(p[:,0]*(1<<20)).astype('i8')); bk=lambda dx,dy:((c[:,1]*(1<<20)).astype('i8')+dy)*(1<<20)+(c[:,0]*(1<<20)).astype('i8')+dx; main=np.isin(bk(0,0),rk)
    for d in((1,0),(-1,0),(0,1),(0,-1)): main|=np.isin(bk(*d),rk)
    q=(c*(1<<17)).astype('i8'); nb=((q[:,0]*374761393+q[:,1]*668265263)&0xffffffff); nb=(((nb^(nb>>13))*1274126177)&0xffff)/65535; i=np.arange(len(c)); rn=((i*2654435761)&0xffff)/65535
    b0=np.interp(town,[0,800,3000,10000,30000,90000,200000],[1.05,1.3,1.9,2.5,3.1,3.8,4.4]); fl=b0*(.5+.75*sm(.12,.45,cov))+(nb-.5)*1.1*sm(1500,9000,town)+(rn-.5)*1.3*sm(800,5000,town)+main*(.9+.5*sm(3e4,1.5e5,town))*sm(1500,8000,town)+(ar>450)*sm(5000,4e4,town)*.9; fl=np.where(ar<28,1,np.clip(np.round(fl),1,9))
    kind=np.where(town<1500,2,np.where((cov<.2)&(ar>70)&(ar<700),1,0)); ind=(st=='industrial')|np.isin(cl,['industrial','warehouse','hangar','factory','greenhouse'])|(ar>3500)&~np.isfinite(h)&~np.isfinite(f); kind=np.where(ind,3,kind); kind=np.where(main&(kind==0),4,kind); fl=np.where(kind==1,np.minimum(fl,2),fl); hh=np.where(kind==3,np.clip(5+ar**.5*.03,5,11),fl*3.15+.9); mo=np.isin(cl,['mosque'])|(st=='religious'); kind=np.where(mo,5,kind); hh=np.where(mo,8,hh); pub=np.isin(st,['education','medical','civic'])&~mo; kind=np.where(pub,6,kind); hh=np.where(pub,np.minimum(fl,4)*3.5+1,hh); known=np.isfinite(h)|np.isfinite(f); hh=np.where(np.isfinite(h),h,np.where(np.isfinite(f),f*3.15+.9,hh)); hh=np.clip(hh,2.6,210); kind=np.where((hh>34)&~mo,7,kind); log('height',known.sum(),'known; kinds',np.bincount(kind))
    cx=(c*N).astype('i8'); D['b']=dict(r=r,c=c,k=kind.astype('u1'),h=hh,cell=cx,z=(cx[:,1]>>3)*4096+(cx[:,0]>>3),n=len(c))
    CL={'motorway':1,'trunk':2,'primary':3,'secondary':4,'tertiary':5,'residential':6,'living_street':6,'unclassified':7,'service':8,'pedestrian':9,'footway':10,'steps':10,'path':11,'track':12,'cycleway':10,'unknown':7}; ss=s['subtype'].to_pylist(); k=np.array([CL.get(x,0) if q=='road' else 20 if q=='rail' and x!='tram' else 21 if q=='rail' else 0 for x,q in zip(sc,ss)]); ow=np.array([1 if a and any((z.get('access_type')=='denied' and (z.get('when') or {}).get('heading')=='backward') for z in a) else 0 for a in s['access_restrictions'].to_pylist()]); tn=np.array([1 if a and any('is_tunnel' in (z.get('values') or []) and not z.get('between') for z in a) else 0 for a in s['road_flags'].to_pylist()]); names=[nm(x) for x in s['names'].to_pylist()]; D['s']=dict(g=shapely.simplify(sg,.25/40075016.7/.85),k=np.where(tn&(k<20),0,k),ow=ow,n=names); log('roads ok',ow.sum(),tn.sum())
    AK={'residential':1,'farmland':2,'meadow':2,'orchard':3,'vineyard':3,'garden':4,'grass':4,'park':4,'recreation_ground':4,'flowerbed':4,'golf_course':4,'pitch':5,'playground':5,'industrial':6,'commercial':6,'retail':6,'construction':6,'cemetery':7,'pedestrian':8,'plaza':8,'school':8,'greenhouse_horticulture':9,'military':10}; LK={'wood':12,'forest':12,'scrub':13,'beach':14,'sand':14,'dune':14,'bare_rock':15,'grassland':2,'grass':4,'wetland':13,'heath':13,'scree':15,'shingle':14}; G=[];K=[];P=[]
    for f,T in(('land',LK),('landuse',AK),('water',None)):
        t=rd(f,['class','subtype','names']); g=mg(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False))); ty=shapely.get_type_id(g); c_=t['class'].to_pylist(); 
        kk=np.array([(20 if x in('ocean','sea','bay','strait') else 22 if x=='swimming_pool' else 21) if T is None else T.get(x,0) for x in c_]); m=((ty==3)|(ty==6))&(kk>0); G.append(g[m]);K.append(kk[m])
        if T is None: m=(ty==1)&np.isin(c_,['river','canal','stream']); w=np.array([{'river':9,'canal':4,'stream':1.5}.get(x,0) for x in c_])[m]; D['rv']=(g[m],w)
        if f=='land': m=(ty==0)&np.isin(c_,['tree']); D['tr']=shapely.get_coordinates(g[m]); m=(ty==1)&np.isin(c_,['tree_row']); D['tr']=np.concatenate([D['tr'],shapely.get_coordinates(shapely.segmentize(g[m],9/S.mean()))]); m=(ty==0)&np.isin(c_,['peak','saddle']); pk=[(nm(x),'peak') for x,y in zip(t['names'].to_pylist(),m) if y]; pkc=shapely.get_coordinates(g[m])
    D['a']=dict(g=np.concatenate(G),k=np.concatenate(K)); log('areas',len(D['a']['g']),'trees',len(D['tr']))
    t=rd('places',['names','basic_category']); n=[nm(x) for x in t['names'].to_pylist()]; ca=[x or '' for x in t['basic_category'].to_pylist()]; pc_=merc(shapely.get_coordinates(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))); D['p']=dict(c=np.concatenate([pc_,pkc]),n=n+[x[0] for x in pk],k=ca+['peak']*len(pk)); log('places',len(n)); return D
def lines(g,cell0,cells):
    """Cuts features into the cells of one pack -> {cell:[(i,coords)]}"""
def q16(c,cx,cy): return np.round((c*N-np.array([cx,cy]))*E).astype('i8')
def strm(L,cx,cy): # rings / lines one after another, delta coded
    q=[q16(c,cx,cy) for c in L]; o=[];p=np.zeros((1,2),'i8')
    for a in q: o.append(np.diff(a,axis=0,prepend=p)); p=a[:1]
    return vi(zz(np.concatenate(o).ravel())) if o else b''
def sec(b): return struct.pack('<I',len(b))+b
def work(key):
    ty,tx=divmod(key,4096); cells={}; D=DD
    get=lambda x,y:cells.setdefault((int(x),int(y)),dict(r=[],a=[],b=None,t=None,p=[]))
    lo,hi=IX['b'].get(key,(0,0)); b=D['b']
    if hi>lo:
        ids=BO[lo:hi]; ce=b['cell'][ids]; fr=b['c'][ids]*N-ce; u=(fr*64).astype(int); mo=sum((((u[:,0]>>i)&1)<<(2*i))|(((u[:,1]>>i)&1)<<(2*i+1)) for i in range(6)); o=np.lexsort((mo,ce[:,0],ce[:,1])); ids=ids[o]; ce=ce[o]; ck=ce[:,1]*N+ce[:,0]
        for k in np.unique(ck):
            i=ids[ck==k]; cy,cx=divmod(int(k),N); R=b['r'][i]; co,ix=shapely.get_coordinates(R,return_index=True); n=np.bincount(ix,minlength=len(i)); last=np.cumsum(n)-1; keep=np.ones(len(co),bool); keep[last]=0; n=n-1; ok=(n>=3)&(n<250); q=q16(co[keep],cx,cy); ii=ix[keep]; q=q[ok[ii]]; n=n[ok]; i=i[ok]
            if not len(i): continue
            st=np.cumsum(n)-n; d=np.diff(q,axis=0,prepend=np.zeros((1,2),'i8')); d[st[1:]]=q[st[1:]]-q[st[:-1]]; get(cx,cy)['b']=sec(struct.pack('<I',len(i))+b['k'][i].tobytes()+np.minimum(np.round(b['h'][i]),255).astype('u1').tobytes()+n.astype('u1').tobytes()+vi(zz(d.ravel())))
    def parts(g,poly):
        if g is None or g.is_empty: return
        x0,y0,x1,y1=[int(v*N) for v in shapely.bounds(g)]
        for y in range(max(y0,ty*8),min(y1,ty*8+7)+1):
            for x in range(max(x0,tx*8),min(x1,tx*8+7)+1):
                if x0==x1 and y0==y1: h=g
                else: 
                    e=.004; h=shapely.clip_by_rect(g,(x-e*poly)/N,(y-e*poly)/N,(x+1+e*poly)/N,(y+1+e*poly)/N)
                if h is not None and not h.is_empty: yield x,y,h
    s=D['s']
    for i in sorted(TREE['s'].query(shapely.box(tx/4096,ty/4096,(tx+1)/4096,(ty+1)/4096))):
        if not s['k'][i]: continue
        for x,y,h in parts(s['g'][i],0):
            for l in (h.geoms if h.geom_type.startswith('Multi') or h.geom_type=='GeometryCollection' else [h]):
                if l.geom_type=='LineString': get(x,y)['r'].append((int(s['k'][i])|(int(s['ow'][i])<<7),s['n'][i],shapely.get_coordinates(l)))
    a=D['a']; bx=shapely.box(tx/4096,ty/4096,(tx+1)/4096,(ty+1)/4096)
    for i in sorted(TREE['a'].query(bx)):
        g=a['g'][i]
        if a['k'][i]>=20 or g.area*(3.4e7)**2>150:
            for x,y,h in parts(shapely.simplify(shapely.clip_by_rect(g,(tx-.01)/4096,(ty-.01)/4096,(tx+1.01)/4096,(ty+1.01)/4096),1.2/4e7/.85),1):
                for p in (h.geoms if hasattr(h,'geoms') else [h]):
                    if p.geom_type=='Polygon' and p.area*(3.4e7)**2>40: get(x,y)['a'].append((int(a['k'][i]),[shapely.get_coordinates(p.exterior)[:-1]]+[shapely.get_coordinates(r)[:-1] for r in p.interiors if shapely.Polygon(r).area*(3.4e7)**2>60]))
    rv,rw=D['rv']
    for i in TREE['rv'].query(bx):
        for x,y,h in parts(rv[i],0):
            for l in (h.geoms if hasattr(h,'geoms') else [h]):
                if l.geom_type=='LineString': get(x,y)['r'].append((30 if rw[i]>5 else 31 if rw[i]>2 else 32,'',shapely.get_coordinates(l)))
    for n,A in(('t',D['tr']),('p',D['p']['c'])):
        m=np.where(((A*4096).astype(int)==[tx,ty]).all(1))[0] if 0 else IXP[n].get(key,np.zeros(0,int))
        if len(m):
            ce=(A[m]*N).astype(int)
            for k in np.unique(ce[:,1]*N+ce[:,0]):
                cy,cx=divmod(int(k),N); i=m[(ce[:,1]*N+ce[:,0])==k]; q=q16(A[i],cx,cy)
                if n=='t': get(cx,cy)['t']=np.unique(q,axis=0).astype('<u2').tobytes()
                else: get(cx,cy)['p']=[(D['p']['n'][j],D['p']['k'][j],int(a),int(b)) for j,(a,b) in zip(i,q) if D['p']['n'][j]]
    el=elev(tx,ty); body=[];hd=np.zeros((64,2),'<u4'); off=4+512+4; ez=zlib.compress(el,9); 
    for j in range(64):
        c=cells.get((tx*8+j%8,ty*8+j//8))
        if not c: continue
        cx,cy=tx*8+j%8,ty*8+j//8; st={};R=c['r']; si=[st.setdefault(n,len(st)+1) if n else 0 for _,n,_ in R]; rb=vi([len(R)])+bytes(k for k,_,_ in R)+vi(si)+vi([len(x) for _,_,x in R])+strm([x for *_,x in R],cx,cy)
        ab=vi([len(c['a'])])+bytes(k for k,_ in c['a'])+vi([len(r) for _,r in c['a']])+vi([len(x) for _,r in c['a'] for x in r])+strm([x for _,r in c['a'] for x in r],cx,cy)
        z=zlib.compress((c['b'] or sec(struct.pack('<I',0)))+sec(rb)+sec(ab)+sec(c['t'] or b'')+sec(json.dumps({'s':list(st),'p':c['p']},ensure_ascii=False,separators=(',',':')).encode()),9); hd[j]=(off+len(ez)+sum(map(len,body)),len(z)); body.append(z)
    flat=not body and np.frombuffer(el,'<i2').max()<=0
    if flat: return 0
    open(f'{OUT}{tx}_{ty}.bin','wb').write(b'MAR1'+hd.tobytes()+struct.pack('<I',len(ez))+ez+b''.join(body)); return off+len(ez)+sum(map(len,body))
def elev(tx,ty):
    p=f'el/{tx}_{ty}.npy'; h=np.load(p) if os.path.exists(p) else np.zeros((65,65),'i2'); d=h.astype('i4').copy(); d[:,1:]-=h[:,:-1]; d[1:,0]-=h[:-1,0]; return d.astype('<i2').tobytes()
if __name__=='__main__':
    DD=load(); b=DD['b']; BO=np.argsort(b['z'],kind='stable'); z=b['z'][BO]; u,i,n=np.unique(z,return_index=True,return_counts=True); IX={'b':{int(k):(int(a),int(a+c)) for k,a,c in zip(u,i,n)}}; IXP={}
    for k,A in(('t',DD['tr']),('p',DD['p']['c'])):
        t=(A*4096).astype(int); q=t[:,1]*4096+t[:,0]; o=np.argsort(q); u,i,n=np.unique(q[o],return_index=True,return_counts=True); IXP[k]={int(a):o[b_:b_+c] for a,b_,c in zip(u,i,n)}
    TREE={'s':shapely.STRtree(DD['s']['g']),'a':shapely.STRtree(DD['a']['g']),'rv':shapely.STRtree(DD['rv'][0])}; M=mg(DD['M']); shapely.prepare(M); x0,y0,x1,y1=[int(v*4096) for v in M.bounds]; T=[y*4096+x for y in range(y0,y1+1) for x in range(x0,x1+1) if M.intersects(shapely.box(x/4096,y/4096,(x+1)/4096,(y+1)/4096))]; log('tiles',len(T)); json.dump(T,open('tiles.json','w'))
    if len(sys.argv)>1:
        w=[]
        for a in sys.argv[1:]: la,lo=map(float,a.split(',')); c=merc(np.array([[lo,la]]))[0]*4096; w+=[(int(c[1])+j)*4096+int(c[0])+i for i in(-1,0,1) for j in(-1,0,1)]
        T=[t for t in T if t in set(w)]
    with Pool(4) as P:
        s=0
        for i,n in enumerate(P.imap_unordered(work,T,chunksize=8)):
            s+=n
            if i%500==0: log(i,s/1e6)
    log('done',len(T),s/1e6,'MB')
