import bpy,os,sys,math,time,numpy as np
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
import bike;from lib import PARTS
S=.01
MAT={ # colour, metal, rough, coat
'paint':((.80,.81,.79),0,.28,1),'trim':((.42,.43,.44),.55,.36,.3),'black':((.033,.034,.036),0,.48,0),'satin':((.055,.056,.059),.3,.38,0),'gloss':((.008,.008,.009),0,.12,.6),'seat':((.034,.034,.037),0,.62,0),
'rubber':((.024,.024,.026),0,.75,0),'dark':((.016,.016,.018),0,.6,0),'rim':((.05,.05,.053),.4,.34,.2),'steel':((.62,.62,.63),1,.28,0),'chrome':((.80,.80,.81),1,.08,0),'alloy':((.60,.61,.62),.85,.40,0),'cast':((.20,.20,.21),.7,.5,0),
'gold':((.75,.44,.09),1,.22,.4),'red':((.55,.008,.012),0,.10,1),'amber':((.85,.25,.01),0,.2,1),'blue':((.03,.10,.45),0,.3,.5),'lamp':((.9,.92,.95),0,.12,1),'clear':((.62,.64,.66),.2,.15,1),'lens':((.05,.055,.065),.2,.05,1),'mirror':((.42,.47,.53),1,.03,0),'core':((.016,.016,.018),0,.6,0),'bronze':((.13,.12,.112),.35,.42,.1),'white2':((.8,.8,.8),0,.5,0),'deco':((.03,.03,.035),0,.25,.6),'glass':((.10,.11,.12),0,.03,1)}
def build():
    import bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True);M={}
    for k,(c,m,r,cc) in MAT.items():
        a=bpy.data.materials.new(k);a.use_nodes=True;b=a.node_tree.nodes['Principled BSDF'];I=b.inputs;I['Base Color'].default_value=(*c,1);I['Metallic'].default_value=m;I['Roughness'].default_value=r;I['Coat Weight'].default_value=cc;I['Coat Roughness'].default_value=.05
        if k=='glass':I['Alpha'].default_value=.2
        if k=='lamp':I['Emission Color'].default_value=(1,1,1,1);I['Emission Strength'].default_value=.5
        M[k]=a
    O=[]
    for n,V,F,mat,o in PARTS:
        me=bpy.data.meshes.new(n);me.from_pydata([(x*S,-z*S,(560-y)*S) for x,y,z in V.tolist()],[],F);me.validate()
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
        if not o.get('flat'):bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        if o.get('bevel'): # big flat faces need inner points, or their baked shadow smears
            bmesh.ops.triangulate(bm,faces=bm.faces)
            for _ in range(5):
                L=[q for q in bm.edges if q.calc_length()>.17]
                if not L:break
                bmesh.ops.subdivide_edges(bm,edges=L,cuts=1);bmesh.ops.triangulate(bm,faces=bm.faces)
                bmesh.ops.beautify_fill(bm,faces=bm.faces,edges=[q for q in bm.edges if len(q.link_faces)==2 and q.calc_face_angle(9)<.004])
        bm.to_mesh(me);bm.free()
        if o.get('bevel'):me.shade_smooth();me.set_sharp_from_angle(angle=math.radians(32))
        ob=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(ob);me.materials.append(M[mat]);ob['m']=mat;bpy.context.view_layer.objects.active=ob
        if o.get('solid'):m=ob.modifiers.new('s','SOLIDIFY');m.thickness=o['solid']*S;m.offset=0
        if o.get('bevel'):m=ob.modifiers.new('b','BEVEL');m.width=o['bevel']*S;m.segments=2;m.harden_normals=True;m.limit_method='ANGLE';m.angle_limit=math.radians(25)
        dg=bpy.context.evaluated_depsgraph_get();e=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));ob.modifiers.clear();ob.data=e
        if not o.get('bevel'):e.shade_smooth();e.set_sharp_from_angle(angle=math.radians(o.get('sharp',32)))
        O.append(ob)
    for txt,(x,y),size,tilt,sd in bike.TEXT:
        if 1:
            cu=bpy.data.curves.new('t'+txt,'FONT');cu.body=txt;cu.size=size*S*1.35;cu.shear=.35*1;cu.space_character=.96;cu.resolution_u=3;cu.offset=.008
            ob=bpy.data.objects.new('txt'+txt,cu);bpy.context.scene.collection.objects.link(ob);dg=bpy.context.evaluated_depsgraph_get();e=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));bpy.data.objects.remove(ob)
            bm=bmesh.new();bm.from_mesh(e);bmesh.ops.triangulate(bm,faces=bm.faces)
            for _ in range(5):
                L=[q for q in bm.edges if q.calc_length()>.028]
                if not L:break
                bmesh.ops.subdivide_edges(bm,edges=L,cuts=1);bmesh.ops.triangulate(bm,faces=bm.faces)
            bm.to_mesh(e);bm.free()
            v=np.array([w.co[:] for w in e.vertices]);w=v[:,0].max();u=v[:,0]/S if sd>0 else (w-v[:,0])/S;h=-v[:,1]/S;t=math.radians(tilt)
            X=x+u*math.cos(t)-h*math.sin(t);Y=y+u*math.sin(t)+h*math.cos(t);Z=bike.W(np.column_stack([X,Y]))+3.3
            for i,w_ in enumerate(e.vertices):w_.co=(X[i]*S,-Z[i]*S*sd,(560-Y[i])*S)
            e.materials.clear();e.materials.append(M['deco']);ob=bpy.data.objects.new(f'txt{txt}{sd}',e);ob['m']='deco';bpy.context.scene.collection.objects.link(ob);O.append(ob)
    return O
