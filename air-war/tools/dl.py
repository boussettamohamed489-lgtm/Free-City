import re,sys,os,urllib.request,urllib.parse,concurrent.futures as C
B='https://sourceforge.net/p/flightgear/fgaddon/HEAD/tree/trunk/Aircraft/'
def get(p):
    o='fg/'+p
    if os.path.exists(o) and os.path.getsize(o): return o
    os.makedirs(os.path.dirname(o),exist_ok=True)
    for _ in range(3):
        try:
            d=urllib.request.urlopen(B+urllib.parse.quote(p)+'?format=raw',timeout=50).read();open(o,'wb').write(d);return o
        except Exception as e: er=e
    print('MISS',p,er)
def one(p):
    o=get(p)
    if not o: return
    s=open(o,errors='ignore').read();T=sorted(set(re.findall(r'^texture "?([^"\n]+)"?',s,re.M)));out=[p,len(s),s.count('numsurf'),sum(map(int,re.findall(r'^numsurf (\d+)',s,re.M)))]
    for t in T:
        q=os.path.normpath(os.path.dirname(p)+'/'+t);r=get(q);out.append((t,os.path.getsize(r) if r else None))
    print(*out)
with C.ThreadPoolExecutor(6) as X: list(X.map(one,sys.argv[1:]))
