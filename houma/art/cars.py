# Cars seen on Moroccan roads: a smooth shell over drawn sheets (side, top, front, back). Own shapes and own badge.
import numpy as np,json,struct,sys,os; from PIL import Image,ImageDraw,ImageFont,ImageFilter; from scipy.ndimage import gaussian_filter as G,gaussian_filter1d as G1
SS=2; PX=230 # pixels a metre
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
CARS={
'sedan':dict(L=4.36,W=1.76,y0=.2,belt=.93,top=[(2.18,.6),(2.12,.74),(1.9,.83),(1.12,.98),(.3,1.44),(-.3,1.52),(-.95,1.47),(-1.62,1.1),(-2.08,1.06),(-2.18,.8)],wh=[1.36,-1.27],r=.31,doors=[1.02,.02,-.93],glass=[(.98,.97),(.3,1.4),(-.9,1.42),(-1.34,1.05),(-1.3,.95)],ws=(1.06,.34),rs=(-1.0,-1.56),lamp=1),
'hatch':dict(L=4.02,W=1.73,y0=.2,belt=.95,top=[(2.01,.6),(1.95,.75),(1.72,.86),(1.02,1.0),(.28,1.46),(-.3,1.53),(-1.35,1.47),(-1.82,1.12),(-1.96,.98),(-2.01,.72)],wh=[1.27,-1.25],r=.31,doors=[.95,.0,-.9],glass=[(.93,.99),(.28,1.42),(-1.25,1.42),(-1.5,1.1),(-1.46,1.0)],ws=(.98,.33),rs=(-1.42,-1.8),lamp=2),
'suv':dict(L=4.34,W=1.84,y0=.28,belt=1.06,top=[(2.17,.72),(2.12,.92),(1.9,1.03),(1.12,1.12),(.42,1.58),(-.2,1.66),(-1.5,1.6),(-1.95,1.2),(-2.1,1.08),(-2.17,.8)],wh=[1.34,-1.32],r=.37,doors=[1.02,.04,-.9],glass=[(1.0,1.11),(.42,1.54),(-1.3,1.55),(-1.7,1.25),(-1.62,1.13)],ws=(1.08,.47),rs=(-1.58,-1.93),lamp=3,clad=1,rack=1),
'van':dict(L=4.28,W=1.82,y0=.22,belt=1.02,top=[(2.14,.66),(2.08,.84),(1.9,.96),(1.36,1.1),(.72,1.68),(.2,1.81),(-1.7,1.81),(-2.0,1.7),(-2.1,1.1),(-2.14,.7)],wh=[1.32,-1.36],r=.32,doors=[1.15,.1,-1.02],glass=[(1.22,1.07),(.72,1.58),(-1.85,1.62),(-1.88,1.07)],ws=(1.3,.76),rs=(-2.06,-2.1),lamp=2),
'taxi':dict(L=4.72,W=1.79,y0=.2,belt=.9,top=[(2.36,.56),(2.33,.8),(2.2,.86),(1.1,.95),(.5,1.38),(.1,1.44),(-.85,1.42),(-1.45,1.0),(-2.28,.93),(-2.36,.7)],wh=[1.44,-1.33],r=.33,doors=[1.02,.02,-.94],glass=[(.98,.94),(.5,1.34),(-.84,1.36),(-1.2,1.0),(-1.17,.93)],ws=(1.06,.54),rs=(-.9,-1.4),lamp=4,chrome=1),
'lux':dict(L=4.82,W=1.86,y0=.18,belt=.94,top=[(2.41,.58),(2.33,.76),(2.0,.87),(1.1,.99),(.15,1.42),(-.35,1.46),(-1.05,1.4),(-1.85,1.1),(-2.32,1.04),(-2.41,.78)],wh=[1.48,-1.42],r=.35,doors=[1.02,.0,-.98],glass=[(.98,.97),(.15,1.37),(-1.0,1.36),(-1.55,1.05),(-1.5,.97)],ws=(1.05,.2),rs=(-1.1,-1.8),lamp=5,chrome=1),
'mini':dict(L=3.62,W=1.62,y0=.2,belt=.96,top=[(1.81,.62),(1.76,.78),(1.55,.9),(1.02,1.03),(.42,1.46),(-.2,1.52),(-1.3,1.46),(-1.66,1.1),(-1.78,.98),(-1.81,.74)],wh=[1.17,-1.14],r=.29,doors=[.93,-.12,-.95],glass=[(.94,1.02),(.42,1.41),(-1.15,1.41),(-1.36,1.1),(-1.32,1.02)],ws=(1.0,.46),rs=(-1.34,-1.64),lamp=2),
'old':dict(L=3.68,W=1.5,y0=.24,belt=.95,top=[(1.84,.6),(1.82,.86),(1.7,.94),(.86,1.02),(.5,1.45),(.2,1.52),(-1.45,1.5),(-1.74,1.3),(-1.82,.9),(-1.84,.7)],wh=[1.22,-1.2],r=.3,doors=[.84,.0,-.82],glass=[(.8,.99),(.48,1.42),(-1.5,1.42),(-1.62,1.0)],ws=(.84,.52),rs=(-1.5,-1.76),lamp=4,chrome=1),
'pickup':dict(L=5.2,W=1.84,y0=.36,belt=1.1,top=[(2.6,.78),(2.56,1.0),(2.36,1.1),(1.42,1.18),(.82,1.68),(.4,1.75),(-.42,1.72),(-.66,1.2),(-.72,1.14),(-2.52,1.12),(-2.6,.9)],wh=[1.66,-1.5],r=.39,doors=[1.3,.42,-.6],glass=[(1.28,1.16),(.82,1.62),(-.4,1.62),(-.5,1.16)],ws=(1.38,.86),rs=(-.46,-.64),lamp=3,clad=1,open=1),
'fourgon':dict(L=5.5,W=2.0,y0=.3,belt=1.24,top=[(2.75,.74),(2.7,1.02),(2.5,1.16),(1.96,1.3),(1.3,2.16),(.9,2.32),(-2.5,2.32),(-2.68,2.2),(-2.74,1.2),(-2.75,.8)],wh=[1.82,-1.66],r=.35,doors=[1.72,.66,-.55],glass=[(1.72,1.3),(1.24,2.02),(.72,2.02),(.72,1.3)],ws=(1.9,1.34),rs=(-2.68,-2.72),lamp=2),
'bus':dict(L=11.6,W=2.5,y0=.34,belt=1.2,top=[(5.8,1.0),(5.77,2.3),(5.6,2.86),(5.2,3.0),(-5.5,3.0),(-5.74,2.86),(-5.8,1.0)],wh=[3.05,-2.75],r=.48,doors=[],glass=[(5.5,1.3),(5.45,2.5),(-5.45,2.5),(-5.45,1.3)],ws=None,rs=None,lamp=6,box=1,ppx=100),
'truck':dict(L=6.1,W=2.05,y0=.5,belt=1.35,top=[(3.05,.9),(3.02,1.3),(2.75,2.05),(2.5,2.26),(1.35,2.26),(1.28,2.2),(1.2,1.0),(1.1,.95),(-2.95,.95),(-3.05,.8)],wh=[2.1,-1.8],r=.42,doors=[2.75,1.45],glass=[(2.72,1.42),(2.5,2.05),(1.55,2.05),(1.55,1.42)],ws=(2.98,2.6),rs=None,lamp=6,box=1,bed=1,ppx=140)}
def sheet(w,h,px): return [Image.new('RGBA',(int(w*px*SS),int(h*px*SS)),c) for c in((255,255,255,255),(77,0,0,255))]+[Image.new('L',(int(w*px*SS),int(h*px*SS)),128)]
class D:
    """a: colour + tint; m: roughness, metal, glow (lamps 1 front 2 rear), hole; h height"""
    def __init__(s,x0,x1,H,px,flip=1): s.x0,s.px,s.H,s.w,s.flip=x0,px*SS,H,abs(x1-x0),flip; s.a,s.m,s.h=sheet(s.w,H,px); s.da,s.dm,s.dh=[ImageDraw.Draw(i) for i in(s.a,s.m,s.h)]
    def P(s,pts): return [((x-s.x0)*s.flip*s.px,(s.H-y)*s.px) for x,y in pts]
    def poly(s,pts,c,t=0,r=.5,me=0,g=0,h=None): q=s.P(pts); s.da.polygon(q,fill=(*c,int(t*255))); s.dm.polygon(q,fill=(int(r*255),int(me*255),int(g*255),255)); h is not None and s.dh.polygon(q,fill=h)
    def line(s,pts,w=.009,c=(62,62,66),h=60,t=1): q=s.P(pts); s.da.line(q,fill=(*c,int(t*255)),width=max(1,int(w*s.px)),joint='curve'); s.dh.line(q,fill=h,width=max(2,int(w*1.5*s.px)),joint='curve')
    def circ(s,x,y,rad,c,hole=0,**k):
        X,Y=s.P([(x,y)])[0]; R=rad*s.px; b=[X-R,Y-R,X+R,Y+R]
        if hole: s.dm.ellipse(b,fill=(0,0,0,0)); return
        s.da.ellipse(b,fill=(*c,int(k.get('t',0)*255))); s.dm.ellipse(b,fill=(int(k.get('r',.3)*255),int(k.get('me',0)*255),int(k.get('g',0)*255),255))
    def rect(s,x0,y0,x1,y1,c,**k): s.poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],c,**k)
    def done(s):
        z=(s.a.width//SS,s.a.height//SS); o=lambda i:np.asarray(i.resize(z,Image.BOX)) if i.mode=="L" else np.stack([np.asarray(b.resize(z,Image.BOX)) for b in i.split()],-1); return [o(i) for i in(s.a,s.m,s.h)]
BK=(20,21,23);GLS=(16,21,25);CH=(205,210,214)
def rnd(pts,r=.05,n=5):
    o=[]; P=[np.array(p) for p in pts]
    for i,p in enumerate(P):
        a,b=P[i-1]-p,P[(i+1)%len(P)]-p; la,lb=np.linalg.norm(a),np.linalg.norm(b); q=min(r,la*.45,lb*.45); A,B=p+a/la*q,p+b/lb*q
        for t in np.linspace(0,1,n): o.append(tuple((1-t)**2*A+2*t*(1-t)*p+t*t*B))
    return o
def build(k):
    c=CARS[k]; L,W,y0,belt,r=c['L'],c['W'],c['y0'],c['belt'],c['r']; f=L/2; w=W/2; T=np.array(c['top'])[::-1]; zs=np.linspace(-f,f,121); tp=np.interp(zs,T[:,0],T[:,1]); tp=G1(tp,1.1 if c.get('box') else 1.5,mode='nearest'); H=max(tp)+.12; top=lambda z:np.interp(z,zs,tp); px=c.get('ppx',PX)
    plan=lambda z:w*(1-(.1 if c.get('box') else .13)*np.clip((np.abs(z)-f+(.25 if c.get('box') else .62))/(.25 if c.get('box') else .62),0,1)**2.2)
    roof=max(tp); tum=.04 if c.get('box') else .24
    def sect(z,n=13):
        t=top(z); W_=plan(z); o=[(0,y0+.02),(W_*.86,y0+.02)]; ys=np.concatenate([np.linspace(y0+.05,min(belt,t-.05),6),np.linspace(belt,t,7)[1:]]) if t>belt+.09 else np.linspace(y0+.05,t-.02,12); R=.07
        for y in ys:
            q=1-.07*max(0,(y0+.35-y)/.35)**2 - .035*max(0,(y-(y0+.5))/(belt-y0-.3))**2; 
            if y>belt: q=(1-.035)*(1-tum*((y-belt)/(roof-belt))**1.12)
            d=max(0,y-(t-R)); q=q*W_-(R-np.sqrt(max(0,R*R-d*d))); o.append((q,y))
        xe=o[-1][0]; cr=.035*(W_/w)
        for a in(.8,.45,0): o.append((xe*a,t+cr*(1-a*a)))
        return o
    zz=np.unique(np.concatenate([np.linspace(-f,-f+.3,7),np.linspace(-f+.3,f-.3,46),np.linspace(f-.3,f,7)])); S=[sect(z) for z in zz]; m=len(S[0]); P=np.array([[(x,y,z) for x,y in s] for z,s in zip(zz,S)]); P=np.concatenate([P,P[:,::-1][:,1:-1]*np.array([-1,1,1])],1); m=P.shape[1]; V=P.reshape(-1,3); I=[]
    for i in range(len(zz)-1):
        for j in range(m): a=i*m+j;b=i*m+(j+1)%m; I+=[[a,b,a+m],[b,b+m,a+m]]
    for i,s in((0,1),(len(zz)-1,-1)): # closed ends, slightly domed
        o=i*m; h=m//2
        for j in range(1,h): 
            a,b,c1,d=o+j,o+j+1,o+(m-j)%m,o+(m-j-1)%m
            q=[[a,c1,b],[b,c1,d]] if b!=d else [[a,c1,b]]; I+=q if s>0 else [x[::-1] for x in q]
    I=np.array(I); n=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]); ok=np.linalg.norm(n,axis=1)>1e-9; I,n=I[ok],n[ok]
    if (n*(V[I].mean(1)-np.array([0,belt*.8,0]))).sum()<0: I=I[:,::-1]; n=-n
    vn=np.zeros_like(V); [np.add.at(vn,I[:,q],n) for q in range(3)]; vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9; n/=np.linalg.norm(n,axis=1,keepdims=True)
    cl=np.where(np.abs(n[:,0])>.6,0,np.where(n[:,1]>.45,1,np.where(n[:,1]<-.6,4,np.where(n[:,2]>0,2,3)))); endf=np.abs(V[I][:,:,2].mean(1))>f-1e-4; cl=np.where(endf,np.where(n[:,2]>0,2,3),cl)
    # ---- sheets
    sd=D(f,-f,H,px,-1); tpS=D(f,-f,W,px,-1); fr=D(-w,w,H,px); bk=D(w,-w,H,px,-1); W_=(255,255,255)
    for q,(a,b) in((sd,(-f,f)),(fr,(-w,w)),(bk,(-w,w)),(tpS,(-f,f))): q.rect(a-.1,-.1,b+.1,H+.2,W_,t=1,r=.28,me=.25)
    for q,(a,b) in((sd,(-f,f)),(fr,(-w,w)),(bk,(-w,w))): q.rect(a,0,b,y0+(.16 if c.get('clad') else .07),BK,r=.75)
    for z in c['wh']:
        if c.get('clad'): sd.circ(z,r,r+.13,BK,r=.8)
        else: sd.circ(z,r,r+.075,(235,235,235),t=1,r=.3)
        sd.circ(z,r,r+.05,0,hole=1)
    g=c['glass']
    if c.get('box') and not c.get('bed'):
        sd.poly(rnd([(5.62,1.24),(5.58,2.62),(-5.5,2.62),(-5.5,1.24)],.12),BK,r=.15); 
        for i in range(8): z=5.35-i*1.34; sd.poly(rnd([(z,1.3),(z,2.52),(z-1.26,2.52),(z-1.26,1.3)],.08),GLS,r=.05,me=.3)
        for z in(5.3,.5): sd.rect(z,.45,z-1.25,2.5,BK,r=.2); sd.rect(z-.06,.55,z-.6,2.42,(28,36,42),r=.05,me=.3); sd.rect(z-.66,.55,z-1.19,2.42,(28,36,42),r=.05,me=.3)
        sd.rect(f,.62,-f,.8,(200,30,34),r=.4)
    else:
        sd.poly(rnd(g,.07),BK,r=.25)
        C=np.mean(g,0); ins=[tuple(C+(np.array(p)-C)*np.array([.965,.9])) for p in g]; sd.poly(rnd(ins,.06),GLS,r=.05,me=.35)
        for z in c['doors'][1:]: 
            if k!='truck': sd.rect(z+.035,belt-.02,z-.035,H,BK,r=.3)
        if c.get('chrome'): q=rnd(g,.07); sd.line(q+[q[0]],.014,CH,150,0)
        if k!='truck' and len(g)>4: z=c['doors'][2]-.16; sd.line([(z,belt),(z,roof-.1)],.018,BK,110,0)
        ds=c['doors']
        for i in range(len(ds)-1):
            a,b=ds[i],ds[i+1]; e=(c['wh'][1]+r+.1) if i==len(ds)-2 and k!='truck' else b; sd.line([(a,belt),(a+.03,y0+.45),(a-.02,y0+.14),(max(b,e),y0+.14),(max(b,e),y0+.3),(b,y0+.62),(b,belt)]); hz=b+.13; sd.poly(rnd([(hz+.09,belt-.16),(hz+.09,belt-.125),(hz-.07,belt-.125),(hz-.07,belt-.16)],.015),CH if c.get('chrome') else W_,t=0 if c.get('chrome') else 1,r=.25,me=.6 if c.get('chrome') else .2,h=170)
        sd.line([(f-.5,belt-.1),(0,belt-.075),(-f+.35,belt-.06)],.012,(225,225,225),105,t=1); sd.line([(.9,y0+.26),(-.75,y0+.28)],.014,(215,215,215),95,t=1)
        if c.get('clad') or k in('van','hatch','taxi'): sd.rect(f-.75,y0+.3,-f+.7,y0+.345,BK if k!='taxi' else CH,r=.6,h=160)
        for z in c['wh']: sd.circ(z,r,r+.05,0,hole=1)
        if k=='truck': sd.rect(1.2,.0,-f,.62,BK,r=.8); sd.rect(1.18,.95,1.3,2.3,BK,r=.6); [sd.circ(z,r,r+.05,0,hole=1) for z in c['wh']]
        else: sd.line([(f-.45,top(f-.45)-.02),(f-.5,y0+.33),(f-.62,y0+.3)],.007); sd.line([(-f+.42,top(-f+.42)-.05),(-f+.44,y0+.36),(-f+.62,y0+.3)],.007); sd.circ(c['wh'][1]+.02,belt-.1,.075,(244,244,244),t=1,r=.3)
    # lamps that wrap round the corners
    ty=c['lamp']; yl={1:(.62,.8),2:(.63,.84),3:(.74,.93),4:(.6,.77),5:(.64,.78),6:(.72,.94)}[ty]; RL=(196,20,22); xo=w
    hl=lambda q,pts,c1=(226,232,236): (q.poly(rnd(pts,.03),BK,r=.2),q.poly(rnd([tuple(np.mean(pts,0)+(np.array(p)-np.mean(pts,0))*.9) for p in pts],.03),c1,r=.06,me=.5,g=.5,h=150))
    if ty==4:
        for s in(-1,1): fr.rect(s*.42,yl[0],s*w,yl[1],(60,62,64),r=.3); [fr.circ(s*x,sum(yl)/2,.075,(236,240,242),r=.05,me=.4,g=.5) for x in(.5,.68)]; fr.rect(s*.78,yl[0]+.01,s*w,yl[1]-.01,(232,130,40),r=.15,g=.0)
        sd.rect(f+.1,yl[0],f-.3,yl[1],(232,130,40),r=.15)
    else:
        for s in(-1,1): a=.38 if ty!=5 else .42; hl(fr,[(s*w*1.05,yl[1]+.02),(s*w*1.05,yl[0]+.03),(s*w*(a+.12),yl[0]),(s*w*a,yl[1]-.06 if ty!=6 else yl[1])]); fr.circ(s*w*.66,sum(yl)/2-.005,.06,(246,250,252),r=.03,me=.3,g=.5); fr.circ(s*w*.66,sum(yl)/2-.005,.035,(150,165,176),r=.03,me=.8,g=.5)
        hl(sd,[(f+.06,yl[1]),(f+.06,yl[0]+.02),(f-.26,yl[0]+.09),(f-.46,yl[1]+.045),(f-.2,yl[1]+.03)])
    gy=(yl[0]-.01,yl[1]-.03); gw=w*(.36 if ty!=6 else .5); fr.poly(rnd([(-gw,gy[0]),(gw,gy[0]),(gw,gy[1]),(-gw,gy[1])],.04),BK,r=.5,h=90)
    if ty==4: fr.poly(rnd([(-.3,.52),(.3,.52),(.33,.84),(-.33,.84)],.03),CH,r=.15,me=.9,h=160); fr.rect(-.27,.55,.27,.8,BK,r=.5); [fr.line([(-.27,.57+i*.045),(.27,.57+i*.045)],.007,CH,170,0) for i in range(6)]; fr.line([(0,.55),(0,.8)],.01,CH,170,0)
    else:
        for i in range(3): yy=gy[0]+(i+.7)*(gy[1]-gy[0])/3.4; fr.line([(-gw*.95,yy),(gw*.95,yy)],.014,CH if c.get('chrome') or ty==3 else (90,94,98),170,0)
    fr.circ(0,np.mean(gy)+.01,.062,CH,r=.15,me=.9); fr.circ(0,np.mean(gy)+.01,.05,BK,r=.3); fr.poly([(0,np.mean(gy)+.05),(.032,np.mean(gy)-.025),(-.032,np.mean(gy)-.025)],CH,r=.15,me=.9)
    lo=y0+.07; fr.poly(rnd([(-w*.72,lo+.03),(w*.72,lo+.03),(w*.64,lo+.16),(-w*.64,lo+.16)],.03),BK,r=.7,h=90)
    if ty!=6:
        for s in(-1,1): fr.circ(s*w*.8,lo+.11,.05,(210,216,220),r=.1,me=.4)
    def plate(q,y):
        q.poly(rnd([(-.27,y-.06),(.27,y-.06),(.27,y+.06),(-.27,y+.06)],.012),(246,246,242),r=.35,h=160); X,Y=q.P([(0,y)])[0]; fo=F(int(.085*q.px)); fa=ImageFont.truetype(AF,int(.095*q.px)); q.da.text((X-.245*q.px,Y),'48217',font=fo,fill=(10,10,14,0),anchor='lm'); q.da.text((X+.115*q.px,Y),'أ',font=fa,fill=(10,10,14,0),anchor='mm'); q.da.text((X+.2*q.px,Y),'6',font=fo,fill=(10,10,14,0),anchor='mm'); q.line([(.065*1,y-.05),(.065*1,y+.05)],.006,(20,20,22),60,0); q.line([(.155,y-.05),(.155,y+.05)],.006,(20,20,22),60,0)
    plate(fr,lo+.22 if ty!=6 else .6); 
    # back
    yb=yl[1]+.02 if k not in('van','suv','fourgon') else yl[1]+.12; tall=k in('van','suv','hatch','mini','fourgon')
    for s in(-1,1):
        q=[(s*w*1.05,yb+.1+(.14 if tall else 0)),(s*w*1.05,yb-.13),(s*w*(.6 if not tall else .72),yb-.1),(s*w*(.55 if not tall else .76),yb+.07+(.15 if tall else 0))]
        bk.poly(rnd(q,.03),RL,r=.12,me=.1,g=1,h=155); a=np.mean(q,0); bk.poly(rnd([tuple(a+(np.array(p)-a)*np.array([.8,.28])-np.array([0,.02])) for p in q],.01),(232,226,220),r=.1,g=.0)
    sd.poly(rnd([(-f-.05,yb+.1+(.14 if tall else 0)),(-f-.05,yb-.13),(-f+.2,yb-.1),(-f+.26,yb+.08+(.1 if tall else 0))],.03),RL,r=.12,g=1,h=150)
    if k=='bus': bk.poly(rnd([(-1.0,1.5),(1.0,1.5),(1.0,2.6),(-1.0,2.6)],.1),GLS,r=.05,me=.3); fr.poly(rnd([(-1.17,1.05),(1.17,1.05),(1.14,2.52),(-1.14,2.52)],.1),GLS,r=.05,me=.3); fr.rect(-.95,2.58,.95,2.84,BK,r=.3); X,Y=fr.P([(0,2.71)])[0]; fr.da.text((X,Y),'10  وسط المدينة',font=ImageFont.truetype(AF,int(.17*fr.px)),fill=(255,170,40,0),anchor='mm'); fr.line([(0,1.05),(0,2.5)],.02,BK,60,0)
    elif k in('van','fourgon'): bk.poly(rnd([(-w*.8,belt+.08),(w*.8,belt+.08),(w*.72,roof-.19),(-w*.72,roof-.19)],.06),BK,r=.2); [bk.poly(rnd([(s*.03,belt+.11),(s*w*.76,belt+.11),(s*w*.69,roof-.22),(s*.03,roof-.22)],.05),GLS,r=.05,me=.35) for s in(-1,1)]; bk.line([(0,.45),(0,1.7)],.01)
    bk.line([(-w*.6,yb-.14),(-w*.58,lo+.25),(w*.58,lo+.25),(w*.6,yb-.14)],.008) if k not in('bus','truck') else None; plate(bk,yb-.05 if not tall else yb-.2); bk.rect(-w,y0,w,y0+.13,BK,r=.7); bk.circ(0,yb+.09 if not tall else yb+.02,.05,CH,r=.15,me=.9)
    NM={'sedan':'RIF','hatch':'SOUSS','suv':'TOUBKAL','van':'OURIKA','taxi':'CASA 240','lux':'ANFA','mini':'BAHJA','old':'DERB 4','pickup':'SAHARA','fourgon':'GHARB','truck':'ATLAS','bus':'ATLAS'}[k]; yy=(yb-.0 if not tall else yb+.0); X_,Y_=bk.P([(w*.42 if not tall else w*.38,yy+.09)])[0]; bk.da.text((X_,Y_),NM,font=F(int(.062*bk.px)),fill=(150,154,158,0),anchor='mm'); X_,Y_=bk.P([(-w*.42 if not tall else -w*.38,yy+.09)])[0]; bk.da.text((X_,Y_),'ATLAS',font=F(int(.05*bk.px)),fill=(150,154,158,0),anchor='mm')
    if c.get('chrome'): fr.rect(-w,lo+.14,w,lo+.18,CH,r=.15,me=.9,h=170); bk.rect(-w,lo+.14,w,lo+.18,CH,r=.15,me=.9,h=170)
    # from above: glass, bonnet lines
    X=lambda z,x:(z,x+w)
    def over(a,b,wa,wb): tpS.poly(rnd([X(a,-wa),X(a,wa),X(b,wb),X(b,-wb)],.06),BK,r=.25); tpS.poly(rnd([X(a-.03*np.sign(a-b),-wa*.965),X(a-.03*np.sign(a-b),wa*.965),X(b+.03*np.sign(a-b),wb*.95),X(b+.03*np.sign(a-b),-wb*.95)],.06),GLS,r=.05,me=.35)
    if c['ws']: a,b=c['ws']; over(a,b,w*.84,w*.72); tpS.line([X(a+.06,-w*.74),X(f-.16,-w*.66)],.008); tpS.line([X(a+.06,w*.74),X(f-.16,w*.66)],.008); tpS.line([X(a+.06,-w*.74),X(a+.06,w*.74)],.03,BK,60,0); tpS.line([X(f-.5,-.35),X(a+.2,-.45)],.03,(232,232,232),100,t=1); tpS.line([X(f-.5,.35),X(a+.2,.45)],.03,(232,232,232),100,t=1)
    if c['rs'] and k not in('van','fourgon'): a,b=c['rs']; over(a,b,w*.68,w*.76); tpS.line([X(b-.05,-w*.8),X(b-.05,w*.8)],.008) if -f+.3<b else None
    if k=='pickup': tpS.rect(-.78,.12,-f+.08,W-.12,(34,35,38),r=.8,h=40); [tpS.line([X(-.85-i*.16,-w+.14),X(-.85-i*.16,w-.14)],.012,(16,17,18),90,0) for i in range(11)]
    if k=='truck': tpS.rect(1.25,0,-f,W,(96,76,54),r=.85); [tpS.line([X(1.2-i*.18,-w),X(1.2-i*.18,w)],.01) for i in range(24)]
    if k=='bus': [tpS.rect(z,w-.6,z-1.6,w+.6,(214,216,218),r=.6,h=170) for z in(3.5,-2)]
    sh=[q.done() for q in(sd,tpS,fr,bk)]; wA=max(s[0].shape[1] for s in sh[:2]); hA=sh[0][0].shape[0]+sh[1][0].shape[0]+max(sh[2][0].shape[0],0)+12; wA=max(wA,sh[2][0].shape[1]*2+8); off=[(0,0),(0,sh[0][0].shape[0]+4),(0,sh[0][0].shape[0]+sh[1][0].shape[0]+8),(sh[2][0].shape[1]+6,sh[0][0].shape[0]+sh[1][0].shape[0]+8)]
    A=np.zeros((hA,wA,4),'u1');A[...]=(20,21,23,0);M=np.zeros((hA,wA,4),'u1');M[...]=(190,0,0,255);Nn=np.zeros((hA,wA,2),'f4')
    for s,(x,y) in zip(sh,off):
        h_,w_=s[0].shape[:2]; A[y:y+h_,x:x+w_]=s[0]; M[y:y+h_,x:x+w_]=s[1]; h=G(s[2].astype('f4')/255,.8); gx=np.gradient(h,axis=1);gy=np.gradient(h,axis=0); Nn[y:y+h_,x:x+w_]=np.stack([-gx,gy],-1)*2.2
    uvf=[lambda p:((f-p[:,2])*px,(H-p[:,1])*px),lambda p:((f-p[:,2])*px,(w-p[:,0])*px),lambda p:((p[:,0]+w)*px,(H-p[:,1])*px),lambda p:((w-p[:,0])*px,(H-p[:,1])*px)]
    OV=[];ON=[];OU=[];OI=[];o=0
    for q in range(5):
        t=I[cl==q]; 
        if not len(t): continue
        u,i=np.unique(t,return_inverse=True); p=V[u]
        if q==4: uu=np.full((len(u),2),3.)+np.array([f*px,(H-.01)*px])
        else: a,b=uvf[q](p); uu=np.stack([a+off[q][0],b+off[q][1]],1)
        OV.append(p);ON.append(vn[u] if q<2 else vn[u]);OU.append(uu/np.array([wA,hA]));OI.append(i.reshape(-1,3)+o);o+=len(u)
    V,N_,UVs,I=map(np.concatenate,(OV,ON,OU,OI)); return dict(v=V,n=N_,u=UVs,i=I,A=A,M=M,N=Nn,meta=dict(L=L,W=W,H=float(roof),wh=c['wh'],r=r))
