"""Maakt de filmpagina (HTML) voor één formaat uit de uitgerekende tijdlijn. De vorm staat in web/, de inhoud komt uit het script."""
import json, re, pathlib

HIER = pathlib.Path(__file__).resolve().parent
VIDEO = HIER.parent
REPO = VIDEO.parent
ICONEN = HIER / "web" / "iconen"


def _icoon(naam):
    s = (ICONEN / f"{naam}.svg").read_text(encoding="utf-8")
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r'class="[^"]*"', "", s)
    return re.sub(r"\s+", " ", s).strip()


def logo_svg():
    """het echte logo van de site, met ids op het blok en de golfjes zodat kern.js ze kan laten verschijnen"""
    logo = (REPO / "src/assets/img/logo.svg").read_text(encoding="utf-8").strip()
    delen = re.findall(r"<(?:path|circle)[^>]*/>", logo)
    assert len(delen) == 6, "logo.svg heeft een andere vorm gekregen; pas pagina.logo_svg aan"
    return ('<svg class="logo" viewBox="0 -11 75 75" width="63" height="63" aria-hidden="true">'
            f'<g id="mblok">{delen[0]}{delen[1]}</g>'
            + "".join(re.sub(r"^<(path|circle)", rf'<\1 id="{i}"', d) for i, d in zip(("mg0", "mg1", "mp0", "mp1"), delen[2:]))
            + "</svg>")


def bouw(scenes, eind, woorden, ondertitels, formaat):
    iconen = {"signal", "wifi", "battery-full", "gift", "spray-can", "heart", "feather", "calendar-days", "wallet", "check"}
    for sc in scenes:
        for f in sc.get("fases", []):
            iconen |= {n["icoon"] for n in f["noten"] if n["icoon"]}
    film = {
        "formaat": formaat, "eind": eind, "scenes": scenes, "woorden": woorden, "ondertitels": ondertitels,
        "namen": json.loads((VIDEO / "film2/namen.json").read_text(encoding="utf-8")),
        "tikken": json.loads((VIDEO / "film2/tikken.json").read_text(encoding="utf-8")),
        "logo": logo_svg(), "iconen": {n: _icoon(n) for n in sorted(iconen)},
    }
    data = json.dumps(film, ensure_ascii=False).replace("</", "<\\/")
    return f"""<!doctype html><html lang="nl"><head><meta charset="utf-8">
<link rel="stylesheet" href="/web/film.css"></head><body>
<div id="achter"></div>
<div id="lagen"></div>
<div id="vast"></div>
<p id="ot"></p>
<div id="flits"></div>
<div id="korrel"></div>
<script>window.FILM = {data};</script>
<script src="/web/kern.js"></script>
<script src="/web/scenes.js"></script>
<script>KERN.start(); zet(0);</script>
</body></html>"""
