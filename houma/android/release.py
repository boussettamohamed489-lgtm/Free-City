"""Sends the game to everyone who has the app, without a new app.
  python3 release.py base  DIST LIVE          right after an app was packed: remembers what is in it
  python3 release.py send  DIST LIVE KS KSP   signs the list and lays down the files that changed; commit and push LIVE afterwards
DIST/v.json holds the number and the name of the version: {"v": 3, "n": "1.2"}"""
import sys,os,json,hashlib,subprocess,tempfile
def scan(d):
    o={}
    for r,_,F in os.walk(d,followlinks=True):
        for f in F:
            p=os.path.join(r,f); k=os.path.relpath(p,d)
            if f.startswith('.') or '\n' in k: continue
            b=open(p,'rb').read(); o[k]=(hashlib.sha256(b).hexdigest(),len(b))
    return o
def main():
    w,dist,live=sys.argv[1:4]; os.makedirs(live+'/f',exist_ok=True); now=scan(dist); V=json.load(open(dist+'/v.json')); bp=live+'/base.txt'
    if w=='base': open(bp,'w').write(''.join(f'{h} {k}\n' for k,(h,_) in sorted(now.items()))); return print('base',V,len(now))
    base=dict(reversed(l.rstrip('\n').split(' ',1)) for l in open(bp)); ch={k:v for k,v in now.items() if base.get(k)!=v[0]}
    old=live+'/list.txt'
    if os.path.exists(old):
        v=int(open(old,'rb').read().split(b'\n')[1].split()[1]); assert V['v']>v,f'number {V["v"]} must be above {v}'
    t=tempfile.mktemp(); open(t,'w').write(f"v {V['v']} {V['n']}\n"+''.join(f'{h} {s} {k}\n' for k,(h,s) in sorted(ch.items())))
    keep={h for h,_ in ch.values()}
    for k,(h,s) in ch.items():
        assert s<95e6,k
        if not os.path.exists(f'{live}/f/{h}'): open(f'{live}/f/{h}','wb').write(open(os.path.join(dist,k),'rb').read())
    here=os.path.dirname(os.path.abspath(__file__)); subprocess.check_call(['java',here+'/Sign.java',sys.argv[4],sys.argv[5],t,old]); os.remove(t)
    for f in os.listdir(live+'/f'):
        if f not in keep: os.remove(f'{live}/f/{f}')
    print('send',V,len(ch),'files',sum(s for _,s in ch.values())>>10,'KB')
main()
