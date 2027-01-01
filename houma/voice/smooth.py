# Joins speech that stops too often: long silences are shortened, edges fade instead of being cut.
import numpy as np
def smooth(a,sr,long=.24):
    n=sr//100; m=len(a)//n; e=np.sqrt((a[:m*n].reshape(-1,n)**2).mean(1)); e=np.convolve(e,[.25,.5,.25],'same'); th=np.percentile(e,95)*.055; q=e<th; out=[]; i=0; last=0; xf=int(sr*.012)
    runs=[]; c=0
    for i,x in enumerate(list(q)+[False]):
        if x: c+=1
        else:
            if c*.01>long and i>c and i<m: runs.append((i-c,i))
            c=0
    y=a[:0]
    def join(y,b):
        if len(y)<xf or len(b)<xf: return np.concatenate([y,b])
        w=np.linspace(0,1,xf); return np.concatenate([y[:-xf],y[-xf:]*(1-w)+b[:xf]*w,b[xf:]])
    for s,t in runs:
        L=(t-s)*.01; keep=min(.3,.19+.1*(L-long)); h=int(keep*sr/2); y=join(y,a[last:s*n+h]) if len(y) else a[last:s*n+h]; last=t*n-h
    y=join(y,a[last:]) if len(y) else a[last:].copy(); f=int(.012*sr); g=int(.07*sr); y=y.copy(); y[:f]*=np.linspace(0,1,f); y[-g:]*=np.linspace(1,0,g)**1.5; return y,len(runs),sum((t-s)*.01 for s,t in runs)
def trim(a,sr):
    n=sr//100; m=len(a)//n; e=np.sqrt((a[:m*n].reshape(-1,n)**2).mean(1)); i=np.flatnonzero(e>np.percentile(e,95)*.04); return a[max(0,i[0]*n-int(.06*sr)):min(len(a),(i[-1]+1)*n+int(.16*sr))]
