import math
import os
from PIL import Image

SPRITES = r"c:\Iron Keep Idle\public\assets\sprites"


def generate_four_new_provinces():
    base_path = os.path.join(SPRITES, "bg_green_valley.png")
    base = Image.open(base_path).convert("RGB")
    w, h = base.size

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
        out.save(os.path.join(SPRITES, out_name), optimize=True)
        print(f"[OK] New province backdrop: {out_name}")

    # Province V: Autumn Timberland Ford (warm golden-amber foliage, crisp azure sky)
    def autumn_ford(r, g, b, xf, yf):
        if yf < 0.42:
            return r * 0.98 + 8, g * 1.01 + 4, min(255, b * 1.04 + 6)
        elif yf < 0.72:
            # Shift lush green foliage to rich golden-amber & russet autumn hues!
            if g > r * 0.96 and g > b:
                return min(255, g * 1.24 + 24), min(255, g * 0.84 + 10), b * 0.56
            return r * 1.08, g * 0.96, b * 0.85
        else:
            return min(255, r * 1.06 + 8), g * 0.94, b * 0.82

    # Province VI: Frostpeak Glacial Hold (bright sunlit alpine snow & ice-blue sky)
    def frostpeak(r, g, b, xf, yf):
        lum = r * 0.3 + g * 0.55 + b * 0.15
        if yf < 0.40:
            return r * 0.92 + 20, g * 0.98 + 22, min(255, b * 1.08 + 26)
        elif yf < 0.70:
            # Frost-covered sunlit pine hills & bright snow slopes
            snow = min(255, lum * 1.28 + 52)
            return snow * 0.92, snow * 0.97, min(255, snow * 1.06)
        else:
            # Snow-dusted cobble & pale winter road
            road = lum * 1.15 + 38
            return road * 0.94, road * 0.96, min(255, road * 1.03)

    # Province VII: Redstone Canyon Bastion (dramatic sunlit terracotta mesas & bright sky)
    def redstone_canyon(r, g, b, xf, yf):
        lum = r * 0.32 + g * 0.5 + b * 0.18
        if yf < 0.40:
            return min(255, r * 1.06 + 18), min(255, g * 0.98 + 10), min(255, b * 1.04 + 12)
        elif yf < 0.70:
            return min(255, lum * 1.38 + 38), min(255, lum * 0.74 + 12), lum * 0.50 + 6
        else:
            return min(255, r * 1.20 + 22), g * 0.82 + 6, b * 0.68

    # Province VIII: Imperial Crown Valley (radiant golden-hour sunlit royal emerald & warm gold sky)
    def imperial_crown(r, g, b, xf, yf):
        if yf < 0.44:
            sun_glow = max(0.0, 1.0 - math.hypot(xf - 0.65, yf - 0.22) * 1.4)
            return min(255, r * 1.16 + 24 + sun_glow * 45), min(255, g * 1.04 + 14 + sun_glow * 30), b * 0.88 + 6
        elif yf < 0.72:
            return min(255, r * 1.12 + 12), min(255, g * 1.08 + 8), b * 0.82
        else:
            return min(255, r * 1.14 + 14), min(255, g * 1.04 + 8), b * 0.84

    make_variant("bg_autumn_ford.png", autumn_ford)
    make_variant("bg_frostpeak.png", frostpeak)
    make_variant("bg_redstone_canyon.png", redstone_canyon)
    make_variant("bg_imperial_crown.png", imperial_crown)


if __name__ == "__main__":
    generate_four_new_provinces()
