# hall.py out w h samples : the hall before the match, drawn with real light. Game axes (x right, y up, z to the viewer) are turned into Blender's here.
import bpy,bmesh,math,random,sys,os; from mathutils import Vector,Matrix
out,WW,HH,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); AS='../fury/assets/'; random.seed(5)
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
sc=bpy.context.scene; g2b=lambda p:Vector((p[0],-p[2],p[1])); MT={}
def mat(k,c=(.5,.5,.5),m=0,r=.5,e=0,ec=None,coat=0,noise=0,bump=0,trans=0):
    if k in MT: return MT[k]
    M=bpy.data.materials.new(k); M.use_nodes=True; n=M.node_tree.nodes; l=M.node_tree.links; b=n['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=m; b.inputs['Roughness'].default_value=r; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.06; b.inputs['Transmission Weight'].default_value=trans
    if e: b.inputs['Emission Color'].default_value=(*(ec or c),1); b.inputs['Emission Strength'].default_value=e
    if noise or bump:
        t=n.new('ShaderNodeTexCoord'); z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=1.7; z.inputs['Detail'].default_value=9; z.inputs['Roughness'].default_value=.68; l.new(t.outputs['Object'],z.inputs['Vector']); mr=n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=max(.02,r-noise); mr.inputs['To Max'].default_value=r+noise; l.new(z.outputs[0],mr.inputs[0]); l.new(mr.outputs[0],b.inputs['Roughness'])
        if bump: z2=n.new('ShaderNodeTexNoise'); z2.inputs['Scale'].default_value=60; l.new(t.outputs['Object'],z2.inputs['Vector']); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.01; l.new(z2.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    MT[k]=M; return M
def pic(k,f,s=1.6):
    M=bpy.data.materials.new(k); M.use_nodes=True; n=M.node_tree.nodes; l=M.node_tree.links; b=n['Principled BSDF']; i=n.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.abspath(f)); l.new(i.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=s; b.inputs['Base Color'].default_value=(.01,.01,.02,1); b.inputs['Roughness'].default_value=.12; return M
LV=mat('lav',(.22,.16,.46),.15,.32,coat=.5,noise=.06); WHT=mat('wht',(.42,.36,.66),.0,.28,coat=.6,noise=.05); DK=mat('dk',(.035,.028,.075),.4,.3,coat=.4,noise=.08); MID=mat('mid',(.13,.095,.28),.3,.34,coat=.3,noise=.08); FL=mat('floor',(.075,.06,.13),.35,.15,coat=.7,noise=.07); FL2=mat('floor2',(.15,.125,.25),.3,.2,coat=.7,noise=.07); GOLD=mat('gold',(.9,.48,.1),1,.25); CHR=mat('chr',(.6,.58,.7),1,.16,noise=.05); SEAT=mat('seat',(.55,.5,.72),0,.42,coat=.15,bump=.15); SOIL=mat('soil',(.05,.03,.02),0,.9); GLS=mat('gls',(.75,.85,1),0,.04,trans=1)
em=lambda k,c,s:mat(k,c,0,.4,s,c); PK=em('pk',(1,.03,.55),7); BL=em('bl',(.04,.2,1),9); VI=em('vi',(.28,.05,1),7); CY=em('cy',(.12,.6,1),7); OR=em('or',(1,.3,.02),4.5); WH=em('wh',(1,.85,.6),14); DOT=em('dot',(.9,.85,1),40)
def fin(bm,m,bev=0,seg=2,sm=True):
    if bev: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>.5],offset=bev,segments=seg,affect='EDGES',clamp_overlap=True,profile=.6)
    for v in bm.verts: v.co=g2b(v.co)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('o',me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for f in me.polygons: f.use_smooth=sm
    me.set_sharp_from_angle(angle=.6); return o
def box(w,h,d,x,y,z,m,bev=.03,rx=0,ry=0,rz=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,h,d),verts=bm.verts); R=Matrix.Rotation(ry,3,'Y')@Matrix.Rotation(rx,3,'X')@Matrix.Rotation(rz,3,'Z'); o=[]
    if bev: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bev,min(w,h,d)*.45),segments=2,affect='EDGES',profile=.6)
    for v in bm.verts: v.co=R@v.co+Vector((x,y,z))
    return fin(bm,m)
