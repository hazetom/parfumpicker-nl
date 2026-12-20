# -*- coding: utf-8 -*-
"""Blogartikelen voor ParfumPicker.nl, gelezen uit inhoud/artikelen/<slug>.md.

Een artikel is een tekstbestand: bovenin een kop tussen twee ---regels, daaronder eenvoudige Markdown.
Zie inhoud/LEESMIJ.md. De body die dit bestand oplevert is HTML met alleen <p>, <h2>, <h3>, <ul>, <ol>,
<li>, <strong> en <a>. {{HOME}} verwijst naar de keuzehulp, {{PARFUM:id}} naar een parfum uit data/parfums.jsonl, {{LIJSTJE:slug}} naar een lijstje.
"""
import json
import datetime
import os
import re

_HIER = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(_HIER, "inhoud", "artikelen")
_PARFUM_IDS = None


def _parfum_ids():
    global _PARFUM_IDS
    if _PARFUM_IDS is None:
        with open(os.path.join(_HIER, "data", "parfums.jsonl"), encoding="utf-8") as f:
            _PARFUM_IDS = {json.loads(r)["id"] for r in f if r.strip()}
    return _PARFUM_IDS


def fout(bestand, tekst):
    raise SystemExit(f"{bestand}: {tekst}")


def lees_kop(tekst, bestand):
    """Splitst een bestand in (kop als dict, rest van de tekst). De kop staat tussen twee ---regels."""
    tekst = tekst.lstrip("﻿").replace("\r\n", "\n")
    regels = tekst.split("\n")
    if not regels or regels[0].strip() != "---":
        fout(bestand, "het bestand moet beginnen met een regel ---")
    kop, i = {}, 1
    while i < len(regels) and regels[i].strip() != "---":
        r = regels[i]
        i += 1
        if not r.strip() or r.lstrip().startswith("#"):
            continue
        if ":" not in r:
            fout(bestand, f"in de kop mist een dubbele punt: '{r.strip()}'")
        sleutel, waarde = r.split(":", 1)
        kop[sleutel.strip().lower()] = waarde.strip()
    if i >= len(regels):
        fout(bestand, "de kop wordt niet gesloten met een tweede regel ---")
    return kop, "\n".join(regels[i + 1:]).strip()


def _esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _inline(s, bestand):
    """Vet en links binnen een stuk tekst."""
    delen, pos = [], 0
    for m in re.finditer(r"\[([^\]]+)\]\(([^)\s]+)\)", s):
        delen.append(_vet(s[pos:m.start()]))
        tekst, doel = m.group(1), m.group(2)
        if doel == "home":
            href = "{{HOME}}"
        elif doel.startswith("parfum:"):
            pid = doel[len("parfum:"):]
            if pid not in _parfum_ids():
                fout(bestand, f"onbekend parfum-id '{pid}' in de link [{tekst}]")
            href = "{{PARFUM:%s}}" % pid
        elif doel.startswith("lijstje:"):
            href = "{{LIJSTJE:%s}}" % doel[len("lijstje:"):]
        else:
            href = _esc(doel).replace('"', "%22")
        delen.append(f'<a href="{href}">{_vet(tekst)}</a>')
        pos = m.end()
    delen.append(_vet(s[pos:]))
    uit = "".join(delen)
    if "**" in uit:
        fout(bestand, f"een **vet** stuk is niet netjes gesloten, of loopt dwars door een link: '{s[:60]}'")
    return uit


def _vet(s):
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", _esc(s))


def markdown_naar_html(tekst, bestand="?"):
    """Kleine Markdown-omzetter: alinea's, ## en ###, lijsten met - en 1., **vet** en [tekst](url)."""
    uit, alinea, lijst = [], [], None  # lijst = ("ul" | "ol", [items])

    def sluit_alinea():
        if alinea:
            uit.append("<p>" + _inline(" ".join(alinea), bestand) + "</p>")
            alinea.clear()

    def sluit_lijst():
        nonlocal lijst
        if lijst:
            soort, items = lijst
            uit.append(f"<{soort}>\n" + "\n".join(f"<li>{_inline(i, bestand)}</li>" for i in items) + f"\n</{soort}>")
            lijst = None

    for r in tekst.replace("\r\n", "\n").split("\n"):
        s = r.strip()
        if not s:
            sluit_alinea()
            sluit_lijst()
            continue
        if s.startswith("<!--") and s.endswith("-->"):
            continue
        # Een regel met alleen [[parfum:id]] wordt een klein kaartje in de tekst, [[keuzehulp]] het vlak met de knop naar de keuzehulp.
        # build.py vult ze in ({{KAART:id}} en {{KEUZEHULP}}).
        blok = re.fullmatch(r"\[\[\s*(parfum\s*:\s*([^\]\s]+)|keuzehulp)\s*\]\]", s)
        if blok:
            sluit_alinea()
            sluit_lijst()
            if blok.group(2):
                pid = blok.group(2)
                if pid not in _parfum_ids():
                    fout(bestand, f"onbekend parfum-id '{pid}' in [[parfum:{pid}]]")
                uit.append("{{KAART:%s}}" % pid)
            else:
                uit.append("{{KEUZEHULP}}")
            continue
        if s.startswith("[[") and s.endswith("]]"):
            fout(bestand, f"onbekende regel '{s}': gebruik [[parfum:id]] of [[keuzehulp]]")
        k = re.match(r"(#{1,6})\s+(.*)$", s)
        if k:
            sluit_alinea()
            sluit_lijst()
            niveau = len(k.group(1))
            if niveau not in (2, 3):
                fout(bestand, f"alleen koppen met ## en ### zijn toegestaan: '{s}'")
            uit.append(f"<h{niveau}>{_inline(k.group(2), bestand)}</h{niveau}>")
            continue
        li = re.match(r"([-*])\s+(.*)$", s)
        ol = re.match(r"\d+[.)]\s+(.*)$", s)
        if li or ol:
            sluit_alinea()
            soort = "ul" if li else "ol"
            if lijst and lijst[0] != soort:
                sluit_lijst()
            if not lijst:
                lijst = (soort, [])
            lijst[1].append((li or ol).group(li and 2 or 1))
            continue
        if lijst and r.startswith((" ", "\t")):  # vervolgregel van een lijstpunt
            lijst[1][-1] += " " + s
            continue
        sluit_lijst()
        alinea.append(s)
    sluit_alinea()
    sluit_lijst()
    return "\n".join(uit)


