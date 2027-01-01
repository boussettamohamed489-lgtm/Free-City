# snd.py out : builds the sounds of the game from recorded CC0 pieces and physically shaped blasts
import numpy as np,subprocess,sys,os; SR=44100; D='../dl/gse/x/package/public/sounds/'; O=sys.argv[1]; os.makedirs(O,exist_ok=True); rg=np.random.default_rng(7)
def load(f,ch=1): r=subprocess.run(['ffmpeg','-v','error','-i',D+f,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout; x=np.frombuffer(r,'f4').astype(float); return x if ch==1 else x.reshape(-1,2)
def save(n,x,q=5,pk=.97):
    x=np.asarray(x,float); m=np.abs(x).max(); x=x/m*pk if m>0 else x; ch=1 if x.ndim==1 else 2; subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libvorbis','-q:a',str(q),'-map_metadata','-1',f'{O}/{n}.ogg'],input=x.astype('<f4').tobytes(),check=True)
def filt(x,lo=0,hi=0,o=2):
    X=np.fft.rfft(x,axis=0); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones_like(f)
    if lo: g*=1/np.sqrt(1+(lo/np.maximum(f,1e-3))**(2*o))
    if hi: g*=1/np.sqrt(1+(f/hi)**(2*o))
    return np.fft.irfft(X*(g[:,None] if x.ndim==2 else g),len(x),axis=0)
def peak(x,f,q,db): X=np.fft.rfft(x); F=np.fft.rfftfreq(len(x),1/SR); g=10**(db/20*np.exp(-(np.log2(np.maximum(F,1)/f)*q)**2)); return np.fft.irfft(X*g,len(x))
def res(x,r): n=int(len(x)/r); return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def trim(x,th=.03): a=np.abs(x) if x.ndim==1 else np.abs(x).max(1); i=np.argmax(a>th*a.max()); return x[max(0,i-40):]
def fit(x,n): y=np.zeros((n,)+x.shape[1:]); m=min(n,len(x)); y[:m]=x[:m]; return y
def fade(x,t=.05): n=min(len(x),int(t*SR)); w=np.ones(len(x)); w[-n:]=np.linspace(1,0,n)**1.5; return x*(w[:,None] if x.ndim==2 else w)
def add(x,y,t=0,v=1): i=int(t*SR); m=min(len(x)-i,len(y)); x[i:i+m]+=y[:m]*v; return x
norm=lambda x:x/max(1e-9,np.abs(x).max()); T=lambda n:np.arange(n)/SR
REC=[norm(trim(load(f'opengameart/gunshot-{i}.mp3'))) for i in(1,2,3,4)]; REL=[norm(trim(load(f'opengameart/reload-{i}.mp3'))) for i in(1,2,3,4)]
def blast(dur,tp,body,f0,v=1): # the pressure wave of a muzzle and its turbulent gas
    n=int(dur*SR); t=T(n); w=(1-t/tp)*np.exp(-t/tp); w=w+.55*np.exp(-t/(tp*9))*np.sin(2*np.pi*f0*t*(1+1.2*np.exp(-t/.018)))
    nz=rg.standard_normal(n); hiss=filt(nz,900,12000)*np.exp(-t/(body*.32)); mid=filt(rg.standard_normal(n),160,2400)*np.exp(-t/body); low=filt(rg.standard_normal(n),45,260)*np.exp(-t/(body*1.7)); return norm(w)*1.25+norm(hiss)*.62+norm(mid)*.75+norm(low)*.7
def room(x,n,size,wet,hi): # first echoes from walls and ground, then the air itself
    y=np.zeros((n,2)); x=fit(x,n)
    for c in(0,1):
        ir=np.zeros(n); k=int(.0035*SR); ir[0]=1; ir[k+rg.integers(0,60)]+=.38
        for j in range(9): d=size*(.25+rg.random()*1.6)*(1+j*.35)/340*2; i=int(d*SR); ir[min(n-1,i)]+=wet*(.8**j)*rg.choice([-1,1])*.5
        t=T(n); tail=rg.standard_normal(n)*np.exp(-t/(size/90))*np.minimum(1,t/.02); tail=filt(tail,90,hi); ir+=tail/np.sqrt((tail**2).sum())*wet*1.1; N=2*n; y[:,c]=np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(ir,N),N)[:n]
    return y
sat=lambda x,k:np.tanh(x*k)/np.tanh(k)
# name: pulse length, body, low tone, recording, its speed, how much of it, mechanics, room, tail brightness, seconds, drive
W={'ar':(.0011,.052,92,2,1.06,.55,.3,26,3800,.95,2.3),'arh':(.0015,.07,76,3,.9,.65,.33,30,3200,1.05,2.6),'smg':(.0008,.036,125,2,1.3,.5,.34,18,4600,.7,2.1),'hg':(.0009,.04,118,3,1.22,.5,.36,20,4400,.75,2.1),'hgb':(.0016,.075,72,3,.84,.7,.25,30,3000,1.1,2.8),'sg':(.0021,.1,62,0,1.0,.7,.15,32,2600,1.25,3),'dmr':(.0014,.078,80,3,.95,.6,.3,38,3400,1.2,2.5),'sr':(.002,.11,58,1,.86,.75,.12,55,2600,1.9,3),'srb':(.0027,.14,46,0,.72,.8,.14,62,2100,2.1,3.3),'lmg':(.0013,.06,84,3,1.0,.6,.45,28,3300,.95,2.5),'mini':(.0009,.032,110,2,1.15,.5,.3,20,4200,.55,2.2)}
CL=lambda i,r,v:res(REL[i],r)*v
for k,(tp,body,f0,rc,sp,rv,me,sz,hi,dur,dr) in W.items():
    for v in range(3):
        j=1+(v-1)*.025; n=int(dur*SR); x=blast(dur,tp*j,body,f0*j); r=fit(res(REC[rc],sp*j),n)*np.exp(-T(n)/(dur*.34)); x+=norm(r)*rv*1.1; x=sat(norm(x),dr); y=room(x,n,sz,.34,hi)
        m=np.zeros(n); add(m,filt(CL(2,1.5*j,1),900,9000),.022,me); add(m,filt(CL(0,1.7*j,1),1200,9000),.05,me*.5); y+=m[:,None]*np.array([.8,1]); save(f'g_{k}{v}',fade(y*(1/(1+0*T(n)))[:,None],dur*.4),5.5)
for v in range(3): # silenced: no crack, gas and the moving bolt
    n=int(.5*SR); t=T(n); x=norm(filt(rg.standard_normal(n),250,2600)*np.exp(-t/.028))*.8+norm(np.sin(2*np.pi*150*t*(1+np.exp(-t/.01)))*np.exp(-t/.03))*.5; add(x,filt(CL(2,1.3+v*.05,1),700,8000),.012,.5); add(x,filt(CL(0,1.5+v*.05,1),900,8000),.045,.3); save(f'g_sup{v}',fade(room(x,n,9,.16,3000),.2),5)
for k,d,sz,hi in(('near',1.6,120,1500),('far',3.2,330,700),('big',3.8,420,520)): # the roll of a shot over the land, for shots some way off
    for v in range(2):
        n=int(d*SR); x=blast(d,.003,.12,55); x=filt(sat(norm(x),2),30,hi*1.6); y=room(x,n,sz,1.5,hi); a=np.minimum(1,T(n)/.006)[:,None]; save(f't_{k}{v}',fade(y*a,d*.5),4.5)
n=int(.7*SR); t=T(n); x=filt(rg.standard_normal(n),200,1500)*np.exp(-t/.06)+1.4*np.sin(2*np.pi*(70+190*np.exp(-t/.03))*t)*np.exp(-t/.09); add(x,norm(load('opengameart/pop-1.mp3')),0,.5); save('g_gl0',fade(room(sat(norm(x),1.8),n,20,.3,2200),.3))
for v in range(2): n=int(.5*SR); t=T(n); f=np.cumsum(260+2300*np.exp(-t/.05))/SR; x=np.sign(np.sin(2*np.pi*f))*.35*np.exp(-t/.07)+np.sin(2*np.pi*f*2.01)*np.exp(-t/.05)+.4*filt(rg.standard_normal(n),2000,9000)*np.exp(-t/.03)+.8*np.sin(2*np.pi*95*t)*np.exp(-t/.05); save(f'g_beam{v}',fade(room(norm(x),n,16,.3,5000),.2))
save('g_bow0',fit(norm(trim(load('opengameart/arrow-1.mp3'))),int(.7*SR)))
# bullets passing the ear
for v in range(4): n=int(.34*SR); t=T(n); c=.1+.02*v; g=np.exp(-((t-c)/.022)**2); f=np.cumsum(np.where(t<c,5200-500*v,2500-200*v))/SR; x=np.sin(2*np.pi*f)*.12*g+filt(rg.standard_normal(n),1500,8500)*g; i=int(c*SR)-60; x[i:i+50]+=np.linspace(2.4,-2.4,50); p=(t-c)/.05; pan=1/(1+np.exp(-p*(1 if v&1 else -1))); save(f'whiz{v}',np.c_[x*(1-pan),x*pan],5)
# handling: magazine out, magazine in, bolt back and forward, pump, shells, slide
def hand(n,L,d): x=np.zeros(int(d*SR)); [add(x,filt(CL(i,r,1),lo,11000),t,v) for i,r,t,v,lo in L]; save(n,room(fade(x,.05),len(x),3,.12,5000),5)
hand('r_out',[(2,1.1,0,.9,300),(1,1.1,.05,.5,400),(3,.9,.16,.4,300)],.55); hand('r_in',[(3,.85,.0,.6,200),(2,.8,.09,1,200),(2,.62,.115,.8,120)],.5); hand('r_bolt',[(0,1,.0,1,350),(2,1.35,.2,.9,500)],.7); hand('r_pump',[(0,.8,.0,1,200),(2,.9,.17,.9,250),(0,1.1,.19,.5,300)],.6); hand('r_shell',[(2,1.25,0,.8,400),(3,1.4,.05,.5,500)],.3); hand('r_empty',[(2,1.9,0,1,1200)],.15); hand('r_draw',[(3,1.2,0,.5,500),(2,1.5,.12,.5,600)],.4)
for i in range(3): x=norm(trim(load(f'freesound/casing-{i+1}.mp3'))); save(f'casing{i}',fade(filt(x[:int(.9*SR)],900,0),.2),4)
# feet on each kind of ground
for s,src,hi,lo in(('grass','grass',7000,90),('conc','concrete',9000,60),('wood','wood',8000,50),('snow','snow',9000,90),('sand','snow',2600,70)):
    for i in range(5): x=trim(load(f'impact-sounds/footstep_{src}_00{i}.mp3')); n=int(.34*SR); x=fit(norm(x),n); x+=.25*norm(filt(rg.standard_normal(n),60,220)*np.exp(-T(n)/.03)); save(f's_{s}{i}',fade(filt(x,lo,hi),.1),4)
for i in range(5): a=trim(load(f'impact-sounds/footstep_concrete_00{i}.mp3')); b=trim(load(f'impact-sounds/impactMetal_light_00{i}.mp3')); n=int(.4*SR); save(f's_metal{i}',fade(fit(norm(a),n)+.3*fit(norm(filt(b,200,3800)),n)*np.exp(-T(n)/.09),.1),4)
for i in range(4): x=norm(trim(load(f'opengameart/splash-{i+1}.mp3'))); save(f's_water{i}',fade(fit(res(x,1.15),int(.5*SR)),.2),4)
# a body that lands, jumps, climbs; cloth and gear
c=[norm(trim(load(f'rpg-audio/cloth{i}.mp3'))) for i in(1,2,3,4)]; 
for i in range(3): n=int(.5*SR); x=fit(norm(trim(load(f'impact-sounds/impactSoft_heavy_00{i}.mp3'))),n); add(x,c[i],.01,.5); add(x,filt(CL(3,1.1,1),700,7000),.03,.16); save(f'land{i}',fade(x,.15),4); n=int(.4*SR); x=fit(c[i+1],n)*.9; add(x,filt(CL(3,1.3,1),900,8000),.02,.14); save(f'jump{i}',fade(x,.15),4)
# what bullets do to things
for k,f in(('metal','impactMetal_medium'),('glass','impactGlass_medium'),('wood','impactWood_medium'),('stone','impactMining'),('flesh','impactPunch_medium'),('dirt','impactSoft_medium')):
    for i in range(3): x=norm(trim(load(f'impact-sounds/{f}_00{i}.mp3'))); n=int(.45*SR); x=fit(x,n); b=filt(rg.standard_normal(n),1200,9000)*np.exp(-T(n)/.012); x+=norm(b)*(.5 if k in('stone','metal','dirt') else .2); save(f'i_{k}{i}',fade(x,.2),4)
for i in range(2): # a grenade: crack, body, a long roll and falling earth
    d=3.6; n=int(d*SR); x=blast(d,.006,.34,38); add(x,norm(trim(load(f'sci-fi-sounds/explosionCrunch_00{i}.mp3'))),0,.8); add(x,norm(trim(load(f'sci-fi-sounds/lowFrequency_explosion_00{i}.mp3'))),0,1); x=sat(norm(x),3); y=room(x,n,150,.9,900); db=filt(rg.standard_normal(n),900,6000)*(rg.random(n)>.9985)*np.exp(-((T(n)-.9)/.5)**2); y+=norm(np.convolve(db,np.exp(-np.arange(400)/60),'same'))[:,None]*.1; save(f'boom{i}',fade(y,1.4),5.5)
# the air of each place, without a seam
def loopy(n,parts,d,q=3.5):
    m=int(d*SR); k=int(2*SR); y=np.zeros((m+k,2))
    for f,v,lo,hi in parts:
        x=load(f,2); x=x/max(1e-9,np.abs(x).max()); xf=min(int(.6*SR),len(x)//4); p=0; x=filt(x,lo,hi) if lo or hi else x
        while p<m+k: w=np.ones(len(x)); w[:xf]=np.linspace(0,1,xf)**.5; w[-xf:]=np.linspace(1,0,xf)**.5; add(y,x*w[:,None],p/SR,v); p+=len(x)-xf
    h=y[:k]*np.linspace(0,1,k)[:,None]**.5+y[m:m+k]*np.linspace(1,0,k)[:,None]**.5; y=np.r_[h,y[k:m]]; save(n,y,q,.8)
A='opengameart/'; loopy('l_day',[(A+'forest-1.mp3',.7,120,0),(A+'bird-1.mp3',.2,600,0),(A+'wind-1.mp3',.35,0,1800),(A+'leaves-1.mp3',.12,300,0)],40); loopy('l_night',[(A+'crickets-1.mp3',.6,500,0),('freesound/owl-1.mp3',.1,200,0),(A+'wind-2.mp3',.35,0,1200)],36); loopy('l_sea',[(A+'ocean_wave-1.mp3',.8,40,0),(A+'ocean_wave-2.mp3',.6,40,0),(A+'seagull-1.mp3',.12,500,0)],34); loopy('l_wind',[(A+'wind-3.mp3',.8,60,0),(A+'wind-1.mp3',.5,0,0)],26); loopy('l_heli',[(A+'helicopter-1.mp3',1,0,0)],12); loopy('l_fire',[(A+'campfire-1.mp3',1,0,0)],14); loopy('l_swim',[(A+'swim-1.mp3',1,0,0)],10)
# an engine as a row of firing strokes, at two loads
for nm,cyl,rpm,rough in(('eng_idle',4,900,.05),('eng_run',6,2600,.03),('moto',2,3200,.06)):
    d=4; n=d*SR; x=np.zeros(n); f=round(rpm/60*cyl/2*d)/d; ks=int(f*d)
    for i in range(ks): t0=(i+rg.normal(0,rough*.5))/f; a=1+.35*(i%cyl==0)+rg.normal(0,rough*3); m=int(.05*SR); t=T(m); s=a*(np.exp(-t/.004)*np.sin(2*np.pi*(95+20*(i%cyl))*t)+.5*np.exp(-t/.009)*np.sin(2*np.pi*48*t)+.25*np.exp(-t/.003)*rg.standard_normal(m)); j=(int(t0*SR)+np.arange(m))%n; np.add.at(x,j,s)
    X=np.fft.rfft(rg.standard_normal(n)); x=norm(x)+.12*norm(np.fft.irfft(X*np.exp(-np.fft.rfftfreq(n,1/SR)/900),n)); save(nm,sat(norm(x),1.7),4.5,.85)
for i in range(3): save(f'skid{i}',fade(norm(trim(load(f'freesound/tire_skid-{i+1}.mp3')))[:int(1.3*SR)],.5),4)
save('crash0',fade(norm(trim(load(A+'car_crash-1.mp3')))[:2*SR],.8),4.5); save('horn',fade(norm(trim(load(A+'car_horn-1.mp3')))[:SR],.3),4); save('start',fade(norm(trim(load(A+'car_start-1.mp3')))[:2*SR],.6),4); save('ice0',fade(norm(trim(load(A+'ice-1.mp3')))[:SR],.3),4); save('zip',norm(trim(load(A+'zipper-1.mp3'))),4); save('chute',fade(norm(trim(load(A+'wing_flap-1.mp3')))[:SR],.4),4); save('whoosh',norm(trim(load(A+'whoosh-1.mp3'))),4); save('splash',fade(norm(trim(load(A+'splash-2.mp3')))[:int(1.5*SR)],.5),4)
for i in range(3): save(f'swing{i}',norm(trim(load(A+f'whoosh-{i+2}.mp3'))),4)
