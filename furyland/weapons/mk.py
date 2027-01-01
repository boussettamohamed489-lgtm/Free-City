# mk.py out name[,name] [size] : builds, unwraps, bakes and writes weapons
import sys,os,json,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import bpy,bmesh,numpy as np
from lib import *; import lib,guns1
try: import guns2; ALL={**guns1.A,**guns2.A}
except ImportError: ALL=guns1.A
out,names=sys.argv[1],sys.argv[2].split(','); S=int(sys.argv[3]) if len(sys.argv)>3 else 1024; TH=int(os.environ.get('TH',1)); os.makedirs(out,exist_ok=True)
import gear; ALL.update(gear.A)
if names==['all']: names=list(ALL)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.render.threads_mode='FIXED'; sc.render.threads=TH; sc.cycles.samples=int(os.environ.get('SMP',10)); sc.cycles.use_denoising=False; sc.render.bake.margin=6; sc.view_settings.view_transform='Raw' if 'Raw' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
for n in names:
    t0=time.time(); g=G(n); lib.MC.clear(); [bpy.data.materials.remove(m) for m in list(bpy.data.materials)]; info=ALL[n](g); P=g.parts; bpy.ops.object.select_all(action='DESELECT')
    for o in P: o.select_set(True)
    bpy.context.view_layer.objects.active=P[0]; bpy.ops.object.join(); o=P[0]; me=o.data; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); bmesh.ops.dissolve_degenerate(bm,dist=1e-6,edges=bm.edges); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=.7); md=o.modifiers.new('wn','WEIGHTED_NORMAL'); md.keep_sharp=True; bpy.ops.object.modifier_apply(modifier='wn')
    uv=me.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.0025,area_weight=.3,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    for w in 'con':
        im=bpy.data.images.new(w,S,S,alpha=False,float_buffer=False); im.colorspace_settings.name='sRGB' if w=='c' else 'Non-Color'
        for m in me.materials: wire(m,w); T=m.node_tree.nodes['T']; T.image=im; T.select=True; m.node_tree.nodes.active=T
        bpy.ops.object.bake(type='NORMAL' if w=='n' else 'EMIT',margin=6); im.filepath_raw=f'{out}/{n}_{w}.png'; im.file_format='PNG'; im.save(); 
        if w=='c': C=np.array(im.pixels[:],dtype=np.float32).reshape(S,S,4)
        if w=='o': OR=np.array(im.pixels[:],dtype=np.float32).reshape(S,S,4)
    me.calc_loop_triangles(); nt=len(me.loop_triangles); nl=len(me.loops); co=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.empty(nl,'i'); me.loops.foreach_get('vertex_index',vi); no=np.empty(nl*3,'f'); me.corner_normals.foreach_get('vector',no); no=no.reshape(-1,3); u=np.empty(nl*2,'f'); me.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,2); tl=np.empty(nt*3,'i'); me.loop_triangles.foreach_get('loops',tl)
    px=np.clip((u*S).astype(int),0,S-1); srgb=C[px[:,1],px[:,0],:3]; orm=OR[px[:,1],px[:,0],:3]; p=co[vi]; pos=np.c_[p[:,2],p[:,1],-p[:,0]]; nor=np.c_[no[:,2],no[:,1],-no[:,0]]
    key=np.round(np.c_[pos*2e4,nor*120,u*8192]).astype(np.int64); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); I=inv.ravel()[tl].reshape(-1,3)
    np.savez_compressed(f'{out}/{n}.npz',p=pos[ix],n=nor[ix],u=np.c_[u[ix][:,0],1-u[ix][:,1]],c=srgb[ix],o=orm[ix],i=I,info=np.array(info,'f')); print(n,'tris',nt,'verts',len(ix),round(time.time()-t0,1),'s',flush=True)
