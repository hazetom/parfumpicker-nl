#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Zoekt zinnen die naar AI klinken in gidsen, lijstjes en geurverhalen.

Gebruik:
    python scripts/check_stem.py                 alles in inhoud/ en data/verhalen.jsonl
    python scripts/check_stem.py pad/naar.md     alleen deze bestanden

De patronen komen uit "Zinnen die naar AI klinken" in docs/stem.md. Het script
vangt maar een deel: ook zonder meldingen moet een tekst de hardop-toets halen.
Exitcode 1 als er iets gevonden is. Alleen standaardbibliotheek.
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


def controleer(naam, tekst):
    fouten = []
    laag = tekst.lower()
    for patroon, reden in PATRONEN:
        for m in re.finditer(patroon, laag):
            begin = max(0, m.start() - 30)
            fragment = tekst[begin:m.end() + 30].replace("\n", " ")
            fouten.append(f"{naam}: {reden} ... {fragment.strip()} ...")
    for patroon, max_aantal, reden in TELLERS:
        if not reden:
            continue
        n = len(re.findall(patroon, laag))
        if n > max_aantal:
            fouten.append(f"{naam}: {reden} ({n} keer)")
    return fouten


def controleer_verhalen(pad):
    fouten = []
    begins = Counter()
    with open(pad, encoding="utf-8") as f:
        for regel in f:
            if not regel.strip():
                continue
            r = json.loads(regel)
            for veld in ("zo_ruikt_het", "past_bij", "goed_om_te_weten"):
                t = r.get(veld) or ""
                fouten += controleer(f"verhaal {r['id']} ({veld})", t)
                if t:
                    begins[(veld, " ".join(t.lower().split()[:3]))] += 1
    # Een paar keer hetzelfde begin is normaal; pas bij meer dan een op de twintig is het een formule.
    grens = max(4, sum(1 for _ in open(pad, encoding="utf-8")) // 20)
    for (veld, begin), n in begins.items():
        if n > grens:
            fouten.append(f"verhalen: {n} keer '{veld}' begint met '{begin} ...' (steeds dezelfde formule)")
    return fouten


def main():
    paden = sys.argv[1:]
    fouten = []
    if paden:
        for p in paden:
            if p.endswith(".jsonl"):
                fouten += controleer_verhalen(p)
            else:
                fouten += controleer(os.path.relpath(p, ROOT), tekst_van_md(p))
    else:
        for p in sorted(glob.glob(os.path.join(ROOT, "inhoud", "**", "*.md"), recursive=True)):
            if os.path.basename(p) == "LEESMIJ.md":
                continue
            fouten += controleer(os.path.relpath(p, ROOT), tekst_van_md(p))
        fouten += controleer_verhalen(os.path.join(ROOT, "data", "verhalen.jsonl"))

    for f in fouten:
        print(f)
    print(f"{len(fouten)} meldingen")
    return 1 if fouten else 0


if __name__ == "__main__":
    sys.exit(main())
