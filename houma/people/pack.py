import gzip,json,struct,numpy as np
A='/tmp/claude-0/s/968159867301/scratchpad/dl/ara3d-data/package/assets/'
T={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2','Int16Array':'<i2','Int8Array':'i1','Int32Array':'<i4'}
def load(f):
    d=gzip.open(A+f).read(); n=struct.unpack('<I',d[4:8])[0]; h=json.loads(d[8:8+n]); o=8+n
    o=(o+3)//4*4 if (8+n)%4 else o
    r={}
    for a in h['arrays']: r[a['name']]=np.frombuffer(d,T[a['type']],a['length'],o+a['offset'])
    return h['meta'],r
