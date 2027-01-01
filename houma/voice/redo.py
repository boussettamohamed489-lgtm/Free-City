# python rec2.py : every line in a Moroccan voice; two takes, the clearer one (Whisper listens) stays.
import sys; sys.argv=['x','0']; from syn import *; import hashlib,subprocess; os.chdir('/tmp/claude-0/s/968159867301/scratchpad/tts'); exec(open('asr.py').read().split('L=[l for')[0])
V=json.load(open('../hf/voices.json')) # who: [speaker, recording, speed, pitch]
L=json.load(open('../maroc/voice/lines.json')); O='../hf/v/'; os.makedirs(O,exist_ok=True); P0='../hf/rec.json'; SH=os.environ.get('SH','0'); N=int(os.environ.get('N','1')); P=P0 if N<2 else f'../hf/rec_{SH}.json'; D={}
for q in {P0,P}: D.update(json.load(open(q)) if os.path.exists(q) else {})
def fx(a,p):
    i=np.flatnonzero(np.abs(a)>.02*np.abs(a).max()); a=a[max(0,i[0]-700):i[-1]+2600]
    if p!=1: n=int(len(a)/p); a=np.interp(np.arange(n)*p,np.arange(len(a)),a)
    return a/np.sqrt((a[np.abs(a)>.02]**2).mean())*.12
first={'akh','mmi','narr','amine','mbarek','karim','ilyas','omar','police'}; L.sort(key=lambda l:l[0] not in first); L=L[int(SH)::N]
L=[('akh','19 عام.'),('f','شكون عطاك البيرمي نتا؟!')]; ALT={'19 عام.':'عندي تسعطاش لعام.'}; P='../hf/rec_re.json'; D={}
for w,x in L:
    s,u,sp,p=V[w]; R=ref(u,s); best=None
    for k in range(3,8):
        a,sr=say(ALT.get(x,x),R,speed=sp/p*(1 if k&1 else .9),seed=k+1); b=fx(a,p); h=' '.join(z.text for z in m.transcribe(resample_poly(b,2,3).astype('float32'),language='ar',beam_size=2)[0]); c=cer(cl(norm(ALT.get(x,x))),cl(h))
        print(x,k,round(c,2),round(len(b)/sr,2),h,flush=True)
        if best is None or c<best[0]: best=(c,b,h)
        if c<.2 : break
    c,b,h=best; f=hashlib.md5(('3'+w+x).encode()).hexdigest()[:8]; sf.write(f'/tmp/v2_{SH}.wav',np.clip(b,-.99,.99),sr)
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'/tmp/v2_{SH}.wav','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120:makeup=1.6,equalizer=f=3200:t=q:w=1:g=2,alimiter=limit=.95','-ar','48000','-ac','1','-c:a','libopus','-b:a','44k',O+f+'.ogg'],check=True); D[w+'|'+x]=[f,round(len(b)/sr,2),round(c,2),h]; json.dump(D,open(P,'w'),ensure_ascii=False)
print('done')