_VERPLICHT = ("titel", "kort", "minuten", "uitgelicht", "datum")
SOORTEN = ("cadeau", "uitleg", "na-het-kopen")   # de groepen op /gidsen/


def _laad_artikel(pad):
    bestand = os.path.relpath(pad, _HIER).replace("\\", "/")
    slug = os.path.splitext(os.path.basename(pad))[0]
    with open(pad, encoding="utf-8") as f:
        kop, tekst = lees_kop(f.read(), bestand)
    for veld in _VERPLICHT:
        if not kop.get(veld):
            fout(bestand, f"in de kop ontbreekt '{veld}'")
    if not kop["minuten"].isdigit():
        fout(bestand, f"'minuten' moet een getal zijn, hier staat '{kop['minuten']}'")
    uitgelicht = kop["uitgelicht"].lower()
    if uitgelicht not in ("ja", "nee"):
        fout(bestand, f"'uitgelicht' moet ja of nee zijn, hier staat '{kop['uitgelicht']}'")
    # uitgelicht_vanaf (optioneel): pas vanaf die dag uitgelicht. De site bouwt elke maandag opnieuw, dus het wisselt op de eerste maandag erna.
    vanaf = kop.get("uitgelicht_vanaf", "").strip()
    if vanaf:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", vanaf):
            fout(bestand, f"'uitgelicht_vanaf' moet er zo uitzien: 2026-12-28, hier staat '{vanaf}'")
        if uitgelicht == "ja" and vanaf > datetime.date.today().isoformat():
            uitgelicht = "nee"
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", kop["datum"]):
        fout(bestand, f"'datum' moet er zo uitzien: 2026-12-18, hier staat '{kop['datum']}'")
    if not tekst:
        fout(bestand, "onder de kop staat geen tekst")
    soort = kop.get("soort", "").strip().lower()
    if soort and soort not in SOORTEN:
        fout(bestand, f"'soort' is {', '.join(SOORTEN)} of leeg, hier staat '{kop['soort']}'")
    voor = kop.get("voor", "").strip().lower() or "iedereen"
    if voor not in ("haar", "hem", "iedereen"):
        fout(bestand, f"'voor' is haar, hem of iedereen, hier staat '{kop['voor']}'")
    samenvatting = [x.strip() for x in kop.get("samenvatting", "").split("|") if x.strip()]
    if len(samenvatting) > 3:
        fout(bestand, "'samenvatting' heeft hooguit drie punten, gescheiden door |")
    if tekst.count("[[keuzehulp]]") > 1:
        fout(bestand, "[[keuzehulp]] mag maar één keer in een gids staan")
    return {
        "slug": slug,
        "title": kop["titel"],
        "excerpt": kop["kort"],
        "minuten": int(kop["minuten"]),
        "uitgelicht": uitgelicht == "ja",
        "foto": kop.get("foto", ""),
        "datum": kop["datum"],
        # nieuw sinds 20 december 2026, alle drie optioneel (zie inhoud/LEESMIJ.md)
        "soort": soort, "voor": voor, "samenvatting": [_inline(x, bestand) for x in samenvatting],
        "body": "\n" + markdown_naar_html(tekst, bestand) + "\n",
    }


def _laad_alle():
    if not os.path.isdir(MAP):
        return []
    namen = sorted(n for n in os.listdir(MAP) if n.lower().endswith(".md") and not n.startswith(("_", ".")))
    lijst = [_laad_artikel(os.path.join(MAP, n)) for n in namen]
    # uitgelicht eerst, dan nieuwste datum, dan titel
    return sorted(lijst, key=lambda a: (not a["uitgelicht"], _omgekeerd(a["datum"]), a["title"].lower()))


def _omgekeerd(datum):
    return tuple(-ord(c) for c in datum)


ARTIKELEN = _laad_alle()
