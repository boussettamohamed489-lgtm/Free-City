# hero.sh out "id id .." ry zoomY H w h  : a close look at some fighters
Q=$1; cd ../fury; python3 - "$@" > ../hum/q_$Q.json <<'P'
import sys,json
o,ids,ry,y,H=sys.argv[1:6]; f=['/fury/assets/h/'+i+'.glb' for i in ids.split()]; print(json.dumps({'f':f,'w':len(f) if len(f)<8 else 10,'h':float(H),'ry':float(ry),'oy':-float(y),'dx':.95 if float(H)>1.5 else .5}))
P
timeout 58 node tools/gl.cjs ../hum/$1 "$(cat ../hum/q_$Q.json)" ${6:-1400} ${7:-900}
