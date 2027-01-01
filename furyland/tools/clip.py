import json,struct,numpy as np
b=open('assets/anim.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);B=h['bones'];print(B);print({k:(c['n'],round(c['d'],2)) for k,c in h['clips'].items()})
def eul(q):
    x,y,z,w=q; return np.degrees([2*np.arctan2(x,w),2*np.arctan2(y,w),2*np.arctan2(z,w)]).round()
for cn in ['Idle_Neutral','Run']:
    c=h['clips'][cn];Q=np.frombuffer(b,'<i2',c['n']*len(B)*4,4+n+c['q']).reshape(c['n'],len(B),4)/32767
    for i in range(0,c['n'],max(1,c['n']//8)): print(cn,i,[ (k,*eul(Q[i,B.index(k)]).astype(int)) for k in ['Hips','Spine','Chest','LegL','ShinL','FootL','LegR','ArmL','ForeL']])
