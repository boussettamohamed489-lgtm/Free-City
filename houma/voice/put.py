# installs the new recordings in the game; refuses while a line is missing
import json,os,sys,shutil,glob
H=os.path.dirname(os.path.abspath(__file__)); D={}
for p in ('rec.json','rec_0.json','rec_1.json','rec_re.json'):
    if os.path.exists(f'{H}/{p}'): D.update(json.load(open(f'{H}/{p}')))
L=json.load(open(H+'/../maroc/voice/lines.json')); K=['|'.join(l) for l in L]; miss=[k for k in K if k not in D or not os.path.getsize(f'{H}/v/{D[k][0]}.ogg')]
c=[D[k][2] for k in K if k in D]; print(len(K),'missing',len(miss),'mean',round(sum(c)/len(c),3),'seconds',round(sum(D[k][1] for k in K if k in D)))
for k in K:
    if k in D and D[k][2]>.35: print(D[k][2],D[k][1],k,'=>',D[k][3])
if miss or len(sys.argv)<2: sys.exit(bool(miss))
A=H+'/../maroc/game/assets/v/'
for f in glob.glob(A+'*.ogg'): os.remove(f)
for k in K: shutil.copy(f'{H}/v/{D[k][0]}.ogg',A)
json.dump({k:D[k][:2] for k in K},open(A+'index.json','w'),ensure_ascii=False,separators=(',',':')); print('in',len(os.listdir(A))-1)