def poly(pts,t,m,f,bev=.03,inner=None): # a flat outline pushed t deep; f maps (u,v,w) to the hall
    bm=bmesh.new(); A=[bm.verts.new((u,v,0)) for u,v in pts]; n=len(A)
    if inner:
        B=[bm.verts.new((u,v,0)) for u,v in inner]; fs=[bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i])) for i in range(n)]
    else: fs=[bm.faces.new(A)]
    e=bmesh.ops.extrude_face_region(bm,geom=fs); [setattr(v.co,'z',t) for v in e['geom'] if isinstance(v,bmesh.types.BMVert)]
    if bev: bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bmesh.ops.bevel(bm,geom=[q for q in bm.edges if len(q.link_faces)==2 and q.calc_face_angle(0)>.6],offset=bev,segments=2,affect='EDGES',clamp_overlap=True,profile=.6)
    for v in bm.verts: v.co=Vector(f(*v.co))
    return fin(bm,m)
def rr(w,h,r,n=8,x=0,y=0): return [(x+sx*(w/2-r)+r*math.cos(a+i/n*math.pi/2),y+sy*(h/2-r)+r*math.sin(a+i/n*math.pi/2)) for (sx,sy,a) in((1,1,0),(-1,1,math.pi/2),(-1,-1,math.pi),(1,-1,math.pi*1.5)) for i in range(n+1)]
def ring(r0,r1,y0,y1,x,z,m,bev=.02,seg=96,hexa=False):
    N=6 if hexa else seg; P=lambda r:[(r*math.cos(i/N*6.2832+(0 if hexa else 0)),r*math.sin(i/N*6.2832)) for i in range(N)]; return poly(P(r1),y1-y0,m,lambda u,v,w:(x+u,y0+w,z+v),bev,P(r0) if r0 else None)
def tube(pts,r,m,res=3):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for q,p in zip(s.points,pts): q.co=(*g2b(p),1)
    o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def quad(w,h,x,y,z,ry,m,uvf=False):
    me=bpy.data.meshes.new('q'); R=Matrix.Rotation(ry,3,'Y'); V=[g2b(R@Vector((a*w/2,b*h/2,0))+Vector((x,y,z))) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]; me.from_pydata(V,[],[(0,1,2,3)]); u=me.uv_layers.new(); [setattr(u.data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]; o=bpy.data.objects.new('q',me); bpy.context.collection.objects.link(o); me.materials.append(m); return o
def area(x,y,z,w,h,c,p,to=(0,0,0)):
    d=bpy.data.lights.new('a','AREA'); d.shape='RECTANGLE'; d.size=w; d.size_y=h; d.color=c; d.energy=p; o=bpy.data.objects.new('a',d); o.location=g2b((x,y,z)); o.rotation_euler=(g2b(to)-g2b((x,y,z))).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); o.visible_camera=False; o.visible_glossy=False
W,Z0,Z1,H=12,16,-25,8.6; CZ=-8
# floor: big plates with dark joints, a bright walk to the stand, gold six-sided border
box(40,.3,46,0,-.172,-5,DK,0)
for i in range(-4,5):
    for j in range(12):
        x,z=i*3.1,14-j*3.5; c=math.hypot(x,z-CZ); box(3.06,.04,3.46,x,-.021,z,FL2 if abs(i)<=1 and z>CZ+5 else FL,.012)
