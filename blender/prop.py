import bpy
import os

bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
    return m

wood = mat("Wood", (0.55, 0.35, 0.2, 1.0))
sign = mat("Sign", (0.95, 0.9, 0.3, 1.0))

# Blender is Z-up; export_yup converts Z -> glTF Y. Pole stands on z=0.
bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=1.2, location=(0, 0, 0.6))
pole = bpy.context.active_object
pole.name = "Prop_Pole"
pole.data.materials.append(wood)

bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.3))
board = bpy.context.active_object
board.name = "Prop_Board"
board.scale = (0.8, 0.05, 0.4)
board.data.materials.append(sign)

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
out_path = os.path.join(out_dir, "prop.glb")

bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
)
print("Exported", out_path)