AF=[f for f in('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',) if os.path.exists(f)][0]
if __name__=='__main__':
    S=2048 if len(sys.argv)<2 else int(sys.argv[1]); B=b'';J={}; prev=[]
    for k in CARS:
        d=build(k); q=lambda a,m:Image.fromarray(a,m); A=q(d['A'],'RGBA'); M=d['M'].copy(); N=np.clip(d['N']*.5+.5,0,1)*255; X=np.concatenate([M[...,:1],(M[...,1:2]//16*16+M[...,2:3]//17).astype('u1'),N.astype('u1')],2)
        # picture 2: roughness, metal|glow, normal xy. Holes are marked with tint 255 on pure black
        hole=M[...,3]<128; a=d['A'].copy(); a[hole]=(8,8,9,0); q(a,'RGBA').save(f'../game/assets/car_{k}_c.webp',quality=90,exact=True,method=6); q(X,'RGBA').save(f'../game/assets/car_{k}_m.webp',lossless=True,exact=True,method=6) if 0 else q(X,'RGBA').save(f'../game/assets/car_{k}_m.webp',quality=93,exact=True,method=6)
        p=[('v',(d['v']).astype('<f4')),('n',np.round(d['n']*127).astype('i1')),('u',(d['u']).astype('<f4')),('i',d['i'].astype('<u2'))]; J[k]=dict(d['meta'])
        for n,x in p:
            x=x.tobytes(); J[k][n]=[len(B),len(x)]; B+=x+b'\0'*(-len(x)%4)
        v=d['A'][...,:3]/255.*(d['A'][...,3:]/255.*(np.array([.8,.1,.1])-1)+1); v[hole]=(0,.6,0); Image.fromarray((v*255).astype('u1')).save(f'c_{k}.png'); print(k,d['A'].shape,len(d['v']),len(d['i']))
    j=json.dumps(J).encode(); j+=b' '*(-len(j)%4); open('../game/assets/cars.bin','wb').write(struct.pack('<I',len(j))+j+B)
