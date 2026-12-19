#!/usr/bin/env python
"""Het logo van ParfumPicker, vastgesteld op 19 december 2026 (variant 4A, "spuitmond" met gouden golfjes).

Een inktblauw blok met drie ronde hoeken en een strakke hoek rechtsboven. Daarin PP in Plus Jakarta
Sans ExtraBold (wit). Rechtsboven, net buiten het blok, twee gouden golfjes met twee puntjes: de spray.
Alle maten staan hieronder op een raster van 64 bij 64 (het blok). Dit script tekent alle bestanden
opnieuw; pas het logo dus hier aan en niet in de losse bestanden.

Nodig: fonttools, brotli, uharfbuzz, cairosvg en Pillow (pip install fonttools brotli uharfbuzz cairosvg pillow).

Uitvoer (src/assets/img/):
  logo.svg                          beeldmerk, voor de kop van de site
  logo/logo-icoon.svg / -donker     beeldmerk, licht en voor op een donkere achtergrond
  logo/logo-woordmerk.svg / -donker beeldmerk met de naam ernaast (letters als vormen, geen lettertype nodig)
  logo/*.png                        dezelfde bestanden als afbeelding (transparant), voor social, mail en drukwerk
  logo/favicon.svg                  favicon, schakelt mee met een donkere browser
  logo/favicon.ico                  favicon 16, 32 en 48 pixels (build.py zet hem ook in de root)
  logo/apple-touch-icon.png         180x180, voor een iPhone-beginscherm (build.py zet hem ook in de root)
  logo/icon-192.png, icon-512.png   app-iconen voor het manifest
  logo/icon-maskable-512.png        app-icoon met veilige rand voor Android
  logo/app-icoon.svg                de bron van de app-iconen: het hele vlak inktblauw, golfjes binnen het blok
  logo/site.webmanifest
"""
import io
import json
import math
from pathlib import Path

import cairosvg
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "src" / "assets" / "img"
UIT = IMG / "logo"

INK, WIT, CREAM = "#1B2340", "#FFFFFF", "#FCFAF6"
GOUD, GOUD_LICHT = "#A06B1C", "#D9AE5B"     # golfjes op licht, golfjes op donker

# ---------- maten (raster 64 x 64 = het blok) ----------
BLOK = "M18 0H60A4 4 0 0 1 64 4V46A18 18 0 0 1 46 64H18A18 18 0 0 1 0 46V18A18 18 0 0 1 18 0Z"
CAP = 24            # kapitaalhoogte van de P's
TUSSEN = 2.6        # ruimte tussen de twee P's
GOLF_MIDDEN = (61, 3)
GOLF_STRALEN = (7.5, 13)
GOLF_VAN, GOLF_TOT = -92, 2      # graden, 0 = rechts, met de klok mee
GOLF_DIKTE = 1.7
PUNTJES = ((13, -113), (13, 23)) # (straal, hoek)
PUNTJE_R = 1.05
VAK = (0, -11, 75, 75)            # viewBox van het beeldmerk: blok plus golfjes

# ---------- lettertype ----------
_var = TTFont(ROOT / "src" / "assets" / "fonts" / "PlusJakartaSans-var.woff2")
JAKARTA = instantiateVariableFont(_var, {"wght": 800})
JAKARTA.flavor = None
_buf = io.BytesIO(); JAKARTA.save(_buf); JAKARTA_BYTES = _buf.getvalue()
GLYPHS = JAKARTA.getGlyphSet()
EM = JAKARTA["head"].unitsPerEm


