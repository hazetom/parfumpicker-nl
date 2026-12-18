#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Controleert data/verhalen.jsonl (geurverhalen) tegen docs/stem.md.

Gebruik:
    python scripts/check_verhalen.py             controleer alle verhalen
    python scripts/check_verhalen.py --dekking   meld ook welke parfums te koop nog geen verhaal hebben

Per fout een regel "id: reden", onderaan een telling. Exitcode 1 bij fouten.
Alleen standaardbibliotheek.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERHALEN = os.path.join(ROOT, "data", "verhalen.jsonl")
PARFUMS = os.path.join(ROOT, "data", "parfums.jsonl")
AANBOD = os.path.join(ROOT, "data", "aanbod.json")
ACCORD_MAP = os.path.join(ROOT, "data", "accord-map.json")

VELDEN = ("id", "zo_ruikt_het", "past_bij", "goed_om_te_weten")

# (min zinnen, max zinnen, min woorden, max woorden). Ruime marge van een paar
# woorden rond de afspraak: zo_ruikt_het 30-60, past_bij 10-25, goed_om_te_weten 1 zin.
LENGTES = {
    "zo_ruikt_het": (2, 3, 27, 64),
    "past_bij": (1, 1, 8, 28),
    "goed_om_te_weten": (1, 1, 5, 30),
}

# Verboden. (patroon, reden). Patronen werken op de tekst in kleine letters.
VERBODEN = [
    (r"—", "em-dash"),
    (r"–", "en-dash"),
    (r"\s-\s", "los streepje tussen spaties"),
    (r"!", "uitroepteken"),
    (r"\d\s*%|\bprocent\b", "percentage"),
    (r"\bveilige?\s+keuzes?\b", "verboden: veilige keuze"),
    (r"\biconisch\w*", "verboden: iconisch"),
    (r"\btijdlo(os|ze)\w*", "verboden: tijdloos"),
    (r"\bpopulairste\b", "verboden: populairste"),
    (r"\bperfect\w*", "verboden: perfect"),
    (r"\bmust[\s-]?haves?\b", "verboden: must-have"),
    (r"\bultiem\w*", "verboden: ultiem"),
    (r"\bonweerstaanba\w*", "verboden: onweerstaanbaar"),
    (r"\bverleidelijk\w*\s+mysterieus\w*", "verboden: verleidelijk mysterieus"),
    (r"\bcompositie\w*", "verboden: compositie"),
    (r"\bolfactie\w*|\bolfactief\w*", "verboden: olfactief"),
    (r"\bmatch\s?score\w*", "verboden: matchscore"),
    (r"\bversie van\b", "verboden: 'versie van'"),
    (r"\bvoor de moderne\b", "verboden: 'voor de moderne'"),
    (r"\belk(e)? moment\b", "verboden: 'elk moment'"),
    (r"\bnog maar\b", "verboden: schaarste ('nog maar')"),
    (r"\bvoor het te laat\b", "verboden: haast ('voor het te laat is')"),
    (r"\bin de weging\b", "verboden: rekenwerk ('in de weging')"),
    (r"\bpunten\b", "verboden: punten/score"),
]

# Algemene woorden: altijd toegestaan als het record die geurgroep heeft.
# woord -> groepen (uit accord-map) die het woord rechtvaardigen.
ALGEMEEN = {
    "fris": {"citrus", "aromatisch", "waterig", "groen"},
    "warm": {"amber", "kruidig", "zoet", "leer", "houtig"},
    "zoet": {"zoet", "fruitig", "amber"},
    "bloemig": {"bloemig"},
    "bloem": {"bloemig"},
    "bloemen": {"bloemig"},
    "bloesem": {"bloemig"},
    "houtig": {"houtig"},
    "hout": {"houtig"},
    "houtachtig": {"houtig"},
    "kruidig": {"kruidig", "aromatisch"},
    "kruiden": {"kruidig", "aromatisch"},
    "specerijen": {"kruidig"},
    "fruitig": {"fruitig", "citrus"},
    "fruit": {"fruitig", "citrus"},
    "groen": {"groen", "aromatisch"},
    "citrus": {"citrus"},
    "aromatisch": {"aromatisch"},
    "poederig": {"muskus"},
    "poederachtig": {"muskus"},
    "waterig": {"waterig"},
    "aquatisch": {"waterig"},
    "zilt": {"waterig"},
    "marien": {"waterig"},
    "rokerig": {"leer"},
    "rook": {"leer"},
    "dierlijk": {"leer", "muskus"},
    "gourmand": {"zoet"},
    "room": {"zoet"},
    "melkachtig": {"zoet"},
    "mineraal": {"waterig"},
}

