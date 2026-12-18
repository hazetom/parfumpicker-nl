#!/usr/bin/env python
"""Sfeerfoto's van Unsplash downloaden en verwerken naar src/assets/foto/.

Gebruik:
    python scripts/fotos.py              # alleen wat nog ontbreekt
    python scripts/fotos.py --opnieuw    # alles opnieuw maken
    python scripts/fotos.py --deelbeeld  # ook src/assets/img/deel.jpg maken

Per foto: breedtes 480, 960 en 1600 (niet groter dan het origineel), elk als
avif, webp en jpg. Schrijft ook data/fotos.json (bron, maker, licentie, datum).
Het deelbeeld zit in scripts/deelbeeld.py (wordt hier aangeroepen met --deelbeeld).
"""
import argparse
import io
import json
import sys
import tempfile
import urllib.request
from pathlib import Path

from PIL import Image, ImageEnhance

try:
    import pillow_avif  # noqa: F401  (registreert avif in Pillow)
except ImportError:
    sys.exit("pip install pillow-avif-plugin")

ROOT = Path(__file__).resolve().parent.parent
UIT = ROOT / "src" / "assets" / "foto"
DATA = ROOT / "data" / "fotos.json"
CACHE = Path(tempfile.gettempdir()) / "parfumpicker-foto-origineel"
DATUM = "2026-12-18"
LICENTIE = "Unsplash-licentie"
LICENTIE_URL = "https://unsplash.com/license"

BREEDTES = [480, 960, 1600]

# Eén vaste kleurbehandeling voor alle foto's: iets warmer, iets minder
# verzadigd, licht contrast.
WARMTE = (1.03, 1.0, 0.96)   # factoren op R, G, B
VERZADIGING = 0.90
CONTRAST = 1.04

# Kwaliteit per formaat (avif is de zwaarste knop: 960 breed hero rond 80 KB)
KWALITEIT = {"avif": 45, "webp": 74, "jpg": 78}
AVIF_SPEED = 6

# (code, slug, thema, maker, beschrijving)
# thema: hero, fris, bloemig, warm, houtig, moment, seizoen, artikel, lijstje, overons
# De codes verwijzen naar prototypes/ronde3-gedeeld/fotos.json (url en pagina).
# Makers zijn van de Unsplash-pagina's gehaald (de pagina's zelf geven curl een
# bot-controle terug).
KEUZE = [
    ("c1", "cadeau-pakjes", "hero", "Cemrecan Yurtman", "Twee cadeaus in bruin papier met rood lint op een houten tafel"),
    ("c4", "cadeau-zonlicht", "hero", "Liana S", "Een hand houdt een klein bruin pakje in warm zonlicht"),
    ("m4", "winter-koffie-trui", "hero", "Alehandra", "Handen in een roze trui om een kop koffie"),
    ("f1", "fris-citrus", "fris", "Odiseo Castrejon", "Doorgesneden citrusvruchten op een houten plank"),
    ("f5", "fris-sinaasappels", "fris", "Yann Khatchadourian", "Schaal met sinaasappels en citroenen op donker hout"),
    ("b6", "bloemig-rozen", "bloemig", "Heather Newsom", "Perzikkleurige rozen in zacht licht"),
    ("b8", "bloemig-twee-rozen", "bloemig", "Han Chenxu", "Twee rozen in een wit vaasje"),
    ("a3", "warm-kaneel", "warm", "Asli Dokuzeylul", "Kaneel, kruidnagel en gedroogde bloemen"),
    ("a5", "warm-vanille", "warm", "sidath vimukthi", "Een bundel vanillestokjes op hout"),
    ("h2", "hout-rook", "houtig", "Taylor Flowe", "Blauwe rook boven verkoolde houtblokken"),
    ("h1", "hout-vuur", "houtig", "Miles Smith", "Vuur op een ruw houtblok met rook"),
    ("m9", "avond-tafel-twee", "moment", "Max Griss", "Donkere tafel voor twee met wijn en kaarslicht"),
    ("m16", "winter-bevroren-raam", "seizoen", "Stockholm Paris Studio", "Bevroren raam met een lamp en sneeuwbos erachter"),
    ("m2", "herfst-raam", "seizoen", "Kristīne Kozaka", "Raam met herfstkleuren, een kaars en een deken"),
    ("m14", "zomer-schaduw", "seizoen", "Saad Ahmad", "Schaduw van een plant op een gordijn in de zomerzon"),
    ("m15", "zomer-oranje-gordijn", "seizoen", "Harrman Singh", "Zon op een oranje gordijn"),
    ("c6", "cadeau-openen", "artikel", "Teddy Bae", "Een cadeau openen op een houten tafel, van boven gezien"),
    ("p9", "hand-flesje", "artikel", "Content Pixie", "Een hand houdt een eenvoudige rechthoekige glazen fles"),
    ("p28", "hand-glas", "artikel", "Madeline Liu", "Een hand reikt naar glazen cilinders met lange schaduwen"),
    ("m7", "bureau-koffie", "artikel", "Todd Jiang", "Bureau met toetsenbord en koffie in zonlicht"),
    ("c10", "cadeau-doos-touw", "artikel", "Raymond Petrik", "Doos met touw en groen op hout"),
    ("m11", "avond-kaarsen", "lijstje", "Katie Puzatova", "Donkerrode bloemen en hoge kaarsen"),
    ("c3", "cadeau-inpakken", "lijstje", "Illia Bondar", "Handen pakken cadeaus in bruin papier met rood lint in"),
    ("p29", "amber-glas", "lijstje", "Gaana Srinivas", "Amberkleurig glas met licht en schaduw"),
    ("m8", "avond-bureaulamp", "overons", "Leylâ", "Bureaulamp, boek en kop in het schemerlicht"),
]

