# pack.py in out [size] : npz + png -> raw meshes for the web and webp pictures
import sys,os,json,glob,numpy as np; from PIL import Image
i,o=sys.argv[1:3]; S=int(sys.argv[3]) if len(sys.argv)>3 else 1024; os.makedirs(o,exist_ok=True); H={}; buf=b''
for f in sorted(glob.glob(i+'/*.npz')):
    k=os.path.basename(f)[:-4]; d=np.load(f); p=d['p']; s=np.abs(p).max(); n=len(p); e={'n':n,'s':float(s),'info':[round(float(x),4) for x in d['info']],'i':len(d['i'])*3}
    lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); parts=[np.c_[np.round(p/s*32767),np.zeros(n)].astype('<i2'),np.c_[np.round(d['n']*127),np.zeros(n)].astype('i1'),np.round(np.clip(d['u'],0,1)*65535).astype('<u2'),np.c_[np.round(np.sqrt(np.clip(lin(d['c']),0,1))*255),np.full(n,255)].astype('u1'),np.c_[np.round(np.clip(d['o'],0,1)*255),np.full(n,255)].astype('u1'),d['i'].astype('<u4')]; e['o']=len(buf); buf+=b''.join(x.tobytes() for x in parts); H[k]=e
    for w,q in(('c',90),('n',90),('o',86)):
        g=f'{i}/{k}_{w}.png'
        if os.path.exists(g): im=Image.open(g).convert('RGB'); im=im.resize((S,S),Image.LANCZOS) if im.size[0]!=S else im; im.save(f'{o}/{k}_{w}.webp',quality=q,method=4)
open(o+'/raw.bin','wb').write(buf); json.dump(H,open(o+'/raw.json','w')); print(len(H),len(buf)>>10,'KB')
