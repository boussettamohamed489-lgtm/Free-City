import sys,re,json,unicodedata,glob
from faster_whisper import WhisperModel
import soundfile as sf,numpy as np
from scipy.signal import resample_poly
def wav(p):
    a,r=sf.read(p,dtype='float32'); return resample_poly(a,160,441).astype('float32')
m=WhisperModel('wm',device='cpu',compute_type='int8',cpu_threads=2)
def cl(s): s=re.sub('[\u064b-\u0652]','',s); s=re.sub('[أإآ]','ا',s).replace('ة','ه').replace('ى','ي'); return re.sub('[^\u0621-\u064a]','',s)
def cer(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,y in enumerate(b,1): q.append(min(q[-1]+1,p[j]+1,p[j-1]+(x!=y)))
        p=q
    return p[-1]/max(1,len(a))
L=[l for l in json.load(open('../maroc/voice/lines.json')) if l[0] in('akh','mmi')]
for v in sys.argv[2:]:
    s=0;n=0
    for i in range(int(sys.argv[1])):
        h=' '.join(z.text for z in m.transcribe(wav(f'o2/{v}_{i}.wav'),language='ar',beam_size=3)[0]); c=cer(cl(L[i][1]),cl(h)); s+=c;n+=1; print(v,i,round(c,2),L[i][1],'=>',h)
    print('MEAN',v,round(s/n,3))
