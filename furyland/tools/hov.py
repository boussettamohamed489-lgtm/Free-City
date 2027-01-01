import json
r=json.load(open('tools/roof.json'))
for k,v in r.items():
    if 'HOVER' in k and len(v)>35:
        c={}
        for x,z,y,g in v: c.setdefault((round(x/12)*12,round(z/12)*12,g),[]).append(y)
        print(k,[(a,len(b),min(b),max(b)) for a,b in sorted(c.items(),key=lambda q:-len(q[1]))[:7]])
