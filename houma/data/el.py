import json,requests,io,numpy as np,os,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
os.makedirs('el',exist_ok=True); T=json.load(open('tiles.json')); S=requests.Session(); S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=40,max_retries=5)); C={}
def get(x,y):
    a=np.asarray(Image.open(io.BytesIO(S.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png',timeout=60).content)).convert('RGB')).astype('f4'); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def one(t):
    y,x=divmod(t,4096); p=f'el/{x}_{y}.raw.npy'
    if os.path.exists(p): return
    a=get(x,y); k=np.pad(a,2,mode='edge'); k=sum(np.roll(k,(i,j),(0,1)) for i in(-2,-1,0,1) for j in(-2,-1,0,1))/16; np.save(p,k[2:-2,2:-2][::4,::4].astype('f4'))
with ThreadPoolExecutor(40) as P: list(P.map(one,T))
L=lambda x,y:np.load(f'el/{x}_{y}.raw.npy') if os.path.exists(f'el/{x}_{y}.raw.npy') else None
for t in T:
    y,x=divmod(t,4096); a=L(x,y); h=np.zeros((65,65),'f4'); h[:64,:64]=a; r,d,rd=L(x+1,y),L(x,y+1),L(x+1,y+1); h[:64,64]=a[:,63] if r is None else r[:,0]; h[64,:64]=a[63] if d is None else d[0]; h[64,64]=a[63,63] if rd is None else rd[0,0]; np.save(f'el/{x}_{y}.npy',np.round(np.maximum(h,-60)*4 if 0 else np.maximum(h,-60)).astype('i2'))
print('el',len(T))
