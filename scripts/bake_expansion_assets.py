import bpy
import math
import os

UI_DIR = r"c:\Iron Keep Idle\public\assets\ui"
SPRITE_DIR = r"c:\Iron Keep Idle\public\assets\sprites"
os.makedirs(UI_DIR, exist_ok=True)
os.makedirs(SPRITE_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def pick_engine(scene):
    engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    for pref in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        if pref in engines:
            scene.render.engine = pref
            return pref
    return scene.render.engine


def setup_scene(res_x, res_y, ortho_scale):
    clear_scene()
    scene = bpy.context.scene
    eng = pick_engine(scene)
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    if eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT') and hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 32

    world = bpy.data.worlds.new("ExpWorld")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.34, 0.32, 1.0)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.75

    cam_d = bpy.data.cameras.new("OrthoCam")
    cam_d.type = 'ORTHO'
    cam_d.ortho_scale = ortho_scale
    cam_o = bpy.data.objects.new("OrthoCam", cam_d)
    scene.collection.objects.link(cam_o)
    cam_o.location = (0, 0, 6)
    scene.camera = cam_o

    def add_light(name, energy, color, loc, rot, size=3.5):
        ld = bpy.data.lights.new(name, type='AREA')
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = rot

    add_light("Key", 280, (1.0, 0.94, 0.84), (-2.5, 2.6, 4.6), (math.radians(-30), math.radians(-28), 0))
    add_light("Fill", 110, (0.76, 0.88, 1.0), (2.8, -2.4, 4.0), (math.radians(26), math.radians(30), 0))
    add_light("Rim", 140, (1.0, 0.86, 0.56), (0.0, 3.6, 2.5), (math.radians(-50), 0, 0))
    return scene


