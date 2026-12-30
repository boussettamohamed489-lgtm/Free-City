import urllib.request as U,urllib.parse as P,os,concurrent.futures as C
O='/home/user/Free-City/air-war/public/snd/';os.makedirs(O,exist_ok=True);B='https://sourceforge.net/p/flightgear/fgaddon/HEAD/tree/trunk/Aircraft/'
L={'eng':'F-15/Sounds/engine-jet-exhaust','ab':'F-15/Sounds/engine-jet-afterburner','cock':'F-15/Sounds/engine-jet-afterburner-inside','whine':'F-15/Sounds/jet-whine','wind':'F-15/Sounds/wind-noise','gun':'F-15/Sounds/M61A1','gau':'A-10/Sounds/gau-8','msl':'f16/Sounds/aim-launch','msl2':'F-15/Sounds/AIM-discharge','boom1':'f16/Sounds/missile-explosion','boom2':'F-15/Sounds/AIM-explosion','boom3':'F-15/Sounds/aircraft-explode','boom4':'T-50/Sounds/Explosion','flare':'f16/Sounds/flare','rel':'f16/Sounds/gbu_release','reheat':'T-50/Sounds/reheat-ignite','sonic':'F-35B/Sounds/sonicboom','growl':'f16/Sounds/aim-9-growl','warn':'f16/Sounds/rwr-sam-launch','eng22':'Lockheed-Martin-FA-22A-Raptor/Sounds/engine-jet-1','ab22':'Lockheed-Martin-FA-22A-Raptor/Sounds/afterburner','engsu':'T-50/Sounds/engine-exhaust','blast':'T-50/Sounds/jet-blast','thun':'Lockheed-Martin-FA-22A-Raptor/Sounds/thunder','flyby':'F-35B/Sounds/flyby','buffet':'F-15/Sounds/stall-buffet','bay':'f16/Sounds/gear-open','touch':'f16/Sounds/touchdown'}
def g(i):
    k,p=i
    for _ in range(3):
        try:
            d=U.urlopen(B+P.quote(p)+'.wav?format=raw',timeout=40).read()
            if d[:4]!=b'RIFF': raise ValueError('notwav')
            open(O+k+'.wav','wb').write(d);return k,len(d)//1024
        except Exception as e:r=repr(e)[:60]
    return k,r
with C.ThreadPoolExecutor(8) as X: print(list(X.map(g,L.items())))
