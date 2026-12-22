import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SPRITES = r"c:\Iron Keep Idle\public\assets\sprites"
RAW = r"c:\Iron Keep Idle\raw_assets"


def load_font(size, bold=True):
    candidates = [
        r"C:\Windows\Fonts\georgiab.ttf" if bold else r"C:\Windows\Fonts\georgia.ttf",
        r"C:\Windows\Fonts\timesbd.ttf" if bold else r"C:\Windows\Fonts\times.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def build_app_icon():
    bg = Image.open(os.path.join(SPRITES, "bg_green_valley.png")).convert("RGBA")
    citadel = Image.open(os.path.join(SPRITES, "fortress_tier3.png")).convert("RGBA")
    ring = Image.open(os.path.join(RAW, "blender_crest_ring.png")).convert("RGBA")

    size = 1024
    # Square crop sunlit sky + valley
    bw, bh = bg.size
    side = min(bw, bh)
    left = (bw - side) // 2
    icon = bg.crop((left, 0, left + side, side)).resize((size, size), Image.Resampling.LANCZOS)

    # Subtle radial sun glow behind citadel
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(420, 40, -18):
        alpha = int(14 * (1 - r / 420.0))
        gd.ellipse((size // 2 - r, size // 2 - r - 40, size // 2 + r, size // 2 + r - 40), fill=(255, 236, 175, alpha))
    icon = Image.alpha_composite(icon, glow)

    # Place Grand Citadel prominently centered
    cw, ch = citadel.size
    scale = 760 / max(cw, ch)
    cit_r = citadel.resize((int(cw * scale), int(ch * scale)), Image.Resampling.LANCZOS)
    cx = (size - cit_r.width) // 2 + 12
    cy = size - cit_r.height - 95
    # Drop shadow
    shadow = Image.new("RGBA", cit_r.size, (0, 0, 0, 0))
    sh_alpha = cit_r.split()[3].point(lambda a: int(a * 0.45))
    shadow.paste((22, 16, 10, 255), (0, 0), sh_alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    icon.paste(shadow, (cx + 10, cy + 14), shadow)
    icon.paste(cit_r, (cx, cy), cit_r)

    # Overlay Blender 3D forged-iron & gold heraldic crest ring
    ring_r = ring.resize((size, size), Image.Resampling.LANCZOS)
    icon = Image.alpha_composite(icon, ring_r)

    out_path = os.path.join(SPRITES, "app_icon.png")
    icon.save(out_path, optimize=True)
    print(f"[OK] Composed {out_path}")


def build_game_logo():
    w, h = 1024, 576
    logo = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    citadel = Image.open(os.path.join(SPRITES, "fortress_tier3.png")).convert("RGBA")
    ring = Image.open(os.path.join(RAW, "blender_crest_ring.png")).convert("RGBA")
    bg = Image.open(os.path.join(SPRITES, "bg_green_valley.png")).convert("RGBA")

    # Circular sunlit medallion behind title
    med_size = 330
    side = min(bg.size)
    med_bg = bg.crop(((bg.width - side) // 2, 0, (bg.width + side) // 2, side)).resize((med_size, med_size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (med_size, med_size), 0)
    ImageDraw.Draw(mask).ellipse((26, 26, med_size - 26, med_size - 26), fill=255)
    med_bg.putalpha(mask)
    mx = (w - med_size) // 2
    my = 18
    logo.paste(med_bg, (mx, my), med_bg)

    # Citadel inside medallion
    scale = 235 / max(citadel.size)
    cit_r = citadel.resize((int(citadel.width * scale), int(citadel.height * scale)), Image.Resampling.LANCZOS)
    logo.paste(cit_r, ((w - cit_r.width) // 2 + 6, my + med_size - cit_r.height - 34), cit_r)

    # Blender 3D ring around medallion
    ring_r = ring.resize((med_size, med_size), Image.Resampling.LANCZOS)
    logo.paste(ring_r, (mx, my), ring_r)

    # Forged-iron & burnished-gold banner ribbon
    draw = ImageDraw.Draw(logo)
    bx0, by0, bx1, by1 = 104, 342, 920, 466
    # Outer shadow
    draw.rounded_rectangle((bx0 + 4, by0 + 8, bx1 + 4, by1 + 8), radius=18, fill=(8, 10, 14, 175))
    # Iron bezel
    draw.rounded_rectangle((bx0, by0, bx1, by1), radius=16, fill=(44, 48, 56, 255), outline=(222, 174, 68, 255), width=5)
    # Inner dark royal slate
    draw.rounded_rectangle((bx0 + 10, by0 + 10, bx1 - 10, by1 - 10), radius=10, fill=(24, 30, 42, 255), outline=(146, 112, 42, 255), width=2)

    # Title Text: IRON KEEP
    f_main = load_font(84, bold=True)
    text_main = "IRON KEEP"
    tb = draw.textbbox((0, 0), text_main, font=f_main)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    tx = (w - tw) // 2
    ty = by0 + (by1 - by0 - th) // 2 - 12
    # Shadow + bevel highlight + gold fill
    draw.text((tx + 3, ty + 5), text_main, font=f_main, fill=(10, 8, 6, 230))
    draw.text((tx, ty - 2), text_main, font=f_main, fill=(255, 240, 185, 255))
    draw.text((tx, ty), text_main, font=f_main, fill=(240, 192, 74, 255))

    # Subtitle crimson ribbon: SIEGE IDLE
    sx0, sy0, sx1, sy1 = 316, 476, 708, 536
    draw.rounded_rectangle((sx0 + 3, sy0 + 5, sx1 + 3, sy1 + 5), radius=12, fill=(8, 10, 14, 160))
    draw.rounded_rectangle((sx0, sy0, sx1, sy1), radius=10, fill=(152, 34, 34, 255), outline=(228, 182, 72, 255), width=3)

    f_sub = load_font(34, bold=True)
    text_sub = "SIEGE IDLE"
    sb = draw.textbbox((0, 0), text_sub, font=f_sub)
    stw, sth = sb[2] - sb[0], sb[3] - sb[1]
    stx = (w - stw) // 2
    sty = sy0 + (sy1 - sy0 - sth) // 2 - 6
    draw.text((stx + 2, sty + 2), text_sub, font=f_sub, fill=(45, 8, 8, 220))
    draw.text((stx, sty), text_sub, font=f_sub, fill=(255, 244, 214, 255))

    out_path = os.path.join(SPRITES, "game_logo.png")
    logo.save(out_path, optimize=True)
    print(f"[OK] Composed {out_path}")


if __name__ == "__main__":
    build_app_icon()
    build_game_logo()