ring(0,5.3,-.01,.012,0,CZ,FL2,.006,hexa=True); ring(5.3,5.62,0,.016,0,CZ,GOLD,.006,hexa=True); ring(5.66,5.72,0,.02,0,CZ,OR,0,hexa=True); ring(4.7,4.74,.0,.016,0,CZ,VI,0,hexa=True)
for s in(-1,1):
    tube([(s*5.72,.012,CZ),(s*9.4,.012,CZ)],.016,OR); tube([(s*2.86,.012,CZ+4.95),(s*4.66,.012,16)],.02,OR); poly([(0,0),(.36,0),(1.95,-9.5),(1.3,-9.5)],.012,GOLD,lambda u,v,w,s=s:(s*(3.0+u),.0+w,CZ+5.1-v),.004); tube([(s*6.9,.012,16),(s*6.9,.012,-22)],.014,VI)
# the stand
for r,y0,y1,m in((3.9,0,.16,DK),(3.55,.16,.42,MID),(3.1,.42,.6,DK),(2.75,.6,.86,LV),(2.35,.86,1.0,DK)): ring(0,r,y0,y1,0,CZ,m,.03)
ring(3.6,3.66,.155,.185,0,CZ,OR,0); ring(3.12,3.18,.41,.445,0,CZ,OR,0); ring(2.4,2.5,.855,.885,0,CZ,CY,0); ring(1.55,1.95,.99,1.02,0,CZ,WH,0); ring(.0,1.2,.99,1.01,0,CZ,CHR,.01)
for i in range(12): a=i/12*6.283+.26; box(.5,.16,.1,3.56*math.cos(a),.29,CZ+3.56*math.sin(a),OR if i%3==0 else DK,.02,ry=-a+math.pi/2)
for i in range(6): a=i/6*6.283; box(.7,.34,.5,3.3*math.cos(a),.5,CZ+3.3*math.sin(a),LV,.05,ry=-a+math.pi/2)
# walls
IDS=['balqis','antara','zarqa','saif','layth','tariq','abla','ziryab','qirsh','dabdoub']
for s in(-1,1):
    box(.5,H,42,s*(W+.25),H/2,-5,MID,0); box(.3,1.1,42,s*(W-.1),.55,-5,DK,.03); box(.12,.06,42,s*(W-.28),1.13,-5,VI,0); box(1.5,.5,42,s*(W-.6),H-1.35,-5,LV,.08); box(.1,.07,42,s*(W-1.36),H-1.56,-5,PK,0); box(2.6,.35,42,s*(W-1.2),H-.2,-5,MID,.05)
    for i in range(7):
        z=12-i*6.1; f=lambda u,v,w,s=s,z=z:(s*(W-u),v,z-.35+w)
        poly([(0,0),(1.15,0),(1.15,.5),(.62,1.3),(.5,4.6),(.85,5.9),(2.1,7.1),(3.5,7.75),(3.5,8.3),(0,8.3)],.7,LV,f,.05); poly([(.1,.6),(.72,.6),(.52,1.4),(.4,4.5),(.72,5.9),(1.95,7.02),(1.2,7.3),(.1,6.2)],.76,DK,lambda u,v,w,s=s,z=z:(s*(W-u),v,z-.38+w),.02)
        tube([(s*(W-1.17),.55,z+.2),(s*(W-.66),1.34,z+.2),(s*(W-.54),4.6,z+.2),(s*(W-.89),5.9,z+.2),(s*(W-2.13),7.08,z+.2),(s*(W-3.5),7.72,z+.2)],.028,[PK,BL][i&1]); ring(0,.1,0,.05,s*(W-.9),z,DK)
        if i<6:
            zc=z-3.05; k=i*2+(s>0); box(.25,4.1,4.3,s*(W-.12),3.55,zc,DK,.06); col=[BL,PK,CY][i%3]
            fr=lambda u,v,w,s=s,zc=zc:(s*(W-.26-w),3.55+v,zc+u)
            poly(rr(4.0,3.8,.16),.05,GOLD if i%2==0 else CHR,fr,.012,rr(3.78,3.58,.1)); poly(rr(4.1,3.9,.18),.03,col,lambda u,v,w,s=s,zc=zc:(s*(W-.25-w),3.55+v,zc+u),0,rr(4.03,3.83,.17))
            m=pic('p%d'%k,'p/'+IDS[k%10]+'.jpg',2.3) if i%2==0 else pic('e%d'%k,'emb%d.png'%(k%2),2.6); quad(3.76,3.56,s*(W-.285),3.55,zc,-s*math.pi/2,m)
            for q in(-1,1): box(.16,.3,.16,s*(W-.3),5.9,zc+q*1.2,CHR,.03); area(s*(W-1.1),5.9,zc,.3,2,(.7,.6,1),16,(s*W,2,zc))
