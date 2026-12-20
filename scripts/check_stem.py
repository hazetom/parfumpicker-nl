#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Zoekt zinnen die naar AI klinken in gidsen, lijstjes en geurverhalen.

Gebruik:
    python scripts/check_stem.py                 alles in inhoud/ en data/verhalen.jsonl
    python scripts/check_stem.py pad/naar.md     alleen deze bestanden
    python scripts/check_stem.py --streng        ook de woordenlijst laat het script falen
    python scripts/check_stem.py --geen-woorden  alleen de meldingen, zonder woordenlijst
    python scripts/check_stem.py --geen-scherm   zonder de schermteksten (dist/ en src/assets/js/)

De patronen komen uit "Zinnen die naar AI klinken" in docs/stem.md. Het script
vangt maar een deel: ook zonder meldingen moet een tekst de hardop-toets halen.

Daarnaast toetst het de woorden uit docs/woordenlijst.md (WOORDENLIJST hieronder).
Die komen als waarschuwing: ze staan in de uitvoer, maar laten het script niet
falen, zodat de bouw groen blijft tot de taalslag ze heeft opgelost. Met --streng
tellen ze wel mee.

Zonder paden kijkt het ook naar de schermteksten: de zichtbare tekst van de gebouwde
HTML in dist/ (ook title, meta description, og-teksten, alt, aria-label en placeholder)
en de tekstletterlijken in src/assets/js/*.js, langs dezelfde patronen, de woordenlijst
en de verboden woorden uit docs/stem.md. Ook dat zijn waarschuwingen. Bouw eerst
(python build.py), anders kijkt het naar een oude dist/.

Exitcode 1 als er een melding is (of met --streng ook een waarschuwing).
Alleen standaardbibliotheek.
"""
import glob
import json
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (patroon, reden). Werkt op de tekst in kleine letters.
PATRONEN = [
    (r"\bhet goede nieuws\b", "aankondiging: 'het goede nieuws'"),
    (r"\bhet korte antwoord\b", "aankondiging: 'het korte antwoord'"),
    (r"(^|\n)\s*let op:", "aankondiging: 'let op:'"),
    (r"\bhaalt de druk\b|\bdruk weg\b", "Engels: 'haalt de druk weg'"),
    (r"\bgoede gok\b", "Engels: 'een goede gok'"),
    (r"\bin de goede zin\b", "Engels: 'in de goede zin'"),
    (r"\bmaakt (echt )?het verschil\b", "Engels: 'maakt het verschil'"),
    (r"\bals kompas\b", "beeld: 'als kompas'"),
    (r"\blange adem\b", "geur als persoon: 'lange adem'"),
    (r"\bdit is geen \w+(\s\w+)?, maar\b", "tegenstelling als trucje: 'dit is geen X, maar'"),
    (r"\bhij of zij\b|\bzij of hij\b|\bzijn of haar\b|\bhaar of zijn\b", "'hij of zij' / 'zijn of haar'"),
    (r"\bmusk\b", "Engels: 'musk' (muskus)"),
    (r"\bopoponax\b|\bambroxan\b|\baccords?\b|\bsillage\b", "vakwoord zonder uitleg"),
    (r"\bkleine moeite\b", "kop als slogan"),
    (r"\bnergens (zwaar|op|te veel)\b", "'nergens zwaar' (zeg: niet zwaar, nooit te veel)"),
    (r"\buit(\s\w+)? wil(t)? zien\b|\buit(\s\w+)? zien\b(?=[^.]*\bals\b)", "een geur laat je niet 'eruitzien'"),
    (r"\bman met (smaak|stijl)\b|\bactieve man\b|\bgraag gezien wordt\b|\bgezien (wil|mag) worden\b", "loze typering"),
    (r"\bdat je niet verwacht\b", "'dat je niet verwacht' (formule)"),
    (r"\btonka\b", "'tonka' (zeg tonkaboon)"),
    (r"—|–|[^\S\n]-\s", "gedachtestreepje"),
]

# Woorden die we volgens docs/woordenlijst.md niet gebruiken. (patroon, reden), op kleine letters.
# Een waarschuwing, geen melding: zie de uitleg bovenaan.
WOORDENLIJST = [
    # Opbouw in de tijd: een geur heeft geen boven en onder, hij verandert in de tijd.
    (r"\bonderin\b", "'onderin' (zeg: middennoten, basisnoten, wat blijft is ...)"),
    (r"\bbovenin\b", "'bovenin' (zeg: topnoten, het begint met ...)"),
    (r"\beronder\b", "'eronder' bij noten (zeg: middennoten, basisnoten)"),
    (r"\bin de (basis|top)\b|\bin het hart\b", "'in de basis / top / het hart' (zeg: topnoten, middennoten, basisnoten)"),
    (r"\bhartno(ot|ten)\b", "'hartnoten' (zeg: middennoten, keuze van Tom)"),
    (r"\bdry ?downs?\b|\bdroogt (\w+ )?op\b|\bopdrogen tot\b", "'dry down / droogt op tot' (zeg: aan het eind, na een uur)"),
    (r"\bontvouw\w*|\bevolue\w*|\bontwikkelt zich\b", "'ontvouwt / evolueert' (zeg: daarna wordt het ...)"),
    # Hoe lang en hoe ver.
    (r"\bprojectie\b|\bprojecteert\b|\bprojecteren\b", "vakwoord 'projectie' (zeg: je ruikt hem van een afstand)"),
    (r"\blongevity\b|\bhoudbaarheid\b|\buithoudingsvermogen\b", "'longevity / houdbaarheid' (zeg: hoe lang hij blijft)"),
    (r"\bgeurspoor\b|\bgeurwolk\b", "'geurspoor / geurwolk' (zeg: je ruikt hem als hij voorbijloopt)"),
    (r"\bbeast( ?mode)?\b|\bperformance\b|\bpresteert\b|\bperformer\b", "Engels jargon over sterkte (zeg wat je ruikt en hoe lang)"),
    # Geurfamilies en beschrijvingen.
    (r"\bhoutachtig\w*", "'houtachtig' (wij zeggen houtig)"),
    (r"\boriënta\w*|\boriental\b", "'oriëntaals' (zeg: warm, of amber als familienaam)"),
    (r"\bgourmand\w*", "'gourmand' (zeg: zoet, ruikt naar iets eetbaars)"),
    (r"\bchypre\b|\bfoug[eè]re\b", "vakwoord voor een familie (zeg wat je ruikt)"),
    (r"\baquatisch\w*", "'aquatisch' (zeg: fris, doet denken aan de zee)"),
    (r"\bmusky\b|\bmusk\w*achtig\w*|\bmuskusachtig\w*", "'musky / muskachtig' (zeg: muskus, of zacht en schoon)"),
    (r"\bpoederachtig\w*", "'poederachtig' (wij zeggen poederig)"),
    (r"\bclean\b", "Engels: 'clean' (zeg: schoon, naar zeep)"),
    (r"\b\w+akkoord(en)?\b|\bakkoord(en)? van\b", "vakwoord 'akkoord' (zeg wat je ruikt)"),
    (r"\b(noten|tonen|accenten|nuances|facetten) van\b", "'tonen van / noten van' (noem gewoon wat je ruikt)"),
    (r"\bgeurbeleving\b|\bgeurervaring\b|\bgeurpiramide\b", "winkelwoord (zeg het gewoon)"),
    # Winkel- en forumjargon.
    (r"\bjuice\b|\bsignature ?scent\b|\bblind ?buy\b|\bdupes?\b|\bcompliment\w*magneet\b", "Engels jargon (zie docs/woordenlijst.md)"),
]

# Mag een paar keer per tekst, niet vaker.
TELLERS = [
    (r"\bdiegene\b", 1, "'diegene' vaker dan één keer"),
    (r"\?\s+dan\b", 1, "vraag met meteen 'Dan ...' vaker dan één keer"),
]


# De verboden woorden uit docs/stem.md (hoofdstuk Verboden). Voor de schermteksten, als waarschuwing.
VERBODEN = [
    (r"\bveilige keuze\b|\biconisch\w*|\btijdloo[sz]\w*|\bpopulairste ter wereld\b|\bperfecte match\b|\bmust-?have\b"
     r"|\bultiem\w*|\bonweerstaanba\w*|\bverleidelijk mysterieus\b|\bcompositie\b|\bolfactie\w*|\bmatchscore\b",
     "verboden woord uit docs/stem.md"),
    (r"\bnog maar\b|\bvoor het te laat is\b", "schaarste of haast (docs/stem.md)"),
    (r"\bwizard\b(?!-)|\bquiz\b|\bvind een parfum\b|\bde gratis tool\b", "de keuzehulp heet overal 'de keuzehulp'"),
]


def tekst_van_md(pad):
    with open(pad, encoding="utf-8") as f:
        t = f.read()
    # kop tussen --- weg, links tot hun tekst
    t = re.sub(r"\A---\n.*?\n---\n", "", t, flags=re.S)
    t = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", t)
    return t


def zoek(naam, tekst, patronen):
    gevonden = []
    laag = tekst.lower()
    for patroon, reden in patronen:
        for m in re.finditer(patroon, laag):
            begin = max(0, m.start() - 30)
            fragment = tekst[begin:m.end() + 30].replace("\n", " ")
            gevonden.append(f"{naam}: {reden} ... {fragment.strip()} ...")
    return gevonden


def waarschuw(naam, tekst):
    return zoek(naam, tekst, WOORDENLIJST)


def controleer(naam, tekst):
    fouten = zoek(naam, tekst, PATRONEN)
    laag = tekst.lower()
    for patroon, max_aantal, reden in TELLERS:
        if not reden:
            continue
        n = len(re.findall(patroon, laag))
        if n > max_aantal:
            fouten.append(f"{naam}: {reden} ({n} keer)")
    return fouten


def controleer_verhalen(pad):
    """Geeft (meldingen, waarschuwingen) terug."""
    fouten = []
    woorden = []
    begins = Counter()
    with open(pad, encoding="utf-8") as f:
        for regel in f:
            if not regel.strip():
                continue
            r = json.loads(regel)
            for veld in ("zo_ruikt_het", "past_bij", "goed_om_te_weten"):
                t = r.get(veld) or ""
                fouten += controleer(f"verhaal {r['id']} ({veld})", t)
                woorden += waarschuw(f"verhaal {r['id']} ({veld})", t)
                if t:
                    begins[(veld, " ".join(t.lower().split()[:3]))] += 1
    # Een paar keer hetzelfde begin is normaal; pas bij meer dan een op de twintig is het een formule.
    grens = max(4, sum(1 for _ in open(pad, encoding="utf-8")) // 20)
    for (veld, begin), n in begins.items():
        if n > grens:
            fouten.append(f"verhalen: {n} keer '{veld}' begint met '{begin} ...' (steeds dezelfde formule)")
    return fouten, woorden


def controleer_md(pad):
    naam = os.path.relpath(pad, ROOT)
    tekst = tekst_van_md(pad)
    return controleer(naam, tekst), waarschuw(naam, tekst)


# ---------- schermteksten: wat build.py en de JavaScript maken ----------
# De gebouwde HTML in dist/ (zichtbare tekst, title, meta description, og-teksten, alt, aria-label, title, placeholder)
# en de tekstletterlijken in src/assets/js/*.js. Alles als waarschuwing, net als de woordenlijst.
SCHERM_PATRONEN = PATRONEN + WOORDENLIJST + VERBODEN

# Wat bewust blijft staan, met de reden. Een stukje tekst (kleine letters) rond de vondst.
SCHERM_BEWUST = [
    ("niet met de gratis tool parfumpicker",
     "het script van de voice-over in de uitlegvideo op Home: de tekst moet gelijk blijven aan het geluid (zie docs/nacht/c/scherm-log.md)"),
]

# De vaste teksten van Tom (docs/vaste-teksten.md): ze mogen woorden bevatten die het stemblad niet wil, en ze moeten
# letterlijk op hun plek blijven staan. Geeft een lijst van (bestand in dist/, tekst).
def vaste_teksten():
    pad = os.path.join(ROOT, "docs", "vaste-teksten.md")
    if not os.path.exists(pad):
        return []
    uit, bestand = [], None
    with open(pad, encoding="utf-8") as f:
        for regel in f:
            if regel.startswith("## "):
                bestand = None
            elif regel.lower().startswith("bestand:"):
                bestand = regel.split(":", 1)[1].strip()
            elif regel.startswith("> ") and bestand:
                uit.append((bestand, " ".join(regel[2:].split())))
    return uit


VASTE = vaste_teksten()


def controleer_vaste_teksten():
    """Meldingen als een vaste tekst niet meer letterlijk in de gebouwde pagina staat."""
    fouten = []
    dist = os.path.join(ROOT, "dist")
    if not os.path.isdir(dist):
        return fouten
    for bestand, tekst in VASTE:
        pad = os.path.join(dist, bestand)
        if not os.path.exists(pad):
            fouten.append(f"docs/vaste-teksten.md: {bestand} bestaat niet in dist/")
            continue
        with open(pad, encoding="utf-8") as f:
            stukken = _html_teksten(f.read())
        if not any(tekst in st for st in stukken):
            fouten.append(f"docs/vaste-teksten.md: deze vaste tekst van Tom staat niet meer letterlijk in {bestand}: \"{tekst}\" (alleen Tom verandert hem)")
    return fouten


# Attributen waarvan de waarde in beeld komt of wordt voorgelezen. data-start is de tekst die wizard.js terugzet.
_ATTR_TEKST = ("alt", "title", "aria-label", "placeholder", "data-start")
_META_TEKST = ("description", "og:title", "og:description", "twitter:title", "twitter:description")


def _html_teksten(html_tekst):
    """De stukken tekst die een bezoeker ziet of hoort, elk apart (zodat een fragment niet over twee stukken loopt)."""
    from html.parser import HTMLParser

    class Lezer(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.stukken, self.overslaan = [], 0

        def handle_starttag(self, tag, attrs):
            a = dict(attrs)
            if tag in ("script", "style", "svg"):
                self.overslaan += 1
            if tag == "meta" and (a.get("name") in _META_TEKST or a.get("property") in _META_TEKST):
                self.stukken.append(a.get("content") or "")
            for k in _ATTR_TEKST:
                if a.get(k):
                    self.stukken.append(a[k])

        def handle_startendtag(self, tag, attrs):
            self.handle_starttag(tag, attrs)
            if tag in ("script", "style", "svg"):
                self.overslaan -= 1

        def handle_endtag(self, tag):
            if tag in ("script", "style", "svg") and self.overslaan:
                self.overslaan -= 1

        def handle_data(self, data):
            if not self.overslaan and data.strip():
                self.stukken.append(data)

    lezer = Lezer()
    lezer.feed(html_tekst)
    return [" ".join(s.split()) for s in lezer.stukken if s.strip()]


def _js_letterlijken(code):
    """Tekstletterlijken ('...', "...", `...`) uit JavaScript, met regelnummer. Commentaar en reguliere expressies tellen niet mee."""
    uit, i, n, regel = [], 0, len(code), 1
    vorige = ""   # laatste teken dat geen spatie was: bepaalt of een / een deling is of een reguliere expressie begint
    while i < n:
        c = code[i]
        if c == "\n":
            regel += 1
            i += 1
            continue
        if code.startswith("//", i):
            j = code.find("\n", i)
            i = n if j < 0 else j
            continue
        if code.startswith("/*", i):
            j = code.find("*/", i + 2)
            j = n if j < 0 else j + 2
            regel += code.count("\n", i, j)
            i = j
            continue
        if c == "/" and (not vorige or vorige in "(,=:[!&|?{};+-*%<>~^"):
            j, klasse = i + 1, False
            while j < n and code[j] != "\n":
                if code[j] == "\\":
                    j += 2
                    continue
                if code[j] == "[":
                    klasse = True
                elif code[j] == "]":
                    klasse = False
                elif code[j] == "/" and not klasse:
                    break
                j += 1
            i = j + 1
            vorige = "/"
            continue
        if c in "'\"`":
            j, begin, stuk = i + 1, regel, []
            while j < n and code[j] != c:
                if code[j] == "\\" and j + 1 < n:
                    stuk.append(" " if code[j + 1] in "nt" else code[j + 1])
                    j += 2
                    continue
                if c == "`" and code.startswith("${", j):
                    # ${...}: de code erin telt niet als tekst
                    diepte, j = 1, j + 2
                    while j < n and diepte:
                        diepte += {"{": 1, "}": -1}.get(code[j], 0)
                        j += 1
                    stuk.append(" X ")
                    continue
                if code[j] == "\n":
                    regel += 1
                stuk.append(code[j])
                j += 1
            uit.append((begin, "".join(stuk)))
            i = j + 1
            vorige = c
            continue
        if not c.isspace():
            vorige = c
        i += 1
    return uit


