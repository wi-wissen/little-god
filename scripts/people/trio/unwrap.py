import sys
import bpy,json,math
from pathlib import Path
out=Path('scripts/people/work/trio') / sys.argv[-1]
data=json.loads((out/'m3000.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh=bpy.data.meshes.new('Model')
mesh.from_pydata(data['p'],[],data['tri'])
obj=bpy.data.objects.new('Model',mesh)
bpy.context.collection.objects.link(obj)
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(65),island_margin=.003,scale_to_bounds=True)
bpy.ops.object.mode_set(mode='OBJECT')
uv=[list(v.uv) for v in mesh.uv_layers.active.data]
with (out/'model.obj').open('w') as f:
    for x,y,z in data['p']: print('v',x,y,z,file=f)
    for x,y in uv: print('vt',x,y,file=f)
    for x,y,z in data['n']: print('vn',x,y,z,file=f)
    for idx,tri in enumerate(data['tri']): print('f',*(f'{i+1}/{idx*3+j+1}/{i+1}' for j,i in enumerate(tri)),file=f)
(out/'uv.json').write_text(json.dumps(uv))
