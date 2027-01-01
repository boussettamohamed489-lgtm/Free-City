# Facade pieces as height fields: colour + tint mask, normal + glass + roughness. One piece is 3.2 m wide and 3.15 m high.
import numpy as np; from PIL import Image,ImageDraw,ImageFont; from scipy.ndimage import gaussian_filter as G,zoom
R=1536; OUT=1024; W,Hh=3.2,3.15; yy,xx=np.mgrid[0:R,0:R]; X=(xx+.5)/R*W; Y=(R-yy-.5)/R*Hh; rng=np.random.default_rng(4)
def noise(s,o=4,k=0):
    r=np.random.default_rng(k); a=np.zeros((R,R))
    for i in range(o):
        n=max(2,int(s*2**i)); g=r.random((n,n)); g=np.pad(g,((0,1),(0,1)),mode='wrap'); u=np.linspace(0,n,R,endpoint=False); i0=u.astype(int); f=u-i0; f=f*f*(3-2*f); A=g[i0][:,i0]*(1-f)[None]+g[i0][:,i0+1]*f[None]; B=g[i0+1][:,i0]*(1-f)[None]+g[i0+1][:,i0+1]*f[None]; a+=(A*(1-f)[:,None]+B*f[:,None])*.5**(i+1)
    return a
H=lambda c:np.array([(c>>16)&255,(c>>8)&255,c&255])/255.
class M:
    def __init__(s,k,base='wall'):
        s.h=np.zeros((R,R)); s.c=np.ones((R,R,3)); s.t=np.ones((R,R)); s.g=np.zeros((R,R)); s.r=np.full((R,R),.9); n=noise(5,6,k); f=noise(90,3,k+9); s.c*=(.86+.2*n+.07*(f-.5))[...,None]; s.h+=f*.004+n*.004; s.k=k
        # rain marks running down
        st=np.repeat(G(np.random.default_rng(k+50).random(R),1.5)[None],R,0); s.c*=(1-.10*np.clip((st-.52)*6,0,1)*noise(4,3,k+2))[...,None]
    def put(s,m,c,h=None,r=.7,g=0,t=0,rel=False,var=.08):
        c=H(c) if isinstance(c,int) else c; v=1+var*(noise(30,3,s.k+7)-.5)*2; s.c=np.where(m[...,None],c*v[...,None],s.c); s.t=np.where(m,t,s.t); s.g=np.where(m,g,s.g); s.r=np.where(m,r,s.r)
        if h is not None: s.h=np.where(m,(s.h+h) if rel else h,s.h)
    def rect(s,x0,y0,x1,y1,c,h=None,**k): s.put((X>=x0)&(X<x1)&(Y>=y0)&(Y<y1),c,h,**k)
    def wall(s,x0,y0,x1,y1,h): m=(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1); s.h=np.where(m,h,s.h)
    def glass(s,x0,y0,x1,y1,h=-.14): 
        m=(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1); v=(Y-y0)/(y1-y0); c=H(0x1b2730)*(1-v[...,None])+H(0x6f8b9a)*v[...,None]; cu=(np.sin(X*26+np.sin(Y*2))*.5+.5)*.18; c=c+(cu*(v>.1))[...,None]*.5; s.put(m,c,h,r=.08,g=1,var=.02)
    def frame(s,x0,y0,x1,y1,w,c,h,**k):
        for a in((x0,y0,x1,y0+w),(x0,y1-w,x1,y1),(x0,y0,x0+w,y1),(x1-w,y0,x1,y1)): s.rect(*a,c,h,**k)
    def window(s,x0,y0,x1,y1,c=0xe9eaea,n=2):
        s.wall(x0,y0,x1,y1,-.16); s.glass(x0,y0,x1,y1,-.15); s.frame(x0,y0,x1,y1,.05,c,-.11,r=.4); w=(x1-x0)/n
        for i in range(1,n): s.rect(x0+w*i-.035,y0,x0+w*i+.035,y1,c,-.10,r=.4)
        s.rect(x0-.08,y0-.07,x1+.08,y0,0xd9d5cc,.06,r=.8) # sill
    def grille(s,x0,y0,x1,y1,c=0x1d1f22,h=.05,d=.13,deco=1):
        w=.011; m=(np.abs(((X-x0)/d+.5)%1-.5)*d<w)|(np.abs(Y-y0)<.016)|(np.abs(Y-y1)<.016)|(np.abs(Y-(y0+y1)/2)<.012)
        if deco: cx=((X-x0)%(2*d))-d; cy=Y-(y0+(y1-y0)*.75); m|=np.abs(np.hypot(cx,cy)-.085)<.009; cy=Y-(y0+(y1-y0)*.25); m|=np.abs(np.hypot(cx,cy)-.085)<.009
        s.put(m&(X>=x0)&(X<=x1)&(Y>=y0-.02)&(Y<=y1+.02),c,h,r=.45,var=.02)
    def done(s,ao=1.,sh=1.):
        px=W/R; h=s.h; a=np.ones((R,R))
        for sg,k in((6,.9),(18,.8),(50,.55)): a*=np.clip(1-k*np.clip(G(h,sg,mode=('nearest','wrap'))-h,0,.4)*3.0*ao,.25,1.05)
        # soft shade from the sky: what sticks out above darkens what lies under it
        sdw=np.zeros((R,R))
        for d in range(3,150,4): sdw=np.maximum(sdw,np.clip((np.roll(h,d,0)-h-d*px*.55)*9,0,1)*(yy>=d))
        a*=1-.42*G(sdw,2)*sh; n=G(h,.8); dx=(np.roll(n,-1,1)-np.roll(n,1,1))/(2*px); dy=(np.roll(n,1,0)-np.roll(n,-1,0))/(2*px); k=np.sqrt(dx*dx+dy*dy+1); dx,dy=np.clip(dx,-3,3),np.clip(dy,-3,3); k=np.sqrt(dx*dx+dy*dy+1); c=np.clip(s.c*a[...,None],0,1)
        sz=lambda q:np.asarray(Image.fromarray((np.clip(q,0,1)*255+.5).astype('u1')).resize((OUT,OUT),Image.LANCZOS)); return np.concatenate([sz(c),sz(s.t)[...,None]],2),np.stack([sz(-dx/k*.5+.5),sz(-dy/k*.5+.5),sz(s.g),sz(s.r)],2)
