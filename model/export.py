# Bakes soft shadow into every corner, drops what can never be seen, and packs the bike for the app.
import bpy,os,sys,numpy as np,math,struct,time
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);sys.argv=sys.argv[:1];import build
t0=time.time();O=build.build();s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=160
MN=list(build.MAT);X=lambda o:o['m']
W=bpy.data.worlds.new('w');s.world=W;s.world.light_settings.distance=2.2
G={'body':[],'FW':[],'RW':[],'glass':[]}
for o in O:G['FW' if o.name.startswith('FW_') else 'RW' if o.name.startswith('RW_') else 'glass' if o['m']=='glass' else 'body'].append(o)
def join(L):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L:o.select_set(True)
    bpy.context.view_layer.objects.active=L[0];bpy.ops.object.join();o=L[0]
    m=o.modifiers.new('t','TRIANGULATE');m.keep_custom_normals=True;dg=bpy.context.evaluated_depsgraph_get();e=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=e;e.color_attributes.new('ao','FLOAT_COLOR','CORNER');e.color_attributes.active_color_index=0;return o
J={k:join(v) for k,v in G.items()}
bpy.ops.mesh.primitive_grid_add(x_subdivisions=96,y_subdivisions=40,size=1,location=(4.2,0,0));g=bpy.context.object;g.scale=(11,4.6,1);bpy.ops.object.transform_apply(scale=True);g.data.color_attributes.new('ao','FLOAT_COLOR','CORNER')
o=g;m=o.modifiers.new('t','TRIANGULATE');dg=bpy.context.evaluated_depsgraph_get();e=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=e;e.color_attributes.active_color_index=0
def bake(o,hide):
    for h in hide:h.hide_render=True
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    for h in hide:h.hide_render=False
    a=np.zeros(len(o.data.loops)*4,'f');o.data.color_attributes['ao'].data.foreach_get('color',a);return a.reshape(-1,4)[:,0]
