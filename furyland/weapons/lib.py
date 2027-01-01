# Part library for the weapons. x: forward along the barrel, y: up, z: to the side (metres, 0,0 = the hand on the grip).
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
H=math.pi/2
class G:
    def __init__(s,name):
        s.n=name; s.parts=[]; s.mats={}
        for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
        for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    def put(s,bm,mat,smooth=True):
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o); me.materials.append(MAT(mat))
        for f in me.polygons: f.use_smooth=smooth
        s.parts.append(o); return o
    # a plate cut out along pts [(x,y) or (x,y,corner radius)], w thick, edges broken by bev
    def P(s,pts,w,mat,bev=.0025,z=0,seg=2,taper=None):
        P=[]; n=len(pts)
        for i,p in enumerate(pts):
            r=p[2] if len(p)>2 else 0
            if r<=0: P.append(p[:2]); continue
            a=Vector(pts[i-1][:2]); b=Vector(p[:2]); c=Vector(pts[(i+1)%n][:2]); u=(a-b); v=(c-b); lu,lv=u.length,v.length; u.normalize(); v.normalize(); an=u.angle(v); t=min(r/math.tan(an/2),lu*.48,lv*.48); p0=b+u*t; p1=b+v*t; k=max(3,int((math.pi-an)/.26)+1)
            for j in range(k+1):
                q=j/k; P.append(tuple(p0*(1-q)**2+b*2*q*(1-q)+p1*q*q))
        bm=bmesh.new(); vs=[bm.verts.new((x,y,-w/2)) for x,y in P]; f=bm.faces.new(vs); e=bmesh.ops.extrude_face_region(bm,geom=[f]); top=[v for v in e['geom'] if isinstance(v,bmesh.types.BMVert)]
        for v in top: v.co.z=w/2
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        if bev>0:
            ed=[q for q in bm.edges if len(q.link_faces)==2 and q.calc_face_angle(0)>.9 and abs(q.verts[0].co.z-q.verts[1].co.z)<1e-6]; bmesh.ops.bevel(bm,geom=ed,offset=min(bev,w*.45),segments=seg,profile=.6,affect='EDGES',clamp_overlap=True)
        for v in bm.verts:
            if taper: v.co.z*=taper(v.co.x,v.co.y)
            v.co.z+=z
        return s.put(bm,mat)
    def B(s,x,y,w,h,d,mat,z=0,bev=.0015,rot=0):  # box centred at x,y; w long, h high, d across
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,h,d),verts=bm.verts)
        if bev>0: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bev,min(w,h,d)*.4),segments=2,profile=.6,affect='EDGES')
        bmesh.ops.rotate(bm,matrix=Matrix.Rotation(rot,3,'Z'),verts=bm.verts); bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts); return s.put(bm,mat)
    # a turned part along x: pts [(x,r)...]; hollow mouth if hole>0
    def L(s,pts,y,mat,z=0,seg=28,hole=0,fl=0):
        bm=bmesh.new(); pts=list(pts)
        if hole: pts+= [(pts[-1][0]-.0008,hole),(pts[-1][0]-.03,hole*.96)]
        rings=[]
        for x,r in pts: rings.append([bm.verts.new((x,y+math.cos(a)*r*(1-(fl if k%(seg//7 or 1)==0 else 0)),z+math.sin(a)*r*(1-(fl if k%(seg//7 or 1)==0 else 0)))) for k,a in ((k,k/seg*2*math.pi) for k in range(seg))])
        for a,b in zip(rings,rings[1:]):
            for k in range(seg): bm.faces.new((a[k],a[(k+1)%seg],b[(k+1)%seg],b[k]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1]); return s.put(bm,mat)
    def C(s,x0,x1,r,y,mat,z=0,r2=None,b=.0012,seg=28,hole=0): r2=r if r2 is None else r2; return s.L([(x0,max(r-b,.0004)),(x0+b,r),(x1-b,r2),(x1,max(r2-b,.0004))],y,mat,z,seg,hole)
    # a pin or a knob across the gun
    def K(s,x,y,r,w,mat,z=0,seg=20,b=.0008):
        bm=bmesh.new(); rs=[(-w/2,r-b),(-w/2+b,r),(w/2-b,r),(w/2,r-b)]; R=[[bm.verts.new((x+math.cos(a)*q,y+math.sin(a)*q,z+h)) for a in (k/seg*2*math.pi for k in range(seg))] for h,q in rs]
        for a,c in zip(R,R[1:]):
            for k in range(seg): bm.faces.new((a[k],a[(k+1)%seg],c[(k+1)%seg],c[k]))
        bm.faces.new(R[0]); bm.faces.new(R[-1]); return s.put(bm,mat)
    def V(s,x,y0,y1,r,mat,z=0): # upright cylinder
        o=s.C(y0,y1,r,0,mat,0,seg=18); o.data.transform(Matrix.Translation((x,0,z))@Matrix.Rotation(H,4,'Z')); return o
    # a bent wire or tube through points (x,y,z)
    def W(s,pts,r,mat,seg=10):
        c=bpy.data.curves.new('w','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=max(1,seg//4); c.use_fill_caps=True; sp=c.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
        for b,p in zip(sp.bezier_points,pts): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
        c.resolution_u=5; o=bpy.data.objects.new('w',c); bpy.context.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o,do_unlink=True); bm=bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); return s.put(bm,mat)
    def ball(s,x,y,r,mat,z=0,sy=1):
        bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=18,v_segments=12,radius=r); bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts); return s.put(bm,mat)
    # ---- things many guns share
    def rail(s,x0,x1,y,w=.021,mat='steel'):
        s.P([(x0,y),(x1,y),(x1,y+.004),(x0,y+.004)],w*.74,mat,.0005); n=max(2,round((x1-x0)/.01)); t=(x1-x0)/n
        for i in range(n): s.P([(x0+t*i+.0012,y+.0035),(x0+t*(i+1)-.0035,y+.0035),(x0+t*(i+1)-.0035,y+.0088),(x0+t*i+.0012,y+.0088)],w,mat,.0009,seg=1)
    def siderail(s,x0,x1,y,z,mat='steel'):
        n=max(2,round((x1-x0)/.01)); t=(x1-x0)/n
        for q in (-1,1):
            s.B((x0+x1)/2,y,x1-x0,.014,.004,mat,q*(z+.001))
            for i in range(n): s.B(x0+t*(i+.5),y,t*.55,.02,.004,mat,q*(z+.004),.0007)
    def slots(s,x0,x1,n,y,z,h=.012,w=None,mat='dark'):
        t=(x1-x0)/n; w=w or t*.62
        for q in (-1,1):
            for i in range(n):
                x=x0+t*(i+.5); r=min(h,w)/2*.98; s.P([(x-w/2,y-h/2,r),(x+w/2,y-h/2,r),(x+w/2,y+h/2,r),(x-w/2,y+h/2,r)],.0016,mat,0,q*(z+.0002))
    def pins(s,L,z,r=.0042,mat='worn'):
        for x,y in L:
            s.K(x,y,r,z*2+.0016,mat); s.B(x,y,r*1.3,.0012,z*2+.0019,'dark',0,0,.6)
    def guard(s,x0,x1,y,d=.034,mat='steel',w=.0095,t=.0024):
        o=[(x0,y),(x0+.004,y-d*.75,.01),(x0+.014,y-d,.012),(x1-.012,y-d,.012),(x1,y-d*.55,.01),(x1+.003,y)]; i=[(x1+.003-t,y),(x1-t,y-d*.55+t*.4,.008),(x1-.012-t*.3,y-d+t,.01),(x0+.014+t*.5,y-d+t,.01),(x0+.004+t,y-d*.75+t*.3,.008),(x0+t,y)]; s.P(o+i,w,mat,.0008)
        x=x0+(x1-x0)*.36; s.P([(x,y+.004),(x+.008,y+.004),(x+.0085,y-.006,.005),(x+.0125,y-.02,.003),(x+.0095,y-.0215,.002),(x+.0035,y-.011,.006)],.006,'worn',.0012)
    def grip(s,x,y,l=.095,w=.03,lean=.38,mat='poly',fin=True,b=.024):
        dx=l*lean; t=[(x-b*.9,y,.006),(x+b*.95,y,.004)]; f=[(x+b*.72-dx*.25,y-l*.22,.01),(x+b*.86-dx*.45,y-l*.42,.008),(x+b*.62-dx*.62,y-l*.6,.01),(x+b*.74-dx*.85,y-l*.86,.008)] if fin else [(x+b*.72-dx*.3,y-l*.3,.02)]; e=[(x+b*.7-dx,y-l,.004),(x-b*1.0-dx,y-l*.97,.006),(x-b*1.12-dx*.72,y-l*.6,.03),(x-b*.8-dx*.18,y-l*.16,.012)]
        s.P(t+f+e,w,mat,.0085,seg=4)
        for q in (-1,1):
            for i in range(7): yy=y-l*(.3+i*.075); xx=x-dx*(.3+i*.075)-b*.15; s.B(xx,yy,b*1.25,.0016,.0012,'dark',q*(w/2+.0001),0,-lean*.25)
        s.P([(x+b*.7-dx,y-l),(x-b*1.0-dx,y-l*.97),(x-b*1.0-dx,y-l*.97-.003),(x+b*.7-dx,y-l-.003)],w*.92,'dark',.0008)
    def mag(s,x,y,l,w=.026,a=.064,curve=0,lean=0,mat='steel',ribs=4,n=10,base=True):
        L_,R=[],[]
        for i in range(n+1):
            t=i/n; an=lean+curve*t; px=x+(l*math.sin(lean)*t if not curve else l/curve*(math.cos(lean)-math.cos(lean+curve*t))); py=y-(l*t*math.cos(lean) if not curve else l/curve*(math.sin(lean+curve*t)-math.sin(lean))); c,d=math.cos(an)*a/2,math.sin(an)*a/2; L_.append((px-c,py-d)); R.append((px+c,py+d))
        s.P(L_+R[::-1],w,mat,.003,seg=3)
        for q in (-1,1):
            for k in range(ribs):
                u=(k+1)/(ribs+1); A=[(l_[0]*(1-u)+r_[0]*u,l_[1]*(1-u)+r_[1]*u) for l_,r_ in zip(L_,R)][1:-1]; s.P([(px-.0022,py) for px,py in A]+[(px+.0022,py) for px,py in A[::-1]],.0024,mat,.0009,q*w/2,1)
        if base:
            (ax,ay),(bx,by)=L_[-1],R[-1]; u=Vector((bx-ax,by-ay)).normalized(); d=Vector((u.y,-u.x)); a0=Vector((ax,ay))-u*.003; b0=Vector((bx,by))+u*.003; s.P([tuple(a0),tuple(b0),tuple(b0+d*.007),tuple(a0+d*.007)],w*1.12,mat,.0018)
    def brake(s,x0,x1,y,r,kind='bird'):
        if kind=='bird': s.L([(x0,r*.9),(x0+.002,r),(x1-.002,r),(x1,r*.85)],y,'steel',hole=r*.5); [s.P([(x0+.012,y+math.cos(a)*r*.0-.0012),(x1-.006,y-.0012),(x1-.006,y+.0012),(x0+.012,y+.0012)],r*2.03,'dark',0) for a in (0,)]; s.B((x0+x1)/2+.003,y,x1-x0-.018,r*2.03,.0026,'dark',0,0)
        elif kind=='ak': s.L([(x0,r*.95),(x0+.002,r),(x1-.016,r),(x1-.002,r*1.02),(x1,r*.9)],y,'steel',hole=r*.5); s.P([(x1-.02,y+r*.3),(x1+.0005,y-r*.6),(x1+.0005,y+r*1.1),(x1-.014,y+r*1.1)],r*2.05,'dark',0)
        elif kind=='big':
            s.L([(x0,r*.8),(x0+.004,r*1.1),(x1-.003,r*1.1),(x1,r)],y,'steel',hole=r*.5)
            for i in range(3): xx=x0+(x1-x0)*(.26+i*.24); s.P([(xx-.006,y-r*.75),(xx+.008,y-r*.75),(xx+.004,y+r*.75),(xx-.01,y+r*.75)],r*3.1,'steel',.001); s.P([(xx-.003,y-r*.6),(xx+.0045,y-r*.6),(xx+.001,y+r*.6),(xx-.0065,y+r*.6)],r*3.13,'dark',0)
        elif kind=='sup':
            s.L([(x0,r*.8),(x0+.004,r*1.9),(x0+.02,r*1.95),(x0+.022,r*1.82),(x1-.02,r*1.82),(x1-.018,r*1.95),(x1-.002,r*1.95),(x1,r*1.7)],y,'black',hole=r*.5)
            for i in range(5): xx=x0+.035+i*(x1-x0-.07)/4; s.C(xx,xx+.003,r*1.86,y,'black',b=.0004)
    def irons(s,x0,x1,y,h0=.02,h1=.02,y1=None,prot=True):
        y1=y if y1 is None else y1; s.P([(x0-.012,y),(x0+.012,y),(x0+.008,y+h0*.7,.002),(x0-.006,y+h0*.7,.002)],.018,'steel',.001)
        for q in (-1,1): s.P([(x0-.007,y+h0*.6),(x0+.007,y+h0*.6),(x0+.004,y+h0,.002),(x0-.004,y+h0,.002)],.003,'steel',.0006,q*.0065)
        s.K(x0,y+h0*.5,.005,.026,'worn'); s.P([(x1-.012,y1),(x1+.01,y1),(x1+.004,y1+h1*.55,.002),(x1-.005,y1+h1*.55,.002)],.014,'steel',.001); s.V(x1,y1+h1*.4,y1+h1,.0014,'worn')
        if prot:
            for q in (-1,1): s.P([(x1-.006,y1+h1*.35),(x1+.006,y1+h1*.35),(x1+.0045,y1+h1*1.12,.003),(x1-.0045,y1+h1*1.12,.003)],.0024,'steel',.0006,q*.0075)
    def dot(s,x,y): # a small red-dot sight on a rail
        s.P([(x-.032,y),(x+.032,y),(x+.032,y+.012,.002),(x-.032,y+.012,.002)],.03,'black',.0015); s.L([(x-.036,.0175),(x-.034,.0195),(x-.02,.0195),(x-.018,.018),(x+.018,.018),(x+.02,.0195),(x+.036,.0195),(x+.038,.0175)],y+.032,'black'); s.C(x+.0375,x+.0385,.0158,y+.032,'lens',b=.0002); s.C(x-.0365,x-.0355,.0158,y+.032,'lens',b=.0002); s.K(x+.004,y+.032,.008,.05,'black',.004); s.V(x-.004,y+.048,y+.058,.007,'black'); s.K(x-.014,y+.006,.005,.04,'worn'); s.K(x+.016,y+.006,.005,.04,'worn')
    def holo(s,x,y):
        s.P([(x-.045,y),(x+.045,y),(x+.045,y+.02,.003),(x+.01,y+.022,.002),(x-.045,y+.02,.004)],.036,'black',.002); s.P([(x+.004,y+.018),(x+.04,y+.018),(x+.036,y+.058,.006),(x+.008,y+.058,.006)],.038,'black',.002); s.P([(x+.01,y+.025),(x+.034,y+.025),(x+.031,y+.053,.003),(x+.013,y+.053,.003)],.0385,'dark',0); s.B(x+.022,y+.039,.0385,.026,.03,'lens',0,.001); [s.K(x-.03+i*.014,y+.011,.0035,.038,'worn') for i in range(3)]
    def scope(s,x,y,l,r,obj,mat='black',mounts=True):
        a,b=x-l/2,x+l/2; t=r*.72; s.L([(a,r*.95),(a+.002,r*1.1),(a+.045,r*1.1),(a+.05,r*1.16),(a+.062,r*1.16),(a+.066,t*1.05),(a+.085,t),(b-.1,t),(b-.065,obj*.96),(b-.06,obj),(b-.003,obj),(b,obj*.95)],y,mat,seg=36); s.C(b-.0008,b+.0002,obj*.88,y,'lens',b=.0002,seg=32); s.C(a-.0002,a+.0008,r*.86,y,'lens',b=.0002,seg=32)
        m=x+l*.02; s.B(m,y,.036,t*2.2,t*2.2,mat,0,.004); s.V(m,y+t,y+t+.02,.0115,mat); s.V(m,y+t+.018,y+t+.021,.0105,'worn'); s.K(m,y,.0115,t*2+.034,mat,.008)
        for k in range(10): an=k/10*6.283; s.B(m+math.cos(an)*.0115,y+t+.011,.0016,.012,.0016,'dark',math.sin(an)*.0115,0)
        if mounts:
            for xx in (m-l*.14-.01,m+l*.13+.008): s.C(xx-.009,xx+.009,t*1.22,y,'steel'); s.P([(xx-.01,y-t*1.0),(xx+.01,y-t*1.0),(xx+.012,y-t-.016),(xx-.012,y-t-.016)],.024,'steel',.0015); [s.K(xx,y+q*t*.6,.003,t*2.75,'worn') for q in (-1,1)]
    def bolt(s,x,y,z,down=.045,mat='bright'): s.W([(x,y,z*.6),(x-.002,y-.004,z+.02),(x-.006,y-down*.55,z+.034),(x-.01,y-down,z+.036)],.0042,mat); s.ball(x-.011,y-down-.004,.009,mat,z+.036)
    def bipod(s,x,y,l=.2,spread=.055,fold=True):
        s.B(x,y,.028,.016,.032,'steel')
        for q in (-1,1):
            e=(x+l,y-.02,q*.02) if fold else (x+.03,y-l,q*spread); s.W([(x,y-.003,q*.014),e],.0048,'steel'); s.W([(x+(e[0]-x)*.55,y-.003+(e[1]-y)*.55,q*.017),e],.0062,'black'); s.ball(*e[:2],.008,'black',e[2])
    def port(s,x,y,z,l=.055,h=.018,side=-1):
        s.P([(x-l/2,y-h/2,.003),(x+l/2,y-h/2,.003),(x+l/2,y+h/2,.003),(x-l/2,y+h/2,.003)],.0014,'dark',0,side*(z+.0002)); s.P([(x-l*.44,y-h*.3,.002),(x+l*.3,y-h*.3,.002),(x+l*.3,y+h*.36,.002),(x-l*.44,y+h*.36,.002)],.002,'bright',.0006,side*(z+.0004)); s.K(x-l*.1,y,.0025,.0026,'worn',side*(z+.0012))
    def pad(s,pts,w,mat='rubber'): return s.P(pts,w,mat,.003,seg=3)
MC={}
SP={ # colour, metal, rough, edge wear, grain
 'smoke':((.05,.042,.032),.1,.22,.15,0),
 'steel':((.030,.031,.034),.85,.42,.55,0),'black':((.018,.018,.02),.1,.5,.25,0),'poly':((.026,.026,.028),0,.62,.12,1),'dark':((.004,.004,.004),0,.85,0,0),'worn':((.20,.20,.21),.95,.3,.4,0),'bright':((.46,.46,.47),1,.22,.2,0),'rubber':((.012,.012,.012),0,.82,0,1),'lens':((.01,.03,.07),.2,.05,0,0),'grey':((.10,.105,.115),.5,.45,.45,0),'tan':((0.1815,0.1293,0.0688),0,.6,.3,1),'tanm':((0.1650,0.1210,0.0688),.3,.48,.55,0),'od':((0.0425,0.0525,0.0250),0,.6,.3,1),'odm':((0.0400,0.0475,0.0240),.3,.5,.5,0),'wood':((0.1200,0.0425,0.0140),0,.36,.1,2),'dwood':((0.0600,0.0228,0.0096),0,.4,.1,2),'bake':((0.1092,0.0252,0.0084),0,.3,.15,1),'white':((0.4650,0.4800,0.4950),.1,.35,.3,0),'nickel':((.55,.55,.56),1,.2,.15,0),'gold':((.75,.47,.12),1,.25,.2,0),'red':((0.2500,0.0100,0.0075),.1,.4,.3,0),'glow':((.05,.6,1.0),0,.3,0,0),'blade':((.62,.64,.67),1,.16,.1,0),'wrap':((.07,.012,.014),0,.8,0,1),'yellow':((0.3900,0.2280,0.0180),.1,.45,.4,0),'brass':((.62,.38,.11),1,.28,.2,0),'purple':((0.0765,0.0225,0.1800),.4,.35,.3,0)}
def MAT(k):
    if k in MC: return MC[k]
    c,me,ro,we,gr=SP[k]; m=bpy.data.materials.new(k); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); b=N.new('ShaderNodeBsdfPrincipled'); b.name='B'; L.new(b.outputs[0],out.inputs[0])
    def nd(ty,**k):
        n=N.new(ty)
        for a,v in k.items():
            if a.startswith('i_'): n.inputs[a[2:].replace('_',' ')].default_value=v
            else: setattr(n,a,v)
        return n
    def mth(op,a,bb=None,clamp=False):
        n=nd('ShaderNodeMath',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,bb)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L.new(v,n.inputs[i])
        return n.outputs[0]
    tc=nd('ShaderNodeTexCoord').outputs['Object']
    def noise(s,d=6,r=.6,st=None):
        n=nd('ShaderNodeTexNoise',i_Scale=s,i_Detail=d,i_Roughness=r)
        if st: mp=nd('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; L.new(tc,mp.inputs[0]); L.new(mp.outputs[0],n.inputs['Vector'])
        else: L.new(tc,n.inputs['Vector'])
        return n.outputs[0]
    fine=noise(900,2,.7); mid=noise(70,8,.65); big=noise(14,4,.6)
    col=nd('ShaderNodeMix',data_type='RGBA'); col.inputs[6].default_value=(*[v*.72 for v in c],1); col.inputs[7].default_value=(*[min(1,v*1.3) for v in c],1); L.new(mid,col.inputs[0]); colo=col.outputs[2]; h=mth('MULTIPLY',fine,.25 if gr==1 else .08)
    if gr==2:
        w=nd('ShaderNodeTexWave',wave_type='BANDS',bands_direction='Y',i_Scale=26,i_Distortion=14,i_Detail=5); w.inputs['Detail Scale'].default_value=1.2; mp=nd('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.16,1,1); L.new(tc,mp.inputs[0]); L.new(mp.outputs[0],w.inputs['Vector']); fib=noise(160,6,.7,(.05,1,1)); g=mth('ADD',mth('MULTIPLY',w.outputs[1],.55),mth('MULTIPLY',fib,.6)); cr=nd('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.22; cr.color_ramp.elements[0].color=(*[v*.5 for v in c],1); cr.color_ramp.elements[1].position=.85; cr.color_ramp.elements[1].color=(*[min(1,v*1.35) for v in c],1); L.new(g,cr.inputs[0]); colo=cr.outputs[0]; h=mth('MULTIPLY',g,.5)
    # bare metal where hands and slings rub the edges
    ao=nd('ShaderNodeAmbientOcclusion',samples=6,inside=False); ao.inputs['Distance'].default_value=.02; aoi=nd('ShaderNodeAmbientOcclusion',samples=6,inside=True); aoi.inputs['Distance'].default_value=.0045; edge=mth('MULTIPLY',mth('SUBTRACT',1,aoi.outputs[1]),1.9,True); wm=mth('MULTIPLY',mth('MULTIPLY',mth('SUBTRACT',mth('ADD',edge,mth('MULTIPLY',mid,.9)),.92),5,True),we,True)
    wc=(.34,.34,.35) if me>.25 or k in('black',) else tuple(min(1,v*1.9+.03) for v in c); mx=nd('ShaderNodeMix',data_type='RGBA'); L.new(wm,mx.inputs[0]); L.new(colo,mx.inputs[6]); mx.inputs[7].default_value=(*wc,1)
    # dirt in the corners
    dr=mth('POWER',ao.outputs[1],1.3); md=nd('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); md.inputs[0].default_value=1; L.new(mx.outputs[2],md.inputs[6]); cc=nd('ShaderNodeCombineColor'); dd=mth('ADD',mth('MULTIPLY',dr,.8),.2); [L.new(dd,cc.inputs[i]) for i in range(3)]; L.new(cc.outputs[0],md.inputs[7]); md.name='COL'
    sc=mth('MULTIPLY',mth('GREATER_THAN',noise(38,9,.78,(.14,1,1)),.66),.16 if we>0 else 0); r=mth('ADD',mth('ADD',ro-.14,mth('MULTIPLY',big,.28)),mth('SUBTRACT',sc,mth('MULTIPLY',wm,.14)),True); r=mth('MAXIMUM',r,.05); mt=mth('MAXIMUM',mth('MULTIPLY',wm,1 if me>.25 else 0),me,True)
    bv=nd('ShaderNodeBevel',samples=6); bv.inputs['Radius'].default_value=.0011; bp=nd('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35 if gr else .16; bp.inputs['Distance'].default_value=.0006; L.new(h,bp.inputs['Height']); L.new(bv.outputs[0],bp.inputs['Normal'])
    L.new(md.outputs[2],b.inputs['Base Color']); L.new(r,b.inputs['Roughness']); L.new(mt,b.inputs['Metallic']); L.new(bp.outputs[0],b.inputs['Normal'])
    # three pictures leave through emission: colour; occlusion, roughness, metal
    em=nd('ShaderNodeEmission'); em.name='E'; cm=nd('ShaderNodeCombineColor'); cm.name='ORM'; L.new(ao.outputs[1],cm.inputs[0]); L.new(r,cm.inputs[1]); L.new(mt,cm.inputs[2]); im=nd('ShaderNodeTexImage'); im.name='T'; MC[k]=m; return m
def wire(m,what):
    t=m.node_tree; N=t.nodes; L=t.links; out=next(n for n in N if n.type=='OUTPUT_MATERIAL')
    if what=='n': L.new(N['B'].outputs[0],out.inputs[0]); return
    L.new(N['COL'].outputs[2] if what=='c' else N['ORM'].outputs[0],N['E'].inputs[0]); L.new(N['E'].outputs[0],out.inputs[0])
