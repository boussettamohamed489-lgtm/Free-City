# python rec.py shard shards : records the lines, listens to them, keeps the clearest take
import sys,json,os,hashlib,subprocess,numpy as np
sys.argv,A=[sys.argv[0],'0'],[int(x) for x in sys.argv[1:3]]
from say import *; from dar import dar; exec(open('asr.py').read().split('L=[l for')[0])
# voice: model speaker, speed, pitch, tremble, softness
V=dict(police=(6,1.1,.95,0,0),mmi=(4,.86,.965,.010,1),akh=(7,1.0,1.10,0,0),narr=(9,.92,1.0,0,0),karim=(5,1.05,1.05,0,0),ilyas=(8,1.05,1.10,0,0),omar=(6,1.02,1.03,0,0),mbarek=(9,.84,.92,.012,1),amine=(8,1.0,1.02,0,0),m=(5,1.05,.98,0,0),f=(0,1.05,1.03,0,0),om=(9,.88,.9,.012,0),of=(4,.9,.93,.012,0))
def fx(a,sr,p,tr,soft):
    n=int(len(a)/p); t=np.arange(n)*p
    if tr: k=np.arange(n)/sr; t=t+tr*sr/(2*np.pi*4.6)*np.sin(2*np.pi*4.6*k)*(.6+.4*np.sin(2*np.pi*.7*k))
    a=np.interp(np.clip(t,0,len(a)-1),np.arange(len(a)),a)
    e=np.abs(a)>.012*np.abs(a).max(); i=np.flatnonzero(e); a=a[max(0,i[0]-int(.03*sr)):i[-1]+int(.12*sr)]
    return a/np.sqrt((a[np.abs(a)>.02]**2).mean())*(.085 if soft else .11)
t=load(2); m.model  # whisper
L=json.load(open('../maroc/voice/lines.json')); O='../maroc/game/assets/v/'; os.makedirs(O,exist_ok=True); R=json.load(open(f'rec{A[0]}.json')); K={k for i in '01' for k in json.load(open(f'rec{i}.json'))}; L=[l for l in L if '|'.join(l) not in K]
for i,(w,x) in enumerate(L):
    if i%A[1]!=A[0]: continue
    sid,sp,p,tr,so=V[w]; best=None
    for k in range(4):
        a,sr=gen(t,dar(x),sid,sp/p*(1 if k<2 else .93),14); b=fx(a,sr,p,tr,so); h=' '.join(z.text for z in m.transcribe(resample_poly(b,160,441).astype('float32'),language='ar',beam_size=2)[0]); c=cer(cl(x).replace('عام',''),cl(h).replace('عام',''))
        if best is None or c<best[0]: best=(c,b,h)
        if c<.13: break
    f=hashlib.md5((w+x).encode()).hexdigest()[:8]; c,b,h=best; b=np.clip(b,-.98,.98); sf.write(f'/tmp/v{A[0]}.wav',b,sr)
    af='lowpass=f=7800,equalizer=f=250:t=q:w=1:g=2' if so else 'equalizer=f=2800:t=q:w=1:g=1.5'
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'/tmp/v{A[0]}.wav','-af',af+',alimiter=limit=.95','-ar','24000','-ac','1','-c:a','libopus','-b:a','28k',O+f+'.ogg'],check=True); R[w+'|'+x]=[f,round(len(b)/sr,2),round(c,2),h]
    json.dump(R,open(f'rec{A[0]}.json','w'),ensure_ascii=False)
print('done',A)
