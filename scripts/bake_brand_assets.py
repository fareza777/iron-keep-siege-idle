import bpy
import math
import os

OUT_DIR = r"c:\Iron Keep Idle\raw_assets"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def pick_engine(scene):
    engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    for pref in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        if pref in engines:
            scene.render.engine = pref
            return pref
    return scene.render.engine


def make_mat(name, color, metallic=0.85, roughness=0.25):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def bake_heraldic_shield_ring():
    clear_scene()
    scene = bpy.context.scene
    pick_engine(scene)
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'

    world = bpy.data.worlds.new("BrandWorld")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.35, 0.38, 1.0)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.8

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.type = 'ORTHO'
    cam_d.ortho_scale = 3.2
    cam_o = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam_o)
    cam_o.location = (0, 0, 5)
    scene.camera = cam_o

    def add_light(name, energy, color, loc, rot):
        ld = bpy.data.lights.new(name, type='AREA')
        ld.energy = energy
        ld.color = color
        ld.size = 4.0
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = rot

    add_light("Key", 320, (1.0, 0.94, 0.82), (-2.5, 2.5, 4.5), (math.radians(-30), math.radians(-28), 0))
    add_light("Fill", 130, (0.76, 0.88, 1.0), (2.8, -2.0, 3.8), (math.radians(24), math.radians(30), 0))
    add_light("Rim", 180, (1.0, 0.84, 0.50), (0.0, 3.5, 2.4), (math.radians(-50), 0, 0))

    m_gold = make_mat("Gold", (0.90, 0.68, 0.20), metallic=0.90, roughness=0.22)
    m_iron = make_mat("Iron", (0.24, 0.27, 0.32), metallic=0.88, roughness=0.30)

    # Outer forged-iron octagonal medieval bezel ring
    bpy.ops.mesh.primitive_torus_add(major_segments=64, minor_segments=24, major_radius=1.34, minor_radius=0.14, location=(0, 0, 0.0))
    outer = bpy.context.active_object
    outer.scale = (1.0, 1.0, 0.55)
    bpy.ops.object.shade_smooth()
    outer.data.materials.append(m_iron)

    # Inner burnished-gold heraldic ring
    bpy.ops.mesh.primitive_torus_add(major_segments=64, minor_segments=24, major_radius=1.22, minor_radius=0.075, location=(0, 0, 0.06))
    inner = bpy.context.active_object
    inner.scale = (1.0, 1.0, 0.6)
    bpy.ops.object.shade_smooth()
    inner.data.materials.append(m_gold)

    # 8 Gold Rivets around bezel
    for i in range(8):
        ang = i * (math.pi * 2.0 / 8.0) + math.pi / 8.0
        rx, ry = math.cos(ang) * 1.34, math.sin(ang) * 1.34
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.065, location=(rx, ry, 0.11))
        riv = bpy.context.active_object
        riv.scale = (1, 1, 0.55)
        bpy.ops.object.shade_smooth()
        riv.data.materials.append(m_gold)

    # Top battlement crown notches (3 stone/gold merlons)
    for ox in (-0.36, 0.0, 0.36):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ox, 1.44, 0.04))
        c = bpy.context.active_object
        c.scale = (0.22, 0.24, 0.16)
        bpy.ops.object.transform_apply(scale=True)
        b = c.modifiers.new("Bev", 'BEVEL')
        b.width = 0.03
        b.segments = 3
        bpy.ops.object.shade_smooth()
        c.data.materials.append(m_gold)

    scene.render.filepath = os.path.join(OUT_DIR, "blender_crest_ring.png")
    bpy.ops.render.render(write_still=True)
    print("CREST_RING_OK")


if __name__ == "__main__":
    bake_heraldic_shield_ring()
