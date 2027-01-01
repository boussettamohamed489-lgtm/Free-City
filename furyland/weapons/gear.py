# What a fighter wears: three vests with their packs, three helmets, and the things that lie around. Written in body axes: x to the left, y up, z forward.
import bpy,bmesh,math,random; from mathutils import Vector,Matrix; import lib; from lib import SP
SP.update({'cl1':((0.0489,0.0517,0.0287),0,.86,.25,1),'we1':((0.0650,0.0625,0.0375),0,.8,.3,1),'cl2':((0.0375,0.0465,0.0660),0,.84,.25,1),'we2':((0.0638,0.0750,0.0975),0,.8,.3,1),'cl3':((0.0293,0.0293,0.0346),0,.8,.25,1),'we3':((0.0575,0.0575,0.0638),0,.78,.3,1),'pl':((.02,.02,.022),0,.5,.15,0),'gold':((.75,.43,.1),.9,.3,.3,0),'blue':((0.0640,0.2400,0.4960),.2,.4,.2,0),'grn':((0.1500,0.2040,0.0840),.1,.5,.2,0),'redc':((0.1890,0.0090,0.0081),0,.5,.25,0),'whp':((.75,.75,.73),0,.5,.15,0),'gelb':((0.0800,0.3360,0.4960),.1,.12,0,0),'brass':((.62,.38,.12),.95,.25,.3,0),'sh1':((0.0450,0.0475,0.0275),.1,.55,.45,0),'sh2':((0.0409,0.0505,0.0706),.1,.5,.45,0),'sh3':((0.0333,0.0333,0.0381),.15,.42,.4,0)})
inv=lambda p:Vector((-p[2],p[1],p[0]))
def put(g,bm,m,f=None,sm=True):
    for v in bm.verts:
        p=v.co
        if f: p=Vector(f(p))
        v.co=inv(p)
    return g.put(bm,m,sm)
def soft(g,w,h,d,x,y,z,m,r=.02,bul=(0,0,0),bend=0,rx=0,ry=0,rz=0,n=9,f=None): # a cushion: round edges, swollen faces, bent round the body
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2); bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=n,use_grid_fill=True); H=(w/2,h/2,d/2); r=min(r,min(H)*.98); R=Matrix.Rotation(ry,3,'Y')@Matrix.Rotation(rx,3,'X')@Matrix.Rotation(rz,3,'Z')
    for v in bm.verts:
        u=Vector([max(-1,min(1,1.08*c if abs(c)<.95 else c)) for c in v.co]); p=Vector([u[i]*H[i] for i in range(3)]); q=Vector([max(-(H[i]-r),min(H[i]-r,p[i])) for i in range(3)]); e=p-q; p=q+(e.normalized()*r if e.length>1e-9 else e); a=[1-min(1,abs(p[i]/H[i]))**2.2 for i in range(3)]
        p+=Vector((bul[0]*a[1]*a[2]*(1 if p.x>0 else -1)*(abs(u.x)>.9),bul[1]*a[0]*a[2]*(1 if p.y>0 else -1)*(abs(u.y)>.9),bul[2]*a[0]*a[1]*(1 if p.z>0 else -1)*(abs(u.z)>.9))); p=R@p; p+=Vector((x,y,z)); p.z-=bend*p.x*p.x*(1 if z>0 else -1); v.co=p
    return put(g,bm,m,f)
