#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Vlakke well-formedness check over alle dist/**/index.html-bestanden."""
import html
import json
import os
import re
from html.parser import HTMLParser

LD_BLOK = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
VERBODEN_LD = ("aggregaterating", "review")   # we hebben geen echte beoordelingen: geen sterren, geen reviews in de gegevens
TITEL_MAX = 60                                  # een parfumtitel van 60 tekens of meer wordt in Google afgekapt


def sleutels(obj):
    """Alle sleutels in een JSON-structuur, ook diep verstopt."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield k
            yield from sleutels(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from sleutels(v)


def check_ld(inhoud):
    """Elk ld+json-blok is geldige JSON en bevat nergens aggregateRating of review."""
    fouten = []
    for i, m in enumerate(LD_BLOK.finditer(inhoud), 1):
        try:
            data = json.loads(m.group(1))
        except ValueError as e:
            fouten.append(f"ld+json-blok {i} is geen geldige JSON: {e}")
            continue
        for k in sleutels(data):
            if str(k).lower() in VERBODEN_LD:
                fouten.append(f"ld+json-blok {i} bevat '{k}'; dat mag niet (geen echte beoordelingen)")
    return fouten


LOSSE_SPATIE = re.compile(r"€ \d|(?:'|\u2019|&#x27;|&#39;)s (?:avonds|ochtends|middags|nachts|winters|zomers|morgens)\b", re.I)


def check_vaste_spaties(inhoud):
    """Geen gewone spatie tussen het euroteken en het bedrag, of tussen 's en avonds (het moet een vaste spatie zijn, U+00A0)."""
    return [f"gewone spatie waar een vaste hoort: ...{inhoud[max(0, m.start() - 25):m.end() + 10]!r}" for m in list(LOSSE_SPATIE.finditer(inhoud))[:3]]


AWIN_LINK = re.compile(r'(?:href|data-url)="(https?://[^"]*awin1\.com/[^"]*)"')
CLICKREF = re.compile(r"[?&]clickref=([a-z0-9-]{1,50})(?:&|$)")


def check_clickref(inhoud):
    """Elke AWIN-link heeft precies één clickref (de plek op onze site): kleine letters, cijfers en streepjes, hooguit 50 tekens."""
    fouten = []
    for m in AWIN_LINK.finditer(inhoud):
        url = html.unescape(m.group(1))
        if len(re.findall(r"[?&]clickref=", url)) != 1 or not CLICKREF.search(url):
            fouten.append(f"AWIN-link zonder (goede) clickref: {url[:90]}")
    return fouten[:3]


def check_parfumtitel(pad, inhoud):
    """De <title> van een parfumpagina is korter dan 60 tekens."""
    m = re.search(r"<title>(.*?)</title>", inhoud, re.S)
    if not m:
        return ["geen <title>"]
    titel = html.unescape(m.group(1)).strip()
    return [f"titel van {len(titel)} tekens (hooguit {TITEL_MAX - 1}): {titel}"] if len(titel) >= TITEL_MAX else []

class Checker(HTMLParser):
    def __init__(self):
        super().__init__()
        self.errors = []

def check_file(path):
    checker = Checker()
    with open(path, encoding="utf-8") as f:
        content = f.read()
    try:
        checker.feed(content)
        checker.close()
    except Exception as e:
        return [str(e)]
    checker.errors.extend(check_ld(content))
    checker.errors.extend(check_vaste_spaties(content))
    checker.errors.extend(check_clickref(content))
    if os.sep + "parfums" + os.sep in path:
        checker.errors.extend(check_parfumtitel(path, content))
    return checker.errors

if __name__ == "__main__":
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dist")
    total = 0
    failed = 0
    for dirpath, _, filenames in os.walk(root):
        for fn in filenames:
            if fn == "index.html":
                total += 1
                path = os.path.join(dirpath, fn)
                errs = check_file(path)
                if errs:
                    failed += 1
                    print(f"{path}: {errs}")
    print(f"{total} HTML-bestanden gecontroleerd, {failed} met problemen")
