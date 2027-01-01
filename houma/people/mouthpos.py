import sys,json
from maroc import *
K=[k for k in BM['joints'] if 'oris' in k or 'jaw' in k]; print(K[:40],file=sys.stderr); R={}
for id,o in HER.items():
    q_=o.get('old',0); mw={}
    for age,a in (('young',1-q_),('old',q_)):
        if a:
            for k_,v_ in macro(o['g'],o['m'],o.get('wt',.5),.62 if o['g']=='male' else .6,o['race'],ideal=.9,age=age).items(): mw[k_]=mw.get(k_,0)+v_*a
    p=shape({**mw,**facew(o,id)}); R[id]={k:(p[BM['joints'][k]].mean(0)*.1).round(4).tolist() for k in K}
json.dump(R,open('mouth.json','w')); print({k:v for k,v in R['akh'].items()}); print({k:v for k,v in R['mmi'].items()}); print(list(R))
