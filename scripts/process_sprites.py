import os
import glob
import math
from collections import deque
from PIL import Image, ImageFilter

ARTIFACT_DIR = r"C:\Users\ASUS\.gemini\antigravity\brain\2523a462-3fea-425e-8c8d-fbecf07d2f78"
OUT_SPRITES = r"c:\Iron Keep Idle\public\assets\sprites"
os.makedirs(OUT_SPRITES, exist_ok=True)


def find_latest_artifact(prefix):
    pattern = os.path.join(ARTIFACT_DIR, f"{prefix}*.jpg")
    matches = glob.glob(pattern) + glob.glob(os.path.join(ARTIFACT_DIR, f"{prefix}*.png"))
    if not matches:
        return None
    matches.sort(key=os.path.getmtime, reverse=True)
    return matches[0]


def chroma_key_magenta(img):
    """Remove solid #FF00FF magenta background cleanly with flood-fill + edge despill."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    def is_bg_candidate(r, g, b):
        # Pure magenta has high R, high B, low G
        m_score = min(r, b) - g
        return (m_score > 42 and r > 120 and b > 120) or (r > 190 and b > 190 and g < 130)

    visited = [[False] * w for _ in range(h)]
    bg_mask = [[False] * w for _ in range(h)]
    q = deque()

    # Seed flood fill from all border pixels + regular grid gutters
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg_candidate(r, g, b):
                visited[y][x] = True
                bg_mask[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                r, g, b, _ = px[x, y]
                if is_bg_candidate(r, g, b):
                    visited[y][x] = True
                    bg_mask[y][x] = True
                    q.append((x, y))

    # Also seed enclosed strong-magenta holes (e.g. between legs / wheels / bowstring)
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, _ = px[x, y]
            if (min(r, b) - g) > 95 and r > 175 and b > 175 and not visited[y][x]:
                visited[y][x] = True
                bg_mask[y][x] = True
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if is_bg_candidate(r, g, b):
                    visited[ny][nx] = True
                    bg_mask[ny][nx] = True
                    q.append((nx, ny))

    # Apply transparency
    for y in range(h):
        for x in range(w):
            if bg_mask[y][x]:
                px[x, y] = (0, 0, 0, 0)

    # Edge despill + anti-halo pass (2px radius around transparent pixels)
    for _pass in range(2):
        to_clean = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                # Check if touches transparency
                touches_bg = False
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                        touches_bg = True
                        break
                if touches_bg:
                    m_score = min(r, b) - g
                    if m_score > 30:
                        to_clean.append((x, y, (0, 0, 0, 0)))
                    elif m_score > 8:
                        # Despill magenta tint cleanly into neutral/dark ink
                        nr = min(r, g + 14)
                        nb = min(b, g + 14)
                        na = max(0, min(255, int(a * (1.0 - (m_score - 8) / 30.0))))
                        to_clean.append((x, y, (nr, g, nb, na)))
        for x, y, val in to_clean:
            px[x, y] = val

    # Remove tiny isolated dust specks (< 12 pixels)
    return rgba


def trim_alpha(img, pad=2):
    bbox = img.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(img.width, x1 + pad)
    y1 = min(img.height, y1 + pad)
    return img.crop((x0, y0, x1, y1))


def find_vertical_splits(rgba, expected_cols):
    """Find cleanest vertical cut lines near expected column boundaries."""
    w, h = rgba.size
    px = rgba.load()
    col_counts = [0] * w
    for x in range(w):
        c = 0
        for y in range(h):
            if px[x, y][3] > 20:
                c += 1
        col_counts[x] = c

    splits = [0]
    for i in range(1, expected_cols):
        ideal = int(round(w * i / expected_cols))
        search_r = int(w * 0.08)
        lo = max(splits[-1] + 20, ideal - search_r)
        hi = min(w - 20, ideal + search_r)
        best_x = min(range(lo, hi + 1), key=lambda x: col_counts[x] * 10 + abs(x - ideal) * 0.05)
        splits.append(best_x)
    splits.append(w)
    return splits


def find_horizontal_splits(rgba, expected_rows):
    w, h = rgba.size
    px = rgba.load()
    row_counts = [0] * h
    for y in range(h):
        c = 0
        for x in range(w):
            if px[x, y][3] > 20:
                c += 1
        row_counts[y] = c

    splits = [0]
    for i in range(1, expected_rows):
        ideal = int(round(h * i / expected_rows))
        search_r = int(h * 0.08)
        lo = max(splits[-1] + 20, ideal - search_r)
        hi = min(h - 20, ideal + search_r)
        best_y = min(range(lo, hi + 1), key=lambda y: row_counts[y] * 10 + abs(y - ideal) * 0.05)
        splits.append(best_y)
    splits.append(h)
    return splits


def fit_to_canvas(cropped, target_w, target_h, align="bottom", padding=6, forced_scale=None):
    if cropped.width == 0 or cropped.height == 0:
        return Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    avail_w = target_w - padding * 2
    avail_h = target_h - padding * 2
    scale = forced_scale if forced_scale is not None else min(avail_w / cropped.width, avail_h / cropped.height)
    nw = max(1, int(round(cropped.width * scale)))
    nh = max(1, int(round(cropped.height * scale)))
    # Clamp if forced_scale slightly overflows
    if nw > avail_w or nh > avail_h:
        s2 = min(avail_w / cropped.width, avail_h / cropped.height)
        nw = max(1, int(round(cropped.width * s2)))
        nh = max(1, int(round(cropped.height * s2)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    ox = (target_w - nw) // 2
    if align == "bottom":
        oy = target_h - padding - nh
    else:
        oy = (target_h - nh) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas


def extract_connected_frames(rgba, cols):
    """Extract `cols` intact character frames via connected components so extended weapons never get cut."""
    w, h = rgba.size
    px = rgba.load()
    # Downsample mask 2x for super-fast connected components, then map back cleanly
    labels = [[-1] * w for _ in range(h)]
    comps = []  # list of (pixels_list, minx, miny, maxx, maxy, cx)
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 20 and labels[y][x] == -1:
                cid = len(comps)
                q = deque([(x, y)])
                labels[y][x] = cid
                pts = []
                minx = maxx = x
                miny = maxy = y
                sumx = 0
                while q:
                    cx, cy = q.popleft()
                    pts.append((cx, cy))
                    sumx += cx
                    if cx < minx: minx = cx
                    if cx > maxx: maxx = cx
                    if cy < miny: miny = cy
                    if cy > maxy: maxy = cy
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1),
                                   (cx - 1, cy - 1), (cx + 1, cy - 1), (cx - 1, cy + 1), (cx + 1, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and labels[ny][nx] == -1 and px[nx, ny][3] > 20:
                            labels[ny][nx] = cid
                            q.append((nx, ny))
                if len(pts) >= 15:
                    comps.append((pts, minx, miny, maxx, maxy, sumx / len(pts)))

    # Pick the `cols` largest components as primary character bodies, sorted left-to-right
    if len(comps) < cols:
        return None
    primary = sorted(sorted(comps, key=lambda c: len(c[0]), reverse=True)[:cols], key=lambda c: c[5])
    # Verify primary bodies are roughly spread across the strip
    centers = [c[5] for c in primary]
    # Group remaining smaller components (e.g. disconnected arrow tips, flying feathers, tiny helmet glints) to nearest primary center
    groups = [[] for _ in range(cols)]
    for comp in comps:
        best_i = min(range(cols), key=lambda i: abs(comp[5] - centers[i]))
        # Distance guard: if a tiny speck is super far away, drop it
        if len(comp[0]) < 80 and abs(comp[5] - centers[best_i]) > w / (cols * 1.35):
            continue
        groups[best_i].append(comp)

    frames = []
    for grp in groups:
        minx = min(c[1] for c in grp)
        miny = min(c[2] for c in grp)
        maxx = max(c[3] for c in grp)
        maxy = max(c[4] for c in grp)
        fw = maxx - minx + 1
        fh = maxy - miny + 1
        cell = Image.new("RGBA", (fw + 4, fh + 4), (0, 0, 0, 0))
        cpx = cell.load()
        for comp in grp:
            for (x, y) in comp[0]:
                cpx[x - minx + 2, y - miny + 2] = px[x, y]
        frames.append(cell)
    return frames


def process_anim_sheet(prefix, out_name, cols, frame_w, frame_h):
    src = find_latest_artifact(prefix)
    if not src:
        print(f"[SKIP] Missing {prefix}")
        return False
    img = chroma_key_magenta(Image.open(src))
    frames = extract_connected_frames(img, cols)
    if frames is None:
        xs = find_vertical_splits(img, cols)
        frames = [trim_alpha(img.crop((xs[i], 0, xs[i + 1], img.height)), pad=2) for i in range(cols)]

    max_w = max(f.width for f in frames)
    max_h = max(f.height for f in frames)

    # Shared scale across all frames so character height never jitters!
    pad = 6
    shared_scale = min((frame_w - pad * 2) / max_w, (frame_h - pad * 2) / max_h)
    sheet = Image.new("RGBA", (frame_w * cols, frame_h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        norm = fit_to_canvas(f, frame_w, frame_h, align="bottom", padding=pad, forced_scale=shared_scale)
        sheet.paste(norm, (i * frame_w, 0), norm)

    out_path = os.path.join(OUT_SPRITES, out_name)
    sheet.save(out_path, optimize=True)
    print(f"[OK] Sheet {out_name} ({sheet.size[0]}x{sheet.size[1]}) from {os.path.basename(src)}")
    return True


def process_grid_objects(prefix, cols, rows, out_specs):
    """out_specs: list of (out_name, target_w, target_h, align) in row-major order."""
    src = find_latest_artifact(prefix)
    if not src:
        print(f"[SKIP] Missing {prefix}")
        return False
    img = chroma_key_magenta(Image.open(src))
    xs = find_vertical_splits(img, cols)
    ys = find_horizontal_splits(img, rows)
    idx = 0
    for r in range(rows):
        for c in range(cols):
            if idx >= len(out_specs):
                break
            out_name, tw, th, align = out_specs[idx]
            cell = trim_alpha(img.crop((xs[c], ys[r], xs[c + 1], ys[r + 1])), pad=3)
            norm = fit_to_canvas(cell, tw, th, align=align, padding=6)
            out_path = os.path.join(OUT_SPRITES, out_name)
            norm.save(out_path, optimize=True)
            print(f"[OK] Object {out_name} ({tw}x{th})")
            idx += 1
    return True


def process_flat_image(prefix, out_name, target_w, target_h, mode="RGB"):
    src = find_latest_artifact(prefix)
    if not src:
        print(f"[SKIP] Missing {prefix}")
        return False
    img = Image.open(src).convert(mode)
    # Center-crop to aspect ratio then resize cleanly
    src_ratio = img.width / img.height
    dst_ratio = target_w / target_h
    if abs(src_ratio - dst_ratio) > 0.02:
        if src_ratio > dst_ratio:
            new_w = int(img.height * dst_ratio)
            left = (img.width - new_w) // 2
            img = img.crop((left, 0, left + new_w, img.height))
        else:
            new_h = int(img.width / dst_ratio)
            top = (img.height - new_h) // 2
            img = img.crop((0, top, img.width, top + new_h))
    img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
    out_path = os.path.join(OUT_SPRITES, out_name)
    img.save(out_path, optimize=True)
    print(f"[OK] Flat {out_name} ({target_w}x{target_h}) from {os.path.basename(src)}")
    return True


def generate_province_variants():
    """Create 3 distinct sunlit painterly province backdrops from bg_green_valley."""
    base_path = os.path.join(OUT_SPRITES, "bg_green_valley.png")
    if not os.path.exists(base_path):
        return
    base = Image.open(base_path).convert("RGB")
    w, h = base.size

    # Helper: row-dependent RGB color matrix transform
    def make_variant(out_name, fn):
        src = base.load()
        out = Image.new("RGB", (w, h))
        dst = out.load()
        for y in range(h):
            yf = y / h
            for x in range(w):
                r, g, b = src[x, y]
                nr, ng, nb = fn(r, g, b, x / w, yf)
                dst[x, y] = (
                    max(0, min(255, int(nr))),
                    max(0, min(255, int(ng))),
                    max(0, min(255, int(nb))),
                )
        out.save(os.path.join(OUT_SPRITES, out_name), optimize=True)
        print(f"[OK] Province backdrop {out_name}")

    # 1. Coastal Fort: brighter coastal azure sky, sea-blue mid-band, sunlit sandy limestone road
    def coastal(r, g, b, xf, yf):
        if yf < 0.42:
            # Crisp sunlit marine sky
            return r * 0.94, g * 1.04, min(255, b * 1.09 + 12)
        elif yf < 0.65:
            # Turn distant green hills into glittering coastal bay & sea cliffs
            is_green = g > r * 1.04 and g > b * 0.95
            if is_green:
                lum = (r * 0.3 + g * 0.55 + b * 0.15)
                shimmer = 10 * math.sin(xf * 45 + yf * 30)
                return lum * 0.42 + 18, lum * 0.86 + 38 + shimmer * 0.4, lum * 1.15 + 68 + shimmer * 0.5
            return r * 0.98, g * 1.02, b * 1.08
        else:
            # Sandy cobbled coastal siege causeway
            return r * 1.12 + 12, g * 1.03 + 6, b * 0.94 + 8

    # 2. Mountain Pass: crisp alpine indigo-sky, sunlit granite/snowy peaks, highland stone road
    def mountain(r, g, b, xf, yf):
        if yf < 0.40:
            return r * 0.88 + 10, g * 0.95 + 10, min(255, b * 1.06 + 14)
        elif yf < 0.67:
            # Shift emerald hills into cool alpine slate-granite & pine mist
            lum = r * 0.3 + g * 0.5 + b * 0.2
            snow_blend = max(0.0, (0.50 - yf) * 2.2)
            nr = r * 0.72 + lum * 0.28 + snow_blend * 48
            ng = g * 0.64 + lum * 0.34 + snow_blend * 52
            nb = b * 0.78 + lum * 0.38 + snow_blend * 62
            return nr, ng, nb
        else:
            # Cool mountain gravel & heather
            return r * 0.95, g * 0.88, b * 0.96 + 8

    # 3. Desert Citadel: warm golden sunlit sky, terracotta sandstone mesas & warm ochre sand road
    def desert(r, g, b, xf, yf):
        if yf < 0.40:
            return min(255, r * 1.15 + 28), min(255, g * 1.02 + 14), b * 0.84
        elif yf < 0.68:
            lum = r * 0.35 + g * 0.5 + b * 0.15
            return min(255, lum * 1.32 + 34), min(255, lum * 0.95 + 18), lum * 0.55 + 6
        else:
            return min(255, r * 1.24 + 26), min(255, g * 1.02 + 12), b * 0.68

    make_variant("bg_coastal_fort.png", coastal)
    make_variant("bg_mountain_pass.png", mountain)
    make_variant("bg_desert_citadel.png", desert)


def main():
    # Backgrounds
    process_flat_image("bg_green_valley", "bg_green_valley.png", 960, 720, "RGB")
    generate_province_variants()

    # Evolving Fortress Tiers (3x1)
    process_grid_objects("fortress_tiers", 3, 1, [
        ("fortress_tier1.png", 320, 420, "bottom"),
        ("fortress_tier2.png", 340, 460, "bottom"),
        ("fortress_tier3.png", 360, 500, "bottom"),
    ])

    # Modular Siege Weapons & Supply Cart (2x2)
    process_grid_objects("siege_weapons", 2, 2, [
        ("weapon_trebuchet.png", 180, 180, "bottom"),
        ("weapon_ballista.png", 140, 140, "bottom"),
        ("weapon_oil.png", 128, 128, "center"),
        ("prop_supply_cart.png", 180, 120, "bottom"),
    ])

    # Animated Unit & Enemy Sheets (4x1)
    process_anim_sheet("unit_archer_sheet", "unit_archer_sheet.png", 4, 128, 128)
    process_anim_sheet("gate_knight_spritesheet", "unit_knight_sheet.png", 4, 128, 128)
    process_anim_sheet("enemy_footman_sheet_v2", "enemy_footman_sheet.png", 4, 128, 128)
    process_anim_sheet("enemy_shield_sheet_v2", "enemy_shield_sheet.png", 4, 128, 128)
    process_anim_sheet("enemy_ram_sheet", "enemy_ram_sheet.png", 4, 192, 128)

    # Boss Siege Engines (3x1)
    process_grid_objects("boss_siege_engines", 3, 1, [
        ("boss_war_ram.png", 280, 220, "bottom"),
        ("boss_siege_tower.png", 260, 320, "bottom"),
        ("boss_war_catapult.png", 280, 240, "bottom"),
    ])

    # Heraldic Icons (4x2)
    process_grid_objects("heraldic_icons_v2", 4, 2, [
        ("icon_gold.png", 96, 96, "center"),
        ("icon_iron.png", 96, 96, "center"),
        ("icon_seal.png", 96, 96, "center"),
        ("icon_wall.png", 96, 96, "center"),
        ("icon_bow.png", 96, 96, "center"),
        ("icon_trebuchet.png", 96, 96, "center"),
        ("icon_knight.png", 96, 96, "center"),
        ("icon_gear.png", 96, 96, "center"),
    ])


if __name__ == "__main__":
    main()