L=[]
def new(k): m=M(len(L)*3+1); L.append(m); return m
def slab(m,h=.035,y=3.03): m.rect(0,y,W,y+.1,0xf4f2ee,h,t=.8)
Z=lambda m,x0,y0,x1,y1,h,s=.14,cs=(0x1d5e8c,0xf2efe6,0x1f7a55,0xc98a2b,0x17324f): [m.put((X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)&(((((X/s).astype(int)*3+(Y/s).astype(int)*5)%7)%5)==i)&(np.maximum(np.abs((X/s)%1-.5),np.abs((Y/s)%1-.5))<.46),c,h,r=.18,var=.05) for i,c in enumerate(cs)]
a=new(0); slab(a)                                                             # 0 plain
a=new(1); slab(a); a.window(.85,1.0,2.35,2.35); a.wall(.85,2.0,2.35,2.35,-.05); a.rect(.85,1.95,2.35,2.35,0xe2e2de,-.05,r=.5); m=(X>.85)&(X<2.35)&(Y>1.95)&(Y<2.35); a.h=np.where(m,-.05+.012*np.abs(np.sin(Y*np.pi/.055)),a.h) # 1 rolling shutter half down
a=new(2); slab(a); a.window(.9,.95,2.3,2.3,0xf1f1ee); a.grille(.84,.9,2.36,2.36)     # 2 iron bars
a=new(3); slab(a,.1); a.window(.8,.12,2.4,2.3,0xdedfdf,3); a.rect(0,-.01,W,.14,0xe9e6df,.5,t=.7); a.grille(.25,.14,2.95,1.05,0x202327,.5,.11); a.rect(.2,1.03,3.0,1.1,0x202327,.52,r=.4) # 3 iron balcony
a=new(4); slab(a,.1); a.window(.8,.12,2.4,2.3,0xdedfdf,3); a.rect(.15,0,3.05,.95,0xffffff,.5,t=1,r=.9); a.rect(.1,.93,3.1,1.03,0xf0eee8,.55,t=.6) # 4 walled balcony
a=new(5); slab(a)
arch=lambda x0,x1,y0,ys,e=0:(X>=x0-e)&(X<x1+e)&(Y>=y0)&((Y<ys)|(np.hypot((X-(x0+x1)/2)/((x1-x0)/2+e),(Y-ys)/((x1-x0)/2*1.12+e))<1))
e=arch(1.0,2.2,.85,1.75,.2); Z(a,.7,.8,2.5,2.9,.02); q=~e&(X>.7)&(X<2.5)&(Y>.8)&(Y<2.9); b=M(77); a.c=np.where(q[...,None],b.c,a.c);a.t=np.where(q,1,a.t);a.h=np.where(q,b.h,a.h);a.r=np.where(q,.9,a.r); i=arch(1.0,2.2,.85,1.75); v=(Y-.85)/1.6; a.put(i,H(0x1b2730)*(1-v[...,None])+H(0x6f8b9a)*v[...,None],-.15,r=.08,g=1); a.put(i&~arch(1.06,2.14,.91,1.75)|i&(np.abs(X-1.6)<.03)|i&(np.abs(Y-1.75)<.03),0x5a3a20,-.1); a.grille(1.0,.9,2.2,1.72,0x1d1f22,.0,.15,0); a.rect(.92,.77,2.28,.85,0xd9d5cc,.07) # 5 arched
a=new(6); slab(a); a.window(1.0,.95,2.2,2.3,0xffffff); 
for x0 in(.42,2.2): a.rect(x0,.95,x0+.58,2.3,0x2f6f9f,.03,t=0,r=.6); m=(X>x0+.06)&(X<x0+.52)&(Y>1.02)&(Y<2.23); a.h=np.where(m,.02+.018*((Y/.06)%1),a.h); a.c=np.where(m[...,None],a.c*(.75+.35*((Y/.06)%1))[...,None],a.c) # 6 wooden shutters
a=new(7); slab(a); a.window(.45,1.5,1.05,2.2,0xe9eaea,1); a.rect(1.75,1.2,2.6,1.78,0xe8e8e4,.32,r=.5); a.put(np.abs(np.hypot(X-2.1,Y-1.49)-.13)<.13,0x3a3d40,.3); 
for r_ in(.06,.12,.18,.24): a.put(np.abs(np.hypot(X-2.1,Y-1.49)-r_)<.008,0xd0d0cc,.33)
a.rect(2.66,0,2.74,3.15,0xd8d4cc,.07,t=.5)                                          # 7 small window, AC, pipe
def sign(m,c): m.rect(.1,2.45,3.1,2.95,c,.14,r=.35)
a=new(8); a.wall(.3,0,2.9,2.4,-.1); a.rect(.3,0,2.9,2.4,0x7d99a8,-.08,r=.45); m=(X>.3)&(X<2.9)&(Y<2.4); a.h=np.where(m,-.08+.02*np.abs(np.sin(Y*np.pi/.09)),a.h); a.rect(1.45,.5,1.75,.56,0x22262a,-.04); slab(a) # 8 shop, shut
a=new(9); a.wall(.25,0,2.95,2.4,-.5); a.rect(.25,0,2.95,2.4,0x4a3a28,-.5); 
for i in range(5): a.rect(.3,.25+i*.42,2.9,.29+i*.42,0xd9c7a0,-.34)
r2=np.random.default_rng(8)
for i in range(5):
    x=.34
    while x<2.8: w=.08+r2.random()*.16; hh=.12+r2.random()*.2; a.rect(x,.29+i*.42,min(x+w,2.88),.29+i*.42+hh,np.array([r2.random()**.7,r2.random()*.8,r2.random()*.7])*.85+.1,-.36,g=.25); x+=w+.015
