import bpy
import os

bpy.ops.wm.read_factory_settings(use_empty=True)

# Materials
def mat(name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
    return m

skin = mat("Skin", (0.95, 0.78, 0.62, 1.0))
shirt = mat("Shirt", (0.25, 0.45, 0.85, 1.0))
pants = mat("Pants", (0.2, 0.2, 0.25, 1.0))

def add_cube(name, size, loc, matl):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    o.data.materials.append(matl)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return o

def add_sphere(name, radius, loc, matl):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=16, ring_count=8)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(matl)
    return o

def add_cyl(name, radius, depth, loc, matl, pivot_top=False):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(matl)
    if pivot_top:
        # Move geometry down so the object origin sits at the joint (top).
        for v in o.data.vertices:
            v.co.z -= depth / 2.0
    return o

# Blender is Z-up; export_yup converts Z -> glTF Y.
# Torso: center z=1.0, height 0.8 -> bottom 0.6, top 1.4
torso = add_cube("Hero_Torso", (0.6, 0.35, 0.8), (0, 0, 1.0), shirt)

# Head: on top of torso
head = add_sphere("Hero_Head", 0.28, (0, 0, 1.68), skin)

# Arms: hang at sides, pivot at shoulder (top)
arm_l = add_cyl("Hero_Arm_L", 0.08, 0.7, (-0.45, 0, 1.4), skin, pivot_top=True)
arm_r = add_cyl("Hero_Arm_R", 0.08, 0.7, (0.45, 0, 1.4), skin, pivot_top=True)

# Legs: below torso, pivot at hip, feet on z=0
leg_l = add_cyl("Hero_Leg_L", 0.1, 0.8, (-0.18, 0, 0.6), pants, pivot_top=True)
leg_r = add_cyl("Hero_Leg_R", 0.1, 0.8, (0.18, 0, 0.6), pants, pivot_top=True)

# Apply transforms
for o in bpy.context.scene.objects:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

# Resolve the project root from the script location when available, else cwd.
try:
    _PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
except NameError:
    _PROJECT_ROOT = os.getcwd()

out_dir = os.path.join(_PROJECT_ROOT, "public", "models")
os.makedirs(out_dir, exist_ok=True)
out_path = os.path.join(out_dir, "hero.glb")

bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
)
print("Exported", out_path)