def glyph_pad(naam, x, y, schaal):
    """Contour van een glyph als SVG-pad, met de oorsprong (basislijn) op (x, y)."""
    pen = SVGPathPen(GLYPHS, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    GLYPHS[naam].draw(TransformPen(pen, (schaal, 0, 0, -schaal, x, y)))
    return pen.getCommands()


def pp_pad():
    p = JAKARTA.getBestCmap()[ord("P")]
    s = CAP / 745                        # 745 = kapitaalhoogte van Jakarta in font-eenheden
    links, breed = 66 * s, 550 * s       # linkerkant en breedte van de P-vorm
    x1 = 32 - (2 * breed + TUSSEN) / 2 - links
    basis = 32 + CAP / 2
    return glyph_pad(p, x1, basis, s) + glyph_pad(p, x1 + breed + TUSSEN, basis, s)


def golfjes(kleur):
    cx, cy = GOLF_MIDDEN
    pt = lambda r, a: (cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
    uit = ""
    for r in GOLF_STRALEN:
        (x0, y0), (x1, y1) = pt(r, GOLF_VAN), pt(r, GOLF_TOT)
        uit += (f'<path d="M{x0:.2f} {y0:.2f}A{r} {r} 0 0 1 {x1:.2f} {y1:.2f}" fill="none" stroke="{kleur}" '
                f'stroke-width="{GOLF_DIKTE}" stroke-linecap="round"/>')
    for r, a in PUNTJES:
        x, y = pt(r, a)
        uit += f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{PUNTJE_R}" fill="{kleur}"/>'
    return uit


def beeldmerk(donker=False):
    blok, letters, golf = (CREAM, INK, GOUD_LICHT) if donker else (INK, WIT, GOUD)
    return f'<path d="{BLOK}" fill="{blok}"/><path d="{pp_pad()}" fill="{letters}"/>' + golfjes(golf)


def svg(vb, binnen, label="ParfumPicker"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(f"{v:g}" for v in vb)}" '
            f'role="img" aria-label="{label}">{binnen}</svg>\n')


def woordmerk(donker=False):
    """Beeldmerk met 'ParfumPicker' ernaast, zoals in de kop van de site (letterafstand -0,02 em)."""
    grootte = 35.8                      # kapitaalhoogte 26,7: ruim 0,4 keer het blok
    s = grootte / EM
    x0, basis = 88, 32 + 745 * s / 2    # de naam staat midden naast het blok
    buf = hb.Buffer(); buf.add_str("ParfumPicker"); buf.guess_segment_properties()
    font = hb.Font(hb.Face(hb.Blob(JAKARTA_BYTES)))
    hb.shape(font, buf, {"kern": True, "liga": True})
    namen = JAKARTA.getGlyphOrder()
    x, pad = x0, ""
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pad += glyph_pad(namen[info.codepoint], x + pos.x_offset * s, basis, s)
        x += pos.x_advance * s - 0.02 * grootte
    breedte = x + 0.02 * grootte
    kleur = CREAM if donker else INK
    vb = (0, VAK[1], math.ceil(breedte), VAK[3])
    return svg(vb, beeldmerk(donker) + f'<path d="{pad}" fill="{kleur}"/>'), vb


def app_icoon(veilig=1.0):
    """Vierkant app-icoon: het hele vlak inktblauw (telefoons ronden zelf af), golfjes binnen het vlak.
    veilig < 1 verkleint de inhoud rond het midden (Android maskeert soms tot een cirkel)."""
    cap, tussen = 21, 2.4
    s = cap / 745
    breed = 550 * s
    p = JAKARTA.getBestCmap()[ord("P")]
    x1, basis = 32 - (2 * breed + tussen) / 2 - 2.6, 32 + cap / 2 + 3.6
    letters = glyph_pad(p, x1 - 66 * s, basis, s) + glyph_pad(p, x1 + breed + tussen - 66 * s, basis, s)
    cx, cy = 47, 17
    pt = lambda r, a: (cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
    golf = ""
    for r in (6.4, 10.8):
        (a0, b0), (a1, b1) = pt(r, -82), pt(r, 8)
        golf += f'<path d="M{a0:.2f} {b0:.2f}A{r} {r} 0 0 1 {a1:.2f} {b1:.2f}" fill="none" stroke="{GOUD_LICHT}" stroke-width="1.8" stroke-linecap="round"/>'
    for r, a in ((10.8, -102), (10.8, 28)):
        x, y = pt(r, a); golf += f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.1" fill="{GOUD_LICHT}"/>'
    t = f"translate(32 32) scale({veilig}) translate(-32 -32)"
    return svg((0, 0, 64, 64), f'<rect width="64" height="64" fill="{INK}"/><g transform="{t}"><path d="{letters}" fill="{WIT}"/>{golf}</g>')


def png(svg_tekst, pad, breedte=None, hoogte=None):
    cairosvg.svg2png(bytestring=svg_tekst.encode(), write_to=str(pad), output_width=breedte, output_height=hoogte)


def main():
    UIT.mkdir(parents=True, exist_ok=True)
    licht, donker = svg(VAK, beeldmerk()), svg(VAK, beeldmerk(True))
    (IMG / "logo.svg").write_text(licht, encoding="utf-8")
    (UIT / "logo-icoon.svg").write_text(licht, encoding="utf-8")
    (UIT / "logo-icoon-donker.svg").write_text(donker, encoding="utf-8")
    wm, vb = woordmerk(); wmd, _ = woordmerk(True)
    (UIT / "logo-woordmerk.svg").write_text(wm, encoding="utf-8")
    (UIT / "logo-woordmerk-donker.svg").write_text(wmd, encoding="utf-8")

    png(licht, UIT / "logo-icoon-1024.png", 1024, 1024)
    png(donker, UIT / "logo-icoon-donker-1024.png", 1024, 1024)
    png(wm, UIT / "logo-woordmerk-2400.png", 2400)
    png(wmd, UIT / "logo-woordmerk-donker-2400.png", 2400)

    # favicon: het beeldmerk, in een donkere browser de lichte variant
    fav = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(f"{v:g}" for v in VAK)}">'
           '<style>.b{fill:%s}.l{fill:%s}.g{stroke:%s}.p{fill:%s}'
           '@media (prefers-color-scheme:dark){.b{fill:%s}.l{fill:%s}.g{stroke:%s}.p{fill:%s}}</style>'
           % (INK, WIT, GOUD, GOUD, CREAM, INK, GOUD_LICHT, GOUD_LICHT)
           + beeldmerk().replace(f'fill="{INK}"', 'class="b"', 1).replace(f'fill="{WIT}"', 'class="l"', 1)
           .replace(f'stroke="{GOUD}"', 'class="g"').replace(f'fill="{GOUD}"', 'class="p"') + "</svg>\n")
    (UIT / "favicon.svg").write_text(fav, encoding="utf-8")
    lagen = []
    for maat in (16, 32, 48):
        b = io.BytesIO(); cairosvg.svg2png(bytestring=licht.encode(), write_to=b, output_width=maat, output_height=maat)
        lagen.append(Image.open(io.BytesIO(b.getvalue())).convert("RGBA"))
    lagen[-1].save(UIT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=lagen[:-1])

    app = app_icoon()
    (UIT / "app-icoon.svg").write_text(app, encoding="utf-8")
    png(app, UIT / "apple-touch-icon.png", 180, 180)
    png(app, UIT / "icon-192.png", 192, 192)
    png(app, UIT / "icon-512.png", 512, 512)
    png(app_icoon(0.72), UIT / "icon-maskable-512.png", 512, 512)
    manifest = {
        "name": "ParfumPicker", "short_name": "ParfumPicker", "lang": "nl", "start_url": "/", "display": "browser",
        "background_color": CREAM, "theme_color": INK,
        "icons": [
            {"src": "/assets/img/logo/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "/assets/img/logo/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "/assets/img/logo/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    (UIT / "site.webmanifest").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("logo geschreven naar", UIT.relative_to(ROOT), "en", (IMG / "logo.svg").relative_to(ROOT), "| woordmerk", vb)


if __name__ == "__main__":
    main()