a.rect(.25,0,2.95,.5,0x8a8f92,-.05,r=.35); a.rect(.25,.5,2.95,.56,0xd8dadb,-.02); sign(a,0xc8322a)   # 9 open hanout
a=new(10); d=arch(1.05,2.15,0,1.75,.28); Z(a,.6,0,2.6,2.9,.03); q=~d&(X>.6)&(X<2.6)&(Y<2.9); b=M(78); a.c=np.where(q[...,None],b.c,a.c);a.t=np.where(q,1,a.t);a.h=np.where(q,b.h,a.h);a.r=np.where(q,.9,a.r); i=arch(1.05,2.15,0,1.75); a.put(i,0x6b3f1d,-.16,r=.55); g=(np.abs(((X/.16)%1)-.5)<.12)&(np.abs(((Y/.16)%1)-.5)<.12)&i; a.put(g,0xb58a3c,-.13,r=.3); a.put(i&(np.abs(X-1.6)<.012),0x2a180b,-.19); slab(a) # 10 riad door
a=new(11); a.wall(.35,0,2.85,2.35,-.08); a.rect(.35,0,2.85,2.35,0x5d6f62,-.06,r=.5); m=(X>.35)&(X<2.85)&(Y<2.35); p=np.maximum(np.abs(((X-.35)/.625)%1-.5),np.abs((Y/.587)%1-.5)); a.h=np.where(m,-.06+.03*(p<.4),a.h); a.c=np.where((m&(p>.44))[...,None],a.c*.7,a.c); slab(a) # 11 garage
a=new(12); a.h[:]=0; a.glass(0,0,W,Hh,0); a.g[:]=1
for x in(0,1.05,2.13,3.15): a.rect(x-.03,0,x+.05,Hh,0x8f979c,.05,r=.3)
a.rect(0,0,W,.55,0x53636e,.0,r=.2); a.rect(0,.53,W,.6,0x8f979c,.05,r=.3); a.rect(0,3.08,W,Hh,0x8f979c,.05,r=.3)  # 12 curtain wall
a=new(13); a.h=.03*np.abs(((X/.2)%1)*2-1); a.c*=.95; a.rect(0,0,W,.5,0xb9b4aa,.05,t=.4)                       # 13 sheet metal
a=new(14); n=noise(14,5,91); a.c*=(.8+.35*n)[...,None]; a.h=n*.05; a.wall(1.35,1.3,1.85,2.0,-.3); a.rect(1.35,1.3,1.85,2.0,0x2a1a10,-.3,g=.4); a.frame(1.3,1.25,1.9,2.05,.06,0x6b4523,-.02); 
for x in(1.47,1.6,1.73): a.rect(x-.015,1.3,x+.015,2.0,0x3c2716,-.1)
m=(Y>2.55)&(Y<2.95)&(np.abs(((X/.4)%1)-.5)*2+np.abs((Y-2.75)/.2)<1); a.h=np.where(m,a.h-.06,a.h); a.h=np.where((Y>2.98),.06,a.h)   # 14 rammed earth
a=new(15); a.wall(.1,0,3.1,2.4,-.12); a.glass(.1,.35,3.1,2.4,-.12); a.rect(.1,0,3.1,.35,0x5a3d26,-.06); a.frame(.1,0,3.1,2.4,.07,0x5a3d26,-.05,r=.4)
for x in(1.1,2.1): a.rect(x-.03,0,x+.03,2.4,0x5a3d26,-.05,r=.4)
sign(a,0x1e6b46)                                                                       # 15 cafe front
if __name__=='__main__':
    O=[m.done() for m in L]; im=np.zeros((OUT*4,OUT*4,4),'u1'); nm=im.copy()
    for i,(c,n) in enumerate(O): y,x=divmod(i,4); im[y*OUT:(y+1)*OUT,x*OUT:(x+1)*OUT]=c; nm[y*OUT:(y+1)*OUT,x*OUT:(x+1)*OUT]=n
    Image.fromarray(im).save('../game/assets/fac_c.webp',quality=95,exact=True,method=4); Image.fromarray(nm).save('../game/assets/fac_n.webp',quality=95,exact=True,method=4)
    v=im[...,:3]/255.*(im[...,3:]/255.*(H(0xe8cfa8)-1)+1); Image.fromarray((v*255).astype('u1')).save('fac.jpg')