def strip(g,pts,w,t,m,side=(1,0,0)): # a flat strap through points, w wide along side
    s=Vector(side).normalized(); P=[Vector(p) for p in pts]; Q=[]
    for i in range(len(P)-1):
        a=P[max(0,i-1)];b=P[i];c=P[i+1];d=P[min(len(P)-1,i+2)]
        for k in range(6): u=k/6; Q.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    Q.append(P[-1]); bm=bmesh.new(); R=[]
    for i,p in enumerate(Q): T=(Q[min(i+1,len(Q)-1)]-Q[max(0,i-1)]).normalized(); n=T.cross(s).normalized()*t/2; R.append([bm.verts.new(p+v) for v in(s*w/2+n,-s*w/2+n,-s*w/2-n,s*w/2-n)])
    for a,b in zip(R,R[1:]):
        for k in range(4): bm.faces.new((a[k],a[(k+1)%4],b[(k+1)%4],b[k]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); return put(g,bm,m,None,False)
def rod(g,a,b,r,m,seg=14,hole=False):
    a,b=Vector(a),Vector(b); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=(b-a).length); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>1],offset=min(r*.18,.004),segments=2,affect='EDGES'); M=(b-a).to_track_quat('Z','Y').to_matrix()
    for v in bm.verts: v.co=M@v.co+(a+b)/2
    return put(g,bm,m)
def buckle(g,x,y,z,s=1,ry=0): soft(g,.03*s,.022*s,.008*s,x,y,z,'pl',.003,ry=ry,n=3); soft(g,.018*s,.01*s,.01*s,x,y,z,'dark',.002,ry=ry,n=2)
def molle(g,w,y0,rows,zf,m,step=.03,cols=6,x=0,sg=1):
    for i in range(rows):
        y=y0-i*step; strip(g,[(x+(k/10-.5)*w,y,zf(x+(k/10-.5)*w,y)) for k in range(11)],.018,.0035,m,(0,1,0))
        for k in range(cols+1): q=x+(k/cols-.5)*w*.97; soft(g,.0035,.02,.003,q,y,zf(q,y)+.0022*sg,'dark',.001,n=1)
