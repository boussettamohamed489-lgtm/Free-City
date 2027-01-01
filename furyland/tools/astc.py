# Packs the surface pictures for the phone's graphics chip.  astc.py <alb|nrm>
import sys,os,numpy as np; from PIL import Image; from concurrent.futures import ProcessPoolExecutor as E
from astc_encoder import *
B=5; D='tools/prev/hd/'; O='assets/hd/'
def one(a):
    w,l=a; im=np.asarray(Image.open(D+f'{w}{l}.png').convert('RGB')).astype(np.float32)/255; out=[]; cfg=ASTCConfig(ASTCProfile.LDR_SRGB if w=='alb' else ASTCProfile.LDR,B,B,quality=ASTCQualityPreset.MEDIUM if w=='alb' else ASTCQualityPreset.THOROUGH); cx=ASTCContext(cfg); s=im.shape[0]
    if w=='alb': im=np.where(im<=.04045,im/12.92,((im+.055)/1.055)**2.4)
    else: im=im*2-1
    while True:
        o=im
        if w=='alb': o=np.where(o<=.0031308,o*12.92,1.055*np.clip(o,1e-9,1)**(1/2.4)-.055)
        else: o=o/np.maximum(1e-5,np.linalg.norm(o,axis=2,keepdims=True))*.5+.5
        q=np.dstack([np.clip(o*255+.5,0,255).astype(np.uint8),np.full(o.shape[:2],255,np.uint8)]); i=ASTCImage(ASTCType.U8,s,s,1,q.tobytes()); out.append(cx.compress(i,ASTCSwizzle.from_str('RGBA')))
        if s==1: return out
        im=(im[::2,::2]+im[1::2,::2]+im[::2,1::2]+im[1::2,1::2])/4; s//=2
if __name__=='__main__':
    os.makedirs(O,exist_ok=True); w=sys.argv[1]; n=int(os.environ.get('N',18))
    with E(2) as e: R=list(e.map(one,[(w,l) for l in range(n)]))
    for name,lv in ((f'{w}2',[0]),(f'{w}1',[1]),(f'{w}0',range(2,12))):
        d=b''.join(R[l][k] for k in lv for l in range(n)); open(O+name+'.bin','wb').write(d); print(name,len(d)>>10,'KB')
