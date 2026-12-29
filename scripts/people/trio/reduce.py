"""Generate two mesh budgets from a straight pose using Blender."""
import sys, json, bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
from pathlib import Path
out=Path('scripts/people/work/trio') / sys.argv[-1]
source=json.loads((out/'orig.json').read_text())
profile=json.loads((out/'profile.json').read_text())
groups=source['groups']
colours=json.loads((out/'colours.json').read_text())
j={k:v[1] for k,v in source['joints'].items()}
groups.append(json.loads((out/'shell.json').read_text()))
bpy.ops.wm.read_factory_settings(use_empty=True)
# Budget by silhouette. Fine accessories are in the atlas.
weights=profile['budget']
for goal in (1000,3000):
    data={k:[] for k in ('p','n','tri','parts','bound','dye','good','evil')}
    for gi,group in enumerate(groups):
        part=group['part']
        if part not in weights: continue
        p,tri,n=([Vector(v) for v in group['p']],group['tri'],[Vector(v) for v in group['n']])
        bvh=BVHTree.FromPolygons(p,tri,all_triangles=True)
        mesh=bpy.data.meshes.new(part)
        mesh.from_pydata(p,[],tri)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        if part=='braid':
            # The plaits form one tapered silhouette. The atlas supplies the strands.
            bm.clear()
            previous=None
            for y in (1.51,1.42,1.32,1.18,1.05,.99,.9,.78):
                ring=[v for v in p if abs(v.y-y)<.025]
                z0,z1=min(v.z for v in ring),max(v.z for v in ring)
                width=max(abs(v.x) for v in ring)
                row=[]
                for k in range(10):
                    a=k*math.pi/5
                    row.append(bm.verts.new((width*math.cos(a),y,(z0+z1)/2+(z1-z0)/2*math.sin(a))))
                if previous:
                    for k in range(10): bm.faces.new([previous[k-1],previous[k],row[k],row[k-1]])
                previous=row
            bmesh.ops.triangulate(bm,faces=bm.faces[:])
        if part in ('shield','sheath','hilt','sword'):
            pts=[v for v in bm.verts if part!='shield' or v.co.x>.26]
            bmesh.ops.delete(bm,geom=bm.edges[:],context='EDGES_FACES')
            bmesh.ops.convex_hull(bm,input=pts,use_existing_faces=False)
            bmesh.ops.triangulate(bm,faces=bm.faces[:])
            bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        if part=='boots':
            for side in (-1,1):
                pts=[v for v in bm.verts if v.co.x*side>0]
                bmesh.ops.delete(bm,geom=[e for e in bm.edges if e.verts[0].co.x*side>0],context='EDGES_FACES')
                hull=bmesh.ops.convex_hull(bm,input=pts,use_existing_faces=False)
            bmesh.ops.triangulate(bm,faces=bm.faces[:])
            bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0002)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        bm.to_mesh(mesh)
        bm.free()
        obj=bpy.data.objects.new(part,mesh)
        bpy.context.collection.objects.link(obj)
        mod=obj.modifiers.new('Collapse','DECIMATE')
        mod.use_collapse_triangulate=True
        quota=int(weights[part]*goal/1000)
        if part=='shell':
            quota=goal-len(data['tri'])
            assert quota>goal*.12, quota
        mod.ratio=min(1,(quota+.25)/len(mesh.polygons))
        dep=bpy.context.evaluated_depsgraph_get()
        reduced=obj.evaluated_get(dep).data
        start=len(data['p'])
        for v in reduced.vertices:
            x,y,z=v.co
            hit,_,idx,_=bvh.find_nearest(v.co)
            a,b,c=tri[idx]
            norm=barycentric_transform(hit,p[a],p[b],p[c],n[a],n[b],n[c])
            if not math.isfinite(norm.length) or norm.length<.05: norm=v.normal.copy()
            norm.normalize()
            side=0 if x>0 else 1
            clamp=lambda u:max(0,min(1,u))
            trunk=clamp((y-j['hips'])/.14)
            bind=[0,0,0,trunk]
            if part=='shell': bind=[0,1,0,1]
            if part in ('hands','sleeves'):
                bind=[1+side,clamp((j['foreL']+.04-y)/.08),clamp((j['armL']+.06-y)/.09),1]
            if part=='sleeves':
                arm=barycentric_transform(hit,p[a],p[b],p[c],*(Vector(group['arm'][i]) for i in (a,b,c)))
                bind=[1+side,clamp(arm.x),clamp(arm.y),1]
            if part=='braid':
                bind=[0,.5*clamp((y-1.3)/.19),0,1]
                norm=v.normal.copy()
            if part in ('stockings','boots','trousers'):
                bind=[3+side,clamp((j['shinL']+.055-y)/.11),clamp((j['hips']+.02-y)/.095),clamp((j['footL']+.05-y)/.08)]
            if part in ('apron','skirt','kilt','tab'): bind=[5,0,0,trunk]
            if part in ('cloak','cape'): bind=[6,0,0,trunk]
            if part=='sword': bind=[34,1,1,1]
            if part=='shield': bind=[1,1,1,1]
            if part=='hilt': bind=[64,0,0,0]
            dye={'shell':1,'hands':2,'shield':6}.get(part,0)
            if part in profile['bodyParts'].split(): dye=4
            if part=='sleeves' and not profile.get('shield'): dye=5
            warm=evil=[1,1,1]
            if dye in (0,2):
                warm,evil=([max(0,f) for f in barycentric_transform(hit,p[a],p[b],p[c],*(Vector(col[i]) for i in (a,b,c)))] for col in colours[gi])
            data['p'].append(list(v.co))
            data['n'].append(list(norm))
            data['parts'].append(part)
            data['bound'].append(bind)
            data['dye'].append(dye)
            data['good'].append(warm)
            data['evil'].append(evil)
        for t in reduced.polygons:
            ids=[start+i for i in t.vertices]
            if t.normal.dot(sum((Vector(data['n'][i]) for i in ids),Vector()))<0: ids.reverse()
            data['tri'].append(ids)
        print(part,len(reduced.polygons),end=' ')
        bpy.data.objects.remove(obj,do_unlink=True)
    print(goal,len(data['p']),len(data['tri']))
    assert len(data['tri'])<=goal
    (out/f'm{goal}.json').write_text(json.dumps(data))