def vest(l):
    def f(g):
        C,W='cl%d'%l,'we%d'%l; B=1.15; zf=lambda x,y:.168-B*x*x+.012*(1-min(1,abs(y/.19))**2); zb=lambda x,y:-.155+B*.9*x*x-.008
        soft(g,.315,.335,.05,0,.0,.14,C,.024,(0,0,.012),B); soft(g,.2,.11,.046,0,.165,.137,C,.022,(0,0,.006),B) # plate and its upper edge
        soft(g,.33,.39,.05,0,.02,-.135,C,.024,(0,0,.01),B*.9)
        for q in(-1,1):
            strip(g,[(q*.095,.19,.15),(q*.105,.243,.09),(q*.112,.262,.0),(q*.108,.25,-.08),(q*.1,.2,-.145)],.052,.02,C); strip(g,[(q*.096,.18,.166),(q*.106,.252,.095),(q*.112,.274,.0),(q*.108,.262,-.085),(q*.1,.19,-.158)],.03,.005,W); buckle(g,q*.099,.205,.163,1.1)
            strip(g,[(q*.15,-.055,.118),(q*.186,-.055,.06),(q*.196,-.055,0),(q*.186,-.055,-.06),(q*.15,-.055,-.118)],.15,.02,C,(0,1,0))
            for k in range(4): strip(g,[(q*.155,-.005-k*.034,.126),(q*.1965,-.005-k*.034,.06),(q*.2085,-.005-k*.034,0),(q*.1965,-.005-k*.034,-.06)],.017,.004,W,(0,1,0))
        molle(g,.27,.1,2,zf,W); n=3
        for i in range(n): # magazines in their pouches
            x=(i-1)*.088; z=zf(x,-.08)+.022; a=-(i-1)*.2; soft(g,.078,.125,.044,x,-.095,z,C,.011,(0,0,.006),0,ry=a*-1); soft(g,.06,.05,.024,x,-.02,z-.002,'pl',.005,ry=-a); soft(g,.08,.034,.05,x,-.043,z+.001,W,.01,(0,0,.004),0,ry=-a); strip(g,[(x,-.03,z+.024),(x,-.06,z+.031),(x,-.1,z+.03)],.02,.003,'we%d'%(l),(1,0,0)); buckle(g,x,-.085,z+.033,.8)
            for k in(0,1): strip(g,[(x-.036,-.125-k*.018,z+.0235),(x,-.125-k*.018,z+.029),(x+.036,-.125-k*.018,z+.0235)],.011,.003,W,(0,1,0))
        soft(g,.09,.05,.006,-.07,.135,zf(-.07,.135)+.008,'dark',.003,n=3,ry=-.15); soft(g,.074,.036,.006,-.07,.135,zf(-.07,.135)+.0115,('grn','blue','gold')[l-1],.003,n=3,ry=-.15)
        soft(g,.05,.1,.03,.085,.12,zf(.085,.12)+.018,'pl',.007,ry=.2); rod(g,(.1,.165,zf(.085,.12)+.016),(.103,.3 if l>1 else .25,zf(.085,.12)+.01),.0035,'rubber',8); rod(g,(.075,.165,zf(.085,.12)+.018),(.075,.182,zf(.085,.12)+.018),.007,'pl'); [soft(g,.03,.004,.004,.087,.145-k*.01,zf(.085,.12)+.0345,'dark',.001,n=1,ry=.2) for k in range(4)]; strip(g,[(.055,.1,zf(.085,.12)+.03),(.087,.1,zf(.085,.12)+.0365),(.115,.1,zf(.085,.12)+.026)],.016,.003,W,(0,1,0))
        # the pack
        D=(.1,.125,.145)[l-1]; H=(.3,.35,.38)[l-1]; w=(.25,.275,.29)[l-1]; z0=-.165; zc=z0-D/2; bk=z0-D
        soft(g,w,H,D,0,.03,zc,C,.045,(.01,.008,.014)); soft(g,w*.96,.075,D*1.06,0,.03+H/2-.03,zc-.004,C,.034,(0,.006,.008)); strip(g,[(-w*.47,.03+H/2-.07,bk-.006),(0,.03+H/2-.073,bk-.02),(w*.47,.03+H/2-.07,bk-.006)],.01,.005,'dark',(0,1,0))
        soft(g,w*.78,H*.44,.06,0,-.055,bk-.018,C,.026,(0,0,.008)); strip(g,[(-w*.36,-.055+H*.15,bk-.047),(0,-.055+H*.16,bk-.056),(w*.36,-.055+H*.15,bk-.047)],.006,.005,'dark',(0,1,0)); soft(g,.012,.022,.006,w*.3,-.055+H*.14,bk-.054,'worn',.002,n=2)
        molle(g,w*.7,-.06,3,lambda x,y:bk-.0545+.5*x*x,W,.028,5,0,-1)
        for q in(-1,1):
            strip(g,[(q*w*.3,.03+H/2+.004,zc+.02),(q*w*.3,.03+H/2-.006,bk+.005),(q*w*.3,.1,bk-.017),(q*w*.3,.045,bk-.02)],.022,.004,W); buckle(g,q*w*.3,.075,bk-.021,1); 
            for y in(.11,-.09): strip(g,[(q*(w/2-.02),y,z0+.0),(q*(w/2+.012),y-.006,zc),(q*(w/2-.015),y-.012,bk+.004)],.018,.004,W,(0,1,0))
            if l>1: soft(g,.06,.2,.085,q*(w/2+.03),-.03,zc-.004,C,.024,(.008,0,0)); strip(g,[(q*(w/2+.035),.03,zc+.045),(q*(w/2+.069),.03,zc),(q*(w/2+.035),.03,zc-.05)],.02,.004,W,(0,1,0)); soft(g,.064,.034,.09,q*(w/2+.03),.07,zc-.004,W,.014,(0,.004,0))
            soft(g,.05,.02,.12,q*(w*.33),-.14-.0,zc,'pl',.006,n=3) if l==3 else 0
        strip(g,[(-.035,.03+H/2+.004,z0-.02),(-.02,.03+H/2+.034,z0-.022),(.02,.03+H/2+.034,z0-.022),(.035,.03+H/2+.004,z0-.02)],.02,.006,W,(0,0,1))
        if l>1: # the rolled mat on top or below
            y=-.145-.02 if l==2 else .03+H/2+.045; z=zc-.01; rod(g,(-w*.56,y,z),(w*.56,y,z),.044,('','we2','we3')[l-1],26); [rod(g,(q*w*.562,y,z),(q*w*.568,y,z),.034-.0*q,'dark',20) for q in(-1,1)]; [rod(g,(x-.01,y,z),(x+.01,y,z),.0465,'pl',26) for x in(-w*.3,w*.3)]
        if l==3:
            for q in(-1,1): soft(g,.105,.03,.13,q*.168,.232,0,C,.014,(0,.008,0),0,rz=-q*.55); soft(g,.07,.008,.09,q*.178,.246,0,'gold' ,.003,rz=-q*.55,n=4); 
            soft(g,.06,.035,.006,0,.155,bk-.017,'gold',.003,n=3)
        return (0,0,0,0)
    return f
