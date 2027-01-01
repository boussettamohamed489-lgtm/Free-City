# The airports and air bases of the country, with their true runways, aprons, edges and road gates (OpenStreetMap through Overture).
import pickle,json,math,shapely,numpy as np,pyarrow.parquet as pq,pyarrow.compute as pc
from shapely.ops import unary_union
from shapely.strtree import STRtree
R,M=pickle.load(open('aero.pkl','rb'))
L=[('GMMN','مطار محمد الخامس','كازا',33.369,-7.584,0),('GMMT','مطار تيط مليل','كازا',33.594,-7.463,0),('GMMB','مطار بنسليمان','بنسليمان',33.655,-7.22,0),('GMME','مطار الرباط سلا','الرباط',34.049,-6.747,0),('GMTT','مطار ابن بطوطة','طنجة',35.731,-5.921,0),('GMTN','مطار سانية الرمل','تطوان',35.596,-5.317,0),('GMTA','مطار الشريف الإدريسي','الحسيمة',35.176,-3.84,0),('GMMW','مطار العروي','الناظور',34.989,-3.031,0),('GMFO','مطار أنكاد','وجدة',34.792,-1.934,0),('GMFF','مطار سايس','فاس',33.928,-4.979,0),('GMFI','مطار إفران','إفران',33.506,-5.154,0),('GMMD','مطار بني ملال','بني ملال',32.401,-6.319,0),('GMMX','مطار المنارة','مراكش',31.606,-8.034,0),('GMMI','مطار موكادور','الصويرة',31.4,-9.684,0),('GMAD','مطار المسيرة','أكادير',30.326,-9.411,0),('GMMZ','مطار ورزازات','ورزازات',30.938,-6.909,0),('GMAZ','مطار زاكورة','زاكورة',30.267,-5.859,0),('GMFK','مطار مولاي علي الشريف','الرشيدية',31.947,-4.4,0),('GMFB','مطار بوعرفة','بوعرفة',32.515,-1.981,0),('GMAT','مطار الشاطئ الأبيض','طانطان',28.442,-11.164,0),('GMML','مطار الحسن الأول','العيون',27.142,-13.225,0),('GMMA','مطار السمارة','السمارة',26.733,-11.685,0),('GMMH','مطار الداخلة','الداخلة',23.723,-15.929,0),
('B1','القاعدة الجوية د القنيطرة','القنيطرة',34.291,-6.608,1),('B2','القاعدة الجوية د ابن جرير','ابن جرير',32.133,-7.912,1),('B3','القاعدة الجوية د مكناس','مكناس',33.869,-5.505,1),('B4','القاعدة الجوية د إنزگان','إنزگان',30.382,-9.548,1),('B5','القاعدة الجوية د كلميم','كلميم',29.024,-10.056,1)]
seg=[]
t=pq.ParquetFile('segment.parquet')
rw=[r for r in R if r['class'] in('runway','stopway') and r['g'].geom_type=='LineString' and r['class']=='runway']; ap=[r for r in R if r['class']=='apron']; tw=[r for r in R if r['class']=='taxiway' and r['g'].geom_type=='LineString']; PG=[r for r in R if 'airport' in r['class'] and 'Polygon' in r['g'].geom_type]
A=[]
for c,n,t_,la,lo,mil in L:
    p=[r for r in PG if r['g'].distance(shapely.Point(lo,la))<.004 and (('military' in r['class'])==bool(mil))] or [r for r in PG if r['g'].distance(shapely.Point(lo,la))<.01]; g=max(p,key=lambda r:r['g'].area)['g']; g=max(g.geoms,key=lambda x:x.area) if g.geom_type!='Polygon' else g; A.append([c,n,t_,mil,g])
B=[a[4].buffer(.004).bounds for a in A]; S={i:[] for i in range(len(A))}
for b in t.iter_batches(100000,columns=['subtype','class','geometry','bbox']):
    bb=b['bbox']; f=lambda k:pc.struct_field(bb,k).to_numpy(zero_copy_only=False); x0,x1,y0,y1=f('xmin'),f('xmax'),f('ymin'),f('ymax')
    for i,(a,c,d,e) in enumerate(B):
        for j in np.flatnonzero((x0<d)&(x1>a)&(y0<e)&(y1>c)):
            if b['subtype'][j].as_py()=='road' and b['class'][j].as_py() not in('footway','path','steps','cycleway','pedestrian','bridleway'): S[i].append(shapely.from_wkb(b['geometry'][j].as_py()))
bld=pq.ParquetFile('building.parquet'); BL={i:[] for i in range(len(A))}
for b in bld.iter_batches(200000,columns=['geometry','bbox']):
    bb=b['bbox']; f=lambda k:pc.struct_field(bb,k).to_numpy(zero_copy_only=False); x0,x1,y0,y1=f('xmin'),f('xmax'),f('ymin'),f('ymax')
    for i,(a,c,d,e) in enumerate(B):
        for j in np.flatnonzero((x0<d)&(x1>a)&(y0<e)&(y1>c)): BL[i].append(shapely.from_wkb(b['geometry'][j].as_py()))