def make_mat(name, color, metallic=0.1, roughness=0.5, noise_scale=12.0, bump_strength=0.12):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 5.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = tuple(max(0.0, c * 0.86) for c in color) + (1.0,)
    ramp.color_ramp.elements[1].color = tuple(min(1.0, c * 1.12) for c in color) + (1.0,)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.03
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def box(name, sx, sy, sz, loc, mat, bev=0.05, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new("Bevel", 'BEVEL')
    b.width = bev
    b.segments = 3
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def cyl(name, r, d, loc, mat, rot=(0, 0, 0), segs=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=r, depth=d, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def sph(name, r, loc, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def bake_dark_tabs():
    # 1. Dark Active Tab (forged slate iron + burnished gold crown & rivets)
    scene = setup_scene(192, 96, 3.12)
    m_body = make_mat("DTabActBody", (0.18, 0.21, 0.27), metallic=0.65, roughness=0.38)
    m_rim = make_mat("DTabActRim", (0.82, 0.60, 0.18), metallic=0.88, roughness=0.24)
    m_gold = make_mat("DTabActGold", (0.98, 0.82, 0.36), metallic=0.92, roughness=0.18)
    box("Rim", 2.82, 1.32, 0.22, (0, 0, 0.04), m_rim, 0.06)
    box("Body", 2.46, 1.08, 0.24, (0, 0, 0.08), m_body, 0.05)
    box("Crown", 2.1, 0.18, 0.16, (0, 0.48, 0.17), m_gold, 0.025)
    for sx in (-1, 1):
        sph(f"Riv_{sx}", 0.075, (sx * 1.18, 0.36, 0.18), m_gold, (1, 1, 0.55))
    scene.render.filepath = os.path.join(UI_DIR, "tab_banner_dark_active.png")
    bpy.ops.render.render(write_still=True)

    # 2. Dark Idle Tab (darker forged iron + dim steel rim)
    scene = setup_scene(192, 96, 3.12)
    m_body2 = make_mat("DTabIdleBody", (0.11, 0.13, 0.17), metallic=0.55, roughness=0.48)
    m_rim2 = make_mat("DTabIdleRim", (0.28, 0.31, 0.36), metallic=0.80, roughness=0.38)
    m_riv2 = make_mat("DTabIdleRiv", (0.58, 0.56, 0.52), metallic=0.85, roughness=0.30)
    box("Rim", 2.82, 1.32, 0.22, (0, 0, 0.04), m_rim2, 0.06)
    box("Body", 2.46, 1.08, 0.24, (0, 0, 0.08), m_body2, 0.05)
    for sx in (-1, 1):
        sph(f"Riv_{sx}", 0.07, (sx * 1.18, 0.36, 0.18), m_riv2, (1, 1, 0.55))
    scene.render.filepath = os.path.join(UI_DIR, "tab_banner_dark_idle.png")
    bpy.ops.render.render(write_still=True)


def bake_trebuchet_platform():
    """Front/side-view sturdy medieval timber & stone siege platform so Trebuchet is 100% grounded!"""
    scene = setup_scene(256, 160, 4.2)
    # Side-angle slightly elevated camera
    cam = scene.camera
    cam.location = (0, -5.2, 1.1)
    cam.rotation_euler = (math.radians(78), 0, 0)
    cam.data.ortho_scale = 3.6

    m_oak = make_mat("OakDeck", (0.42, 0.27, 0.14), metallic=0.05, roughness=0.68, noise_scale=16.0, bump_strength=0.22)
    m_stone = make_mat("StoneBase", (0.62, 0.58, 0.50), metallic=0.04, roughness=0.78, noise_scale=10.0, bump_strength=0.24)
    m_iron = make_mat("IronStraps", (0.24, 0.26, 0.30), metallic=0.86, roughness=0.34)

    # Solid stone foundation plinth
    box("StonePlinth", 3.1, 1.4, 0.55, (0, 0, -0.58), m_stone, 0.04)
    # 4 heavy oak support legs
    for sx in (-1.2, -0.4, 0.4, 1.2):
        box(f"Post_{sx}", 0.24, 0.9, 1.15, (sx, 0, 0.15), m_oak, 0.02)
    # Cross timber braces
    box("BraceL", 1.15, 0.18, 0.16, (-0.8, -0.45, 0.12), m_oak, 0.015, (0, math.radians(32), 0))
    box("BraceR", 1.15, 0.18, 0.16, (0.8, -0.45, 0.12), m_oak, 0.015, (0, math.radians(-32), 0))
    # Top reinforced timber deck
    box("TopDeck", 3.25, 1.55, 0.26, (0, 0, 0.72), m_oak, 0.03)
    # Forged iron edge bands & bolts
    box("IronBand", 3.30, 1.58, 0.10, (0, 0, 0.72), m_iron, 0.015)
    for sx in (-1.35, -0.45, 0.45, 1.35):
        sph(f"Bolt_{sx}", 0.055, (sx, -0.79, 0.72), m_iron)

    scene.render.filepath = os.path.join(SPRITE_DIR, "prop_treb_platform.png")
    bpy.ops.render.render(write_still=True)


def bake_icon_base(res=128):
    scene = setup_scene(res, res, 3.0)
    m_rim = make_mat("IcoRim", (0.78, 0.58, 0.18), metallic=0.86, roughness=0.26)
    m_bg = make_mat("IcoBg", (0.20, 0.24, 0.30), metallic=0.25, roughness=0.55)
    # Subtle heraldic medallion disc backing
    cyl("DiscRim", 1.24, 0.14, (0, 0, -0.25), m_rim, segs=36)
    cyl("DiscBg", 1.10, 0.16, (0, 0, -0.22), m_bg, segs=36)
    return scene


def bake_new_icons():
    # 1. icon_spear.png (Crossed Halberds / Pike)
    scene = bake_icon_base()
    m_wood = make_mat("Wood", (0.46, 0.28, 0.13), 0.05, 0.62)
    m_steel = make_mat("Steel", (0.80, 0.84, 0.89), 0.90, 0.20)
    m_gold = make_mat("Gold", (0.92, 0.72, 0.22), 0.90, 0.22)
    for ang in (34, -34):
        cyl(f"Shaft_{ang}", 0.065, 2.0, (0, -0.05, 0.1), m_wood, (math.radians(90), 0, math.radians(ang)))
        rad = math.radians(ang)
        tx, ty = -math.sin(rad) * 0.78, math.cos(rad) * 0.78
        box(f"Blade_{ang}", 0.26, 0.56, 0.08, (tx, ty, 0.14), m_steel, 0.02, (0, 0, rad))
    sph("CenterBoss", 0.20, (0, -0.05, 0.20), m_gold, (1, 1, 0.5))
    scene.render.filepath = os.path.join(SPRITE_DIR, "icon_spear.png")
    bpy.ops.render.render(write_still=True)

    # 2. icon_mortar.png (Heavy Medieval Stone Bombard)
    scene = bake_icon_base()
    m_iron = make_mat("DarkIron", (0.22, 0.24, 0.28), 0.86, 0.30)
    m_bronze = make_mat("Bronze", (0.78, 0.56, 0.20), 0.88, 0.26)
    m_oak = make_mat("Oak", (0.46, 0.28, 0.14), 0.05, 0.64)
    m_stone = make_mat("Boulder", (0.64, 0.62, 0.58), 0.04, 0.80)
    box("Carriage", 1.45, 0.42, 0.35, (0.0, -0.58, 0.08), m_oak, 0.04)
    cyl("Barrel", 0.32, 1.35, (0.12, 0.02, 0.24), m_iron, (math.radians(90), 0, math.radians(-50)))
    cyl("Band1", 0.36, 0.14, (-0.12, -0.18, 0.25), m_bronze, (math.radians(90), 0, math.radians(-50)))
    cyl("Band2", 0.36, 0.14, (0.34, 0.22, 0.25), m_bronze, (math.radians(90), 0, math.radians(-50)))
    sph("StoneBall", 0.26, (0.66, 0.56, 0.32), m_stone)
    scene.render.filepath = os.path.join(SPRITE_DIR, "icon_mortar.png")
    bpy.ops.render.render(write_still=True)

    # 3. icon_anvil.png (Royal Blacksmith Anvil & Hammer)
    scene = bake_icon_base()
    m_iron = make_mat("AnvilIron", (0.30, 0.33, 0.38), 0.88, 0.28)
    m_steel = make_mat("SteelTop", (0.78, 0.82, 0.88), 0.92, 0.18)
    m_oak = make_mat("OakH", (0.50, 0.30, 0.14), 0.05, 0.60)
    box("Base", 1.25, 0.32, 0.35, (0, -0.58, 0.1), m_iron, 0.04)
    box("Waist", 0.72, 0.42, 0.32, (0, -0.25, 0.1), m_iron, 0.04)
    box("TopPlate", 1.55, 0.36, 0.38, (0.08, 0.06, 0.12), m_steel, 0.04)
    cyl("HammerHandle", 0.075, 1.25, (-0.25, 0.56, 0.22), m_oak, (math.radians(90), 0, math.radians(60)))
    box("HammerHead", 0.48, 0.28, 0.28, (0.28, 0.72, 0.26), m_steel, 0.04, (0, 0, math.radians(-30)))
    scene.render.filepath = os.path.join(SPRITE_DIR, "icon_anvil.png")
    bpy.ops.render.render(write_still=True)

    # 4. icon_banner.png (Royal Heraldic War Standard)
    scene = bake_icon_base()
    m_gold = make_mat("GoldPole", (0.92, 0.72, 0.22), 0.90, 0.22)
    m_blue = make_mat("RoyalBlue", (0.14, 0.36, 0.72), 0.12, 0.48)
    m_crim = make_mat("Crimson", (0.76, 0.16, 0.16), 0.12, 0.48)
    cyl("Pole", 0.065, 2.05, (-0.58, -0.05, 0.15), m_gold, (math.radians(90), 0, 0))
    sph("Finial", 0.14, (-0.58, 0.95, 0.18), m_gold)
    box("FlagTop", 1.28, 0.64, 0.08, (0.10, 0.48, 0.14), m_blue, 0.03)
    box("FlagTrim", 1.30, 0.16, 0.10, (0.10, 0.18, 0.15), m_gold, 0.02)
    box("FlagBot", 1.12, 0.36, 0.08, (0.02, -0.04, 0.14), m_crim, 0.03)
    scene.render.filepath = os.path.join(SPRITE_DIR, "icon_banner.png")
    bpy.ops.render.render(write_still=True)

    # 5. icon_scroll.png (Royal Siege Orders Scroll)
    scene = bake_icon_base()
    m_parch = make_mat("Parch", (0.95, 0.88, 0.72), 0.0, 0.78)
    m_oak = make_mat("Roller", (0.48, 0.28, 0.14), 0.1, 0.55)
    m_wax = make_mat("WaxSeal", (0.78, 0.15, 0.15), 0.18, 0.32)
    m_gold = make_mat("GoldRing", (0.94, 0.74, 0.22), 0.90, 0.22)
    box("Paper", 1.32, 1.48, 0.10, (0, 0, 0.10), m_parch, 0.03)
    cyl("RollTop", 0.14, 1.62, (0, 0.74, 0.16), m_oak, (0, math.radians(90), 0))
    cyl("RollBot", 0.14, 1.62, (0, -0.74, 0.16), m_oak, (0, math.radians(90), 0))
    for y in (0.34, 0.12, -0.10):
        box(f"Line_{y}", 0.88, 0.07, 0.04, (0, y, 0.16), m_oak, 0.01)
    cyl("Seal", 0.26, 0.12, (0.36, -0.44, 0.20), m_wax, segs=24)
    cyl("SealInner", 0.16, 0.14, (0.36, -0.44, 0.21), m_gold, segs=24)
    scene.render.filepath = os.path.join(SPRITE_DIR, "icon_scroll.png")
    bpy.ops.render.render(write_still=True)

    # 6. icon_watchtower.png (Flanking Stone Watchtower & Flame Brazier)
    scene = bake_icon_base()
    m_stone = make_mat("TowerStone", (0.80, 0.76, 0.68), 0.04, 0.74)
    m_fire = make_mat("BrazierFire", (1.0, 0.56, 0.10), 0.0, 0.25)
    m_iron = make_mat("BrazierIron", (0.24, 0.26, 0.30), 0.86, 0.32)
    box("Shaft", 0.76, 1.25, 0.45, (0, -0.26, 0.10), m_stone, 0.04)
    box("Crown", 1.08, 0.34, 0.50, (0, 0.38, 0.14), m_stone, 0.03)
    for ox in (-0.38, 0.0, 0.38):
        box(f"Merlon_{ox}", 0.22, 0.22, 0.48, (ox, 0.62, 0.14), m_stone, 0.02)
    cyl("Brazier", 0.26, 0.22, (0, 0.72, 0.22), m_iron, (math.radians(90), 0, 0))
    sph("Flame", 0.22, (0, 0.90, 0.26), m_fire, (0.9, 1.25, 0.8))
    scene.render.filepath = os.path.join(SPRITE_DIR, "icon_watchtower.png")
    bpy.ops.render.render(write_still=True)


def main():
    bake_dark_tabs()
    bake_trebuchet_platform()
    bake_new_icons()
    print("EXPANSION_BLENDER_ASSETS_OK")


if __name__ == "__main__":
    main()