# back: the great screen between two lit gates
box(26,H,.5,0,H/2,Z1-.3,MID,0); cv=lambda u:-.055*(u*u)*.12
def bend(u,v,w,d=0): return (u,3.95+v,Z1+1.15-u*u*-.012-.0+w+d)
bk=pic('back','back.png',3.0); me=bpy.data.meshes.new('b'); N=40; VS=[];FS=[];UV=[]
for i in range(N+1): u=i/N*13-6.5; VS+= [g2b(bend(u,-2.55,0,.02)),g2b(bend(u,2.55,0,.02))]
for i in range(N): FS.append((i*2,i*2+2,i*2+3,i*2+1)); UV+=[(i/N,0),((i+1)/N,0),((i+1)/N,1),(i/N,1)]
me.from_pydata(VS,[],FS); u_=me.uv_layers.new(); [setattr(u_.data[i],'uv',q) for i,q in enumerate(UV)]; o=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(o); me.materials.append(bk)
for y,h,m in((6.75,.42,LV),(1.1,.5,LV),(7.15,.3,DK)):
    for i in range(20): u=-6.65+i*.7; a=bend(u+.35,0,0); box(.72,h,.5,a[0],y,a[2]-.05,m,.02,ry=-math.atan(.024*(u+.35)))
tube([(*bend(u*.5-6.6,2.63,.16)[:1],6.58,bend(u*.5-6.6,0,.2)[2]) for u in range(27)],.035,CY); tube([(bend(u*.5-6.6,0,0)[0],1.38,bend(u*.5-6.6,0,.2)[2]) for u in range(27)],.035,VI)
for s in(-1,1):
    box(.9,H,1.1,s*7.3,H/2,Z1+.9,LV,.08); box(.09,6.4,.06,s*7.3,3.9,Z1+1.48,PK,0); box(3.2,5.6,.3,s*9.6,2.9,Z1+.2,DK,.06); box(2.5,4.9,.1,s*9.6,2.55,Z1+.42,mat('door',(.07,.06,.16),.6,.22,noise=.08),.03); box(.05,4.8,.05,s*9.6,2.5,Z1+.5,CY,0)
    for q in(-1,1): box(.07,5.3,.07,s*9.6+q*1.4,2.7,Z1+.52,BL,0)
    box(2.9,.08,.08,s*9.6,5.36,Z1+.52,BL,0); box(2.4,.5,.12,s*9.6,6.3,Z1+.2,VI,.02)
