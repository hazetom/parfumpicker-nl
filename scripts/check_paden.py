#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Controleert de harde eisen uit de marketingbril (hoofdstuk 3) op de gebouwde dist/.

Gebruik (vanuit de map parfumpicker-nl, na `python build.py`):
    python scripts/check_paden.py              controleer dist/
    python scripts/check_paden.py --uitleg     print per eis hoe hij gemeten wordt
    python scripts/check_paden.py --datum 2027-01-02   doe alsof het die dag is (eis 7)
    python scripts/check_paden.py --alles      toon alle fouten (anders de eerste 15 per eis)
    python scripts/check_paden.py --dist PAD   een andere dist-map
Exit-code 1 bij minstens een fout: dan gaat de build niet live. Waarschuwingen laten de build door.
Alleen de Python-standaardbibliotheek, geen browser. We lezen dus alleen de HTML zoals de build hem schrijft,
niet wat JavaScript er in de browser van maakt.

Begrippen
- Vindbare pagina: elk adres in dist/sitemap.xml, omgezet naar een bestand in dist/. De uitslag (/uitslag/), de 404 en de
  verhuisstukken (pagina's zonder <main>, zoals /cadeau-inspiratie/) zijn niet vindbaar.
- Winkellink: een <a href> naar awin1.com (de winkel ICI Paris XL via AWIN).
- Keuzehulp-link: een <a href> naar de Home (index.html) met #vak of met een query (zoals ?voor=haar of ?van=gids), of een
  element met data-start of data-wz (de keuzehulp zelf). Een anker naar dezelfde pagina (zoals #lijkt-op) is dat niet.
- Links worden van elke pagina uit gelezen en naar bestanden in dist/ omgezet. Een href naar een map telt als index.html in die map.

De eisen en de meetregels
1. Eerste scherm op 390 px heeft een knop naar de keuzehulp of de winkel (alle vindbare pagina's).
   Meting: in <main> staat vóór de eerste <h2> een keuzehulp-link, een winkellink of een element met data-start/data-wz.
   De knop in de paginakop telt niet (die is op een telefoon verborgen) en staat ook buiten <main>. Heeft een pagina geen enkele
   <h2>, dan telt heel <main>. Een parfumpagina die niet te koop is voldoet met een keuzehulp-link; een knop naar #lijkt-op telt niet.
   Aanpassing op de opdracht: geen. De regel klopt met de echte pagina's (Home heeft de keuzehulp zelf bovenaan, Voor haar en
   Voor hem een knop naar de keuzehulp in de kop, een parfumpagina de koopknop of een link naar de keuzehulp).
2. Vanaf elke vindbare pagina is een winkellink hooguit twee klikken weg.
   Meting: graaf van alle interne links (ook die in de kop en de voet) tussen de HTML-bestanden in dist/. Een pagina voldoet als ze zelf
   een winkellink heeft (een <a href> naar awin1.com of een maatkeuze met data-url naar awin1.com), of rechtstreeks linkt naar een
   pagina die er een heeft. De kop en de voet tellen mee: het menu is ook een klik. (Alleen de links in <main> tellen zou strenger zijn.)
3. Geen lijst van meer dan twaalf geuren zonder zoeken of filters.
   Meting: per <ul>/<ol> in <main> het aantal directe <li>'s met een link naar /parfums/<id>/. Meer dan 12 mag alleen als de pagina
   in <main> zoeken of filteren heeft: een <input type="search">, of een element met een data-ov-filter-, data-ov-zoekform- of
   data-lk-filter-attribuut (zo doet Voor haar het, waar de balk met zoeken en filters met JavaScript zichtbaar wordt).
   Een lijstje (<ul data-lk-lijst>, zie /lijstjes/<naam>/) met meer dan 12 geuren moet bovendien bij de eerste weergave hooguit 12
   tonen (data-zichtbaar niet groter dan 12) en de rest achter een knop hebben (data-lk-meer). De keuze "Goedkoopste eerst /
   Bekende namen eerst" (data-lk-sort) is een volgorde en geen filter en telt dus niet als filter. Wil je dat wel, zet dan
   VOLGORDE_TELT_ALS_FILTER op True.
4. Elke parfumnaam in een gids of lijstje linkt naar de parfumpagina, en een geur die te koop is heeft daar een prijs en een knop.
   a. In dist/gidsen/<naam>/ en dist/lijstjes/<naam>/ (niet de overzichten): in de zichtbare tekst van <main>, buiten <a>, zoeken we
      "merk naam" (bijvoorbeeld "Dior Sauvage"; hoofdletters, accenten, gewone en vaste spaties maken niet uit) uit data/parfums.jsonl,
      en ook "naam van merk" ("Sauvage van Dior": een korte naam met het merk erbij is net zo duidelijk, en komt in de gidsen voor).
      De naam alleen telt ook, maar alleen als hij uit minstens twee woorden of minstens acht tekens bestaat, bij maar een merk hoort
      (dus niet "Pour Homme") en geen gewoon woord of merknaam is (zie GEWONE_WOORDEN). Bij twee treffers op dezelfde plek telt de
      langste. Een vondst is een fout, tenzij in dezelfde alinea (hetzelfde blok: p, li, kop, enz.) de parfumpagina al als link
      staat of de naam al als linktekst voorkomt.
   b. Voor elk parfum in data/aanbod.json (sleutel "parfums") heeft dist/parfums/<id>/index.html een element met class "prijs" en
      een winkellink.
5. Geen pagina eindigt zonder volgende stap onderaan.
   Meting: het laatste kind-element van <main> (scripts en stijlen tellen niet) bevat een <a href> die ergens anders heen gaat, een
   element met data-start, of een formulier met een action. Een anker naar dezelfde pagina, mailto:, tel: en javascript: tellen niet,
   een knop zonder bestemming ook niet. De voet telt niet (die staat buiten <main>). Geldt voor alle HTML in dist/ behalve dist/assets/,
   maar pagina's zonder <main> (de verhuisstukken) slaan we over.
6. Elke winkellink heeft rel="sponsored nofollow", een clickref en een Umami-event.
   Meting in dist/ (alle HTML behalve dist/assets/): elke <a> met een href naar awin1.com heeft rel met sponsored en nofollow, precies een
   "clickref=" met een goede waarde (kleine letters, cijfers, streepjes, hooguit 50 tekens) in de href en een data-umami-event. Elk ander
   element met een awin1.com-adres in een attribuut (bijvoorbeeld data-url op een maatkeuze) heeft een clickref. Een awin1.com in de HTML
   op een plek die we niet kunnen lezen, is ook een fout.
   Meting in src/assets/js/*.js: elke regel die "sponsored" in een HTML-tekst zet, heeft op dezelfde regel ook data-umami-event en een
   aanroep van winkelLink( (zo doet uitslag.js het, alles op een regel). maat.js maakt zelf geen winkellinks maar past de href van de
   koopknop aan met winkelLink(...), dus daar staat geen "sponsored"; die regel is dus niet nodig. Uitslag.js zet ook de maatkeuze
   (data-url) bij elkaar; ook een regel met data-url= moet winkelLink( hebben.
7. Geen seizoensblok waarvan de datum voorbij is.
   Meting: elk element in dist/ met data-tot="JJJJ-MM-DD" waarvan de datum vóór vandaag (Europe/Amsterdam, of --datum) ligt is een fout.
   Waarschuwing (geen fout) als het eerste seizoen in inhoud/seizoen.md met tot vanaf vandaag geen bestaand lijstje heeft in
   inhoud/lijstjes/, en ook als dat seizoen binnen 14 dagen afloopt en het volgende seizoen nog geen bestaand lijstje heeft.
"""
import argparse
import html
import json
import os
import posixpath
import re
import sys
import unicodedata
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from urllib.parse import parse_qs, urlsplit

WORTEL = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SITE_HOSTS = {"parfumpicker.nl", "www.parfumpicker.nl"}
MAX_GEUREN_ZONDER_HULP = 12
MAX_ZICHTBAAR_LIJSTJE = 12
VOLGORDE_TELT_ALS_FILTER = False       # data-lk-sort (Goedkoopste eerst / Bekende namen eerst) is een volgorde, geen filter
TOON_STANDAARD = 15                    # aantal fouten per eis dat we tonen zonder --alles
CLICKREF = re.compile(r"^[a-z0-9-]{1,50}$")

# Namen van parfums die ook gewone woorden zijn (Engels of Nederlands). Die tellen alleen mee samen met het merk.
GEWONE_WOORDEN = {
    "essential", "champion", "gentleman", "adventure", "signature", "classique", "explorer", "obsession",
    "diamonds", "sunshine", "enchanted", "eternity", "notorious", "decadence", "bombshell", "contradiction",
    "euphoria", "insolence", "parisienne", "individuelle", "equipage", "moustache", "invictus", "paradoxe",
    "fahrenheit", "cristalle", "womanity", "starwalker",
}

BLOK_TAGS = {
    "p", "div", "section", "article", "aside", "header", "footer", "nav", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6",
    "figure", "figcaption", "blockquote", "table", "tr", "td", "th", "dl", "dt", "dd", "details", "summary", "form", "fieldset",
    "main", "label", "button",
}
VOID_TAGS = {"br", "img", "input", "meta", "link", "hr", "source", "wbr", "area", "base", "col", "embed", "param", "track"}
SKIP_TAGS = {"script", "style", "template", "svg"}


# ---------------------------------------------------------------------------------------------------------------
# Hulpjes: adressen, namen, datum
# ---------------------------------------------------------------------------------------------------------------

def norm(tekst):
    """Kleine letters, geen accenten, vaste spatie en rare apostrofs gelijk, losse spaties samengevoegd."""
    t = tekst.replace("\u00a0", " ").replace("\u2019", "'").replace("\u2018", "'").replace("`", "'")
    t = unicodedata.normalize("NFKD", t)
    t = "".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", t).strip().lower()


def vandaag_amsterdam():
    """De datum van vandaag in Europe/Amsterdam. Zonder tijdzonegegevens (Windows zonder tzdata) rekenen we de EU-zomertijd zelf uit."""
    nu = datetime.now(timezone.utc)
    try:
        from zoneinfo import ZoneInfo
        return nu.astimezone(ZoneInfo("Europe/Amsterdam")).date()
    except Exception:
        def laatste_zondag(jaar, maand):
            d = date(jaar, maand, 31)
            return d - timedelta(days=(d.weekday() + 1) % 7)
        begin = datetime.combine(laatste_zondag(nu.year, 3), datetime.min.time(), timezone.utc) + timedelta(hours=1)
        einde = datetime.combine(laatste_zondag(nu.year, 10), datetime.min.time(), timezone.utc) + timedelta(hours=1)
        return (nu + timedelta(hours=2 if begin <= nu < einde else 1)).date()


def is_awin(url):
    return "awin1.com" in (urlsplit(html.unescape(url or "").strip()).netloc.lower() + "/")


def oplossen_href(pagina_rel, href, bestaand):
    """Zet een href om naar (doelbestand in dist/ of None, fragment, query). Externe adressen geven (None, '', '')."""
    href = html.unescape(href or "").strip()
    if not href or href.lower().startswith(("mailto:", "tel:", "javascript:", "data:")):
        return None, "", ""
    d = urlsplit(href)
    if d.scheme in ("http", "https"):
        if d.netloc.lower() not in SITE_HOSTS:
            return None, "", ""
        pad = d.path or "/"
        basis = ""
        pad = pad.lstrip("/")
    elif d.scheme:
        return None, "", ""
    elif d.netloc:                       # //host/pad
        return None, "", ""
    else:
        pad = d.path
        basis = posixpath.dirname(pagina_rel)
        if not pad:
            return pagina_rel, d.fragment, d.query      # alleen #anker of ?query: dezelfde pagina
        if pad.startswith("/"):
            pad, basis = pad.lstrip("/"), ""
    doel = posixpath.normpath(posixpath.join(basis, pad)) if (basis or pad) else "."
    if pad.endswith("/") or doel in (".", ""):
        doel = posixpath.join("" if doel == "." else doel, "index.html")
    if doel not in bestaand and posixpath.join(doel, "index.html") in bestaand:
        doel = posixpath.join(doel, "index.html")
    return (doel if doel in bestaand else None), d.fragment, d.query


# ---------------------------------------------------------------------------------------------------------------
# De HTML lezen: een keer per pagina, alles wat de eisen nodig hebben
# ---------------------------------------------------------------------------------------------------------------

class Pagina(HTMLParser):
    def __init__(self, rel, bestaand):
        super().__init__(convert_charrefs=True)
        self.rel = rel
        self.bestaand = bestaand
        self.stack = []
        self.skip = 0
        self.skip_tag = None
        self.in_main = False
        self.heeft_main = False
        self.h2_gezien = False
        self.links = []                 # alle <a href>: dict met href, attrs, in_main, voor_h2, doel, fragment, query
        self.start_elementen = []       # data-start / data-wz in main: True als vóór de eerste h2
        self.data_tot = []
        self.andere_awin = []           # (tag, attribuut, waarde) van awin-adressen buiten <a href>
        self.main_kinderen = []         # directe kinderen van main
        self.huidig = None
        self.lijsten = []               # ul/ol in main
        self.filters = False
        self.sorteer_knoppen = False
        self.prijs_elementen = 0
        self.heeft_meer_knop = False
        self.segmenten = []             # per blok in main: (stukken [(tekst, in_link)], doelen van links, linkteksten)
        self._seg = []
        self._seg_doelen = set()
        self._seg_linkteksten = []
        self._a_diepte = 0
        self._a_tekst = []

    # -- helpers
    def _flush(self):
        if self._seg and any(not in_link and t.strip() for t, in_link in self._seg):
            self.segmenten.append((self._seg, self._seg_doelen, self._seg_linkteksten))
        self._seg, self._seg_doelen, self._seg_linkteksten = [], set(), []

    def _parent(self):
        return self.stack[-1] if self.stack else None

    # -- tags
    def handle_starttag(self, tag, attrs):
        a = {k: (v if v is not None else "") for k, v in attrs}
        if self.skip:
            if tag == self.skip_tag:
                self.skip += 1
            return
        if tag in SKIP_TAGS:
            self.skip, self.skip_tag = 1, tag
            return
        if "data-tot" in a:
            self.data_tot.append(a["data-tot"])
        for k, v in a.items():
            if "awin1.com" in v and not (tag == "a" and k == "href"):
                self.andere_awin.append((tag, k, v))
        # een niet gesloten <p> of <li> gaat dicht als er een nieuw blok of een nieuwe <li> komt
        if self.stack and self.stack[-1]["tag"] == "p" and tag in BLOK_TAGS:
            self._sluit("p")
        if tag == "li" and self.stack and self.stack[-1]["tag"] == "li":
            self._sluit("li")
        ouder = self._parent()
        nieuw_kind = None
        if tag in BLOK_TAGS and self.in_main:
            self._flush()
        if tag == "main":
            self.in_main = True
            self.heeft_main = True
        elif self.in_main:
            if ouder is not None and ouder["tag"] == "main" and tag not in VOID_TAGS:
                self.main_kinderen.append({"tag": tag, "attrs": a, "links": [], "start": False, "actions": []})
                self.huidig = len(self.main_kinderen) - 1
                nieuw_kind = self.huidig
            self._in_main_start(tag, a, ouder)
        elif tag == "a" and "href" in a:
            self._maak_link(a, in_main=False)
        if tag not in VOID_TAGS:
            self.stack.append({"tag": tag, "attrs": a, "parfum": False, "kind": nieuw_kind})
            if tag == "a" and "href" in a:
                self._a_diepte += 1
                self._a_tekst = []

    def _in_main_start(self, tag, a, ouder):
        kind = self.main_kinderen[self.huidig] if self.huidig is not None else None
        if tag == "h2":
            self.h2_gezien = True
        if "prijs" in a.get("class", "").split():
            self.prijs_elementen += 1
        if "data-start" in a or "data-wz" in a:
            self.start_elementen.append(not self.h2_gezien)
            if kind is not None:
                kind["start"] = True
        if tag == "form" and a.get("action") and kind is not None:
            kind["actions"].append(a["action"])
        if tag == "button" and a.get("formaction") and kind is not None:
            kind["actions"].append(a["formaction"])
        if tag == "input" and a.get("type", "").lower() == "search":
            self.filters = True
        if any(k.startswith(("data-ov-filter", "data-ov-zoekform", "data-lk-filter")) for k in a):
            self.filters = True
        if "data-lk-sort" in a:
            self.sorteer_knoppen = True
        if "data-lk-meer" in a:
            self.heeft_meer_knop = True
        if tag in ("ul", "ol"):
            self.lijsten.append({"tag": tag, "attrs": a, "aantal": 0})
        if tag == "a" and "href" in a:
            self._maak_link(a, in_main=True, kind=kind)

    def _maak_link(self, a, in_main, kind=None):
        doel, frag, query = oplossen_href(self.rel, a["href"], self.bestaand)
        link = {
            "href": html.unescape(a["href"]), "attrs": a, "in_main": in_main, "voor_h2": not self.h2_gezien,
            "doel": doel, "fragment": frag, "query": query, "awin": is_awin(a["href"]),
        }
        self.links.append(link)
        if in_main:
            if kind is not None:
                kind["links"].append(link)
            if doel and doel.startswith("parfums/") and doel.endswith("/index.html") and doel.count("/") == 2:
                self._seg_doelen.add(doel)
                for e in self.stack:
                    if e["tag"] == "li":
                        e["parfum"] = True

    def _sluit(self, tag):
        """Sluit het laatst geopende element met deze tag (en alles wat erin nog openstond)."""
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i]["tag"] == tag:
                while len(self.stack) > i:
                    e = self.stack.pop()
                    self._sluit_een(e)
                return

    def _sluit_een(self, e):
        tag = e["tag"]
        if tag == "a" and "href" in e["attrs"]:
            self._a_diepte -= 1
            tekst = " ".join("".join(self._a_tekst).split())
            if self.in_main and tekst:
                self._seg_linkteksten.append(norm(tekst))
        if tag == "li" and e["parfum"] and self.stack and self.stack[-1]["tag"] in ("ul", "ol") and self.in_main:
            lijst = [l for l in self.lijsten if l["attrs"] is self.stack[-1]["attrs"]]
            if lijst:
                lijst[-1]["aantal"] += 1
        if tag in BLOK_TAGS and self.in_main:
            self._flush()
        if e.get("kind") is not None and self.huidig == e["kind"]:
            self.huidig = None
        if tag == "main":
            self.in_main = False

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if self.skip:
            if tag == self.skip_tag:
                self.skip -= 1
            return
        if tag in VOID_TAGS:
            return
        self._sluit(tag)

    def handle_data(self, data):
        if self.skip or not data:
            return
        if self._a_diepte:
            self._a_tekst.append(data)
        if self.in_main:
            self._seg.append((data, self._a_diepte > 0))

    # -- afgeleide eigenschappen
    def winkel_links(self):
        return [l for l in self.links if l["awin"]]

    def heeft_winkel(self):
        return bool(self.winkel_links()) or any(k == "data-url" and is_awin(v) for _, k, v in self.andere_awin)


class Site:
    def __init__(self, dist, vandaag):
        self.dist = dist
        self.vandaag = vandaag
        self.html = {}
        for map_, _mappen, bestanden in os.walk(dist):
            rel_map = os.path.relpath(map_, dist).replace(os.sep, "/")
            if rel_map == "assets" or rel_map.startswith("assets/"):
                continue
            for fn in bestanden:
                if fn.endswith(".html"):
                    self.html[posixpath.normpath(posixpath.join(rel_map, fn))] = os.path.join(map_, fn)
        self.bestaand = set(self.html)
        self.paginas = {}
        for rel in sorted(self.html):
            with open(self.html[rel], encoding="utf-8") as f:
                inhoud = f.read()
            p = Pagina(rel, self.bestaand)
            p.feed(inhoud)
            p.close()
            p.ruw_awin = inhoud.count("awin1.com")
            self.paginas[rel] = p
        self.vindbaar = self._sitemap()
        self.parfums = self._lees_jsonl(os.path.join(WORTEL, "data", "parfums.jsonl"))
        self.aanbod = self._lees_json(os.path.join(WORTEL, "data", "aanbod.json")).get("parfums", {})

    def _sitemap(self):
        pad = os.path.join(self.dist, "sitemap.xml")
        if not os.path.exists(pad):
            return []
        with open(pad, encoding="utf-8") as f:
            urls = re.findall(r"<loc>\s*([^<]+?)\s*</loc>", f.read())
        uit = []
        for u in urls:
            doel, _, _ = oplossen_href("index.html", u, self.bestaand)
            if doel:
                uit.append(doel)
        return uit

    @staticmethod
    def _lees_jsonl(pad):
        if not os.path.exists(pad):
            return []
        with open(pad, encoding="utf-8") as f:
            return [json.loads(r) for r in f if r.strip()]

    @staticmethod
    def _lees_json(pad):
        if not os.path.exists(pad):
            return {}
        with open(pad, encoding="utf-8") as f:
            return json.load(f)


# ---------------------------------------------------------------------------------------------------------------
# Meldingen
# ---------------------------------------------------------------------------------------------------------------

def waar_oplossen(rel):
    """Waar los je een fout op een pagina op? Op basis van het soort pagina."""
    if rel.startswith("parfums/"):
        return "de parfumpagina wordt gebouwd in build.py (functie voor de parfumpagina, bij koop_info en winkel_link)"
    if rel.startswith("lijstjes/") and rel != "lijstjes/index.html":
        return "inhoud/lijstjes/<naam>.md voor de tekst, lijstjes.py en build.py (het lijstje) voor de opbouw"
    if rel.startswith("gidsen/") and rel != "gidsen/index.html":
        return "inhoud/artikelen/<naam>.md voor de tekst, artikelen.py en build.py voor de opbouw van de gids"
    if rel in ("over-ons/index.html", "faq/index.html"):
        return "inhoud/" + rel.split("/")[0] + ".md voor de tekst, build.py voor de opbouw"
    return "build.py (de functie die deze pagina bouwt)"


def fout(rel, wat, oplossen=None):
    return f"{rel}: {wat}. Oplossen: {oplossen or waar_oplossen(rel)}."


# ---------------------------------------------------------------------------------------------------------------
# Eis 1: eerste scherm heeft een knop naar de keuzehulp of de winkel
# ---------------------------------------------------------------------------------------------------------------

def is_keuzehulp_link(link):
    """Een link naar de Home (index.html) met #vak of met een query (?voor=haar, ?van=gids, ...)."""
    return link["doel"] == "index.html" and (link["fragment"] == "vak" or bool(link["query"]))


def eis1(site):
    """Eerste scherm op 390 px heeft een knop naar de keuzehulp of de winkel."""
    fouten = []
    for rel in site.vindbaar:
        p = site.paginas[rel]
        if not p.heeft_main:
            fouten.append(fout(rel, "de pagina heeft geen <main>, dus geen eerste scherm om te meten"))
            continue
        if any(p.start_elementen):
            continue
        if any(l["in_main"] and l["voor_h2"] and (l["awin"] or is_keuzehulp_link(l)) for l in p.links):
            continue
        extra = ""
        if rel.startswith("parfums/"):
            extra = " (een knop naar #lijkt-op telt niet)"
        fouten.append(fout(
            rel,
            "in het bovenste blok van <main> (vóór de eerste <h2>) staat geen link naar de keuzehulp of de winkel" + extra,
            waar_oplossen(rel) + "; zet in het bovenste blok een link naar ../index.html?van=<naam>#vak met data-start, of een winkellink"))
    return fouten


# ---------------------------------------------------------------------------------------------------------------
# Eis 2: winkellink hooguit twee klikken weg
# ---------------------------------------------------------------------------------------------------------------

def eis2(site):
    """Vanaf elke vindbare pagina is een winkellink hooguit twee klikken weg."""
    fouten = []
    met_winkel = {rel for rel, p in site.paginas.items() if p.heeft_winkel()}
    buren = {rel: {l["doel"] for l in p.links if l["doel"] and l["doel"] != rel} for rel, p in site.paginas.items()}
    for rel in site.vindbaar:
        if rel in met_winkel or buren[rel] & met_winkel:
            continue
        # hoe ver weg is de dichtstbijzijnde winkellink? (breedte eerst, tot 6 klikken)
        afstand, rij, gezien = None, {rel}, {rel}
        for stap in range(1, 6):
            volgende = set()
            for r in rij:
                volgende |= buren.get(r, set())
            volgende -= gezien
            if volgende & met_winkel:
                afstand = stap + 1
                break
            gezien |= volgende
            rij = volgende
            if not rij:
                break
        wat = (f"de dichtstbijzijnde winkellink is {afstand} klikken weg" if afstand
               else "vanaf deze pagina is binnen 6 klikken geen winkellink te bereiken")
        fouten.append(fout(rel, wat + " (hooguit 2)", waar_oplossen(rel) + "; link naar een pagina met een winkellink, of zet er zelf een winkellink of keuzehulp op"))
    return fouten


# ---------------------------------------------------------------------------------------------------------------
# Eis 3: geen lijst van meer dan twaalf geuren zonder zoeken of filters
# ---------------------------------------------------------------------------------------------------------------

def eis3(site):
    """Geen lijst van meer dan twaalf geuren zonder zoeken of filters."""
    fouten = []
    for rel, p in sorted(site.paginas.items()):
        for lijst in p.lijsten:
            n = lijst["aantal"]
            if n <= MAX_GEUREN_ZONDER_HULP:
                continue
            hulp = p.filters or (VOLGORDE_TELT_ALS_FILTER and p.sorteer_knoppen)
            is_lijstje = "data-lk-lijst" in lijst["attrs"]
            if is_lijstje:
                try:
                    zichtbaar = int(lijst["attrs"].get("data-zichtbaar", "") or 10 ** 6)
                except ValueError:
                    zichtbaar = 10 ** 6
                if zichtbaar > MAX_ZICHTBAAR_LIJSTJE or not p.heeft_meer_knop:
                    fouten.append(fout(rel, f"een lijstje met {n} geuren toont er bij de eerste weergave {zichtbaar if zichtbaar < 10**6 else 'alle'} "
                                            f"en heeft {'geen' if not p.heeft_meer_knop else 'wel een'} knop voor de rest (hooguit {MAX_ZICHTBAAR_LIJSTJE} tonen, de rest achter data-lk-meer)",
                                       "lijstje-opbouw in build.py (data-zichtbaar, data-lk-meer) en src/assets/js/lijst.js"))
                    continue
                if not hulp:
                    fouten.append(fout(rel, f"een lijstje met {n} geuren (12 zichtbaar, de rest achter een knop) heeft geen zoekveld of filters; "
                                            "de keuze Goedkoopste eerst / Bekende namen eerst is een volgorde, geen filter",
                                       "zet een zoekveld of filters op het lijstje (build.py, lijstjepagina), of kort het lijstje in tot 12 geuren"))
                continue
            if not hulp:
                fouten.append(fout(rel, f"een lijst met {n} geuren heeft geen zoekveld of filters in <main>",
                                   waar_oplossen(rel) + "; voeg zoeken of filters toe, of kort de lijst in tot 12 geuren"))
    return fouten


# ---------------------------------------------------------------------------------------------------------------
# Eis 4: elke parfumnaam linkt, en wat te koop is heeft prijs en knop
# ---------------------------------------------------------------------------------------------------------------

def parfum_zoekpatroon(parfums):
    """(patroon, sleutel -> {parfum-ids}) voor 'merk naam' en voor veilige losse namen."""
    per_naam = {}
    for p in parfums:
        per_naam.setdefault(norm(p["naam"]), set()).add(p["merk"])
    merken = {norm(p["merk"]) for p in parfums}
    sleutels = {}
    for p in parfums:
        merk, naam = norm(p["merk"]), norm(p["naam"])
        if not naam:
            continue
        sleutels.setdefault(f"{merk} {naam}", set()).add(p["id"])
        sleutels.setdefault(f"{naam} van {merk}", set()).add(p["id"])      # "Sauvage van Dior" is ook een duidelijke vermelding
        veilig = (len(naam.split()) >= 2 or len(naam) >= 8) and len(per_naam[naam]) == 1 and naam not in merken and naam not in GEWONE_WOORDEN
        if veilig:
            sleutels.setdefault(naam, set()).add(p["id"])
    lijst = sorted(sleutels, key=len, reverse=True)
    patroon = re.compile(r"(?<![a-z0-9])(?:" + "|".join(re.escape(s) for s in lijst) + r")(?![a-z0-9])") if lijst else None
    return patroon, sleutels


def eis4(site):
    """Elke parfumnaam in een gids of lijstje linkt naar de parfumpagina; een geur die te koop is heeft prijs en knop."""
    fouten = []
    patroon, sleutels = parfum_zoekpatroon(site.parfums)
    naam_van = {p["id"]: f'{p["merk"]} {p["naam"]}' for p in site.parfums}
    for rel, p in sorted(site.paginas.items()):
        m = re.match(r"(gidsen|lijstjes)/[^/]+/index\.html$", rel)
        if not m or not patroon:
            continue
        gemeld = set()
        for stukken, doelen, linkteksten in p.segmenten:
            linkt_naar = {d.split("/")[1] for d in doelen}
            # elk stuk linktekst wordt een \x00: zo valt een naam nooit half in en half buiten een link
            tekst = norm("".join("\x00" if in_link else t for t, in_link in stukken))
            for tr in patroon.finditer(tekst):
                sleutel = tr.group(0)
                ids = sleutels[sleutel]
                if ids & linkt_naar:
                    continue
                if any(sleutel in lt for lt in linkteksten):
                    continue
                if sleutel in gemeld:
                    continue
                gemeld.add(sleutel)
                voorbeeld = naam_van[sorted(ids)[0]]
                fouten.append(fout(
                    rel, f"'{sleutel}' (parfum: {voorbeeld}) staat in de tekst zonder link naar /parfums/{sorted(ids)[0]}/ (in: ...{tekst[max(0, tr.start()-30):tr.end()+30].replace(chr(0), '')}...)",
                    "zet de naam als link in de tekst: " + ("inhoud/artikelen/<naam>.md" if m.group(1) == "gidsen" else "inhoud/lijstjes/<naam>.md")))
    # b. te koop betekent prijs en knop
    for pid in sorted(site.aanbod):
        rel = f"parfums/{pid}/index.html"
        p = site.paginas.get(rel)
        if p is None:
            fouten.append(fout(rel, "dit parfum staat in data/aanbod.json maar de pagina bestaat niet in dist/", "build.py (parfumpagina's) en data/parfums.jsonl"))
            continue
        ontbreekt = []
        if not p.prijs_elementen:
            ontbreekt.append("prijs (element met class 'prijs')")
        if not p.winkel_links():
            ontbreekt.append("winkellink")
        if ontbreekt:
            fouten.append(fout(rel, "te koop volgens data/aanbod.json, maar de pagina heeft geen " + " en geen ".join(ontbreekt)))
    return fouten


# ---------------------------------------------------------------------------------------------------------------
# Eis 5: geen pagina eindigt zonder volgende stap
# ---------------------------------------------------------------------------------------------------------------

def gaat_ergens_heen(link, pagina_rel):
    href = link["href"].strip()
    if not href or href.lower().startswith(("mailto:", "tel:", "javascript:")):
        return False
    if link["doel"] is None:
        return not href.startswith("#")      # een extern adres (winkel, andere site)
    return link["doel"] != pagina_rel        # naar een andere pagina van ons


def eis5(site):
    """Geen pagina eindigt zonder volgende stap onderaan."""
    fouten = []
    for rel, p in sorted(site.paginas.items()):
        if not p.heeft_main:
            continue
        if not p.main_kinderen:
            fouten.append(fout(rel, "<main> is leeg, dus er staat geen volgende stap"))
            continue
        laatste = p.main_kinderen[-1]
        if laatste["start"] or any(a and not a.startswith("#") for a in laatste["actions"]):
            continue
        if any(gaat_ergens_heen(l, rel) for l in laatste["links"]):
            continue
        klas = laatste["attrs"].get("class", "")
        fouten.append(fout(rel, f"het laatste blok van <main> (<{laatste['tag']}{' class=' + repr(klas) if klas else ''}>) heeft geen link of knop die ergens heen gaat"))
    return fouten


# ---------------------------------------------------------------------------------------------------------------
# Eis 6: winkellinks hebben rel, clickref en Umami-event
# ---------------------------------------------------------------------------------------------------------------

def clickref_ok(url):
    q = parse_qs(urlsplit(html.unescape(url)).query, keep_blank_values=True)
    waarden = q.get("clickref", [])
    return len(waarden) == 1 and bool(CLICKREF.match(waarden[0]))


def eis6(site):
    """Elke winkellink heeft rel='sponsored nofollow', een clickref en een Umami-event."""
    fouten = []
    for rel, p in sorted(site.paginas.items()):
        ontbreekt_per_soort = {}
        for l in p.winkel_links():
            a = l["attrs"]
            mist = []
            rels = a.get("rel", "").lower().split()
            if "sponsored" not in rels or "nofollow" not in rels:
                mist.append("rel='sponsored nofollow'")
            if not clickref_ok(l["href"]):
                mist.append("een (goede) clickref")
            if "data-umami-event" not in a:
                mist.append("data-umami-event")
            if mist:
                ontbreekt_per_soort.setdefault(", ".join(mist), []).append(l["href"])
        for mist, hrefs in ontbreekt_per_soort.items():
            fouten.append(fout(rel, f"{len(hrefs)} winkellink(s) zonder {mist}, bijvoorbeeld {hrefs[0][:80]}",
                               "de plek waar de winkellink wordt gebouwd (build.py: winkel_link en de knop-HTML, of src/assets/js/uitslag.js)"))
        for tag, attr, waarde in p.andere_awin:
            if not clickref_ok(waarde):
                fouten.append(fout(rel, f"<{tag} {attr}> heeft een winkeladres zonder (goede) clickref: {waarde[:80]}",
                                   "build.py (maatkeuze/koopzone) of src/assets/js/uitslag.js; gebruik winkel_link / winkelLink"))
        geteld = len(p.winkel_links()) + len(p.andere_awin)
        if p.ruw_awin > geteld:
            fouten.append(fout(rel, f"er staat {p.ruw_awin - geteld} keer 'awin1.com' op een plek die we niet kunnen controleren (geen href of attribuut)",
                               "kijk waar de pagina dit adres zet; gebruik een gewone <a href> met rel, clickref en data-umami-event"))
    # de JavaScript-bronnen
    js_map = os.path.join(WORTEL, "src", "assets", "js")
    if os.path.isdir(js_map):
        for fn in sorted(os.listdir(js_map)):
            if not fn.endswith(".js"):
                continue
            with open(os.path.join(js_map, fn), encoding="utf-8") as f:
                for nr, regel in enumerate(f, 1):
                    mist = []
                    if "sponsored" in regel:
                        if "data-umami-event" not in regel:
                            mist.append("data-umami-event")
                        if "winkelLink(" not in regel:
                            mist.append("een aanroep van winkelLink(")
                    elif re.search(r"data-url\s*=\s*\\?[\"']", regel) and "winkelLink(" not in regel:
                        mist.append("een aanroep van winkelLink( (de maatkeuze met data-url)")
                    if mist:
                        fouten.append(f"src/assets/js/{fn} regel {nr}: de regel bouwt een winkellink zonder " + " en zonder ".join(mist)
                                      + f". Oplossen: gebruik PPMeet.winkelLink(url, plek) en zet data-umami-event erbij (zie uitslag.js).")
    return fouten


# ---------------------------------------------------------------------------------------------------------------
# Eis 7: geen seizoensblok met een datum die voorbij is
# ---------------------------------------------------------------------------------------------------------------

def lees_seizoenen():
    pad = os.path.join(WORTEL, "inhoud", "seizoen.md")
    if not os.path.exists(pad):
        return []
    with open(pad, encoding="utf-8") as f:
        tekst = re.sub(r"<!--.*?-->", "", f.read(), flags=re.S)
    seizoenen = []
    for blok in re.split(r"(?m)^##\s+", tekst)[1:]:
        regels = blok.splitlines()
        s = {"naam": regels[0].strip()}
        for r in regels[1:]:
            m = re.match(r"\s*([a-z]+)\s*:\s*(.*)$", r)
            if m:
                s[m.group(1)] = m.group(2).strip()
        s["lijstjes"] = [x.strip() for x in s.get("lijstjes", "").split(",") if x.strip()]
        seizoenen.append(s)
    return seizoenen


def eis7(site, waarschuwingen):
    """Geen seizoensblok waarvan de datum voorbij is."""
    fouten = []
    for rel, p in sorted(site.paginas.items()):
        for tot in sorted(set(p.data_tot)):
            try:
                d = date.fromisoformat(tot.strip())
            except ValueError:
                fouten.append(fout(rel, f"data-tot='{tot}' is geen datum (JJJJ-MM-DD)", "inhoud/seizoen.md (tot:)"))
                continue
            if d < site.vandaag:
                fouten.append(fout(rel, f"een seizoensblok met data-tot='{tot}' terwijl het {site.vandaag.isoformat()} is",
                                   "bouw opnieuw (python build.py) of zet het volgende seizoen klaar in inhoud/seizoen.md"))
    # waarschuwingen: ligt het volgende seizoen klaar?
    lijstjes_map = os.path.join(WORTEL, "inhoud", "lijstjes")
    bestaan = {fn[:-3] for fn in os.listdir(lijstjes_map)} if os.path.isdir(lijstjes_map) else set()
    seizoenen = []
    for s in lees_seizoenen():
        try:
            s["datum"] = date.fromisoformat(s.get("tot", ""))
        except ValueError:
            waarschuwingen.append(f"inhoud/seizoen.md: seizoen '{s['naam']}' heeft geen goede datum bij 'tot' (JJJJ-MM-DD)")
            continue
        seizoenen.append(s)
    komend = [s for s in seizoenen if s["datum"] >= site.vandaag]
    if not komend:
        waarschuwingen.append("inhoud/seizoen.md: er is geen seizoen met een datum vanaf vandaag; de site toont 'Lijstjes om uit te kiezen'. Zet het volgende seizoen klaar")
    else:
        eerste = komend[0]
        if not [x for x in eerste["lijstjes"] if x in bestaan]:
            waarschuwingen.append(f"inhoud/seizoen.md: het seizoen '{eerste['naam']}' (tot {eerste['tot']}) heeft geen bestaand lijstje; "
                                  "maak eerst het lijstje in inhoud/lijstjes/ en zet de naam bij 'lijstjes:'")
        elif (eerste["datum"] - site.vandaag).days <= 14:
            volgende = komend[1] if len(komend) > 1 else None
            if volgende is None:
                waarschuwingen.append(f"inhoud/seizoen.md: '{eerste['naam']}' loopt af op {eerste['tot']} en er staat geen volgend seizoen klaar")
            elif not [x for x in volgende["lijstjes"] if x in bestaan]:
                waarschuwingen.append(f"inhoud/seizoen.md: '{eerste['naam']}' loopt af op {eerste['tot']}, en het volgende seizoen '{volgende['naam']}' "
                                      "heeft nog geen bestaand lijstje (de site slaat het dan over). Maak eerst het lijstje")
    return fouten


# ---------------------------------------------------------------------------------------------------------------
# Hoofdprogramma
# ---------------------------------------------------------------------------------------------------------------

EISEN = [
    (1, "Eerste scherm op 390 px heeft een knop naar de keuzehulp of de winkel", eis1,
     "Per vindbare pagina: in <main> vóór de eerste <h2> staat een link naar de keuzehulp (Home met #vak of een query), een winkellink "
     "(awin1.com) of een element met data-start of data-wz. De knop in de paginakop telt niet. #lijkt-op telt niet."),
    (2, "Vanaf elke vindbare pagina is een winkellink hooguit twee klikken weg", eis2,
     "Graaf van alle interne links in dist/. Een pagina voldoet als ze zelf een winkellink heeft of rechtstreeks linkt naar een pagina met een winkellink."),
    (3, "Geen lijst van meer dan twaalf geuren zonder zoeken of filters", eis3,
     "Per <ul>/<ol> in <main>: de directe <li>'s met een link naar /parfums/<id>/. Meer dan 12 mag alleen met een zoekveld of filters in <main> "
     "(input type=search, data-ov-filter-, data-ov-zoekform-, data-lk-filter-). Een lijstje (data-lk-lijst) toont bovendien hooguit 12 "
     "(data-zichtbaar) met de rest achter data-lk-meer. De volgordekeuze (data-lk-sort) is geen filter."),
    (4, "Elke parfumnaam in een gids of lijstje linkt, en een geur die te koop is heeft prijs en knop", eis4,
     "In /gidsen/<naam>/ en /lijstjes/<naam>/: 'merk naam' (en veilige losse namen van minstens twee woorden of acht tekens) uit parfums.jsonl "
     "in de tekst buiten een link is een fout, tenzij de parfumpagina in dezelfde alinea al als link staat. Voor elk parfum in aanbod.json "
     "heeft de parfumpagina een element met class 'prijs' en een winkellink."),
    (5, "Geen pagina eindigt zonder volgende stap onderaan", eis5,
     "Het laatste kind-element van <main> bevat een <a href> naar een andere pagina of een extern adres (geen #anker, mailto:, tel:), een element met "
     "data-start of een formulier met action. De voet telt niet. Pagina's zonder <main> slaan we over."),
    (6, "Elke winkellink heeft rel sponsored nofollow, een clickref en een Umami-event", eis6,
     "In dist/: elke <a> naar awin1.com heeft rel met sponsored en nofollow, een clickref= (kleine letters, cijfers, streepjes, hooguit 50) en "
     "data-umami-event; andere awin-adressen in attributen (data-url) hebben een clickref. In src/assets/js/*.js: elke regel met 'sponsored' "
     "heeft ook data-umami-event en winkelLink( ; elke regel met data-url= heeft winkelLink( ."),
    (7, "Geen seizoensblok waarvan de datum voorbij is", eis7,
     "Elk element in dist/ met data-tot='JJJJ-MM-DD' vóór vandaag (Europe/Amsterdam, of --datum) is een fout. Waarschuwing als het eerste "
     "komende seizoen in inhoud/seizoen.md geen bestaand lijstje heeft, of als het volgende seizoen dat niet heeft en het eerste binnen 14 dagen afloopt."),
]


def main(argv=None):
    ap = argparse.ArgumentParser(description="Controleert de harde eisen uit de marketingbril (hoofdstuk 3) op dist/.")
    ap.add_argument("--uitleg", action="store_true", help="print per eis hoe hij gemeten wordt en stop")
    ap.add_argument("--datum", metavar="JJJJ-MM-DD", help="doe alsof het deze dag is (eis 7)")
    ap.add_argument("--alles", action="store_true", help=f"toon alle fouten (anders de eerste {TOON_STANDAARD} per eis)")
    ap.add_argument("--dist", metavar="PAD", default=os.path.join(WORTEL, "dist"), help="de map met de gebouwde site (standaard dist/)")
    args = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

    if args.uitleg:
        for nr, titel, _, uitleg in EISEN:
            print(f"Eis {nr}. {titel}\n    {uitleg}\n")
        return 0

    try:
        vandaag = date.fromisoformat(args.datum) if args.datum else vandaag_amsterdam()
    except ValueError:
        print("--datum moet de vorm JJJJ-MM-DD hebben, bijvoorbeeld 2026-12-31")
        return 2
    if not os.path.isdir(args.dist):
        print(f"Geen dist-map gevonden op {args.dist}. Draai eerst: python build.py")
        return 2

    site = Site(args.dist, vandaag)
    if not site.vindbaar:
        print("Geen adressen gevonden in dist/sitemap.xml; kan de vindbare pagina's niet bepalen.")
        return 2
    print(f"{len(site.paginas)} HTML-bestanden gelezen, {len(site.vindbaar)} vindbare pagina's (sitemap), vandaag is {vandaag.isoformat()}")

    waarschuwingen = []
    totaal = 0
    for nr, titel, functie, _ in EISEN:
        fouten = functie(site, waarschuwingen) if nr == 7 else functie(site)
        totaal += len(fouten)
        print(f"\nEis {nr}. {titel}: " + ("goed" if not fouten else f"{len(fouten)} fout(en)"))
        grens = len(fouten) if args.alles else TOON_STANDAARD
        for f in fouten[:grens]:
            print("  - " + f)
        if len(fouten) > grens:
            print(f"  ... en nog {len(fouten) - grens} (gebruik --alles om ze allemaal te zien)")
    if waarschuwingen:
        print("\nWaarschuwingen (geen fout, wel kijken):")
        for w in waarschuwingen:
            print("  - " + w)
    print(f"\n{totaal} fout(en) in totaal" if totaal else "\nAlle eisen zijn goed.")
    return 1 if totaal else 0


if __name__ == "__main__":
    sys.exit(main())
