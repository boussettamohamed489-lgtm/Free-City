import numpy as np,glob,os,sys,concurrent.futures as X
from PIL import Image,ImageDraw,ImageFilter
import conv
Image.MAX_IMAGE_PIXELS=None
J='/home/user/Free-City/air-war/public/jets/';O='/home/user/Free-City/air-war/public/hd/'
class SD: # رسم بنفس الإحداثيات على لوحة مضاعفة
    def __init__(s,d): s.d=d
    def m(s,p): return [tuple(v*2 for v in q) for q in p] if isinstance(p[0],tuple) else [v*2 for v in p]
    def line(s,p,fill,width=1): s.d.line(s.m(p),fill=fill,width=max(2,int(width*1.5)))
    def polygon(s,p,fill=None): s.d.polygon(s.m(p),fill=fill)
    def rectangle(s,p,outline=None,fill=None,width=1): s.d.rectangle(s.m(p),outline=outline,fill=fill,width=max(1,int(width*1.5)))
    def ellipse(s,p,fill=None): s.d.ellipse(s.m(p),fill=fill)
def noise(R,n,z): return np.asarray(Image.fromarray(R.randint(0,255,(z,z)).astype('u1')).resize((n,n),Image.BICUBIC)).astype(np.float32)/255-.5
def work(f):
    b=os.path.basename(f);im=Image.open(f).convert('RGB');w,h=im.size;k=2 if w>=2048 else 4;N=w*k;M=h*k;R=np.random.RandomState(sum(map(ord,b)))
    if b.endswith('_skin.jpg'):
        id=b[:-9];oi,od,om=conv.Image.new,conv.ImageDraw.Draw,None
        im=big(id)
    else: im=im.resize((N,M),Image.LANCZOS).filter(ImageFilter.UnsharpMask(3,90,2))
    a=np.asarray(im).astype(np.float32);L=a.mean(2);bl=np.asarray(Image.fromarray(np.clip(L,0,255).astype('u1')).filter(ImageFilter.GaussianBlur(9))).astype(np.float32);hp=np.clip(L-bl,-40,40)
    n=max(N,M);g=np.zeros((n,n),np.float32)
    for z,q in ((64,.5),(256,.35),(1024,.3)): g+=noise(R,n,z)*q
    g=g[:M,:N];sc=Image.new('L',(N,M),0);d=ImageDraw.Draw(sc);riv=Image.new('L',(N,M),0);e=ImageDraw.Draw(riv)
    for i in range(int(900*N*M/4096**2)): # خدوش رفيعة باتجاه الهواء
        x,y=R.randint(0,N),R.randint(0,M);l=R.randint(20,190);d.line([(x,y),(x+l,y+R.randint(-9,10))],fill=int(R.randint(30,130)),width=1)
    for i in range(int(420*N*M/4096**2)): # صفوف براشيم
        x,y=R.randint(0,N),R.randint(0,M);v=R.rand()<.5;c=R.randint(12,46)
        for j in range(c): X0,Y0=(x,y+j*15) if v else (x+j*15,y);e.ellipse([X0,Y0,X0+4,Y0+4],fill=170)
    sc=np.asarray(sc).astype(np.float32)/255;rv=np.asarray(riv.filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)/255
    c=a+(g*13+sc*26-rv*30+R.normal(0,2.1,(M,N)).astype(np.float32))[...,None];Image.fromarray(np.clip(c,0,255).astype('u1')).save(O+b,quality=94,subsampling=0)
    H=hp*.055+rv*1.1-sc*.35+g*.5;gy,gx=np.gradient(H);nn=np.stack([-gx*1.5,gy*1.5,np.ones_like(gx)],2);nn/=np.linalg.norm(nn,axis=2,keepdims=True)
    Image.fromarray(((nn*.5+.5)*255).astype('u1')).save(O+b[:-4]+'_n.jpg',quality=93,subsampling=0)
    r=np.clip(.40+g*.34-sc*.2+(110-bl)/255*.18+rv*.12,.16,.9);z=np.stack([r*0+1,r,r*0+1],2);Image.fromarray((z*255).astype('u1')).resize((N//2,M//2),Image.LANCZOS).save(O+b[:-4]+'_r.jpg',quality=92)
    print(b,N,M,sum(os.path.getsize(O+b[:-4]+s)for s in('.jpg','_n.jpg','_r.jpg'))>>20,'MB',flush=True)
def big(id):
    import types
    src=open('conv.py').read();i=src.index('def skin(');j=src.index('def planar(');s=src[i:j].replace("im=Image.new('RGB',(N,N),base);d=ImageDraw.Draw(im,'RGBA')","im=Image.new('RGB',(N*2,N*2),base);d=SD(ImageDraw.Draw(im,'RGBA'))").replace("a=np.asarray(im).astype(float)","a=np.asarray(im).astype(np.float32);N*=2").replace("R.normal(0,1.6,(N,N,1))","0")
    ns=dict(np=np,Image=Image,ImageDraw=ImageDraw,ImageFilter=ImageFilter,SD=SD,PAINT=conv.PAINT);exec(s,ns);return ns['skin'](id,conv.C[id][0])
if __name__=='__main__':
    os.makedirs(O,exist_ok=True);T=[J+x+'.jpg' for x in 'f35_skin rafale_skin j20_skin j25_skin f16_f16 f22_x5 f15_livery.AF80-0007 su35_texture su57_Default mig29_Mig-29 a10_A-10-000 a10_A-10-000B f18_f18top f18_f18tail typhoon_gris typhoon_gris02 typhoon_gris03 typhoon_typhoon-2 rafale_texture'.split()]
    with X.ProcessPoolExecutor(3) as p:
        for f in [p.submit(work,t) for t in T]:
            try:f.result()
            except Exception as e:print('ERR',repr(e))