out=[]
for i,(c,n,t_,mil,g) in enumerate(A):
    o=g.centroid; kx=111320*math.cos(math.radians(o.y)); ky=-111320.; F=lambda q:shapely.transform(q,lambda a:np.c_[(a[:,0]-o.x)*kx,(a[:,1]-o.y)*ky]); I=lambda q:[round(float(v),1) for p in shapely.get_coordinates(q) for v in p]
    P=F(g); rs=[F(r['g']) for r in rw if r['g'].distance(g)<.002]; rs=[r for r in rs if r.length>600]; rs.sort(key=lambda r:-r.length); k=[]
    for r in rs:
        if all(r.interpolate(.5,normalized=True).distance(q)>40 for q in k): k.append(r)
    rs=k[:3]; P=unary_union([P]+[r.buffer(60) for r in rs]).simplify(6); P=max(P.geoms,key=lambda x:x.area) if P.geom_type!='Polygon' else P; P=shapely.Polygon(P.exterior)
    aps=[F(r['g']) for r in ap if r['g'].distance(g)<.0005]; aps=[q for a in aps for q in (a.geoms if a.geom_type=='MultiPolygon' else [a]) if q.area>900]; aps.sort(key=lambda a:-a.area); aps=[a.simplify(3) for a in aps[:10]]
    tws=[F(r['g']) for r in tw if r['g'].distance(g)<.0005]; tws=[q.simplify(1.5) for q in tws if q.length>25][:70]
    roads=STRtree([F(s) for s in S[i]]); E=P.exterior; gates=[]
    for j in roads.query(E,predicate='crosses'):
        x=roads.geometries[j].intersection(E)
        for q in (x.geoms if hasattr(x,'geoms') else [x]):
            if q.geom_type=='Point' and all(q.distance(z)>60 for z in gates): gates.append(q)
    if not gates:
        j=roads.nearest(E) if len(roads.geometries) else None
        gates=[E.interpolate(E.project(roads.geometries[j].interpolate(.5,normalized=True)))] if j is not None else [E.interpolate(0)]
    cut=unary_union([z.buffer(8) for z in gates]+[r.buffer(45) for r in rs]); fe=E.difference(cut); fe=[q for q in (fe.geoms if hasattr(fe,'geoms') else [fe]) if q.length>5]
    bs=STRtree([F(b) for b in BL[i]]); clear=lambda p,r:not len(bs.query(shapely.Point(p).buffer(r),predicate='intersects')); rb=unary_union([r.buffer(75) for r in rs]) if rs else shapely.Point(9e9,0)
    sp=[]
    def add(x,y,a,rad,k):
        q=shapely.Point(x,y)
        if P.contains(q) and q.distance(rb)>0 and clear((x,y),rad) and all(math.hypot(x-s[0],y-s[1])>rad+s[4] for s in sp): sp.append([x,y,a,k,rad]); return 1
    r0=shapely.get_coordinates(rs[0]); ang=math.atan2(r0[-1][0]-r0[0][0],r0[-1][1]-r0[0][1]); big=rs[0].length>2000
    want=([('fighter',9,4),('jet',24,1),('prop',8,1)] if mil else ([('jet',24,4),('prop',8,2)] if big else [('prop',8,3)]))
    for k_,rad,m in want:
        for a in aps+[r.buffer(170,single_sided=False) for r in rs]:
            x0,y0,x1,y1=a.bounds; st=rad*2.1; done=0
            for y in np.arange(y0+rad,y1,st):
                for x in np.arange(x0+rad,x1,st):
                    if m>0 and a.contains(shapely.Point(x,y)) and add(x,y,ang+math.pi/2,rad,k_): m-=1
            if m<=0: break
    hg=[]; m=4 if mil else 2
    for d in (150,-150,210,-210,280,-280):
        for u in np.arange(.2,.8,.06):
            if m<=0: break
            p=rs[0].interpolate(u,normalized=True); x=p.x+math.cos(ang)*d; y=p.y-math.sin(ang)*d
            if add(x,y,ang+(-1 if d>0 else 1)*math.pi/2,26,'hangar'): m-=1
    for d in (190,-190,260,-260):
        p=rs[0].interpolate(.5,normalized=True)
        if add(p.x+math.cos(ang)*d,p.y-math.sin(ang)*d,ang,8,'tower'): break
    out.append(dict(c=c,n=n,t=t_,m=mil,la=round(o.y,6),lo=round(o.x,6),p=I(P),r=[I(r.simplify(1)) for r in rs],x=[I(t) for t in tws],a=[I(a.exterior) for a in aps],g=[[round(z.x,1),round(z.y,1)] for z in gates],f=[I(q) for q in fe],s=[[round(s[0],1),round(s[1],1),round(s[2],3),s[3]] for s in sp]))
    print(c,t_,'rw',[round(r.length) for r in rs],'ap',len(aps),'tx',len(tws),'gates',len(gates),'fence',round(sum(q.length for q in fe)),[s[3] for s in sp])
json.dump(out,open('game/assets/air.json','w'),ensure_ascii=False,separators=(',',':')); import os; print(os.path.getsize('game/assets/air.json'))
