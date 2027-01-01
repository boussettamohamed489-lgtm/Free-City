# the whole country in one picture, its main roads, and the lists for the search box
import tile,json,numpy as np,pyarrow.parquet as pq,shapely,zlib,struct,os,math
from PIL import Image,ImageFilter
T=json.load(open('tiles.json')); xs=[t%4096 for t in T]; ys=[t//4096 for t in T]; x0,x1,y0,y1=min(xs),max(xs)+1,min(ys),max(ys)+1; q=16; W,H=(x1-x0)*q,(y1-y0)*q; h=np.full((H,W),-999.,'f4')
for t in T: y,x=divmod(t,4096); h[(y-y0)*q:(y-y0+1)*q,(x-x0)*q:(x-x0+1)*q]=np.load(f'el/{x}_{y}.npy')[:64:4,:64:4]
land=h>0; a=np.where(h<-900,0,h); gy,gx=np.gradient(a); s=np.clip(.72+(-gx*.8-gy*.6)/90,.35,1.25); lat=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(y0+np.arange(H)/q)/4096))))[:,None]; n=np.clip((lat-30.5)/4,0,1); C=lambda h_:np.array([(h_>>16)&255,(h_>>8)&255,h_&255])/255.
lo=C(0xc9a46c)*(1-n[...,None])+C(0x8fa862)*n[...,None]; c=lo*(1-np.clip(a/1600,0,1)[...,None])+C(0x9a6a44)*np.clip(a/1600,0,1)[...,None]; w=np.clip((a-2300)/700,0,1)[...,None]; c=(c*(1-w)+C(0xf2f4f8)*w)*s[...,None]; sea=C(0x14506a); c=np.where(land[...,None],c,sea); out=(h<-900); L_=land.copy(); west=np.cumsum(L_,1)==0; north=(np.cumsum(L_,0)==0)&(np.arange(W)[None]>W*.55)&(np.arange(H)[:,None]<H*.1); c=np.where((out&(west|north))[...,None],sea,np.where(out[...,None],C(0x2c3138),c))
Image.fromarray((np.clip(c,0,1)*255).astype('u1')).save('game/assets/map.webp',quality=86); print(W,H,os.path.getsize('game/assets/map.webp'))
# main roads, coarse
t=pq.read_table('segment.parquet',columns=['class','geometry']); k=t['class'].to_pylist(); m=np.array([x in('motorway','trunk','primary','secondary') for x in k]); g=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)[m]); k=[{'motorway':1,'trunk':2,'primary':3,'secondary':4}[x] for x in k if x in('motorway','trunk','primary','secondary')]
a=pq.read_table('area.parquet'); M=shapely.union_all([shapely.from_wkb(a['geometry'][i].as_py()) for i in range(len(a)) if a['country'][i].as_py() in('MA','EH') and a['subtype'][i].as_py()=='country']).simplify(.002); shapely.prepare(M); ok=shapely.intersects(M,g); g=g[ok]; k=np.array(k)[ok]; L=[];N=[];K=[]
for kk in(1,2,3,4):
    u=shapely.line_merge(shapely.multilinestrings(list(g[k==kk]))) ; u=tile.mg(u)
    for l in shapely.get_parts(u):
        l=shapely.simplify(l,60/3.4e7); p=np.round(shapely.get_coordinates(l)*(1<<22)).astype('i8')
        if len(p)>1: L.append(p);N.append(len(p));K.append(kk)
d=[];p0=np.zeros((1,2),'i8')
for p in L: d.append(np.diff(p,axis=0,prepend=p0)); p0=p[:1]
b=tile.vi([len(L)])+bytes(K)+tile.vi(N)+tile.vi(tile.zz(np.concatenate(d).ravel())); open('game/assets/roads.bin','wb').write(zlib.compress(b,9)); print('roads',len(L),os.path.getsize('game/assets/roads.bin'))
D=json.load(open('div.json')); D.sort(key=lambda x:-x[4]); hd=[x0/4096,y0/4096,x1/4096,y1/4096]; z=zlib.compress(json.dumps({'map':hd,'div':[[n,round(lo*1e5),round(la*1e5),t,p] for n,lo,la,t,p in D]},ensure_ascii=False,separators=(',',':')).encode(),9); open('game/assets/towns.bin','wb').write(z); print('towns',len(z))
# places and named streets, for finding an address
t=pq.read_table('places.parquet',columns=['names','geometry','basic_category']); xy=shapely.get_coordinates(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False))); ok=shapely.contains_xy(M,xy[:,0],xy[:,1]); nn=t['names'].to_pylist(); ct=t['basic_category'].to_pylist(); P=[(tile.nm(nn[i]),xy[i,0],xy[i,1],1) for i in np.where(ok)[0]]
t=pq.read_table('segment.parquet',columns=['names','bbox']); nn=t['names'].to_pylist(); bb=t['bbox'].to_pylist(); seen={}
for a,b in zip(nn,bb):
    if a and a.get('primary'):
        x,y=(b['xmin']+b['xmax'])/2,(b['ymin']+b['ymax'])/2; n=tile.nm(a); seen.setdefault((n,round(x*40),round(y*40)),(x,y))
S=[(n,x,y,0) for (n,_,_),(x,y) in seen.items() if n]; kk=shapely.contains_xy(M,[s[1] for s in S],[s[2] for s in S]); S=[s for s,o in zip(S,kk) if o]; A=[a for a in P+S if a[0]]; A.sort(key=lambda a:a[0]); txt='\n'.join(a[0].replace('\n',' ') for a in A).encode(); co=np.array([[round(a[1]*1e5),round(a[2]*1e5)] for a in A],'<i4'); ty=bytes(a[3] for a in A); raw=struct.pack('<II',len(A),len(txt))+txt+b' '*(-len(txt)%4)+co.tobytes()+ty; z=zlib.compress(raw,9); open('game/assets/names.bin','wb').write(z); print('names',len(P),len(S),len(z))
