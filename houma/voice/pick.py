from syn import *
C={'mmi':[('F2',u) for u in('doda_002152','doda_002631','doda_002500','doda_002000')],'akh':[('M1',u) for u in('doda_006579','doda_006177','doda_004482','doda_002731')],'police':[('M3',u) for u in('doda_001889','doda_001233','doda_001990','doda_001002')],'m':[('M2',u) for u in('doda_012338','doda_002853','doda_003157','doda_002802')],'f':[('F1','doda_000103'),('F1','doda_000156'),('F3','doda_005310'),('F3','doda_005000'),('F1','doda_000108')]}
F4=[r[6] for r in json.load(open('ref/index.json')) if r[0]=='F4']; C['of']=[('F4',u) for u in dict.fromkeys(F4)][:4]
L=json.load(open('../maroc/voice/lines.json')); os.makedirs('p',exist_ok=True); J=[]
for w,R in C.items():
    X=[x for k,x in L if k==w and 25<len(x)<60]; X=[X[0],X[len(X)//2],X[-1]]
    for s,u in R:
        for i,x in enumerate(X):
            a,sr=say(x,ref(u,s)); p=f'p/{w}_{u}_{i}.wav'; sf.write(p,a,sr); J.append([w,s,u,x,p]); json.dump(J,open('p/j.json','w'),ensure_ascii=False)
print('done')
