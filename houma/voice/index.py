import json,sys,os
T=sys.argv[1]; R={}
for i in '01': R.update(json.load(open(f'{T}/rec{i}.json')))
L=json.load(open(os.path.dirname(__file__)+'/lines.json')); miss=[l for l in L if '|'.join(l) not in R]
A=os.path.dirname(__file__)+'/../game/assets/v/'; I={k:v[:2] for k,v in R.items()}; json.dump(I,open(A+'index.json','w'),ensure_ascii=False,separators=(',',':'))
b=[v[2] for v in R.values()]; print(len(R),'missing',len(miss),'mean',round(sum(b)/len(b),3),'bytes',sum(os.path.getsize(A+v[0]+'.ogg') for v in R.values()),'secs',round(sum(v[1] for v in R.values())))
for k,v in R.items():
    if v[2]>.3: print(v[2],k,'=>',v[3])
