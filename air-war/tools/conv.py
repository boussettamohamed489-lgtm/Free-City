import re,json,base64,sys,os,numpy as np
from PIL import Image
from ac import load,SRC
OUT='/home/user/Free-City/air-war/public/jets/';os.makedirs(OUT,exist_ok=True)
SRC['su35']=SRC['su33']
# [الطول, حذف, عجلات, زجاج]
G0=r'(?i)gear|wheel|tire|tyre|strut|scissor|shock|axl|landing-l'
C=dict(
 f16=(15.0,r'(?i)flame|fan|logo|band|light$|light\d|light|strobe|inside|chute|speedbrake|rudder\.00[12]|^Rect|RNLAF|Turbine|PitotTube$X',G0+r'|Hook|^FrontAft',r'Outside'),
 f35=(15.7,r'(?i)^fan$|^box$|pylons|lights|lever|^fuel|antennas|^case$',G0,r'^canopy$'),
 f22=(18.9,r'(?i)screen|hud|panel|console|reheat-box$X|F119',G0,r'^canopy$'),
 f15=(19.4,r'(?i)fasten|inside|mirror|wire|lock|ladder|tank|adu|mk84|compass|flame|light|flood|gpu|trailer|cover|chock|afterburner|instr|knob|lever|handle|seat$X|vsd|hud|ics|panel|lau|rail|pylon|aim|GeneB|jhmcs|eject|burn',G0,r'Glass'),
 f18=(17.1,r'(?i)flame|cube|cylinder|stick|truster|white|danger|sphere$X|bbox|plane\d|HUD|panel|glow',G0,r'Glass'),
 typhoon=(15.96,r'(?i)flame|beacon|strobe|eject|blah|lens\.|light|gun-flash|heat|reheat|hook$X|tank|aim|burner',G0,r'canopyglass|^glass'),
 mig29=(17.3,r'(?i)probe$X|flame$|reheat|combustion|chute$|louver',G0,r'^Canopy$|IRglass|glass|Windsh'),
 su35=(21.9,r'(?i)light|HDR|ailes2|hook|speedbrake|flamme|reheat|feu|helice$X',r'(?i)roue|axe|articule|gear|wheel',r'^vitres'),
 a10=(16.3,r'(?i)-int$|inner|CPT|FTank|details|detail|damper|light|panel|muzzle|flame|pylon.*x|NoseWell|instrument|HUD|isolant|strobe|flash',r'(?i)UC-(?!.*(Sponson|Door))',r'Glass'),
)
C['su57']=(20.1,r'(?i)antenas|^fuel|^heat|-box$|^box$|^pylons|ribs',G0+'|front-post',r'glass')
C['rafale']=(15.3,r'(?i)HDR|lampe|portiques|^tourXX|light',r'(?i)roue|^axe',r'^verriere|^cockpit$')
C['j20']=(21.2,C['f22'][1]+r'|vector|seat|cockpit',C['f22'][2],C['f22'][3])
C['f16b']=C['f16'];SRC['f16b']=SRC['f16'];TA={'f16b':'f16'}
C['j25']=(22.4,C['j20'][1],C['j20'][2],C['j20'][3]);SRC['j25']=SRC['f22']
# الستينات والسبعينات
C['f4']=(19.2,r'(?i)^HDR|lampes|beacon|catap|hook|postcomb',r'(?i)roue|^axe|articule',r'^vitre')
C['mig21']=(15.8,r'(?i)^lamp$|^heat$|^choke$|spoiler$X',r'(?i)wheel|strut|scissor|gear-box',r'(?i)glass')
C['mirage3']=(15.0,r'(?i)^tmp|vitreprojo|radar$X',r'(?i)roue|^axe',r'(?i)^verriere|^vitres')
SRC['f4']='McDonnell-F-4-Phantom/Models/f4.ac';SRC['mig21']='MiG-21bis/Models/MiG-21bis.ac';SRC['mirage3']='MirageIIIE/Models/mirageIIIE.ac'
SRC['su57']='T-50/Models/T-50.ac';SRC['rafale']='JAS39-Gripen/Models/gripen.ac';SRC['j20']=SRC['f22']
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hook(k,M,O):
    if k=='su57':
        for f in ['LEngine','REngine','Gear']:
            m,o=load(f'fg/T-50/Models/{f}.ac');b=len(M);M+=m
            for q in o: q['S']=[(a,c+b,r) for a,c,r in q['S']]
            O+=o
    if k=='f35':
        for f in ['Gear']:
            m,o=load(f'fg/F-35B/Models/{f}.ac');b=len(M);M+=m
            for q in o: q['S']=[(a,c+b,r) for a,c,r in q['S']];q['name']='gear '+q['name']
            O+=o
    if k=='rafale':
        for o in O:
            V=o['V']
            if o['name']=='fuselage': o['S']=[q for q in o['S'] if min(V[i[0]][0] for i in q[2])<5.75]
            if 'verriere' in o['name']:
                x0=V[:,0].copy();b=ss(-2.75,-1.7,x0);V[:,0]+=1.0*b;V[:,1]+=.16*ss(-3.0,-2.2,x0)*(V[:,1]>-.1)
            if o['name'].startswith('canard'): V[:,1]+=.22;V[:,2]*=1.12
            V[:,2]*=1+.3*ss(-2.6,.6,V[:,0])
        # ذيل نظيف مائل وظهر انسيابي خلف الكابينة
        D=[o for o in O if o['name']=='derive'][0];h=D['S'][0];mk=lambda n,V,Q:O.append({**D,'name':n,'V':np.array(V,float),'S':[(*h[:2],[(i,.5,.5) for i in q],*h[3:]) for q in Q]})
        O[:]=[o for o in O if o['name'] not in ('derive','direction')]
        def loft(n,R,m):
            V=[p for r in R for p in r];Q=[[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j] for i in range(len(R)-1) for j in range(m)];mk(n,V,[t for q in Q for t in ([q[0],q[1],q[2]],[q[0],q[2],q[3]])]+[[(len(R)-1)*m+j for j in (0,i,i+1)] for i in range(1,m-1)])
        prof=[(0,0),(.04,.35),(.15,.8),(.4,1),(.7,.62),(1,.05)];ring=[(u,w) for u,w in prof]+[(u,-w) for u,w in prof[-1:0:-1]]
        R=[]
        for y,l,t,w in [(.05,2.2,6.0,.1),(.3,3.05,6.03,.1),(.5,3.62,6.06,.095),(.9,4.1,6.13,.085),(1.5,4.75,6.23,.065),(2.1,5.38,6.33,.045),(2.2,5.6,6.36,.03)]: R.append([(l+(t-l)*u,y,q*w) for u,q in ring])
        loft('derive',R,len(ring))
        R=[];m=20
        for i in range(15):
            u=i/14;e=u*u*(3-2*u);x=-.78+3.9*u;w=.395*(1-e)+.1*e;t=.46*(1-e)+.26*e;R.append([(x,-.12+(t+.12)*max(-.2,np.cos(j*2*np.pi/m)),w*np.sin(j*2*np.pi/m)) for j in range(m)])
        loft('spine',R,m)
        R=[[(x,.16+.09*r*np.cos(j*np.pi/5),.09*r*np.sin(j*np.pi/5)) for j in range(10)] for x,r in ((5.2,.1),(5.5,.8),(5.8,1),(6.5,1),(6.62,.7))];loft('tailpod',R,10)
    if k=='j25':
        for o in O:
            V=o['V'];n=o['name'];g=np.sign(V[:,2])
            if 'vertical-stab' in n or 'rudder' in n: V[:,0]=(V[:,0]-5.65)*1.08+5.3;V[:,2]+=g*(V[:,1]+.46)*.1;V[:,1]=(V[:,1]+.46)*1.06-.46;continue
            if 'elevator' in n: V[:,0]+=.25;continue
            V[:,0]-=2.7*(1-ss(-6.2,1.2,V[:,0]))
    if k=='j20':
        new=[]
        for o in O:
            V=o['V'];n=o['name'];g=np.sign(V[:,2])
            if 'elevator' in n: V[:,0]=(V[:,0]-5.5)*.74-5.5;V[:,1]=V[:,1]+.12+(abs(V[:,2])-1.89)*.08;V[:,2]=g*((abs(V[:,2])-1.89)*.86+1.35);continue
            if 'vertical-stab' in n or 'rudder' in n:
                U=V.copy();U[:,0]=(U[:,0]-5.65)*.42+6.3;U[:,1]=-.8-(U[:,1]+.46)*.27;U[:,2]=g*((abs(U[:,2])-1.2)*.35+1.45);new.append({**o,'name':n+'v','V':U})
                V[:,0]=(V[:,0]-5.65)*.86+5.9;V[:,1]=(V[:,1]+.46)*.92-.46;V[:,2]=g*((abs(V[:,2])-1.2)*.95+1.2);continue
            V[:,0]-=1.6*(1-ss(-5,1,V[:,0]))
        O+=new
    return M,O
