import pyarrow.parquet as pq,pyarrow.compute as pc,shapely,numpy as np,collections
a=pq.read_table('area.parquet'); 
for i,s in enumerate(a['subtype'].to_pylist()):
    if s in('country','dependency') : print(s,a['country'][i],a['names'][i].as_py()['primary'])
p=pq.read_table('division.parquet',columns=['subtype','country']); print(collections.Counter(zip(p['country'].to_pylist(),p['subtype'].to_pylist())).most_common(12))