def _parfumnamen():
    """Namen van parfums waar een gewaarschuwd woord in staat (Club de Nuit Sillage, Velvet Musk). Een naam is een naam: die blijft."""
    namen = set()
    with open(os.path.join(ROOT, "data", "parfums.jsonl"), encoding="utf-8") as f:
        for regel in f:
            if regel.strip():
                naam = json.loads(regel)["naam"].lower()
                if any(re.search(p, naam) for p, _ in SCHERM_PATRONEN):
                    namen.add(naam)
                    namen.add(re.sub(r" eau de (parfum|toilette)$", "", naam))
    return sorted(namen, key=len, reverse=True)


def _in_naam(laag, m, namen):
    for naam in namen:
        for n in re.finditer(re.escape(naam), laag):
            if n.start() <= m.start() and m.end() <= n.end():
                return True
    return False


def controleer_scherm():
    """Geeft (waarschuwingen, bewust) terug. Een fragment dat op veel pagina's staat, komt één keer, met het aantal plekken."""
    gevonden = {}   # (reden, fragment) -> lijst van plekken
    bewust = Counter()
    namen = _parfumnamen()

    def noteer(plek, tekst):
        tekst = " ".join(tekst.split())
        for _b, vast in VASTE:
            if vast in tekst:
                bewust["een vaste tekst van Tom (docs/vaste-teksten.md): die blijft zoals hij is"] += 1
                tekst = tekst.replace(vast, " ")
        laag = tekst.lower()
        for patroon, reden in SCHERM_PATRONEN:
            for m in re.finditer(patroon, laag):
                if _in_naam(laag, m, namen):
                    bewust["het woord staat in de naam van een parfum (Club de Nuit Sillage, Velvet Musk): een naam blijft zoals hij is"] += 1
                    continue
                fragment = tekst[max(0, m.start() - 40):m.end() + 40].strip()
                omgeving = laag[max(0, m.start() - 80):m.end() + 80]
                reden_bewust = next((r for stuk, r in SCHERM_BEWUST if stuk in omgeving), None)
                if reden_bewust:
                    bewust[reden_bewust] += 1
                    continue
                gevonden.setdefault((reden, fragment), []).append(plek)

    dist = os.path.join(ROOT, "dist")
    if os.path.isdir(dist):
        for pad in sorted(glob.glob(os.path.join(dist, "**", "*.html"), recursive=True)):
            rel = "/" + os.path.relpath(pad, dist).replace("\\", "/")
            if rel.startswith("/assets/"):
                continue
            with open(pad, encoding="utf-8") as f:
                stukken = _html_teksten(f.read())
            for s in dict.fromkeys(stukken):
                noteer(rel.replace("index.html", ""), s)
    else:
        print("dist/ bestaat niet: draai eerst python build.py, anders worden de schermteksten in de HTML niet gecontroleerd.")
    for pad in sorted(glob.glob(os.path.join(ROOT, "src", "assets", "js", "*.js"))):
        naam = "src/assets/js/" + os.path.basename(pad)
        with open(pad, encoding="utf-8") as f:
            for regel, s in _js_letterlijken(f.read()):
                if re.search(r"[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]", s):   # alleen iets wat op tekst lijkt, geen sleutels of selectors
                    noteer(f"{naam}:{regel}", s)

    uit = []
    for (reden, fragment), plekken in gevonden.items():
        meer = f" (en nog {len(plekken) - 1} plekken)" if len(plekken) > 1 else ""
        uit.append(f"scherm {plekken[0]}{meer}: {reden} ... {fragment} ...")
    return uit, bewust


