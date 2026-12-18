#!/usr/bin/env python
"""Deelafbeelding (1200x630) maken: src/assets/img/deel.jpg.

Links een rustig papiervlak met logo, kop en de naam van de site, rechts een foto
(hand-flesje, uit scripts/fotos.py). De kop staat in Libre Caslon Display, zoals op
de site zelf; de lettertypes komen uit src/assets/fonts (woff2, eenmalig naar ttf
omgezet met fontTools in de tijdelijke map).
"""
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FOTO = ROOT / "src" / "assets" / "foto" / "hand-flesje-1600.jpg"
UIT = ROOT / "src" / "assets" / "img" / "deel.jpg"
FONTS = ROOT / "src" / "assets" / "fonts"
W, H = 1200, 630
PAPIER = (250, 246, 240)
INKT = (36, 27, 22)
INKT2 = (91, 78, 69)
TEAL = (2, 95, 97)
WIT = (253, 252, 251)
VLAK = 660  # breedte van het papiervlak
KOP = ["Vind in één minuut", "het perfecte", "parfum."]


def lettertype(bestand, grootte):
    from fontTools.ttLib import TTFont
    ttf = Path(tempfile.gettempdir()) / f"pp-{bestand}.ttf"
    if not ttf.exists():
        f = TTFont(FONTS / f"{bestand}.woff2")
        f.flavor = None
        f.save(ttf)
    return ImageFont.truetype(str(ttf), grootte)


def logo(maat):
    """Het logo uit logo.svg, met Pillow getekend (64x64 viewBox, 4x supersampling)."""
    s = 4 * maat / 64
    im = Image.new("RGBA", (round(64 * s), round(64 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([2 * s, 2 * s, 62 * s, 62 * s], radius=18 * s, fill=TEAL)
    d.text((15 * s, 41 * s), "PP", font=lettertype("LibreCaslonText-Bold", round(25 * s)), fill=WIT, anchor="ls")
    for pts, w, a in (([(46, 14), (49, 15.5), (49.5, 19), (49, 21)], 2.4, 217),
                      ([(51, 12), (55, 14), (56, 18), (55, 21.5)], 2.2, 140)):
        d.line([(x * s, y * s) for x, y in pts], fill=WIT + (a,), width=round(w * s), joint="curve")
    d.ellipse([47 * s, 8 * s, 51 * s, 12 * s], fill=WIT)
    return im.resize((maat, maat), Image.LANCZOS)


def main():
    bg = Image.new("RGB", (W, H), PAPIER)

    # foto rechts: op breedte schalen, bijsnijden rond fles en hand
    br = W - VLAK
    foto = Image.open(FOTO).convert("RGB")
    schaal = max(br / foto.width, H / foto.height)
    foto = foto.resize((round(foto.width * schaal), round(foto.height * schaal)), Image.LANCZOS)
    y = round((foto.height - H) * 0.22)
    bg.paste(foto.crop(((foto.width - br) // 2, y, (foto.width - br) // 2 + br, y + H)), (VLAK, 0))

    pad = 72
    bg = bg.convert("RGBA")
    bg.alpha_composite(logo(56), (pad, pad))
    d = ImageDraw.Draw(bg)
    d.text((pad + 56 + 16, pad + 28), "ParfumPicker", font=lettertype("LibreCaslonText-Regular", 30), fill=INKT, anchor="lm")

    font = lettertype("LibreCaslonDisplay-Regular", 76)
    y0 = 210
    for n, r in enumerate(KOP):
        d.text((pad, y0 + n * 88), r, font=font, fill=INKT)
    d.text((pad, H - pad), "Zes vragen, één parfum dat past.", font=lettertype("LibreCaslonText-Regular", 28), fill=INKT2, anchor="ls")

    UIT.parent.mkdir(parents=True, exist_ok=True)
    for q in (88, 82, 76, 70, 64):
        bg.convert("RGB").save(UIT, "JPEG", quality=q, optimize=True, progressive=True)
        if UIT.stat().st_size < 190_000:
            break
    print("deelbeeld", UIT, UIT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
