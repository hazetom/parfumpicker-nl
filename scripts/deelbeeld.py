#!/usr/bin/env python
"""Deelafbeelding (1200x630) maken: src/assets/img/deel.jpg.

Links een crème vlak met logo, kop en de naam van de site, rechts een foto
(hand-flesje, uit scripts/fotos.py). Huisstijl F: de kop in Instrument Serif met
"één minuut" cursief in goud, de rest in Plus Jakarta Sans. De lettertypes komen uit
src/assets/fonts (woff2, eenmalig naar ttf omgezet met fontTools in de tijdelijke map).
Het logo komt uit src/assets/img/logo/logo-icoon-1024.png (zie scripts/logo.py).
"""
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FOTO = ROOT / "src" / "assets" / "foto" / "hand-flesje-1600.jpg"
UIT = ROOT / "src" / "assets" / "img" / "deel.jpg"
FONTS = ROOT / "src" / "assets" / "fonts"
W, H = 1200, 630
CREAM = (252, 250, 246)   # --cream
INK = (27, 35, 64)        # --ink
INK_MUTED = (86, 91, 112) # --ink-muted
GOLD = (160, 107, 28)     # --gold
LOGO = ROOT / "src" / "assets" / "img" / "logo" / "logo-icoon-1024.png"
VLAK = 660  # breedte van het papiervlak
# per regel: stukken (tekst, cursief)
KOP = [[("Vind in ", False), ("één minuut", True)], [("het perfecte", False)], [("parfum.", False)]]


def lettertype(bestand, grootte, gewicht=None):
    from fontTools.ttLib import TTFont
    ttf = Path(tempfile.gettempdir()) / f"pp-f-{bestand}.ttf"
    if not ttf.exists():
        f = TTFont(FONTS / f"{bestand}.woff2")
        f.flavor = None
        f.save(ttf)
    font = ImageFont.truetype(str(ttf), grootte)
    if gewicht:  # variabel lettertype (Plus Jakarta Sans): het gewicht kiezen
        font.set_variation_by_axes([gewicht])
    return font


def logo(blok):
    """Het logo (blok plus golfjes, 75 x 75 op een raster waarin het blok 64 is), zo groot dat het blok `blok` pixels is."""
    maat = round(blok * 75 / 64)
    return Image.open(LOGO).convert("RGBA").resize((maat, maat), Image.LANCZOS)


def main():
    bg = Image.new("RGB", (W, H), CREAM)

    # foto rechts: op breedte schalen, bijsnijden rond fles en hand
    br = W - VLAK
    foto = Image.open(FOTO).convert("RGB")
    schaal = max(br / foto.width, H / foto.height)
    foto = foto.resize((round(foto.width * schaal), round(foto.height * schaal)), Image.LANCZOS)
    y = round((foto.height - H) * 0.22)
    bg.paste(foto.crop(((foto.width - br) // 2, y, (foto.width - br) // 2 + br, y + H)), (VLAK, 0))

    pad = 72
    bg = bg.convert("RGBA")
    bg.alpha_composite(logo(56), (pad, pad - round(11 * 56 / 64)))   # het blok begint op (pad, pad)
    d = ImageDraw.Draw(bg)
    d.text((pad + 56 + 26, pad + 28), "ParfumPicker", font=lettertype("PlusJakartaSans-var", 30, 800), fill=INK, anchor="lm")

    recht = lettertype("InstrumentSerif-Regular", 78)
    schuin = lettertype("InstrumentSerif-Italic", 78)
    y0 = 214
    for n, regel in enumerate(KOP):
        x = pad
        for tekst, cursief in regel:
            f = schuin if cursief else recht
            d.text((x, y0 + n * 84), tekst, font=f, fill=GOLD if cursief else INK)
            x += d.textlength(tekst, font=f)
    d.text((pad, H - pad), "Zes vragen, één parfum dat past.", font=lettertype("PlusJakartaSans-var", 27, 500), fill=INK_MUTED, anchor="ls")

    UIT.parent.mkdir(parents=True, exist_ok=True)
    for q in (88, 82, 76, 70, 64):
        bg.convert("RGB").save(UIT, "JPEG", quality=q, optimize=True, progressive=True)
        if UIT.stat().st_size < 190_000:
            break
    print("deelbeeld", UIT, UIT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
