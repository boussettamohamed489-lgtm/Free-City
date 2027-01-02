# The new takes where they are clearer, the smoothed old ones elsewhere.
import json,os,sys,shutil,glob,re
H=os.path.dirname(os.path.abspath(__file__)); D=json.load(open(H+'/rec_sm.json')); N={}
for p in glob.glob(H+'/rec3_?.json'): N.update(json.load(open(p)))
K=['|'.join(l) for l in json.load(open(H+'/../maroc/voice/lines.json'))]; src={}; keep=[]
for k in K:
    n=N.get(k); o=D.get(k); lim=max(1.5,len(k.split('|')[1])/5)
    if not o or n and n[2]<=o[2]+.06 and n[1]<lim*1.3: src[k]=('v3',n)
    else: src[k]=('v2',o); n and keep.append((k[:60],n[1:4],o[1:3]))
assert all(os.path.getsize(f'{H}/{d}/{r[0]}.ogg')>500 for d,r in src.values())
print('new',sum(d=='v3' for d,_ in src.values()),'of',len(N),'total',len(K),'mean cer',round(sum(r[2] for _,r in src.values())/len(K),3)); [print('kept old',*x) for x in keep]
if len(sys.argv)>1:
    A=H+'/../maroc/game/assets/v/'
    for f in glob.glob(A+'*.ogg'): os.remove(f)
    for d,r in src.values(): shutil.copy(f'{H}/{d}/{r[0]}.ogg',A)
    json.dump({k:r[:2] for k,(d,r) in src.items()},open(A+'index.json','w'),ensure_ascii=False,separators=(',',':')); print('in',len(os.listdir(A))-1)