B={}
B['body']=bake(J['body'],[J['glass']]);
for w in('FW','RW'):B[w]=bake(J[w],[x for x in(J['body'],J['glass'],g)])
B['glass']=np.ones(len(J['glass'].data.loops),'f')
s.world.light_settings.distance=3.5;B['g']=bake(g,[J['glass']]);print('baked',round(time.time()-t0,1))
out={}
VV=[];II=[];parts=[];tot=0
def q(o,ao,name,cull):
    global tot
    e=o.data;n=len(e.loops);co=np.zeros(len(e.vertices)*3,'f');e.vertices.foreach_get('co',co);co=co.reshape(-1,3);vi=np.zeros(n,'i');e.loops.foreach_get('vertex_index',vi);nr=np.zeros(n*3,'f');e.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3)
    mi=np.zeros(len(e.polygons),'i');e.polygons.foreach_get('material_index',mi);mm=mi*0 if name=='ground' else np.array([MN.index(m.name.split('.')[0]) for m in e.materials])[mi]
    P=co[vi].reshape(-1,3,3);N=nr.reshape(-1,3,3);A=ao.reshape(-1,3).copy()
    if cull: # corners buried in another part take their shade from the visible corners, so it does not smear
        mx=A.max(1,keepdims=True);A=np.where((A<mx*.4)&(mx>.1),mx*.62,A)
    ok=np.ones(len(P),bool)
    if cull:ok=(A.max(1)>1e-6)|(mm==MN.index('core'))
    ar=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1);ok&=ar>1e-9
    P,N,A,mm=P[ok],N[ok],A[ok],mm[ok]
    # centimetre units to 1/40 picture unit steps, around the middle of the picture
    if name=='ground': # a smooth shadow that fades out before the edge
        from scipy.spatial import cKDTree
        Q_,iv=np.unique(np.round(P.reshape(-1,3)[:,:2],4),axis=0,return_inverse=True);iv=iv.ravel();k=1-np.bincount(iv,A.ravel())/np.bincount(iv);tr=cKDTree(Q_);out=np.zeros(len(Q_))
        for i_,(l_,p_) in enumerate(zip(tr.query_ball_point(Q_,.34),Q_)):w_=np.exp(-((Q_[l_]-p_)**2).sum(1)/.034);out[i_]=(w_*k[l_]).sum()/w_.sum()
        e_=np.hypot((Q_[:,0]-4.2)/5.4,Q_[:,1]/2.25);out*=np.clip((1-e_)/.45,0,1)**1.2;A=(1-out)[iv].reshape(-1,3)
    pq=np.round(np.stack([P[...,0]/.01-420,275-P[...,2]/.01+0,-P[...,1]/.01],-1)*40).astype('i4') # y down, z to the right side
    pq[...,1]=np.round((560-P[...,2]/.01-285)*40)
    nn=np.stack([N[...,0],-N[...,2],-N[...,1]],-1);nq=np.round(nn*127).astype('i4');aq=np.round(np.clip(A,0,1)**.5*255).astype('i4')
    rec=np.concatenate([pq,nq,aq[...,None],np.repeat(mm[:,None,None],3,1)],-1).reshape(-1,8)
    # soften the noise of the bake: same place, same value
    key=rec[:,:6];_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();av=np.bincount(inv,rec[:,6])/np.bincount(inv);rec[:,6]=np.round(av[inv]).astype('i4')
    # order by material, then by place, so that it packs well
    T=rec.reshape(-1,3,8);d=(T[:,0]==T[:,1]).all(1)|(T[:,1]==T[:,2]).all(1)|(T[:,0]==T[:,2]).all(1);T=T[~d]
    o_=np.lexsort((np.arange(len(T)),T[:,0,7]));T=T[o_];U,first,inv=np.unique(T.reshape(-1,8),axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    order=np.argsort(first);rank=np.empty_like(order);rank[order]=np.arange(len(order));U=U[order];I=rank[inv]
    VV.append(U);II.append(I+tot);parts.append((name,len(I),len(U)));tot+=len(U)
q(J['body'],B['body'],'body',True);q(J['FW'],B['FW'],'fw',True);q(J['RW'],B['RW'],'rw',True);q(J['glass'],B['glass'],'glass',False);q(g,B['g'],'ground',False)
U=np.vstack(VV);I=np.concatenate(II);print(parts,len(U),'verts',len(I)//3,'tris',round(time.time()-t0,1))

# file: counts, then byte planes of deltas so that the app package squeezes them well
import json,zlib
def zz(a):return np.where(a<0,-2*a-1,2*a).astype('u4')
def planes(a,n):a=zz(a if n>2 else ((a+32768)&65535)-32768);return b''.join(((a>>(8*i))&255).astype('u1').tobytes() for i in range(n))
b=struct.pack('<2I',len(U),len(I))
for c in range(3):b+=planes(np.diff(U[:,c],prepend=0),2)
for c in range(3,6):b+=planes(np.diff(U[:,c],prepend=0),2)
for c in(6,7):b+=U[:,c].astype('u1').tobytes()
# indices as distance below the highest vertex seen so far
hi=np.maximum.accumulate(np.concatenate([[0],I[:-1]+1]));b+=planes(hi-I,3)
open(H+'/../bike3d.bin','wb').write(b);r=lambda c:[round(v,3) for v in c]
open(H+'/../bike3d.js','w').write('// Made by model/export.py. Materials: linear color, metal, roughness, clear coat. Parts: name, corners, points.\nexport const MATS='+json.dumps({k:[*r(c),m,ro,cc] for k,(c,m,ro,cc) in build.MAT.items()},separators=(',',':'))+';\nexport const PARTS3='+json.dumps([[n,int(i),int(v)] for n,i,v in parts],separators=(',',':'))+';\n')
print(len(b),'bytes, squeezed',len(zlib.compress(b,9)))
