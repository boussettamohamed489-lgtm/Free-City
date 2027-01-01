import sys,json; sys.argv=['x','0']; import os; os.chdir('/tmp/claude-0/s/968159867301/scratchpad/tts')
exec(open('asr.py').read().split('L=[l for')[0])
import collections
H='../hf/'; J=json.load(open(H+'p/j.json')); R=collections.defaultdict(list); 
for w,s,u,x,p in J:
    a,_=sf.read(H+p); h=' '.join(z.text for z in m.transcribe(resample_poly(a,2,3).astype('float32'),language='ar',beam_size=2)[0]); R[w,s,u].append(cer(cl(x),cl(h)))
for k,v in sorted(R.items(),key=lambda t:(t[0][0],sum(t[1]))): print(*k,round(sum(v)/len(v),2),[round(c,2) for c in v])
