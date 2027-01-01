import sys,time,re,requests,pyarrow as pa,pyarrow.parquet as pq,threading,io
from concurrent.futures import ThreadPoolExecutor
H='https://overturemaps-us-west-2.s3.amazonaws.com/'; REL='release/2026-12-16.0/'; t0=time.time(); S=requests.Session(); a=requests.adapters.HTTPAdapter(pool_maxsize=32,max_retries=5); S.mount('https://',a)
X0,X1,Y0,Y1=-17.2,-.9,20.7,36.0
Q={'places':('theme=places/type=place/',['id','names','basic_category','taxonomy','confidence','geometry','bbox']),'division':('theme=divisions/type=division/',['id','names','subtype','country','population','geometry','bbox']),'area':('theme=divisions/type=division_area/',['id','names','subtype','country','geometry','bbox']),'segment':('theme=transportation/type=segment/',['id','names','subtype','class','road_flags','access_restrictions','geometry','bbox']),'building':('theme=buildings/type=building/',['id','names','height','num_floors','class','subtype','facade_color','roof_shape','sources','geometry','bbox']),'water':('theme=base/type=water/',['id','names','subtype','class','geometry','bbox']),'landuse':('theme=base/type=land_use/',['id','names','subtype','class','geometry','bbox']),'land':('theme=base/type=land/',['id','names','subtype','class','geometry','bbox'])}
class F(io.RawIOBase):
    def __init__(s,u,n): s.u=u;s.n=n;s.p=0
    def readable(s):return True
    def seekable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def read(s,k=-1):
        if k<0:k=s.n-s.p
        if k==0:return b''
        for i in range(6):
            try:
                r=S.get(s.u,headers={'Range':f'bytes={s.p}-{s.p+k-1}'},timeout=90); r.raise_for_status(); s.p+=len(r.content); return r.content
            except Exception as e: time.sleep(2*i+1); err=e
        raise err
def ls(p):
    o=[];tok=''
    while 1:
        x=S.get(H+'?list-type=2&prefix='+REL+p+(('&continuation-token='+requests.utils.quote(tok)) if tok else '')).text; o+=[(k,int(n)) for k,n in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',x)]; m=re.search(r'<NextContinuationToken>([^<]*)',x)
        if not m:return o
        tok=m[1]
def groups(kn):
    f=pq.ParquetFile(F(H+kn[0],kn[1])); m=f.metadata; ix={m.schema.column(i).path:i for i in range(m.num_columns)}; L=[]
    for g in range(m.num_row_groups):
        q=lambda c:m.row_group(g).column(ix['bbox.'+c]).statistics
        if q('xmin').min<X1 and q('xmax').max>X0 and q('ymin').min<Y1 and q('ymax').max>Y0: L.append((kn,g,m))
    return L
for k in sys.argv[1:]:
    p,cols=Q[k]; E=ThreadPoolExecutor(16); G=[g for l in E.map(groups,ls(p)) for g in l]; print(k,'groups',len(G),round(time.time()-t0),flush=True); w=None;n=0
    def rd(x):
        (key,sz),g,m=x; t=pq.ParquetFile(F(H+key,sz),metadata=m).read_row_group(g,columns=cols,use_threads=False); b=t['bbox'].combine_chunks(); import pyarrow.compute as pc; f=lambda c:pc.struct_field(b,c)
        return t.filter(pc.and_(pc.and_(pc.less(f('xmin'),X1),pc.greater(f('xmax'),X0)),pc.and_(pc.less(f('ymin'),Y1),pc.greater(f('ymax'),Y0))))
    E2=ThreadPoolExecutor(8)
    for a in range(0,len(G),16):
        for t in E2.map(rd,G[a:a+16]):
            if w is None:w=pq.ParquetWriter(k+'.parquet',t.schema,compression='zstd')
            w.write_table(t.cast(w.schema)); n+=len(t)
    if w:w.close()
    print(k,'rows',n,round(time.time()-t0),'s',flush=True)
