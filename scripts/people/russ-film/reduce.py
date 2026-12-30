"""blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/people/russ-film/reduce.py"""
import bpy, json, os, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
advisor=os.getenv('ADVISOR','russ')
assert advisor in ('flaum','russ')
tier=os.getenv('TIER','film')
assert tier in ('film','high','low')
path=Path('scripts/people/work')/(advisor+'-'+tier)
src=json.loads((path/'mesh.json').read_text())
def groups(a,n=3):
    return [a[i:i+n] for i in range(0,len(a),n)]
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh=bpy.data.meshes.new('costume')
mesh.from_pydata(groups(src['position']),[],groups(src['indices']))
ob=bpy.data.objects.new('costume',mesh)
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
for name in ['normal','fx','color']:
    attr=mesh.attributes.new('bind_'+name,'FLOAT_VECTOR','POINT')
    attr.data.foreach_set('vector',src[name])
# Keep local pattern coordinates across decimation for Flaum's panels.
pattern=mesh.attributes.new('pattern','FLOAT_VECTOR','POINT')
pattern.data.foreach_set('vector',[f for u,v in groups(src['uv'],2) for f in (u,v,0.)])
weights=[ob.vertex_groups.new(name='bone%d'%j) for j in range(1+max(src['skinIndex']))]
for i,(idx,weight) in enumerate(zip(groups(src['skinIndex'],4),groups(src['skinWeight'],4))):
    for k,w in zip(idx,weight):
        if w>0: weights[k].add([i],w,'REPLACE')
if tier=='film':
    # A zero in this group pins the vertex. Keep hand joints, moving elbows,
    # boot lacing, jewellery and outermost wing and garment contours intact.
    free=ob.vertex_groups.new(name="simplifiable")
    for i,((x,y,z),(t,_,mat)) in enumerate(zip(groups(src['position']),groups(src['fx']))):
        panel=advisor=='flaum' and mat>=6
        u,v=src['uv'][2*i:2*i+2]
        pin=((mat==1 and (abs(x)>.235 or abs(y-.466)<.062))
             or mat==2 or (mat==4 and abs(x)>.267 and y>.905)
             or (mat==3 and y>1.25) or (not panel and mat>=5 and t>.91)
             or (panel and (v>.95 or u in (0,1))))
        if not pin:free.add([i],1.0,'REPLACE')
    mod=ob.modifiers.new('reduce','DECIMATE')
    mod.ratio=float(os.getenv('RATIO','.54'))
    mod.use_collapse_triangulate=True
    mod.vertex_group=free.name
    bpy.ops.object.modifier_apply(modifier=mod.name)
m=ob.data
m.calc_loop_triangles()
print(len(m.vertices),len(m.loop_triangles),flush=True)
out={k:[] for k in src}
for tri in m.loop_triangles: out['indices'].extend(tri.vertices)
for v in m.vertices:
    out['position'].extend(v.co)
    x,y,z=v.co
    panel=advisor=='flaum' and m.attributes['bind_fx'].data[v.index].vector.z>5.5
    out['uv'].extend(m.attributes['pattern'].data[v.index].vector[:2] if panel else [x+.42*z,y-.53*z])
    for key in ['color','fx','normal']:
        a=m.attributes['bind_'+key].data[v.index].vector.copy()
        if key=='normal': a.normalize()
        out[key].extend(a)
    links=sorted([(j.group,j.weight) for j in v.groups if j.group<len(weights) and j.weight>0],key=lambda p:-p[1])[:4]
    assert links
    total=sum(w for _,w in links)
    for k,w in links+[(0,0)]*(4-len(links)):
        out['skinIndex'].append(k)
        out['skinWeight'].append(w/total)
print('materials',sorted(set(round(k,3) for k in out['fx'][2::3]))[:18],flush=True)
# Cast short rays on both sides. The layers of cloth have two visible sides.
triangles=groups(out['indices'])
tree=BVHTree.FromPolygons(groups(out['position']),triangles,all_triangles=True)
rays=[]
for j in range(52):
    z=(j+.5)/26-1
    r=math.sqrt(1-z*z)
    rays.append(Vector((r*math.cos(j*2.39996),r*math.sin(j*2.39996),z)))
for i,p in enumerate(groups(out['position'])):
    co=Vector(p)
    n=Vector(out['normal'][3*i:3*i+3])
    visible=[0,0]
    for d in rays:
        a=n.dot(d)
        if abs(a)<.09: continue
        dist=tree.ray_cast(co+d*.0014,d,.082)[3]
        if dist is not None: visible[int(a>0)]+=abs(a)*(1-dist/.082)
    ao=min(1.,min(visible)/12.)
    for j in range(3): out['color'][3*i+j]*=max(.26,1-ao*(1.07-.11*j))
(path/'light.json').write_text(json.dumps(out))