def helm(l):
    def f(g):
        M='sh%d'%l; a,b,c=.128,.142,.15; cy=.1;
        low=lambda x,z:(-.02+.22*max(0,z)**2 if z>0 else -.02-.34*min(1,-z*1.3)) -(.16 if l==1 else 0)*(1-abs(z)) -(.05 if l>1 else 0)*(z<-.2)+ (.13*max(0,1-abs(z)/.55) if l>1 else 0)
        bm=bmesh.new(); N=72; rows=[]; E=[]
        for i in range(N):
            t=i/N*2*math.pi; e=0
            for _ in range(12): e=e*.5+.5*math.asin(max(-.9,min(.9,low(math.sin(t)*math.cos(e),math.cos(t)*math.cos(e)))))
            E.append(e)
        for _ in range(3): E=[(E[i-1]+2*E[i]+E[(i+1)%N])/4 for i in range(N)]
        def at(i,u):
            t=i/N*2*math.pi; e=E[i%N]+(math.pi/2-E[i%N])*u; y=math.sin(e); k=1+.03*max(0,1-abs(y-.1)*3)*(l==1); return Vector((math.sin(t)*math.cos(e)*a*k,y*b+cy,math.cos(t)*math.cos(e)*c*k))
        for j in range(20): rows.append([bm.verts.new(at(i,j/20)) for i in range(N)])
        top=bm.verts.new((0,b+cy,0))
        for p,q in zip(rows,rows[1:]):
            for i in range(N): bm.faces.new((p[i],p[(i+1)%N],q[(i+1)%N],q[i]))
        for i in range(N): bm.faces.new((rows[-1][i],rows[-1][(i+1)%N],top))
        R=[at(i,0) for i in range(N)]+[at(0,0)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bmesh.ops.solidify(bm,geom=bm.faces[:],thickness=.007); put(g,bm,M)
        bm=bmesh.new(); Q=[]
        for i,p in enumerate(R): T=(R[(i+1)%N]-R[(i-1)%N if i else N-1]).normalized(); n=Vector((p.x,0,p.z)).normalized(); u=T.cross(n).normalized(); Q.append([bm.verts.new(p+n*.0065*math.cos(h)+u*.0055*math.sin(h)) for h in [j/8*6.283 for j in range(8)]])
        for p,q in zip(Q,Q[1:]):
            for k in range(8): bm.faces.new((p[k],p[(k+1)%8],q[(k+1)%8],q[k]))
        put(g,bm,'rubber'); S=lambda x,y,z,k=1.012:Vector((x*a*k,y*b*k+cy,z*c*k)); on=lambda az,el,k=1.012:S(math.sin(az)*math.cos(el),math.sin(el),math.cos(az)*math.cos(el),k)
        if l==1:
            strip(g,[on(t/20*6.283,.13,1.035) for t in range(21)],.02,.005,'we1',(0,1,0)); [soft(g,.022,.014,.006,*on(q*2.4,.13,1.055),'pl',.002,n=2,ry=q*2.4) for q in(-1,1)]; soft(g,.03,.05,.02,*on(.9,.2,1.06),'we1',.008,ry=.9)
            for q in(-1,1): rod(g,on(q*1.57,.5,1.0),on(q*1.57,.5,1.03),.006,'worn',10)
            return (0,0,0,0)
        for q in(-1,1): # rails, pads and screws
            for i in range(7): p=on(q*(1.15+i*.14),.2+.05*math.sin(i/6*3.14),1.03); soft(g,.012,.022,.016,p.x,p.y,p.z,'pl',.003,n=2,ry=q*(1.15+i*.14))
            strip(g,[on(q*(1.02+i*.125),.2+.05*math.sin(i/8*3.14),1.02) for i in range(9)],.014,.008,'pl',(0,1,0)); rod(g,on(q*1.0,.19,1.0),on(q*1.0,.19,1.045),.005,'worn',10); rod(g,on(q*2.1,.2,1.0),on(q*2.1,.2,1.045),.005,'worn',10)
        soft(g,.04,.05,.012,*on(0,.36,1.03),'pl',.005,rx=-.42); soft(g,.024,.03,.012,*on(0,.36,1.075),'worn',.003,rx=-.42,n=3); soft(g,.05,.03,.02,*on(3.1416,.15,1.05),'pl',.006); [strip(g,[on(q*(2.2+k*.1),.1+.05*(1-k/6),1.02) for k in range(7)],.012,.004,'we%d'%l,(0,1,0)) for q in(-1,1)]
        if l==2: soft(g,.05,.022,.024,*on(-.95,.42,1.07),'pl',.006,ry=-.95); rod(g,on(-.86,.42,1.06),on(-.72,.42,1.08),.009,'worn'); soft(g,.06,.04,.004,*on(3.1416,.55,1.016),'blue',.002,rx=.55+3.1416,n=3)
        if l==3: # ear shells, goggles pushed up, a gold line
            for q in(-1,1):
                p=Vector((q*.131,.062,.004)); soft(g,.036,.082,.066,*p,'sh3',.017,(.006,0,0)); soft(g,.01,.056,.042,q*.1515,.062,.004,'gold',.004,n=4); strip(g,[(q*.137,.1,.004),(q*.139,.13,.002),(q*.136,.155,0)],.016,.005,'pl',(0,0,1))
            def gog(p): return p
            pts=[on((i/16-.5)*1.5,.4,1.07) for i in range(17)]; strip(g,pts,.052,.02,'pl',(0,.92,-.38)); strip(g,[on((i/16-.5)*1.34,.4,1.15) for i in range(17)],.038,.006,'lens',(0,.92,-.38)); strip(g,[on(.75+i/10*4.78,.4-.1*math.sin(i/10*3.14),1.03) for i in range(11)],.022,.004,'we3',(0,1,0))
            strip(g,[on(0,.75+i/10*1.6,1.018) for i in range(11)],.01,.003,'gold',(1,0,0))
        return (0,0,0,0)
    return f
def med(g):
    soft(g,.44,.28,.18,0,.16,0,'redc',.035,(.006,.006,.012)); soft(g,.445,.012,.186,0,.2,0,'dark',.004,n=5); soft(g,.17,.05,.012,0,.15,.098,'whp',.004,n=4); soft(g,.05,.17,.013,0,.15,.0985,'whp',.004,n=4)
    strip(g,[(-.1,.3,0),(-.07,.345,0),(.07,.345,0),(.1,.3,0)],.03,.012,'pl',(0,0,1))
    for q in(-1,1): strip(g,[(q*.15,.302,-.07),(q*.15,.305,.04),(q*.15,.26,.1),(q*.15,.06,.1),(q*.15,.022,.05)],.03,.005,'we3'); buckle(g,q*.15,.19,.106,1.3); soft(g,.05,.16,.12,q*.238,.13,0,'redc',.02,(.006,0,0))
    return (0,0,0,0)
def gel(g):
    rod(g,(0,.07,0),(0,.44,0),.075,'gelb',28); [rod(g,(0,y,0),(0,y+h,0),r,m,28) for y,h,r,m in((0,.06,.095,'pl'),(.06,.018,.088,'worn'),(.43,.05,.09,'pl'),(.415,.016,.086,'worn'),(.48,.03,.05,'steel'))]
    for i in range(4): a=i*1.571+.785; x,z=.084*math.cos(a),.084*math.sin(a); rod(g,(x,.05,z),(x,.45,z),.009,'steel',10)
    strip(g,[(-.05,.49,0),(-.045,.56,0),(.045,.56,0),(.05,.49,0)],.022,.008,'pl',(0,0,1)); soft(g,.07,.05,.01,0,.25,.078,'whp',.004,n=3); return (0,0,0,0)
def gren(g):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=20,radius=1)
    for v in bm.verts: p=v.co; a=math.atan2(p.y,p.x); k=1-.045*(abs(math.sin(a*4))<.22)-.045*(abs(math.sin(p.z*6.5))<.22)*(abs(p.z)<.9); v.co=Vector((p.x*.075*k,p.z*.095*k+.1,p.y*.075*k))
    put(g,bm,'od'); rod(g,(0,.185,0),(0,.225,0),.027,'steel'); rod(g,(0,.225,0),(0,.245,0),.018,'worn'); strip(g,[(0,.243,-.005),(0,.243,.03),(0,.2,.065),(0,.13,.087),(0,.08,.088)],.022,.005,'worn'); g.parts.append(None); g.parts.pop(); strip(g,[(.02+.024*math.cos(t*.5236),.23+.024*math.sin(t*.5236)-.01,-.012) for t in range(13)],.004,.004,'bright',(0,0,1)); return (0,0,0,0)
