"""Build the six blocky, Roblox-style cast members for Midnight Academy.

Run headless:  blender --background --python-exit-code 1 --python blender/roblox_characters.py
Outputs:       public/models/{hero,mage,scholar,knight,wizard,noob}.glb

Blender is Z-up. The character front is -Y, which becomes +Z after the
+Y-up glTF export, so every face in the Three.js scene looks toward the camera.
Rig pivots: <Name>_Head, <Name>_Torso, <Name>_Arm_L, <Name>_Arm_R,
<Name>_Leg_L, <Name>_Leg_R. Arms and legs have their origins at the joint.
"""

import math
import os

import bpy
from mathutils import Vector

# Shared rig proportions (world units, feet on Z = 0).
HIP_Z = 1.8
SHOULDER_Z = 3.42
TORSO_Z = 2.65
HEAD_Z = 4.1
HEAD_RADIUS = 0.69
HEAD_HEIGHT = 1.2


def srgb_to_linear(channel):
    if channel <= 0.04045:
        return channel / 12.92
    return ((channel + 0.055) / 1.055) ** 2.4


def hex_color(hex_string):
    value = hex_string.lstrip("#")
    r, g, b = (int(value[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def make_mat(name, hex_string, roughness=0.55, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = hex_color(hex_string)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def smooth_mesh(obj, use_weighted_normals):
    for poly in obj.data.polygons:
        poly.use_smooth = True
    if not use_weighted_normals:
        return
    bpy.context.view_layer.objects.active = obj
    try:
        mod = obj.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
        mod.weight = 50
        bpy.ops.object.modifier_apply(modifier=mod.name)
    except Exception as exc:  # stays robust across Blender 3.x/4.x builds
        print("Weighted normals skipped:", exc)


def bevel_and_smooth(obj, width, segments=2, weighted=True, angle=40.0):
    bpy.context.view_layer.objects.active = obj
    if width > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = width
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(angle)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    smooth_mesh(obj, weighted)


def apply_full_face_uv(obj):
    """Map the whole clothing canvas onto every big face of a block.

    Blender's default cube UVs pack the six faces into one atlas, which stretches
    a full-canvas painted torso into a random crop. Beveled blocks get a planar
    projection per dominant face instead, so the front of a torso, arm or leg
    shows the designed texture exactly once and reads the right way up.
    """
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    xmin, xmax = min(xs), max(xs)
    ymin, ymax = min(ys), max(ys)
    zmin, zmax = min(zs), max(zs)
    span_x = max(xmax - xmin, 1e-6)
    span_y = max(ymax - ymin, 1e-6)
    span_z = max(zmax - zmin, 1e-6)

    for poly in mesh.polygons:
        nx = abs(poly.normal.x)
        ny = abs(poly.normal.y)
        nz = abs(poly.normal.z)
        for loop_index in poly.loop_indices:
            co = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            if ny >= nx and ny >= nz:
                # Front (-Y) and back (+Y).
                u = (co.x - xmin) / span_x
                v = 1.0 - (co.z - zmin) / span_z
                if poly.normal.y > 0:
                    u = 1.0 - u
            elif nx >= ny and nx >= nz:
                # Left and right sides.
                u = (co.y - ymin) / span_y
                v = 1.0 - (co.z - zmin) / span_z
                if poly.normal.x < 0:
                    u = 1.0 - u
            else:
                # Top and bottom.
                u = (co.x - xmin) / span_x
                v = 1.0 - (co.y - ymin) / span_y
            uv_layer[loop_index].uv = (u, v)


def add_box(name, width, depth, height, location, material, bevel=0.07, pivot_top=False):
    """Box with X = width, Y = depth, Z = height. Optional origin at the top face."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width, depth, height)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if pivot_top:
        for vert in obj.data.vertices:
            vert.co.z -= height / 2.0
    obj.data.materials.append(material)
    bevel_and_smooth(obj, bevel, 2, weighted=True)
    apply_full_face_uv(obj)
    obj.location = location
    return obj


def add_cylinder(name, radius, depth, location, material, vertices=40, bevel=0.0, segments=3):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    bevel_and_smooth(obj, bevel, segments, weighted=True)
    obj.location = location
    return obj


def add_cone(name, radius_bottom, radius_top, depth, location, material, vertices=24, bevel=0.0):
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices,
        radius1=radius_bottom,
        radius2=radius_top,
        depth=depth,
        location=(0, 0, 0),
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    bevel_and_smooth(obj, bevel, 2, weighted=False)
    obj.location = location
    return obj


def add_ellipsoid(name, radii, location, material, segments=24, rings=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1.0, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = radii
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    smooth_mesh(obj, False)
    obj.location = location
    return obj


def add_torus(name, major_radius, minor_radius, location, material):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=40,
        minor_segments=12,
        major_radius=major_radius,
        minor_radius=minor_radius,
        location=(0, 0, 0),
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    smooth_mesh(obj, False)
    obj.location = location
    return obj


def attach(child, parent):
    """Parent with the parent's location as pivot. All rig parts have zero rotation and unit scale."""
    world_location = child.location.copy()
    child.parent = parent
    child.location = world_location - parent.location


def add_hair_piece(prefix, label, radii, world_location, material, head):
    piece = add_ellipsoid("{}_{}".format(prefix, label), radii, world_location, material)
    attach(piece, head)
    return piece


# ---------------------------------------------------------------------------
# Hair, hats, crowns, scarves and capes
# ---------------------------------------------------------------------------


def style_hero(prefix, head, torso, arm_l, arm_r, materials):
    hair = materials["hair"]
    red = materials["scarf"]
    maroon = materials["scarf_dark"]
    add_hair_piece(prefix, "Hair_Cap", (0.76, 0.74, 0.45), (0, 0.02, 4.47), hair, head)
    add_hair_piece(prefix, "Hair_Tuft_Top", (0.26, 0.28, 0.22), (0.12, 0.02, 4.90), hair, head)
    add_hair_piece(prefix, "Hair_Tuft_Side", (0.18, 0.22, 0.16), (-0.28, 0.06, 4.83), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_C", (0.34, 0.20, 0.17), (0.04, -0.65, 4.61), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_L", (0.36, 0.20, 0.16), (-0.31, -0.61, 4.55), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_R", (0.33, 0.19, 0.16), (0.39, -0.59, 4.54), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_R2", (0.22, 0.17, 0.14), (0.63, -0.46, 4.50), hair, head)

    scarf = add_torus("{}_{}".format(prefix, "Scarf"), 0.57, 0.115, (0, 0, 3.50), red)
    attach(scarf, torso)
    end_l = add_box("{}_{}".format(prefix, "Scarf_End_L"), 0.22, 0.10, 0.64, (-0.21, -0.56, 3.10), red, bevel=0.04)
    attach(end_l, torso)
    end_r = add_box("{}_{}".format(prefix, "Scarf_End_R"), 0.22, 0.10, 0.58, (0.21, -0.57, 3.03), maroon, bevel=0.04)
    attach(end_r, torso)
    stripe = add_box("{}_{}".format(prefix, "Scarf_Stripe"), 0.23, 0.105, 0.09, (0.21, -0.575, 2.84), red, bevel=0.03)
    attach(stripe, torso)
    return {"scarf": scarf}


def style_mage(prefix, head, torso, arm_l, arm_r, materials):
    hair = materials["hair"]
    green = materials["accent"]
    gold = materials["gold"]
    add_hair_piece(prefix, "Hair_Cap", (0.75, 0.73, 0.43), (0, 0.02, 4.47), hair, head)
    for side, suffix in ((-1, "L"), (1, "R")):
        add_hair_piece(prefix, "Hair_Bun_" + suffix, (0.31, 0.31, 0.31), (side * 0.55, 0.10, 4.88), hair, head)
        add_hair_piece(prefix, "Hair_Side_" + suffix, (0.15, 0.24, 0.30), (side * 0.66, -0.17, 4.35), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_C", (0.32, 0.19, 0.14), (0.00, -0.64, 4.58), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_L", (0.27, 0.18, 0.13), (-0.35, -0.59, 4.54), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_R", (0.27, 0.18, 0.13), (0.35, -0.59, 4.54), hair, head)

    bow_l = add_ellipsoid("{}_{}".format(prefix, "Bow_L"), (0.17, 0.07, 0.12), (-0.15, -0.55, 3.42), green, segments=16, rings=10)
    attach(bow_l, torso)
    bow_r = add_ellipsoid("{}_{}".format(prefix, "Bow_R"), (0.17, 0.07, 0.12), (0.15, -0.55, 3.42), green, segments=16, rings=10)
    attach(bow_r, torso)
    knot = add_ellipsoid("{}_{}".format(prefix, "Bow_Knot"), (0.07, 0.08, 0.08), (0.0, -0.59, 3.42), gold, segments=14, rings=8)
    attach(knot, torso)
    return {"bowL": bow_l, "bowR": bow_r}


def style_scholar(prefix, head, torso, arm_l, arm_r, materials):
    hair = materials["hair"]
    gold = materials["gold"]
    add_hair_piece(prefix, "Hair_Cap", (0.76, 0.74, 0.43), (0, 0.02, 4.47), hair, head)
    add_hair_piece(prefix, "Hair_Top", (0.30, 0.30, 0.20), (0.10, 0.04, 4.86), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_L", (0.30, 0.19, 0.14), (-0.40, -0.60, 4.56), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_C", (0.30, 0.18, 0.16), (-0.08, -0.66, 4.61), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_R", (0.29, 0.18, 0.14), (0.27, -0.63, 4.57), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_R2", (0.20, 0.16, 0.13), (0.52, -0.50, 4.50), hair, head)
    pin = add_ellipsoid("{}_{}".format(prefix, "Chest_Pin"), (0.075, 0.035, 0.075), (0.20, -0.525, 3.17), gold, segments=14, rings=8)
    attach(pin, torso)
    return {}


def style_knight(prefix, head, torso, arm_l, arm_r, materials):
    hair = materials["hair"]
    gold = materials["gold"]
    cape = materials["cape"]
    cape_dark = materials["cape_dark"]
    ruby = materials["ruby"]

    add_hair_piece(prefix, "Hair_Cap", (0.75, 0.73, 0.42), (0, 0.02, 4.47), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_L", (0.32, 0.19, 0.15), (-0.36, -0.60, 4.56), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_C", (0.34, 0.19, 0.17), (0.00, -0.66, 4.61), hair, head)
    add_hair_piece(prefix, "Hair_Fringe_R", (0.30, 0.18, 0.14), (0.37, -0.60, 4.55), hair, head)
    add_hair_piece(prefix, "Hair_Side_L", (0.15, 0.25, 0.30), (-0.66, -0.10, 4.38), hair, head)
    add_hair_piece(prefix, "Hair_Side_R", (0.15, 0.25, 0.30), (0.66, -0.10, 4.38), hair, head)

    band = add_cylinder("{}_{}".format(prefix, "Crown_Band"), 0.735, 0.20, (0, 0, 4.78), gold, vertices=40, bevel=0.04)
    attach(band, head)
    for i in range(5):
        angle = -math.pi / 2 + i * (math.pi * 2.0 / 5.0)
        spike = add_cone(
            "{}_{}_{}".format(prefix, "Crown_Spike", i),
            0.115,
            0.015,
            0.36,
            (math.cos(angle) * 0.64, math.sin(angle) * 0.64, 4.99),
            gold,
            vertices=8,
        )
        attach(spike, head)
    gem = add_ellipsoid("{}_{}".format(prefix, "Crown_Gem"), (0.075, 0.055, 0.085), (0, -0.745, 4.79), ruby, segments=14, rings=8)
    attach(gem, head)

    upper_cape = add_box("{}_{}".format(prefix, "Cape_Upper"), 1.85, 0.09, 2.0, (0, 0.56, 2.72), cape_dark, bevel=0.04)
    attach(upper_cape, torso)
    lower_cape = add_box("{}_{}".format(prefix, "Cape_Lower"), 2.10, 0.09, 1.55, (0, 0.68, 1.62), cape, bevel=0.04)
    attach(lower_cape, torso)
    hem = add_box("{}_{}".format(prefix, "Cape_Hem"), 2.12, 0.10, 0.10, (0, 0.68, 0.90), gold, bevel=0.03)
    attach(hem, torso)

    for side, arm, suffix in ((-1, arm_l, "L"), (1, arm_r, "R")):
        pad = add_box("{}_{}".format(prefix, "Pauldron_" + suffix), 1.03, 1.06, 0.30, (side * 1.45, 0, 3.55), gold, bevel=0.08)
        attach(pad, arm)
        stud = add_ellipsoid(
            "{}_{}".format(prefix, "Pauldron_Stud_" + suffix),
            (0.09, 0.09, 0.09),
            (side * 1.82, 0, 3.60),
            ruby,
            segments=12,
            rings=8,
        )
        attach(stud, arm)
    return {"capeLower": lower_cape}


def style_wizard(prefix, head, torso, arm_l, arm_r, materials):
    hat = materials["hat"]
    gold = materials["gold"]
    beard = materials["beard"]

    # White hair under the hat.
    for side, suffix in ((-1, "L"), (1, "R")):
        add_hair_piece(prefix, "Hair_Side_" + suffix, (0.16, 0.34, 0.31), (side * 0.67, 0.05, 4.36), beard, head)

    brim = add_cylinder("{}_{}".format(prefix, "Hat_Brim"), 0.98, 0.11, (0, 0, 4.84), hat, vertices=40, bevel=0.05)
    attach(brim, head)
    crown = add_cone("{}_{}".format(prefix, "Hat_Crown"), 0.64, 0.05, 1.25, (0, 0.04, 5.39), hat, vertices=28, bevel=0.04)
    attach(crown, head)
    band = add_cylinder("{}_{}".format(prefix, "Hat_Band"), 0.655, 0.14, (0, 0.02, 4.95), gold, vertices=40, bevel=0.03)
    attach(band, head)
    star = add_ellipsoid("{}_{}".format(prefix, "Hat_Star"), (0.12, 0.05, 0.12), (0, -0.64, 5.26), gold, segments=12, rings=8)
    attach(star, head)

    # Long white beard that stays below the mouth line.
    add_hair_piece(prefix, "Beard", (0.48, 0.30, 0.42), (0, -0.44, 3.50), beard, head)
    add_hair_piece(prefix, "Beard_Tip", (0.28, 0.24, 0.34), (0, -0.50, 3.12), beard, head)
    return {"hat": crown}


def style_noob(prefix, head, torso, arm_l, arm_r, materials):
    # The classic noob stays bald. The bright primary colors carry the look.
    return {}


STYLES = {
    "hero": style_hero,
    "mage": style_mage,
    "scholar": style_scholar,
    "knight": style_knight,
    "wizard": style_wizard,
    "noob": style_noob,
}

SPECS = [
    {
        "prefix": "Hero",
        "file": "hero",
        "style": "hero",
        "skin": "#F0DDD0",
        "torso": "#2B65B5",
        "arm": "#2B65B5",
        "leg": "#232B3F",
        "hair": "#3A2418",
        "extra": {"scarf": "#B62726", "scarf_dark": "#6B1518"},
    },
    {
        "prefix": "Mage",
        "file": "mage",
        "style": "mage",
        "skin": "#E7B184",
        "torso": "#2F7050",
        "arm": "#EFE5D6",
        "leg": "#223B38",
        "hair": "#3B2519",
        "extra": {"accent": "#2F7050"},
    },
    {
        "prefix": "Scholar",
        "file": "scholar",
        "style": "scholar",
        "skin": "#F0D7C5",
        "torso": "#A32822",
        "arm": "#A32822",
        "leg": "#232631",
        "hair": "#1D191B",
        "extra": {},
    },
    {
        "prefix": "Knight",
        "file": "knight",
        "style": "knight",
        "skin": "#E7B58C",
        "torso": "#C99632",
        "arm": "#C99632",
        "leg": "#1D2A4A",
        "hair": "#C9913F",
        "extra": {"cape": "#1E4796", "cape_dark": "#12306B", "ruby": "#B51E2E"},
    },
    {
        "prefix": "Wizard",
        "file": "wizard",
        "style": "wizard",
        "skin": "#EBCBA9",
        "torso": "#3B2A7A",
        "arm": "#3B2A7A",
        "leg": "#2A2148",
        "hair": "#EDE7DD",
        "extra": {"hat": "#33236F", "beard": "#EDE7DD"},
    },
    {
        "prefix": "Noob",
        "file": "noob",
        "style": "noob",
        "skin": "#F2C326",
        "torso": "#2B6BB0",
        "arm": "#F2C326",
        "leg": "#3B9A3E",
        "hair": "#F2C326",
        "extra": {},
    },
]


def export_result(prefix, file_name):
    bpy.ops.object.select_all(action="SELECT")
    active = bpy.data.objects.get(prefix + "_Torso")
    if active is not None:
        bpy.context.view_layer.objects.active = active
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    try:
        project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    except NameError:
        project_root = os.getcwd()
    out_dir = os.path.join(project_root, "public", "models")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, file_name + ".glb")

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
    )
    print("Exported", out_path)


def build_character(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    prefix = spec["prefix"]
    extra = spec["extra"]

    skin = make_mat(prefix + "_Skin", spec["skin"], roughness=0.52)
    torso_mat = make_mat(prefix + "_TorsoCloth", spec["torso"], roughness=0.64)
    arm_mat = make_mat(prefix + "_ArmCloth", spec["arm"], roughness=0.64)
    leg_mat = make_mat(prefix + "_LegCloth", spec["leg"], roughness=0.64)
    gold = make_mat(prefix + "_Gold", "#D8A94B", roughness=0.27, metallic=0.85)
    hair = make_mat(prefix + "_Hair", spec["hair"], roughness=0.5)

    materials = {
        "skin": skin,
        "gold": gold,
        "hair": hair,
        "scarf": make_mat(prefix + "_Scarf", extra.get("scarf", "#B62726"), roughness=0.7),
        "scarf_dark": make_mat(prefix + "_ScarfDark", extra.get("scarf_dark", "#6B1518"), roughness=0.7),
        "accent": make_mat(prefix + "_Accent", extra.get("accent", "#2F7050"), roughness=0.62),
        "cape": make_mat(prefix + "_Cape", extra.get("cape", "#1E4796"), roughness=0.66),
        "cape_dark": make_mat(prefix + "_CapeDark", extra.get("cape_dark", "#12306B"), roughness=0.68),
        "ruby": make_mat(prefix + "_Ruby", extra.get("ruby", "#B51E2E"), roughness=0.16, metallic=0.25),
        "hat": make_mat(prefix + "_Hat", extra.get("hat", "#33236F"), roughness=0.58),
        "beard": make_mat(prefix + "_Beard", extra.get("beard", "#EDE7DD"), roughness=0.62),
    }

    torso = add_box(prefix + "_Torso", 2.0, 1.0, 1.7, (0, 0, TORSO_Z), torso_mat, bevel=0.07)
    head = add_cylinder(prefix + "_Head", HEAD_RADIUS, HEAD_HEIGHT, (0, 0, HEAD_Z), skin, vertices=48, bevel=0.16, segments=4)

    leg_l = add_box(prefix + "_Leg_L", 0.92, 1.02, 1.8, (-0.5, 0, HIP_Z), leg_mat, bevel=0.075, pivot_top=True)
    leg_r = add_box(prefix + "_Leg_R", 0.92, 1.02, 1.8, (0.5, 0, HIP_Z), leg_mat, bevel=0.075, pivot_top=True)
    arm_l = add_box(prefix + "_Arm_L", 0.86, 0.92, 1.65, (-1.43, 0, SHOULDER_Z), arm_mat, bevel=0.07, pivot_top=True)
    arm_r = add_box(prefix + "_Arm_R", 0.86, 0.92, 1.65, (1.43, 0, SHOULDER_Z), arm_mat, bevel=0.07, pivot_top=True)

    STYLES[spec["style"]](prefix, head, torso, arm_l, arm_r, materials)
    export_result(prefix, spec["file"])


for character_spec in SPECS:
    build_character(character_spec)

print("All Roblox-style characters exported.")
