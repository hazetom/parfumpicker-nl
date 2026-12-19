#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Zoekt zinnen die naar AI klinken in gidsen, lijstjes en geurverhalen.

Gebruik:
    python scripts/check_stem.py                 alles in inhoud/ en data/verhalen.jsonl
    python scripts/check_stem.py pad/naar.md     alleen deze bestanden
    python scripts/check_stem.py --streng        ook de woordenlijst laat het script falen
    python scripts/check_stem.py --geen-woorden  alleen de meldingen, zonder woordenlijst

De patronen komen uit "Zinnen die naar AI klinken" in docs/stem.md. Het script
vangt maar een deel: ook zonder meldingen moet een tekst de hardop-toets halen.

Daarnaast toetst het de woorden uit docs/woordenlijst.md (WOORDENLIJST hieronder).
Die komen als waarschuwing: ze staan in de uitvoer, maar laten het script niet
falen, zodat de bouw groen blijft tot de taalslag ze heeft opgelost. Met --streng
tellen ze wel mee.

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
    (r"\bonderin\b", "'onderin' (zeg: daarna, aan het eind, wat blijft is ...)"),
    (r"\bbovenin\b", "'bovenin' (zeg: eerst, het begint met ...)"),
    (r"\beronder\b", "'eronder' bij noten (zeg: daarna, aan het eind)"),
    (r"\bin de (basis|top)\b|\bin het hart\b", "'in de basis / top / het hart' (zeg wanneer je het ruikt)"),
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


def main():
    args = sys.argv[1:]
    streng = "--streng" in args
    zonder_woorden = "--geen-woorden" in args
    paden = [a for a in args if not a.startswith("--")]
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
    print(f"{len(fouten)} meldingen, {len(woorden)} waarschuwingen uit de woordenlijst"
          + (" (--streng: telt mee)" if streng and woorden else ""))
    if fouten or (streng and woorden):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
