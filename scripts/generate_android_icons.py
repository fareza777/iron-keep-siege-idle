import os
from PIL import Image, ImageDraw

SRC_ICON = r"c:\Iron Keep Idle\public\assets\sprites\app_icon.png"
RES_DIR = r"c:\Iron Keep Idle\android\app\src\main\res"

DENSITIES = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}


def make_circle_icon(img, size):
    resized = img.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(resized, (0, 0), mask)
    return out


def make_adaptive_foreground(img, fg_size):
    # Adaptive icon safe zone is inner ~66% of 108dp canvas
    canvas = Image.new("RGBA", (fg_size, fg_size), (0, 0, 0, 0))
    inner = int(round(fg_size * 0.72))
    resized = img.resize((inner, inner), Image.Resampling.LANCZOS).convert("RGBA")
    offset = (fg_size - inner) // 2
    canvas.paste(resized, (offset, offset), resized)
    return canvas


def main():
    if not os.path.exists(SRC_ICON) or not os.path.exists(RES_DIR):
        raise SystemExit("Missing app_icon.png or android res directory")
    img = Image.open(SRC_ICON).convert("RGBA")
    for folder, (legacy_px, adaptive_px) in DENSITIES.items():
        out_dir = os.path.join(RES_DIR, folder)
        os.makedirs(out_dir, exist_ok=True)
        img.resize((legacy_px, legacy_px), Image.Resampling.LANCZOS).save(os.path.join(out_dir, "ic_launcher.png"), optimize=True)
        make_circle_icon(img, legacy_px).save(os.path.join(out_dir, "ic_launcher_round.png"), optimize=True)
        make_adaptive_foreground(img, adaptive_px).save(os.path.join(out_dir, "ic_launcher_foreground.png"), optimize=True)
    # Also update ic_launcher_background color to warm royal sunlit blue/slate
    bg_xml_dir = os.path.join(RES_DIR, "values")
    os.makedirs(bg_xml_dir, exist_ok=True)
    with open(os.path.join(bg_xml_dir, "ic_launcher_background.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#25364A</color>\n</resources>\n')
    print("ANDROID_ADAPTIVE_ICONS_OK")


if __name__ == "__main__":
    main()