# Familie_hoofd geeft ook groepen.
FAMILIE_GROEPEN = {
    "fris": {"citrus", "aromatisch", "waterig", "groen"},
    "bloemig": {"bloemig"},
    "amber": {"amber"},
    "houtachtig": {"houtig"},
}

# Synoniemen: elk woord in een groep rechtvaardigt de andere.
SYNONIEMEN = [
    {"amber", "ambroxan", "ambrox", "ambergrijs", "ambergris", "amberhout",
     "labdanum", "witte amber", "zwarte amber", "houtige amber"},
    {"ceder", "cederhout", "chinees cederhout"},
    {"vanille", "vanilla", "zwarte vanille", "zoute vanille", "vanille-orchidee"},
    {"muskus", "musk", "moskus", "witte muskus", "poedermuskus", "poederig muskus"},
    {"leer", "leder", "suede", "suède"},
    {"munt", "mint", "pepermunt"},
    {"gember", "ginger", "rode gember"},
    {"wierook", "incense"},
    {"koffie", "coffee"},
    {"patchouli", "patchoeli"},
    {"kardemom", "cardamom"},
    {"tonka", "tonkaboon", "coumarine", "kumarine"},
    {"viooltje", "viool"},
    {"tubereus", "tubereuse", "tubereuze", "tuberoos"},
    {"cassis", "casis", "zwarte bes"},
    {"lelietje-van-dalen", "lelietjes-van-dalen", "muguet"},
    {"oranjebloesem", "sinaasappelbloesem", "neroli"},
    {"guaiakhout", "guajakhout", "guaiac hout", "guaiacwood", "guaiacumhout", "guaiaanshout"},
    {"cashmeran", "cashmeranhout", "cashmerehout", "cashmere hout"},
    {"roze peper", "pink pepper"},
    {"sichuanpeper", "sichuan peper", "chinese peper"},
    {"citroen", "siciliaanse citroen", "sicilaanse citroen", "toscaanse citroen"},
    {"zeezout", "zout", "zilte noten", "zilte accord"},
    {"zeenoot", "zeenoten", "mariene noten", "aquatische noten", "zeewater"},
    {"pioenroos", "pioen", "roze pioenroos"},
    {"tabak", "tabaksblad", "tabaksbloem", "tabaksbloesem"},
]

# Vervoegingen die de eenvoudige regels niet vangen.
ONREGELMATIG = {
    "rozen": "roos",
    "rozenblaadjes": "rozenblaadjes",
    "viooltjes": "viooltje",
    "bloemetjes": "bloem",
    "bloemigs": "bloemig",
    "frisheid": "fris",
    "zoetheid": "zoet",
    "warmte": "warm",
}

# Woorden uit de notenlijst die in gewone zinnen iets anders betekenen.
NEGEER = {"oud", "den", "lila", "zonnig", "luchtig", "dragon", "water note",
          "watery", "noten", "fris kruidig"}

# Kleine aanvulling voor noten die niet in accord-map staan (voor de groepen).
EXTRA_GROEP = {
    "nootmuskaat": "kruidig", "rozemarijn": "aromatisch", "speculaas": "kruidig",
    "cashmeran": "houtig", "kruidnagel": "kruidig", "saffraan": "kruidig",
    "tijm": "aromatisch", "basilicum": "aromatisch", "zeenoot": "waterig",
    "zeenoten": "waterig", "zeezout": "waterig", "tabak": "leer",
}


def laad_jsonl(pad):
    rijen = []
    with open(pad, encoding="utf-8") as f:
        for nr, regel in enumerate(f, 1):
            if regel.strip():
                rijen.append((nr, regel))
    return rijen


def tokens(tekst):
    return re.findall(r"[a-zà-ÿ]+(?:[-'][a-zà-ÿ]+)*", tekst.lower())


def zinnen(tekst):
    delen = re.split(r"(?<=[.?])\s+", tekst.strip())
    return [d for d in delen if d.strip()]


def woorden(tekst):
    return len(tekst.split())


def maak_woordenlijst(parfums, accord_map):
    lijst = set()
    for r in parfums.values():
        for veld in ("accords", "noten_top", "noten_hart", "noten_basis"):
            for x in r.get(veld, []):
                lijst.add(x.strip().lower())
    for sleutel, waarde in accord_map.items():
        lijst.add(sleutel.lower())
        lijst.add(waarde["kern"].lower())
    for groep in SYNONIEMEN:
        lijst |= groep
    lijst -= NEGEER
    return lijst


