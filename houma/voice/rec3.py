# The story again: twice the steps, a tighter pace, two takes and the smoother, clearer one stays.   SH=0 N=2 python rec3.py
import sys; sys.argv=['x','0']; from syn import *; from smooth import smooth,trim; import syn,inspect,hashlib,subprocess
src=inspect.getsource(syn.say).replace('1.6*len','.75*len').replace('nfe=16','nfe=32'); assert '.75' in src; exec(src,syn.__dict__); say=syn.say
B=os.getcwd() if os.path.exists('voices.json') else os.path.dirname(os.path.abspath(__file__)); os.chdir(B+'/../tts'); exec(open('asr.py').read().split('L=[l for')[0])
V=json.load(open(B+'/voices.json')); RS=json.load(open(B+'/rec_sm.json')); L=[l for l in json.load(open(B+'/../maroc/voice/lines.json')) if l[0]+'|'+l[1] not in RS or l[0] in('akh','mmi','karim','ilyas','narr','omar','mbarek','amine')]
L.sort(key=lambda l:l[0]+'|'+l[1] in RS); SH=int(os.environ.get('SH',0)); N=int(os.environ.get('N',1)); O=B+'/v3/'; os.makedirs(O,exist_ok=True); P=f'{B}/rec3_{SH}.json'; D=json.load(open(P)) if os.path.exists(P) else {}
ALT={'19 عام.':'عندي تسعطاش لعام.'}
for w,x in [l for i,l in enumerate(L) if int(hashlib.md5((l[0]+l[1]).encode()).hexdigest(),16)%N==SH]:
    if w+'|'+x in D or any(w+'|'+x in json.load(open(f'{B}/rec3_{j}.json')) for j in range(N) if os.path.exists(f'{B}/rec3_{j}.json')): continue
    s,u,sp,p=V[w]; R=ref(u,s); best=None; X=ALT.get(x,x)
    for k in range(3):
        a,sr=say(X,R,speed=sp/p*1.02,seed=k+11); a=trim(a,sr)
        if p!=1: n=int(len(a)/p); a=np.interp(np.arange(n)*p,np.arange(len(a)),a)
        b,nr,sec=smooth(a,sr); b=b/np.sqrt((b[np.abs(b)>.02*np.abs(b).max()]**2).mean())*.12; h=' '.join(z.text for z in m.transcribe(resample_poly(b,2,3).astype('float32'),language='ar',beam_size=2)[0]); c=cer(cl(norm(X)),cl(h)); sc=c+.04*max(0,nr-len(re.findall(r'[،.؟!…](?=.)',X)))
        if best is None or sc<best[0]: best=(sc,c,b,h,nr)
        if best[0]<(.13 if k==0 else .22): break
    sc,c,b,h,nr=best; f=hashlib.md5(('v3'+w+x).encode()).hexdigest()[:8]; t=f'/tmp/v3_{SH}.wav'; sf.write(t,np.clip(b,-.99,.99),sr)
    subprocess.run(['ffmpeg','-y','-v','error','-i',t,'-af','highpass=f=70,equalizer=f=240:t=q:w=1:g=1,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=2:attack=15:release=200:makeup=1.5,alimiter=limit=.95','-ar','48000','-ac','1','-c:a','libopus','-b:a','64k',O+f+'.ogg'],check=True); D[w+'|'+x]=[f,round(len(b)/sr,2),round(c,2),h,nr]; json.dump(D,open(P,'w'),ensure_ascii=False)
print('done',len(D))
