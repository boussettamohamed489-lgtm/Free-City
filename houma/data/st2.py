import pyarrow.parquet as pq,pyarrow.compute as pc,shapely,numpy as np,collections,pickle
a=pq.read_table('area.parquet'); S=a['subtype'].to_pylist();C=a['country'].to_pylist()
for i in range(len(S)):
    if S[i]=='country' and C[i] in('MA','MR','DZ','EH'): g=shapely.from_wkb(a['geometry'][i].as_py()); print(C[i],[round(x,2) for x in g.bounds],round(g.area,2))
R=[(a['names'][i].as_py() or {}).get('primary') for i in range(len(S)) if S[i]=='region' and C[i] in('MA','EH')]; print(R)
t=pq.read_table('building.parquet',columns=['height','num_floors','class','sources','bbox','facade_color']); b=t['bbox'].combine_chunks(); x=pc.struct_field(b,'xmin').to_numpy();y=pc.struct_field(b,'ymin').to_numpy(); 
h=t['height'].to_numpy(zero_copy_only=False).astype(float);f=t['num_floors'].to_numpy(zero_copy_only=False).astype(float)
src=np.array([s[0]['dataset'] for s in t['sources'].to_pylist()]); print(collections.Counter(src.tolist()))
for n,(la,lo,r) in {'casa':(33.573,-7.61,.06),'marrakech':(31.63,-7.99,.05),'fes':(34.05,-4.98,.04),'agadir':(30.42,-9.58,.04),'laayoune':(27.15,-13.2,.04),'zagora':(30.33,-5.84,.03),'tanger':(35.77,-5.81,.04),'dakhla':(23.7,-15.93,.04)}.items():
    m=(abs(x-lo)<r)&(abs(y-la)<r); print(n,m.sum(),'h',np.isfinite(h[m]).mean().round(3),'fl',np.isfinite(f[m]).mean().round(3),collections.Counter(src[m].tolist()),np.nanpercentile(h[m],[10,50,90,99]) if np.isfinite(h[m]).any() else '')
print('h all',np.isfinite(h).sum())
s=pq.read_table('segment.parquet',columns=['subtype','class']); print(collections.Counter(zip(s['subtype'].to_pylist(),s['class'].to_pylist())).most_common(25))
for q in('landuse','water','land'): u=pq.read_table(q+'.parquet',columns=['class']); print(q,collections.Counter(u['class'].to_pylist()).most_common(28))