def groep_van(term, accord_map):
    if term in accord_map:
        return accord_map[term]["groep"]
    if term in EXTRA_GROEP:
        return EXTRA_GROEP[term]
    for sleutel in accord_map:  # samengesteld woord: bloedsinaasappel -> sinaasappel
        if len(sleutel) > 3 and term.endswith(sleutel):
            return accord_map[sleutel]["groep"]
    if term.endswith("hout"):
        return "houtig"
    return None


def record_termen(r):
    termen = set()
    for veld in ("accords", "noten_top", "noten_hart", "noten_basis"):
        for x in r.get(veld, []):
            termen.add(x.strip().lower())
    return termen


def record_groepen(r, accord_map):
    groepen = set(FAMILIE_GROEPEN.get(r.get("familie_hoofd", "").lower(), set()))
    for t in record_termen(r):
        g = groep_van(t, accord_map)
        if g:
            groepen.add(g)
        for woord in t.split():
            g = groep_van(woord, accord_map)
            if g:
                groepen.add(g)
    return groepen


def past_term(term, rterm):
    """Rechtvaardigt record-term rterm het woord term?"""
    if term == rterm:
        return True
    if term in rterm.split():  # jasmijn in "witte jasmijn sambac"
        return True
    if len(term) > 3 and rterm.endswith(term):  # sinaasappel in bloedsinaasappel
        return True
    return False


def toegestaan(term, r, rtermen, rgroepen):
    if term in ALGEMEEN:
        return bool(ALGEMEEN[term] & rgroepen)
    kandidaten = {term}
    for groep in SYNONIEMEN:
        if term in groep:
            kandidaten |= groep
    return any(past_term(k, rt) for k in kandidaten for rt in rtermen)


def normaliseer(tok, bekend):
    if tok in bekend:
        return tok
    if tok in ONREGELMATIG:
        return ONREGELMATIG[tok]
    pogingen = []
    for achter in ("ere", "er", "en", "e", "s"):
        if tok.endswith(achter) and len(tok) - len(achter) >= 3:
            stam = tok[: -len(achter)]
            pogingen.append(stam)
            if len(stam) >= 2 and stam[-1] == stam[-2]:  # frisse -> fris
                pogingen.append(stam[:-1])
    for p in pogingen:
        if p in bekend:
            return p
    return None


def gevonden_termen(tekst, woordenlijst):
    """Geeft (term, is_algemeen) voor elk bekend noot- of groepswoord in de tekst."""
    laag = tekst.lower()
    gevonden = []
    bezet = [False] * len(laag)
    # eerst woordgroepen van meer woorden, langste eerst
    for term in sorted((t for t in woordenlijst if " " in t), key=len, reverse=True):
        for m in re.finditer(r"(?<![\wà-ÿ])" + re.escape(term) + r"(?![\wà-ÿ])", laag):
            if not any(bezet[m.start():m.end()]):
                gevonden.append(term)
                for i in range(m.start(), m.end()):
                    bezet[i] = True
    rest = "".join(" " if bezet[i] else c for i, c in enumerate(laag))
    bekend = (woordenlijst | set(ALGEMEEN)) - NEGEER
    for tok in tokens(rest):
        term = normaliseer(tok, bekend)
        if term:
            gevonden.append(term)
    return gevonden