def scene(W=760,H=560,samples=20):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=samples;s.cycles.use_denoising=True;s.cycles.max_bounces=5;s.render.resolution_x=W;s.render.resolution_y=H;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.68,.74,1);w.node_tree.nodes['Background'].inputs[1].default_value=.65
    def A(l,size,e,to=(4,0,2.5)):
        d=bpy.data.lights.new('a','AREA');d.shape='RECTANGLE';d.size,d.size_y=size;d.energy=e;o=bpy.data.objects.new('a',d);o.location=l;from mathutils import Vector;o.rotation_euler=(Vector(to)-Vector(l)).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(o)
    A((4,0,13),(12,5),900);A((-2,-13,7),(9,3),650);A((13,9,6),(4,6),600);A((2,13,6),(9,3),420)
    bpy.ops.mesh.primitive_plane_add(size=80,location=(4,0,0));g=bpy.context.object;m=bpy.data.materials.new('g');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.55,.58,.60,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.7;g.data.materials.append(m)
def shot(path,yaw,pitch=8,dist=22,fov=24,to=(4,0,2.75)):
    # yaw 0: the right side, 90: the front, -90: the back, 180: the left
    from mathutils import Vector
    a,b=math.radians(yaw),math.radians(pitch);d=Vector((math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b)));s=bpy.context.scene
    c=bpy.data.cameras.new('c');c.angle=math.radians(fov);o=bpy.data.objects.new('c',c);o.location=Vector(to)+d*dist;o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(o);s.camera=o;s.render.filepath=path;bpy.ops.render.render(write_still=True)
VIEWS={'dash':(-120,30,9,22,(5.2,0,3.9)),'rside':(-20,8,10,24,(1.5,0,2.2)),'nose':(62,6,10,24,(7,0,3.3)),'rback':(-100,12,10,26,(1,0,2.4)),'mid':(8,6,10,26,(4.4,0,2.4)),'lrear':(-150,8,10,26,(1.8,0,2.2)),'top':(20,60,20,22),'side':(0,0,22,24),'fr':(48,9,22,22),'front':(90,6,22,22),'fl':(132,9,22,22),'left':(180,2,22,24),'bl':(-138,14,22,22),'back':(-90,8,22,22),'br':(-42,9,22,22)}
if __name__=='__main__':
    t=time.time();O=build();
    if 'tris' in sys.argv:
        from collections import Counter;c=Counter()
        for o in O:c[o.name]=sum(len(p.vertices)-2 for p in o.data.polygons)
        print(c.most_common(45));sys.exit()
    print('parts',len(O),'tris',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in O),round(time.time()-t,1));a=sys.argv[1:];scene()
    for v in(a or VIEWS):
        n,_,z=v.partition('@');y,p,d,f,*to=VIEWS[n]
        shot(f'/tmp/v_{n}.png',y,p,d,f,*to);print(n,round(time.time()-t,1))
