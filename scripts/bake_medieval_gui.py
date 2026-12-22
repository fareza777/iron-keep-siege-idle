import bpy
import math
import os

OUT_DIR = r"c:\Iron Keep Idle\public\assets\ui"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def pick_render_engine(scene):
    engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    for pref in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        if pref in engines:
            scene.render.engine = pref
            return pref
    return scene.render.engine


def setup_scene(res_x, res_y, ortho_scale):
    clear_scene()
    scene = bpy.context.scene
    eng = pick_render_engine(scene)
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'

    if eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        if hasattr(scene.eevee, 'taa_render_samples'):
            scene.eevee.taa_render_samples = 32
    elif eng == 'CYCLES':
        scene.cycles.samples = 32
        scene.cycles.device = 'CPU'

    # Warm ambient world
    world = bpy.data.worlds.new("MedievalUIWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.36, 0.34, 0.31, 1.0)
        bg.inputs[1].default_value = 0.7

    # Orthographic top-down camera
    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 6.0)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam_obj

    # 3-point sunlit medieval studio lighting
    def add_light(name, ltype, energy, color, loc, rot, size=3.0):
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.color = color
        if ltype == 'AREA':
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = rot
        return lo

    # Key light (top-left sunlit warm)
    add_light("KeySun", 'AREA', 260.0, (1.0, 0.95, 0.86), (-2.6, 2.8, 4.8), (math.radians(-30), math.radians(-28), 0.0), 4.0)
    # Fill light (soft daylight sky from bottom-right)
    add_light("FillSky", 'AREA', 95.0, (0.78, 0.88, 1.0), (3.0, -2.5, 4.0), (math.radians(28), math.radians(30), 0.0), 5.0)
    # Rim/specular kicker
    add_light("RimGold", 'AREA', 120.0, (1.0, 0.88, 0.65), (0.0, 3.6, 2.5), (math.radians(-52), 0.0, 0.0), 3.0)

    return scene