# ceiling: slanting plates with pink tubes, the blue skylight with round corners
box(26,.3,44,0,H+1.5,-5,MID,0); SKL=(8.6,17.5); SKZ=-4.5; cf=lambda u,v,w:(u,H-.25+w,SKZ+v)
poly(rr(19.5,30,.2),.35,MID,cf,0,rr(*SKL,1.7)); poly(rr(SKL[0]+.9,SKL[1]+.9,2.1),.22,WHT,lambda u,v,w:(u,H-.42+w,SKZ+v),.05,rr(SKL[0],SKL[1],1.7)); poly(rr(SKL[0]+.1,SKL[1]+.1,1.75),.05,CY,lambda u,v,w:(u,H-.3+w,SKZ+v),0,rr(SKL[0]-.06,SKL[1]-.06,1.68)); poly(rr(SKL[0],SKL[1],1.7),1.3,LV,lambda u,v,w:(u,H-.25+w,SKZ+v),0,rr(SKL[0]-.05,SKL[1]-.05,1.68)); sk=quad(SKL[0]+.4,SKL[1]+.4,0,0,0,0,pic('sky','skyl.png',3.2)); sk.rotation_euler=(-math.pi/2,0,0); sk.data.transform(Matrix.Rotation(math.pi/2,4,'X')); sk.rotation_euler=(0,0,0); sk.location=g2b((0,H+.75,SKZ))
sk.data.transform(Matrix.Identity(4))
for s in(-1,1):
    for i in range(6):
        z=10-i*6; box(4.6,.16,1.5,s*7.4,H-.52,z,LV,.05,ry=s*.5,rz=s*-.05); tube([(s*5.5,H-.66,z+1.9),(s*9.2,H-.78,z-.1)],.045,PK if i%2==0 else BL); tube([(s*5.7,H-.66,z+1.2),(s*9.4,H-.78,z-.8)],.03,BL if i%2==0 else PK)
        for q in range(3): a=(s*(5.9+q*1.25),H-.46,z-2.6); ring(.09,.15,0,.06,0,0,CHR,0) if 0 else None; o=ring(0,.1,H-.5,H-.47,a[0],a[2],DOT,0)
    tube([(s*5.05,H-.5,12),(s*5.05,H-.5,-22)],.04,PK)
    for z in(5.9,-.2,-6.3,-12.4,-18.5): area(s*6.8,H-.6,z,.5,.5,(.85,.75,1),60,(s*6.8,0,z))
# seats and plants
def palm(x,y,z,h,seed):
    R=random.Random(seed); TR=mat('trunk',(.19,.11,.055),0,.75,bump=.9); LF=mat('leaf',(.035,.3,.05),0,.42,coat=.1); lean=R.uniform(-.3,.3); pts=[]; n=14
    for i in range(n+1): t=i/n; pts.append((x+lean*t*t,y+h*t,z+.15*t*t))
    for i in range(n): a,b=Vector(pts[i]),Vector(pts[i+1]); tube([a,a.lerp(b,.5),b],.095-.03*i/n+(.012 if i%2 else 0),TR,2)
    top=Vector(pts[-1]); bm=bmesh.new()
    for k in range(17):
        az=k*2.4+R.random()*.3; up=R.uniform(.15,1.05) if k<12 else R.uniform(-.25,.2); L=R.uniform(1.35,1.8)*h/3.0; d=Vector((math.cos(az),0,math.sin(az))); sd=Vector((-d.z,0,d.x)); P=[]; p=top.copy(); an=up
        for i in range(25): P.append((p.copy(),an)); p+=(d*math.cos(an)+Vector((0,1,0))*math.sin(an))*L/24; an-=(.05+.035*i/24)
        for i,(q,an) in enumerate(P):
            if i<2: continue
            T=d*math.cos(an)+Vector((0,1,0))*math.sin(an); l_=.46*h/3*math.sin(min(1,(i+1)/25*1.05)*math.pi)**.6*(1-.25*i/24)
            for s in(-1,1): e=q+(sd*s*.8+T*.62)*l_+Vector((0,-.34*l_,0)); mm=q.lerp(e,.5)+Vector((0,.05*l_,0)); w_=T*.02; vs=[bm.verts.new(v) for v in(q-w_,mm-w_*1.2,e,mm+w_*1.2,q+w_)]; bm.faces.new(vs)
        for i in range(24): a,b=P[i][0],P[i+1][0]; w_=sd*.011; bm.faces.new([bm.verts.new(v) for v in(a-w_,b-w_,b+w_,a+w_)])
    fin(bm,LF,sm=False); bm=bmesh.new()
    for k in range(150):
        az=R.random()*6.283; r0=R.random()**.5; bx,bz=x+r0*.62*math.cos(az),z+r0*1.05*math.sin(az); d=Vector((math.cos(az)*.5,1,math.sin(az)*.5)); l_=R.uniform(.25,.62); sd=Vector((-math.sin(az),0,math.cos(az)))*.035; a=Vector((bx,y,bz)); m_=a+d*l_*.55; e=a+d*l_*.8+Vector((math.cos(az),0,math.sin(az)))*l_*.35; bm.faces.new([bm.verts.new(v) for v in(a-sd*.4,m_-sd,e,m_+sd,a+sd*.4)])
    fin(bm,mat('bush',(.05,.34,.06),0,.45),sm=False)
