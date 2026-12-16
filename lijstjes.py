# -*- coding: utf-8 -*-
"""Kant-en-klare lijstjes, bij elke bouw opnieuw gemaakt uit de parfumgegevens en de winkelprijzen.

Elk lijstje is een regel, geen mening. De volgorde is altijd de prijs, laagste eerst.
"""
import json, os

_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
MAX = 12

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

def _warm(geslacht):
    return lambda p, m: p["geslacht"] == geslacht and "winter" in p["seizoen"] and p["familie_hoofd"] == "Amber"

_REGELS = [
    ("parfum-tot-50-euro", "Parfum tot € 50", "Bekende namen die je nu voor hooguit € 50 koopt.",
     "parfums die nu te koop zijn voor hooguit € 50", lambda p, m: m["prijs"] <= 50),
    ("warme-wintergeuren-voor-haar", "Warme wintergeuren voor haar", "Amber, vanille en kruiden voor koude dagen.",
     "damesgeuren uit de familie Amber die bij de winter passen", _warm("dames")),
    ("warme-wintergeuren-voor-hem", "Warme wintergeuren voor hem", "Zoet, kruidig en vol, gemaakt voor koude dagen.",
     "herengeuren uit de familie Amber die bij de winter passen", _warm("heren")),
    ("zachte-geuren-voor-kantoor", "Zachte geuren voor kantoor", "Dicht bij de huid, prettig voor wie naast je zit.",
     "geuren die bij kantoor passen en dicht bij de huid blijven", lambda p, m: "kantoor" in p["moment"] and p["sillage"] in ("licht", "intiem")),
]

LIJSTJES = []
for _slug, _titel, _kort, _regel, _f in _REGELS:
    _alle = [(p, m) for p, m in _TE_KOOP if _f(p, m)]
    if len(_alle) >= 3:
        LIJSTJES.append({"slug": _slug, "title": _titel, "kort": _kort, "regel": _regel, "gevonden": len(_alle), "parfums": _alle[:MAX]})
