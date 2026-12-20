# -*- coding: utf-8 -*-
"""Kant-en-klare lijstjes, bij elke bouw opnieuw gemaakt uit de parfumgegevens en de winkelprijzen.

Elk lijstje is een tekstbestand in inhoud/lijstjes/<slug>.md: een kop met de regel (geslacht, familie, seizoen,
moment, sillage, max_prijs) en daaronder een korte inleiding. Zie inhoud/LEESMIJ.md.
Elk lijstje is een regel, geen mening. De volgorde is altijd de prijs, laagste eerst.
"""
import json
import os
import re

from artikelen import fout, lees_kop, markdown_naar_html

_HIER = os.path.dirname(os.path.abspath(__file__))
_DATA = os.path.join(_HIER, "data")
MAP = os.path.join(_HIER, "inhoud", "lijstjes")
MAX = 12  # zoveel staan meteen in beeld op de pagina van een lijstje; de rest komt onder "Toon er nog ..."
MIN = 3  # een lijstje met minder parfums wordt niet getoond (de bouw meldt welk bestand)
WEG = []  # lijstjes die nu te weinig parfums hebben: (bestand, aantal). build.py meldt ze.

_GESLACHT = {"dames": "damesgeuren", "heren": "herengeuren"}
_SEIZOENEN = ("lente", "zomer", "herfst", "winter")
_MOMENTEN = {"kantoor": "bij kantoor", "dagelijks": "bij elke dag", "avond": "bij de avond", "uitgaan": "bij uitgaan"}
_SILLAGES = ("intiem", "licht", "gemiddeld", "sterk", "zeer sterk")
_SILLAGE_ZIN = {"intiem": "dicht bij de huid blijven", "licht": "dicht bij de huid blijven",
                "gemiddeld": "een gemiddelde geurwolk hebben", "sterk": "ver reiken", "zeer sterk": "ver reiken"}


def _laad():
    with open(os.path.join(_DATA, "parfums.jsonl"), encoding="utf-8") as f:
        parfums = [json.loads(r) for r in f if r.strip()]
    with open(os.path.join(_DATA, "aanbod.json"), encoding="utf-8") as f:
        aanbod = json.load(f)
    uit = []
    for p in parfums:
        maten = [m for m in aanbod["parfums"].get(p["id"], {}).get("maten", []) if m.get("voorraad", 0) > 0 and m.get("prijs", 0) > 0]
        if maten:
            uit.append((p, min(maten, key=lambda m: (m["prijs"], m["ml"]))))
    return sorted(uit, key=lambda x: (x[1]["prijs"], x[0]["id"])), aanbod["bijgewerkt"]


_TE_KOOP, DATUM = _laad()


def _lijst(waarde):
    return [x.strip().lower() for x in waarde.split(",") if x.strip()]


def _of(woorden):
    return woorden[0] if len(woorden) == 1 else ", ".join(woorden[:-1]) + " of " + woorden[-1]