for s in(-1,1):
    for i,z in enumerate((6.1,0,-6.1,-12.2,-18.3)):
        x=s*10.0; box(2.0,.62,3.1,x,.44,z,WHT,.1); box(1.7,.06,2.8,x,.76,z,SOIL,.0); box(2.06,.07,3.16,x,.1,z,VI if i%2 else BL,0); box(1.94,.14,3.04,x,.07,z,DK,.02); palm(x,.75,z,2.9+.25*((i*7)%3),i*3+(s>0)); x=s*8.45; box(.95,.1,2.5,x,.5,z,SEAT,.05); box(.95,.14,2.5,x,.4,z,SEAT,.05); [box(.94,.02,.02,x,.555,z+q,DK,0) for q in(-.42,.42)]; box(.78,.26,2.2,x,.21,z,DK,.03); box(.82,.03,2.24,x,.32,z,CY,0)
# people need a place to stand out from: a lit disc in front
ring(0,1.52,0,.1,0,5.6,DK,.03); ring(0,1.36,.1,.16,0,5.6,LV,.03); ring(0,1.2,.158,.166,0,5.6,FL,.003); ring(1.38,1.43,.1,.125,0,5.6,OR,0); ring(1.12,1.15,.164,.17,0,5.6,VI,0)
area(0,7,-8,5,5,(.35,.6,1),420,(0,0,-8)); area(0,3.4,-8,2,2,(1,.7,.35),150,(0,0,-3)); area(0,6.5,9,8,4,(.75,.6,1),380,(0,0,0)); area(0,6,-19,10,2,(.3,.55,1),260,(0,1,-25))
for s in(-1,1):
  for z in(6.1,0,-6.1,-12.2): area(s*9.2,6.4,z+1.2,1,1,(1,.95,.8),75,(s*10,2.5,z))
for s in(-1,1): area(s*6,5,3,1,6,(1,.35,.85) if s<0 else (.45,.45,1),110,(s*12,2,-3))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.03,.12,1); w.node_tree.nodes['Background'].inputs[1].default_value=.6
c=bpy.data.cameras.new('c'); c.sensor_width=36; c.lens=36/(2*math.tan(math.radians(50))); cam=bpy.data.objects.new('c',c); cam.location=g2b((0,1.75,10.1)); cam.rotation_euler=(math.pi/2,0,0); bpy.context.collection.objects.link(cam); sc.camera=cam
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SP; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03; sc.cycles.use_denoising=True; sc.cycles.max_bounces=7; sc.cycles.sample_clamp_indirect=6; sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False; sc.render.resolution_x=WW; sc.render.resolution_y=HH; sc.render.resolution_percentage=100; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=-.55; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('TH','4')); sc.render.image_settings.file_format='PNG'; sc.render.filepath=os.path.abspath(out)
if out.startswith('env'): c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; cam.location=g2b((0,1.3,3.2)); sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=-2.2
if len(sys.argv)>5: x0,x1,y0,y1=map(float,sys.argv[5].split(',')); sc.render.use_border=True; sc.render.use_crop_to_border=True; sc.render.border_min_x=x0; sc.render.border_max_x=x1; sc.render.border_min_y=y0; sc.render.border_max_y=y1
bpy.ops.render.render(write_still=True)