def main():
    args = sys.argv[1:]
    streng = "--streng" in args
    zonder_woorden = "--geen-woorden" in args
    paden = [a for a in args if not a.startswith("--")]
    met_scherm = not paden and "--geen-scherm" not in args
    if not paden:
        paden = [p for p in sorted(glob.glob(os.path.join(ROOT, "inhoud", "**", "*.md"), recursive=True))
                 if os.path.basename(p) != "LEESMIJ.md"]
        paden.append(os.path.join(ROOT, "data", "verhalen.jsonl"))

    fouten, woorden = [], []
    for p in paden:
        f, w = controleer_verhalen(p) if p.endswith(".jsonl") else controleer_md(p)
        fouten += f
        woorden += w
    if zonder_woorden:
        woorden = []

    scherm, bewust = controleer_scherm() if met_scherm else ([], Counter())
    if met_scherm:
        fouten += controleer_vaste_teksten()
    if zonder_woorden:
        scherm = []

    for f in fouten:
        print(f)
    if woorden:
        print()
        print("Woordenlijst (docs/woordenlijst.md), waarschuwingen:")
        for w in woorden:
            print(f"  {w}")
        # Per bestand, zodat de taalslag ziet waar het werk zit.
        per_bestand = Counter("verhalen" if w.startswith("verhaal ") else w.split(":", 1)[0] for w in woorden)
        print()
        for bestand, n in per_bestand.most_common():
            print(f"  {n:4d}  {bestand}")
    if scherm:
        print()
        print("Schermteksten (dist/ en src/assets/js/), waarschuwingen:")
        for w in scherm:
            print(f"  {w}")
    if bewust:
        print()
        print("Schermteksten die bewust blijven staan:")
        for reden, n in bewust.items():
            print(f"  {n}x {reden}")
    print(f"{len(fouten)} meldingen, {len(woorden)} waarschuwingen uit de woordenlijst"
          + (f", {len(scherm)} waarschuwingen in de schermteksten" if met_scherm else "")
          + (" (--streng: telt mee)" if streng and (woorden or scherm) else ""))
    if fouten or (streng and (woorden or scherm)):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