def smoke(g):
    rod(g,(0,.005,0),(0,.2,0),.052,'grey',28); rod(g,(0,.07,0),(0,.13,0),.0528,'blue',28); rod(g,(0,0,0),(0,.01,0),.055,'steel',28); rod(g,(0,.196,0),(0,.208,0),.055,'steel',28); rod(g,(0,.208,0),(0,.25,0),.02,'worn'); strip(g,[(0,.25,-.004),(0,.25,.025),(0,.215,.055),(0,.1,.063)],.02,.005,'worn'); strip(g,[(.02+.022*math.cos(t*.5236),.235+.022*math.sin(t*.5236),-.01) for t in range(13)],.004,.004,'bright',(0,0,1)); return (0,0,0,0)
def ammo(g):
    soft(g,.3,.19,.17,0,.1,0,'od',.008,n=3); soft(g,.31,.035,.18,0,.2,0,'od',.008,n=3); strip(g,[(-.07,.215,0),(-.055,.25,0),(.055,.25,0),(.07,.215,0)],.022,.006,'steel',(0,0,1)); soft(g,.014,.07,.05,.157,.17,0,'steel',.003,n=2); [soft(g,.3,.008,.004,0,y,.0865,'od',.002,n=2) for y in(.05,.14)]; soft(g,.15,.05,.003,0,.095,.087,'whp',.001,n=2)
    for i in range(7): x=-.09+i*.03; rod(g,(x,0.0,.12),(x,.055,.12),.009,'brass',14); rod(g,(x,.055,.12),(x,.072,.12),.0055,'brass',12)
    return (0,0,0,0)
A={'vest1':vest(1),'vest2':vest(2),'vest3':vest(3),'helm1':helm(1),'helm2':helm(2),'helm3':helm(3),'med':med,'gel':gel,'gren':gren,'smoke':smoke,'ammo':ammo}
