# search index: towns, quarters and known places
import tile,pyarrow.parquet as pq,shapely,numpy as np,json,zlib,collections
a=pq.read_table('area.parquet'); M=shapely.union_all([shapely.from_wkb(a['geometry'][i].as_py()) for i in range(len(a)) if a['country'][i].as_py() in('MA','EH') and a['subtype'][i].as_py()=='country']).simplify(.002); shapely.prepare(M)
t=pq.read_table('division.parquet'); g=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); xy=shapely.get_coordinates(g); k=shapely.contains_xy(M,xy[:,0],xy[:,1]); L=[]
for i in np.where(k)[0]:
    n=tile.nm(t['names'][i].as_py()); s=t['subtype'][i].as_py()
    if n and s in('locality','macrohood','neighborhood','microhood','localadmin'): L.append([n,round(xy[i,0],5),round(xy[i,1],5),{'locality':1,'localadmin':1}.get(s,2),t['population'][i].as_py() or 0])
print(len(L),sum(1 for x in L if x[4]),sorted(L,key=lambda x:-x[4])[:40]); json.dump(L,open('div.json','w'),ensure_ascii=False)
