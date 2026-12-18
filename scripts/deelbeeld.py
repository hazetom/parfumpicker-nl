#!/usr/bin/env python
"""Deelafbeelding (1200x630) maken: src/assets/img/deel.jpg.

Warme hero-foto als achtergrond, onderin donkerder, logo en kop erop.
Vereist dat scripts/fotos.py de foto al gemaakt heeft. Voor de letter wordt
Geist (woff2 uit src/assets/fonts) eenmalig naar ttf omgezet met fontTools.
"""
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FOTO = ROOT / "src" / "assets" / "foto" / "cadeau-pakjes-1600.jpg"
UIT = ROOT / "src" / "assets" / "img" / "deel.jpg"
FONTS = ROOT / "src" / "assets" / "fonts"
W, H = 1200, 630
TEAL = (2, 95, 97)
WIT = (253, 252, 251)
KOP = "Vind in één minuut het perfecte parfum."


def lettertype(naam, grootte):
    from fontTools.ttLib import TTFont
    ttf = Path(tempfile.gettempdir()) / f"{naam}.ttf"
    if not ttf.exists():
        f = TTFont(FONTS / f"{naam}.woff2")
        f.flavor = None
        f.save(ttf)
    return ImageFont.truetype(str(ttf), grootte)


def logo(maat):
    """Het logo uit logo.svg, met Pillow getekend (64x64 viewBox, 4x supersampling)."""
    s = 4 * maat / 64
    im = Image.new("RGBA", (round(64 * s), round(64 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([2 * s, 2 * s, 62 * s, 62 * s], radius=18 * s, fill=TEAL)
    d.text((15 * s, 41 * s), "PP", font=lettertype("Geist-Black", round(26 * s)), fill=WIT, anchor="ls")
    for pts, w, a in (([(46, 14), (49, 15.5), (49.5, 19), (49, 21)], 2.4, 217),
                      ([(51, 12), (55, 14), (56, 18), (55, 21.5)], 2.2, 140)):
        d.line([(x * s, y * s) for x, y in pts], fill=WIT + (a,), width=round(w * s), joint="curve")
    d.ellipse([47 * s, 8 * s, 51 * s, 12 * s], fill=WIT)
    return im.resize((maat, maat), Image.LANCZOS)


def main():
    foto = Image.open(FOTO).convert("RGB")
    schaal = max(W / foto.width, H / foto.height)
    foto = foto.resize((round(foto.width * schaal), round(foto.height * schaal)), Image.LANCZOS)
    x, y = (foto.width - W) // 2, (foto.height - H) // 2
    bg = foto.crop((x, y, x + W, y + H)).convert("RGBA")

    # donkerder onderin: verloop van 35% tot onderkant
    verloop = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = verloop.load()
    start = int(H * 0.22)
    for j in range(start, H):
        t = (j - start) / (H - start)
        a = round(235 * t ** 1.0)
        for i in range(W):
            px[i, j] = (24, 14, 8, a)
    bg = Image.alpha_composite(bg, verloop)

    pad = 64
    l = logo(88)
    bg.alpha_composite(l, (pad, pad))

    d = ImageDraw.Draw(bg)
    font = lettertype("Geist-SemiBold", 66)
    regels = ["Vind in één minuut", "het perfecte parfum."]
    y0 = H - pad - len(regels) * 80
    for n, r in enumerate(regels):
        d.text((pad, y0 + n * 80), r, font=font, fill=WIT)

    UIT.parent.mkdir(parents=True, exist_ok=True)
    for q in (88, 82, 76, 70, 64):
        bg.convert("RGB").save(UIT, "JPEG", quality=q, optimize=True, progressive=True)
        if UIT.stat().st_size < 190_000:
            break
    print("deelbeeld", UIT, UIT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