def controleer(verhalen_pad, parfums, accord_map, woordenlijst):
    fouten = []
    gezien = set()
    aantal = 0
    for nr, regel in laad_jsonl(verhalen_pad):
        aantal += 1
        try:
            v = json.loads(regel)
        except json.JSONDecodeError as e:
            fouten.append((f"regel {nr}", f"ongeldige JSON ({e})"))
            continue
        vid = v.get("id") or f"regel {nr}"
        for veld in VELDEN:
            if veld not in v:
                fouten.append((vid, f"veld ontbreekt: {veld}"))
            elif not isinstance(v[veld], str):
                fouten.append((vid, f"veld {veld} is geen tekst"))
        extra = set(v) - set(VELDEN)
        if extra:
            fouten.append((vid, f"onbekende velden: {', '.join(sorted(extra))}"))
        if vid in gezien:
            fouten.append((vid, "dubbele id"))
        gezien.add(vid)
        r = parfums.get(vid)
        if r is None:
            fouten.append((vid, "id bestaat niet in parfums.jsonl"))
            continue
        rtermen = record_termen(r)
        rgroepen = record_groepen(r, accord_map)

        for veld, (zmin, zmax, wmin, wmax) in LENGTES.items():
            tekst = v.get(veld)
            if not isinstance(tekst, str):
                continue
            if veld == "goed_om_te_weten" and not tekst.strip():
                continue
            if not tekst.strip():
                fouten.append((vid, f"{veld} is leeg"))
                continue
            nz, nw = len(zinnen(tekst)), woorden(tekst)
            if not zmin <= nz <= zmax:
                fouten.append((vid, f"{veld}: {nz} zinnen (moet {zmin} tot {zmax})"))
            if not wmin <= nw <= wmax:
                fouten.append((vid, f"{veld}: {nw} woorden (moet {wmin} tot {wmax})"))
            if not tekst.rstrip().endswith((".", "?")):
                fouten.append((vid, f"{veld}: eindigt niet op een punt"))

            laag = tekst.lower()
            for patroon, reden in VERBODEN:
                if re.search(patroon, laag):
                    fouten.append((vid, f"{veld}: {reden}"))

            # jaartallen alleen als ze kloppen met het record
            for jaar in re.findall(r"\b(1[89]\d\d|20\d\d)\b", tekst):
                if str(r.get("jaar")) != jaar:
                    fouten.append((vid, f"{veld}: jaartal {jaar} staat niet in het record"))

            # voornaamwoord van de ontvanger
            vw = set(tokens(tekst))
            if r.get("geslacht") == "dames" and "hij" in vw:
                fouten.append((vid, f"{veld}: 'hij' bij een damesgeur (gebruik zij, ze of diegene)"))
            if r.get("geslacht") == "heren" and "zij" in vw:
                fouten.append((vid, f"{veld}: 'zij' bij een herengeur (gebruik hij of diegene)"))

            # noten kloppen
            termen = gevonden_termen(tekst, woordenlijst)
            for term in dict.fromkeys(termen):
                if not toegestaan(term, r, rtermen, rgroepen):
                    if term in ALGEMEEN:
                        fouten.append((vid, f"{veld}: '{term}' past niet bij de geurgroepen van dit parfum"))
                    else:
                        fouten.append((vid, f"{veld}: noot '{term}' staat niet in het record"))
            specifiek = {t for t in termen if t not in ALGEMEEN}
            if veld == "zo_ruikt_het":
                if len(specifiek) < 2:
                    fouten.append((vid, f"{veld}: noemt {len(specifiek)} noten (minstens 2 uit het record)"))
                elif len(specifiek) > 5:
                    fouten.append((vid, f"{veld}: noemt {len(specifiek)} noten (afspraak: 2 tot 4)"))
            if re.search(r"\blijkt op\b", laag):
                alle = gevonden_termen(" ".join(str(v.get(x, "")) for x in VELDEN[1:]), woordenlijst)
                if not [t for t in alle if t not in ALGEMEEN]:
                    fouten.append((vid, f"{veld}: 'lijkt op' zonder dat het verhaal een noot noemt"))
    return fouten, aantal, gezien


def main():
    dekking = "--dekking" in sys.argv[1:]
    pad = VERHALEN
    for arg in sys.argv[1:]:
        if not arg.startswith("--"):
            pad = arg
    parfums = {}
    for _, regel in laad_jsonl(PARFUMS):
        r = json.loads(regel)
        parfums[r["id"]] = r
    with open(ACCORD_MAP, encoding="utf-8") as f:
        accord_map = {k.lower(): v for k, v in json.load(f)["accords"].items()}
    woordenlijst = maak_woordenlijst(parfums, accord_map)

    if not os.path.exists(pad):
        print(f"bestand niet gevonden: {pad}")
        return 1
    fouten, aantal, gezien = controleer(pad, parfums, accord_map, woordenlijst)
    for vid, reden in fouten:
        print(f"{vid}: {reden}")

    if dekking:
        with open(AANBOD, encoding="utf-8") as f:
            te_koop = list(json.load(f)["parfums"].keys())
        ontbreekt = [p for p in te_koop if p not in gezien]
        print()
        print(f"Dekking: {len(te_koop) - len(ontbreekt)} van {len(te_koop)} parfums te koop hebben een verhaal.")
        for p in ontbreekt:
            print(f"  ontbreekt: {p}")

    print()
    met_fout = len({vid for vid, _ in fouten})
    print(f"{aantal} verhalen gecontroleerd, {len(fouten)} fouten in {met_fout} verhalen.")
    return 1 if fouten else 0


if __name__ == "__main__":
    sys.exit(main())
