"""Collapse radial head shells while keeping the rest of each distance rig intact."""
import bpy
import bmesh
import json
import math
from array import array
from pathlib import Path

folder = Path("scripts/people/work/far/heads")
bpy.ops.wm.read_factory_settings(use_empty=True)


def shell(name, width, height, goal):
    depth = array("f", (folder / (name + ".depth")).read_bytes())
    vertices = []
    triangles = []
    cols, rows = 100, 60
    for y in range(rows + 1):
        for x in range(cols):
            theta = (.5 - y / rows) * math.pi
            phi = (x / cols - .5) * 2 * math.pi
            i, j = x * width // cols, y * height // rows
            radii = [depth[min(height - 1, max(0, j + dy)) * width + (i + dx) % width]
                     for dy in range(-3, 4) for dx in range(-3, 4)]
            valid = sorted(k for k in radii if k > .035)
            r = valid[int(.57 * len(valid))] if valid else .085
            vertices.append((r * math.sin(phi) * math.cos(theta), r * math.sin(theta),
                             r * math.cos(phi) * math.cos(theta)))
            a, b = y * cols + x, y * cols + (x + 1) % cols
            if y > 1:
                triangles.append((a - cols, a, b - cols))
            if 0 < y < rows:
                triangles.append((a, b, b - cols))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], triangles)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0002)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    decimate = obj.modifiers.new("Collapse", "DECIMATE")
    decimate.use_collapse_triangulate = True
    decimate.ratio = (goal + .25) / len(mesh.polygons)
    reduced = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    points = [list(v.co) for v in reduced.vertices]
    faces = [list(t.vertices) for t in reduced.polygons]
    assert len(faces) <= goal and all(len(t) == 3 for t in faces)
    (folder / (name + ".json")).write_text(json.dumps([points, faces]))
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)


for args in json.loads((folder / "targets.json").read_text()):
    shell(*args)