def make_material(name, base_color, metallic=0.0, roughness=0.5, noise_scale=12.0, noise_strength=0.06, bump_strength=0.14):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.65

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    c0 = tuple(max(0.0, c * (1.0 - noise_strength * 2.2)) for c in base_color[:3]) + (1.0,)
    c1 = tuple(min(1.0, c * (1.0 + noise_strength * 1.6)) for c in base_color[:3]) + (1.0,)
    ramp.color_ramp.elements[0].color = c0
    ramp.color_ramp.elements[1].color = c1

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.03

    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_beveled_box(name, size_x, size_y, size_z, loc, mat, bevel_w=0.05, bevel_seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size_x, size_y, size_z)
    bpy.ops.object.transform_apply(scale=True)
    bev = obj.modifiers.new("Bevel", 'BEVEL')
    bev.width = bevel_w
    bev.segments = bevel_seg
    bev.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def add_rivet(name, loc, radius, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (1.0, 1.0, 0.55)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def build_frame_9slice(filename, res_x, res_y, w, h, border, outer_spec, inner_spec, trim_spec, rivet_spec, corner_rivets=True, notch_details=True):
    ortho = max(w, h) * 1.04
    scene = setup_scene(res_x, res_y, ortho)
    outer_mat = make_material(*outer_spec)
    inner_mat = make_material(*inner_spec)
    trim_mat = make_material(*trim_spec)
    rivet_mat = make_material(*rivet_spec)

    # Recessed inner plate
    add_beveled_box("InnerPlate", w - border * 0.7, h - border * 0.7, 0.14, (0, 0, 0.0), inner_mat, bevel_w=0.025, bevel_seg=2)

    # Four carved outer border rails
    rail_z = 0.24
    half_w = w / 2.0
    half_h = h / 2.0
    # Top & bottom rails
    add_beveled_box("TopRail", w, border, rail_z, (0, half_h - border / 2.0, 0.08), outer_mat, bevel_w=0.045, bevel_seg=3)
    add_beveled_box("BotRail", w, border, rail_z, (0, -half_h + border / 2.0, 0.08), outer_mat, bevel_w=0.045, bevel_seg=3)
    # Left & right rails
    add_beveled_box("LeftRail", border, h - border * 1.6, rail_z, (-half_w + border / 2.0, 0, 0.08), outer_mat, bevel_w=0.045, bevel_seg=3)
    add_beveled_box("RightRail", border, h - border * 1.6, rail_z, (half_w - border / 2.0, 0, 0.08), outer_mat, bevel_w=0.045, bevel_seg=3)

    # Inner metallic/carved trim lip
    lip = border * 0.26
    add_beveled_box("LipTop", w - border * 1.5, lip, 0.18, (0, half_h - border - lip * 0.15, 0.07), trim_mat, bevel_w=0.018, bevel_seg=2)
    add_beveled_box("LipBot", w - border * 1.5, lip, 0.18, (0, -half_h + border + lip * 0.15, 0.07), trim_mat, bevel_w=0.018, bevel_seg=2)
    add_beveled_box("LipLeft", lip, h - border * 1.5, 0.18, (-half_w + border + lip * 0.15, 0, 0.07), trim_mat, bevel_w=0.018, bevel_seg=2)
    add_beveled_box("LipRight", lip, h - border * 1.5, 0.18, (half_w - border - lip * 0.15, 0, 0.07), trim_mat, bevel_w=0.018, bevel_seg=2)

    # Corner forged iron/brass reinforcement caps + rivets
    cap_s = border * 1.18
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx = sx * (half_w - border * 0.5)
            cy = sy * (half_h - border * 0.5)
            add_beveled_box(f"CornerCap_{sx}_{sy}", cap_s, cap_s, 0.28, (cx, cy, 0.10), trim_mat, bevel_w=0.035, bevel_seg=3)
            if corner_rivets:
                add_rivet(f"Rivet_{sx}_{sy}", (cx, cy, 0.24), border * 0.22, rivet_mat)

    if notch_details and w >= 2.0 and h >= 2.0:
        # Carved stone masonry seams on edges
        for sx in (-0.45, 0.45):
            add_beveled_box(f"SeamT_{sx}", 0.04, border * 0.85, 0.26, (sx, half_h - border / 2.0, 0.09), trim_mat, bevel_w=0.01, bevel_seg=2)
            add_beveled_box(f"SeamB_{sx}", 0.04, border * 0.85, 0.26, (sx, -half_h + border / 2.0, 0.09), trim_mat, bevel_w=0.01, bevel_seg=2)

    scene.render.filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.render.render(write_still=True)


def build_shield_button(filename, res_x, res_y, body_spec, rim_spec, rivet_spec):
    w, h = 4.0, 2.0
    scene = setup_scene(res_x, res_y, w * 1.04)
    body_mat = make_material(*body_spec)
    rim_mat = make_material(*rim_spec)
    rivet_mat = make_material(*rivet_spec)

    # Outer forged metallic bezel
    add_beveled_box("BtnRim", w * 0.96, h * 0.90, 0.26, (0, 0, 0.04), rim_mat, bevel_w=0.08, bevel_seg=4)
    # Raised inner tactile shield plate
    add_beveled_box("BtnFace", w * 0.84, h * 0.72, 0.28, (0, 0, 0.10), body_mat, bevel_w=0.07, bevel_seg=4)
    # Horizontal top specular ridge
    add_beveled_box("BtnHighlight", w * 0.74, h * 0.12, 0.12, (0, h * 0.24, 0.21), rim_mat, bevel_w=0.025, bevel_seg=2)

    # Side corner rivets
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_rivet(f"BtnRivet_{sx}_{sy}", (sx * (w * 0.41), sy * (h * 0.30), 0.20), 0.09, rivet_mat)

    scene.render.filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.render.render(write_still=True)


def build_progress_bar_frame(filename, res_x, res_y, rim_spec, recess_spec, rivet_spec):
    w, h = 4.0, 1.0
    scene = setup_scene(res_x, res_y, w * 1.04)
    rim_mat = make_material(*rim_spec)
    recess_mat = make_material(*recess_spec)
    rivet_mat = make_material(*rivet_spec)

    border = 0.16
    add_beveled_box("Recess", w - border * 1.4, h - border * 1.4, 0.10, (0, 0, 0.0), recess_mat, bevel_w=0.02, bevel_seg=2)
    add_beveled_box("TopBar", w, border, 0.22, (0, h / 2 - border / 2, 0.08), rim_mat, bevel_w=0.03, bevel_seg=3)
    add_beveled_box("BotBar", w, border, 0.22, (0, -h / 2 + border / 2, 0.08), rim_mat, bevel_w=0.03, bevel_seg=3)
    add_beveled_box("LeftCap", border * 1.3, h, 0.25, (-w / 2 + border * 0.65, 0, 0.09), rim_mat, bevel_w=0.035, bevel_seg=3)
    add_beveled_box("RightCap", border * 1.3, h, 0.25, (w / 2 - border * 0.65, 0, 0.09), rim_mat, bevel_w=0.035, bevel_seg=3)
    add_rivet("BarRivetL", (-w / 2 + border * 0.65, 0, 0.22), 0.075, rivet_mat)
    add_rivet("BarRivetR", (w / 2 - border * 0.65, 0, 0.22), 0.075, rivet_mat)

    scene.render.filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.render.render(write_still=True)


def build_tab_banner(filename, res_x, res_y, body_spec, rim_spec, rivet_spec, active=True):
    w, h = 3.0, 1.5
    scene = setup_scene(res_x, res_y, w * 1.04)
    body_mat = make_material(*body_spec)
    rim_mat = make_material(*rim_spec)
    rivet_mat = make_material(*rivet_spec)

    add_beveled_box("TabRim", w * 0.94, h * 0.88, 0.22, (0, 0, 0.04), rim_mat, bevel_w=0.06, bevel_seg=3)
    add_beveled_box("TabBody", w * 0.82, h * 0.72, 0.24, (0, 0, 0.08), body_mat, bevel_w=0.05, bevel_seg=3)
    if active:
        add_beveled_box("TabCrown", w * 0.68, h * 0.14, 0.16, (0, h * 0.34, 0.17), rivet_mat, bevel_w=0.025, bevel_seg=2)
    for sx in (-1, 1):
        add_rivet(f"TabRiv_{sx}", (sx * w * 0.39, h * 0.24, 0.18), 0.075, rivet_mat)

    scene.render.filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.render.render(write_still=True)


def main():
    # 1. Carved Sunlit Limestone 9-slice Panel (Light Mode Primary Dock & Modals)
    build_frame_9slice(
        "panel_stone_9slice.png", 256, 256, 3.0, 3.0, 0.30,
        ("Limestone", (0.76, 0.71, 0.61), 0.05, 0.72, 10.0, 0.08, 0.22),
        ("ParchmentInner", (0.93, 0.88, 0.77), 0.0, 0.82, 16.0, 0.04, 0.08),
        ("ForgedIron", (0.28, 0.30, 0.34), 0.82, 0.38, 14.0, 0.09, 0.18),
        ("BurnishedBrass", (0.85, 0.65, 0.24), 0.88, 0.26, 18.0, 0.06, 0.10),
        True, True
    )

    # 2. Warm Parchment Card 9-slice (Upgrade Cards & Chronicle Entries)
    build_frame_9slice(
        "panel_parchment_9slice.png", 256, 256, 3.0, 3.0, 0.24,
        ("CarvedOak", (0.50, 0.35, 0.21), 0.05, 0.62, 14.0, 0.09, 0.20),
        ("ParchmentBright", (0.96, 0.92, 0.83), 0.0, 0.85, 18.0, 0.03, 0.06),
        ("BrassTrim", (0.82, 0.63, 0.24), 0.85, 0.28, 16.0, 0.06, 0.10),
        ("BrassRiv", (0.86, 0.67, 0.26), 0.88, 0.24, 16.0, 0.05, 0.08),
        True, False
    )

    # 3. Forged Dark Iron 9-slice Panel (Dark Mode & Top HUD Ribbon)
    build_frame_9slice(
        "panel_dark_iron_9slice.png", 256, 256, 3.0, 3.0, 0.30,
        ("DarkSteel", (0.20, 0.22, 0.26), 0.85, 0.36, 12.0, 0.08, 0.20),
        ("DarkSlate", (0.12, 0.13, 0.16), 0.20, 0.68, 14.0, 0.06, 0.12),
        ("AgedBronze", (0.68, 0.50, 0.22), 0.84, 0.32, 15.0, 0.07, 0.14),
        ("BronzeRiv", (0.82, 0.62, 0.26), 0.88, 0.24, 16.0, 0.05, 0.08),
        True, True
    )

    # 4. Gold Shield Upgrade Button
    build_shield_button(
        "btn_shield_gold_9slice.png", 256, 128,
        ("GoldBody", (0.88, 0.64, 0.16), 0.72, 0.28, 12.0, 0.07, 0.10),
        ("GoldRim", (0.48, 0.33, 0.11), 0.82, 0.32, 16.0, 0.07, 0.14),
        ("GoldRiv", (0.98, 0.84, 0.42), 0.92, 0.18, 20.0, 0.04, 0.06)
    )

    # 5. Forged Iron Shield Button
    build_shield_button(
        "btn_shield_iron_9slice.png", 256, 128,
        ("IronBody", (0.44, 0.47, 0.52), 0.78, 0.36, 12.0, 0.08, 0.14),
        ("IronRim", (0.24, 0.26, 0.30), 0.86, 0.34, 16.0, 0.07, 0.16),
        ("IronRiv", (0.76, 0.78, 0.82), 0.90, 0.22, 20.0, 0.04, 0.08)
    )

    # 6. Crimson Heraldic Tactical Button
    build_shield_button(
        "btn_shield_crimson_9slice.png", 256, 128,
        ("CrimBody", (0.72, 0.17, 0.16), 0.25, 0.40, 14.0, 0.08, 0.12),
        ("CrimRim", (0.78, 0.58, 0.20), 0.86, 0.28, 16.0, 0.06, 0.12),
        ("CrimRiv", (0.96, 0.80, 0.36), 0.92, 0.20, 20.0, 0.04, 0.06)
    )

    # 7. Forged Iron Progress Bar Bezel
    build_progress_bar_frame(
        "bar_frame_9slice.png", 256, 64,
        ("BarRim", (0.32, 0.34, 0.38), 0.85, 0.34, 14.0, 0.08, 0.16),
        ("BarRec", (0.14, 0.13, 0.12), 0.15, 0.75, 16.0, 0.05, 0.08),
        ("BarRiv", (0.86, 0.67, 0.25), 0.90, 0.24, 18.0, 0.05, 0.08)
    )

    # 8. Active & Idle Dock Tabs
    build_tab_banner(
        "tab_banner_active.png", 192, 96,
        ("TabActBody", (0.94, 0.87, 0.72), 0.05, 0.70, 14.0, 0.05, 0.10),
        ("TabActRim", (0.80, 0.58, 0.18), 0.86, 0.26, 16.0, 0.06, 0.12),
        ("TabActRiv", (0.98, 0.82, 0.36), 0.92, 0.20, 18.0, 0.04, 0.06),
        active=True
    )
    build_tab_banner(
        "tab_banner_idle.png", 192, 96,
        ("TabIdleBody", (0.52, 0.47, 0.40), 0.12, 0.68, 14.0, 0.07, 0.16),
        ("TabIdleRim", (0.30, 0.31, 0.34), 0.80, 0.38, 16.0, 0.07, 0.16),
        ("TabIdleRiv", (0.64, 0.62, 0.58), 0.84, 0.30, 18.0, 0.05, 0.10),
        active=False
    )

    print("ALL_MEDIEVAL_GUI_BAKED_OK")


if __name__ == "__main__":
    main()