def _regel_uit_kop(kop, bestand):
    """Leest de velden van de regel en geeft (filter, zin) terug."""
    geslacht = kop.get("geslacht", "").lower()
    if geslacht and geslacht not in _GESLACHT:
        fout(bestand, f"'geslacht' is dames, heren of leeg, hier staat '{geslacht}'")
    familie = kop.get("familie", "").strip()
    seizoen = _lijst(kop.get("seizoen", ""))
    moment = _lijst(kop.get("moment", ""))
    sillage = _lijst(kop.get("sillage", ""))
    for s in seizoen:
        if s not in _SEIZOENEN:
            fout(bestand, f"onbekend seizoen '{s}' (kies uit {', '.join(_SEIZOENEN)})")
    for m in moment:
        if m not in _MOMENTEN:
            fout(bestand, f"onbekend moment '{m}' (kies uit {', '.join(_MOMENTEN)})")
    for s in sillage:
        if s not in _SILLAGES:
            fout(bestand, f"onbekende sillage '{s}' (kies uit {', '.join(_SILLAGES)})")
    prijs = kop.get("max_prijs", "").strip()
    max_prijs = None
    if prijs:
        try:
            max_prijs = float(prijs.replace(",", "."))
        except ValueError:
            fout(bestand, f"'max_prijs' moet een getal zijn, hier staat '{prijs}'")
    if not (geslacht or familie or seizoen or moment or sillage or max_prijs):
        fout(bestand, "de regel is leeg: vul minstens een van geslacht, familie, seizoen, moment, sillage of max_prijs in")

    def filter_(p, m):
        return ((not geslacht or p["geslacht"] == geslacht)
                and (not familie or p["familie_hoofd"].lower() == familie.lower())
                and (not seizoen or any(s in p["seizoen"] for s in seizoen))
                and (not moment or any(x in p["moment"] for x in moment))
                and (not sillage or p["sillage"] in sillage)
                and (max_prijs is None or m["prijs"] <= max_prijs))

    zin = _GESLACHT.get(geslacht, "geuren" if (familie or seizoen or moment or sillage) else "parfums")
    if familie:
        zin += f" uit de familie {familie}"
    stukken = []
    passen = []
    if seizoen:
        passen.append("bij " + _of([f"de {s}" for s in seizoen]))
    if moment:
        passen.append(_of([_MOMENTEN[x] for x in moment]))
    if passen:
        stukken.append(" en ".join(passen) + " passen")
    if sillage:
        zinnen = {_SILLAGE_ZIN[s] for s in sillage}
        stukken.append(zinnen.pop() if len(zinnen) == 1 else "een zachte tot sterke geurwolk hebben")
    if max_prijs is not None:
        getal = str(int(max_prijs)) if max_prijs == int(max_prijs) else str(max_prijs).replace(".", ",")
        stukken.append(f"nu te koop zijn voor hooguit € {getal}")
    if stukken:
        zin += " die " + (stukken[0] if len(stukken) == 1 else ", ".join(stukken[:-1]) + " en " + stukken[-1])
    return filter_, zin


def _laad_lijstje(pad):
    bestand = os.path.relpath(pad, _HIER).replace("\\", "/")
    slug = os.path.splitext(os.path.basename(pad))[0]
    with open(pad, encoding="utf-8") as f:
        kop, tekst = lees_kop(f.read(), bestand)
    for veld in ("titel", "kort"):
        if not kop.get(veld):
            fout(bestand, f"in de kop ontbreekt '{veld}'")
    filter_, zin = _regel_uit_kop(kop, bestand)
    alle = [(p, m) for p, m in _TE_KOOP if filter_(p, m)]
    return {
        "slug": slug, "title": kop["titel"], "kort": kop["kort"], "regel": zin,
        "gevonden": len(alle), "parfums": alle,
        "inleiding": markdown_naar_html(tekst, bestand), "foto": kop.get("foto", ""),
        # de regel zelf, voor "Meer ideeën in deze richting" op de uitslag (build.py)
        "geslacht": kop.get("geslacht", "").strip().lower(), "familie": kop.get("familie", "").strip(),
        "max_prijs": float(kop["max_prijs"].replace(",", ".")) if kop.get("max_prijs", "").strip() else None,
        # voor de pagina: seizoen, moment en sillage van de regel (Zo kozen we, de link naar Voor haar of Voor hem)
        "seizoen": _lijst(kop.get("seizoen", "")), "moment": _lijst(kop.get("moment", "")), "sillage": _lijst(kop.get("sillage", "")),
        # optioneel: onze keuze uit dit lijstje (build.py controleert of hij erin staat en te koop is) en de datum (voor "de nieuwste")
        "eerste_keuze": kop.get("eerste_keuze", "").strip(), "eerste_reden": kop.get("eerste_reden", "").strip(),
        "datum": kop.get("datum", "").strip(), "bestand": bestand,
    }


def _laad_alle():
    if not os.path.isdir(MAP):
        return []
    namen = sorted(n for n in os.listdir(MAP) if n.lower().endswith(".md") and not n.startswith(("_", ".")))
    lijst = [_laad_lijstje(os.path.join(MAP, n)) for n in namen]
    for l in lijst:
        if l["datum"] and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", l["datum"]):
            fout(l["bestand"], f"'datum' moet er zo uitzien: 2026-12-18, hier staat '{l['datum']}'")
        if l["gevonden"] < MIN:
            WEG.append((l["bestand"], l["gevonden"]))
    return [l for l in lijst if l["gevonden"] >= MIN]


LIJSTJES = _laad_alle()