from PIL import ImageDraw,ImageFont,ImageFilter
FNT='/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf'
# طلاء بإسقاط مستو: أعلى وأسفل وجانب، بألواح وشرائط
PAINT=dict(f35=((86,89,94),(112,115,119),1),rafale=((122,125,129),(140,143,146),0),j20=((84,87,91),(100,103,107),2),j25=((66,69,77),(80,83,91),2))
MAINT=dict(f35='Default.png',rafale='texture.png',j20='x5.png',j25='x5.png')
def skin(k,L):
    R=np.random.RandomState(len(k)*7+ord(k[-1]));N=2048;ppm=N/L;base,lite,mode=PAINT[k];im=Image.new('RGB',(N,N),base);d=ImageDraw.Draw(im,'RGBA');H=[(0,int(.36*N)),(int(.36*N),int(.72*N)),(int(.72*N),N)]
    def line(p,a=95,w=2): d.line(p,fill=(18,20,24,a),width=w);d.line([(x,y+w) for x,y in p],fill=(255,255,255,18),width=1)
    def saw(x0,x1,y,n,h=7): return [(x0+(x1-x0)*i/n,y+(h if i%2 else 0)) for i in range(n+1)]
    for q,(y0,y1) in enumerate(H):
        h=y1-y0
        for i in range(26):
            x=R.randint(60,N-60);a=y0+R.randint(0,h);b=min(y1,a+R.randint(60,h//2));line([(x,a),(x+R.choice([0,0,(b-a)*.55]),b)])
        for i in range(12):
            y=y0+int((i+.4)*h/12)+R.randint(-8,8);x=R.randint(0,N//2);line([(x,y),(min(N,x+R.randint(300,1200)),y)])
        for i in range(34 if mode==1 else 16):
            x=R.randint(120,N-260);y=y0+R.randint(4,max(5,h-90));w=R.randint(34,150);e=R.randint(26,72)
            if mode: # حواف مسننة وشرائط امتصاص أفتح
                P=saw(x,x+w,y,max(2,w//22*2))+[(x+w,y+e)]+saw(x+w,x,y+e,max(2,w//22*2))+[(x,y)]
                if mode==1: d.polygon(P,fill=(*lite,70))
                d.line(P,fill=(*[min(255,int(c*1.12)) for c in lite],150 if mode==1 else 60),width=5 if mode==1 else 3);line(P,70)
            else: d.rectangle([x,y,x+w,y+e],outline=(20,22,25,85),width=2);[d.ellipse([x+u,y+v,x+u+3,y+v+3],fill=(20,22,25,95)) for u in range(6,w-4,14) for v in (4,e-8)]
        for i in range(8):
            x=R.randint(200,N-200);y=y0+R.randint(10,h-20);d.rectangle([x,y,x+R.randint(12,30),y+R.randint(6,12)],fill=(16,17,20,170))
        nx=int(.085*N);d.rectangle([0,y0,nx,y1],fill=(*[int(c*1.1) for c in lite],150));line([(nx+(6 if i%2 else 0),y0+h*i/24) for i in range(25)] if mode else [(nx,y0),(nx,y1)],140,3)
        if mode==1: d.rectangle([0,y1-0,N,y1],fill=(0,0,0,0))
    a=np.asarray(im).astype(float);nz=np.zeros((N,N))
    for z,w in ((8,9),(32,6),(128,4)): nz+=np.asarray(Image.fromarray(R.randint(0,255,(z,z)).astype('u1')).resize((N,N),Image.BICUBIC)).astype(float)/255*w
    st=np.asarray(Image.fromarray(R.randint(0,255,(300,24)).astype('u1')).resize((N,N),Image.BICUBIC)).astype(float)/255*7
    return Image.fromarray(np.clip(a+(nz+st-13)[...,None]+R.normal(0,1.6,(N,N,1)),0,255).astype('u1'))
def planar(P,L,k): # P بإحداثيات اللعبة (مثلثات متتالية)
    T=P.reshape(-1,3,3);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);a=np.repeat(n,3,0);u=(P[:,2]+.56*L)/L;x=abs(P[:,0])/L;y=(P[:,1]+2.2)/L
    v=np.where(a[:,1]>.5,x*.98,np.where(a[:,1]<-.5,.36+x*.98,.72+np.clip(y,0,.278)));return np.stack([np.clip(u,.001,.999),1-np.clip(v,.001,.999)],1)
def star(d,cx,cy,r,c,rot=0): d.polygon([(cx+np.sin(i*np.pi/5+rot)*r*(1 if i%2==0 else .382),cy-np.cos(i*np.pi/5+rot)*r*(1 if i%2==0 else .382)) for i in range(10)],fill=c)
def art(kind,w,h):
    W,Hh=int(w),int(h);im=Image.new('RGBA',(W,Hh),(0,0,0,0));d=ImageDraw.Draw(im)
    if kind[0]=='T':
        _,txt,col=kind;f=ImageFont.truetype(FNT,200);b=f.getbbox(txt);t=Image.new('RGBA',(b[2]-b[0]+4,b[3]-b[1]+4),(*col[:3],0));ImageDraw.Draw(t).text((2-b[0],2-b[1]),txt,font=f,fill=col);im=t.resize((W,Hh),Image.LANCZOS)
    elif kind[0]=='US':
        c=kind[1];d.rectangle([0,Hh*.36,W,Hh*.64],outline=c,width=max(2,Hh//22));d.rectangle([0,Hh*.47,W,Hh*.53],fill=c);d.ellipse([W/2-Hh/2,0,W/2+Hh/2,Hh-1],fill=c);star(d,W/2,Hh/2,Hh*.47,(45,48,52,255))
    elif kind[0]=='STAR': star(d,W/2,Hh/2+Hh*.03,Hh*.5,(236,190,60,255));star(d,W/2,Hh/2+Hh*.03,Hh*.43,(196,34,24,255))
    elif kind[0]=='BAR':
        c=kind[1];d.rectangle([0,Hh*.38,W,Hh*.62],outline=c,width=max(3,Hh//18));star(d,W/2,Hh/2,Hh*.5,c);star(d,W/2,Hh/2,Hh*.34,(66,69,77,255))
    elif kind[0]=='FLAG':
        for i,c in enumerate([(20,40,120,255),(235,235,235,255),(200,30,40,255)]): d.rectangle([W*i/3,0,W*(i+1)/3,Hh],fill=c)
    elif kind[0]=='RND':
        for q,c in ((1,(200,40,45,255)),(.68,(235,235,235,255)),(.36,(25,45,120,255))): d.ellipse([W/2-Hh/2*q,Hh/2-Hh/2*q,W/2+Hh/2*q-1,Hh/2+Hh/2*q-1],fill=c)
    elif kind[0]=='FILL': d.rectangle([0,0,W,Hh],fill=kind[1])
    elif kind[0]=='BADGE': c=kind[1];d.ellipse([2,2,W-3,Hh-3],outline=c,width=max(3,W//12));star(d,W/2,Hh/2,Hh*.28,c)
    return im
g1=(176,180,184,235);g2=(28,30,33,240);g3=(150,154,162,235)
# موضع: ('F', نسبة الارتفاع على الذيل, إزاحة) أو ('S', z, y) أو ('T', x, z)، ثم العرض والارتفاع بالمتر
F16=lambda no,yr:[(('T','SP',g2),('F',.56,0),.72,.42),(('T',no,g2),('F',.33,.16),.62,.27),(('T','AF',g2),('F',.38,-.42),.2,.11),(('T',yr,g2),('F',.27,-.42),.2,.11),(('BADGE',g2),('F',.79,.1),.24,.24),(('US',g3),('S',1.0,.3),.62,.3),(('US',g3),('T',-3.0,2.0),.9,.44)]
DEC=dict(f35=[(('T','HL',g1),('F',.5,-.05),.62,.42),(('T','5027',g1),('F',.24,.05),.75,.22),(('BADGE',g1),('F',.8,.1),.3,.32),(('US',g1),('S',-4.75,.28),.62,.3),(('US',g1),('S',3.95,.22),1.0,.44),(('BADGE',g1),('S',-2.6,.1),.32,.34),(('US',g1),('T',4.0,2.2),.95,.46),(('US',g1),('T',-4.0,2.2),.95,.46)],
 f16=F16('402','91'),f16b=F16('813','90')+[(('FILL',(170,24,28,255)),('F',.955,0),1.7,.2)],
 rafale=[(('FLAG',),('F',.62,.1),.42,.32),(('RND',),('T',3.6,3.0),.62,.62),(('RND',),('T',-3.6,3.0),.62,.62),(('T','F5',g2),('F',.3,.1),.42,.26)],
 j20=[(('STAR',),('F',.6,.05),.62,.62),(('STAR',),('T',4.6,3.4),.95,.95),(('STAR',),('T',-4.6,3.4),.95,.95)],
 j25=[(('BAR',g1),('F',.62,.05),.95,.5),(('T','J-25',g1),('F',.36,.05),.95,.34),(('BAR',(120,124,134,220)),('T',4.4,3.2),1.1,.55),(('BAR',(120,124,134,220)),('T',-4.4,3.2),1.1,.55)])
def decals(k,P,fin):
    T=P.reshape(-1,3,3);AT=Image.new('RGBA',(1024,1024),(110,112,115,0));V=[];Nn=[];U=[];x=y=rh=0;miss=0
    def hit(a,b,axis,sg): # أبعد سطح باتجاه الناظر
        i,j=(2,1) if axis==0 else (0,2);A=T[:,:,[i,j]];d=lambda p,q:(q[:,0]-p[:,0])*(b-p[:,1])-(q[:,1]-p[:,1])*(a-p[:,0]);e0,e1,e2=d(A[:,0],A[:,1]),d(A[:,1],A[:,2]),d(A[:,2],A[:,0]);s=e0+e1+e2;ok=np.where((abs(s)>1e-9)&(((e0>=0)&(e1>=0)&(e2>=0))|((e0<=0)&(e1<=0)&(e2<=0))))[0]
        if not len(ok): return None
        w=np.stack([e1[ok],e2[ok],e0[ok]],1)/s[ok,None];z=(w*T[ok][:,:,axis]).sum(1)*sg;q=z.argmax();t=T[ok[q]];n=np.cross(t[1]-t[0],t[2]-t[0]);n/=np.linalg.norm(n);n*=np.sign(n[axis])*sg or 1;return z[q]*sg,n
    for kind,(m,p,q),w,h in DEC[k]:
        pw,ph=min(500,int(w*330)),min(300,int(h*330))
        if x+pw+4>1024: x=0;y+=rh+4;rh=0
        AT.paste(art(kind,pw,ph),(x,y));box=(x,y,pw,ph);x+=pw+4;rh=max(rh,ph)
        for sg in ((1,-1) if m!='T' else (1,)):
            ax=0 if m!='T' else 1
            if m=='F':
                cy=fin[0][1]+(fin[1][1]-fin[0][1])*p;zs=[z for z in np.linspace(fin[0][2],fin[1][2],60) if hit(z,cy,0,sg)];cz=(zs[0]+zs[-1])/2+q*(1) if zs else 0
            elif m=='S': cz,cy=p,q
            nx,ny=max(2,int(w/.12)),max(2,int(h/.12));G={}
            for i in range(nx+1):
                for j in range(ny+1):
                    a=(i/nx-.5)*w;b=(.5-j/ny)*h
                    if ax==0: zz,yy=cz-a*sg,cy+b;r=hit(zz,yy,0,sg);G[i,j]=r and (np.array([r[0]+sg*.012,yy,zz])+r[1]*.006,r[1])
                    else: xx,zz=p+a,q-b;r=hit(xx,zz,1,1);G[i,j]=r and (np.array([xx,r[0]+.012,zz]),r[1])
            for i in range(nx):
                for j in range(ny):
                    c=[(i,j),(i,j+1),(i+1,j+1),(i+1,j)]
                    if any(G[e] is None for e in c) or np.ptp([G[e][0][ax] for e in c])>.25: miss+=1;continue
                    for e in (c[0],c[1],c[2],c[0],c[2],c[3]): V.append(G[e][0]);Nn.append(G[e][1]);U.append([(box[0]+box[2]*e[0]/nx)/1024,1-(box[1]+box[3]*e[1]/ny)/1024])
    print(k,'decal tris',len(V)//3,'missed',miss);AT.save(OUT+f'{k}_decal.png',optimize=True);return np.array(V),np.array(Nn),np.array(U)
def ptex(k,t,im):
    from PIL import ImageFilter,ImageDraw
    A=lambda i:np.asarray(i).astype(float)
    if t=='x5.png':
        a=A(im);n=len(a);m=np.zeros((n,n),bool);m[:int(.44*n),:]=1;m[:int(.64*n),:int(.2*n)]=1;w=m&(a.min(2)>176);a[w]=[150,152,154]
        for x0,y0,x1,y1 in [(495,700,700,915)]: a[int(y0*n/1000):int(y1*n/1000),int(x0*n/1000):int(x1*n/1000)]*=.62
        im=Image.fromarray(a.astype('u1'));
        if k=='j20':
            d=ImageDraw.Draw(im);q=n/1000
            for b in [(85,338,126,362),(342,342,428,360),(84,838,122,862),(340,842,425,860),(196,818,212,846),(290,818,306,844),(590,60,680,125),(840,330,915,390),(815,335,840,360)]:
                c=im.getpixel((int(b[0]*q)-6,int(b[1]*q)-4));d.rectangle([v*q for v in b],fill=c)
    if k=='rafale' and t=='texture.png':
        n=im.size[0];q=n/500
        for b in [(395,30,450,60),(50,125,90,155),(90,185,150,245-30),(270,172,345,196),(175,85,265,110),(200,310-30+30,230,335),(30,305,62,335),(265,305,300,335),(445,305,475,335)]:
            z=tuple(int(v*q) for v in b);c=im.crop(z).filter(ImageFilter.GaussianBlur(3)).filter(ImageFilter.MedianFilter(31)).filter(ImageFilter.GaussianBlur(8));im.paste(c,z)
    if k=='f35' and t=='Default.png':
        n=im.size[0];z=(0,0,int(.32*n),int(.27*n));c=A(im.crop(z));y=c.mean(2,keepdims=True);im.paste(Image.fromarray(np.clip(np.where(abs(y-140)>14,132+(y-140)*.09,c),0,255).repeat(1,2).astype('u1')),z)
        a=A(im);r=a[int(.8*n):];bad=(abs(r-np.median(r.reshape(-1,3),axis=0)).max(2)>16);r[bad]=np.median(r[:, :int(.7*n)].reshape(-1,3),axis=0);im=Image.fromarray(a.astype('u1'))
    return im
def crease(V,F,ang):
    P=V[F];n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);l=np.linalg.norm(n,axis=1,keepdims=True);u=n/np.maximum(l,1e-12)
    key=np.unique(np.round(V,4),axis=0,return_inverse=True)[1].reshape(-1);K=key[F];adj={}
    for f in range(len(F)):
        for c in K[f]: adj.setdefault(c,[]).append(f)
    N=np.zeros((len(F),3,3));ca=np.cos(np.radians(ang))
    for f in range(len(F)):
        for k in range(3):
            a=np.array(adj[K[f,k]]);a=a[(u[a]@u[f])>=ca];s=n[a].sum(0);N[f,k]=s/max(np.linalg.norm(s),1e-12) if len(a) else u[f]
    return N
def run(k):
    L,ex,gr,gl=C[k];M,O=hook(k,*load('fg/'+SRC[k]));seen=set();B={}
    for o in O:
        T=[];U=[];W=[]
        nm=o['name']
        if re.search(ex,nm): continue
        sig=(nm,len(o['S']))
        if sig in seen and k=='f15': continue
        seen.add(sig)
        role='glass' if re.search(gl,nm) else 'gear' if re.search(gr,nm) else 'body'
        for fl,m,r in o['S']:
            for i in range(1,len(r)-1):
                T.append([r[0][0],r[i][0],r[i+1][0]]);U.append([r[0][1:],r[i][1:],r[i+1][1:]]);W.append(m)
        if not T: continue
        T=np.array(T);U=np.array(U,float);V=o['V'];N=crease(V,T,min(o['crease'],42) if k!='a10' else 40);P=V[T]
        tex=o['tex'] or ''
        for m in set(W):
            q=np.array(W)==m;mt=M[m] if m<len(M) else dict(rgb=[.5]*3,trans=0);r=role
            if mt['trans']>.25 and r=='body': r='glass'
            t='' if r=='glass' else os.path.basename(tex);B.setdefault((r,t,'' if t else ','.join('%.2f'%c for c in mt['rgb'])),[]).append((P[q].reshape(-1,3),N[q].reshape(-1,3),U[q].reshape(-1,2)))
    fin=np.concatenate([o['V'] for o in O if re.search(r'(?i)^tail$|derive|vertical-stab$|USAF_Tailroot',o['name'])]) if k in DEC else None
    if k in DEC and not k.startswith('f16'): fin=np.concatenate([o['V'][o['V'][:,1]>0] for o in O if re.search(r'(?i)^tail$|^rudder|derive|vertical-stab$',o['name'])])
    if k.startswith('f16'): fin=np.concatenate([o['V'] for o in O if o['name']=='Tail'])
    allP=np.concatenate([p for (r,_,_),l in B.items() if r!='gear' for p,_,_ in l]);lo,hi=allP.min(0),allP.max(0);s=L/(hi[0]-lo[0]);done=set();groups=[];blob=b'';conv=lambda P:(lambda q:np.stack([-q[:,2],q[:,1],q[:,0]-L*.56],1))((P-[lo[0],0,0])*s)
    if k in DEC: f=conv(fin);B[('decal',f'{k}_decal.png','')]=[decals(k,conv(np.concatenate([p for (r,_,_),l in B.items() if r=='body' for p,_,_ in l])),(f.min(0),f.max(0)))]
    for (r,t,c),l in sorted(B.items()):
        P,N,U=[np.concatenate(x) for x in zip(*l)]
        if r!='decal': P=conv(P);N=np.stack([-N[:,2],N[:,1],N[:,0]],1)
        main=r=='body' and k in PAINT and re.sub(r'\.\w+$','',t)==MAINT[k][:-4]
        if main: U=planar(P,L,k)
        u0=U.min(0);us=max(1e-6,(U-u0).max());A=np.concatenate([np.round(P*1500).clip(-32767,32767),np.round(N*127),np.round((U-u0)/us*65535)],1).astype(np.int64)
        Q,ix=np.unique(A,axis=0,return_inverse=True);ix=ix.reshape(-1)
        assert len(Q)<65536
        d=[Q[:,:3].astype('<i2').tobytes(),Q[:,3:6].astype('i1').tobytes(),Q[:,6:].astype('<u2').tobytes(),ix.astype('<u2').tobytes()]
        o=[]
        for x in d:
            x+=b'\0'*(-len(x)%4);o.append(len(blob));blob+=x
        groups.append(dict(r=r,t=t if r=='decal' else re.sub(r'\.\w+$','.jpg',f'{TA.get(k,k)}_{t}'.replace(' ','_')) if t else '',c=[round(float(v),3) for v in c.split(',')] if c else None,n=len(Q),i=len(ix),o=o,u0=[float(v) for v in u0],us=float(us)))
        if main: groups[-1]['t']=f'{k}_skin.jpg';skin(k,L).save(OUT+groups[-1]['t'],quality=88)
        elif t and r!='decal' and k not in TA:
            f=[os.path.join(dp,t if k!='su57' or t!='Default.png' else 'Grey.png') for dp,_,fs in os.walk('fg/'+SRC[k].split('/')[0]) if (t if k!='su57' or t!='Default.png' else 'Grey.png') in fs]
            o=OUT+groups[-1]['t']
            if f and not (os.path.exists(o) and o in done): im=ptex(k,t,Image.open(f[0]).convert('RGB'));z=min(im.size[0],2048 if len(Q)>1500 else 512);im.resize((z,z*im.size[1]//im.size[0]),Image.LANCZOS).save(OUT+groups[-1]['t'],quality=90);done.update([o] if z>512 else [])
    json.dump(dict(groups=groups,b=base64.b64encode(blob).decode()),open(OUT+k+'.json','w'))
    print(k,'tris',sum(g['i'] for g in groups)//3,'verts',sum(g['n'] for g in groups),[(g['r'],g['t'],g['c'],g['i']//3) for g in groups],'size',((hi-lo)*s).round(1),'y',(lo[1]*s).round(2),(hi[1]*s).round(2))
import concurrent.futures as X
if __name__=='__main__':
    for f in os.listdir(OUT):
        if not f.endswith('.txt') and len(sys.argv)<2: os.remove(OUT+f)
    with X.ProcessPoolExecutor(4) as p:
        for j in {k:p.submit(run,k) for k in (sys.argv[1:] or C)}.values():
            try:j.result()
            except Exception as e:print('ERR',repr(e))
