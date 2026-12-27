import bpy
import os

bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, roughness=0.5, metalness=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metalness
    return m

skin = mat("Skin", (0.92, 0.89, 0.88, 1.0), 0.55, 0.0)
jacket = mat("Jacket", (0.17, 0.42, 0.69, 1.0), 0.55, 0.0)
pants = mat("Pants", (0.17, 0.18, 0.21, 1.0), 0.6, 0.0)
hair = mat("Hair", (0.18, 0.14, 0.12, 1.0), 0.6, 0.0)
scarfA = mat("ScarfA", (0.72, 0.16, 0.14, 1.0), 0.6, 0.0)
scarfB = mat("ScarfB", (0.36, 0.08, 0.08, 1.0), 0.6, 0.0)
gold = mat("Gold", (0.85, 0.64, 0.22, 1.0), 0.23, 0.88)

def bevel(obj, width=0.04, segments=4, profile=0.5):
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.profile = profile
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.shade_smooth()

def add_cube(name, size, loc, matl, bevel_w=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    o.data.materials.append(matl)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel(o, width=bevel_w, segments=4)
    return o

def add_cyl(name, radius, depth, loc, matl, bevel_w=0.12, pivot_top=False):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc, vertices=32)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(matl)
    if pivot_top:
        for v in o.data.vertices:
            v.co.z -= depth / 2.0
    bevel(o, width=bevel_w, segments=8)
    return o

# Torso: bottom at z=1.45, top at 2.90, center 2.175
torso = add_cube("Hero_Torso", (1.4, 0.72, 1.45), (0, 0, 2.175), jacket, bevel_w=0.04)

# Head: on top of torso, center 2.90+0.54=3.44
head = add_cyl("Hero_Head", 0.5, 1.08, (0, 0, 3.44), skin, bevel_w=0.12, pivot_top=False)

# Arms: flush at shoulders, pivot at top (shoulder z=2.90)
arm_l = add_cube("Hero_Arm_L", (0.62, 0.62, 1.45), (-1.01, 0, 2.175), jacket, bevel_w=0.04)
# shift geometry so origin at top
for v in arm_l.data.vertices:
    v.co.z -= 0  # already center; need pivot top: move mesh down
# redo pivot manually: move vertices down by half height
for v in arm_l.data.vertices:
    v.co.z -= 0.725
# update location? origin stays; mesh now hangs. But location center was 2.175; need set origin at shoulder 2.90 -> move object up
arm_l.location.z = 2.90
arm_r = add_cube("Hero_Arm_R", (0.62, 0.62, 1.45), (1.01, 0, 2.175), jacket, bevel_w=0.04)
for v in arm_r.data.vertices:
    v.co.z -= 0.725
arm_r.location.z = 2.90

# Legs: beneath torso, pivot at hip (z=1.45), feet at 0
leg_l = add_cube("Hero_Leg_L", (0.64, 0.68, 1.45), (-0.32, 0, 0.725), pants, bevel_w=0.04)
for v in leg_l.data.vertices:
    v.co.z -= 0.725
leg_l.location.z = 1.45
leg_r = add_cube("Hero_Leg_R", (0.64, 0.68, 1.45), (0.32, 0, 0.725), pants, bevel_w=0.04)
for v in leg_r.data.vertices:
    v.co.z -= 0.725
leg_r.location.z = 1.45

# Hair: one snug dark-brown cap flush on the rounded head dome, plus layered bangs.
# Head is a cylinder radius 0.5, depth 1.08, center z=3.44 (top 3.98, bevel 0.12).
def add_sphere(name, radii, loc, matl, segs=32, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=loc, segments=segs, ring_count=rings)
    o = bpy.context.active_object
    o.name = name
    o.scale = radii
    o.data.materials.append(matl)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.shade_smooth()
    return o

# Cap: slightly larger than head radius (0.56 vs 0.5), hugs the dome; hidden inside head below z~3.62
hair_cap = add_sphere("Hero_Hair_Cap", (0.56, 0.56, 0.44), (0, 0, 3.82), hair)
# Layered bangs sitting over the top forehead (front is -Y in Blender = +Z in glTF)
hair_bangs_main = add_sphere("Hero_Hair_Bangs", (0.46, 0.15, 0.12), (0, -0.45, 3.74), hair)
hair_bangs_l = add_sphere("Hero_Hair_Bangs_L", (0.26, 0.13, 0.10), (-0.24, -0.47, 3.69), hair)
hair_bangs_r = add_sphere("Hero_Hair_Bangs_R", (0.22, 0.13, 0.11), (0.26, -0.46, 3.70), hair)

# Parent hair to the head so it moves with the head turn.
for o in [hair_cap, hair_bangs_main, hair_bangs_l, hair_bangs_r]:
    world_loc = o.location.copy()
    o.parent = head
    o.matrix_parent_inverse.identity()
    o.location = world_loc - head.location

# Scarf around neck
bpy.ops.mesh.primitive_torus_add(major_radius=0.55, minor_radius=0.08, location=(0, 0, 2.85))
scarf_neck = bpy.context.active_object
scarf_neck.name = "Hero_Scarf_Neck"
scarf_neck.data.materials.append(scarfA)
bpy.ops.object.shade_smooth()

end_l = add_cube("Hero_Scarf_EndL", (0.12, 0.08, 0.6), (-0.15, 0.35, 2.4), scarfB, bevel_w=0.02)
end_r = add_cube("Hero_Scarf_EndR", (0.12, 0.08, 0.6), (0.15, 0.35, 2.4), scarfA, bevel_w=0.02)

# Gold buttons on jacket
for i, z in enumerate([2.6, 2.2, 1.8]):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.06, location=(0, -0.37, z), segments=12, ring_count=6)
    btn = bpy.context.active_object
    btn.name = f"Hero_Button_{i}"
    btn.data.materials.append(gold)
    bpy.ops.object.shade_smooth()

# Apply transforms
for o in bpy.context.scene.objects:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

# Resolve project root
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
