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
            if o['name'].startswith('canard'): V[:,1]+=.22;V[:,2]*=1.12
            V[:,2]*=1+.3*ss(-2.6,.6,V[:,0])
    if k=='j20':
        new=[]
        for o in O:
            V=o['V'];n=o['name'];g=np.sign(V[:,2])
            if 'elevator' in n: V[:,0]=(V[:,0]-5.5)*.74-5.5;V[:,1]=V[:,1]+.12+(abs(V[:,2])-1.89)*.08;V[:,2]=g*((abs(V[:,2])-1.89)*.86+1.35);continue
            if 'vertical-stab' in n or 'rudder' in n:
                U=V.copy();U[:,0]=(U[:,0]-5.65)*.42+6.3;U[:,1]=-.8-(U[:,1]+.46)*.27;U[:,2]=g*((abs(U[:,2])-1.2)*.35+1.45);new.append({**o,'name':n+'v','V':U})
                V[:,0]=(V[:,0]-5.65)*.74+6.1;V[:,1]=(V[:,1]+.46)*.78-.46;V[:,2]=g*((abs(V[:,2])-1.2)*.78+1.2);continue
            V[:,0]-=1.6*(1-ss(-5,1,V[:,0]))
        O+=new
    return M,O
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
    allP=np.concatenate([p for (r,_,_),l in B.items() if r!='gear' for p,_,_ in l]);lo,hi=allP.min(0),allP.max(0);s=L/(hi[0]-lo[0]);groups=[];blob=b''
    for (r,t,c),l in sorted(B.items()):
        P,N,U=[np.concatenate(x) for x in zip(*l)];P=(P-[lo[0],0,0])*s;P[:,0]-=L*.56
        P=np.stack([-P[:,2],P[:,1],P[:,0]],1);N=np.stack([-N[:,2],N[:,1],N[:,0]],1)
        u0=U.min(0);us=max(1e-6,(U-u0).max());A=np.concatenate([np.round(P*1500).clip(-32767,32767),np.round(N*127),np.round((U-u0)/us*65535)],1).astype(np.int64)
        Q,ix=np.unique(A,axis=0,return_inverse=True);ix=ix.reshape(-1)
        assert len(Q)<65536
        d=[Q[:,:3].astype('<i2').tobytes(),Q[:,3:6].astype('i1').tobytes(),Q[:,6:].astype('<u2').tobytes(),ix.astype('<u2').tobytes()]
        o=[]
        for x in d:
            x+=b'\0'*(-len(x)%4);o.append(len(blob));blob+=x
        groups.append(dict(r=r,t=re.sub(r'\.\w+$','.jpg',f'{k}_{t}'.replace(' ','_')) if t else '',c=[round(float(v),3) for v in c.split(',')] if c else None,n=len(Q),i=len(ix),o=o,u0=[float(v) for v in u0],us=float(us)))
        if t:
            f=[os.path.join(dp,t if k!='su57' or t!='Default.png' else 'Grey.png') for dp,_,fs in os.walk('fg/'+SRC[k].split('/')[0]) if (t if k!='su57' or t!='Default.png' else 'Grey.png') in fs]
            if f: im=ptex(k,t,Image.open(f[0]).convert('RGB'));z=min(im.size[0],2048 if len(Q)>1500 else 512);im.resize((z,z*im.size[1]//im.size[0]),Image.LANCZOS).save(OUT+groups[-1]['t'],quality=86)
    json.dump(dict(groups=groups,b=base64.b64encode(blob).decode()),open(OUT+k+'.json','w'))
    print(k,'tris',sum(g['i'] for g in groups)//3,'verts',sum(g['n'] for g in groups),[(g['r'],g['t'],g['c'],g['i']//3) for g in groups],'size',((hi-lo)*s).round(1),'y',(lo[1]*s).round(2),(hi[1]*s).round(2))
import concurrent.futures as X
if __name__=='__main__':
    for f in os.listdir(OUT): os.remove(OUT+f)
    with X.ProcessPoolExecutor(4) as p:
        for j in {k:p.submit(run,k) for k in (sys.argv[1:] or C)}.values():
            try:j.result()
            except Exception as e:print('ERR',repr(e))
