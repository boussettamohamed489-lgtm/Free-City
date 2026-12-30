import numpy as np,shlex
def load(fn):
    L=open(fn,errors='ignore').read().split('\n');M=[];O=[];i=0
    def obj(i,off,rot,par):
        name=par;tex=None;tr=(1,1);to=(0,0);V=[];S=[];cre=45;loc=np.zeros(3);r=np.eye(3);own=''
        i+=1
        while i<len(L):
            t=L[i].split()
            if not t: i+=1;continue
            k=t[0]
            if k=='name': own=L[i][5:].strip().strip('"');i+=1
            elif k=='data': i+=2
            elif k=='texture': tex=L[i][8:].strip().split('"')[1] if '"' in L[i] else t[1];i+=1
            elif k=='texrep': tr=tuple(map(float,t[1:3]));i+=1
            elif k=='texoff': to=tuple(map(float,t[1:3]));i+=1
            elif k=='crease': cre=float(t[1]);i+=1
            elif k=='loc': loc=np.array(list(map(float,t[1:4])));i+=1
            elif k=='rot': r=np.array(list(map(float,t[1:10]))).reshape(3,3).T;i+=1
            elif k=='numvert':
                n=int(t[1]);V=np.array([list(map(float,L[i+1+j].split()[:3])) for j in range(n)]).reshape(-1,3);i+=n+1
            elif k=='SURF':
                fl=int(t[1],16);i+=1;m=0
                while L[i].split()[0]!='refs': m=int(L[i].split()[1]);i+=1
                n=int(L[i].split()[1]);R=[L[i+1+j].split() for j in range(n)];i+=n+1
                if fl&15==0 and n>2:S.append((fl,m,[(int(a[0]),float(a[1])*tr[0]+to[0],float(a[2])*tr[1]+to[1]) for a in R]))
            elif k=='kids':
                n=int(t[1]);i+=1;R2=rot@r;o2=off+rot@loc
                if len(V): O.append(dict(name=own or par,tex=tex,V=(R2@V.T).T+o2,S=S,crease=cre))
                for _ in range(n): i=obj(i,o2,R2,own or par)
                return i
            else: i+=1
        return i
    while i<len(L):
        t=L[i].split()
        if t and t[0]=='MATERIAL':
            q=L[i][L[i].rfind('"')+1:].split();g=lambda k,n:list(map(float,q[q.index(k)+1:q.index(k)+1+n]));M.append(dict(rgb=g('rgb',3),trans=g('trans',1)[0]));i+=1
        elif t and t[0]=='OBJECT': i=obj(i,np.zeros(3),np.eye(3),'')
        else: i+=1
    return M,O
SRC=dict(f16='f16/Models/f16.ac',f18='f18/Models/f18.ac',f35='F-35B/Models/F-35B.ac',f15='F-15/Models/f15c.ac',typhoon='eurofighter/Models/typhoon.ac',f22='Lockheed-Martin-FA-22A-Raptor/Models/Lockheed-Martin-FA-22A-Raptor.ac',mig29='Mig-29/Models/mesh_airframe.ac',su37='SU-37/Models/SU-37-005-125h.ac',su33='Sukhoi-Su-33/Models/su33.ac',a10='A-10/Models/A10-004-015l3.ac')
if __name__=='__main__':
    import sys
    for k in sys.argv[1:] or SRC:
        M,O=load('fg/'+SRC[k]);A=np.concatenate([o['V'] for o in O]);print('##',k,len(O),A.min(0).round(1),A.max(0).round(1),[m['trans'] for m in M if m['trans']>0][:4])
        for o in sorted(O,key=lambda o:-len(o['S'])): 
            tr=sum(len(s[2])-2 for s in o['S'])
            if tr: b=o['V'];print(f"{o['name'][:26]}:{tr}:{(o['tex'] or '-')[-14:]}:{b[:,0].min():.1f}..{b[:,0].max():.1f}/{b[:,1].min():.1f}..{b[:,1].max():.1f}/{abs(b[:,2]).max():.1f}",end=' | ')
        print()
