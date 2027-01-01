from build import *
K=0x17181c; I=lambda n:BN.index(n)
# top / shirt / legs / jacket ... : colour, second colour, kind of cloth
HER={
 'amine':dict(g='male',m=.62,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_male2',tone=0xe6bd98,hair=('short02',0x14100e,0x241a14),eye='brown',base='male_casualsuit04',top=0xe9e9e6,legs=0x26334a,jacket=dict(c=0x14532f,l=0xe8e8e4,len=.5,stripe=(0xf2f2ee,0x14532f)),shoes=('shoes05',0xf2f2f2),stub=.45),
 'karim':dict(g='male',m=.55,race={'caucasian':.6,'african':.4},skin='skin_young_caucasian_male2',tone=0xd9ac86,hair=('short01',0x120e0c,0x1e1612),base='male_casualsuit04',top=0x2d5f8f,legs=0x2a2f3a,shoes=('shoes02',0x26282c),stub=.6),
 'hassan':dict(g='male',m=.5,wt=.62,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_male2',tone=0xcf9f78,hair=('short01',0x4a4440,0x77706a),base='male_casualsuit04',legs=0x3c3a36,robe=(0x7d5f42,0xe6d5b0),jacket=dict(c=0x7d5f42,l=0xe6d5b0,len=.6),top=0x7d5f42,stripe=0x5b4330,shoes=('shoes01',0xe0b637),beard=.9),
 'akh':dict(g='male',m=.58,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_male2',tone=0xdcb18c,hair=('short02',0x14100e,0x241a14),base='male_casualsuit04',legs=0xe9e2d2,robe=(0xefe8d8,0x8a5a2c),jacket=dict(c=0xefe8d8,l=0x8a5a2c,len=.6),top=0xefe8d8,short=1,nohood=1,shoes=('shoes01',0xe0b637),stub=.6),
 'baba':dict(g='male',m=.6,wt=.66,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_male2',tone=0xc9986f,hair=('short01',0x55504c,0x8a847e),base='male_casualsuit04',legs=0x17171a,robe=(0x1a1a20,0xd2a544),jacket=dict(c=0x1a1a20,l=0xd2a544,len=.6),top=0x1a1a20,shoes=('shoes01',0x1a1512),beard=1.),
 'qanuni':dict(g='male',m=.52,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_male2',tone=0xdcb390,hair=('short01',0x1a1512,0x2a201a),base='male_casualsuit04',legs=0xece8dd,robe=(0xf1eee6,0xcfc6b2),jacket=dict(c=0xf1eee6,l=0xcfc6b2,len=.6),top=0xf1eee6,shoes=('shoes01',0xe8cf6a),stub=.7),
 'sahrawi':dict(g='male',m=.5,race={'caucasian':.5,'african':.5},skin='skin_young_caucasian_male2',tone=0xb07f58,hair=('short01',0x14100e,0x1e1612),base='male_casualsuit04',legs=0xe8e4da,robe=(0x2f6fb5,0xe8c65a),jacket=dict(c=0x2f6fb5,l=0xe8c65a,len=.6),top=0x2f6fb5,nohood=1,shoes=('shoes01',0x6b4a2c),stub=.9),
 'omar':dict(g='male',m=.55,wt=.55,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_male2',tone=0xd8aa84,hair=('short02',0x17120f,0x261c16),base='male_casualsuit05',jk=(0x3a3f48,0x3a3f48),top=0xe6e8ea,legs=0x2c3036,belt=(0x1b1310,0xb0b4b8),shoes=('shoes01',0x2a1c14),stub=.5),
 'youssef':dict(g='male',m=.6,race={'african':.7,'caucasian':.3},skin='skin_young_african_male',tone=0xffffff,hair=('short01',0x0e0b0a,0x181210),base='male_casualsuit02',top=0xa32620,legs=0x1c1e22,shoes=('shoes05',0xe8e8e8)),
 'salma':dict(g='female',m=.45,race={'caucasian':.8,'african':.2},skin='skin_young_caucasian_female',tone=0xf0cdb0,hair=('toigo_curled_under_bob',0x1e1410,0x33221a),eye='brown',base='female_casualsuit01',top=0xefeae2,legs=0x2f4568,jacket=dict(c=0x8a5a3a,l=0x6d452b,len=.35),shoes=('shoes05',0xf0f0ee)),
 'okht':dict(g='female',m=.45,race={'caucasian':.8,'african':.2},skin='skin_young_caucasian_female',tone=0xecc8a8,hair=('toigo_curled_under_bob',0x1a110d,0x2e1d15),eye='brown',base='female_casualsuit01',legs=0x0f4f43,robe=(0x12705e,0xe7bd55),jacket=dict(c=0x12705e,l=0xe7bd55,len=.6),top=0x12705e,brocade=0xc99a3a,cinch=1,nohood=1,belt=(0xd9a93c,0xfff0c0),shoes=('shoes02',0xd9b25a)),
 'khadija':dict(g='female',m=.45,wt=.58,race={'caucasian':.8,'african':.2},skin='skin_young_caucasian_female',tone=0xecc7a8,hair=None,eye='brown',base='female_casualsuit01',legs=0x22443f,robe=(0x2b7f8c,0xf0e2c0),jacket=dict(c=0x2b7f8c,l=0xf0e2c0,len=.6),top=0x2b7f8c,hood=0xe9dcc4,shoes=('shoes02',0xc9a050)),
 'fatima':dict(g='female',m=.45,wt=.54,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_female2',tone=0xdcb08c,hair=None,eye='brown',base='female_casualsuit01',legs=0x4a2030,robe=(0x9a3458,0xf0d9b8),jacket=dict(c=0x9a3458,l=0xf0d9b8,len=.6),top=0x9a3458,hood=0x3a2c48,shoes=('shoes02',0xc9a050)),
 'police':dict(g='male',m=.66,race={'caucasian':.7,'african':.3},skin='skin_young_caucasian_male2',tone=0xd6a882,hair=('short02',0x14100e,0x1e1714),base='male_casualsuit04',top=0x8fb0d4,legs=0x141c30,vest=(0x17203a,0xe8ecf0),tacv=1,belt=(0x101114,0xc0c4c8),shoes=('shoes02',0x131416)),
}
def clumps(p,J,kind,rng):
    """Anime-like locks standing on the scalp; uv runs root to tip along real hair strands."""
    hd=p[REG==0]; top=hd[:,1].max(); c=np.array([0,top-1.05,np.mean([hd[:,2].min(),hd[:,2].max()])-.12]); rx=(hd[hd[:,1]>top-.8][:,0].max()); P=[];N=[];T=[];V=[];n=150 if kind=='spike' else 120
    for i in range(n):
        f=(i+.5)/n; el=np.arcsin(-.12+f*1.12 if -.12+f*1.12<1 else 1); az=i*2.399963; d=np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)]); front=max(0,d[2])*np.cos(el)
        if d[2]>.45 and el<.52: continue
        r=c+d*np.array([rx*1.0,1.0,1.12]); up=np.array([0,1,0]); sw=np.array([.55*np.sin(i*1.7),0,0])
        if kind=='flame': a=d*.55+up*1.25; L=.75+rng.random()*.75
        else: a=d*.9+up*(.55+.4*(el>.5))+np.array([.22,0,-.15])+sw*.35; L=.5+rng.random()*.42+.15*(el>.9)
        a/=np.linalg.norm(a); bend=np.array([rng.normal()*.25,-.5 if kind=='spike' else .25,-.1]); 
        if front>.55 and el<1.0 and kind=='spike': a=np.array([d[0]*1.1+.35*np.sign(rng.normal()),.5,.75]); a/=np.linalg.norm(a); bend=np.array([d[0]*.6,-1.5,.0]); L=.62+rng.random()*.25
        side=np.cross(a,d+1e-3); side/=np.linalg.norm(side); wd=.17+rng.random()*.09; seg=5; base=len(P); u0=.18+rng.random()*.5
        for k in range(seg+1):
            t=k/seg; q=r-a*.08+a*L*t+bend*L*.45*t*t; tp=(1-t**1.7)*wd+.004; nn=np.cross(side,a); th=tp*.42
            for (s,h) in((-1,0),(0,1),(1,0),(0,-1)): P.append(q+side*tp*s+nn*th*h); N.append(side*s*.5+nn*h+d*.9+up*.2); T.append((u0+.1*(s*.5+.5)+(0 if h>=0 else .05),.93-t*.42))
        for k in range(seg):
            for j in range(4): a0=base+k*4+j; b0=base+k*4+(j+1)%4; V+=[[a0,b0,b0+4],[a0,b0+4,a0+4]]
    N=np.array(N); N/=np.linalg.norm(N,axis=1,keepdims=True); w=np.zeros((len(P),NB)); w[:,I('Head')]=1; q=Part('spk',np.array(P),np.array(V),np.array(T),w,(384,256),tex='hair_short04_dye.png',two=True); q.n=N; return q
def inside(p):
    """Mouth, nostrils and eye sockets: skin that lies behind other skin."""
    n=normals(p,np.concatenate([FV[BODY][:,:3],FV[BODY][:,[0,2,3]]])); return (REG==0)&(n[:,2]<-.2)&(p[:,2]>p[REG==0][:,2].mean()+.55)&(np.abs(p[:,0])<.6)
def tuck(q,r,gap):
    """The shirt stays under the jacket: points that come out of it are pushed back in."""
    nb=r.V.max()+1; B=r.p; N=r.n
    for _ in range(2):
        for a in range(0,len(q.p),400):
            P=q.p[a:a+400]; d=((P[:,None]-B[None])**2).sum(2); i=np.argsort(d,1)[:,:4]; D=np.sqrt(np.take_along_axis(d,i,1)); w=1/(D+.02); w/=w.sum(1,keepdims=True); b=(B[i]*w[...,None]).sum(1); n=(N[i]*w[...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
            s=((P-b)*n).sum(1); m=(D[:,0]<.55)&(s>-gap); q.p[a:a+400]=P-n*((s+gap)*m)[:,None]
def near(P,B):
    o=np.zeros(len(P))
    for a in range(0,len(P),800): o[a:a+800]=np.sqrt(((P[a:a+800,None]-B[None])**2).sum(2).min(1))
    return o
def under(P,r,rim):
    """What the jacket hides for good: close to it and away from its edges."""
    B=r.p[np.unique(r.V)].astype('f4'); P=P.astype('f4'); return (near(P,B)<.62)&(near(P,r.pp[np.unique(r.bd)].astype('f4'))>rim)
def build(id,out=os.environ.get('HOUT','out/')):
    o=HER[id]; g=o['g']; p=shape({**macro(g,o['m'],o.get('wt',.5),.62 if g=='male' else .6,o['race'],ideal=.9),**({'head/head-age-decr':.15} if g=='female' else {})}); J=joints(p); rng=np.random.default_rng(len(id)*7+ord(id[0])); j=lambda n:J[I(n)]
    yW=j('Hips')[1]; yC=j('Chest')[1]; yN=j('Neck')[1]; yH=j('Head')[1]; yK=j('ShinL')[1]; yA=j('FootL')[1]; yS=j('ArmL')[1]; sx=abs(j('ArmL')[0]); hx=abs(j('HandL')[0]); belt=yW+.55; cz=j('Chest')[2]
    def arm(P): # 0 shoulder .. 1 wrist
        a=j('ArmL');b=j('HandL'); d=b-a; q=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)-np.array([abs(a[0]),a[1],a[2]]); d=np.array([abs(d[0]),d[1],d[2]]); return (q@d)/(d@d)
    hd=p[REG==0]; zE=j('Head')[2]; m0=hd[(np.abs(hd[:,0])<.1)]; n0=m0[m0[:,2].argmax()]; q0=m0[(m0[:,1]<n0[1]-.4)&(m0[:,2]>n0[2]-.75)]; chin=q0[:,1].min(); inner=inside(p)
    parts=[]; dele=np.zeros(NV,bool); sz=lambda w,h:(w,h)
    base=f"proxies/outfit_{o['base']}.pack"; px=proxy(base); tx=px['meta']['material']; isleg=lambda q:q[:,1].min()<yK and q[:,1].max()<yC
    if o['base']=='male_casualsuit01': a,d=fromproxy(base,p,'one',(448,448)); parts.append(a); dele[d]=1
    else:
        L,d=fromproxy(base,p,'legs',(320,384),comp=isleg); parts.append(L); dele[d]=1
        if o['base']=='male_casualsuit05':
            a,_=fromproxy(base,p,'jk',(512,448),comp=lambda q:np.abs(q[:,0]).max()>3); b,_=fromproxy(base,p,'top',(192,256),comp=lambda q:not isleg(q) and np.abs(q[:,0]).max()<3); parts+=[a,b]
        else: a,_=fromproxy(base,p,'top',(448,320),comp=lambda q:not isleg(q)); a.tex=tx['diffuse'].replace('.jpg','_solid.jpg'); a.nrm=None if o.get('mark') or o.get('cross') else a.nrm; parts.append(a)
    bare=o.get('bare'); aw=W[:,[I('ArmL'),I('ArmR'),I('ForeL'),I('ForeR')]].sum(1); hw=W[:,[I(n) for n in BN if n[:-1] in('Hand','ThA','ThB','IxA','IxB','FgA','FgB')]].sum(1); at=arm(p)
    if bare: # trousers only: drop the shirt above the belt
        a=parts[0]; cut(a,lambda P:belt-.02-P[:,1]); dele=(p[:,1]<belt-.35)&(hw<.1)&(aw<.3)
    if o.get('tank'):
        a=[q for q in parts if q.name=='top'][0]; cut(a,lambda P:sx*.84-np.abs(P[:,0])+.12*np.sin(np.clip((yN-P[:,1])*1.2,0,3.1))); dele[(np.abs(p[:,0])>sx*.7)&(p[:,1]>yW-1)&((aw+hw)>.15)]=0
    if o['base']=='male_casualsuit04' or o['base']=='female_casualsuit01': pass
    jk=o.get('jacket'); torso=(REG>0)&(REG<=5)&(hw<.5)
    if jk:
        low=yS-1.75 if o.get('robe') else belt-1.0*jk['len'] if jk['len']>.4 else belt+.25; gp=(lambda y:.0*y-1) if o.get('robe') else lambda y:.34+.5*sm(yC-.6,yN,y)+.12*sm(low+1,low,y)
        col=lambda q:(.13 if o.get('robe') else .27 if g=='male' else .22)+.1*sm(yC,low,q[:,1])*(arm(q)<.05)-.07*sm(.02,.25,arm(q))+(.3*sm(.3,1,arm(q)) if o.get('robe') else .1*sm(.8,1,arm(q)))
        r=shell('jacket',p,J,torso,col,(512,416),smooth=7,thick=.09,cuts=[(lambda q:np.where(arm(q)>.16,1,q[:,1]-low)) if o.get('robe') else (lambda q:q[:,1]-low),lambda q:yN+(.12 if o.get('robe') else .3)+.12*(q[:,2]<cz)-q[:,1],lambda q:np.where(np.abs(q[:,0])<sx,1,.955-arm(q)),lambda q:np.where(q[:,2]>cz+.25,np.abs(q[:,0])-gp(q[:,1]),.3)]); parts.append(r)
        # everything well under the jacket can go
        for q in parts[:-1]:
            if q.name=='top': c=q.p[q.V].mean(1); q.V=q.V[~((np.abs(c[:,0])>sx*1.0))]
        for q in parts[:-1]:
            if q.name=='top':
                tuck(q,r,.07); k=under(q.p,r,.45); q.V=q.V[~k[q.V].all(1)]
        dele|=under(p,r,.12 if any(q.name=='top' for q in parts) else .5)&(p[:,1]<yN-.35)
        dele|=(aw>.55)&(hw<.3)&(at<.9)
        if o.get('robe'): parts.append(robe(p,J,o,belt,yA,yK,yC,yN,yS,(512,512),I)); o.get('nohood') or parts.append(cowl(p,J,yN,yS,(160,160),I))
        # stand-up collar
        e=r.bd; 
        nk=[(a,b) for a,b in e if r_p(r,a)[1]>yN-.05 and r_p(r,b)[1]>yN-.05 and at_max(r,a)<sx*.8]; o.get('robe') or parts.append(collar(r,nk,jk,yN,(192,64)))
    if o.get('vest'):
        gp=(lambda y:0*y) if o.get('tacv') else (lambda y:.55+.3*sm(yC-.6,yN,y)); parts.append(shell('vest',p,J,torso,.42 if o.get('tacv') else .5,(320,256),smooth=9,thick=.12,cuts=[lambda q:q[:,1]-belt-(.35 if o.get('tacv') else .1),lambda q:sx*.86-np.abs(q[:,0])-.1*np.sin((q[:,1]-yC)*.9),lambda q:np.hypot(q[:,0]/.95,(q[:,1]-yN-.45)/1.0)-1]+([] if o.get('tacv') else [lambda q:np.where(q[:,2]>cz+.25,np.abs(q[:,0])-gp(q[:,1]),.3)])))
    if o.get('belt') and not o.get('coat') and o['base']!='male_casualsuit01': # shirts are tucked under the belt
        for q in parts:
            if q.name=='top': cut(q,lambda P:P[:,1]-belt+.1)
    if o.get('coat'):
        src=[q for q in parts if q.name=='jk'][0]; parts.append(skirt(src,p,J,belt,yK-1.2,(384,256),I))
    if o.get('sash'): parts.append(sash(p,J,belt,yK,(256,256)))
    if o.get('belt'): parts.append(ring(p,J,belt+.35,.42,.5,(256,64)) if o.get('robe') else ring(p,J,belt-.12,.3,.2 if not o.get('jacket') else .24,(256,48)))
    if o.get('choker'): parts.append(shell('choker',p,J,REG<3,.05,(128,32),smooth=0,thick=.03,cuts=[lambda q:q[:,1]-(chin-.52)-.25*(j('Head')[2]-q[:,2])*0,lambda q:(chin-.3)-q[:,1]]))
    if o.get('glove'): parts.append(shell('glove',p,J,(at>.8)&(hw+aw>.5),.055,(256,192),smooth=0,thick=.02,cuts=[lambda q:arm(q)-.93])); dele|=hw>.45
    hd=p[REG==0]; htop=hd[:,1].max(); eyey=p[BM['joints']['eye.L____head']].mean(0)[1]; nose=hd[hd[:,2].argmax()]; zE=j('Head')[2]
    if o.get('mask'): parts.append(shell('mask',p,J,(REG<2)&~inner,lambda q:.07+.1*sm(.35,.0,np.abs(q[:,0]))*sm(nose[1]-.1,nose[1]-.5,q[:,1]),(192,128),smooth=5,thick=.05,cuts=[lambda q:nose[1]+.3-.32*sm(.1,.8,np.abs(q[:,0]))+.25*sm(.7,.9,np.abs(q[:,0]))-q[:,1],lambda q:q[:,1]-(chin-.28),lambda q:q[:,2]-zE+.15]))
    if o.get('hood'):
        ang=np.arctan2(p[:,1]-eyey,p[:,2]-zE-.4); rr=np.hypot(p[:,0]/.78,(p[:,1]-eyey+.05)/1.1); face=(p[:,2]>zE+.35)&(rr<.98); parts.append(shell('hood',p,J,(REG<4)&~inner,lambda q:.24+.16*sm(htop-1.2,htop,q[:,1])+.1*sm(zE,zE-.6,q[:,2])+.12*sm(chin,yN,q[:,1]),(320,256),smooth=6,thick=.04,cuts=[lambda q:np.where(q[:,2]>zE+.2,np.maximum(np.hypot(q[:,0]/.66,(q[:,1]-eyey+.42)/.98)-1,0*q[:,0]-1),.5),lambda q:q[:,1]-yN+.35]))
    s=o['shoes']; a,d=fromproxy(f'proxies/shoes_{s[0]}.pack',p,'shoes',(224,224)); cut(a,lambda P:yA+.35-P[:,1]); parts.append(a); dele[d]=1
    dele|=((p[:,1]<yA+.2)|(p[:,1]<belt-.35)&(hw<.05)&(aw<.3))&(REG<10)
    headless=o.get('head')==0
    # the skin that can still be seen
    vis=BODY&~dele[FV].all(1); 
    if headless: vis&=~(W[FV][:,:,I('Head')].mean(1)>.02)
    hf=vis&(REG[FV]<2).all(1); 
    for nm,f,size in(('head',hf,(448,448)),('skin',vis&~hf,(512,352) if bare else (320,256) if o.get('tank') or o['base']=='male_casualsuit04' and not jk else (192,160))):
        F,FF=FV[f],FU[f]
        if not len(F): continue
        V=np.concatenate([F[:,:3],F[:,[0,2,3]]]);U=np.concatenate([FF[:,:3],FF[:,[0,2,3]]]); parts.append(mk(nm,p,V,U,UV,W,size,tex=o['skin']+'.jpg' if (bare or nm=='head') else o['skin']+'.jpg'))
    if not headless: a,_=fromproxy('proxies/eyes_low-poly.pack',p,'eyes',(96,96)); a.tex=f"eyes_{o.get('eye','brown')}.png"; parts.append(a)
    if o.get('fedora'): a,_=fromproxy('proxies/hat_fedora01.pack',p,'hat',(192,128)); a.tex='outfit_fedora01.jpg'; a.w[:]=0; a.w[:,I('Head')]=1; hc_=a.p.mean(0); a.p=(a.p-hc_)*1.07+hc_; brim=a.p[:,1].min(); parts.append(a)
    parts=[q for q in parts if len(q.V)]; L=locals()
    col,nr=atlas(parts,lambda q,P,N,b:paint(o,q,P,N,b,L),1024)
    # hair, brows and lashes share the alpha-tested atlas
    hp=[]; hr=o.get('hair')
    if not headless:
        dark=hr[1] if hr else 0x1a1311
        for n,f,t,sz_ in(('brow','eyebrows_eyebrow0'+(o.get('brow') or (('01','04','08')[len(id)%3] if g=='male' else ('05','06')[len(id)%2])),None,(256,64)),('lash','eyelashes_eyelashes0'+('1' if g=='male' else '2'),None,(256,96))): a,_=fromproxy(f'proxies/{f}.pack',p,n,sz_); a.tex=f+'.png'; hp.append(a)
        if hr and hr[0] in('spike','flame'): hp.append(clumps(p,J,hr[0],rng)); a,_=fromproxy('proxies/hair_short02.pack',p,'cap',(256,256)); a.tex='hair_short02_dye.png'; hp.append(a)
        elif hr and hr[0]=='bun': a,_=fromproxy('proxies/hair_rehmanpolanski_hair_bun_brown.pack',p,'hair',(384,384)); a.tex='hair_rehmanpolanski_hair_bun_brown_dye.png'; hp.append(a)
        elif hr: a,_=fromproxy(f'proxies/hair_{hr[0]}.pack',p,'hair',(384,384)); a.tex=f'hair_{hr[0]}_dye.png'; hp.append(a)
        if o.get('fedora'):
            for q in hp:
                if q.name in('hair','cap'): cut(q,lambda P:brim+.28-P[:,1]-.1*(P[:,2]-zE))
        for q in hp:
            q.p=q.p+q.n*(.03 if q.name=='brow' else 0)
            if q.name in('hair','cap'): # long hair hangs from the head and the chest together
                t=sm(yN+.3,yN-.9,q.p[:,1])[:,None]; w=np.zeros_like(q.w); w[:,I('Head')]=1; w2=np.zeros_like(w); w2[:,I('Chest')]=1; q.w=w*(1-t*.85)+w2*t*.85
            else: q.w=np.zeros_like(q.w); q.w[:,I('Head')]=1
        hc,hn=atlas(hp,lambda q,P,N,b:hairpaint(o,q,P,b,hr,dark,htop),512,alpha=True)
    os.makedirs(out,exist_ok=True); im=[img(col,84),img(nr,86)]; ms={'body':join(parts,J)}; mt=[{'name':'body','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.7},'normalTexture':{'index':1},'doubleSided':True}]
    if hp: im.append(img(hc,84)); ms['hair']={**join(hp,J),'mat':1}; mt.append({'name':'hair','pbrMetallicRoughness':{'baseColorTexture':{'index':2},'roughnessFactor':.5,'metallicFactor':0},'alphaMode':'MASK','alphaCutoff':.35,'doubleSided':True})
    nd=[{'name':m[0],'translation':((J[i]-(J[I(m[1])] if m[1] else 0))*.1).tolist()} for i,m in enumerate(MAP)]
    for i,m in enumerate(MAP):
        if m[1]: nd[I(m[1])].setdefault('children',[]).append(i)
    ib=np.tile(np.eye(4,dtype='f4').reshape(1,16),(NB,1)); ib[:,12:15]=-J*.1
    low=min(q.p[:,1].min() for q in parts)
    e=p[BM['joints']['eye.L____head']].mean(0); nd[0]['extras']={'foot':float(low*.1),'top':float(htop*.1),'eye':(e*.1).round(4).tolist(),'nose':(nose*.1).round(4).tolist(),'hw':float(np.abs(hd[hd[:,1]>eyey][:,0]).max()*.1),'hb':float(hd[:,2].min()*.1),'headless':headless}
    glb(out+id+'.glb',ms,nodes=nd,skins=[{'joints':list(range(NB)),'ibm':ib}],imgs=im,extra=mt); print(id,{k:(len(v['POSITION']),len(v['idx'])//3) for k,v in ms.items()},os.path.getsize(out+id+'.glb')//1024,'KB')
    return col
r_p=lambda r,i:r.pp[i]; at_max=lambda r,i:abs(r.pp[i][0])
_mk=mk
def mk(name,p,V,U,uv,w,size,**k): r=_mk(name,p,V,U,uv,w,size,**k); r.pp=p; r.ww=w; return r
import build as _b; _b.mk=mk
def cut(q,f):
    V,U,(p,w,n)=clip(q.V,q.uv[q.V],[q.p,q.w,q.n],f(q.p)); q.p,q.w,q.n=p,w,n; key=V.ravel()*1; uv=np.zeros((len(p),2)); uv[key]=U.reshape(-1,2); q.V=V; q.uv=uv
def strip(name,rows,ws,size,two=True,closed=False,uvx=None):
    """Grid of points rows[k][i] -> part"""
    R=len(rows);C=len(rows[0]); P=np.concatenate(rows); w=np.concatenate(ws); V=[]
    for r in range(R-1):
        for c in range(C-1): a=r*C+c; V+=[[a,a+1,a+C+1],[a,a+C+1,a+C]]
    l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(rows[0],axis=0),axis=1))]); l/=l[-1]; uv=np.stack([np.tile(l,R),np.repeat(1-np.arange(R)/(R-1),C)],1); q=Part(name,P,np.array(V),uv,w,size,two=two); q.n=normals(P,q.V)
    c=P.mean(0); 
    if (q.n*(P-c)*np.array([1,0,1])).sum()<0: q.V=q.V[:,::-1]; q.n=-q.n
    if closed:
        for r in range(R): m=q.n[r*C]+q.n[r*C+C-1]; q.n[r*C]=q.n[r*C+C-1]=m/np.linalg.norm(m)
    return q
def twin(q):
    n=len(q.p); q.V=np.concatenate([q.V,q.V[:,::-1]+n]); q.p=np.concatenate([q.p,q.p-q.n*.03]); q.n=np.concatenate([q.n,-q.n]); q.uv=np.concatenate([q.uv,q.uv]); q.w=np.concatenate([q.w,q.w]); return q
def order(e):
    nx={a:b for a,b in e}; st=[a for a in nx if a not in set(nx.values())]; a=st[0] if st else next(iter(nx)); o=[a]
    while a in nx and (nx[a]!=o[0]) and len(o)<2000: a=nx[a]; o.append(a)
    return o
def collar(r,e,jk,yN,size):
    o=order(e); q=r.pp[o]; w=r.ww[o]; c=q.mean(0); d=q-c; d[:,1]=0; d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6); h=.62 if jk.get('lea') else .42; rows=[];ws=[]
    for k,(up,ot) in enumerate([(0,0),(.35,.02),(.8,.09),(1,.17),(1.02,.25),(.75,.27),(.3,.16)]): rows.append(q+np.array([0,up*h,0])+d*ot*(.75 if jk.get('lea') else .35)*(1+.8*sm(-.2,.5,q[:,2:3]-c[2]))); ws.append(w)
    s=strip('collar',rows,ws,size); 
    return twin(s)
def hullring(p,sel,y,n,off):
    """Outline of the body at height y as n points going round it."""
    q=p[sel&(np.abs(p[:,1]-y)<.28)][:,[0,2]]; c=np.array([0,np.median(q[:,1])]); a=np.linspace(0,2*np.pi,n); D=np.stack([np.sin(a),np.cos(a)],1); r=np.array([((q-c)@d).max() for d in D])
    # support function -> smooth outline
    return np.stack([c[0]+D[:,0]*(r+off),np.full(n,y),c[1]+D[:,1]*(r+off)],1),D
TOR=(REG>0)&(REG<10)&(REG!=5)&(REG!=6)
def ring(p,J,y,h,off,size):
    sel=TOR&(W[:,[BN.index('Hips'),BN.index('Spine'),BN.index('LegL'),BN.index('LegR')]].sum(1)>.5); rows=[];ws=[]; w=np.zeros((49,NB)); w[:,BN.index('Hips')]=.8; w[:,BN.index('Spine')]=.2
    for dy,o in((.5,-.05),(.5,.0),(0,.03),(-.5,.0),(-.5,-.05)): q,_=hullring(p,sel,y,49,off+o); q[:,1]+=dy*h; rows.append(q); ws.append(w)
    return strip('belt',rows,ws,size,closed=True)
def skirt(src,p,J,top,bot,size,I):
    sel=TOR; rows=[];ws=[]; n=49; a=np.linspace(0,2*np.pi,n); q0,D=hullring(p,sel&(np.abs(p[:,0])<2.4),top-.5,n,.3); a0=.16
    for k in range(9):
        t=k/8; f=1+.34*t**.8; q=q0.copy(); ang=a0*(1+1.3*t)+ (2*np.pi-2*a0*(1+1.3*t))*np.linspace(0,1,n); rad=np.interp(ang,a,np.hypot(q0[:,0],q0[:,2]-q0[0,2]*0-np.median(q0[:,2]))); cz=np.median(q0[:,2]); rad=rad*f+.05*np.sin(ang*9)*t; q=np.stack([np.sin(ang)*rad,np.full(n,top+.1+(bot-top)*t),cz+np.cos(ang)*rad-.25*t],1); rows.append(q)
        w=np.zeros((n,NB)); s=sm(-.9,.9,q[:,0]); L=.62*sm(0,.5,t); w[:,I('Hips')]=1-L; w[:,I('LegL')]=L*(s if J[I('LegL')][0]>0 else 1-s); w[:,I('LegR')]=L-w[:,I('LegL')]; ws.append(w)
    r=strip('coat',rows,ws,size); 
    return twin(r)
def robe(p,J,o,belt,yA,yK,yC,yN,yS,size,I):
    """One long piece from under the arms to the ground: djellaba, jabador (short) or kaftan (drawn in at the waist)."""
    n=65; a=np.linspace(0,2*np.pi,n); T=yS-1.15; bot=yK+.9 if o.get('short') else yA+.5; rows=[];ws=[]; sx=abs(J[I('ArmL')][0]); body=(np.abs(p[:,0])<sx*.96); HR={}
    def R(y,g):
        k=round(y,2)
        if k not in HR: q,_=hullring(p,TOR&body,y,n,0); cz=np.median(q[:,2]); HR[k]=(np.hypot(q[:,0],q[:,2]-cz),cz)
        return HR[k][0]+g,HR[k][1]
    rT,cT=R(T,.17); hipy=belt-1.0; rH,cH=R(hipy,.3); rW,cW=R(belt+.35,.12); K=30; cin=o.get('cinch')
    for k in range(K):
        t=k/(K-1); y=T+(bot-T)*t
        if y>hipy:
            q=(T-y)/(T-hipy); r=rT*(1-q)+rH*q
            if cin: w=np.exp(-((y-belt-.35)/.75)**2); r=r*(1-w)+np.minimum(r,rW)*w
            h,c=R(y,.1); r=np.maximum(r,h); cz=cT*(1-q)+cH*q; fl=0
        else: q=(hipy-y)/max(hipy-(yA+.5),.1); fl=q; r=rH*(1+.2*q**.9+(.12*q if cin else 0)); cz=cH
        r=r-.13*(1-sm(.0,.16,t)); r=r*(1+fl*(.045*np.sin(a*8+1)+.03*np.sin(a*5+2.3*q)+.02*np.sin(a*13)))*(1-.08*fl*np.abs(np.cos(a))); rows.append(np.stack([np.sin(a)*r,np.full(n,y)+.05*fl*np.sin(a*3),cz+np.cos(a)*r],1)); x=rows[-1]; w=np.zeros((n,NB)); ch=sm(belt+.9,yC+.5,x[:,1]); sp=sm(belt-.3,belt+.9,x[:,1])*(1-ch); w[:,I('Chest')]=ch; w[:,I('Spine')]=sp; rest=1-ch-sp; s_=sm(-1.1,1.1,x[:,0]); l=.74*sm(0,.4,fl); k2=.5*sm(.45,1,fl) if not o.get('short') else 0; w[:,I('Hips')]=rest*(1-l); left=J[I('LegL')][0]>0
        for sd in 'LR': X=s_ if (sd=='L')==left else 1-s_; w[:,I('Leg'+sd)]=rest*l*X*(1-k2); w[:,I('Shin'+sd)]=rest*l*X*k2
        ws.append(w)
    return twin(strip('robe',rows,ws,size,closed=True))
def cowl(p,J,yN,yS,size,I):
    """The pointed hood of a djellaba, lying on the back."""
    b=p[TOR&(np.abs(p[:,0])<1.2)]; rows=[];ws=[]; n=17; u=np.linspace(-1,1,n)
    for k in range(12):
        t=k/11; y=yN+.32-2.35*t; m=b[np.abs(b[:,1]-min(y,yN-.1))<.3]; zb=m[:,2].min(); wd=1.28*(1-t)**.75+.05; bul=(.42+.3*np.sin(np.pi*min(1,t*1.2)))*(1-u**2)**.6*(1-t*.55); rows.append(np.stack([u*wd,np.full(n,y)+.15*(u**2)*(1-t),zb-.2-bul+.75*np.abs(u)**2.2*(1-t)],1)); w=np.zeros((n,NB)); w[:,I('Chest')]=1; ws.append(w)
    return twin(strip('cowl',rows,ws,size))
def sash(p,J,top,bot,size):
    n=33; rows=[];ws=[]; q0,D=hullring(p,TOR&(np.abs(p[:,0])<2.4),top-.5,97,.33); a=np.linspace(0,2*np.pi,97); I=BN.index
    for k in range(9):
        t=k/8; ang=np.linspace(-2.2,1.25,n)*(1-.12*t); rad=np.interp(ang%(2*np.pi),a,np.hypot(q0[:,0],q0[:,2]-np.median(q0[:,2])))*(1+.2*t)+.06*np.sin(ang*7)*t; L=(bot+.3-top)*(.55+.45*np.cos((np.linspace(-2.2,1.25,n)-.1)*.9)); q=np.stack([np.sin(ang)*rad,top-.1+L*t,np.median(q0[:,2])+np.cos(ang)*rad],1); rows.append(q); w=np.zeros((n,NB)); s=sm(-.9,.9,q[:,0]); l=.6*sm(0,.5,t); w[:,I('Hips')]=1-l; w[:,I('LegL')]=l*(s if J[I('LegL')][0]>0 else 1-s); w[:,I('LegR')]=l-w[:,I('LegL')]; ws.append(w)
    r=strip('sash',rows,ws,size)
    return twin(r)
def line(d,w): return sm(w,w*.35,np.abs(d))
def hairpaint(o,q,P,b,hr,dark,top):
    g=b[...,:3].mean(2); a=b.copy()
    if q.name=='lash': a[...,:3]=.03; return {'c':a,'r':.7}
    if q.name=='brow': a[...,3]=np.clip(a[...,3]*(2.1 if o['g']=='male' else 2.4),0,1); a[...,:3]=(H(dark)*.5+.04)*(.5+g[...,None]); return {'c':a,'r':.8}
    m=b[...,3]>.3; g=g/max(g[m].mean() if m.any() else 1,1e-3); c1,c2=H(hr[1])**1,H(hr[2] if len(hr)>2 else hr[1]); t=sm(.55,1.5,g)*.6
    if q.name=='spk': t=np.clip(t*.5+sm(.2,1.0,(.93-uvv(q,b.shape))/.42)*.9,0,1)
    if q.name=='cap': t=t*.3
    if 'braid' in hr[0]: t=(vn(P,1.1,3)>.56)*1.
    a[...,:3]=(c1*(1-t[...,None])+c2*t[...,None])*np.clip(g,.25,1.9)[...,None]**.75; r={'c':a,'r':.45,'h':(g-1)*.012}
    return r
def uvv(q,s): # root-to-tip coordinate of the lock texture
    v0,v1=q.uv[:,1].min(),q.uv[:,1].max(); return np.broadcast_to(np.linspace(v1,v0,s[0])[:,None],s[:2])
def flame(P,t,c):
    """Painted fire: hot near t=1, dying out towards t=0"""
    q=P*np.array([1,.5,1]); w=np.stack([fbm(q,1.3,3,5),fbm(q,1.3,3,9),fbm(q,1.3,3,13)],-1)-.5; f=1-np.abs(fbm(q+w*1.5,1.5,3,2)-.47)*5.2; v=f*.62+t*.62-.72; m=sm(.0,.06,v); k=sm(.03,.6,v)[...,None]; col=np.where(k<.5,H(c[0])*(1-k*2)+H(c[1])*k*2,H(c[1])*(2-k*2)+H(c[2])*(k*2-1)); return m,col,m*(.25+.75*k[...,0])
def cloth(b,c,k=.8,solid=None):
    g=lum(b); m=g[g>.02].mean() if (g>.02).any() else 1; return H(c)[None,None]*np.clip(g/m,.25,1.7)[...,None]**k
def folds(P,a=1.): w=fbm(P,.55,2,4)-.5; return (np.abs(fbm(P*np.array([1,1.6,1])+w[...,None]*2.,.8,3,1)-.5)*-.16+.03*fbm(P,5,2,8))*a
def leather(P): return .012*fbm(P,9,2,3)+folds(P,1.1)
def paint(o,q,P,N,b,L):
    n=q.name; yW,yC,yN,yK,yA,belt,sx,cz,arm,J=[L[k] for k in('yW','yC','yN','yK','yA','belt','sx','cz','arm','J')]; x,y,z=P[...,0],P[...,1],P[...,2]; ax=np.abs(x); S=P.shape[:2]; t=arm(P); sl=(ax>sx*.98)&(t>-.1); front=N[...,2]>.15; one=np.ones(S); weave=0*x
    def put(c,m,k): return c*(1-m[...,None])+(H(k) if np.isscalar(k) else k)*m[...,None]
    if n in('head','skin'):
        c=b*H(o['tone']); r=np.full(S,.52); gl=0; ht=.006*fbm(P,16,2,1); h1=L['hd']; nose=L['nose']; ey=L['eyey']; lip=sm(.1,.2,b[...,0]-b[...,1]*1.35)
        if n=='head':
            bd=o.get('beard',0) or o.get('stub',0)*.45
            if bd:
                zE=L['zE']; v=(y-L['chin'])/(nose[1]-L['chin']); hairs=0; m=np.maximum(sm(.5,.34,v+.16*sm(.1,.4,hairs)),sm(.36,.5,ax)*sm(.86,.6,v-.5*sm(.5,.85,ax))); m=np.maximum(m,line(v-.71,.12)*sm(.4,.28,ax)); m=m*(1-sm(.3,.2,ax)*line(v-.5,.17)*.95)*sm(-.75,-.25,v)*sm(zE-.05,zE+.3,z); hairs=fbm(P*np.array([1,.35,1]),22,2,4); m=np.clip(m*(.55+hairs*.9),0,1)*bd; c=put(c,np.clip(m,0,.93),H(0x14100e)); ht=ht+m*.02*hairs; r=r+.25*m
            if o.get('hair') and o['hair'][0] not in('bun',): zE=L['zE']; m=sm(ey+.62,ey+.95,y)*.9+sm(zE-.1,zE-.5,z)*sm(yN+.9,yN+1.2,y)*.9; c=put(c,np.clip(m,0,.9),H(o['hair'][1])*.6)
            if o['g']=='female': c=put(c,lip*.35,0xb02a3a); r=r-lip*.2
            c=c*(1-.0*one[...,None])
        if o.get('tat') and n=='skin':
            k=fbm(P*np.array([1,1,1]),1.5,3,21); sw=np.abs(k-.5); m=(sm(.035,.02,sw)+sm(.085,.07,np.abs(sw-.11))*.8)*(x>sx*.55 if o.get('bare') else ax>sx*.9)*sm(1.05,.95,t)*sm(yC-1.2,yC-.4,y+ax*.25); m=np.clip(m,0,1)*.82; c=put(c,m,H(0x1a2226))
        if o.get('neckl') and n=='skin':
            d=np.hypot(x/1.25,(y-(yN+.1))/1.55); m=line(d-1,.075)*(z>cz)*(y<yN+.3); bead=.6+.4*np.sin(np.arctan2(x,y-yN)*60); c=put(c,m,H(o['neckl'])*bead[...,None]); return {'c':c,'r':np.where(m>.5,.3,r),'m':m>.5,'h':ht+m*.06}
        return {'c':c,'r':r,'h':ht}
    if n=='eyes': return {'c':b,'r':.08}
    if n=='shoes': return {'c':cloth(b,o['shoes'][1],.9)*1.05 if o['shoes'][0]!='shoes05' or 1 else b,'r':.5}
    if n=='hat': c=cloth(b,o['fedora'],.6); m=line(y-(y[y!=0].min()+.62 if (y!=0).any() else 0),.14); return {'c':put(c,m*0,K),'r':.9,'h':weave}
    if n=='legs' or n=='one':
        up=(y>belt-.02) if n=='one' else np.zeros(S,bool); c=cloth(b,o['legs'],.75); s=o.get('lstripe'); h=0*y
        if s: yy=[J[BN.index(k)][1] for k in('FootL','ShinL','LegL')]; lx=np.interp(y,yy,[abs(J[BN.index(k)][0]) for k in('FootL','ShinL','LegL')]); lz=np.interp(y,yy,[J[BN.index(k)][2] for k in('FootL','ShinL','LegL')]); an=np.abs(np.arctan2(z-lz,ax-lx+.12)); m=sm(.34,.3,an); m2=sm(.17,.14,an); c=put(put(c,m,s[1]),m2,s[0])
        kn=line(y-yK,.55)*(z>J[BN.index('ShinL')][2])*front; h=h+kn*.02+.012*line(np.abs(y-yK)-.55,.05)*front; c=c*(1-.18*line(np.abs(y-yK)-.55,.04)*front)[...,None]
        if n=='one': 
            t2=cloth(b,o['top'] or K,.8); c=np.where(up[...,None],t2,c)
        r=np.full(S,.84); fz=o.get('fuzz'); 
        if fz: h=h+.05*fbm(P,9,2,6); r[:]=.97
        return {'c':c,'r':r,'h':h+weave}
    if n=='top':
        c=cloth(b,o['top'],.3 if lum(H(o['top']))>.5 else .8); gl=0*y; h=weave*1.; r=np.full(S,.86)
        if o.get('sleeve') is not None: m=sm(sx*1.0,sx*1.04,ax); c=put(c,m,cloth(b,o['sleeve'],.8)); h=h-line(ax-sx*1.02,.05)*.03
        if o.get('tt'): m=line(np.hypot(x/.78,(y-yN-.35)/.9)-1,.08)*front+line(t-.36,.03)*(ax>sx)+line(y-(yW+.05),.08); c=put(c,np.clip(m,0,1),o['tt'])
        if o.get('cross'): u,v=x-.75,y-(yC+.35); m=((np.abs(u)<.07)&(np.abs(v)<.24)|(np.abs(v)<.07)&(np.abs(u)<.24))&front; c=put(c,m*1.,o['cross'])
        if o.get('mark'): # brush strokes on the chest
            u,v=x/.95,(y-(yC+.45))/1.15; br=vn(P,7,3)*.06; m=0
            for a,bb,c_,d,w in((-.55,.62,.55,.72,.09),(0,.95,-.05,.1,.1),(-.6,.25,.6,.3,.09),(-.1,.1,-.62,-.75,.1),(.05,.1,.62,-.7,.1),(-.35,-.28,.4,-.22,.07)): 
                A=np.array([a,bb]);D=np.array([c_,d])-A; s=np.clip(((u-A[0])*D[0]+(v-A[1])*D[1])/(D@D),0,1); m=np.maximum(m,np.hypot(u-A[0]-D[0]*s,v-A[1]-D[1]*s)<w*(1.1-.5*s)+br-.03)
            c=put(c,m*(z>cz)*1.,o['mark'])
        if o.get('belly'): m=sm(1.15,.95,np.hypot(x/1.5,(y-(yC-1.0))/2.1))*(z>cz); c=put(c,m,o['belly'])
        if o.get('fuzz'): h=h+.06*fbm(P,9,2,6); r[:]=.97; c=c*(.85+.3*fbm(P,11,2,2))[...,None]
        if o.get('jacket') or o.get('vest'): c=c*(.72+.28*sm(.95,.3,ax/1.0))[...,None]
        return {'c':c,'r':r,'h':h,'glow':gl}
    if n=='jk':
        c=cloth(b,o['jk'][0],.8); m=line(t-.93,.04)*(ax>sx)+line(y-(yW-.25),.06)*0; c=put(c,np.clip(m,0,1),o['jk'][1]); return {'c':c,'r':.6,'h':leather(P)*.7}
    if n=='collar': 
        v=np.broadcast_to(np.linspace(0,1,S[0])[:,None],S); jk=o['jacket']; inn=v<.52; c=np.where(inn[...,None],H(jk['l']),H(jk['c']))*(.8+.4*fbm(P,3,2))[...,None]; return {'c':c,'r':.5,'h':leather(P)*.5}
    if o.get('robe') and n in('jacket','robe','cowl'):
        a,d=o['robe'][:2]; c=np.ones(S+(3,))*H(a)*(.84+.3*fbm(P,1.6,3))[...,None]; h=folds(P)*.8+weave
        if n=='robe': u=np.broadcast_to(np.linspace(0,1,S[1])[None],S); v=np.broadcast_to(np.linspace(0,1,S[0])[:,None],S); X=np.where(z>cz+.1,ax,9.); ed=(v-1)*9; ang=u*6.283
        elif n=='jacket': X=np.where(front,ax,9); ed=np.full(S,-9.); ang=x*.55
        else: X=np.full(S,9.); ed=np.full(S,-9.); ang=x*.9
        if o.get('stripe'): c=put(c,(np.sin(ang*26)>.35)*.8,o['stripe']); c=put(c,(np.abs(np.sin(ang*13))<.12)*.5,d)
        if o.get('brocade'): q=np.sin(ang*16)*np.sin(y*5.2); q2=np.sin(ang*32+1)*np.sin(y*10.4); c=put(c,np.clip((np.abs(q)>.72)*.55+(q2>.8)*.35,0,1),o['brocade'])
        bt=(np.hypot(X,((y*3.2)%1-.5)/3.2)<.062); m=line(X-.17,.035)+line(X-.27,.02)+bt*1.+line(ed+.32,.06)+line(ed+.5,.025)
        if n=='jacket': m=m+line(y-(yN+.0),.09)+sm(.93,.94,t)*sm(.985,.975,t)*(ax>sx)+line(t-.9,.008)*(ax>sx)
        if n=='cowl': v=np.broadcast_to(np.linspace(0,1,S[1])[None],S); m=line(np.minimum(v,1-v)-.03,.03)
        m=np.clip(m,0,1); return {'c':put(c,m,d),'r':np.where(m>.5,.45,.9),'h':h+m*.035}
    if n=='jacket':
        jk=o['jacket']; c=np.ones(S+(3,))*H(jk['c'])*(.78+.44*fbm(P,2.2,3,2))[...,None]; h=leather(P) if jk.get('lea') else folds(P)+weave; r=np.full(S,.42 if jk.get('lea') else .78); me=np.zeros(S); gl=np.zeros(S); gap=L['gp'](y); dz=ax-gap; f=front&(z>cz+.3)
        low=L['low']
        # ribbed cuffs and hem, seams, pockets, zip
        cf=sm(.885,.895,t)*(ax>sx); hm=sm(low+.42,low+.38,y)*(ax<sx*1.2); rb=np.sin((np.arctan2(z-cz,x)*38 if 0 else (x+z)*26)); m=np.maximum(hm,0); c=put(c,np.clip(m+cf,0,1),H(jk['l'] if not jk.get('lea') else jk['c'])*.8); h=h+m*.007*rb+cf*.02*np.sin(y*40)
        seam=line(ax-sx*.97,.03)*(N[...,1]>-.1)+line(y-(yC+.55),.03)*(ax<sx)*(ax>gap+.25)+line(t-.48,.008)*(ax>sx); h=h-.03*np.clip(seam,0,1); c=c*(1-.35*np.clip(seam,0,1))[...,None]
        u,v=(ax-gap-.95),(y-(low+1.15)); pk=np.maximum(np.abs(u)-.42,np.abs(v)-.42); m=line(pk,.035)*f; h=h+(pk<0)*f*.025-.02*m; c=c*(1-.35*m)[...,None]
        if jk.get('stripe'):
            o1=(ax>sx*.72)&(N[...,1]>.25); w=np.abs(z-cz+.1); m=sm(.3,.26,w)*o1; c=put(c,m,jk['stripe'][0]); nt=((np.floor(t*9)+.5)/9-t)*9; bl=(np.abs(nt)<.33)*sm(.17,.14,w)*o1; c=put(c,bl*1.,jk['stripe'][1])
        if jk.get('trim'): m=line(dz-.28,.07)*f+line(t-.55,.03)*(ax>sx)+line(t-.62,.012)*(ax>sx); c=put(c,np.clip(m,0,1),jk['trim'])
        if jk.get('fl'):
            tt=np.maximum(sm(-.05,1.0,t)*(ax>sx*.9)*.9,sm(yC+.6,low,y)*.86*(x<.2)*sm(.0,.5,ax)); m,fc,g=flame(P,tt,jk['fl']); m=m*(1-hm*.6); c=put(c,m,fc); gl=g*m*(.95 if 1 else 0)*sm(.25,.8,tt); r=r+.1*m
            u,v=x+gap+.72,y-(yC+.1); b1=np.maximum(np.abs(u+.15*v)-.42,np.abs(v-.12*u)-.13)<0; c=put(c,b1*f*.9,H(0xdadde2)); 
        zp=line(dz-.1,.06)*f; c=put(c,zp,H(0xb9bec6 if jk.get('lea') else 0xe8e8e8)*(.5+.5*(np.sin(y*55)>0))[...,None]); me=(zp>.5)&bool(jk.get('lea')); h=h+zp*.03; r=np.where(me,.35,r)
        back=N[...,2]<-.3; bb=np.hypot(x/1.0,(y-(yC-.1))/1.0); 
        if jk.get('lea') or jk.get('stripe'): u,v=-x/.85,(y-(yC+.45))/1.1; fm=((np.abs(u+.55)<.2)&(np.abs(v)<1)|(np.abs(v-.8)<.2)&(u>-.75)&(u<.75)|(np.abs(v-.05)<.17)&(u>-.75)&(u<.45))&back; c=put(c,fm*1.,jk['l'])
        return {'c':c,'r':r,'m':me*1.,'h':h,'glow':gl}
    if n=='vest':
        a,d=o['vest']; c=np.ones(S+(3,))*H(a)*(.8+.4*fbm(P,2.5,3))[...,None]; h=folds(P)*.5+weave; f=front&(z>cz); me=np.zeros(S)
        if o.get('tacv'):
            for (u0,v0,w_,h_) in((-.95,yC-1.0,.4,.55),(0,yC-1.0,.4,.55),(.95,yC-1.0,.4,.55),(-.7,yC+.25,.5,.3),(.75,yC+.3,.42,.25)): pk=np.maximum(np.abs(x-u0)-w_,np.abs(y-v0)-h_); m=f&(pk<0); h=h+.09*sm(.0,-.08,pk)*f; c=put(c,line(pk,.05)*f,H(a)*.35); c=put(c,(line(y-(v0+h_*.45),.045)*m),d)
            m=line(np.sin(y*9)*.1,.02)*~f*0; c=put(c,line(ax-1.25,.1)*(y>yC+.2),d)
        else: m=line(ax-L['gp' if 'gp' in L else 'sx'](y)-.1 if callable(L.get('gp')) else ax-.7,.08)*f; c=put(c,m,d); h=h+m*.03; c=put(c,line((y-(yC-.9)),.05)*f*(ax>.8),d)
        return {'c':c,'r':.7 if o.get('tacv') else .5,'h':h,'m':me}
    if n=='coat':
        v=np.broadcast_to(np.linspace(0,1,S[0])[:,None],S); u=np.broadcast_to(np.linspace(0,1,S[1])[None],S); c=np.ones(S+(3,))*H(o['coat'][0])*(.75+.5*fbm(P,1.8,3))[...,None]; e=np.minimum(u,1-u); m=line(e-.03,.012)+line(v-.965,.02)+line(e-.03-.14*v**2,.006)*(v>.3); return {'c':put(c,np.clip(m,0,1),o['coat'][1]),'r':.55,'h':leather(P)}
    if n=='robe':
        v=np.broadcast_to(np.linspace(0,1,S[0])[:,None],S); u=np.broadcast_to(np.linspace(0,1,S[1])[None],S); c=np.ones(S+(3,))*H(o['robe'][0])*(.84+.3*fbm(P,1.6,3))[...,None]*(1-.07*(np.sin(u*260)>.3))[...,None]; e=np.minimum(u,1-u); m=line(e-.008,.008)+line(v-.97,.012); return {'c':put(c,np.clip(m,0,1),o['robe'][1]),'r':.92,'h':folds(P)*1.3+m*.02}
    if n=='sash':
        v=np.broadcast_to(np.linspace(0,1,S[0])[:,None],S); u=np.broadcast_to(np.linspace(0,1,S[1])[None],S); a,g_,k_=o['sash']; c=np.ones(S+(3,))*H(k_); red=(u>.42)&(u<.92); c=np.where(red[...,None],H(a),c)*(.75+.5*fbm(P,1.5,3))[...,None]; w=np.stack([vn(P,1.3,2),vn(P,1.3,7)],-1); cu=np.abs(np.sin((u*9+w[...,0]*2.4))*np.cos(v*7+w[...,1]*2.6)); m=sm(.12,.05,cu)*red*(v>.12); e=np.minimum(np.minimum(np.abs(u-.42),np.abs(u-.92)),np.minimum(u,1-u)); m=np.maximum(m,np.maximum(sm(.016,.01,e),sm(.955,.965,v))); return {'c':put(c,m,g_),'r':np.where(m>.5,.4,.75),'m':(m>.5)*1.,'h':folds(P)+m*.02}
    if n=='belt':
        v=np.broadcast_to(np.linspace(0,1,S[0])[:,None],S); a,d=o['belt']; c=np.ones(S+(3,))*H(a)*(.8+.4*fbm(P,4,2))[...,None]; f=z>cz; bk=f&(ax<.36); inn=f&(ax<.24)&(np.abs(v-.5)<.2); m=bk&~inn; st=line(np.abs(v-.5)-.3,.05)*.5; c=c*(1-.4*st)[...,None]; c=put(c,m*1.,d); rv=(np.abs(((ax*2.2)%1)-.5)<.12)&(np.abs(v-.5)<.12)&~bk; c=put(c,rv*1.,d); return {'c':c,'r':np.where(m|rv,.25,.5),'m':(m|rv)*1.,'h':m*.08+rv*.03}
    if n=='glove': a,d=o['glove']; c=np.ones(S+(3,))*H(a)*(.75+.5*fbm(P,3,3))[...,None]; m=sm(1.0,.985,t); kn=line(t-1.17,.03)*(N[...,1]>.2); c=put(c,np.clip(m+kn,0,1),d); g_=sm(.55,.75,fbm(P,2.2,3,4))*.8 if o.get('jacket',{}) and o['jacket'].get('fl') else 0*t; c=put(c,g_,d); return {'c':c,'r':.5,'h':leather(P)*.4+kn*.03,'glow':g_*.8}
    if n=='mask': ey=L['nose']; c=np.ones(S+(3,))*H(o['mask'])*(.85+.3*fbm(P,4,2))[...,None]; h=-.02*line(x,.03)+.02*np.sin((y-ey[1])*16+ax*2)*sm(.2,.7,ax)+weave; return {'c':c,'r':.62,'h':h}
    if n=='hood': c=np.ones(S+(3,))*H(o['hood'])*(.75+.5*fbm(P,1.8,3))[...,None]; return {'c':c,'r':.9,'h':folds(P,1.4)+weave}
    if n=='choker': return {'c':np.ones(S+(3,))*H(o['choker']),'r':.35,'h':0*y}
    return {'c':b}
if __name__=='__main__':
    for i in (sys.argv[1:] or HER): build(i)