BRON = ROOT / "prototypes" / "ronde3-gedeeld" / "fotos.json"


def kleur(im):
    im = im.convert("RGB")
    r, g, b = im.split()
    r = r.point(lambda v: min(255, round(v * WARMTE[0])))
    g = g.point(lambda v: min(255, round(v * WARMTE[1])))
    b = b.point(lambda v: min(255, round(v * WARMTE[2])))
    im = Image.merge("RGB", (r, g, b))
    im = ImageEnhance.Color(im).enhance(VERZADIGING)
    im = ImageEnhance.Contrast(im).enhance(CONTRAST)
    return im


def download(url, pad):
    if pad.exists():
        return pad.read_bytes()
    req = urllib.request.Request(
        url + "?w=2000&q=85&fm=jpg",
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0 Safari/537.36"},
    )
    data = urllib.request.urlopen(req, timeout=60).read()
    pad.write_bytes(data)
    return data


def opslaan(im, pad, ext):
    if ext == "avif":
        im.save(pad, "AVIF", quality=KWALITEIT["avif"], speed=AVIF_SPEED)
    elif ext == "webp":
        im.save(pad, "WEBP", quality=KWALITEIT["webp"], method=6)
    else:
        im.save(pad, "JPEG", quality=KWALITEIT["jpg"], optimize=True, progressive=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--opnieuw", action="store_true", help="bestaande bestanden overschrijven")
    ap.add_argument("--deelbeeld", action="store_true", help="ook het deelbeeld maken")
    args = ap.parse_args()

    bron = {f["code"]: f for f in json.load(open(BRON, encoding="utf8"))["fotos"]}
    UIT.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    DATA.parent.mkdir(parents=True, exist_ok=True)

    oud = {}
    if DATA.exists():
        oud = {f["slug"]: f for f in json.load(open(DATA, encoding="utf8"))["fotos"]}

    uitvoer = []
    for code, slug, thema, maker, beschrijving in KEUZE:
        b = bron[code]
        doelen = {(w, e): UIT / f"{slug}-{w}.{e}" for w in BREEDTES for e in KWALITEIT}
        klaar = all(p.exists() for p in doelen.values()) and slug in oud
        if klaar and not args.opnieuw:
            uitvoer.append(oud[slug])
            print("overgeslagen", slug)
            continue

        im = Image.open(io.BytesIO(download(b["url"], CACHE / f"{code}.jpg")))
        im.load()
        im = kleur(im)  # exif valt weg: we bewaren niets van het origineel
        breedtes, hoogte960 = [], None
        for w in BREEDTES:
            if w > im.width and w != BREEDTES[0]:
                continue
            h = round(im.height * w / im.width)
            klein = im.resize((w, h), Image.LANCZOS) if w < im.width else im.copy()
            if hoogte960 is None or w == 960:
                hoogte960 = round(im.height * 960 / im.width)
            for e in KWALITEIT:
                p = doelen[(w, e)]
                if p.exists() and not args.opnieuw:
                    continue
                opslaan(klein, p, e)
            breedtes.append(w)
        # bestanden van breedtes die niet gemaakt zijn bestaan niet; ruim niets op
        uitvoer.append({
            "slug": slug,
            "code": code,
            "thema": thema,
            "beschrijving": beschrijving,
            "breedtes": breedtes,
            "breedte_origineel": im.width,
            "hoogte_op_960": hoogte960,
            "beeldverhouding": round(im.width / im.height, 4),
            "bron": b["pagina"],
            "maker": maker,
            "licentie": LICENTIE,
            "licentie_url": LICENTIE_URL,
            "gedownload": DATUM,
        })
        print("gemaakt", slug, breedtes)

    json.dump(
        {"uitleg": "Gemaakt door scripts/fotos.py. Alle foto's: Unsplash-licentie.",
         "licentie": LICENTIE_URL, "fotos": uitvoer},
        open(DATA, "w", encoding="utf8"), ensure_ascii=False, indent=1,
    )

    if args.deelbeeld:
        import deelbeeld
        deelbeeld.main()


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    main()
