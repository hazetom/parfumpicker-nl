#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ParfumPicker.nl - statische site generator (geen build-framework nodig op de hosting).
Alle interne links zijn RELATIEF (met index.html-suffix) zodat de site zowel op een
echte server als lokaal via dubbelklikken (file://) werkt."""
import json, os, re, html, shutil, unicodedata
import artikelen, lijstjes, uitleg, iconen

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, "dist")
DATA_FILE = os.path.join(ROOT, "data", "parfums.jsonl")
AANBOD_FILE = os.path.join(ROOT, "data", "aanbod.json")
SITE_URL = "https://parfumpicker.nl"
DEEL_BEELD = SITE_URL + "/assets/img/deel.jpg"
# Waar de gidsen en lijstjes staan. Overal deze twee constanten (en gids_href); oude adressen staan in data/doorverwijzingen.json.
GIDS_PAD = "/gidsen/"
LIJSTJE_PAD = "/lijstjes/"
ASSET_VERSION = "2026-12-20-meten-2"  # ophogen bij elke CSS/JS-wijziging om browsercaches te forceren te verversen

# Bronbestanden (JS, CSS, fonts, afbeeldingen) staan in src/assets en worden naar dist/assets gekopieerd.
# Eerst opruimen, zodat bestanden die uit src zijn verdwenen ook uit dist verdwijnen.
shutil.rmtree(os.path.join(DIST, "assets"), ignore_errors=True)
shutil.copytree(os.path.join(ROOT, "src", "assets"), os.path.join(DIST, "assets"), dirs_exist_ok=True)
# Losse stijlbestanden naast style.css (bijv. css/overzicht.css) worden in vaste volgorde achter style.css geplakt.
# Zo kan elk onderdeel zijn eigen bestand hebben en blijft het één stylesheet voor de bezoeker.
_css_map = os.path.join(DIST, "assets", "css")
_extra_css = sorted(n for n in os.listdir(_css_map) if n.endswith(".css") and n != "style.css")
if _extra_css:
    with open(os.path.join(_css_map, "style.css"), "a", encoding="utf-8") as _f:
        for _n in _extra_css:
            with open(os.path.join(_css_map, _n), encoding="utf-8") as _g:
                _f.write(f"\n/* ---- {_n} ---- */\n" + _g.read())
# browsers en telefoons vragen deze twee ook zonder link op in de root (logo: zie scripts/logo.py)
for _naam in ("favicon.ico", "apple-touch-icon.png"):
    shutil.copy2(os.path.join(ROOT, "src", "assets", "img", "logo", _naam), os.path.join(DIST, _naam))

def load_data():
    items = []
    with open(DATA_FILE, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                items.append(json.loads(line))
    # Aanbod (data/aanbod.json, gemaakt door scripts/update_feed.py): de link van de goedkoopste
    # maat op voorraad en de foto komen zo bij elk parfum dat te koop is.
    with open(AANBOD_FILE, encoding="utf-8") as f:
        aanbod = json.load(f).get("parfums", {})
    for p in items:
        a = aanbod.get(p["id"])
        if a and a.get("maten"):
            goedkoopste = min(a["maten"], key=lambda m: (m["prijs"], m["ml"]))
            p["affiliate_url"] = goedkoopste["url"]
            if a.get("foto"):
                p["afbeelding_url"] = a["foto"]
    return items

PERFUMES = load_data()
BY_ID = {p["id"]: p for p in PERFUMES}

def _lees_json(naam):
    with open(os.path.join(ROOT, "data", naam), encoding="utf-8") as f:
        return json.load(f)

# ---------- doorverwijzingen (data/doorverwijzingen.json): oud adres naar nieuw adres ----------
DOORVERWIJZINGEN = _lees_json("doorverwijzingen.json").get("doorverwijzingen", {})
# Een parfum dat naar een ander parfum gaat, werkt ook in oude gedeelde links van de keuzehulp (?geur=oud-id): zie adres.js.
ID_ALIAS = {}
for _oud, _nieuw in DOORVERWIJZINGEN.items():
    _mo, _mn = re.fullmatch(r"/parfums/([a-z0-9-]+)/", _oud), re.fullmatch(r"/parfums/([a-z0-9-]+)/", _nieuw)
    if _mo and _mn:
        if _mn.group(1) not in BY_ID:
            raise SystemExit(f"doorverwijzing {_oud} gaat naar {_nieuw}, maar dat parfum staat niet in data/parfums.jsonl")
        if _mo.group(1) in BY_ID:
            raise SystemExit(f"doorverwijzing {_oud}: dat parfum staat nog in data/parfums.jsonl, haal het daar weg of uit data/doorverwijzingen.json")
        ID_ALIAS[_mo.group(1)] = _mn.group(1)

# ---------- bezoekersteller (data/teller.json): leeg website_id = niets op de pagina's ----------
TELLER = _lees_json("teller.json")
TELLER_AAN = bool((TELLER.get("website_id") or "").strip())
# Voor Umami: de zoekterm uit Alle geuren (?zoek=...) gaat niet mee met de paginaweergave; die telt al schoongemaakt als event zoekwoord.
# UTM en andere parameters blijven (data-before-send, zie Umami-docs).
TELLER_VOOR = ('<script>window.ppVoorUmami=function(t,p){try{if(p&&p.url){var u=new URL(p.url,location.origin);if(u.searchParams.has("zoek")){u.searchParams.delete("zoek");'
               'p.url=u.pathname+(u.search||"")+u.hash}}}catch(e){}return p}</script>')
TELLER_TAG = (TELLER_VOOR + f'<script defer src="{html.escape(TELLER["script"], quote=True)}" data-website-id="{html.escape(TELLER["website_id"].strip(), quote=True)}" '
              f'data-domains="parfumpicker.nl" data-before-send="ppVoorUmami"></script>') if TELLER_AAN else ""

# ---------- A/B-tests (data/tests.json, uitleg in docs/tests.md): alles uit = niets op de pagina's ----------
def _lees_tests():
    tests = _lees_json("tests.json").get("tests", [])
    namen = set()
    for t in tests:
        naam = t.get("naam", "")
        if not re.fullmatch(r"[a-z][a-z0-9-]{0,29}", naam):
            raise SystemExit(f"data/tests.json: de naam '{naam}' mag alleen kleine letters, cijfers en streepjes hebben, en hooguit 30 tekens")
        if naam in namen:
            raise SystemExit(f"data/tests.json: de test '{naam}' staat twee keer in het bestand")
        namen.add(naam)
        v = t.get("varianten")
        if not (isinstance(v, list) and 2 <= len(v) <= 5 and all(isinstance(x, str) and re.fullmatch(r"[a-z0-9]{1,12}", x) for x in v) and len(set(v)) == len(v)):
            raise SystemExit(f"data/tests.json: test '{naam}': varianten moeten 2 tot 5 verschillende woorden zijn (kleine letters en cijfers), de eerste is de huidige situatie")
        g = t.get("gewichten")
        if g is not None and not (isinstance(g, list) and len(g) == len(v) and all(isinstance(x, int) and not isinstance(x, bool) and x > 0 for x in g)):
            raise SystemExit(f"data/tests.json: test '{naam}': gewichten moeten hele getallen boven nul zijn, even veel als varianten")
        if not isinstance(t.get("aan"), bool):
            raise SystemExit(f"data/tests.json: test '{naam}': 'aan' moet true of false zijn")
        if not (t.get("omschrijving") or "").strip():
            raise SystemExit(f"data/tests.json: test '{naam}': schrijf bij 'omschrijving' wat we willen weten")
    return tests

AB_TESTS_AAN = [t for t in _lees_tests() if t["aan"]]

def ab_kop_html():
    """Het scriptje in <head> dat per bezoeker een variant kiest. Leeg als geen enkele test aan staat: dan komt er niets in de pagina."""
    if not AB_TESTS_AAN:
        return ""
    with open(os.path.join(ROOT, "src", "ab", "kop.js"), encoding="utf-8") as f:
        bron = f.read()
    # de uitleg bovenaan hoeft niet mee naar elke pagina
    bron = re.sub(r"^/\*.*?\*/\s*", "", bron, count=1, flags=re.S)
    data = json.dumps([[t["naam"], t["varianten"], t.get("gewichten")] for t in AB_TESTS_AAN], separators=(",", ":"))
    return "<script>" + bron.replace("__AB_TESTS__", data).strip() + "</script>\n"

AB_KOP = ab_kop_html()

# ---------- relatieve links ----------
def depth_base(path):
    segs = [s for s in path.split("/") if s]
    return "../" * len(segs)

def rel(target, base):
    """Zet een absoluut site-pad (bv. '/uitslag/', '/assets/css/style.css', '/#vak', '/lijstjes/#lijsten')
    om naar een relatief pad t.o.v. de huidige pagina, met index.html-suffix voor mappen."""
    frag = ""
    if "#" in target:
        target, frag = target.split("#", 1)
        frag = "#" + frag
    if target in ("", "/"):
        return base + "index.html" + frag
    t = target.lstrip("/")
    last = t.rsplit("/", 1)[-1]
    if "." in last:  # bestand met extensie: assets/css/style.css, sitemap.xml, ...
        return base + t + frag
    if not t.endswith("/"):
        t += "/"
    return base + t + "index.html" + frag

# Sprite met de tekeningen die op elke pagina kunnen voorkomen (pijl, flesje voor de terugval van een productfoto,
# vrachtwagen bij de levertijd, het cadeautje bij Deze geur als cadeau, en delen, bericht en mail bij Stuur door; Lucide-iconen).
SPRITE = '''<svg class="sprite" aria-hidden="true" focusable="false">
  <symbol id="fles" viewBox="0 0 60 90"><g fill="none" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"><rect x="24" y="3" width="12" height="11" rx="2.5"/><rect x="20.5" y="14" width="19" height="6.5" rx="1"/><path d="M24 20.5V23c0 3.5-16 3-16 9.5V82q0 5 5 5h34q5 0 5-5V32.5c0-6.5-16-6-16-9.5v-2.5"/><rect x="17" y="50" width="26" height="16"/></g></symbol>
  <symbol id="zoek-loep" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.35-4.35"/></g></symbol>
  <symbol id="zoek-kruis" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="pijl" viewBox="0 0 24 24"><path d="M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="levering" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></g></symbol>
  <symbol id="cadeau" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/></g></symbol>
  <symbol id="delen" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/></g></symbol>
  <symbol id="bericht" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></g></symbol>
  <symbol id="mail" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></g></symbol>
</svg>'''

def icon(name):
    if name == "arrow":
        return '<svg aria-hidden="true"><use href="#pijl"/></svg>'
    return ""

def esc(s):
    return html.escape(str(s), quote=True)

def euro(v):
    return "€\u00a0" + f"{v:.2f}".replace(".", ",")   # vaste spatie: het euroteken blijft bij het bedrag

def fmt_ml(v):
    return f"{v:g}".replace(".", ",")

MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"]
def datum_nl(iso):
    j, m, d = (int(x) for x in iso.split("-"))
    return f"{d} {MAANDEN[m - 1]}"

def sorteersleutel(tekst):
    return unicodedata.normalize("NFKD", tekst).encode("ascii", "ignore").decode().lower()

print(f"Dataset geladen: {len(PERFUMES)} parfums")

# ---------- foto's (data/fotos.json: avif, webp en jpg in 480, 960 en 1600 breed) ----------
FOTOS = {f["slug"]: f for f in _lees_json("fotos.json")["fotos"]}

def foto_html(slug, sizes, base, klasse="", eager=False, alt=None):
    """Een <picture> uit data/fotos.json: avif, webp en jpg, srcset, sizes, width en height.
    De alttekst is de beschrijving van de foto. Alles laadt lazy, behalve de foto bovenaan de pagina (eager)."""
    f = FOTOS.get(slug)
    if not f:
        raise SystemExit(f"onbekende foto '{slug}' (zie data/fotos.json)")
    breedtes = f["breedtes"]
    breed0 = 960 if 960 in breedtes else breedtes[len(breedtes) // 2]
    hoog0 = f["hoogte_op_960"] if breed0 == 960 else round(breed0 / f["beeldverhouding"])
    def srcset(ext):
        return ", ".join(f'{rel(f"/assets/foto/{slug}-{w}.{ext}", base)} {w}w' for w in breedtes)
    tekst = f["beschrijving"] if alt is None else alt
    laden = ' fetchpriority="high"' if eager else ' loading="lazy"'
    k = f' class="foto {klasse}"' if klasse else ' class="foto"'
    return (f'<picture{k}>'
            f'<source type="image/avif" srcset="{srcset("avif")}" sizes="{sizes}">'
            f'<source type="image/webp" srcset="{srcset("webp")}" sizes="{sizes}">'
            f'<img src="{rel(f"/assets/foto/{slug}-{breed0}.jpg", base)}" srcset="{srcset("jpg")}" sizes="{sizes}" '
            f'width="{breed0}" height="{hoog0}" alt="{esc(tekst)}"{laden} decoding="async"></picture>')

def lijstje_foto(slug, sizes, base, klasse=""):
    return foto_html(slug, sizes, base, klasse) if slug else ""

# ---------- productfoto's van de winkel ----------
_AANBOD = None
def koop_info(pid):
    """Wat er nu te koop is, met dezelfde regel als de engine: op voorraad en met een prijs.
    Geeft de goedkoopste maat (prijs, dan ml), het aantal maten, en winkel, datum en levertijd."""
    global _AANBOD
    if _AANBOD is None:
        _AANBOD = _lees_json("aanbod.json")
    a = _AANBOD.get("parfums", {}).get(pid)
    if not a:
        return None
    maten = [m for m in a.get("maten", []) if m.get("voorraad", 0) > 0 and m.get("prijs", 0) > 0]
    if not maten:
        return None
    m = min(maten, key=lambda x: (x["prijs"], x["ml"]))
    return {"maat": m, "aantal": len(maten), "winkel": _AANBOD.get("winkel", ""), "datum": _AANBOD.get("bijgewerkt", ""), "levertijd": a.get("levertijd")}

def naam_kort(p):
    return re.sub(r" Eau de (Parfum|Toilette)$", "", p["naam"])

def parfum_volnaam(p, voluit=False):
    """Merk, naam en concentratie, kort: 'Dior Sauvage EDT' (voluit=True: 'Dior Sauvage Eau de Toilette'). Het merk staat niet dubbel (Dior Homme van Dior) en de concentratie ook niet
    (Dior Homme Parfum, Y Eau de Parfum Intense). Eau de Parfum en Eau de Toilette worden EDP en EDT."""
    naam = p["naam"].strip() if voluit else re.sub(r"(?<![A-Za-z'])Eau de (Parfum|Toilette)\b", lambda m: "EDP" if m.group(1) == "Parfum" else "EDT", p["naam"]).strip()
    laag = naam.lower()
    conc = p["concentratie"]
    if conc in ("EDP", "EDT"):
        extra = "" if conc.lower() in laag or ("eau de parfum" if conc == "EDP" else "eau de toilette") in laag else conc
    elif conc == "Parfum":
        extra = "" if "parfum" in laag or "extrait" in laag else "Parfum"
    elif conc == "Parfum Intense":
        extra = "" if "intense" in laag or "parfum" in laag else "Parfum Intense"
    elif conc == "Extrait de Parfum":
        extra = "" if "extrait" in laag or "parfum" in laag else "Extrait"
    else:
        extra = conc
    if voluit and extra in ("EDP", "EDT"):
        extra = "Eau de Parfum" if extra == "EDP" else "Eau de Toilette"
    merk = "" if laag.startswith(p["merk"].lower()) else p["merk"]
    return " ".join(x for x in (merk, naam, extra) if x)

TITEL_MAX = 59   # een titel van 60 tekens of meer wordt in Google afgekapt

# Handmatige titels, op grond van wat mensen echt intypen (Search Console). Hooguit TITEL_MAX tekens; alleen voor een pagina met prijs.
TITEL_UITZONDERING = {
    "armani-emporio-swy-intensely": "Armani Stronger With You Intensely EDP: noten en prijs",  # "stronger with you intensely ici paris", positie 11
}

def parfum_titel(p, met_prijs):
    """De <title> van een parfumpagina: merk vooraan, hooguit 59 tekens, zonder naam van de site erachter.
    Te lang? Dan eerst de staart korter ('noten en prijs', 'prijs'), dan alleen merk, naam en concentratie, en als dat nog te lang is zonder concentratie."""
    if met_prijs and p["id"] in TITEL_UITZONDERING:
        return TITEL_UITZONDERING[p["id"]]
    vol = parfum_volnaam(p)
    staarten = ["geur, noten en prijs", "noten en prijs", "prijs"] if met_prijs else ["geur en noten", "geur"]
    for st in staarten:
        t = f"{vol}: {st}"
        if len(t) <= TITEL_MAX:
            return t
    if len(vol) <= TITEL_MAX:
        return vol
    kaal = f'{p["merk"]} {p["naam"]}' if not p["naam"].lower().startswith(p["merk"].lower()) else p["naam"]
    if len(kaal) <= TITEL_MAX:
        return kaal
    return re.sub(r"\s+\S*$", "", kaal[:TITEL_MAX + 1])[:TITEL_MAX].rstrip()

def pack_html(p, lui=True):
    """De productfoto van de winkel op een linnen vlak. Laadt de foto niet (of is er geen), dan toont main.js
    een flesje met de naam (klasse geen-foto)."""
    url = p.get("afbeelding_url")
    terug = (f'<span class="pack-terug" aria-hidden="true"><svg viewBox="0 0 60 90" class="pack-fles"><use href="#fles"/></svg>'
             f'<span class="pack-naam">{esc(naam_kort(p))}</span><span class="pack-merk">{esc(p["merk"])}</span></span>')
    if not url:
        return f'<span class="pack geen-foto">{terug}</span>'
    laden = ' loading="lazy"' if lui else ' fetchpriority="high"'
    return (f'<span class="pack"><img src="{esc(url)}" width="954" height="1192" alt="{esc(p["naam"])} van {esc(p["merk"])}"'
            f'{laden} decoding="async" referrerpolicy="no-referrer">{terug}</span>')

def meet_attr(event):
    """Umami-event op een link: het klikken wordt geteld (naam in kleine letters met streepjes, zie docs/metingen.md)."""
    return f' data-umami-event="{event}"' if event else ""

# ---------- kop, menu en voet ----------
NAV = [
    ("voor-haar", "/voor-haar/", "Voor haar"),
    ("voor-hem", "/voor-hem/", "Voor hem"),
    ("lijstjes", "/lijstjes/", "Lijstjes"),
    ("artikelen", GIDS_PAD, "Gidsen"),
    ("zo-werkt-het", "/hoe-het-werkt/", "Zo werkt het"),
]

def zoek_html(voorvoegsel, soort, base, label="Zoek een parfum op naam of merk", extra="", label_zichtbaar=False):
    """Het zoekveld (zie zoekveld.js): invoer met combobox-opbouw, een lege lijst die het script vult en een live gebied.
    Zonder JavaScript staat het veld niet in beeld (CSS: html:not(.js) .zoek). Elk veld op een pagina heeft een eigen voorvoegsel voor de id's."""
    return f'''<div class="zoek zoek-{soort}" data-zoek="{soort}" data-bron="{rel("/assets/data/zoek.json", base)}?v={ZOEK_VERSIE}" data-wortel="{base}" data-keuzehulp="{rel("/#vak", base)}"{extra}>
    <label class="zoek-label{"" if label_zichtbaar else " vh"}" for="{voorvoegsel}-veld">{esc(label)}</label>
    <div class="zoek-veld">
      <svg class="zoek-loep" aria-hidden="true" focusable="false"><use href="#zoek-loep"/></svg>
      <input class="zoek-invoer" id="{voorvoegsel}-veld" type="text" role="combobox" aria-expanded="false" aria-controls="{voorvoegsel}-lijst" aria-haspopup="listbox" aria-autocomplete="list" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" maxlength="60" placeholder="Zoek op naam of merk">
      <button class="zoek-wis" type="button" aria-label="Wis wat je typte" hidden><svg aria-hidden="true" focusable="false"><use href="#zoek-kruis"/></svg></button>
    </div>
    <div class="zoek-paneel" hidden>
      <div class="zoek-lijst" id="{voorvoegsel}-lijst" role="listbox" aria-label="Zoekresultaten"></div>
      <div class="zoek-leeg" hidden></div>
    </div>
    <p class="zoek-status vh" role="status" aria-live="polite"></p>
  </div>'''

def header_html(base, active="", thuis=False):
    """De sitekop. De knop naar de keuzehulp staat er altijd: op de laptop als "Start de keuzehulp", op de telefoon klein als
    "Keuzehulp" naast zoeken en Menu. Op Home (thuis) niet op de telefoon: daar staat de keuzehulp zelf al bovenaan."""
    def _link(sleutel, href, label):
        cur = ' aria-current="page"' if active == sleutel else ""
        return f'<a href="{rel(href, base)}"{cur}>{label}</a>'
    links = "\n      ".join(_link(*n) for n in NAV)
    groot = "\n    ".join(_link(*n) for n in NAV)
    logo = rel("/assets/img/logo.svg", base)
    return f'''<header class="kop{" kop--thuis" if thuis else ""}">
  <div class="kop-in">
    <a class="merk" href="{rel("/", base)}" aria-label="ParfumPicker, naar de homepage"><img src="{logo}" width="40" height="40" alt=""><span>ParfumPicker</span></a>
    <div class="kop-midden">
      <nav class="menu" aria-label="Hoofdmenu">
      {links}
      </nav>
      {zoek_html("zk", "kop", base)}
    </div>
    <button class="loep" type="button" aria-label="Zoeken" aria-expanded="false" aria-controls="zk-veld"><svg class="loep-ico" aria-hidden="true" focusable="false"><use href="#zoek-loep"/></svg><svg class="loep-kruis" aria-hidden="true" focusable="false"><use href="#zoek-kruis"/></svg></button>
    <a class="knop kop-knop" href="{rel("/#vak", base)}" data-start><span class="kop-knop-lang">Start de keuzehulp</span><span class="kop-knop-kort">Keuzehulp</span></a>
    <button class="menu-open" type="button" aria-expanded="false" aria-controls="menu-scherm" aria-label="Menu openen"><span class="menu-streep" aria-hidden="true"></span>Menu</button>
  </div>
</header>
<div class="menu-scherm" id="menu-scherm" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="menu-scherm-kop">
    <a class="merk" href="{rel("/", base)}" aria-label="ParfumPicker, naar de homepage"><img src="{logo}" width="40" height="40" alt=""><span>ParfumPicker</span></a>
    <button class="menu-dicht" type="button" aria-label="Menu sluiten">Sluiten <span aria-hidden="true" class="kruis"></span></button>
  </div>
  {zoek_html("zm", "menu", base)}
  <nav class="menu-groot" aria-label="Hoofdmenu">
    {groot}
  </nav>
  <a class="knop knop-groot" href="{rel("/#vak", base)}" data-start>Start de keuzehulp</a>
  {menu_seizoen_html(base)}
</div>'''

def menu_seizoen_html(base):
    """Het blok van het seizoen onderaan het menuscherm (inhoud/seizoen.md). Alle seizoenen die nog niet voorbij zijn staan erin
    (het eerste zichtbaar, de rest hidden), als laatste het vaste blok. main.js kiest op de datum van de bezoeker."""
    href = rel("/lijstjes/", base)
    uit = []
    for i, z in enumerate(SEIZOENEN_NU):
        s = z["s"]
        foto = s.get("foto") or (z["lijst"][0].get("foto") if z["lijst"] else "") or SEIZOEN_TERUG["foto"]
        uit.append(f'<a class="menu-uitgelicht" href="{href}" data-seizoen="menu" data-vanaf="{z["vanaf"]}" data-tot="{z["tot"]}"{" hidden" if i else ""}>'
                   f'{foto_html(foto, "96px", base, "menu-foto", alt="")}<span>{esc(s["kop"])}<small>{esc(s["zin"])}</small></span></a>')
    uit.append(f'<a class="menu-uitgelicht seizoen-terug" data-seizoen-terug="menu" href="{href}"{" hidden" if SEIZOENEN_NU else ""}>'
               f'{foto_html(SEIZOEN_TERUG["foto"], "96px", base, "menu-foto", alt="")}<span>{SEIZOEN_TERUG["kop"]}<small>Met wat er nu te koop is</small></span></a>')
    return "".join(uit)

def footer_html(base):
    logo = rel("/assets/img/logo/logo-icoon-donker.svg", base)
    return f'''<footer class="voet">
  <div class="breed voet-in">
    <div class="voet-merk">
      <a class="merk merk-licht" href="{rel("/", base)}" aria-label="ParfumPicker, naar de homepage"><img src="{logo}" width="47" height="47" alt=""><span>ParfumPicker</span></a>
      <p>Gratis parfumadvies, zonder account.</p>
      <p class="voet-geld">Koop je via een knop naar de winkel, dan krijgen we een klein bedrag. Jij betaalt hetzelfde en ons advies verandert er niet door. <a href="{rel("/hoe-het-werkt/#rekenen-en-verdienen", base)}">Hoe wij rekenen en verdienen</a></p>
    </div>
    <nav class="voet-kolom" aria-labelledby="voet-vinden">
      <h2 id="voet-vinden">Een parfum vinden</h2>
      <a href="{rel("/#vak", base)}" data-start>Start de keuzehulp</a>
      <a href="{rel("/voor-haar/", base)}">Voor haar</a>
      <a href="{rel("/voor-hem/", base)}">Voor hem</a>
      <a href="{rel("/lijstjes/", base)}">Lijstjes</a>
      <a href="{rel(GIDS_PAD, base)}">Gidsen</a>
    </nav>
    <nav class="voet-kolom" aria-labelledby="voet-pp">
      <h2 id="voet-pp">Over ParfumPicker</h2>
      <a href="{rel("/hoe-het-werkt/", base)}">Zo werkt het</a>
      <a href="{rel("/hoe-het-werkt/#rekenen-en-verdienen", base)}">Hoe wij rekenen en verdienen</a>
      <a href="{rel("/over-ons/", base)}">Over ons</a>
      <a href="{rel("/faq/", base)}">Veelgestelde vragen</a>
      <a href="{rel("/privacy/", base)}">Privacy</a>
    </nav>
    <div class="voet-kolom">
      <h2>Contact</h2>
      <a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a>
    </div>
  </div>
  <div class="breed voet-onder">
    <p>&copy; 2026 ParfumPicker.nl</p>
  </div>
</footer>'''

# ---------- gestructureerde gegevens (JSON-LD) ----------
# Alleen wat op de pagina zelf klopt. Geen aggregateRating en geen review: we hebben geen echte beoordelingen (check_html.py bewaakt dit).
ORG_NAAM = "ParfumPicker"
ORG_LOGO = SITE_URL + "/assets/img/logo/apple-touch-icon.png"   # 180 x 180, PNG

def org_ld(volledig=False):
    """De organisatie. Volledig (met logo en contact) op Home; ingekort als auteur of uitgever van een gids."""
    o = {"@type": "Organization", "name": ORG_NAAM, "url": SITE_URL + "/"}
    if volledig:
        o["@id"] = SITE_URL + "/#organisatie"
        o["logo"] = ORG_LOGO
        o["email"] = "hallo@parfumpicker.nl"
    else:
        o["logo"] = {"@type": "ImageObject", "url": ORG_LOGO}
    return o

def ld_script(obj):
    """Eén <script type="application/ld+json">. '<' wordt \\u003c, zodat een tekst nooit het script kan sluiten."""
    tekst = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    return f'<script type="application/ld+json">{tekst}</script>'

def breadcrumb_ld(*stappen):
    """BreadcrumbList: Home, dan elke stap als (naam, pad). Een pad van None (de laatste) is de pagina zelf; geef dan wel het pad mee."""
    items = [("Home", "/")] + list(stappen)
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": naam, "item": SITE_URL + pad} for i, (naam, pad) in enumerate(items, 1)]}

def geldige_ean13(ean):
    """EAN-13 met een kloppend controlecijfer, of None. In de feed zijn een paar EAN's zonder voorloopnul binnengekomen
    (737052351001 in plaats van 0737052351001); dat vullen we aan tot dertien cijfers en we nemen het alleen over als het controlecijfer dan klopt."""
    e = str(ean or "").strip()
    if not re.fullmatch(r"\d{8,13}", e):
        return None
    e = e.zfill(13)
    som = sum(int(c) * (3 if i % 2 else 1) for i, c in enumerate(e[:12]))
    return e if (10 - som % 10) % 10 == int(e[12]) else None

def base_page(title, description, content, path="/", noindex=False, active_nav="", extra_head="", scripts=(), ld=(), zonder_url=False):
    base = depth_base(path)
    canonical = SITE_URL + path
    # zonder_url: geen canonical en geen og:url. De uitslag is er een voorbeeld van: elke uitslag heeft zijn eigen antwoorden in het adres,
    # en een app die het voorbeeld van een gedeelde link leest mag de ontvanger niet naar /uitslag/ zonder antwoorden sturen.
    kop_url = "" if zonder_url else f'<link rel="canonical" href="{canonical}">'
    og_url = "" if zonder_url else f'<meta property="og:url" content="{canonical}">\n'
    robots = '<meta name="robots" content="noindex,follow">' if noindex else ""
    v = ASSET_VERSION
    fonts = "".join(
        f'<link rel="preload" href="{rel("/assets/fonts/" + n, base)}" as="font" type="font/woff2" crossorigin>\n'
        for n in ("PlusJakartaSans-var.woff2", "InstrumentSerif-Regular.woff2"))
    # zoek.js en zoekveld.js (het zoekveld in de kop) staan op elke pagina; zoekveld.js meet met meet.js
    alle_js = (*scripts, *(n for n in ("meet.js", "zoek.js", "zoekveld.js") if n not in scripts), "main.js")
    js = "".join(f'<script src="{rel("/assets/js/" + n, base)}?v={v}" defer></script>\n' for n in alle_js)
    ld_html = "".join(ld_script(o) + "\n" for o in ld)
    return f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
{kop_url}
{robots}
<link rel="icon" href="{rel("/assets/img/logo/favicon.ico", base)}" sizes="48x48">
<link rel="icon" href="{rel("/assets/img/logo/favicon.svg", base)}" type="image/svg+xml">
<link rel="apple-touch-icon" href="{rel("/assets/img/logo/apple-touch-icon.png", base)}">
<link rel="manifest" href="{rel("/assets/img/logo/site.webmanifest", base)}">
{AB_KOP}{fonts}<link rel="stylesheet" href="{rel("/assets/css/style.css", base)}?v={v}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:type" content="website">
{og_url}<meta property="og:site_name" content="ParfumPicker">
<meta property="og:locale" content="nl_NL">
<meta property="og:image" content="{DEEL_BEELD}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{DEEL_BEELD}">
<script>document.documentElement.classList.add('js');</script>
{TELLER_TAG}
{extra_head}
{ld_html}</head>
<body>
<a class="overslaan" href="#inhoud">Naar de inhoud</a>
{SPRITE}
{header_html(base, active_nav, thuis=(path == "/" and not noindex))}
<main id="inhoud">
{content}
</main>
{footer_html(base)}
{js}</body>
</html>'''

# Vaste spaties (U+00A0), zodat een regel niet breekt tussen het euroteken en het bedrag, en tussen 's en avonds.
# Eén nabewerking voor alle pagina's, ook voor tekst uit data en inhoud. De JavaScript doet hetzelfde (src/assets/js/tekst.js).
_APOSTROF = r"(?:'|\u2019|&#x27;|&#39;|&rsquo;|&#8217;)"
_DAGDEEL = re.compile(r"((?:^|[^A-Za-z0-9\u00c0-\u024f])" + _APOSTROF + r"s) (?=(?:avonds|ochtends|middags|nachts|winters|zomers|morgens)\b)", re.I)
_EURO = re.compile(r"€ (?=\d)")

def vaste_spaties(tekst):
    return _EURO.sub("€\u00a0", _DAGDEEL.sub("\\1\u00a0", tekst))

GESCHREVEN = set()   # de pagina's die deze bouw heeft geschreven (een doorverwijzing mag er geen overschrijven)

def write_page(rel_path, html_str):
    html_str = vaste_spaties(html_str)
    if rel_path.endswith("/"):
        out = os.path.join(DIST, rel_path.lstrip("/"), "index.html")
    else:
        out = os.path.join(DIST, rel_path.lstrip("/"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(html_str)
    GESCHREVEN.add(out)
    return out

print("layout-functies geladen")

# ---------- bekende namen (inhoud/bekende-namen.md, bijgehouden door Iris) ----------
# Twee lijsten ids, voor haar en voor hem, in volgorde van bekendheid. Geen verkoopcijfers. Eén lijst voor alles:
# Home, Voor haar en Voor hem, de knoppen bij vraag 2 van de keuzehulp en de engine (bronnen.top10, lijst "bekend").
# Vervangt data/top10.json en de lijsten BEKEND_HAAR en BEKEND_HEM (20 december 2026). Node leest hetzelfde bestand met tools/bekende-namen.js.
def lees_bekende_namen():
    bestand = "inhoud/bekende-namen.md"
    with open(os.path.join(ROOT, "inhoud", "bekende-namen.md"), encoding="utf-8") as f:
        tekst = re.sub(r"<!--.*?-->", "", f.read(), flags=re.S)
    lijsten, huidig = {"haar": [], "hem": []}, None
    for regel in tekst.splitlines():
        kop = re.match(r"##\s+Voor\s+(haar|hem)\s*$", regel, re.I)
        if kop:
            huidig = kop.group(1).lower()
            continue
        if regel.startswith("## "):
            huidig = None
            continue
        m = re.match(r"\s*[-*]\s+(\S+)\s*$", regel)
        if huidig and m:
            pid = ID_ALIAS.get(m.group(1), m.group(1))
            if pid not in BY_ID:
                raise SystemExit(f"{bestand}: '{m.group(1)}' staat niet in data/parfums.jsonl")
            if pid not in lijsten[huidig]:
                lijsten[huidig].append(pid)
    for wie, ids in lijsten.items():
        if not ids:
            raise SystemExit(f"{bestand}: de lijst 'Voor {wie}' is leeg")
    return lijsten

BEKENDE_NAMEN = lees_bekende_namen()
TOP10_IDS = BEKENDE_NAMEN["hem"]     # heren (de engine noemt het top10.ids)
TOP10_DAMES = BEKENDE_NAMEN["haar"]  # dames (top10.ids_dames)

# ---------- gegevens voor de wizard en de uitslag ----------
# Eén los, cachebaar bestand: dist/assets/data/bronnen.js met window.PP_BRONNEN = { parfums, aanbod,
# accordMap, kloonmerken, top10, wetenTegen, standaardkeuzes }, dezelfde vorm als tools/maak-voorbeelden.js aan de engine geeft (explain gebruikt
# bronnen.top10 voor de lijst "bekend"). Velden die engine en uitslag niet lezen laten we weg.
BRON_WEG_PARFUM = ("jaar", "familie_sub", "longevity", "cadeau_gelegenheid", "beschrijving")
BRON_WEG_MAAT = ("ean",)

def write_bronnen():
    import hashlib
    ruw = []
    with open(DATA_FILE, encoding="utf-8") as f:
        for line in f:
            if line.strip():
                ruw.append(json.loads(line))
    parfums = [{k: v for k, v in p.items() if k not in BRON_WEG_PARFUM} for p in ruw]
    aanbod = _lees_json("aanbod.json")
    for a in aanbod.get("parfums", {}).values():
        a["maten"] = [{k: v for k, v in m.items() if k not in BRON_WEG_MAAT} for m in a.get("maten", [])]
    bronnen = {"parfums": parfums, "aanbod": aanbod, "accordMap": _lees_json("accord-map.json"), "kloonmerken": _lees_json("kloonmerken.json"),
               "top10": {"ids": TOP10_IDS, "ids_dames": TOP10_DAMES},
               # Tegen welk antwoord het "goed om te weten" uit een geurverhaal ingaat (de engine kiest zo'n parfum niet als eerste keuze).
               "wetenTegen": {"parfums": {k: {"tegen": v["tegen"]} for k, v in _lees_json("weten-tegen.json")["parfums"].items() if v["tegen"]}},
               # Vaste lijsten voor wie (bijna) niets invult (de engine kiest daaruit de eerste keuze).
               "standaardkeuzes": {k: v for k, v in _lees_json("standaardkeuzes.json").items() if not k.startswith("_")}}
    tekst = "window.PP_BRONNEN=" + json.dumps(bronnen, ensure_ascii=False, separators=(",", ":")) + ";" + chr(10)
    map_ = os.path.join(DIST, "assets", "data")
    os.makedirs(map_, exist_ok=True)
    with open(os.path.join(map_, "bronnen.js"), "w", encoding="utf-8", newline="") as f:
        f.write(tekst)
    return hashlib.sha1(tekst.encode("utf-8")).hexdigest()[:10]

BRONNEN_VERSIE = write_bronnen()

# ---------- geurverhalen (data/verhalen.jsonl): één per parfum dat te koop is ----------
# De uitslag laadt de verhalen uit één klein bestand, dist/assets/data/verhalen.json ({id: {z, p, g}}), en alleen op /uitslag/.
# De parfumpagina's lezen ze hier. Een parfum zonder verhaal krijgt wel een pagina, maar geen indexering en geen plek in de sitemap.
def _lees_verhalen():
    uit = {}
    with open(os.path.join(ROOT, "data", "verhalen.jsonl"), encoding="utf-8") as f:
        for regel in f:
            if regel.strip():
                v = json.loads(regel)
                uit[v["id"]] = {"z": v["zo_ruikt_het"].strip(), "p": (v.get("past_bij") or "").strip(), "g": (v.get("goed_om_te_weten") or "").strip()}
    return uit

VERHALEN = _lees_verhalen()

# Korte geurregel en "Deze geur als cadeau" (data/cadeau.jsonl): {id: {"kort": ..., "als_cadeau": ...}}. Een leeg veld telt als afwezig.
def _lees_cadeau():
    uit = {}
    pad = os.path.join(ROOT, "data", "cadeau.jsonl")
    if not os.path.exists(pad):
        return uit
    with open(pad, encoding="utf-8") as f:
        for regel in f:
            if regel.strip():
                c = json.loads(regel)
                uit[c["id"]] = {"kort": (c.get("kort") or "").strip(), "als_cadeau": (c.get("als_cadeau") or "").strip()}
    return uit

CADEAU = _lees_cadeau()

def write_verhalen():
    import hashlib
    # z, p, g: zo ruikt het, past bij, goed om te weten (verhalen.jsonl); c: deze geur als cadeau (cadeau.jsonl). Lege velden gaan niet mee.
    teksten = {}
    for pid, v in VERHALEN.items():
        if not koop_info(pid):
            continue
        t = dict(v)
        c = CADEAU.get(pid, {}).get("als_cadeau")
        if c:
            t["c"] = c
        teksten[pid] = t
    tekst = json.dumps(teksten, ensure_ascii=False, separators=(",", ":")) + chr(10)
    map_ = os.path.join(DIST, "assets", "data")
    os.makedirs(map_, exist_ok=True)
    with open(os.path.join(map_, "verhalen.json"), "w", encoding="utf-8", newline="") as f:
        f.write(tekst)
    return hashlib.sha1(tekst.encode("utf-8")).hexdigest()[:10]

VERHALEN_VERSIE = write_verhalen()

# ---------- zoeken op de hele site: dist/assets/data/zoek.json ----------
# Alle parfums met de gegevens die het zoekveld in de kop nodig heeft, plus de gidsen en lijstjes. Korte sleutels, geen bijzonderheden
# die de pagina niet nodig heeft. Het bestand laadt pas als iemand het veld aanraakt (zoekveld.js). Vorm en regels: zie src/assets/js/zoek.js.

def gids_href(slug, base):
    """Het adres van een gids, of "" als die gids er niet (meer) is."""
    return rel(f"{GIDS_PAD}{slug}/", base) if any(a["slug"] == slug for a in artikelen.ARTIKELEN) else ""

# Woorden die naar een richting, lijstje, gids of situatie wijzen (data/zoekwoorden.json). Hier alleen gelezen en op vorm gecontroleerd;
# controleer_zoekwoorden() kijkt na het bouwen van Voor haar en Voor hem of de filters, situaties en vragen er echt zijn.
def _zoek_sleutel(w):
    """Een woord zoals het zoekveld het ziet: kleine letters, zonder accenten, alleen letters en cijfers (zoek.js: normaliseer)."""
    kaal = "".join(c for c in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", kaal)).strip()

def _lees_zoekwoorden():
    data = _lees_json("zoekwoorden.json")
    gids_slugs = {a["slug"] for a in artikelen.ARTIKELEN}
    lijstje_slugs = {l["slug"] for l in lijstjes.LIJSTJES}
    groepen, sleutels = [], {}
    global ZOEK_FILTERS
    ZOEK_FILTERS = []     # per groep met een filter op Voor haar of Voor hem: voor het zoekveld in de lijst (overzicht.js)
    for g in data["groepen"]:
        naam = g["naam"]
        if not g.get("woorden") or not g.get("regels"):
            raise SystemExit(f"data/zoekwoorden.json: groep '{naam}' heeft geen woorden of geen regels")
        for w in g["woorden"]:
            k = _zoek_sleutel(w)
            if not k:
                raise SystemExit(f"data/zoekwoorden.json: '{w}' (groep {naam}) blijft na het schoonmaken leeg")
            if k in sleutels and sleutels[k] != naam:
                raise SystemExit(f"data/zoekwoorden.json: '{w}' staat in groep '{naam}' en in groep '{sleutels[k]}'")
            sleutels[k] = naam
        regels = []
        for r in g["regels"]:
            pad = r["pad"]
            m = re.fullmatch(r"(lijstjes|gidsen)/([a-z0-9-]+)/", pad)
            if m:
                bekend = lijstje_slugs if m.group(1) == "lijstjes" else gids_slugs
                if m.group(2) not in bekend:
                    raise SystemExit(f"data/zoekwoorden.json: groep '{naam}' wijst naar {pad}, maar die pagina bestaat niet")
                sub = r.get("sub") or ("Lijstje" if m.group(1) == "lijstjes" else "Gids")
            elif re.fullmatch(r"voor-(haar|hem)/(\?[a-z_]+=[a-z0-9_,]+)?(#[a-z-]+)?", pad) or re.fullmatch(r"faq/#[a-z0-9-]+", pad):
                sub = r.get("sub") or "Alle geuren die je nu kunt bestellen"
            else:
                raise SystemExit(f"data/zoekwoorden.json: groep '{naam}' heeft een pad dat we niet kennen: {pad}")
            regels.append([r["titel"], sub, pad])
        filters = {}
        for _t, _s, pad in regels:
            m = re.fullmatch(r"voor-(haar|hem)/\?([a-z_]+=[a-z0-9_,]+)#alle", pad)
            if m:
                filters[m.group(1)] = m.group(2)
        if filters:
            if not g.get("lijst"):
                raise SystemExit(f"data/zoekwoorden.json: groep '{naam}' wijst naar een filter, dus ze heeft een 'lijst' nodig (de naam boven de lijst, bijvoorbeeld 'Frisse geuren')")
            ZOEK_FILTERS.append({"n": naam, "w": sorted({_zoek_sleutel(w) for w in g["woorden"]}), "t": g["lijst"], "f": filters, "v": g.get("voorrang", 3)})
        groepen.append([g["woorden"], regels, g.get("voorrang", 3)])
    return sorted(groepen, key=lambda g: g[2])   # sorted is stabiel: binnen dezelfde voorrang blijft de volgorde van het bestand

ZOEKWOORDEN = _lees_zoekwoorden()
# Dezelfde noot, twee schrijfwijzen in de data: samenvoegen, zodat "muskus" ook "musk" vindt.
NOOT_ALIAS = {"musk": "muskus", "cardamom": "kardemom", "patchoeli": "patchouli", "ginger": "gember", "pink pepper": "roze peper", "ambergris": "ambergrijs",
              "leder": "leer", "tonka": "tonkaboon", "tubereus": "tubereuze", "tubereuse": "tubereuze", "tuberoos": "tubereuze", "houtachtig": "houtig",
              "poederachtig": "poederig", "jasmijnsambac": "jasmijn sambac", "hout": "houtig", "cypres": "cipres"}

def write_zoek_json():
    import hashlib
    rijen, fotos = [], []
    vocabulaire = {}   # woord -> nummer, in de volgorde waarin ze voor het eerst voorkomen
    def woord_nr(w):
        w = " ".join(str(w).lower().split())
        w = NOOT_ALIAS.get(w, w)
        if w not in vocabulaire:
            vocabulaire[w] = len(vocabulaire)
        return vocabulaire[w]
    for p in PERFUMES:
        k = koop_info(p["id"])
        foto = p.get("afbeelding_url") if k else ""
        if foto:
            fotos.append(foto)
        voor = {"dames": "d", "heren": "h"}.get(p["geslacht"], "u")
        rij = [p["id"], p["naam"], p["merk"], voor, round(k["maat"]["prijs"] * 100) if k else 0, foto or ""]
        if k:
            # kenmerken (zoet, houtig) en noten, alleen van wat te koop is: zoeken op "vanille" laat geuren zien die je kunt kopen
            kenmerken = list(dict.fromkeys(woord_nr(a) for a in (p.get("accords") or [])))
            noten = [woord_nr(n) for n in (p.get("noten_top") or []) + (p.get("noten_hart") or []) + (p.get("noten_basis") or [])]
            noten = [n for n in dict.fromkeys(noten) if n not in kenmerken]
            if kenmerken or noten:
                rij.append([len(kenmerken)] + kenmerken + noten)
        rijen.append(rij)
    # de winkel zet elke foto onder hetzelfde adres: dat stuk zetten we één keer vooraan
    voorvoegsel = os.path.commonprefix(fotos)
    voorvoegsel = voorvoegsel[:voorvoegsel.rfind("/") + 1] if "/" in voorvoegsel else ""
    for r in rijen:
        if r[5]:
            r[5] = r[5][len(voorvoegsel):]
    # adressen zonder beginstreep: zoekveld.js zet de weg naar de root ervoor
    gidsen = [[a["title"], f'{GIDS_PAD.lstrip("/")}{a["slug"]}/', "g"] for a in artikelen.ARTIKELEN]
    gidsen += [[l["title"], f'{LIJSTJE_PAD.lstrip("/")}{l["slug"]}/', "l"] for l in lijstjes.LIJSTJES]
    data = {"v": 1, "f": voorvoegsel, "p": rijen, "g": gidsen, "w": ZOEKWOORDEN, "n": list(vocabulaire)}
    tekst = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    map_ = os.path.join(DIST, "assets", "data")
    os.makedirs(map_, exist_ok=True)
    with open(os.path.join(map_, "zoek.json"), "w", encoding="utf-8", newline="") as f:
        f.write(tekst)
    print(f"zoek.json geschreven: {len(rijen)} parfums, {len(gidsen)} gidsen en lijstjes, {len(tekst.encode('utf-8')) / 1024:.0f} KB")
    return hashlib.sha1(tekst.encode("utf-8")).hexdigest()[:10]

ZOEK_VERSIE = write_zoek_json()

def te_koop_aantal():
    """Hoeveel parfums nu te koop zijn, met dezelfde regel als de engine: minstens één maat op voorraad met een prijs."""
    n = sum(1 for p in PERFUMES if koop_info(p["id"]))
    return n, _AANBOD.get("winkel", ""), _AANBOD.get("bijgewerkt", "")

def voor_lijst(wie):
    """Alles wat op Voor haar of Voor hem staat: te koop, dames of heren plus unisex, op naam."""
    soort = "dames" if wie == "haar" else "heren"
    return sorted((p for p in PERFUMES if p["geslacht"] in (soort, "unisex") and koop_info(p["id"])), key=lambda p: (sorteersleutel(p["naam"]), p["id"]))

def budgetstappen():
    """De budgetstappen komen uit de engine (BUDGET_STAPPEN), zodat wizard en engine hetzelfde zeggen."""
    with open(os.path.join(ROOT, "src", "assets", "js", "engine.js"), encoding="utf-8") as f:
        m = re.search(r"BUDGET_STAPPEN\s*=\s*\[([^\]]+)\]", f.read())
    if not m:
        raise SystemExit("BUDGET_STAPPEN niet gevonden in engine.js")
    return [int(x) for x in m.group(1).split(",")]

# ---------- lijstjes: wat er niet verschijnt, en welke de nieuwste zijn ----------
for _bestand, _n in lijstjes.WEG:
    print(f"lijstje {_bestand} verschijnt niet: er {'is' if _n == 1 else 'zijn'} nu {_n} geur{'' if _n == 1 else 'en'} te koop die erbij {'past' if _n == 1 else 'passen'} (minstens {lijstjes.MIN} nodig)")

def nieuwste_lijstjes(n=None, behalve=()):
    """De lijstjes, nieuwste eerst: op het veld datum in de kop (zonder datum telt een lijstje als ouder, dan op bestandsnaam)."""
    uit = [l for l in sorted(lijstjes.LIJSTJES, key=lambda l: l.get("datum") or "", reverse=True) if l["slug"] not in behalve]
    return uit if n is None else uit[:n]

def lijstje_href(l, base):
    return rel(f'/lijstjes/{l["slug"]}/', base)

# ---------- het seizoen (inhoud/seizoen.md, bijgehouden door Iris) ----------
# Eén blok tegelijk op Home, bovenaan bij Lijstjes en in het menu op de telefoon. De bouw zet ALLE seizoenen die nog niet voorbij zijn
# en een bestaand lijstje hebben in de HTML, in volgorde: het eerste zichtbaar, de rest hidden met data-vanaf en data-tot, en als laatste
# het reserveblok "Lijstjes om uit te kiezen" (hidden). main.js toont in de browser het blok waarvan vandaag tussen vanaf en tot valt.
# "Vandaag" is bij de bouw de datum van Amsterdam (zoneinfo); PP_VANDAAG=JJJJ-MM-DD in de omgeving stelt een andere dag in (proefbouw).
import datetime
SEIZOEN_TERUG = {"kop": "Lijstjes om uit te kiezen", "zin": "Rijtjes met wat er nu te koop is, met foto en prijs.", "foto": "cadeau-doos-touw"}

def lees_seizoenen():
    bestand = "inhoud/seizoen.md"
    pad = os.path.join(ROOT, "inhoud", "seizoen.md")
    if not os.path.exists(pad):
        return []
    with open(pad, encoding="utf-8") as f:
        tekst = re.sub(r"<!--.*?-->", "", f.read(), flags=re.S)
    uit, huidig = [], None
    for regel in tekst.replace("\r\n", "\n").split("\n"):
        if regel.startswith("## "):
            huidig = {"naam": regel[3:].strip()}
            uit.append(huidig)
            continue
        m = re.match(r"\s*(kop|zin|lijstjes|foto|tot)\s*:\s*(.*)$", regel)
        if huidig is not None and m:
            huidig[m.group(1)] = m.group(2).strip()
    bekend = {l["slug"] for l in lijstjes.LIJSTJES}
    for s in uit:
        for veld in ("kop", "zin", "tot"):
            if not s.get(veld):
                raise SystemExit(f"{bestand}: bij '{s['naam']}' ontbreekt '{veld}'")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", s["tot"]):
            raise SystemExit(f"{bestand}: bij '{s['naam']}' moet 'tot' er zo uitzien: 2026-12-31, hier staat '{s['tot']}'")
        if s.get("foto") and s["foto"] not in FOTOS:
            raise SystemExit(f"{bestand}: bij '{s['naam']}' staat foto '{s['foto']}', die staat niet in data/fotos.json")
        slugs = [x.strip() for x in (s.get("lijstjes") or "").split(",") if x.strip()]
        for x in slugs:
            if x not in bekend:
                print(f"{bestand}: bij '{s['naam']}' staat lijstje '{x}', dat er nu niet is (geen bestand, of te weinig geuren te koop)")
        s["slugs"] = [x for x in slugs if x in bekend]
    return uit

def vandaag_amsterdam():
    """De datum van vandaag in Europe/Amsterdam, als tekst JJJJ-MM-DD. Voor een proefbouw: zet PP_VANDAAG=2027-01-04 in de omgeving."""
    gezet = os.environ.get("PP_VANDAAG", "").strip()
    if gezet:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", gezet):
            raise SystemExit(f"PP_VANDAAG moet er zo uitzien: 2027-01-04, hier staat '{gezet}'")
        return gezet
    from zoneinfo import ZoneInfo
    return datetime.datetime.now(ZoneInfo("Europe/Amsterdam")).date().isoformat()

def seizoenen_nu(vandaag=None, seizoenen=None):
    """Alle seizoenen die nog niet voorbij zijn en een bestaand lijstje hebben, in volgorde van 'tot'.
    Elk als dict met het seizoen (s), de lijstjes om te tonen (lijst, minder dan drie: aangevuld met de nieuwste),
    vanaf (het eerste: vandaag; de rest: de dag na het 'tot' van het vorige) en tot. Het eerste is het blok dat nu geldt."""
    vandaag = vandaag or vandaag_amsterdam()
    seizoenen = lees_seizoenen() if seizoenen is None else seizoenen
    per_slug = {l["slug"]: l for l in lijstjes.LIJSTJES}
    uit, vanaf = [], vandaag
    for s in sorted(seizoenen, key=lambda s: s["tot"]):
        if s["tot"] < vandaag or not s["slugs"]:
            continue
        lijst = [per_slug[x] for x in s["slugs"]]
        lijst += nieuwste_lijstjes(max(0, 3 - len(lijst)), behalve={l["slug"] for l in lijst})
        uit.append({"s": s, "lijst": lijst, "vanaf": vanaf, "tot": s["tot"]})
        vanaf = (datetime.date.fromisoformat(s["tot"]) + datetime.timedelta(days=1)).isoformat()
    return uit

def seizoen_nu(vandaag=None):
    """(seizoen of None, de lijstjes om te tonen) voor het blok dat nu geldt."""
    alle = seizoenen_nu(vandaag)
    if alle:
        return alle[0]["s"], alle[0]["lijst"]
    return None, nieuwste_lijstjes(3)

SEIZOENEN_NU = seizoenen_nu()
SEIZOEN, SEIZOEN_LIJSTJES = seizoen_nu()
TERUG_LIJSTJES = nieuwste_lijstjes(3)

# ---------- de Home: hero met het glazen appvenster ----------
# Bekende parfums om aan te klikken bij vraag 2: de eerste tien uit inhoud/bekende-namen.md.
BEKEND_HAAR = TOP10_DAMES[:10]
BEKEND_HEM = TOP10_IDS[:10]

KARAKTERS = ["zelfverzekerd", "elegant", "fris", "warm", "modern", "gedurfd", "verfijnd", "speels", "klassiek", "mysterieus", "sportief", "stoer"]
MOMENTEN = [("dagelijks", "Elke dag"), ("kantoor", "Op kantoor"), ("avond", "'s Avonds"), ("uitgaan", "Uitgaan")]
SEIZOENEN = [("lente_zomer", "Lente en zomer"), ("herfst_winter", "Herfst en winter")]
RICHTINGEN = [("fris", "Fris", "fris"), ("bloemig", "Bloemig", "bloemig"), ("warm", "Warm", "warm"), ("houtig", "Houtig", "hout")]
# Vraag 1: (waarde, titel, subregel, kleur van de icoontegel, icoon)
TEGELS = [
    ("haar", "Een cadeau voor haar", "Ook als je haar smaak maar half kent", "roze", "gift"),
    ("hem", "Een cadeau voor hem", "Ook als je zijn smaak maar half kent", "zand", "gift"),
    ("zelf", "Voor mezelf", "Je eigen smaak, of juist iets nieuws", "lei", "user"),
]
# Een lijn-icoon per keuze (Lucide-namen, zie iconen.py)
KARAKTER_ICOON = {"zelfverzekerd": "star", "elegant": "heart", "fris": "leaf", "warm": "sun", "modern": "layout-grid", "gedurfd": "zap",
                  "verfijnd": "gem", "speels": "smile", "klassiek": "crown", "mysterieus": "moon", "sportief": "dumbbell", "stoer": "mountain"}
MOMENT_ICOON = {"dagelijks": "calendar", "kantoor": "briefcase", "avond": "moon", "uitgaan": "wine"}
SEIZOEN_ICOON = {"lente_zomer": "sun", "herfst_winter": "snowflake"}
WZ_ICONEN = sorted({"gift", "user", "chevron-right", "chevron-left", "x", "check", "search", "pencil", "circle-question-mark",
                    *KARAKTER_ICOON.values(), *MOMENT_ICOON.values(), *SEIZOEN_ICOON.values()})

# het logo zelf, inline in de kop van de wizard (zelfde bestand als in de kop van de site)
WZ_LOGO = re.sub(r' role="img" aria-label="[^"]*"', '', open(os.path.join(ROOT, "src", "assets", "img", "logo.svg"), encoding="utf-8").read().strip()) \
    .replace("<svg ", '<svg class="wz-merk-ico" aria-hidden="true" focusable="false" ', 1)

def wz_ico(naam, klasse="wz-ico"):
    return f'<svg class="{klasse}" aria-hidden="true"><use href="#i-{naam}"/></svg>'

def wz_pico(naam):
    """Het icoon in een keuzepil; bij een keuze wordt het een vinkje (CSS)."""
    return f'<span class="wz-pico" aria-hidden="true">{wz_ico(naam, "wz-pico-icoon")}{wz_ico("check", "wz-pico-vink")}</span>'

def wz_chips(ids):
    return "".join(
        f'<li><button type="button" class="wz-chip" data-id="{esc(i)}" title="{esc(BY_ID[i]["merk"])}" aria-label="{esc(naam_kort(BY_ID[i]))} van {esc(BY_ID[i]["merk"])}">{esc(naam_kort(BY_ID[i]))}</button></li>'
        for i in ids)

def wizard_venster(totaal, koop):
    tegels = "\n".join(
        f'''            <li><button class="wz-rij" type="button" data-voor="{w}" aria-pressed="false">
              <span class="wz-tegel wz-tegel-{kl}" aria-hidden="true">{wz_ico(ico)}</span>
              <span class="wz-rij-tekst"><b>{t}</b><small>{sub}</small></span>
              {wz_ico("chevron-right", "wz-chevron")}
            </button></li>''' for w, t, sub, kl, ico in TEGELS)
    karakters = "\n".join(
        f'            <button class="wz-keuze" type="button" aria-pressed="false" data-karakter="{k}">{wz_pico(KARAKTER_ICOON[k])}<span>{k.capitalize()}</span></button>' for k in KARAKTERS)
    momenten = "\n".join(
        f'            <button class="wz-keuze" type="button" aria-pressed="false" data-moment="{w}">{wz_pico(MOMENT_ICOON[w])}<span>{esc(t)}</span></button>' for w, t in MOMENTEN)
    seizoenen = "\n".join(
        f'            <button class="wz-keuze" type="button" aria-pressed="false" data-seizoen="{w}">{wz_pico(SEIZOEN_ICOON[w])}<span>{t}</span></button>' for w, t in SEIZOENEN)
    richtingen = "\n".join(
        f'              <button class="wz-keuze wz-richting" type="button" aria-pressed="false" data-richting="{w}"><span class="wz-pico" aria-hidden="true"><i class="wz-kleurstip wz-kleur-{k}"></i>{wz_ico("check", "wz-pico-vink")}</span><span>{t}</span></button>' for w, t, k in RICHTINGEN)
    stappen = budgetstappen()
    budgetten = "\n".join(
        [f'            <button class="wz-keuze wz-budget" type="button" aria-pressed="false" data-budget="{b}"><span>Tot &euro;&nbsp;{b}</span></button>' for b in stappen]
        + [f'            <button class="wz-keuze wz-budget" type="button" aria-pressed="false" data-budget="geen"><span>Maakt niet uit</span></button>'])
    weet = lambda w: f'<button class="wz-keuze wz-weet" type="button" aria-pressed="false" data-wz-weet="{w}">{wz_pico("circle-question-mark")}<span>Weet ik niet</span></button>'
    sterkte = lambda w, t, sub, n, attr="": f'''            <li><button class="wz-rij" type="button" data-sterkte="{w}" aria-pressed="false">
              <span class="wz-tegel wz-tegel-zand wz-golf" data-n="{n}" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="wz-rij-tekst"><b>{t}</b><small{attr}>{sub}</small></span>
              <span class="wz-rondje" aria-hidden="true">{wz_ico("check")}</span>
            </button></li>'''
    return f'''<section class="vak vak-start wz-vak" id="vak" aria-labelledby="vak-kop" data-stap="1">
  {iconen.sprite(WZ_ICONEN)}
  <figure class="vak-foto">
    {foto_html("cadeau-zonlicht", "100vw", "{BASE}", eager=True)}
  </figure>
  <div class="wz-in">
    <div class="wz-omslag">
      <h1 id="vak-kop" class="wz-kop"><span>Vind in</span> <em>één minuut</em> <span>het perfecte</span> <span>parfum.</span></h1>
      <p class="wz-lede">Zes korte vragen en je weet welk parfum een goede match is. Gratis en zonder account!</p>
    </div>

    <div class="wz-app" data-wz data-stap="1" role="region" aria-label="Keuzehulp">
      <span class="wz-glans" aria-hidden="true"></span>
      <div class="wz-app-kop">
        <p class="wz-merk">{WZ_LOGO}<b>ParfumPicker</b><i class="wz-goudstip" aria-hidden="true"></i><span class="wz-telling" data-wz-telling>Vraag <b data-wz-nr>1</b> van 6</span></p>
        <div class="wz-bediening" hidden>
          <span class="wz-balk" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
          <button class="wz-sluit" type="button" aria-label="Wis je antwoorden en begin opnieuw">{wz_ico("x")}</button>
        </div>
      </div>

      <div class="wz-podium">
        <!-- Vraag 1 -->
        <div class="wz-stap" data-stap="1" role="group" aria-labelledby="wz-v1">
          <h2 class="wz-vraag" id="wz-v1" tabindex="-1">Voor wie zoek je een <em>parfum?</em></h2>
          <ul class="wz-rijen" role="list">
{tegels}
          </ul>
        </div>

        <!-- Vraag 2 -->
        <div class="wz-stap" data-stap="2" role="group" aria-labelledby="wz-v2" hidden>
          <h2 class="wz-vraag" id="wz-v2" tabindex="-1" data-wz-tekst="v2">Draagt hij nu een parfum dat je <em>kent?</em></h2>
          <div class="wz-slot" data-wz-slot>
            <p class="wz-hint" id="wz-hint2">Zoek op naam of merk, dan zoeken we geuren die erop lijken. Je mag er twee kiezen.</p>
            <ul class="wz-gekozen-lijst" role="list" aria-label="Gekozen" data-wz-gekozen hidden></ul>
          </div>
          <div class="wz-zoek-blok">
            <div class="wz-zoek">
              <label class="vh" for="wz-zoekveld">Zoek een parfum op naam of merk</label>
              {wz_ico("search", "wz-zoek-loep")}
              <input class="wz-veld wz-zoek-veld" id="wz-zoekveld" type="search" placeholder="Bijvoorbeeld Dior Homme Intense" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="wz-lijst" aria-describedby="wz-hint2">
              <ul class="wz-lijst" id="wz-lijst" role="listbox" aria-label="Gevonden parfums" hidden></ul>
            </div>
            <p class="wz-zoek-status" aria-live="polite"></p>
          </div>
          <!-- Weet ik niet staat boven de bekende namen: op een telefoon zie je hem zo zonder te scrollen -->
          <div class="wz-weet-rij wz-weet-rij--2">{weet("geur")}</div>
          <div class="wz-bekend-blok" data-wz-bekend-blok>
            <p class="wz-label" id="wz-bekend-label">Of kies een bekende naam</p>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="haar" hidden>{wz_chips(BEKEND_HAAR)}</ul>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="hem" hidden>{wz_chips(BEKEND_HEM)}</ul>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="zelf" hidden>{wz_chips(BEKEND_HEM[:5] + BEKEND_HAAR[:5])}</ul>
          </div>
          <div class="wz-richtingen" role="group" aria-labelledby="wz-richting-label" hidden>
            <p class="wz-label" id="wz-richting-label" data-wz-tekst="richting">Welke kant gaat zijn smaak op?</p>
            <div class="wz-keuzes wz-keuzes-4">
{richtingen}
            </div>
          </div>
        </div>

        <!-- Vraag 3 -->
        <div class="wz-stap" data-stap="3" role="group" aria-labelledby="wz-v3" hidden>
          <h2 class="wz-vraag" id="wz-v3" tabindex="-1" data-wz-tekst="v3">Hoe zou je hem <em>omschrijven?</em></h2>
          <div class="wz-subrij">
            <p class="wz-hint" id="wz-hint3">Kies er hooguit drie.</p>
            <p class="wz-teller" data-wz-teller aria-live="polite">Nog niets gekozen</p>
          </div>
          <div class="wz-keuzes wz-karakters" role="group" aria-labelledby="wz-v3" aria-describedby="wz-hint3">
{karakters}
          </div>
          <p class="wz-noot" aria-live="polite"></p>
          <div class="wz-anders-rij">
            <div class="wz-anders">
              <label class="vh" for="wz-anders">Anders, namelijk: typ zelf een woord</label>
              {wz_ico("pencil", "wz-anders-ico")}
              <input class="wz-veld wz-anders-veld" id="wz-anders" type="text" placeholder="Anders, namelijk…" autocomplete="off" maxlength="80" data-wz-anders>
            </div>
            {weet("karakter")}
          </div>
        </div>

        <!-- Vraag 4 -->
        <div class="wz-stap" data-stap="4" role="group" aria-labelledby="wz-v4" hidden>
          <h2 class="wz-vraag" id="wz-v4" tabindex="-1">Hoe aanwezig mag de geur <em>zijn?</em></h2>
          <ul class="wz-rijen" role="list">
{sterkte("subtiel", "Subtiel", "Dichtbij, alleen wie naast hem staat ruikt het", 1, ' data-wz-tekst="subtiel"')}
{sterkte("gemiddeld", "Gemiddeld", "Merkbaar in een kamer, zonder te overheersen", 2)}
{sterkte("opvallend", "Opvallend", "Je ruikt het nog even als hij voorbijloopt", 3, ' data-wz-tekst="opvallend"')}
          </ul>
          <div class="wz-weet-rij">{weet("sterkte")}</div>
        </div>

        <!-- Vraag 5 -->
        <div class="wz-stap" data-stap="5" role="group" aria-labelledby="wz-v5" hidden>
          <h2 class="wz-vraag" id="wz-v5" tabindex="-1" data-wz-tekst="v5">Wanneer draagt hij het <em>vooral?</em></h2>
          <p class="wz-hint">Kies wat past, meer mag ook.</p>
          <div class="wz-keuzes wz-keuzes-2" role="group" aria-labelledby="wz-v5">
{momenten}
          </div>
          <p class="wz-label" id="wz-seizoen-label">Seizoen</p>
          <div class="wz-keuzes wz-keuzes-2" role="group" aria-labelledby="wz-seizoen-label">
{seizoenen}
          </div>
          <div class="wz-weet-rij">{weet("moment")}</div>
        </div>

        <!-- Vraag 6 -->
        <div class="wz-stap" data-stap="6" role="group" aria-labelledby="wz-v6" hidden>
          <h2 class="wz-vraag" id="wz-v6" tabindex="-1">Hoeveel wil je <em>uitgeven?</em></h2>
          <p class="wz-hint">We kijken naar de prijs van de goedkoopste fles in de winkel.</p>
          <div class="wz-keuzes wz-budgetten" role="group" aria-labelledby="wz-v6">
{budgetten}
          </div>
        </div>

        <!-- Het rekenmoment -->
        <div class="wz-stap wz-reken" data-stap="7" role="group" aria-labelledby="wz-reken-kop" hidden>
          <h2 class="vh" id="wz-reken-kop" tabindex="-1">We zoeken je parfum</h2>
          <div class="wz-reken-fles" data-wz-rekenfles aria-hidden="true"></div>
          <ol class="wz-reken-regels" data-wz-regels aria-live="polite"></ol>
          <button class="wz-overslaan" type="button" aria-label="Overslaan en meteen naar de uitslag">Overslaan</button>
        </div>
      </div>

      <div class="wz-voet">
        <div class="wz-dok" hidden>
          <button class="wz-terug" type="button" aria-label="Vorige vraag">{wz_ico("chevron-left")}</button>
          <button class="wz-verder" type="button" data-wz-verder aria-disabled="true"><span data-wz-verder-tekst>Volgende</span>{wz_ico("chevron-right")}</button>
        </div>
        <div class="wz-live">
          <div class="wz-fles" data-wz-fles aria-hidden="true"></div>
          <div class="wz-live-tekst">
            <p class="wz-zin" data-wz-zin hidden></p>
            <p class="wz-tal"><b class="wz-getal" data-wz-getal>{koop}</b> <span class="wz-tal-tekst" data-wz-tekst-aantal data-start="parfums, nu te koop bij {{WINKEL}}">parfums, nu te koop bij {{WINKEL}}</span></p>
            <p class="wz-profiel" data-wz-richting>Bij elk antwoord kleurt dit flesje mee.</p>
            <p class="wz-nu"><button class="wz-nu-knop" type="button" data-wz-nu>Laat nu al de uitslag zien</button></p>
          </div>
          <p class="vh" aria-live="polite" data-wz-meld></p>
        </div>
      </div>
    </div>
    <noscript><p class="wz-noscript">De keuzehulp rekent in je browser. Zet JavaScript aan om te beginnen, of kijk bij <a href="{{LIJSTJES}}">de lijstjes</a>.</p></noscript>
  </div>
</section>'''

# ---------- homepage ----------
def build_homepage():
    path = "/"
    base = depth_base(path)
    v = ASSET_VERSION
    totaal = len(PERFUMES)
    koop, winkel, _datum = te_koop_aantal()
    vak = (wizard_venster(totaal, koop).replace("{BASE}", base)
           .replace("{WINKEL}", esc(winkel).replace(" ", "\u00a0")).replace("{LIJSTJES}", rel("/lijstjes/", base)))

    # 1b. Welk parfum past bij mij? Een kort blok onder het keuzehulpvak: de vraag die mensen in Google typen, met een link naar het vak.
    welk = f'''<section class="welk" aria-labelledby="welk-kop">
  <div class="breed">
    <h2 id="welk-kop">Welk parfum past bij mij?</h2>
    <p class="lede">Je kiest wat je lekker vindt, hoeveel je wilt uitgeven en wanneer de geur gedragen wordt, voor jezelf of als cadeau. Daarna zie je welke geuren passen, met de prijs erbij.</p>
    <a class="lees-link" href="{rel("/#vak", base)}" data-start data-umami-event="ingang" data-umami-event-soort="blok" data-umami-event-naam="welk-parfum">Start de keuzehulp {icon("arrow")}</a>
  </div>
</section>'''

    # 2. Zelf rondkijken: vier tegels naar de overzichten (meting ingang, soort tegel).
    n_haar, n_hem = len(voor_lijst("haar")), len(voor_lijst("hem"))
    lijstje50 = next((l for l in lijstjes.LIJSTJES if l["slug"] == "parfum-tot-50-euro"), None)
    tegels = [("haar", rel("/voor-haar/", base), "cadeau-zonlicht", "Parfum voor haar", f"{n_haar} geuren, van fris tot warm"),
              ("hem", rel("/voor-hem/", base), "cadeau-openen", "Parfum voor hem", f"{n_hem} geuren, van fris tot houtig")]
    if lijstje50:
        tegels.append(("budget", lijstje_href(lijstje50, base), lijstje50.get("foto") or "cadeau-inpakken", "Tot € 50", "Bekende namen voor een kleiner budget"))
    tegels.append(("lijstjes", rel("/lijstjes/", base), "cadeau-doos-touw", "Lijstjes", "Rijtjes per seizoen en gelegenheid"))
    tegel_html = "\n".join(
        f'''    <li><a class="rond-tegel" href="{href}" data-umami-event="ingang" data-umami-event-soort="tegel" data-umami-event-naam="{sleutel}">
      <span class="rond-foto">{foto_html(foto, "(min-width: 900px) 22vw, 46vw", base, alt="")}</span>
      <span class="rond-tekst"><span class="rond-titel">{esc(titel)}</span><span class="rond-regel">{esc(regel)}</span></span>
    </a></li>''' for sleutel, href, foto, titel, regel in tegels)
    rond = f'''<section class="rond" aria-labelledby="rond-kop">
  <div class="breed">
    <div class="rond-kop">
      <h2 id="rond-kop">Zelf rondkijken, zonder <em>vragen</em></h2>
      <p class="lede">Alle geuren die je nu kunt bestellen, met foto en prijs.</p>
    </div>
    <ul class="rond-tegels rond-tegels--{len(tegels)}" role="list">
{tegel_html}
    </ul>
  </div>
</section>'''

    # 4. Het blok van het seizoen (inhoud/seizoen.md). Valt terug op "Lijstjes om uit te kiezen" als de datum voorbij is.
    def seizoen_blok(s, lijst, sid, verborgen=False, tot="", vanaf=""):
        foto = (s.get("foto") if s else "") or (lijst[0].get("foto") if lijst else "") or "avond-kaarsen"
        kaarten = "\n".join(lijstje_kaart_html(l, base) for l in lijst)
        attr = (f' data-seizoen="home" data-vanaf="{vanaf}" data-tot="{tot}"' if tot else ' data-seizoen-terug="home"') + (" hidden" if verborgen else "")
        klasse = "" if tot else " seizoen-terug"
        kop = esc((s or SEIZOEN_TERUG)["kop"])
        return f'''<section class="cadeaus{klasse}" id="{sid}" aria-labelledby="{sid}-kop"{attr}>
  <div class="breed cadeaus-kop">
    <div class="cadeaus-tekst">
      <h2 id="{sid}-kop">{kop}</h2>
      <p class="lede">{esc((s or SEIZOEN_TERUG)["zin"])}</p>
      <a class="lees-link lees-link-licht" href="{rel("/lijstjes/", base)}">Alle lijstjes {icon("arrow")}</a>
    </div>
    <figure class="cadeaus-foto">{foto_html(foto, "(min-width: 900px) 56vw, 100vw", base, alt="")}</figure>
  </div>
  <ul class="breed lijstjes lijstjes--{len(lijst)}" role="list">
{kaarten}
  </ul>
</section>'''
    cadeaus = "\n".join(seizoen_blok(z["s"], z["lijst"], "lijstjes" if i == 0 else f"lijstjes-{i + 1}", verborgen=bool(i), tot=z["tot"], vanaf=z["vanaf"])
                        for i, z in enumerate(SEIZOENEN_NU))
    cadeaus += ("\n" if cadeaus else "") + seizoen_blok(None, TERUG_LIJSTJES, "seizoen-terug", verborgen=bool(SEIZOENEN_NU))

    # 6. Gidsen: één uitgelichte gids groot, vier andere met foto.
    arts = list(artikelen.ARTIKELEN)
    eerste = next((a for a in arts if a.get("uitgelicht")), arts[0]) if arts else None
    rest = [a for a in arts if a is not eerste][:4]
    uitgelicht = f'''<article class="uitgelicht">
    <figure class="uitgelicht-foto">{foto_html(eerste["foto"], "100vw", base, alt="")}</figure>
    <div class="breed uitgelicht-in">
      <div class="uitgelicht-blad">
        <p class="rubriek">Uitgelicht</p>
        <h3><a href="{gids_href(eerste["slug"], base)}" data-umami-event="naar-gids">{esc(eerste["title"])}</a></h3>
        <p>{esc(eerste["excerpt"])}</p>
        <p class="leestijd">{eerste["minuten"]} minuten lezen</p>
      </div>
    </div>
  </article>''' if eerste and eerste.get("foto") else ""
    if eerste and not eerste.get("foto"):
        rest = [eerste] + rest[:3]
    kleine = "\n".join(
        f'''    <li><a class="artikel" href="{gids_href(a["slug"], base)}" data-umami-event="naar-gids">
      <span class="artikel-foto">{lijstje_foto(a.get("foto"), "(min-width: 900px) 25vw, 60vw", base)}</span>
      <span class="artikel-tekst"><span class="artikel-titel">{esc(a["title"])}</span><span class="leestijd">{a["minuten"]} minuten lezen</span></span>
    </a></li>''' for a in rest)
    lezen = f'''<section class="lezen" id="artikelen" aria-labelledby="lezen-kop">
  <div class="breed sectie-kop lezen-kop">
    <h2 id="lezen-kop">Gidsen over parfum kiezen en geven</h2>
    <a class="lees-link" href="{rel(GIDS_PAD, base)}">Alle gidsen {icon("arrow")}</a>
  </div>
  {uitgelicht}
  <ul class="breed artikelen" role="list">
{kleine}
  </ul>
</section>''' if arts else ""

    # 5. Bekende namen: voor haar en voor hem, alleen wat te koop is. Het laatste kaartje gaat naar alle geuren.
    #    Minder dan vier te koop? Dan valt die tab weg (en zonder tabs ook de wissel).
    def bekend_kaarten(ids):
        return [BY_ID[i] for i in ids if i in BY_ID and koop_info(i)][:7]
    panelen = [(w, bekend_kaarten(BEKENDE_NAMEN[w])) for w in ("haar", "hem")]
    panelen = [(w, ps) for w, ps in panelen if len(ps) >= 4]
    def bekend_paneel(wie, ps, eerste_tab):
        n = n_haar if wie == "haar" else n_hem
        kaarten_ = [parfum_kaart_html(p, base, "home-bekend", blok=None, event="kaart-home") for p in ps]
        kaarten_.append(f'<li><a class="fles fles-meer" href="{rel(f"/voor-{wie}/#alle", base)}"><span class="fles-meer-tekst">Alle {n} geuren voor {wie}</span>{icon("arrow")}</a></li>')
        rol = f' role="tabpanel" id="paneel-{wie}" aria-labelledby="tab-{wie}"' if len(panelen) > 1 else ""
        return f'''  <div class="breed"{rol}{"" if eerste_tab else " hidden"}>
    <ul class="flessen" role="list">
{chr(10).join(kaarten_)}
    </ul>
  </div>'''
    wissel = ""
    if len(panelen) > 1:
        wissel = ('<div class="wissel" role="tablist" aria-label="Bekende namen voor haar of voor hem">'
                  '<button type="button" role="tab" id="tab-haar" aria-controls="paneel-haar" aria-selected="true">Voor haar</button>'
                  '<button type="button" role="tab" id="tab-hem" aria-controls="paneel-hem" aria-selected="false" tabindex="-1">Voor hem</button></div>')
    _k, _winkel, _datum = te_koop_aantal()
    bekend = f'''<section class="bekend" id="bekend" aria-labelledby="bekend-kop">
  <div class="breed sectie-kop bekend-kop">
    <div>
      <h2 id="bekend-kop">Bekende namen, met wat ze nu kosten</h2>
      <p class="lede">Geuren die je vast weleens bent tegengekomen.</p>
    </div>
    {wissel}
  </div>
{chr(10).join(bekend_paneel(w, ps, i == 0) for i, (w, ps) in enumerate(panelen))}
  <p class="breed bekend-datum">Prijzen van {esc(_winkel)} van {datum_nl(_datum)}.</p>
</section>''' if panelen else ""

    content = "\n\n".join(x for x in (vak, welk, rond, uitleg_html(base), cadeaus, bekend, lezen) if x)

    cfg = json.dumps({
        "home": rel("/", base),
        "uitslag": "uitslag/",
        "uitslagIndex": rel("/uitslag/", base),
        "engine": rel("/assets/js/engine.js", base) + "?v=" + v,
        "data": base + "assets/data/bronnen.js?v=" + BRONNEN_VERSIE,
        "idAlias": ID_ALIAS,
    })
    # Staat er al een antwoord in het adres, dan houden we het venster onzichtbaar tot de wizard het goed heeft gezet.
    extra_head = f'''<script>
(function(){{var d=document.documentElement;if(/[?&](stap|voor)=/.test(location.search)){{d.classList.add('wz-laadt');setTimeout(function(){{d.classList.remove('wz-laadt');}},4000);}}}})();
window.PP_CONFIG = {cfg};
</script>'''
    html_out = base_page(
        title="ParfumPicker.nl: vind in één minuut het perfecte parfum",
        description="Vind in één minuut het perfecte parfum, voor een cadeau of voor jezelf. De keuzehulp stelt zes korte vragen, gratis en zonder account. Daarna zie je welke geur we zouden nemen, en waarom.",
        content=content, path=path, extra_head=extra_head, scripts=("tekst.js", "meet.js", "adres.js", "fles.js", "wizard.js", "uitleg.js"),
        ld=[{"@context": "https://schema.org", **org_ld(True)},
            {"@context": "https://schema.org", "@type": "WebSite", "@id": SITE_URL + "/#website", "name": ORG_NAAM, "url": SITE_URL + "/",
             "inLanguage": "nl-NL", "publisher": {"@id": SITE_URL + "/#organisatie"}}])
    write_page(path, html_out)

# De uitlegvideo op Home (20 seconden). uitleg.js laat hem zonder geluid spelen zodra hij in beeld is;
# zonder JavaScript is het een gewone video met bediening.
UITLEG_TEKST = ("Een parfum kiezen voor iemand anders... Lastig? Niet met de gratis tool ParfumPicker. "
                "Zes korte vragen en onze database berekent welk parfum een goede match is. "
                "Zo vind je binnen één minuut het perfecte parfum. Gratis en zonder account. Probeer het nu.")

def uitleg_html(base):
    video = lambda n: rel("/assets/video/" + n, base)
    luid = ('<svg class="uitleg-luid" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/>'
            '<path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/></svg>'
            '<svg class="uitleg-stil" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/>'
            '<path d="M22 9l-6 6"/><path d="M16 9l6 6"/></svg>')
    speel = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 6 4.8z"/></svg>'
    return f'''<section class="uitleg" id="uitleg" aria-labelledby="uitleg-kop">
  <div class="breed">
    <div class="sectie-kop uitleg-kop">
      <div>
        <h2 id="uitleg-kop">Zo werkt de <em>keuzehulp</em></h2>
        <p class="lede">Welk parfum past perfect bij hem of haar? ParfumPicker is een gratis tool die je helpt bij je keuze. In deze video leggen we in 20 seconden uit hoe het werkt.</p>
      </div>
      <a class="lees-link" href="{rel("/hoe-het-werkt/", base)}">Meer over hoe we kiezen {icon("arrow")}</a>
    </div>
    <div class="uitleg-video" data-uitleg>
      <video controls muted playsinline preload="none" width="1920" height="1080" poster="{video("uitleg-poster.jpg")}"
        aria-label="Uitlegvideo van twintig seconden: zo werkt de keuzehulp" aria-describedby="uitleg-tekst">
        <source src="{video("uitleg-liggend-720.mp4")}" type="video/mp4" media="(max-width: 999px)">
        <source src="{video("uitleg-liggend.mp4")}" type="video/mp4">
      </video>
      <button type="button" class="uitleg-speel" hidden>{speel}<span>Bekijk de video</span></button>
      <button type="button" class="uitleg-geluid" aria-pressed="false" hidden>{luid}<span>Geluid aan</span></button>
    </div>
    <details class="uitleg-lees">
      <summary>Lees de tekst van de video <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></summary>
      <p id="uitleg-tekst">{esc(UITLEG_TEKST)}</p>
    </details>
  </div>
</section>'''

def lijstje_kaart_html(l, base, groot=False, tag="li", verborgen=False):
    """Een lijstje als kaartje: foto, titel, kort en "9 geuren, vanaf € 29,95". Telt als naar-lijstje."""
    vanaf = min(m["prijs"] for _, m in l["parfums"]) if l["parfums"] else None
    n = len(l["parfums"])
    sizes = "(min-width: 900px) 48vw, 100vw" if groot else "(min-width: 900px) 24vw, 70vw"
    foto = f'<span class="lijstje-foto">{foto_html(l["foto"], sizes, base, alt="")}</span>' if l.get("foto") else '<span class="lijstje-foto lijstje-foto--leeg"></span>'
    prijs = f'<span class="lijstje-prijs">{n} geur{"" if n == 1 else "en"}, vanaf {euro(vanaf)}</span>' if vanaf is not None else ""
    kaart = f'''<a class="lijstje{" lijstje--groot" if groot else ""}" href="{lijstje_href(l, base)}" data-umami-event="naar-lijstje">
      {foto}
      <span class="lijstje-tekst"><span class="lijstje-titel">{esc(l["title"])}</span>
      <span class="lijstje-kort">{esc(l["kort"])}</span>
      {prijs}</span>
    </a>'''
    return f"    <li{' hidden' if verborgen else ''}>{kaart}</li>" if tag == "li" else kaart

print("componenten geladen")

# build_homepage() draait verderop, na de definitie van het parfumkaartje (parfum_kaart_html), dat ook op Home staat.

# De geurrichting zoals de keuzehulp hem noemt (familie_hoofd in de data heet Amber en Houtachtig).
RICHTING_WOORD = {"Bloemig": "Bloemig", "Amber": "Warm", "Fris": "Fris", "Houtachtig": "Houtig"}
# Noten zoals we ze laten zien: de data volgt de winkels, op de site volgen we docs/woordenlijst.md.
# De uitslag krijgt deze lijst mee via PP_CONFIG (nootWoord), zodat er maar één lijst is.
NOOT_WOORD = {"musk": "muskus", "witte musk": "witte muskus", "tonka": "tonkaboon", "ambroxan": "ambergrijs", "ambrox": "ambergrijs", "cardamom": "kardemom", "witte hout": "wit hout",
              "houtachtig": "hout", "houtachtige noten": "hout", "aquatische noten": "zeelucht", "opoponax": "zoete hars",
              "daisy-accord": "madeliefje", "zilte accord": "zout", "kaviaar-accord": "kaviaar", "fruitig accord": "fruit",
              "mineraal accord": "steen", "houtaccoorden": "hout"}

def noot_tekst(n):
    n = n.strip().lower()
    return NOOT_WOORD.get(n, n)

# ---------- /uitslag/: de uitslag ----------

def idee_html(soort, titel, kort, href, foto, event, base):
    beeld = foto_html(foto, "112px", base, alt="") if foto in FOTOS else ""
    return (f'<li><a class="idee" href="{href}"{meet_attr(event)}><span class="idee-foto">{beeld}</span>'
            f'<span class="idee-tekst"><span class="idee-soort">{soort}</span><span class="idee-titel">{esc(titel)}</span><span class="idee-kort">{esc(kort)}</span></span></a></li>')

def uitslag_ideeen(base):
    """Meer ideeën in deze richting (uitslag, onder de andere keuzes): de lijstjes met hun regel, en twee gidsen.
    uitslag.js kiest er hooguit twee lijstjes en één gids uit, met de regel uit docs/plan-indeling.md."""
    lijst = [{"slug": l["slug"], "geslacht": l.get("geslacht", ""), "familie": l.get("familie", ""), "max_prijs": l.get("max_prijs"),
              "html": idee_html("Lijstje", l["title"], l["kort"], rel(f'/lijstjes/{l["slug"]}/', base), l.get("foto"), "naar-lijstje", base)}
             for l in lijstjes.LIJSTJES]
    gidsen = {}
    for sleutel, slug in (("weetniet", "parfum-cadeau-kiezen-zonder-kennis"), ("anders", "wat-betekent-edt-edp-parfum")):
        a = next((x for x in artikelen.ARTIKELEN if x["slug"] == slug), None)
        if a:
            gidsen[sleutel] = idee_html("Gids", a["title"], a["excerpt"], gids_href(slug, base), a.get("foto"), "naar-gids", base)
    return {"lijstjes": lijst, "gidsen": gidsen}

def build_uitslag():
    path = "/uitslag/"
    base = depth_base(path)
    v = ASSET_VERSION
    cfg = json.dumps({
        "home": rel("/", base),
        "base": base,
        "engine": rel("/assets/js/engine.js", base) + "?v=" + v,
        "data": base + "assets/data/bronnen.js?v=" + BRONNEN_VERSIE,
        "verhalen": base + "assets/data/verhalen.json?v=" + VERHALEN_VERSIE,
        "nootWoord": NOOT_WOORD,
        "idAlias": ID_ALIAS,
        "verzend": {pid: a["verzendkosten"] for pid, a in (_AANBOD or {}).get("parfums", {}).items() if isinstance(a.get("verzendkosten"), (int, float))},
        "tegenvalt": gids_href("parfum-gekregen-niet-lekker", base),
        "ideeen": uitslag_ideeen(base),
        "voorHaar": rel("/voor-haar/", base),
        "voorHem": rel("/voor-hem/", base),
    })
    content = f'''<section class="vak vak-uitslag" aria-label="Je uitslag">
  <figure class="vak-foto">{foto_html("amber-glas", "100vw", base, eager=True, alt="")}</figure>
  <div class="vak-in">
    <article class="blad uk" data-uitslag>
      <p class="uitslag-laden" data-uitslag-laden aria-live="polite">Even rekenen, je uitslag komt eraan.</p>
      <noscript><p>De uitslag rekent in je browser. Zet JavaScript aan, of kijk bij <a href="{rel("/lijstjes/", base)}">de lijstjes</a>.</p></noscript>
    </article>
  </div>
</section>'''
    extra_head = f"<script>window.PP_CONFIG = {cfg};</script>"
    write_page(path, base_page("Een parfum dat bij iemand past | ParfumPicker.nl", "Iemand koos dit parfum met de keuzehulp. Bekijk waarom het past en wat het kost.", content, path, noindex=True, zonder_url=True, extra_head=extra_head, scripts=("tekst.js", "meet.js", "adres.js", "fles.js", "maat.js", "koopbalk.js", "tegenspraak.js", "uitslag.js")))

build_uitslag()
print("uitslag geschreven")

# ---------- het parfumkaartje (Voor haar, Voor hem; later ook lijstjes, zoeken en vergelijkbaar) ----------
# Zie docs/plan-indeling.md, "Het parfumkaartje". Eén functie, zodat elke pagina hetzelfde kaartje toont:
# productfoto, merk, naam, één regel hoe het ruikt, "Vanaf € 34,95 · 30 ml" en de knop naar de winkel.
def _lees_cadeau():
    """data/cadeau.jsonl: per parfum dat te koop is een korte geurregel (kort) en een zin over het geven (als_cadeau)."""
    uit = {}
    pad = os.path.join(ROOT, "data", "cadeau.jsonl")
    if os.path.exists(pad):
        with open(pad, encoding="utf-8") as f:
            for regel in f:
                if regel.strip():
                    c = json.loads(regel)
                    uit[c["id"]] = c
    return uit

CADEAU = _lees_cadeau()

def kort_regel(p):
    """Eén regel hoe het ruikt, zonder punt. Uit data/cadeau.jsonl (veld kort). Ontbreekt die, dan maken we hem zelf:
    het woord van de richting, 'met' en de eerste twee hartnoten (of topnoten), bijvoorbeeld 'Bloemig, met jasmijn en roos'."""
    k = ((CADEAU.get(p["id"]) or {}).get("kort") or "").strip().rstrip(".")
    if k:
        return k
    woord = RICHTING_WOORD.get(p.get("familie_hoofd"), "")
    noten = list(dict.fromkeys(noot_tekst(n) for n in (p.get("noten_hart") or p.get("noten_top") or []) if n.strip()))[:2]
    if woord and noten:
        return f"{woord}, met {_opsomming(noten)}"
    if noten:
        return _opsomming(noten).capitalize()
    return woord

def _dubbele_namen():
    """Merk en naam die bij de parfums die te koop zijn vaker voorkomen (Hero als eau de toilette en als parfum)."""
    tel = {}
    for p in PERFUMES:
        if koop_info(p["id"]):
            sleutel = (p["merk"].lower(), p["naam"].lower())
            tel[sleutel] = tel.get(sleutel, 0) + 1
    return {s for s, n in tel.items() if n > 1}

DUBBELE_NAMEN = _dubbele_namen()

def kaart_naam(p):
    """De naam op een kaartje. Staat dezelfde naam van hetzelfde merk er vaker, dan komt de concentratie erachter
    ('Hero, Eau de Parfum'), anders lijkt het een dubbel kaartje."""
    if (p["merk"].lower(), p["naam"].lower()) not in DUBBELE_NAMEN:
        return p["naam"]
    conc = CONC_VOLUIT.get(p["concentratie"], p["concentratie"])
    return p["naam"] + ", " + " ".join(w if w == "de" else w[:1].upper() + w[1:] for w in conc.split())

def prijs_regel(k):
    """'Vanaf € 34,95 · 30 ml', of zonder 'Vanaf' als er maar één maat is."""
    return f'{"Vanaf " if k["aantal"] > 1 else ""}{euro(k["maat"]["prijs"])} · {fmt_ml(k["maat"]["ml"])}\u00a0ml'

MERK_ALIAS = {"Giorgio Armani": ["Armani"], "Yves Saint Laurent": ["YSL", "Saint Laurent"], "Jean Paul Gaultier": ["Gaultier", "JPG"],
              "Dolce & Gabbana": ["D&G", "Dolce"], "Paco Rabanne": ["Rabanne"], "Hugo Boss": ["Boss"], "Calvin Klein": ["Calvin"],
              "Carolina Herrera": ["Herrera"], "Ralph Lauren": ["Lauren"], "Marc Jacobs": ["Jacobs"], "Viktor & Rolf": ["Viktor&Rolf"]}

def _andere_merken_patronen():
    """Wat in een tekst naar een parfum wijst als (tekst, id), voor teksten op een parfumpagina: 'Si van Armani', 'Armani Si', 'Dior Sauvage',
    en de volledige naam zonder merk als die uit twee of meer woorden bestaat en bij één parfum hoort ('Black Opium'). Een kale naam van
    één woord telt niet mee (Perfect, Bad en Legend zijn ook gewone woorden). Hoort een naam bij een merk bij meer dan één parfum, dan
    linkt hij alleen als er één is die exact zo heet (Sauvage is de eau de toilette); anders blijft hij ongelinkt. Eén keer gemaakt."""
    per_merk, kaal = {}, {}
    for q in PERFUMES:
        per_merk.setdefault((q["merk"], naam_kort(q)), []).append(q)
        kaal.setdefault(naam_kort(q), []).append(q)
    def kies(lijst, kort):
        exact = [q for q in lijst if q["naam"] == kort]
        return lijst[0] if len(lijst) == 1 else exact[0] if len(exact) == 1 else None
    uit = {}
    for (merk, kort), lijst in per_merk.items():
        q = kies(lijst, kort)
        if q is None:
            continue
        for m in [merk] + MERK_ALIAS.get(merk, []):
            for tekst in (f"{kort} van {m}", f"{m} {kort}"):
                uit.setdefault(tekst, q["id"])
    for kort, lijst in kaal.items():
        q = kies(lijst, kort) if " " in kort and len(kort) >= 8 else None
        if q is not None:
            uit.setdefault(kort, q["id"])
    return uit

_ANDERE_MERKEN = None
_TWEELING = {}

def _heeft_tweeling(q):
    """Is er bij hetzelfde merk een parfum van het andere geslacht dat met deze naam begint? The One (dames) en The One for Men, Eternity en
    Eternity for Men, Light Blue en Light Blue Pour Homme. Wie 'The One' schrijft op de pagina van een herengeur, bedoelt vaak die
    van de heren: dan linken we niet."""
    if q["id"] not in _TWEELING:
        kort = naam_kort(q)
        _TWEELING[q["id"]] = q["geslacht"] in ("dames", "heren") and any(
            r["merk"] == q["merk"] and r["geslacht"] in ("dames", "heren") and r["geslacht"] != q["geslacht"] and naam_kort(r).startswith(kort + " ")
            for r in PERFUMES)
    return _TWEELING[q["id"]]

_MERKNAMEN = sorted({q["merk"] for q in PERFUMES}, key=len, reverse=True)

def zin_met_links(tekst, p, base, andere_merken=False):
    """Een zin op een kaartje (past_bij) met een link naar een ander parfum van hetzelfde merk dat erin genoemd wordt,
    zoals "de gewone Cool Water" bij Cool Water Intense (check_paden eis 4: elke parfumnaam in een lijstje linkt).
    Alleen namen die bij dat merk maar bij één parfum horen; de eigen naam linkt niet. Geeft veilige HTML.
    andere_merken=True (de teksten op een parfumpagina: cadeau en geurverhaal): ook parfums van andere merken, zie
    _andere_merken_patronen(). Dan linkt elke geur hooguit één keer in de tekst, nooit naar de pagina zelf, en niet naar een
    parfum van het andere geslacht als dat een tweeling heeft (zie _heeft_tweeling)."""
    global _ANDERE_MERKEN
    namen = {}
    for q in PERFUMES:
        if q["merk"] == p["merk"]:
            namen.setdefault(naam_kort(q), []).append(q["id"])
    kandidaten = {n: (ids[0] if len(ids) == 1 else None) for n, ids in namen.items() if len(n) >= 4}   # None: niet eenduidig, blijft ongelinkt
    if andere_merken:
        if _ANDERE_MERKEN is None:
            _ANDERE_MERKEN = _andere_merken_patronen()
        for n, pid in _ANDERE_MERKEN.items():
            kandidaten.setdefault(n, pid)
    if not kandidaten:
        return esc(tekst)
    patroon = "|".join(re.escape(n) for n in sorted(kandidaten, key=len, reverse=True))
    uit, vorige, gelinkt = [], 0, set()
    for m in re.finditer(rf"(?<![\w'])(?:{patroon})(?![\w'])(?!-\w)", tekst):
        pid = kandidaten[m.group(0)]
        if pid is None or pid == p["id"]:
            continue
        # "Narciso" in "Narciso Rodriguez" is de merknaam, geen parfum (review 20-12).
        rest = tekst[m.start():].lower()
        if any(len(mk) > len(m.group(0)) and rest.startswith(mk.lower()) for mk in _MERKNAMEN):
            continue
        if andere_merken and (pid in gelinkt or (BY_ID[pid]["geslacht"] != p["geslacht"] and _heeft_tweeling(BY_ID[pid]))):
            continue
        gelinkt.add(pid)
        uit.append(esc(tekst[vorige:m.start()]))
        uit.append(f'<a href="{rel("/parfums/" + pid + "/", base)}">{esc(m.group(0))}</a>')
        vorige = m.end()
    uit.append(esc(tekst[vorige:]))
    return "".join(uit)

def parfum_kaart_html(p, base, plek, blok="lijst", event="kaart-overzicht", klein=False, lui=True, attrs="", kop="h3", zin="", klasse_extra="", label=None):
    """Het parfumkaartje. Foto en naam gaan naar de parfumpagina; de knop gaat via AWIN naar de winkel, met de plek als clickref.
    - plek: de plek voor de clickref en de meting koopknop (bijvoorbeeld voor-haar).
    - blok en event: de meting bij een klik op foto of naam (kaart-overzicht, blok situatie, richting, bekend of lijst).
    - klein: alleen foto, merk, naam en prijs (de drie voorbeelden bij een situatie of richting), zonder geurregel en knop.
    - attrs: extra attributen op het <li> (de data-velden voor filteren en sorteren).
    - Niet te koop: geen knop, grijs 'Nu niet te koop'. Geen foto: het flesje met de naam dat main.js tekent.
    - label: het kleine label op de foto. None: alleen een unisexgeur krijgt 'Voor haar en hem'. Een tekst: dat label (een gemengd lijstje:
      Voor haar, Voor hem; geuren die erop lijken: Voordeliger, Iets warmer). "": geen label.
    - zin: de ene zin onder de naam. Leeg: hoe het ruikt (kort_regel). In een lijstje: waarom hij erin staat (past_bij).
      blok=None: geen eigenschap blok bij de meting.
    Elk kaartje heeft dezelfde opbouw (Home, Voor haar en hem, lijstjes, gidsen, geuren die erop lijken): foto, merk, naam, één zin,
    prijs ('Vanaf' als er meer maten zijn) en de knop 'Naar de winkel'. 'Bekijk bij {winkel}' is de grote knop bij één parfum
    (parfumpagina, uitslag, Onze keuze)."""
    k = koop_info(p["id"])
    href = rel("/parfums/" + p["id"] + "/", base)
    naam = kaart_naam(p)
    meet = (f' data-umami-event="{event}"' + (f' data-umami-event-blok="{blok}"' if blok else "")) if event else ""
    if label is None:
        label = "Voor haar en hem" if p.get("geslacht") == "unisex" else ""
    label = f'<p class="pk-label">{esc(label)}</p>' if label else ""
    if k:
        prijs = (f'<p class="pk-prijs">{"Vanaf " if k["aantal"] > 1 else ""}{euro(k["maat"]["prijs"])}</p>' if klein
                 else f'<p class="pk-prijs">{prijs_regel(k)}</p>')
    else:
        prijs = '<p class="pk-prijs pk-prijs--geen">Nu niet te koop</p>'
    regel = zin or kort_regel(p)
    regel_html = zin_met_links(zin, p, base) if zin else esc(regel)
    kort = "" if klein or not regel else f'<p class="pk-kort{" pk-zin" if zin else ""}">{regel_html}</p>'
    knop = ""
    if k and not klein:
        winkel = esc(k["winkel"] or "de winkel")
        knop = (f'<a class="knop pk-knop" href="{esc(winkel_link(k["maat"]["url"], plek))}" target="_blank" rel="sponsored nofollow noopener" '
                f'data-umami-event="koopknop" data-umami-event-plek="{plek}">'
                f'Naar de winkel<span class="vh">: {esc(naam)} van {esc(p["merk"])} bij {winkel}</span></a>')
    klasse = ("pk pk--klein" if klein else "pk") + (" " + klasse_extra if klasse_extra else "")
    return (f'<li class="pk-li"{attrs}><article class="{klasse}">'
            f'<a class="pk-foto" href="{href}" tabindex="-1" aria-hidden="true"{meet}>{pack_html(p, lui)}</a>{label}'
            f'<div class="pk-tekst"><p class="pk-merk">{esc(p["merk"])}</p>'
            f'<{kop} class="pk-naam"><a href="{href}"{meet}>{esc(naam)}</a></{kop}>{kort}{prijs}</div>{knop}</article></li>')

# ---------- Voor haar en Voor hem ----------
# Zie docs/plan-indeling.md, hoofdstuk "Voor haar en Voor hem". Van boven naar beneden: de belofte met de knop naar de keuzehulp,
# drie ideeën per situatie, de geurrichtingen, bekende namen, lijstjes en gidsen, alle geuren (zoeken, filters, volgorde:
# src/assets/js/overzicht.js) en de vragen. Zonder JavaScript staan alle kaartjes er, bekende namen eerst.
RICHTING_VAN = {"Fris": "fris", "Bloemig": "bloemig", "Amber": "warm", "Houtachtig": "houtig"}
RICHTING_LABEL = {"fris": "Fris", "bloemig": "Bloemig", "warm": "Zoet en warm", "houtig": "Houtig"}
ZOET_ACCORDS = {"zoet", "praline", "karamel"}

def richting_kaart(p):
    """De richting(en) van een kaartje op Voor haar en Voor hem. Een zoete geur uit een andere familie (La Vie Est Belle,
    Flowerbomb) telt ook mee bij Zoet en warm: wie "zoet parfum" zoekt, verwacht die erbij. Proef ronde 2."""
    r = RICHTING_VAN.get(p["familie_hoofd"], "")
    zoet = any(a.lower() in ZOET_ACCORDS for a in p.get("accords", [])) or "gourmand" in (p.get("familie_sub") or "").lower()
    return f"{r} warm" if r and r != "warm" and zoet else r
RICHTING_BIJV = {"fris": "frisse", "bloemig": "bloemige", "warm": "zoete en warme", "houtig": "houtige"}
STERKTE_VAN = {"intiem": "subtiel", "licht": "subtiel", "gemiddeld": "gemiddeld", "sterk": "opvallend", "zeer sterk": "opvallend"}
STERKTES = [("subtiel", "Subtiel"), ("gemiddeld", "Gemiddeld"), ("opvallend", "Opvallend")]
SEIZOEN_GROEP = {"lente": "lente_zomer", "zomer": "lente_zomer", "herfst": "herfst_winter", "winter": "herfst_winter"}
OVERZICHT_ZICHTBAAR = 24                  # zoveel kaartjes staan meteen in beeld, daaronder "Toon er nog ..."

def merk_sleutel(merk):
    return re.sub(r"[^a-z0-9]+", "-", sorteersleutel(merk)).strip("-")

def merk_letters(merk):
    """De beginletters van een merk van twee of meer woorden: Dolce & Gabbana wordt dg, Yves Saint Laurent ysl. Zo vindt 'D&G' of 'YSL' het merk ook."""
    woorden = [w for w in re.split(r"[^a-z0-9]+", sorteersleutel(merk)) if w]
    return "".join(w[0] for w in woorden) if len(woorden) > 1 else ""

def zoek_woorden(*teksten):
    """De woorden waarop het zoekveld zoekt: kleine letters, zonder accenten. Een apostrof of koppelteken telt niet mee:
    'd'Hermès' geeft zowel 'dhermes' als 'd' en 'hermes'. overzicht.js maakt de zoekterm op dezelfde manier schoon."""
    uit = []
    for t in teksten:
        t = sorteersleutel(t)
        for variant in (re.sub(r"['\u2019`\-]", "", t), re.sub(r"['\u2019`\-]", " ", t)):
            for w in re.split(r"[^a-z0-9]+", variant):
                if w and w not in uit:
                    uit.append(w)
    return uit

OVERZICHT = {
    "haar": {
        "ander": "hem", "zij": "ze", "haar_zijn": "haar", "foto": "cadeau-zonlicht",
        "zoek_voorbeeld": "Bijvoorbeeld Libre",
        "situaties": [
            ("moeder", "Je moeder", "Voor je moeder",
             "Kies iets wat ze elke dag kan dragen: zacht en niet te zoet. Draagt ze al jaren hetzelfde parfum? Dan is iets in die richting een goed begin.",
             [("Bekijk geuren voor elke dag", "moment=dagelijks&sterkte=subtiel,gemiddeld")], ""),
            ("partner", "Je partner", "Voor je partner",
             "Weet je wat ze nu draagt, begin dan daar. Zo niet: een geur voor een avond samen mag wat meer opvallen, warm of bloemig.",
             [("Bekijk geuren voor 's avonds", "moment=avond")], "moment=avond"),
            ("collega", "Een collega", "Voor een collega",
             "Houd het licht. Een geur voor op kantoor ruik je van dichtbij, niet aan de andere kant van de kamer. Een kleine fles is genoeg.",
             [("Bekijk geuren voor op kantoor", "moment=kantoor&sterkte=subtiel,gemiddeld")], "moment=kantoor"),
        ],
        "richting_zin": "Weet je welke kant haar smaak op gaat, begin dan hier. Je hoeft geen noten te kennen.",
        "bloemig": "Roos, jasmijn, oranjebloesem. Van zacht en poederig tot vol en zoet. De meeste damesgeuren horen hierbij.",
        "vragen": [
            ("Ik weet niet welk parfum ze nu draagt. Wat dan?",
             "Kies dan iets wat bijna niemand tegenstaat: niet te zwaar, niet te zoet, iets voor overdag. Weet je hoe je haar zou omschrijven, laat de keuzehulp dan meedenken. Die werkt ook als je bij de geur ‘Weet ik niet’ kiest."),
        ],
    },
    "hem": {
        "ander": "haar", "zij": "hij", "haar_zijn": "zijn", "foto": "cadeau-openen",
        "zoek_voorbeeld": "Bijvoorbeeld Sauvage",
        "situaties": [
            ("vader", "Je vader", "Voor je vader",
             "Draagt hij al jaren hetzelfde? Zoek dan iets wat daarop lijkt, maar net anders. Weet je het niet, begin dan bij een frisse of houtige geur voor elke dag.",
             [("Bekijk geuren voor elke dag", "moment=dagelijks")], ""),
            ("partner", "Je partner", "Voor je partner",
             "Weet je wat hij nu draagt, begin dan daar. Zo niet: iets warms voor de avond, met vanille of kruiden, mag wat meer opvallen.",
             [("Bekijk geuren voor 's avonds", "moment=avond")], "moment=avond"),
            ("collega", "Een collega", "Voor een collega",
             "Houd het licht. Een geur voor op kantoor ruik je van dichtbij, niet aan de andere kant van de kamer. Een kleine fles is genoeg.",
             [("Bekijk geuren voor op kantoor", "moment=kantoor&sterkte=subtiel,gemiddeld")], "moment=kantoor"),
        ],
        "richting_zin": "Weet je welke kant zijn smaak op gaat, begin dan hier. Je hoeft geen noten te kennen.",
        "bloemig": "Roos, jasmijn, oranjebloesem. In een herengeur meestal licht, naast hout of kruiden.",
        "vragen": [
            ("Hij draagt al jaren hetzelfde. Moet ik iets anders geven?",
             "Dat hoeft niet. Je kunt dezelfde geur geven, of iets wat erop lijkt maar net anders is. Vul zijn parfum in bij de keuzehulp, dan zoeken we geuren die in de buurt komen en laten we zijn eigen geur weg."),
            ("Is een sterke geur een goed cadeau?",
             "Alleen als je weet dat hij dat mooi vindt. Bij twijfel is een geur die je van dichtbij ruikt makkelijker. Die kan hij overal dragen, ook op kantoor."),
        ],
    },
}
RICHTING_UITLEG = {
    "fris": "Citroen, bergamot, iets groens of zeelucht. Licht en schoon, zoals na het douchen. Fijn overdag en als het warm is.",
    "warm": "Vanille, kaneel en amber, dat warm en een beetje zoet ruikt, als hars. Op zijn best 's avonds en als het buiten koud is.",
    "houtig": "Ceder, sandelhout, soms wat leer. Droog en rustig, minder zoet dan de rest. Een beetje als een boswandeling.",
}
RICHTING_FOTO = {"fris": "fris-citrus", "bloemig": "bloemig-twee-rozen", "warm": "warm-kaneel", "houtig": "hout-rook"}

def _situatie_regels(wie):
    """De regels uit het plan: welke geuren bij een situatie passen. (p, prijs) -> bool."""
    def heeft(p, veld, waarden):
        return bool(set(p.get(veld) or []) & set(waarden))
    return {
        "moeder": lambda p, pr: "dagelijks" in p["moment"] and p["sillage"] in ("intiem", "licht", "gemiddeld")
                  and heeft(p, "persoonlijkheid", ("elegant", "klassiek", "verfijnd")) and pr <= 100,
        "vader": lambda p, pr: heeft(p, "moment", ("dagelijks", "kantoor")) and p["sillage"] in ("gemiddeld", "sterk")
                 and heeft(p, "persoonlijkheid", ("klassiek", "verfijnd", "elegant", "volwassen", "betrouwbaar")) and pr <= 100,
        "partner": lambda p, pr: heeft(p, "moment", ("avond", "uitgaan")) and heeft(p, "cadeau_gelegenheid", ("valentijn", "jubileum"))
                   and p["sillage"] in ("gemiddeld", "sterk"),
        "collega": lambda p, pr: "kantoor" in p["moment"] and p["sillage"] in ("intiem", "licht", "gemiddeld") and pr <= 80,
    }

def _lees_situaties():
    """inhoud/situaties.md (mag ontbreken): per paneel tot drie ids die voorgaan, als ze nog te koop zijn.
    Koppen als '## Voor haar: moeder', daaronder '- id'."""
    pad = os.path.join(ROOT, "inhoud", "situaties.md")
    uit = {}
    if not os.path.exists(pad):
        return uit
    with open(pad, encoding="utf-8") as f:
        tekst = re.sub(r"<!--.*?-->", "", f.read(), flags=re.S)
    huidig = None
    for regel in tekst.splitlines():
        kop = re.match(r"##\s+Voor\s+(haar|hem)\s*:\s*([a-z0-9-]+)\s*$", regel.strip(), re.I)
        if kop:
            huidig = (kop.group(1).lower(), kop.group(2).lower())
            uit.setdefault(huidig, [])
            continue
        m = re.match(r"\s*[-*]\s+([a-z0-9-]+)\s*$", regel)
        if huidig and m:
            pid = ID_ALIAS.get(m.group(1), m.group(1))
            if pid not in BY_ID:
                raise SystemExit(f"inhoud/situaties.md: '{m.group(1)}' staat niet in data/parfums.jsonl")
            uit[huidig].append(pid)
    return uit

SITUATIES_VAST = _lees_situaties()

def kies_voorbeelden(kandidaten, wie, al_getoond=(), vast=(), aantal=3):
    """Drie voorbeelden volgens het plan: eerst wat in inhoud/bekende-namen.md staat (in die volgorde), dan de goedkoopste.
    Hooguit één per merk, liever een andere familie_sub. Wat al elders op de pagina staat (een eerder blok of de rij Bekende namen,
    zie al_getoond), komt alleen als er niets anders is: eerst laten we de familie_sub los, dan het merk, en pas als laatste de herhaling.
    Vaste ids (inhoud/situaties.md) gaan voor, als ze te koop zijn en bij de pagina horen."""
    bekend = {pid: i for i, pid in enumerate(BEKENDE_NAMEN[wie])}
    ids_lijst = {p["id"] for p in voor_lijst(wie)}
    gekozen = [BY_ID[i] for i in vast if i in ids_lijst][:aantal]
    volgorde = sorted(kandidaten, key=lambda p: (bekend.get(p["id"], 10_000), koop_info(p["id"])["maat"]["prijs"], p["id"]))
    # (niet herhalen, ander merk, andere familie_sub), van streng naar los
    for herhaal_niet, ander_merk, andere_sub in ((True, True, True), (True, True, False), (True, False, False), (False, False, False)):
        for p in volgorde:
            if len(gekozen) >= aantal:
                break
            if p in gekozen:
                continue
            if ander_merk and any(q["merk"] == p["merk"] for q in gekozen):
                continue
            if andere_sub and any(q.get("familie_sub") == p.get("familie_sub") for q in gekozen):
                continue
            if herhaal_niet and p["id"] in al_getoond:
                continue
            gekozen.append(p)
    return gekozen

def keuzehulp_href(base, wie, van, extra=""):
    q = f"voor={wie}" + (f"&{extra}" if extra else "") + f"&stap=2&van={van}"
    return rel("/", base) + "?" + q + "#vak"

def _filter_href(base, path, query):
    return rel(path, base) + "?" + query + "#alle"

def build_voor(wie):
    path = f"/voor-{wie}/"
    base = depth_base(path)
    cfg = OVERZICHT[wie]
    lijst = voor_lijst(wie)
    n = len(lijst)
    plek = f"voor-{wie}"
    winkel = koop_info(lijst[0]["id"])["winkel"] or "de winkel"
    datum = koop_info(lijst[0]["id"])["datum"]
    prijs = {p["id"]: koop_info(p["id"])["maat"]["prijs"] for p in lijst}
    bekend_rang = {pid: i for i, pid in enumerate(BEKENDE_NAMEN[wie])}
    met_verhaal = [p for p in lijst if p["id"] in VERHALEN]
    # De rij Bekende namen staat lager op de pagina, maar telt al mee: situaties en richtingen tonen bij voorkeur andere geuren.
    bekend_p = [BY_ID[i] for i in BEKENDE_NAMEN[wie] if i in {p["id"] for p in lijst}][:10]
    toon_bekend = len(bekend_p) >= 4
    getoond = {p["id"] for p in bekend_p} if toon_bekend else set()

    # 1. Kop met de belofte, een rij korte knoppen per geurrichting (proef ronde 2: wie "zoet parfum dames" zoekt, moest vijf schermen
    # scrollen) en de keuzehulp. De knoppen zijn gewone links naar de filters; overzicht.js filtert er de lijst mee zonder herladen.
    snel = []
    for sleutel, label, query, aantal in (
        ("warm", "Zoet en warm", "richting=warm", sum(1 for p in lijst if "warm" in richting_kaart(p).split())),
        ("fris", "Fris", "richting=fris", sum(1 for p in lijst if "fris" in richting_kaart(p).split())),
        ("bloemig", "Bloemig", "richting=bloemig", sum(1 for p in lijst if "bloemig" in richting_kaart(p).split())),
        ("houtig", "Houtig", "richting=houtig", sum(1 for p in lijst if "houtig" in richting_kaart(p).split())),
        ("zacht", "Zacht", "sterkte=subtiel", sum(1 for p in lijst if STERKTE_VAN.get(p.get("sillage")) == "subtiel")),
    ):
        if aantal >= 3:
            snel.append(f'<li><a class="ov-snel-knop" href="{_filter_href(base, path, query)}" data-ov-filter data-umami-event="ingang" data-umami-event-soort="kop" data-umami-event-naam="{sleutel}">{label}</a></li>')
    snel_html = (f'\n      <ul class="ov-snel" role="list" aria-label="Kies een geurrichting">{"".join(snel)}</ul>' if snel else "")
    kop = f'''<section class="ov-kop" aria-labelledby="ov-titel">
  <div class="breed ov-kop-in">
    <figure class="ov-kop-foto">{foto_html(cfg["foto"], "(min-width: 900px) 46vw, 100vw", base, eager=True, alt="")}</figure>
    <div class="ov-kop-tekst">
      <h1 id="ov-titel">Een parfum voor <em>{wie}</em></h1>
      <p class="lede">Een cadeau, of voor jezelf? Kies een geurrichting, of laat de keuzehulp een geur voor {wie} kiezen.</p>{snel_html}
      <div class="ov-kop-actie">
        <a class="knop knop-groot" href="{keuzehulp_href(base, wie, plek)}">Start de keuzehulp voor {wie} {icon("arrow")}</a>
        <p class="ov-kop-klein">Voor wie weten we al. Nog vijf korte vragen, gratis en zonder account.</p>
      </div>
      <a class="lees-link" href="#alle">Naar alle {n} geuren {icon("arrow")}</a>
    </div>
  </div>
</section>'''

    # 2. Drie ideeën per situatie (moeder of vader, partner, collega, tot € 50)
    regels = _situatie_regels(wie)
    panelen = []
    situaties = list(cfg["situaties"])
    budget_grens = 50
    if sum(1 for p in met_verhaal if prijs[p["id"]] <= 50) < 3:
        budget_grens = 60
    lijstje50 = next((l for l in lijstjes.LIJSTJES if l["slug"] == "parfum-tot-50-euro"), None)
    budget_links = ([("Bekijk het lijstje tot € 50", rel("/lijstjes/parfum-tot-50-euro/", base), "lijstje")] if budget_grens == 50 and lijstje50
                    else [(f"Bekijk geuren tot € {budget_grens}", _filter_href(base, path, f"budget={budget_grens}"), "filter")])
    situaties.append((f"budget", f"Tot € {budget_grens}", f"Tot € {budget_grens}",
                      "Een goede geur hoeft niet duur te zijn. Kijk wel naar de maat: voor dit bedrag is het soms een fles van 30 ml.",
                      budget_links, f"budget={budget_grens}"))
    for sleutel, knop_label, titel, uitleg, links, kh_extra in situaties:
        if sleutel == "budget":
            kand = [p for p in met_verhaal if prijs[p["id"]] <= budget_grens]
        else:
            kand = [p for p in met_verhaal if regels[sleutel](p, prijs[p["id"]])]
        voorbeelden = kies_voorbeelden(kand, wie, getoond, SITUATIES_VAST.get((wie, sleutel), ()))
        if not voorbeelden:
            continue
        getoond.update(p["id"] for p in voorbeelden)
        kaartjes = "".join(parfum_kaart_html(p, base, plek, blok="situatie", klein=True, kop="h4") for p in voorbeelden)
        link_html = []
        for tekst, doel, *soort in links:
            if soort and soort[0] == "lijstje":
                link_html.append(f'<a class="lees-link" href="{doel}" data-umami-event="ingang" data-umami-event-soort="situatie" data-umami-event-naam="{sleutel}">{esc(tekst)} {icon("arrow")}</a>')
            else:
                href = doel if soort else _filter_href(base, path, doel)
                link_html.append(f'<a class="lees-link" href="{href}" data-ov-filter data-umami-event="ingang" data-umami-event-soort="situatie" data-umami-event-naam="{sleutel}">{esc(tekst)} {icon("arrow")}</a>')
        link_html.append(f'<a class="lees-link" href="{keuzehulp_href(base, wie, "situatie-" + sleutel, kh_extra)}">Laat de keuzehulp kiezen {icon("arrow")}</a>')
        panelen.append((sleutel, knop_label, f'''    <section class="ov-sit" id="sit-{sleutel}" aria-labelledby="sit-{sleutel}-kop" data-sit="{sleutel}">
      <h3 id="sit-{sleutel}-kop">{esc(titel)}</h3>
      <p class="ov-sit-uitleg">{esc(uitleg)}</p>
      <ul class="ov-mini" role="list">{kaartjes}</ul>
      <div class="ov-links">{"".join(link_html)}</div>
    </section>'''))
    knoppen = "".join(f'<button type="button" class="ov-sit-knop" data-sit-knop="{s}" aria-controls="sit-{s}">{esc(l)}</button>' for s, l, _ in panelen)
    situatie_html = f'''<section class="ov-situaties" aria-labelledby="ov-sit-kop">
  <div class="breed">
    <div class="ov-sectie-kop">
      <h2 id="ov-sit-kop">Drie ideeën per <em>situatie</em></h2>
      <p class="lede">Per situatie zeggen we waar je op kunt letten, met drie geuren die daarbij passen.</p>
    </div>
    <div class="ov-sit-knoppen" role="tablist" aria-label="Kies een situatie" hidden>{knoppen}</div>
    <div class="ov-sit-panelen" data-sit-panelen>
{chr(10).join(h for _, _, h in panelen)}
    </div>
  </div>
</section>''' if panelen else ""

    # 3. Geurrichtingen: een richting met minder dan drie koopbare geuren valt weg
    tegels = []
    for r in ("fris", "bloemig", "warm", "houtig"):
        in_richting = [p for p in lijst if r in richting_kaart(p).split()]   # zelfde telling als de lijst (zoete bloemengeuren tellen mee bij warm)
        if len(in_richting) < 3:
            continue
        voorbeelden = kies_voorbeelden([p for p in in_richting if p["id"] in VERHALEN] or in_richting, wie, getoond)
        getoond.update(p["id"] for p in voorbeelden)
        uitleg = cfg["bloemig"] if r == "bloemig" else RICHTING_UITLEG[r]
        kaartjes = "".join(parfum_kaart_html(p, base, plek, blok="richting", klein=True, kop="h4") for p in voorbeelden)
        tegels.append((r, f'''    <li class="ov-richting ov-richting--{r}">
      <figure class="ov-richting-foto">{foto_html(RICHTING_FOTO[r], "(min-width: 900px) 25vw, 96px", base, alt="")}</figure>
      <div class="ov-richting-tekst">
        <h3>{RICHTING_LABEL[r]}</h3>
        <p>{esc(uitleg)}</p>
      </div>
      <ul class="ov-mini" role="list">{kaartjes}</ul>
      <a class="lees-link" href="{_filter_href(base, path, "richting=" + r)}" data-ov-filter data-umami-event="ingang" data-umami-event-soort="richting" data-umami-event-naam="{r}">Alle {len(in_richting)} {RICHTING_BIJV[r]} geuren {icon("arrow")}</a>
    </li>'''))
    namen = [RICHTING_LABEL[r] for r, _ in tegels]
    richting_kop = (", ".join(namen[:-1]) + " of " + namen[-1].lower()) if len(namen) > 1 else namen[0] if namen else ""
    richting_kop = richting_kop[:1].upper() + richting_kop[1:].lower()
    richting_html = f'''<section class="ov-richtingen" aria-labelledby="ov-richting-kop">
  <div class="breed">
    <div class="ov-sectie-kop">
      <h2 id="ov-richting-kop">{esc(richting_kop)}: zo ruikt elke <em>richting</em></h2>
      <p class="lede">{esc(cfg["richting_zin"])}</p>
    </div>
    <ul class="ov-richting-lijst ov-richting-lijst--{len(tegels)}" role="list">
{chr(10).join(h for _, h in tegels)}
    </ul>
  </div>
</section>''' if tegels else ""

    # 4. Bekende namen (bekend_p staat bovenaan build_voor). De regel over de vergoeding staat één keer, bij Alle geuren.
    bekend_html = f'''<section class="ov-bekend" aria-labelledby="ov-bekend-kop">
  <div class="breed">
    <div class="ov-sectie-kop ov-sectie-kop--rij">
      <div>
        <h2 id="ov-bekend-kop">Bekende namen voor <em>{wie}</em></h2>
        <p class="lede">Geuren die je vast weleens bent tegengekomen, met wat ze nu kosten.</p>
      </div>
      <a class="lees-link" href="{_filter_href(base, path, "sort=bekend")}" data-ov-filter>Alle geuren, bekende namen eerst {icon("arrow")}</a>
    </div>
    <ul class="ov-bekend-rij" role="list">{"".join(parfum_kaart_html(p, base, plek, blok="bekend") for p in bekend_p)}</ul>
  </div>
</section>''' if toon_bekend else ""

    # 5. Lijstjes en gidsen erbij
    soort = "dames" if wie == "haar" else "heren"
    # Lijstjes van het seizoen eerst (rond kerst de wintergeuren, niet Valentijn). Proef ronde 2.
    _seiz = [l["slug"] for l in SEIZOEN_LIJSTJES] if SEIZOEN else []
    bij_lijstjes = sorted((l for l in lijstjes.LIJSTJES if l.get("geslacht", "") in (soort, "")),
                          key=lambda l: (l.get("geslacht", "") != soort, _seiz.index(l["slug"]) if l["slug"] in _seiz else 99))[:3]
    bij_gidsen = [a for a in artikelen.ARTIKELEN if a.get("voor", "iedereen") in (wie, "iedereen")][:2]
    lees = []
    for l in bij_lijstjes:
        vanaf = min(m["prijs"] for _, m in l["parfums"]) if l["parfums"] else None
        lees.append(f'''      <li><a class="ov-lees-kaart" href="{rel("/lijstjes/" + l["slug"] + "/", base)}" data-umami-event="naar-lijstje">
        <span class="ov-lees-foto">{lijstje_foto(l.get("foto"), "(min-width: 900px) 20vw, 70vw", base)}</span>
        <span class="ov-lees-soort">Lijstje</span><span class="ov-lees-titel">{esc(l["title"])}</span>
        <span class="ov-lees-kort">{esc(l["kort"])}</span>{f'<span class="ov-lees-prijs">vanaf {euro(vanaf)}</span>' if vanaf else ""}
      </a></li>''')
    for a in bij_gidsen:
        lees.append(f'''      <li><a class="ov-lees-kaart" href="{rel(GIDS_PAD + a["slug"] + "/", base)}" data-umami-event="naar-gids">
        <span class="ov-lees-foto">{lijstje_foto(a.get("foto"), "(min-width: 900px) 20vw, 70vw", base)}</span>
        <span class="ov-lees-soort">Gids</span><span class="ov-lees-titel">{esc(a["title"])}</span>
        <span class="ov-lees-kort">{a["minuten"]} minuten lezen</span>
      </a></li>''')
    lees_html = f'''<section class="ov-lees" aria-labelledby="ov-lees-kop">
  <div class="breed">
    <div class="ov-sectie-kop">
      <h2 id="ov-lees-kop">Lijstjes en gidsen bij een cadeau voor <em>{wie}</em></h2>
    </div>
    <ul class="ov-lees-rij" role="list">
{chr(10).join(lees)}
    </ul>
  </div>
</section>''' if lees else ""

    # 6. Alle geuren: kaartjes met data-velden voor overzicht.js. Standaard "Bekende namen eerst" (sinds 20 december 2026, was A tot Z:
    # dan begon de lijst met dure, onbekende flessen). Daarna op naam, net als VERGELIJK.bekend in overzicht.js, zodat er bij het laden
    # niets verspringt. Op naam blijft een keuze bij Volgorde.
    volgorde = sorted(lijst, key=lambda p: (bekend_rang.get(p["id"], float("inf")), sorteersleutel(kaart_naam(p)), p["id"]))
    kaarten = []
    for i, p in enumerate(volgorde):
        seizoenen = sorted({SEIZOEN_GROEP[s] for s in p.get("seizoen", []) if s in SEIZOEN_GROEP})
        attrs = (f' data-richting="{richting_kaart(p)}" data-prijs="{prijs[p["id"]]:.2f}"'
                 f' data-seizoen="{" ".join(seizoenen)}" data-moment="{" ".join(m for m in p.get("moment", []) if m in dict(MOMENTEN))}"'
                 f' data-sterkte="{STERKTE_VAN.get(p.get("sillage"), "")}" data-merk="{merk_sleutel(p["merk"])}" data-merknaam="{esc(p["merk"])}"'
                 f' data-bekend="{bekend_rang[p["id"]] if p["id"] in bekend_rang else ""}" data-naam="{esc(sorteersleutel(kaart_naam(p)))}"'
                 f' data-zoek="{esc(" ".join(zoek_woorden(kaart_naam(p), p["merk"], merk_letters(p["merk"]))))}"')
        kaarten.append(parfum_kaart_html(p, base, plek, blok="lijst", lui=i >= 8, attrs=attrs))

    def telling(f):
        return sum(1 for p in lijst if f(p))
    def optie(groep, soort_input, waarde, label, aantal, checked=False):
        return (f'<li class="ov-optie"><label><input type="{soort_input}" name="{groep}" value="{waarde}"{" checked" if checked else ""}>'
                f'<span class="ov-optie-label">{label}</span> <span class="ov-n">({aantal})</span></label></li>')
    groepen = [
        ("richting", "Geurrichting", "checkbox", [(r, RICHTING_LABEL[r], telling(lambda p, r=r: r in richting_kaart(p).split())) for r in ("fris", "bloemig", "warm", "houtig")]),
        ("budget", "Budget", "radio", [(str(b), f"Tot € {b}", telling(lambda p, b=b: prijs[p["id"]] <= b)) for b in budgetstappen()] + [("", "Alles", n)]),
        ("seizoen", "Seizoen", "checkbox", [(s, l, telling(lambda p, s=s: s in {SEIZOEN_GROEP.get(x) for x in p.get("seizoen", [])})) for s, l in SEIZOENEN]),
        ("moment", "Wanneer", "checkbox", [(m, l, telling(lambda p, m=m: m in p.get("moment", []))) for m, l in MOMENTEN]),
        ("sterkte", "Sterkte", "checkbox", [(s, l, telling(lambda p, s=s: STERKTE_VAN.get(p.get("sillage")) == s)) for s, l in STERKTES]),
    ]
    groep_html = []
    for g, titel, soort_input, opties in groepen:
        lis = "".join(optie(g, soort_input, w, l, a, checked=(soort_input == "radio" and w == "")) for w, l, a in opties if a > 0 or w == "")
        groep_html.append(f'''        <div class="ov-groep" data-groep="{g}">
          <button type="button" class="ov-groep-knop" aria-expanded="false" aria-controls="ov-groep-{g}"><span data-groep-tekst>{titel}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
          <fieldset class="ov-groep-inhoud" id="ov-groep-{g}"><legend>{titel}</legend><ul role="list">{lis}</ul></fieldset>
        </div>''')
    volgordes = [("bekend", "Bekende namen eerst"), ("naam", "Naam, A tot Z"), ("prijs", "Prijs, laag naar hoog"), ("prijs-af", "Prijs, hoog naar laag")]
    alle_html = f'''<section class="ov-alle" id="alle" aria-labelledby="ov-alle-kop" data-overzicht="{wie}">
  <div class="breed">
    <div class="ov-sectie-kop">
      <h2 id="ov-alle-kop" tabindex="-1">Alle {n} <span class="ov-kop-b">geuren voor <em>{wie}</em></span></h2>
      <p class="lede">Allemaal nu te bestellen bij {esc(winkel)}.</p>
    </div>
    <div class="ov-balk" data-ov-balk hidden>
      <form class="ov-zoek" role="search" data-ov-zoekform>
        <label for="ov-zoekveld" class="ov-zoek-label">Zoek op naam of merk</label>
        <div class="ov-zoek-veld">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="ov-zoekveld" type="search" name="zoek" placeholder="{esc(cfg["zoek_voorbeeld"])}" autocomplete="off" spellcheck="false" enterkeyhint="search">
          <button type="button" class="ov-zoek-wis" data-ov-zoek-wis hidden><span class="vh">Zoekterm wissen</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>
      </form>
      <div class="ov-bediening">
        <button type="button" class="ov-filterknop" data-ov-filterknop aria-expanded="false" aria-controls="ov-paneel">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>
          Filters<span class="ov-filterknop-n" data-ov-filter-n hidden></span>
        </button>
        <div class="ov-volgorde">
          <label for="ov-volgorde">Volgorde</label>
          <select id="ov-volgorde" data-ov-volgorde>{"".join(f'<option value="{w}">{l}</option>' for w, l in volgordes)}</select>
        </div>
      </div>
      <div class="ov-paneel" id="ov-paneel" data-ov-paneel aria-labelledby="ov-paneel-kop">
        <div class="ov-paneel-kop">
          <h3 id="ov-paneel-kop">Filters</h3>
          <button type="button" class="ov-paneel-dicht" data-ov-dicht><span class="vh">Filters sluiten</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>
        <div class="ov-groepen">
{chr(10).join(groep_html)}
        </div>
        <div class="ov-paneel-voet">
          <button type="button" class="ov-wis-tekst" data-ov-wis>Alles wissen</button>
          <button type="button" class="knop ov-toon" data-ov-toon>Toon {n} geuren</button>
        </div>
      </div>
      <div class="ov-scherm" data-ov-scherm hidden></div>
    </div>
    <div class="ov-stand" data-ov-stand hidden>
      <p class="ov-telling" data-ov-telling aria-live="polite" aria-atomic="true">{n} geuren</p>
      <ul class="ov-chips" role="list" data-ov-chips></ul>
      <button type="button" class="ov-wis-tekst" data-ov-wis hidden>Alles wissen</button>
    </div>
    <ul class="ov-raster" role="list" data-ov-raster>
{chr(10).join(kaarten)}
    </ul>
    <div class="ov-leeg" data-ov-leeg hidden tabindex="-1"></div>
    <p class="ov-meer-rij"><button type="button" class="knop-stil knop ov-meer" data-ov-meer hidden></button></p>
    <p class="ov-prijsdatum">Prijzen van {esc(winkel)} van {datum_nl(datum)}.</p>
  </div>
</section>'''

    # 7. Vragen
    edt = rel(GIDS_PAD + "wat-betekent-edt-edp-parfum/", base)
    niet_lekker = rel(GIDS_PAD + "parfum-gekregen-niet-lekker/", base)
    hz = cfg["haar_zijn"]
    zij = cfg["zij"]
    vragen = list(cfg["vragen"]) + [
        ("Welke maat geef ik?",
         f"Twijfel je over {hz} smaak, neem dan de kleinste fles. Weet je het zeker, dan is 50 ml een mooi cadeau. Kijk wel even naar de maten: soms kost een grotere fles bijna hetzelfde."),
        ("Eau de parfum of eau de toilette?",
         f'Een eau de parfum is steviger en blijft langer. Een eau de toilette is lichter, fijn voor overdag en op kantoor. Meer daarover in <a href="{edt}">de gids over eau de toilette en eau de parfum</a>.'),
        (f"Wat als {zij} het niet lekker vindt?",
         f'Laat de fles dicht en bewaar de bon, dan is ruilen het makkelijkst. Hoe dat bij {esc(winkel)} gaat, lees je op hun site. In <a href="{niet_lekker}">deze gids</a> staat wat {zij} verder kan doen.'),
        ("Waarom staan hier niet alle parfums?",
         f"Hier staan alleen geuren die je nu kunt bestellen. We kennen er meer, {len(PERFUMES)} in totaal. Zoek je bij alle geuren een naam die nu niet te koop is, dan zeggen we dat erbij, met een link naar geuren die erop lijken."),
        ("Hoe bepalen jullie de volgorde?",
         "Bovenaan staan geuren die je in bijna elke parfumerie ziet, daarna de rest op naam. Dat lijstje met bekende namen houden we zelf bij, het zijn geen verkoopcijfers. Bij Volgorde kun je ook op naam of op prijs sorteren. Wat wij aan een parfum verdienen, telt nergens mee."),
    ]
    if wie == "hem":   # de tweede hem-vraag (sterke geur) staat achteraan
        vragen.append(vragen.pop(1))
    vragen_html = f'''<section class="ov-vragen" aria-labelledby="ov-vragen-kop">
  <div class="breed ov-vragen-in">
    <h2 id="ov-vragen-kop">Vragen over een parfum voor <em>{wie}</em></h2>
    <div class="faq-lijst ov-faq">
{chr(10).join(f'      <details class="faq-item" data-faq="{i}"><summary>{esc(v)}</summary><div class="faq-antwoord"><p>{a}</p></div></details>' for i, (v, a) in enumerate(vragen, 1))}
    </div>
  </div>
</section>'''

    # 8. Slot
    slot = f'''<section class="slot">
  <div class="breed slot-binnen">
    <h2>Laat de keuzehulp een geur voor {wie} <em>kiezen</em></h2><p class="lede">Vijf korte vragen. Daarna zie je welke geur we zouden nemen, en waarom.</p>
    <a href="{keuzehulp_href(base, wie, plek + "-slot")}" class="knop knop-groot">Start de keuzehulp voor {wie} {icon("arrow")}</a>
  </div>
</section>'''

    gegevens = json.dumps({
        "wie": wie, "ander": cfg["ander"], "winkel": winkel,
        "keuzehulp": rel("/", base), "anderPad": rel(f"/voor-{cfg['ander']}/", base), "base": base,
        "namen": rel("/assets/data/namen.json", base) + "?v=" + NAMEN_VERSIE,
        "zichtbaar": OVERZICHT_ZICHTBAAR, "budget": budgetstappen(),
        # woordgroepen uit data/zoekwoorden.json die op deze pagina een filter zetten (zoekveld in de lijst: "zoet" wijst naar Zoete en warme geuren)
        "woorden": [{"n": g["n"], "w": g["w"], "t": g["t"], "f": g["f"][wie]} for g in sorted(ZOEK_FILTERS, key=lambda g: g["v"]) if wie in g["f"]],
    }, ensure_ascii=False).replace("<", "\\u003c")
    content = "\n".join(x for x in (kop, situatie_html, richting_html, bekend_html, lees_html, alle_html, vragen_html, slot) if x)
    content += f'\n<script type="application/json" id="ov-gegevens">{gegevens}</script>'
    titel = f"Parfum voor {wie}: {n} geuren met prijs, en hulp bij kiezen | ParfumPicker.nl"
    beschrijving = (f"Een parfum voor {wie} kiezen: ideeën voor je {'moeder' if wie == 'haar' else 'vader'}, je partner of een collega, "
                    f"uitleg per geurrichting en alle {n} geuren die je nu kunt bestellen, met prijs.")
    lijst_ld = {"@context": "https://schema.org", "@type": "ItemList", "name": f"Alle geuren voor {wie}", "numberOfItems": n,
                "itemListElement": [{"@type": "ListItem", "position": i, "url": SITE_URL + "/parfums/" + p["id"] + "/", "name": parfum_volnaam(p)}
                                    for i, p in enumerate(volgorde, 1)]}
    write_page(path, base_page(titel, beschrijving, content, path, active_nav=f"voor-{wie}", scripts=("meet.js", "overzicht.js"),
                               ld=[breadcrumb_ld((f"Voor {wie}", path)), lijst_ld]))

def write_namen():
    """dist/assets/data/namen.json: alle parfums die we kennen, kort: [id, naam, merk, voor (haar, hem, beide), te koop (1/0), vergelijkbaar (1/0)].
    Voor Voor haar en Voor hem, alleen geladen als een zoekterm niets geeft: dan zeggen we of de geur bij de ander staat of nu niet te koop is."""
    import hashlib
    voor = {"dames": "haar", "heren": "hem", "unisex": "beide"}
    rijen = [[p["id"], kaart_naam(p), p["merk"], voor.get(p["geslacht"], "beide"), 1 if koop_info(p["id"]) else 0, 1 if VERGELIJKBAAR.get(p["id"]) else 0]
             for p in PERFUMES]
    tekst = json.dumps(rijen, ensure_ascii=False, separators=(",", ":")) + chr(10)
    map_ = os.path.join(DIST, "assets", "data")
    os.makedirs(map_, exist_ok=True)
    with open(os.path.join(map_, "namen.json"), "w", encoding="utf-8", newline="") as f:
        f.write(tekst)
    return hashlib.sha1(tekst.encode("utf-8")).hexdigest()[:10]

# ---------- parfumpagina's ----------
# Zelfde verhaal als de uitslag, met meer ruimte. Een parfum met verhaal (209, alle te koop) is een gewone pagina. De overige 543 blijven bestaan
# (de uitslag kan ernaar linken), maar met noindex en zonder plek in sitemap.xml: ze tonen noten, familie en seizoen, geen oude beschrijving.
VERGELIJKBAAR = _lees_json("vergelijkbaar.json")   # per parfum de 4 meest gelijkende die te koop zijn (node tools/maak-vergelijkbaar.js)
CONC_VOLUIT = {"EDP": "eau de parfum", "EDT": "eau de toilette", "Parfum": "parfum", "Extrait de Parfum": "extrait de parfum", "Parfum Intense": "parfum intense"}
FAMILIE_BIJV = {"Bloemig": "bloemige", "Amber": "warme", "Fris": "frisse", "Houtachtig": "houtige"}

def _opsomming(delen):
    delen = list(delen)
    return delen[0] if len(delen) == 1 else ", ".join(delen[:-1]) + " en " + delen[-1]

def _eerste_zin(tekst, max_len=160, min_len=70):
    """De eerste zin, voor een meta-omschrijving. Is die korter dan min_len (zoals "Citroen en bergamot in de topnoten."),
    dan komt de volgende zin erbij, zolang het onder max_len blijft."""
    zinnen = [z.strip() for z in re.findall(r".*?[.!?](?=\s|$)", tekst, re.S)] or [tekst.strip()]
    zin = zinnen[0]
    for volgende in zinnen[1:]:
        # 45 tekens ruimte voor de staart "... van ..., met noten, maten en prijs." Past de volgende zin niet, dan blijft de korte.
        if len(zin) >= min_len or len(zin) + 1 + len(volgende) > max_len - 45:
            break
        zin = zin + " " + volgende
    if len(zin) > max_len:
        zin = re.sub(r"\s+\S*$", "", zin[:max_len - 3]) + "..."
    return zin

def winkel_link(url, plek):
    """Zet de plek op een winkellink als AWIN-clickref (&clickref=parfum). Alleen de plek op onze site, nooit iets over de bezoeker.
    AWIN: kleine letters, hooguit 50 tekens, geen # + " ; & | '. Een clickref die er al in staat wordt vervangen.
    Hetzelfde doet winkelLink() in src/assets/js/meet.js voor links die de browser maakt."""
    plek = re.sub(r"[^a-z0-9-]", "", plek.lower())[:50]
    url = re.sub(r"([?&])clickref=[^&#]*&?", r"\1", url).rstrip("?&")
    return url + ("&" if "?" in url else "?") + "clickref=" + plek

def koop_maten(pid):
    """Alle maten op voorraad met een prijs, op grootte. Zelfde regel als koop_info en de engine."""
    koop_info(pid)
    a = _AANBOD.get("parfums", {}).get(pid) or {}
    return sorted((m for m in a.get("maten", []) if m.get("voorraad", 0) > 0 and m.get("prijs", 0) > 0), key=lambda m: m["ml"])

def noten_html(p, kop_id="noten-kop"):
    # Topnoten, middennoten en basisnoten: zo noemt Tom ze (docs/vaste-teksten.md), met één regel uitleg erbij.
    rijen = [(label, p.get(key) or []) for label, key in (("Topnoten", "noten_top"), ("Middennoten", "noten_hart"), ("Basisnoten", "noten_basis"))]
    rijen = [(l, n) for l, n in rijen if n]
    if not rijen:
        return ""
    dl = "".join(f"<dt>{l}</dt><dd>{esc(', '.join(dict.fromkeys(noot_tekst(x) for x in n)))}</dd>" for l, n in rijen)
    return f'<section class="keus-deel keus-noten" aria-labelledby="{kop_id}"><h2 id="{kop_id}">Noten</h2><p class="noten-uitleg">Topnoten ruik je meteen, middennoten na een tijdje, en basisnoten blijven het langst.</p><dl class="noten">{dl}</dl></section>'


# ---------- de maat die vooraf gekozen staat, en de maattip ----------
# Dezelfde regels staan in src/assets/js/maat.js (voorkeur() en tip()), voor de uitslag. Verander ze samen.
def _even(a, b):
    return abs(a - b) < 0.005

def maat_voorkeur(maten, standaard_ml, budget=None):
    """De maat die vooraf gekozen staat. Kost een grotere fles even veel of minder dan een kleinere, dan staat de grootste
    zo'n fles klaar, als hij groter is dan de standaard (de goedkoopste, of in de uitslag de grootste binnen het budget)
    en binnen het budget blijft. Kost hij hooguit 10 procent meer, dan alleen de tip, geen voorkeur.
    Nacht 20-12: de grotere fles moet even veel of minder kosten dan de standaard zelf, niet alleen dan een
    andere kleinere fles. Anders sprong de prijs soms van 70 naar 140 euro (Chloé Intense, 30 naar 150 ml)."""
    std = next((m for m in maten if m["ml"] == standaard_ml), None)
    if std is None:
        return standaard_ml
    for groot in sorted(maten, key=lambda m: -m["ml"]):
        if groot["ml"] > standaard_ml and groot["prijs"] <= std["prijs"] + 0.005 \
                and (budget is None or groot["prijs"] <= budget + 0.005):
            return groot["ml"]
    return standaard_ml

def _tip_zin(groot, klein):
    g, k = fmt_ml(groot["ml"]), fmt_ml(klein["ml"])
    if _even(groot["prijs"], klein["prijs"]):
        return f"De {g} ml kost nu even veel als de {k} ml."
    if groot["prijs"] < klein["prijs"]:
        return f"De {g} ml is nu goedkoper dan de {k} ml."
    # Kost hij een beetje meer: zeg hoeveel meer en wat je ervoor krijgt (Proef 2, bezoeker 4: "bijna hetzelfde" was te vaag).
    cent = round(groot["prijs"] * 100) - round(klein["prijs"] * 100)
    meer = "€\u00a0" + f"{cent // 100},{cent % 100:02d}"
    verhouding = groot["ml"] / klein["ml"]
    krijg = "de dubbele hoeveelheid: " if 1.95 <= verhouding <= 2.05 else ""
    return f"Voor {meer} meer krijg je {krijg}{g} ml in plaats van {k} ml."

def maat_tip(maten, gekozen_ml):
    """Eén korte zin als een grotere fles even veel, minder of hooguit 10 procent meer kost dan een kleinere, anders "".
    Eerst vergeleken met de gekozen maat (de tip verandert mee als je een andere maat kiest), anders het opvallendste paar."""
    if len(maten) < 2:
        return ""
    goedkoper = lambda klein, groot: groot["prijs"] <= klein["prijs"] + 0.005
    bijna = lambda klein, groot: groot["prijs"] <= klein["prijs"] * 1.10 + 0.005
    m = next((x for x in maten if x["ml"] == gekozen_ml), None)
    if m:
        groter = sorted((x for x in maten if x["ml"] > m["ml"]), key=lambda x: -x["ml"])
        for regel in (goedkoper, bijna):
            for groot in groter:
                if regel(m, groot):
                    return _tip_zin(groot, m)
    for regel in (goedkoper, bijna):
        for groot in sorted(maten, key=lambda x: -x["ml"]):
            kleiner = sorted((x for x in maten if x["ml"] < groot["ml"] and regel(x, groot)), key=lambda x: x["ml"])
            if kleiner:
                echt = [x for x in kleiner if x["prijs"] > groot["prijs"] + 0.005]
                return _tip_zin(groot, (echt or kleiner)[0])
    return ""

def koop_keuze(pid):
    """Wat er op een parfumpagina klaarstaat: alle maten, de goedkoopste en de maat die vooraf gekozen is. None als hij niet te koop is."""
    k = koop_info(pid)
    if not k:
        return None
    maten = koop_maten(pid)
    ml = maat_voorkeur(maten, k["maat"]["ml"])
    gekozen = next((m for m in maten if m["ml"] == ml), k["maat"])
    return {"k": k, "maten": maten, "gekozen": gekozen, "goedkoopste": k["maat"]}

def lever_zin(pid):
    """'Levertijd bij ICI Paris XL Nederland: 1 tot 2 werkdagen. Gratis verzonden.' uit de feed (data/aanbod.json). Wat er niet is,
    valt weg. Het gaat om de Nederlandse winkel; over België zeggen we niets wat we niet weten. Dezelfde zin maakt leverZin() in uitslag.js."""
    a = (_AANBOD or {}).get("parfums", {}).get(pid) or {}
    winkel = (_AANBOD or {}).get("winkel")
    delen = []
    if a.get("levertijd"):
        delen.append(f'Levertijd bij {esc(winkel)} Nederland: {esc(a["levertijd"])}.' if winkel else f'Levertijd {esc(a["levertijd"])}.')
    vk = a.get("verzendkosten")
    if isinstance(vk, (int, float)):
        delen.append("Gratis verzonden." if vk == 0 else f"Verzendkosten {euro(vk)}.")
    return " ".join(delen)

def prijs_regel_html(keuze):
    """De korte prijsregel in het eerste scherm op de telefoon: 'Vanaf € 67,20 voor 30 ml'. Staat er vooraf een grotere fles klaar,
    dan de prijs van die fles en eronder wat de kleinste kost. maat.js houdt hem gelijk met de gekozen maat."""
    g, s, n = keuze["gekozen"], keuze["goedkoopste"], len(keuze["maten"])
    vanaf = "Vanaf " if n > 1 and g["ml"] == s["ml"] else ""
    ook = f'De {fmt_ml(s["ml"])} ml kost {euro(s["prijs"])}.' if g["ml"] != s["ml"] else ""
    return (f'<p class="pf-snel-prijs" data-volg-prijs="regel" aria-live="polite">{vanaf}<b>{euro(g["prijs"])}</b> voor {fmt_ml(g["ml"])} ml</p>'
            f'<p class="pf-snel-ook" data-volg-ook{"" if ook else " hidden"}>{ook}</p>')

def koopblok_html(p, base, keuze=None, plek="parfum"):
    """Maten als keuzerondjes (met de maattip), prijs, koopknop, levertijd en verzendkosten, prijsdatum en de regel over de vergoeding."""
    keuze = keuze or koop_keuze(p["id"])
    if not keuze:
        return ""
    k, maten, gekozen = keuze["k"], keuze["maten"], keuze["gekozen"]
    radios = tip = ""
    if len(maten) > 1:
        radios = ('<fieldset class="maten"><legend>Kies een maat</legend><div class="maten-rij">' + "".join(
            f'<label class="maat"><input type="radio" name="maat" value="{m["ml"]}" data-ml="{m["ml"]}" data-bedrag="{m["prijs"]:.2f}" data-prijs="{euro(m["prijs"])}" data-url="{esc(winkel_link(m["url"], plek))}"'
            f'{" checked" if m["ml"] == gekozen["ml"] else ""}><span><b>{fmt_ml(m["ml"])} ml</b><em>{euro(m["prijs"])}</em></span></label>' for m in maten)
            + '</div></fieldset>')
        tip = f'<p class="maat-tip" data-maat-tip aria-live="polite">{maat_tip(maten, gekozen["ml"])}</p>'
    lever = lever_zin(p["id"])
    lever_html = f'<p class="koop-lever"><svg aria-hidden="true"><use href="#levering"/></svg><span>{lever}</span></p>' if lever else ""
    een = "" if len(maten) > 1 else " koop--een"
    return (f'<div class="koop keus-koop{een}" data-koop>{radios}{tip}'
            f'<div class="koop-rij"><p class="prijs" aria-live="polite">{euro(gekozen["prijs"])} <small>{fmt_ml(gekozen["ml"])} ml</small></p>'
            f'<a class="knop knop-groot" data-maat-knop data-umami-event="koopknop" data-umami-event-plek="{plek}" href="{esc(winkel_link(gekozen["url"], plek))}" target="_blank" rel="sponsored nofollow noopener">Bekijk bij {esc(k["winkel"])} {icon("arrow")}</a></div>'
            f'{lever_html}<p class="koop-klein">Prijs van {datum_nl(k["datum"])}.</p></div>')

# ---------- de korte geurregel, kenmerken en het parfumkaartje ----------
def kort_regel(p):
    """Hoe het ruikt in hooguit acht woorden: het veld kort uit data/cadeau.jsonl. Leeg? Dan de geurrichting met de eerste twee hartnoten
    ('Bloemig, met jasmijn en roos')."""
    c = CADEAU.get(p["id"], {}).get("kort")
    if c:
        return c
    woord = RICHTING_WOORD.get(p.get("familie_hoofd"))
    hart = list(dict.fromkeys(noot_tekst(n) for n in (p.get("noten_hart") or [])))[:2]
    if woord and hart:
        return f"{woord}, met {_opsomming(hart)}"
    return woord or ""

# Labels die zonder kop te begrijpen zijn ("Opvallend" of "Gemiddeld" los zei een bezoeker niets).
STERKTE_WOORD = {"licht": "Ruik je van dichtbij", "intiem": "Ruik je van dichtbij", "gemiddeld": "Duidelijk aanwezig", "sterk": "Valt op", "zeer sterk": "Valt op"}   # klassen van de engine
SEIZOEN_VOLGORDE = ("lente", "zomer", "herfst", "winter")
MOMENT_LABEL = (("dagelijks", "Elke dag"), ("kantoor", "Op kantoor"), ("avond", "'s Avonds"), ("uitgaan", "Om uit te gaan"), ("sport", "Na het sporten"))

def kenmerken(p):
    """(soort, woord) voor de rustige labels: geurrichting, sterkte, seizoen en moment.
    De geurrichting valt weg als de korte geurregel er al mee begint ("Warm, met honing"), anders staat hij er twee keer."""
    uit = []
    richting = RICHTING_WOORD.get(p.get("familie_hoofd"))
    if richting and not re.search(r"\b" + re.escape(richting.lower()) + r"\b", kort_regel(p).lower()):
        uit.append(("Geurrichting", RICHTING_WOORD[p["familie_hoofd"]]))
    if STERKTE_WOORD.get(p.get("sillage")):
        uit.append(("Sterkte", STERKTE_WOORD[p["sillage"]]))
    sz = [s for s in SEIZOEN_VOLGORDE if s in (p.get("seizoen") or [])]
    if len(sz) >= 3:
        uit.append(("Seizoen", "Het hele jaar"))
    elif sz:
        uit.append(("Seizoen", _opsomming(sz).capitalize()))
    for sleutel, woord in MOMENT_LABEL:
        if sleutel in (p.get("moment") or []):
            uit.append(("Moment", woord))
    return uit

def kenmerken_html(p):
    rij = kenmerken(p)
    if not rij:
        return ""
    return ('<ul class="pf-kenmerken" role="list" aria-label="Kenmerken">' +
            "".join(f'<li><span class="vh">{s}: </span>{esc(w)}</li>' for s, w in rij) + "</ul>")

FAMILIE_LABEL = {"Fris": "Iets frisser", "Bloemig": "Iets bloemiger", "Amber": "Iets warmer", "Houtachtig": "Iets houtiger"}   # zoals in de engine

def vergelijk_label(p, q):
    """Een label boven een vergelijkbare geur, alleen als het klopt: Voordeliger (minstens 15 procent goedkoper), of een andere geurrichting."""
    kp, kq = koop_info(p["id"]), koop_info(q["id"])
    if kp and kq and kq["maat"]["prijs"] <= kp["maat"]["prijs"] * 0.85:
        return "Voordeliger"
    if q.get("familie_hoofd") != p.get("familie_hoofd"):
        return FAMILIE_LABEL.get(q.get("familie_hoofd"))
    return None

def vergelijk_kaart_html(q, base, plek, event=None, label=None):
    """Het kaartje bij geuren die erop lijken (parfumpagina): het gewone parfumkaartje, met een label als het klopt (Voordeliger, Iets warmer)."""
    return parfum_kaart_html(q, base, plek, blok=None, event=event, label=label or None)

TELWOORD = {2: "Allebei", 3: "Alle drie", 4: "Alle vier", 5: "Alle vijf", 6: "Alle zes"}
TELWOORD_N = {1: "Eén", 2: "Twee", 3: "Drie", 4: "Vier", 5: "Vijf", 6: "Zes"}

def te_bestellen_zin(ids):
    """De zin boven de geuren die erop lijken, naar wat er nu echt te koop is (vergelijkbaar.json is van de laatste keer dat de lijst is gemaakt,
    de prijzen zijn van de feed van deze bouw). Alles te koop: "Alle vier nu te bestellen."; een deel: "Drie van de vier nu te bestellen."; niets: geen zin."""
    totaal = len(ids)
    koop = sum(1 for i in ids if koop_info(i))
    if not koop or totaal not in TELWOORD_N:
        return ""
    if koop == totaal:
        return f"{TELWOORD[totaal]} nu te bestellen." if totaal in TELWOORD else "Nu te bestellen."
    return f"{TELWOORD_N[koop]} van de {TELWOORD_N[totaal].lower()} nu te bestellen."

def zoek_verder_html(p, naam, base):
    """Blok 9: zoek verder vanaf deze geur, met de keuzehulp waarin de geur al is ingevuld (van=parfum voor de teller)."""
    wie = {"dames": "haar", "heren": "hem"}.get(p["geslacht"])
    if wie:
        href = rel("/", base) + f'?voor={wie}&geur={p["id"]}&stap=3&van=parfum#vak'
        drager = "hij" if wie == "hem" else "ze"
        zin = f"Draagt {drager} {esc(naam)} al? Dan zoekt de keuzehulp geuren die erop lijken en die {drager} nog niet heeft."
    else:
        href = rel("/", base) + f'?geur={p["id"]}&van=parfum#vak'
        zin = f"Ken je iemand die {esc(naam)} draagt? Dan zoekt de keuzehulp geuren die erop lijken en die diegene nog niet heeft."
    return (f'<section class="pf-verder" aria-labelledby="verder-kop"><div class="breed pf-verder-in">'
            f'<h2 id="verder-kop">Zoek verder vanaf <em>{esc(naam)}</em></h2><p>{zin}</p>'
            f'<a class="knop knop-groot knop-licht" href="{esc(href)}" data-verder-geur="{p["id"]}">Start de keuzehulp met {esc(naam)} {icon("arrow")}</a></div></section>'), href

def staat_ook_in_html(p, base):
    """Blok 10: de lijstjes waarin dit parfum staat en de gidsen die het noemen."""
    rij = []
    for l in lijstjes.LIJSTJES:
        if any(x["id"] == p["id"] for x, _m in l["parfums"]):
            rij.append(("Lijstje", l["title"], rel(f'/lijstjes/{l["slug"]}/', base), "naar-lijstje"))
    for a in artikelen.ARTIKELEN:
        if "{{PARFUM:" + p["id"] + "}}" in a["body"] or "{{KAART:" + p["id"] + "}}" in a["body"]:
            rij.append(("Gids", a["title"], rel(f'{GIDS_PAD}{a["slug"]}/', base), "naar-gids"))
    if not rij:
        return ""
    items = "".join(f'<li><a href="{href}"{meet_attr(ev)}><span class="pf-ook-soort">{soort}</span><span class="pf-ook-titel">{esc(titel)}</span>{icon("arrow")}</a></li>'
                    for soort, titel, href, ev in rij)
    return f'<section class="breed pf-ook" aria-labelledby="ook-kop"><h2 id="ook-kop">Staat ook in</h2><ul role="list">{items}</ul></section>'

def koopbalk_html(naam, keuze, plek):
    """De balk onderin op de telefoon (koopbalk.js laat hem zien zodra het koopblok uit beeld is). Volgt de gekozen maat (maat.js)."""
    g, k = keuze["gekozen"], keuze["k"]
    return (f'<div class="koopbalk" data-koopbalk data-maat-volg aria-hidden="true" inert><div class="koopbalk-in">'
            f'<p class="koopbalk-tekst"><span class="koopbalk-naam">{esc(naam)}</span><span class="koopbalk-prijs" data-volg-prijs="kort"><b>{euro(g["prijs"])}</b> {fmt_ml(g["ml"])} ml</span></p>'
            f'<a class="knop koopbalk-knop" data-volg-knop data-plek="{plek}" data-umami-event="koopknop" data-umami-event-plek="{plek}" href="{esc(winkel_link(g["url"], plek))}" target="_blank" rel="sponsored nofollow noopener">Bekijk bij {esc(k["winkel"])}</a>'
            f'</div></div>')

def product_ld(p, naam, beschrijving, path):
    """Product met aanbod, alleen voor een parfum dat nu te koop is (anders None). Geen beoordelingen, geen sterren.
    Eén maat: een Offer. Meer maten: een AggregateOffer met per maat een Offer (elke maat heeft een eigen EAN)."""
    maten = koop_maten(p["id"])
    if not maten:
        return None
    url = SITE_URL + path
    verkoper = {"@type": "Organization", "name": _AANBOD.get("winkel", "")}
    def offer(m):
        o = {"@type": "Offer", "price": f'{m["prijs"]:.2f}', "priceCurrency": "EUR", "availability": "https://schema.org/InStock", "url": url, "seller": verkoper}
        if len(maten) > 1:
            o["name"] = f'{fmt_ml(m["ml"])} ml'
            if geldige_ean13(m.get("ean")):
                o["gtin13"] = geldige_ean13(m["ean"])
        return o
    prod = {"@context": "https://schema.org", "@type": "Product", "name": parfum_volnaam(p), "url": url,
            "brand": {"@type": "Brand", "name": p["merk"]}, "description": beschrijving}
    if p.get("afbeelding_url"):
        prod["image"] = p["afbeelding_url"]
    if len(maten) == 1:
        if geldige_ean13(maten[0].get("ean")):
            prod["gtin13"] = geldige_ean13(maten[0]["ean"])
        prod["offers"] = offer(maten[0])
    else:
        prijzen = [m["prijs"] for m in maten]
        prod["offers"] = {"@type": "AggregateOffer", "priceCurrency": "EUR", "lowPrice": f"{min(prijzen):.2f}", "highPrice": f"{max(prijzen):.2f}",
                          "offerCount": len(maten), "offers": [offer(m) for m in maten]}
    return prod

def parfum_kruimel(p, naam, path):
    """Home > Voor haar of Voor hem > het parfum. Unisex en parfums die niet in een overzicht staan: Home > het parfum."""
    tussen = []
    if koop_info(p["id"]) and p["geslacht"] in ("dames", "heren"):
        wie = "haar" if p["geslacht"] == "dames" else "hem"
        tussen = [(f"Voor {wie}", f"/voor-{wie}/")]
    return breadcrumb_ld(*tussen, (parfum_volnaam(p), path))

# ---------- andere versies van deze geur ----------
# Dezelfde geur in een andere sterkte: Sauvage als eau de toilette, eau de parfum, parfum en elixir. De regel is bewust eng:
# zelfde merk, en na het weghalen van de woorden die alleen de sterkte aanduiden (eau de parfum, eau de toilette, eau de cologne,
# parfum, le parfum, extrait, elixir, intense, extrême, absolu, cologne, intensément) blijft precies dezelfde naam over.
# Een flanker met een eigen naam hoort er niet bij (Daisy Eau So Fresh, Black Opium Nuit Blanche, Good Girl Suprême, Eros Flame, Light Blue
# en The One zijn elk een eigen lijn), ook niet Eau Sauvage bij Sauvage. Een naam die alleen uit sterktewoorden bestaat (Elie Saab Le Parfum)
# geeft geen stam en dus ook geen versies. Parfums voor haar en voor hem komen niet bij elkaar; unisex past bij allebei.
STERKTE_WOORDEN = ("eau de parfum", "eau de toilette", "eau de cologne", "extrait de parfum", "le parfum", "intensement", "parfum", "extrait",
                   "elixir", "intense", "extreme", "absolu", "cologne", "edp", "edt")

def versie_stam(p):
    n = " " + sorteersleutel(p["naam"]).replace("\u2019", "'") + " "
    for w in STERKTE_WOORDEN:
        n = re.sub(rf"(?<![\w']){w}(?![\w'])", " ", n)
    return " ".join(re.sub(r"\s+eau\s*$", " ", n).split())

def _versies_maken():
    groepen = {}
    for q in PERFUMES:
        stam = versie_stam(q)
        if stam:
            groepen.setdefault((q["merk"], stam), []).append(q)
    uit = {}
    for lijst in groepen.values():
        for q in lijst:
            andere = [r for r in lijst if r["id"] != q["id"] and not {q["geslacht"], r["geslacht"]} == {"dames", "heren"}]
            if andere:
                uit[q["id"]] = [r["id"] for r in sorted(andere, key=lambda r: (STERKTE_VOLGORDE.get(r["concentratie"], 9), len(r["naam"]), r["naam"]))]
    return uit

STERKTE_VOLGORDE = {"EDT": 0, "EDP": 1, "Parfum Intense": 2, "Parfum": 3, "Extrait de Parfum": 4}
VERSIES = _versies_maken()
_SILLAGE_RANG = {"intiem": 0, "licht": 1, "gemiddeld": 2, "sterk": 3, "zeer sterk": 4}
_DUUR_RANG = {"kort": 0, "gemiddeld": 1, "lang": 2, "zeer lang": 3}

def versie_conc(q):
    """De sterkte voluit, met een hoofdletter vooraan: 'Eau de parfum'."""
    c = "eau de cologne" if "cologne" in q["naam"].lower() else CONC_VOLUIT.get(q["concentratie"], q["concentratie"].lower())
    return c[:1].upper() + c[1:]

def versie_verschil(p, q):
    """Wat q anders doet dan p, alleen als het uit de gegevens volgt: hoe ver je het ruikt, hoe lang het blijft en of het zoeter is.
    'Ruikt sterker en blijft langer hangen dan deze.' Volgt er niets uit, dan geeft dit ''."""
    delen = []
    sp, sq = _SILLAGE_RANG.get(p.get("sillage")), _SILLAGE_RANG.get(q.get("sillage"))
    if sp is not None and sq is not None and sp != sq:
        delen.append("ruikt sterker" if sq > sp else "ruikt minder sterk")
    dp, dq = _DUUR_RANG.get(p.get("longevity")), _DUUR_RANG.get(q.get("longevity"))
    if dp is not None and dq is not None and dp != dq:
        delen.append("blijft langer hangen" if dq > dp else "blijft minder lang hangen")
    zp, zq = "zoet" in (p.get("accords") or []), "zoet" in (q.get("accords") or [])
    if zp != zq:
        delen.append("is zoeter" if zq else "is minder zoet")
    if not delen:
        return ""
    tekst = delen[0] if len(delen) == 1 else ", ".join(delen[:-1]) + " en " + delen[-1]
    return tekst[:1].upper() + tekst[1:] + " dan deze."

def versies_html(p, base):
    """Het blokje 'Andere versies van deze geur' op een parfumpagina: per versie de naam (een link naar zijn pagina), de sterkte voluit met
    in één regel wat er anders is, en de prijs vanaf als hij te koop is. Zonder andere versie in de gegevens: geen blok."""
    ids = VERSIES.get(p["id"])
    if not ids:
        return ""
    allen = [BY_ID[i] for i in ids] + [p]
    dubbel = {}
    for q in allen:
        dubbel[q["naam"]] = dubbel.get(q["naam"], 0) + 1
    rijen = []
    for i in sorted(ids, key=lambda i: not koop_info(i)):   # wat te koop is eerst (review 20-12)
        q = BY_ID[i]
        naam_q = q["naam"] if dubbel[q["naam"]] == 1 else q["naam"] + ", " + " ".join(w if w == "de" else w[:1].upper() + w[1:] for w in versie_conc(q).lower().split())
        k = koop_info(i)
        prijs = prijs_regel(k) if k else "Nu niet te koop"
        verschil = versie_verschil(p, q)
        rijen.append(
            f'<li class="pv-rij"><a class="pv-naam" href="{rel("/parfums/" + i + "/", base)}" data-umami-event="versie" data-umami-event-van="{p["id"]}">{esc(naam_q)}</a>'
            f'<p class="pv-regel"><b>{esc(versie_conc(q))}.</b>{" " + esc(verschil) if verschil else ""}</p>'
            f'<p class="pv-prijs{"" if k else " pv-prijs--geen"}">{prijs}</p></li>')
    return (f'<section class="keus-deel pf-versies" aria-labelledby="versies-kop"><h2 id="versies-kop">Andere versies van deze geur</h2>'
            f'<ul class="pv-lijst" role="list">{"".join(rijen)}</ul></section>')

OMSCHRIJVING_MAX = 155

def parfum_omschrijving(p, kort, keuze):
    """De meta-omschrijving: volle naam, de korte geurregel van de pagina en de prijs uit hetzelfde koopblok. Hooguit 155 tekens;
    is het te lang, dan wordt de geurregel ingekort op een woordgrens.
    Met kooplink: 'Dior Sauvage EDT: fris, met peper. Vanaf € 61,00 bij ICI Paris XL, met noten en maten.'"""
    vol = parfum_volnaam(p, voluit=True)
    if keuze:
        k = keuze["k"]
        meer = k["aantal"] > 1
        staart = f'. {"Vanaf" if meer else "Voor"} {euro(k["maat"]["prijs"])} bij {k["winkel"]}, met noten en {"maten" if meer else "maat"}.'
    else:
        staart = ". Noten en geuren die erop lijken."
    kopje = vol + ": "
    ruimte = OMSCHRIJVING_MAX - len(kopje) - len(staart)
    kort = (kort or "").strip().rstrip(".")
    if len(kort) > 1 and kort[0].isupper() and kort[1].islower():
        kort = kort[0].lower() + kort[1:]   # na een dubbele punt een kleine letter
    if kort and len(kort) > ruimte:
        kort = re.sub(r"\s+\S*$", "", kort[:ruimte + 1]) if ruimte > 0 else ""
        kort = re.sub(r"(\s+(en|of|met|van|voor|de|het|een|in|op|als|na|tot)|[,;:])+$", "", kort.rstrip())
    if not kort:
        return (vol + staart.replace(". ", ": ", 1)).strip()
    return kopje + kort + staart

ZONDER_VERHAAL_TE_KOOP = []   # te koop, maar nog zonder geurverhaal: build.py meldt ze (Iris schrijft ze)

def build_perfume_page(p):
    path = f'/parfums/{p["id"]}/'
    base = depth_base(path)
    naam = naam_kort(p)
    v = VERHALEN.get(p["id"])
    keuze = koop_keuze(p["id"])
    k = keuze["k"] if keuze else None
    winkel = esc((_AANBOD or {}).get("winkel", "") or "de winkel")
    if k and not v:
        ZONDER_VERHAAL_TE_KOOP.append(p["id"])

    # Zo ruikt het, Past bij, Handig om te weten (alleen met verhaal). Zonder verhaal: familie en seizoen, rustig.
    if v:
        geur = f'<section class="keus-deel keus-geur" aria-labelledby="geur-kop"><h2 id="geur-kop">Zo ruikt het</h2><p>{zin_met_links(v["z"], p, base, True)}</p></section>'
        past = f'<section class="keus-deel keus-waarom" aria-labelledby="past-kop"><h2 id="past-kop">Past bij</h2><p class="past-bij">{zin_met_links(v["p"], p, base, True)}</p></section>' if v["p"] else ""
        weten = f'<aside class="keus-deel keus-weten" aria-labelledby="weten-kop"><h2 id="weten-kop">Handig om te weten</h2><p>{zin_met_links(v["g"], p, base, True)}</p></aside>' if v["g"] else ""
    else:
        bijv = FAMILIE_BIJV.get(p.get("familie_hoofd"))
        zinnen = []
        if bijv:
            hart = list(dict.fromkeys(noot_tekst(n) for n in (p.get("noten_hart") or [])))[:2]
            zinnen.append(f'Een {bijv} geur' + (f', met {esc(_opsomming(hart))} in de middennoten' if hart else "") + ".")
        seizoenen = p.get("seizoen") or []
        if len(seizoenen) >= 3:
            zinnen.append("Je kunt het in elk seizoen dragen.")
        elif seizoenen:
            zinnen.append(f'Op zijn best in de {esc(_opsomming(seizoenen))}.')
        # Alleen als er geen korte geurregel bovenaan staat: anders zegt dit blok hetzelfde als die regel en de labels.
        geur = (f'<section class="keus-deel keus-geur keus-geur--stil" aria-labelledby="geur-kop"><h2 id="geur-kop">De geur in het kort</h2><p>{" ".join(zinnen)}</p></section>'
                if zinnen and not kort_regel(p) else "")
        past = weten = ""
    als_cadeau = CADEAU.get(p["id"], {}).get("als_cadeau")
    cadeau = (f'<section class="keus-deel pf-cadeau" aria-labelledby="cadeau-kop"><h2 id="cadeau-kop"><svg aria-hidden="true"><use href="#cadeau"/></svg>Deze geur als cadeau</h2>'
              f'<p>{zin_met_links(als_cadeau, p, base, True)}</p></section>') if als_cadeau else ""

    # Terug naar het overzicht waar hij staat. Unisex staat in allebei.
    wie = {"dames": ["haar"], "heren": ["hem"]}.get(p["geslacht"], ["haar", "hem"])
    if len(wie) == 1:
        terug = f'<a class="terug-link" href="{rel(f"/voor-{wie[0]}/", base)}">&larr; Alle geuren voor {wie[0]}</a>'
    else:
        terug = (f'<span class="pf-terug-twee"><span aria-hidden="true">&larr;</span> Alle geuren voor <a class="terug-link" href="{rel("/voor-haar/", base)}">haar</a> '
                 f'of <a class="terug-link" href="{rel("/voor-hem/", base)}">hem</a></span>')

    verder_html, verder_href = zoek_verder_html(p, naam, base)
    # Wat te koop is eerst (stabiel), zodat het eerste kaartje bij "lijkt op" altijd een knop heeft. Proef ronde 2.
    ids = sorted((i for i in VERGELIJKBAAR.get(p["id"], []) if i in BY_ID), key=lambda i: not koop_info(i))
    conc = esc(CONC_VOLUIT.get(p["concentratie"], p["concentratie"]))
    lang = " pf-naam--lang" if len(naam) > 24 else " pf-naam--midden" if len(naam) > 14 else ""
    kort = kort_regel(p)
    kort_html = f'<p class="pf-kort">{esc(kort)}</p>' if kort else ""
    # Het merk staat klein in de h1, vóór de naam. Begint de naam al met het merk (Dior Homme), dan niet dubbel.
    h1_merk = "" if naam.lower().startswith(p["merk"].lower()) else f'<span class="pf-naam-merk">{esc(p["merk"])}</span> '
    conc_kop = conc[:1].upper() + conc[1:]
    # Eén openingszin met de volle naam, uit geslacht en geurrichting (data/parfums.jsonl).
    bijv = FAMILIE_BIJV.get(p.get("familie_hoofd"))
    voor = {"heren": "hem", "dames": "haar", "unisex": "hem en haar"}.get(p["geslacht"])
    open_html = ""
    if bijv and voor:
        # Noemt de geurregel eronder dezelfde richting (Houtig, warme vanille), dan het bijvoeglijk naamwoord niet dubbel.
        stam = bijv[:4].lower()
        if stam in (kort or "").lower():
            bijv = ""
        volnaam = re.sub(r"\bEau de (Parfum|Toilette)\b", lambda m: "eau de " + m.group(1).lower(), parfum_volnaam(p, voluit=True))
        open_html = f'<p class="pf-open">{esc(volnaam)} is een {bijv + " " if bijv else ""}geur voor {voor}.</p>'

    if keuze:
        snel = f'<div class="pf-snel" data-maat-volg>{prijs_regel_html(keuze)}</div>'
        snel_knop = (f'<p class="pf-snel-knop" data-maat-volg data-koop-zone><a class="knop knop-groot" data-volg-knop data-plek="parfum-boven" data-umami-event="koopknop" data-umami-event-plek="parfum-boven" '
                     f'href="{esc(winkel_link(keuze["gekozen"]["url"], "parfum-boven"))}" target="_blank" rel="sponsored nofollow noopener">Bekijk bij {esc(k["winkel"])} {icon("arrow")}</a></p>')
        # De levering direct onder de knop bovenaan (alleen op de telefoon, net als de knop zelf); in het koopblok staat hij dan niet nog eens.
        lever = lever_zin(p["id"])
        if lever:
            snel_knop = snel_knop.replace('</a></p>', f'</a></p><p class="koop-lever pf-snel-lever"><svg aria-hidden="true"><use href="#levering"/></svg><span>{lever}</span></p>', 1)
        koop = f'<div class="pf-koop">{koopblok_html(p, base, keuze)}</div>'
    else:
        # Niet te koop: de hoofdklik is een geur die erop lijkt.
        snel = snel_knop = ""
        if any(koop_info(i) for i in ids):
            koop = (f'<div class="pf-koop pf-geen"><p>Nu niet te koop bij {winkel}, de winkel waarmee wij werken. Hieronder staan geuren die erop lijken en die je wel kunt bestellen.</p>'
                    f'<a class="knop knop-groot pf-geen-knop" href="#lijkt-op">Bekijk geuren die erop lijken {icon("arrow")}</a>'
                    f'<a class="lees-link" href="{esc(verder_href)}" data-verder-geur="{p["id"]}">Of laat de keuzehulp verder zoeken vanaf {esc(naam)} {icon("arrow")}</a></div>')
        else:
            koop = (f'<div class="pf-koop pf-geen"><p>Nu niet te koop bij {winkel}, de winkel waarmee wij werken. De keuzehulp zoekt geuren die erop lijken.</p>'
                    f'<a class="knop knop-groot" href="{esc(verder_href)}" data-verder-geur="{p["id"]}">Start de keuzehulp met {esc(naam)} {icon("arrow")}</a></div>')

    # De feitentabel is klein en staat bij de noten, zodat de pagina eindigt met een volgende stap (check_paden eis 5).
    geslacht = {"heren": "Heren", "dames": "Dames", "unisex": "Unisex"}.get(p["geslacht"], p["geslacht"].capitalize())
    feiten = [("Merk", p["merk"]), ("Jaar", p["jaar"]), ("Concentratie", CONC_VOLUIT.get(p["concentratie"], p["concentratie"]).capitalize()),
              ("Geurrichting", RICHTING_WOORD.get(p["familie_hoofd"], p["familie_hoofd"])), ("Voor", geslacht)]
    tabel = "".join(f"<div><dt>{k_}</dt><dd>{esc(w)}</dd></div>" for k_, w in feiten)
    feiten_html = f'<section class="pf-feiten" aria-label="Feiten"><dl>{tabel}</dl></section>'

    boven = f"""<section class="breed pf" aria-labelledby="pf-naam">
  <nav class="pf-terug" aria-label="Terug naar het overzicht">{terug}</nav>
  <div class="pf-kop uk{"" if keuze else " pf-kop--geen"}">
    <div class="pf-titel"><h1 id="pf-naam" class="pf-naam{lang}">{h1_merk}{esc(naam)}</h1><p class="pf-merk">{conc_kop}</p></div>
    <figure class="pf-foto">{pack_html(p, lui=False)}</figure>
    <div class="pf-kort-blok">{open_html}{kort_html}{snel}</div>
    {snel_knop}
    {kenmerken_html(p)}
    {koop}
  </div>
</section>
<div class="breed pf-meer uk">
  <div class="pf-tekst">{geur}{versies_html(p, base)}{past}{cadeau}{weten}</div>
  <div class="pf-noten">{noten_html(p)}{feiten_html}</div>
</div>"""

    # Blok 8: geuren die erop lijken, de 4 meest gelijkende die te koop zijn (data/vergelijkbaar.json), als kaartjes met een knop naar de winkel.
    kaarten = "".join(vergelijk_kaart_html(BY_ID[i], base, "vergelijkbaar", event="vergelijkbaar", label=vergelijk_label(p, BY_ID[i])) for i in ids)
    vergelijkbaar = ""
    if kaarten:
        telzin = te_bestellen_zin(ids)
        vergelijkbaar = (f'<section class="rij-sectie rij-sectie--linnen pf-lijkt" id="lijkt-op" aria-labelledby="vergelijk-kop"><div class="breed">'
                         f'<div class="sectie-kop"><h2 id="vergelijk-kop">Geuren die op {esc(naam)} lijken</h2>'
                         f'{f"<p class={chr(34)}pf-lijkt-zin{chr(34)}>{telzin}</p>" if telzin else ""}</div>'
                         f'<ul class="flessen pk-rij" role="list">{kaarten}</ul></div></section>')

    content = f"""{boven}
{vergelijkbaar}
{verder_html}
{staat_ook_in_html(p, base)}
{koopbalk_html(naam, keuze, "koopbalk-parfum") if keuze else ""}
"""
    title = parfum_titel(p, bool(k))
    desc = parfum_omschrijving(p, kort, keuze)
    extra = "" if v else '<meta name="robots" content="noindex">'
    ld = [x for x in (product_ld(p, naam, desc, path), parfum_kruimel(p, naam, path)) if x]
    write_page(path, base_page(title=title, description=desc, content=content, path=path, extra_head=extra,
                               scripts=("meet.js", "maat.js", "koopbalk.js") if keuze else (), ld=ld))

# ---------- subpagina's ----------
def pagina_kop(titel, lead="", boven="", foto="", na="", klasse_kop=""):
    """De kop van een inhoudspagina. Met een foto staat die rechts naast de tekst. na: html onder de inleiding (een kleine regel
    of de knop naar de keuzehulp). klasse_kop: een extra klasse op de sectie (pagina-kop--klein: foto klein, alleen op de laptop)."""
    lead_html = (f'<p class="lede">{lead}</p>' if lead else "") + na
    foto_html_ = f'<figure class="pagina-kop-foto">{foto}</figure>' if foto else ""
    klasse = " pagina-kop-in--foto" if foto else ""
    return f'''<section class="pagina-kop{" " + klasse_kop if klasse_kop else ""}">
  <div class="breed pagina-kop-in{klasse}"><div class="pagina-kop-tekst">{boven}<h1>{titel}</h1>{lead_html}</div>{foto_html_}</div>
</section>'''

def kop_keuzehulp_html(base, van, query="", knop=False, tekst="Start de keuzehulp"):
    """De knop of link naar de keuzehulp in het eerste scherm van een pagina (onder de inleiding, in <main>; check_paden eis 1).
    knop=False: een rustige link (info-pagina's); knop=True: een echte knop (overzichten). van: de plek voor wizard-gestart."""
    q = "&".join(x for x in (query, f"van={van}") if x)
    href = rel("/", base) + "?" + q + "#vak"
    klasse = "knop kop-actie-knop" if knop else "lees-link"
    return f'<p class="kop-actie"><a class="{klasse}" href="{href}" data-start>{tekst} {icon("arrow")}</a></p>'

def slot_html(base, titel, tekst="", van="", query=""):
    """De uitnodiging onderaan een pagina met de knop naar de keuzehulp. van: de plek voor de meting wizard-gestart
    (docs/metingen.md); query: antwoorden die al vastliggen, zoals voor=haar&budget=60&stap=2."""
    tekst_html = f'<p class="lede">{tekst}</p>' if tekst else ""
    q = "&".join(x for x in (query, f"van={van}" if van else "") if x)
    href = rel("/", base) + ("?" + q if q else "") + "#vak"
    return f'''<section class="slot">
  <div class="breed slot-binnen">
    <h2>{titel}</h2>{tekst_html}
    <a href="{href}" class="knop knop-groot" data-start>Start de keuzehulp {icon('arrow')}</a>
  </div>
</section>'''

def zo_werkt_blokken_html(base):
    """Zo werkt het: wat we van een parfum weten, de woorden in je uitslag (zoals engine.js ze geeft) en wat we niet doen."""
    n_te_koop, winkel, datum = te_koop_aantal()
    winkel = esc(winkel or "de winkel")
    return f'''<section class="breed zw-blokken" aria-label="Meer over de keuzehulp">
  <div class="zw-blok">
    <h2 id="wat-we-weten">Wat we van een parfum weten</h2>
    <p>Van {len(PERFUMES)} parfums weten we de noten, de geurfamilie, hoe sterk ze zijn, hoe lang ze blijven en in welk seizoen en bij welk moment ze passen. {n_te_koop} daarvan kun je nu bestellen bij {winkel}. Alleen die zetten we bovenaan in je uitslag. Waar we een prijs tonen, staat de datum erbij. Die van nu zijn van {datum_nl(datum)}.</p>
  </div>
  <div class="zw-blok">
    <h2 id="woorden-in-je-uitslag">Wat de woorden in je uitslag betekenen</h2>
    <p>Naast de geur die we zelf zouden nemen, staan een paar andere. Boven elke andere keuze staat een kort woord dat zegt waarin die verschilt:</p>
    <dl class="zw-woorden">
      <div><dt>Lijkt meer op …</dt><dd>Deze geur ligt dichter bij wat de ander al draagt dan de eerste keuze.</dd></div>
      <div><dt>Iets frisser, warmer, houtiger of bloemiger</dt><dd>Deze keuze zit in een andere geurrichting dan de eerste.</dd></div>
      <div><dt>Iets zachter of steviger</dt><dd>Je ruikt het minder, of juist meer, om je heen.</dd></div>
      <div><dt>Voordeliger</dt><dd>Deze geur kost duidelijk minder dan de eerste keuze.</dd></div>
      <div><dt>Past ook goed</dt><dt>Ook het bekijken waard</dt><dd>Ook deze geur past bij je antwoorden, zonder een duidelijk verschil met de eerste.</dd></div>
      <div><dt>Mag het iets meer zijn?</dt><dd>Een geur net boven je budget die duidelijk dichter bij de bekende geur ligt. Die tonen we hooguit één keer.</dd></div>
    </dl>
  </div>
  <div class="zw-blok">
    <h2 id="wat-we-niet-doen">Wat we niet doen</h2>
    <p>We tonen geen sterren of reviews, want die hebben we niet. We zetten niets bovenaan omdat een merk of winkel ervoor betaalt. En we noemen niets populair zonder cijfers. Wat bij ons bekende namen heet, is een lijstje dat we zelf bijhouden: geuren die je in bijna elke parfumerie ziet.</p>
  </div>
</section>'''

def build_hoe_het_werkt():
    path = "/hoe-het-werkt/"
    base = depth_base(path)
    stappen = [
        ("Jij vertelt wat je weet", "Zes korte vragen. Voor wie je zoekt, of de ander al een geur draagt, hoe je die persoon zou omschrijven, hoe opvallend het mag zijn, wanneer het gedragen wordt en wat het mag kosten. Weet je iets niet, dan sla je het over."),
        ("Wij zoeken de geur die erbij past", "We leggen jouw antwoorden naast alle parfums die je nu kunt kopen. Draagt de ander al iets, dan zoeken we een geur die daar in de buurt komt, en laten we die zelf weg. Past iets niet bij je budget, dan zetten we het niet bovenaan."),
        ("Jij krijgt een keuze", "Eén parfum waar wij zelf voor zouden gaan, met in gewone woorden hoe het ruikt en waarom het past. Daarnaast een paar andere die ook kunnen. Bevalt het, dan bestel je bij ICI Paris XL. Je kunt ook eerst verder kijken bij de andere keuzes. Ons advies is gratis en je hebt geen account nodig."),
    ]
    stap_html = "\n".join(
        f'    <li class="stap"><span class="stap-nr" aria-hidden="true">{i}</span><div><h2>{esc(t)}</h2><p>{esc(x)}</p></div></li>'
        for i, (t, x) in enumerate(stappen, 1))
    content = f'''
{pagina_kop("Zo vinden we een parfum dat past", "Jij vertelt wat je weet over de persoon voor wie je zoekt. Wij zoeken de geur die erbij past, en zeggen erbij waarom.", na=kop_keuzehulp_html(base, "zo-werkt-het-boven"))}
<section class="breed stappen" aria-label="In drie stappen">
  <ol class="stappen-lijst" role="list">
{stap_html}
  </ol>
</section>
{zo_werkt_blokken_html(base)}
<section class="diep" aria-labelledby="rekenen-en-verdienen">
  <div class="breed">
    <p class="rubriek">Voor wie het precies wil weten</p>
    <h2 id="rekenen-en-verdienen" class="diep-titel">Hoe wij rekenen en verdienen</h2>
    <div class="leestekst">
      <h3 id="zo-rekenen-we">Zo rekenen we</h3>
      <p>Je antwoorden zijn het enige waar we mee rekenen. Elk parfum krijgt punten per onderdeel dat je hebt ingevuld:</p>
      {uitleg.criteria_html()}
      <p>Je ziet die punten niet in je uitslag. Daar lees je gewoon welke geur we zouden nemen en waarom. Ruiken blijft het beste bewijs, want smaak is persoonlijk.</p>
      {uitleg.meer_html()}
      <h3 id="wat-bovenaan-staat">Wat je bovenaan ziet</h3>
      <p>Bovenaan staat het parfum dat de meeste punten haalt van de geuren die je direct kunt kopen en die binnen je budget passen. Voor het budget kijken we naar de prijs van de goedkoopste fles bij de winkel.</p>
      <p>Zoek je een cadeau, dan zetten we voordelige alternatieven niet bovenaan maar apart als tip. De geur die iemand al heeft laten we weg.</p>
      <h3>Waarom vragen we niet gewoon welke geur je zelf lekker vindt?</h3>
      <p>Omdat je vaak voor iemand anders zoekt, en dan weet je niet wat die lekker vindt. Daarom vragen we vooral wat je wel weet: hoe je de ander zou omschrijven, hoe opvallend de geur mag zijn en wat het mag kosten.</p>
      <h3 id="zo-verdienen-we">Zo verdienen we</h3>
      <p>ParfumPicker is gratis en dat blijft zo. Bij elk parfum dat je nu kunt bestellen, staat een knop naar ICI Paris XL. Dat is op dit moment de enige winkel waar we mee werken, via het partnerprogramma AWIN. Koop je iets nadat je op zo'n knop hebt geklikt, dan krijgen wij een klein deel van het bedrag van de winkel. Jij betaalt daardoor niets extra: de prijs is dezelfde als wanneer je zelf naar de winkel gaat.</p>
      <ul>
        <li>De punten komen alleen uit jouw antwoorden. Wat wij ergens aan verdienen telt niet mee. Die bedragen staan niet eens in onze gegevens.</li>
        <li>Aan parfums zonder prijs verdienen we niets.</li>
        <li>In de link naar de winkel staat alleen op welke plek van onze site je klikte, bijvoorbeeld de uitslag of een lijstje. Zo zien we welke plek helpt. Wie je bent, staat er niet in.</li>
        <li>Prijzen veranderen. Waar we een prijs tonen, staat de datum erbij. De prijs in de winkel zelf is altijd de juiste.</li>
      </ul>
    </div>
  </div>
</section>
{slot_html(base, "Klaar om het te proberen?", "Zes korte vragen, daarna weet je welke geur past.", van="zo-werkt-het")}
'''
    html_out = base_page("Zo werkt het | ParfumPicker.nl", "Zo werkt de keuzehulp van ParfumPicker: je vertelt wat je weet, wij zoeken de geur die past. Gratis en zonder account. Je leest ook hoe we rekenen en hoe we geld verdienen.", content, path, active_nav="zo-werkt-het",
                          ld=[breadcrumb_ld(("Zo werkt het", path))])
    write_page(path, html_out)

def build_privacy():
    path = "/privacy/"
    base = depth_base(path)
    if TELLER_AAN:
        teller_blok = """  <h2>Geen cookies, wel een teller</h2>
  <p>ParfumPicker plaatst geen cookies en je hebt geen account nodig. Wel tellen we wat er op de site gebeurt, met Umami, zodat we de site beter kunnen maken. Dat werkt zonder cookies en zonder dat je herkend wordt: we weten niet wie je bent. Umami kan hooguit zien dat bezoeken in dezelfde maand van hetzelfde apparaat komen, niet van wie. Het telscript komt van de server van Umami (cloud.umami.is), dus Umami ziet daarbij je IP-adres, zoals elke site die je bezoekt.</p>
  <p>Dit is wat we tellen:</p>
  <ul class="tel-groepen">
    <li><b>Je bezoek</b>Welke pagina's je bekijkt, hoe lang en hoe ver je naar beneden leest, van welke website of zoekmachine je kwam (en de campagnenaam in de link, als die er staat), en het soort apparaat, de browser, de taal en het land. Dat laatste haalt Umami uit je IP-adres, dat zelf niet bewaard wordt.</li>
    <li><b>De keuzehulp</b>Hoeveel mensen beginnen en vanaf welke pagina, bij welke vraag ze doorgaan of de uitslag meteen willen zien, en je antwoorden: voor wie, welke geur diegene al draagt, de richting, het karakter, hoe sterk, wanneer, het seizoen en het budget. Ook welk parfum we als eerste kozen, of de uitslag hielp en of je de link kopieert of deelt.</li>
    <li><b>Zoeken</b>Wat je in een zoekveld tikt, hoeveel er gevonden werd en wat je kiest. Zo zien we waar mensen naar zoeken en wat we nog missen. We bewaren hooguit de eerste 40 tekens, in kleine letters, en laten alles weg wat op een e-mailadres of een lang nummer lijkt. In het adres van de pagina laten we het zoekwoord voor de teller weg. Tik dus geen naam of adres in het zoekveld.</li>
    <li><b>Rondkijken en klikken</b>Welk filter of welke volgorde je kiest, welke vraag je openklapt, op welk kaartje, lijstje of welke gids je klikt, welke links in het menu en onderaan je gebruikt, welke flesmaat je kiest, of je op een koopknop klikt, en naar welke andere website je via een link gaat (alleen de naam van die site).</li>
    <li><b>Fouten</b>Welk adres niet bestond (zonder wat er na het vraagteken staat) en of er iets misging in de site zelf.</li>
  </ul>
  <p>Het blijft bij tellen: er hoort geen naam, geen e-mailadres en geen profiel van jou bij. IP-adressen bewaren we niet. De cijfers delen we met niemand.</p>"""
        if AB_TESTS_AAN:
            teller_blok += """
  <p>Soms proberen we twee versies van een pagina uit om te zien welke beter helpt. Welke versie je ziet, onthoudt je browser zelf, in de opslag van je browser en niet in een cookie. Wij herkennen je daar niet aan; in de telling zien we alleen welke versie het was.</p>"""
        antw_zin = "Je antwoorden tellen we zoals hierboven staat, zonder dat we weten van wie ze zijn."
    else:
        antw_zin = "We ontvangen je antwoorden niet en slaan ze niet op."
        teller_blok = """  <h2>Geen cookies, geen teller</h2>
  <p>ParfumPicker plaatst geen cookies en je hebt geen account nodig. We tellen op dit moment ook geen bezoekers. Komt er later een teller, dan werken we deze pagina bij.</p>"""
    content = f'''
{pagina_kop("Privacy", "Kort en duidelijk: wat we wel en niet van je weten.", na=kop_keuzehulp_html(base, "privacy-boven"))}
<div class="breed"><div class="leestekst leestekst--recht">
{teller_blok}
  <h2>Je antwoorden</h2>
  <p>De keuzehulp rekent in je eigen browser. {antw_zin} Ze staan wel in het adres van de pagina, zodat de terugknop werkt en je de uitslag kunt bewaren. Deel je die link, dan ziet de ander ook wat je hebt ingevuld.</p>
  <h2>Lettertypes en foto's</h2>
  <p>De lettertypes, de uitlegvideo en onze eigen foto's (zoals die bij de gidsen en lijstjes) staan op onze eigen site. Daarvoor wordt niets bij een andere partij opgehaald.</p>
  <h2>Foto's van de parfumflessen</h2>
  <p>De foto's van de parfumflessen komen wel van buiten: rechtstreeks van ICI Paris XL (iciparisxl.nl). Haalt je browser zo'n foto op, dan ziet de winkel je IP-adres, net als bij elk ander bezoek aan hun site. We geven niet door op welke pagina je was en ook niet wat je hebt ingevuld.</p>
  <h2>Klik je op een koopknop?</h2>
  <p>Dan ga je via AWIN naar ICI Paris XL. AWIN houdt bij dat je via ons kwam, zodat wij onze vergoeding krijgen. AWIN en ICI Paris XL zetten daarbij hun eigen cookies. Vanaf dat moment gelden hun privacyregels, niet de onze.</p>
  <p>In die link zit één ding van ons: op welke plek van onze site je klikte, bijvoorbeeld op je uitslag of op een parfumpagina. Zo zien wij welke plek werkt. Er staat niets over jou in.</p>
  <h2>Waar de site staat</h2>
  <p>De site draait op GitHub Pages. Een bezoek loopt dus langs GitHub, en dat kan IP-adressen vastleggen om de dienst te beveiligen. Ook het adres van de pagina, met je antwoorden erin, gaat dan mee, net als bij elke website. Wij gebruiken die gegevens niet.</p>
  <h2>Vragen</h2>
  <p>Stuur een bericht naar <a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a>. We gebruiken je e-mailadres alleen om je te antwoorden.</p>
  <p class="bijgewerkt">Bijgewerkt op 20 december 2026.</p>
</div></div>
{slot_html(base, "Op zoek naar een parfum?", "Zes korte vragen, daarna weet je welke geur past.", van="privacy")}
'''
    write_page(path, base_page("Privacy | ParfumPicker.nl", "Wat ParfumPicker wel en niet van je weet: geen cookies, geen account, en wat we anoniem tellen om de site beter te maken.", content, path, ld=[breadcrumb_ld(("Privacy", path))]))

def build_404():
    """Eigen foutpagina in dezelfde stijl. GitHub Pages toont dit bestand op elk onbekend adres, op elke diepte.
    Daarom zet een klein script <base> op de root van de site (of op de map van het project bij github.io),
    zodat de relatieve links en bestanden van een gewone pagina kloppen."""
    base = ""
    content = f'''<section class="fout">
  <div class="breed fout-in">
    <div class="fout-tekst" data-niet-gevonden>
      <p class="rubriek">Pagina niet gevonden</p>
      <h1>Deze pagina bestaat niet</h1>
      <p class="lede">Misschien is de pagina verhuisd, of zat er een foutje in de link. Zoek hieronder verder, of begin bij de keuzehulp.</p>
      {zoek_html("z4", "groot", base, label_zichtbaar=True, extra=' data-vul="adres"')}
      <p class="fout-knoppen"><a class="knop knop-groot" href="{rel("/", base)}?van=404#vak">Start de keuzehulp {icon("arrow")}</a><a class="knop knop-rand" href="{rel("/voor-haar/", base)}">Parfum voor haar</a><a class="knop knop-rand" href="{rel("/voor-hem/", base)}">Parfum voor hem</a></p>
      <p class="fout-verder"><a class="lees-link" href="{rel(LIJSTJE_PAD, base)}">Kijk bij de lijstjes {icon("arrow")}</a></p>
    </div>
    <figure class="fout-foto">{foto_html("herfst-raam", "(min-width: 900px) 40vw, 100vw", base, eager=True)}</figure>
  </div>
</section>'''
    html_out = base_page("Deze pagina bestaat niet | ParfumPicker.nl", "Deze pagina bestaat niet. Begin bij de keuzehulp, of kijk bij de geuren voor haar of voor hem.", content, "/", noindex=True)
    script = ('<script>document.write(\'<base href="\'+(/github\\.io$/.test(location.hostname)?"/"+location.pathname.split("/")[1]+"/":"/")+\'">\');</script>')
    html_out = html_out.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + script, 1)
    html_out = html_out.replace('<a class="overslaan" href="#inhoud">Naar de inhoud</a>\n', "", 1)
    html_out = html_out.replace('<link rel="canonical" href="' + SITE_URL + '/">\n', "", 1)
    write_page("/404.html", html_out)


for p in PERFUMES:
    build_perfume_page(p)
if ZONDER_VERHAAL_TE_KOOP:
    print(f"{len(ZONDER_VERHAAL_TE_KOOP)} parfumpagina's zijn te koop maar hebben nog geen geurverhaal (noindex tot het verhaal er is): {', '.join(ZONDER_VERHAAL_TE_KOOP)}")
print(f"{len(PERFUMES)} parfumpagina's geschreven")

# ---------- /wizard/: doorverwijzing ----------
# De wizard draait op de homepage. /wizard/ blijft bestaan voor oude en gedeelde links en stuurt met
# behoud van de query (de toestand van de wizard) door naar /.
def build_wizard_page():
    path = "/wizard/"
    base = depth_base(path)
    doel = rel("/", base)
    html_out = f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Naar de keuzehulp | ParfumPicker.nl</title>
<link rel="canonical" href="{SITE_URL}/">
<meta name="robots" content="noindex,follow">
<script>location.replace({json.dumps(doel)} + location.search + location.hash);</script>
<meta http-equiv="refresh" content="0; url={doel}">
</head>
<body>
<p>De keuzehulp staat nu op de <a href="{doel}">homepage</a>.</p>
</body>
</html>'''
    write_page(path, html_out)

build_wizard_page()
print("doorverwijzing /wizard/ geschreven (gegevens in assets/data/bronnen.js)")

build_privacy()
build_404()
NAMEN_VERSIE = write_namen()
build_voor("haar")
build_voor("hem")
print("Voor haar en Voor hem geschreven")

def slot_link_html(base, titel, tekst, href, label):
    """Zoals slot_html, maar met een knop naar een andere pagina."""
    return f'''<section class="slot">
  <div class="breed slot-binnen">
    <h2>{titel}</h2><p class="lede">{tekst}</p>
    <a href="{rel(href, base)}" class="knop knop-groot">{label} {icon("arrow")}</a>
  </div>
</section>'''

# ---------- inhoud uit tekstbestanden: Over ons en de veelgestelde vragen ----------
def _relatief(html_tekst, base):
    """Links als /hoe-het-werkt/ in een tekstbestand worden relatief, zoals de rest van de site."""
    return re.sub(r'href="(/[^"]*)"', lambda m: f'href="{rel(m.group(1), base)}"', html_tekst)

def _md_groepen(naam, base):
    """Leest inhoud/<naam> met groepen: '# Groep' en daaronder '## Vraag' met het antwoord. Geeft [(groep, [(kop, html)])].
    Zonder regels met # is het één groep zonder naam."""
    bestand = "inhoud/" + naam
    with open(os.path.join(ROOT, "inhoud", naam), encoding="utf-8") as f:
        tekst = re.sub(r"<!--.*?-->", "", f.read().replace("\r\n", "\n"), flags=re.S)
    delen = re.split(r"^# (.+)$", tekst, flags=re.M)
    groepen = [("", delen[0])] if delen[0].strip() else []
    groepen += [(delen[i].strip(), delen[i + 1]) for i in range(1, len(delen), 2)]
    uit = []
    for groep, stuk in groepen:
        items = _md_secties(naam, base, stuk.split("\n"))
        uit.append((groep, items))
    return uit

def _md_secties(naam, base, regels=None):
    """Leest inhoud/<naam> en splitst op koppen met ##. Geeft [(kop, html)]. Een regel <!-- ... --> blijft onzichtbaar."""
    bestand = "inhoud/" + naam
    if regels is None:
        with open(os.path.join(ROOT, "inhoud", naam), encoding="utf-8") as f:
            regels = f.read().replace("\r\n", "\n").split("\n")
    secties, kop, tekst = [], None, []
    for r in regels:
        if r.startswith("## "):
            if kop is not None:
                secties.append((kop, tekst))
            kop, tekst = r[3:].strip(), []
        elif kop is not None:
            tekst.append(r)
    if kop is not None:
        secties.append((kop, tekst))
    if not secties:
        raise SystemExit(f"{bestand}: geen koppen met ## gevonden")
    return [(k, _relatief(artikelen.markdown_naar_html("\n".join(t), bestand), base)) for k, t in secties]

def build_over_ons():
    path = "/over-ons/"
    base = depth_base(path)
    secties = _md_secties("over-ons.md", base)
    titel, eerste = secties[0]
    alineas = re.findall(r"<p>.*?</p>", eerste, re.S)
    lede = alineas[0][3:-4] if alineas else ""
    rest = "".join(alineas[1:]) + "".join(f"<h2>{esc(k)}</h2>{h}" for k, h in secties[1:])
    kop = pagina_kop(esc(titel), lede, foto=foto_html("hand-glas", "(min-width: 900px) 40vw, 100vw", base, eager=True), na=kop_keuzehulp_html(base, "over-ons-boven"))
    content = f'''
{kop}
<div class="breed"><div class="leestekst leestekst--recht">{rest}
  <aside class="contact-vlak" aria-labelledby="contact-kop"><h2 id="contact-kop">Contact</h2>
    <p>Een vraag, een fout gezien of een parfum dat je mist? Mail naar <a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a>.</p></aside>
</div></div>
{slot_html(base, "Probeer het zelf", "Zes korte vragen, daarna weet je welke geur past.", van="over-ons")}
'''
    html_out = base_page("Over ons | ParfumPicker.nl", "Waarom ParfumPicker bestaat: gratis parfumadvies op basis van gegevens over ruim 750 parfums, in gewone woorden.", content, path, ld=[breadcrumb_ld(("Over ons", path))])
    write_page(path, html_out)

def build_faq():
    """Veelgestelde vragen in groepen (inhoud/faq.md: # groep, ## vraag). Op desktop staan de groepen rechts als inhoudsopgave.
    Elke vraag heeft een nummer voor faq-open (main.js); de nummers lopen door over de groepen."""
    path = "/faq/"
    base = depth_base(path)
    groepen = _md_groepen("faq.md", base)
    nr, blokken, toc = 0, [], []
    for i, (groep, items) in enumerate(groepen, 1):
        rijen = []
        for q, a in items:
            nr += 1
            # Een vraag met "{#naam}" aan het eind krijgt dat als id, zodat een link (het zoeken, een gids) er direct naartoe kan: /faq/#naam
            m = re.search(r"\s*\{#([a-z0-9-]+)\}\s*$", q)
            if m:
                q = q[:m.start()]
            id_attr = f' id="{m.group(1)}"' if m else ""
            rijen.append(f'  <details class="faq-item"{id_attr} data-faq="{nr}"><summary>{esc(q)}</summary><div class="faq-antwoord">{a}</div></details>')
        kop = f'<h2 class="faq-groep-kop" id="groep-{i}">{esc(groep)}</h2>' if groep else ""
        blokken.append(f'<section class="faq-groep"{f" aria-labelledby={chr(34)}groep-{i}{chr(34)}" if groep else ""}>{kop}\n' + "\n".join(rijen) + "\n</section>")
        if groep:
            toc.append(f'<li><a href="#groep-{i}">{esc(groep)}</a></li>')
    inhoud = f'<nav class="faq-inhoud" aria-label="Onderwerpen"><p class="faq-inhoud-kop">Onderwerpen</p><ul>{"".join(toc)}</ul></nav>' if len(toc) > 1 else ""
    vragen = "\n".join(blokken)
    content = f'''
{pagina_kop("Veelgestelde vragen", "Kort antwoord op wat je misschien wilt weten.", na=kop_keuzehulp_html(base, "faq-boven"))}
<div class="breed faq-lijf">
<div class="leestekst leestekst--recht faq-lijst">
{vragen}
</div>
{inhoud}
</div>
{slot_html(base, "Nog iets anders?", 'Stuur een mailtje naar <a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a>, of probeer de keuzehulp.', van="faq")}
'''
    html_out = base_page("Veelgestelde vragen | ParfumPicker.nl", "Antwoorden op vragen over ParfumPicker: wat het kost, hoe we aan een advies komen, waar de prijzen vandaan komen en hoe ruilen werkt.", content, path, ld=[breadcrumb_ld(("Veelgestelde vragen", path))])
    write_page(path, html_out)

ARTICLES = artikelen.ARTIKELEN

def artikel_body(a, base):
    """Vult de verwijzingen in een artikel in: {{HOME}}, {{PARFUM:id}} en {{LIJSTJE:slug}}."""
    def parfum(m):
        if m.group(1) not in BY_ID:
            raise SystemExit(f'artikel {a["slug"]} verwijst naar onbekend parfum {m.group(1)}')
        return rel(f"/parfums/{m.group(1)}/", base)
    def lijstje(m):
        if m.group(1) not in {l["slug"] for l in lijstjes.LIJSTJES}:
            raise SystemExit(f'artikel {a["slug"]} verwijst naar onbekend lijstje {m.group(1)}')
        return rel(f'{LIJSTJE_PAD}{m.group(1)}/', base)
    body = re.sub(r"\{\{PARFUM:([^}]+)\}\}", parfum, a["body"])
    body = re.sub(r"\{\{LIJSTJE:([^}]+)\}\}", lijstje, body)
    return body.replace("{{HOME}}", rel("/", base))

# ---------- lijstjes ----------
_PAST_BIJ = None
def past_bij_zin(p):
    """De ene zin waarom een parfum erin staat: past_bij uit data/verhalen.jsonl, anders de korte beschrijving."""
    global _PAST_BIJ
    if _PAST_BIJ is None:
        _PAST_BIJ = {}
        with open(os.path.join(ROOT, "data", "verhalen.jsonl"), encoding="utf-8") as f:
            for r in f:
                if r.strip():
                    d = json.loads(r)
                    _PAST_BIJ[d["id"]] = d.get("past_bij", "")
    return _PAST_BIJ.get(p["id"]) or p["beschrijving"]

FAMILIE_WOORD = {"amber": "warm", "houtachtig": "houtig", "fris": "fris", "bloemig": "bloemig"}   # familie in een lijstje, zoals de site hem noemt
SEIZOEN_WOORD = {"lente": "de lente", "zomer": "de zomer", "herfst": "de herfst", "winter": "de winter"}
LIJST_MOMENT = {"kantoor": "voor op kantoor", "dagelijks": "voor elke dag", "avond": "voor 's avonds", "uitgaan": "om mee uit te gaan"}
LIJST_ZICHTBAAR = lijstjes.MAX   # zoveel geuren staan meteen in beeld, daaronder "Toon er nog ..."
LIJST_PRIJS_STAPPEN = (40, 50, 60, 80, 100)   # het filter op prijs in een lijstje voor haar of voor hem (lijst.js)
VOOR_LABEL = {"dames": "Voor haar", "heren": "Voor hem", "unisex": "Voor haar en hem"}   # het label op een kaartje in een gemengd lijstje

def _of_lijst(delen):
    delen = list(delen)
    return delen[0] if len(delen) == 1 else ", ".join(delen[:-1]) + " of " + delen[-1]

def lijstje_voor(l):
    return {"dames": "haar", "heren": "hem"}.get(l.get("geslacht", ""), "")

def zo_kozen_we(l):
    """Eén regel uit de kop van het lijstje: wat erin staat en hoe het op volgorde staat, in gewone woorden
    ("Hier staan warme damesgeuren voor de winter, die je nu kunt bestellen."), niet als formulier ("uit de familie warm")."""
    wie = lijstje_voor(l)
    onderwerp = {"haar": "damesgeuren", "hem": "herengeuren"}.get(wie, "geuren")
    if l.get("familie"):
        woord = FAMILIE_WOORD.get(l["familie"].lower(), l["familie"].lower())
        onderwerp = {"warm": "warme", "houtig": "houtige", "fris": "frisse", "bloemig": "bloemige"}.get(woord, woord) + " " + onderwerp
    extra = []
    if l.get("seizoen"):
        extra.append("voor " + _of_lijst(SEIZOEN_WOORD.get(x, x) for x in l["seizoen"]))
    if l.get("moment"):
        extra.append(_of_lijst(LIJST_MOMENT.get(x, x) for x in l["moment"]))
    if l.get("max_prijs") is not None:
        extra.append(f"tot € {fmt_ml(l['max_prijs'])}")
    if not wie:
        extra.append("voor haar en voor hem")
    zinnen = []
    sterktes = {STERKTE_VAN.get(x) for x in l.get("sillage") or []}
    if sterktes == {"subtiel"}:
        zinnen.append("die je alleen van dichtbij ruikt")
    elif sterktes == {"opvallend"}:
        zinnen.append("die je ook op een afstand ruikt")
    elif sterktes:
        zinnen.append("die niet te sterk zijn")
    zinnen.append("die je nu kunt bestellen")
    tekst = onderwerp + (" " + ", ".join(extra) + "," if extra else "") + " " + " en ".join(zinnen)
    return f"Hier staan {tekst}. De goedkoopste staat bovenaan."

def lijstje_filter_query(l):
    """Dezelfde regel als filters op Voor haar of Voor hem (overzicht.js), voor de link onder een kort lijstje."""
    q = []
    if l.get("familie"):
        r = RICHTING_VAN.get({"amber": "Amber", "houtachtig": "Houtachtig", "fris": "Fris", "bloemig": "Bloemig"}.get(l["familie"].lower(), ""))
        if r:
            q.append("richting=" + r)
    seizoenen = sorted({SEIZOEN_GROEP[x] for x in l.get("seizoen") or [] if x in SEIZOEN_GROEP})
    if seizoenen:
        q.append("seizoen=" + ",".join(seizoenen))
    momenten = [x for x in l.get("moment") or [] if x in dict(MOMENTEN)]
    if momenten:
        q.append("moment=" + ",".join(momenten))
    sterktes = sorted({STERKTE_VAN[x] for x in l.get("sillage") or [] if x in STERKTE_VAN})
    if sterktes:
        q.append("sterkte=" + ",".join(sterktes))
    if l.get("max_prijs") is not None:
        stap = next((b for b in budgetstappen() if b >= l["max_prijs"]), None)
        if stap:
            q.append(f"budget={stap}")
    return "&".join(q)

def budget_stap(max_prijs):
    """De budgetstap van de keuzehulp die het dichtst bij een bedrag ligt (bij gelijke afstand de hoogste)."""
    stappen = budgetstappen()
    return min(stappen, key=lambda b: (abs(b - max_prijs), -b)) if max_prijs is not None else None

def bekend_rang_alle():
    """Hoe bekend een parfum is: de plek in inhoud/bekende-namen.md (haar en hem samen, de laagste plek telt)."""
    rang = {}
    for wie in ("haar", "hem"):
        for i, pid in enumerate(BEKENDE_NAMEN[wie]):
            rang[pid] = min(i, rang.get(pid, i))
    return rang

def gids_kaart_html(a, base, groot=False, tag=""):
    """Een gids als kaartje: foto, titel, kort en leestijd. Telt als naar-gids."""
    sizes = "(min-width: 900px) 60vw, 100vw" if groot else "(min-width: 900px) 30vw, 100vw"
    foto = foto_html(a["foto"], sizes, base, alt="") if a.get("foto") else ""
    rubriek = '<span class="rubriek">Uitgelicht</span>' if groot else ""
    kaart = (f'<a class="art-kaart{" art-kaart--groot" if groot else ""}" href="{gids_href(a["slug"], base)}" data-umami-event="naar-gids">'
             f'<span class="art-kaart-foto{"" if foto else " art-kaart-foto--leeg"}">{foto}</span>'
             f'<span class="art-kaart-tekst">{rubriek}<span class="art-kaart-titel">{esc(a["title"])}</span>'
             f'<span class="art-kaart-kort">{esc(a["excerpt"])}</span><span class="leestijd">{a["minuten"]} minuten lezen</span></span></a>')
    return f"<{tag}>{kaart}</{tag}>" if tag else kaart

def lees_ook_lijstjes(l, n=2):
    """Andere lijstjes bij een lijstje: eerst hetzelfde geslacht of een gedeeld seizoen, dan de nieuwste."""
    andere = [x for x in nieuwste_lijstjes() if x["slug"] != l["slug"]]
    def past(x):
        return (bool(l.get("geslacht")) and x.get("geslacht") == l.get("geslacht")) or bool(set(x.get("seizoen") or []) & set(l.get("seizoen") or []))
    return sorted(andere, key=lambda x: not past(x))[:n]

def gidsen_voor(wie, soort_eerst="cadeau", n=1, behalve=()):
    """Gidsen die bij haar of hem passen (voor: iedereen past altijd), met een soort eerst, dan de nieuwste."""
    lijst = [a for a in artikelen.ARTIKELEN if a["slug"] not in behalve and (not wie or a.get("voor", "iedereen") in (wie, "iedereen"))]
    lijst = sorted(lijst, key=lambda a: a["datum"], reverse=True)
    return sorted(lijst, key=lambda a: a.get("soort") != soort_eerst)[:n]

def lees_ook_html(kop, lijst_kaarten, gids_kaarten, kop_id="lees-ook-kop"):
    items = [f"<li>{k}</li>" for k in lijst_kaarten + gids_kaarten]
    if not items:
        return ""
    return f'''<section class="lees-ook-blok" aria-labelledby="{kop_id}">
  <div class="breed">
    <h2 id="{kop_id}" class="genoemd-kop">{kop}</h2>
    <ul class="lees-ook-rij" role="list">
{chr(10).join(items)}
    </ul>
  </div>
</section>'''

def build_lijstjes():
    """Het overzicht /lijstjes/ en elk lijstje (docs/plan-indeling.md, Lijstje en Overzicht lijstjes)."""
    _k, winkel, _d = te_koop_aantal()
    rang = bekend_rang_alle()

    # ---- Het overzicht ----
    path = "/lijstjes/"
    base = depth_base(path)
    al = set()   # de lijstjes in het blok bovenaan bij de bouw: in de groepen eronder staan ze ook, maar hidden (main.js wisselt ze op de datum)
    def raster(ls, klasse="", groep=True):
        return f'<ul class="lijstjes lijstjes--licht{klasse}" role="list">\n' + "\n".join(lijstje_kaart_html(l, base, verborgen=groep and l["slug"] in al) for l in ls) + "\n  </ul>"
    def groep_sectie(sid, kop, ls):
        leeg_nu = all(l["slug"] in al for l in ls)
        return f'<section class="breed lo-groep" aria-labelledby="{sid}"{" hidden" if leeg_nu else ""}><h2 id="{sid}" class="lo-groep-kop">{kop}</h2>\n  {raster(ls)}\n</section>'
    nu_html = ""
    def nu_blok(s, ls, sid, verborgen=False, tot="", vanaf=""):
        groot, rest = ls[0], ls[1:]
        attr = (f' data-seizoen="nu" data-vanaf="{vanaf}" data-tot="{tot}"' if tot else ' data-seizoen-terug="nu"') + (" hidden" if verborgen else "")
        return f'''<section class="breed lo-nu{"" if tot else " seizoen-terug"}" id="{sid}" aria-labelledby="{sid}-kop"{attr}>
  <div class="lo-kop"><p class="rubriek">Nu</p><h2 id="{sid}-kop">{esc(s["kop"])}</h2><p class="lede">{esc(s["zin"])}</p></div>
  <div class="lo-nu-rij">
    {lijstje_kaart_html(groot, base, groot=True, tag="")}
    {raster(rest, " lo-nu-rest", groep=False) if rest else ""}
  </div>
</section>'''
    if SEIZOENEN_NU:
        nu_html = "\n".join(nu_blok(z["s"], z["lijst"], "nu" if i == 0 else f"nu-{i + 1}", verborgen=bool(i), tot=z["tot"], vanaf=z["vanaf"])
                            for i, z in enumerate(SEIZOENEN_NU))
        al.update(l["slug"] for l in SEIZOEN_LIJSTJES)
    elif TERUG_LIJSTJES:
        al.update(l["slug"] for l in TERUG_LIJSTJES)
    # Groepen: zodra een groep minstens twee lijstjes heeft. De rest (en alles als geen groep er twee heeft) staat in één raster.
    # Alle lijstjes staan erin; die van het blok bovenaan zijn hidden, zodat elk lijstje één keer zichtbaar is (main.js wisselt ze op de datum).
    overig = nieuwste_lijstjes()
    def groep_van(l):
        if l.get("geslacht") == "dames":
            return "haar"
        if l.get("geslacht") == "heren":
            return "hem"
        return "budget" if l.get("max_prijs") is not None else "moment"
    groep_namen = [("haar", "Voor haar"), ("hem", "Voor hem"), ("budget", "Per budget"), ("moment", "Per moment en seizoen")]
    groepen = {g: [l for l in overig if groep_van(l) == g] for g, _ in groep_namen}
    blokken = []
    los = []
    for g, naam in groep_namen:
        if len(groepen[g]) >= 2:
            blokken.append(groep_sectie(f"lo-{g}", naam, groepen[g]))
        else:
            los += groepen[g]
    if los:
        kop = "Meer lijstjes" if (blokken or nu_html) else "Alle lijstjes"
        blokken.append(groep_sectie("lo-meer", kop, los))
    # Terugval als het seizoen voorbij is: dan staat bovenaan "Lijstjes om uit te kiezen" met de nieuwste drie (main.js).
    terug = nu_blok(SEIZOEN_TERUG, TERUG_LIJSTJES, "nu-terug", verborgen=bool(nu_html)) if TERUG_LIJSTJES else ""
    leeg = "" if lijstjes.LIJSTJES else '<section class="breed lo-groep"><p class="lede">Er staan nu geen lijstjes klaar. Kijk bij <a href="' + rel("/voor-haar/", base) + '">Voor haar</a> of <a href="' + rel("/voor-hem/", base) + '">Voor hem</a>.</p></section>'
    content = f'''
{pagina_kop("Lijstjes met parfums om uit te <em>kiezen</em>", "Rijtjes met wat er nu te koop is, met foto en prijs. Handig als je liever uit een paar kiest dan uit honderd.", na=kop_keuzehulp_html(base, "lijstjes-boven"), klasse_kop="pagina-kop--klein")}
{nu_html}
{terug}
{chr(10).join(blokken)}
{leeg}
<p class="breed lo-datum">Prijzen van {esc(winkel)} van {datum_nl(lijstjes.DATUM)}.</p>
{slot_html(base, "Liever een geur op <em>maat</em>", "Vertel wat je weet over de persoon voor wie je zoekt. Daarna zie je welke geur we zouden nemen, en waarom.", van="lijstjes")}
'''
    lijst_ld = {"@context": "https://schema.org", "@type": "ItemList", "name": "Lijstjes met parfums om uit te kiezen", "numberOfItems": len(lijstjes.LIJSTJES),
                "itemListElement": [{"@type": "ListItem", "position": i, "url": SITE_URL + f'/lijstjes/{l["slug"]}/', "name": l["title"]} for i, l in enumerate(lijstjes.LIJSTJES, 1)]}
    write_page(path, base_page("Lijstjes met parfums om uit te kiezen | ParfumPicker.nl", "Kant-en-klare parfumlijstjes met foto en prijs, bijvoorbeeld warme wintergeuren of parfum tot 50 euro.", content, path, active_nav="lijstjes",
                               ld=[breadcrumb_ld(("Lijstjes", path)), lijst_ld]))

    # ---- Elk lijstje ----
    for l in lijstjes.LIJSTJES:
        path = f'/lijstjes/{l["slug"]}/'
        base = depth_base(path)
        ps = [BY_ID.get(p["id"], p) for p, _m in l["parfums"] if koop_info(p["id"])]
        n = len(ps)
        wie = lijstje_voor(l)
        voor_tekst = {"haar": "voor haar", "hem": "voor hem"}.get(wie, "voor haar en hem")
        inleiding = " ".join(re.findall(r"<p>(.*?)</p>", l["inleiding"], re.S)) or esc(l["kort"])
        regel = f'<p class="lk-regel">{n} geuren · {voor_tekst} · prijzen van {datum_nl(lijstjes.DATUM)}</p>'
        boven = f'<a class="terug-link" href="{rel("/lijstjes/", base)}">&larr; Alle lijstjes</a>'
        # De sfeerfoto is klein en staat alleen op de laptop naast de titel (lazy: op de telefoon is hij verborgen en laadt hij niet).
        # Zo staat Onze keuze met foto, prijs en knop in het eerste scherm, ook op 390 x 844.
        kop_foto = foto_html(l["foto"], "(min-width: 900px) 360px, 1px", base, alt="") if l.get("foto") else ""

        # Onze keuze uit dit lijstje (velden eerste_keuze en eerste_reden). Klopt hij niet, dan valt het blok weg en meldt de bouw het.
        keuze_html = ""
        if l.get("eerste_keuze"):
            kid = ID_ALIAS.get(l["eerste_keuze"], l["eerste_keuze"])
            if kid not in {p["id"] for p in ps}:
                print(f'{l["bestand"]}: eerste_keuze {l["eerste_keuze"]} staat nu niet in dit lijstje of is niet te koop; het blok Onze keuze valt weg')
            elif not l.get("eerste_reden"):
                print(f'{l["bestand"]}: eerste_keuze staat er, maar eerste_reden is leeg; het blok Onze keuze valt weg')
            else:
                kp = BY_ID[kid]
                k = koop_info(kid)
                keuze_html = f'''<section class="breed lk-keuze" aria-labelledby="lk-keuze-kop">
  <p id="lk-keuze-kop" class="lk-keuze-label">Onze keuze uit dit lijstje</p>
  <div class="lk-keuze-kaart">
    <a class="lk-keuze-foto" href="{rel("/parfums/" + kid + "/", base)}" tabindex="-1" aria-hidden="true" data-umami-event="kaart-lijstje">{pack_html(kp, lui=False)}</a>
    <div class="lk-keuze-kop">
      <p class="pk-merk">{esc(kp["merk"])}</p>
      <p class="lk-keuze-naam"><a href="{rel("/parfums/" + kid + "/", base)}" data-umami-event="kaart-lijstje">{esc(kaart_naam(kp))}</a></p>
      <p class="lk-keuze-prijs">{prijs_regel(k)}</p>
    </div>
    <p class="lk-keuze-reden">{esc(l["eerste_reden"])}</p>
    <a class="knop knop-groot lk-keuze-knop" href="{esc(winkel_link(k["maat"]["url"], "lijstje-keuze"))}" target="_blank" rel="sponsored nofollow noopener" data-umami-event="koopknop" data-umami-event-plek="lijstje-keuze">Bekijk bij {esc(k["winkel"] or "de winkel")} {icon("arrow")}<span class="vh">: {esc(kaart_naam(kp))} van {esc(kp["merk"])}</span></a>
  </div>
</section>'''

        # Slot: de keuzehulp, met voor wie en het budget al ingevuld als het lijstje die heeft
        query = ""
        if wie:
            stap = budget_stap(l.get("max_prijs"))
            query = f"voor={wie}" + (f"&budget={stap}" if stap else "") + "&stap=2"
        # Zonder Onze keuze staat de knop naar de keuzehulp in de kop, zodat er in het eerste scherm altijd een volgende klik is.
        na = regel if keuze_html else regel + kop_keuzehulp_html(base, "lijstje-boven", query, knop=True)
        kop = pagina_kop(esc(l["title"]), inleiding, boven, kop_foto, na=na, klasse_kop="pagina-kop--klein")

        # De geuren: het parfumkaartje met de zin waarom hij erin staat. Standaard de goedkoopste eerst; lijst.js wisselt naar bekende namen eerst
        # en zet alles na de eerste twaalf achter "Toon er nog ...". Zonder JavaScript staan ze er allemaal.
        # Een filter boven de lijst (check_paden eis 3: meer dan twaalf geuren hebben hulp nodig). Staan er damesgeuren en herengeuren in,
        # dan Allebei / Voor haar / Voor hem, en krijgt elk kaartje een label. Is het lijstje voor haar of voor hem, dan een filter op prijs
        # (de stappen waarbij er minstens drie overblijven, en niet allemaal). Zonder JavaScript staat de balk niet in beeld en staan alle geuren er.
        voor_van = {"dames": "haar", "heren": "hem", "unisex": "beide"}
        geslachten = {p["geslacht"] for p in ps}
        gemengd = "dames" in geslachten and "heren" in geslachten
        prijzen = [koop_info(p["id"])["maat"]["prijs"] for p in ps]
        prijs_stappen = [] if gemengd else [st for st in LIJST_PRIJS_STAPPEN if 3 <= sum(1 for x in prijzen if x <= st) < n][-3:]
        kaarten = []
        for i, p in enumerate(ps):
            k = koop_info(p["id"])
            attrs = f' data-prijs="{k["maat"]["prijs"]:.2f}" data-bekend="{rang.get(p["id"], 10_000)}" data-i="{i}" data-voor="{voor_van.get(p["geslacht"], "beide")}"'
            label = VOOR_LABEL.get(p["geslacht"]) if not wie else None
            kaarten.append(parfum_kaart_html(p, base, "lijstje", blok=None, event="kaart-lijstje", lui=i >= 3, attrs=attrs,
                                             zin=past_bij_zin(p), kop="h3", label=label))
        meer = n - LIJST_ZICHTBAAR
        def knoppen_groep(soort, label, opties):
            knoppen = "".join(f'<button type="button" class="lk-volgorde-knop" data-lk-filter="{soort}" data-waarde="{w}" aria-pressed="{"true" if j == 0 else "false"}">{t}</button>'
                              for j, (w, t) in enumerate(opties))
            return (f'<div class="lk-rij"><span class="lk-volgorde-label" id="lk-{soort}-label">{label}</span>'
                    f'<div class="lk-volgorde" role="group" aria-labelledby="lk-{soort}-label">{knoppen}</div></div>')
        filter_html = ""
        if gemengd:
            filter_html = knoppen_groep("voor", "Voor wie", [("", "Allebei"), ("haar", "Voor haar"), ("hem", "Voor hem")])
        elif prijs_stappen:
            filter_html = knoppen_groep("prijs", "Prijs", [("", "Alle prijzen")] + [(str(st), f"Tot € {st}") for st in prijs_stappen])
        # De volgorde heeft alleen zin bij minstens twee bekende namen. De balk staat er meteen (met JavaScript), zodat er na het laden
        # niets verspringt; zonder JavaScript verbergt de CSS hem (html:not(.js)).
        met_volgorde = n > 3 and sum(1 for p in ps if rang.get(p["id"], 10_000) < 10_000) >= 2
        volgorde_html = ('<div class="lk-rij"><span class="lk-volgorde-label" id="lk-volgorde-label">Volgorde</span>'
                         '<div class="lk-volgorde" role="group" aria-labelledby="lk-volgorde-label">'
                         '<button type="button" class="lk-volgorde-knop" data-lk-sort="prijs" aria-pressed="true">Goedkoopste eerst</button>'
                         '<button type="button" class="lk-volgorde-knop" data-lk-sort="bekend" aria-pressed="false">Bekende namen eerst</button></div></div>') if met_volgorde else ""
        volgorde = f'<div class="lk-bediening" data-lk-bediening>{filter_html}{volgorde_html}</div>' if (filter_html or volgorde_html) else ""
        kort_html = ""
        if n <= 5:
            q = lijstje_filter_query(l)
            richting = RICHTING_VAN.get({"amber": "Amber", "houtachtig": "Houtachtig", "fris": "Fris", "bloemig": "Bloemig"}.get((l.get("familie") or "").lower(), ""))
            bijv = (RICHTING_BIJV.get(richting, "") + " ") if richting else ""
            links = "".join(f'<a class="lees-link" href="{rel(f"/voor-{w}/", base)}?{q}#alle">Bekijk alle {bijv}geuren voor {w} {icon("arrow")}</a>'
                            for w in ([wie] if wie else ["haar", "hem"]))
            kort_html = f'<div class="lk-kort"><p>Een kort lijstje: meer geuren die hieraan voldoen zijn nu niet te koop.</p>{links}</div>'
        geuren_html = f'''<section class="breed lk-sectie" aria-labelledby="lk-geuren-kop">
  <h2 id="lk-geuren-kop" class="lk-blok-kop">{"Alle " + str(n) + " geuren" if n > 1 else "De geur"} in dit lijstje</h2>
  <p class="lk-zo">{esc(zo_kozen_we(l))}</p>
  {volgorde}
  <ul class="lk-lijst" role="list" data-lk-lijst data-zichtbaar="{LIJST_ZICHTBAAR}">
{chr(10).join(kaarten)}
  </ul>
  <p class="lk-meer-rij"><button type="button" class="knop knop-stil lk-meer" data-lk-meer hidden>Toon er nog {max(meer, 0)}</button></p>
  {kort_html}
</section>'''

        # Lees ook: twee lijstjes en een gids
        lees = lees_ook_html("Andere lijstjes en een gids", [lijstje_kaart_html(x, base, tag="") for x in lees_ook_lijstjes(l)],
                             [gids_kaart_html(a, base) for a in gidsen_voor(wie)])
        slot = slot_html(base, "Liever een geur op <em>maat</em>", "Vertel wat je van diegene weet. Daarna zie je welke geur we zouden nemen, en waarom.", van="lijstje", query=query)
        content = "\n".join(x for x in (kop, keuze_html, geuren_html, lees, slot) if x)
        lijst_ld = {"@context": "https://schema.org", "@type": "ItemList", "name": l["title"], "numberOfItems": n, "itemListOrder": "https://schema.org/ItemListOrderAscending",
                    "itemListElement": [{"@type": "ListItem", "position": i, "url": SITE_URL + f'/parfums/{pp["id"]}/', "name": parfum_volnaam(pp)} for i, pp in enumerate(ps, 1)]}
        write_page(path, base_page(f'{l["title"]} | ParfumPicker.nl', f'{l["kort"]} {n} geuren met foto en prijs.', content, path, active_nav="lijstjes",
                                   scripts=("meet.js", "lijst.js"), ld=[breadcrumb_ld(("Lijstjes", "/lijstjes/"), (l["title"], path)), lijst_ld]))

# ---------- gidsen (/gidsen/, tot 20 december 2026 /cadeau-inspiratie/) ----------
GIDS_SOORTEN = [("cadeau", "Een parfum als cadeau"), ("uitleg", "Parfum begrijpen"), ("na-het-kopen", "Als het cadeau er is")]

def _anker(tekst):
    t = sorteersleutel(re.sub(r"<[^>]+>", "", tekst))
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:60] or "deel"

def gids_kaart_in_tekst(pid, base):
    """[[parfum:id]] in een gids: een liggend parfumkaartje in de tekst. Niet te koop: zonder knop, met 'Nu niet te koop'."""
    pid = ID_ALIAS.get(pid, pid)
    if pid not in BY_ID:
        raise SystemExit(f"gids: onbekend parfum {pid} in [[parfum:{pid}]]")
    return (f'<ul class="gids-kaart" role="list">'
            f'{parfum_kaart_html(BY_ID[pid], base, "gids", blok=None, event="kaart-gids", kop="p", klasse_extra="pk--liggend")}</ul>')

def keuzehulp_vlak(a, base):
    """[[keuzehulp]] in een gids: vlak met kop, zin en knop. Heeft de gids voor: haar of hem, dan staat dat al ingevuld."""
    wie = a.get("voor") if a.get("voor") in ("haar", "hem") else ""
    href = keuzehulp_href(base, wie, "gids") if wie else rel("/", base) + "?van=gids#vak"
    return (f'<aside class="gids-vlak" aria-labelledby="gids-vlak-kop"><h2 id="gids-vlak-kop">Laat de keuzehulp meedenken</h2>'
            f'<p>Vertel wat je weet over de persoon voor wie je zoekt. Daarna zie je welke geur we zouden nemen, en waarom.</p>'
            f'<a class="knop" href="{href}">Start de keuzehulp {icon("arrow")}</a></aside>')

def gids_tekst(a, base):
    """De tekst van een gids: links ingevuld, kaartjes in de tekst, het keuzehulpvlak (vlak voor de derde tussenkop als de
    schrijver het niet zelf neerzette, anders aan het eind) en een id op elke tussenkop. Geeft (html, [(id, kop)])."""
    t = artikel_body(a, base)
    t = re.sub(r"(?:<p>)?\{\{KAART:([^}]+)\}\}(?:</p>)?", lambda m: gids_kaart_in_tekst(m.group(1), base), t)
    if "{{KEUZEHULP}}" not in t:
        koppen = [m.start() for m in re.finditer(r"<h2>", t)]
        if len(koppen) >= 3:
            t = t[:koppen[2]] + "{{KEUZEHULP}}\n" + t[koppen[2]:]
        else:
            t += "\n{{KEUZEHULP}}"
    t = re.sub(r"(?:<p>)?\{\{KEUZEHULP\}\}(?:</p>)?", lambda m: keuzehulp_vlak(a, base), t, count=1)
    inhoud, gebruikt = [], set()
    def kop(m):
        anker = _anker(m.group(1))
        while anker in gebruikt:
            anker += "-2"
        gebruikt.add(anker)
        inhoud.append((anker, m.group(1)))
        return f'<h2 id="{anker}">{m.group(1)}</h2>'
    t = re.sub(r"<h2>(.*?)</h2>", kop, t)
    return t, inhoud

def gids_parfums(a):
    """De parfums die een gids noemt (in een link of als kaartje), in volgorde, zonder dubbele."""
    ids = []
    for pid in re.findall(r"\{\{(?:PARFUM|KAART):([^}]+)\}\}", a["body"]):
        pid = ID_ALIAS.get(pid, pid)
        if pid in BY_ID and pid not in ids:
            ids.append(pid)
    return ids

def in_deze_gids_html(ids, base, wie):
    """Het blok In deze gids bovenaan een gids: de genoemde geuren als kleine kaartjes (foto, merk, naam, prijs; eerst wat te koop is,
    hooguit zes) en de knop naar de keuzehulp (met haar of hem al ingevuld als de gids daarover gaat)."""
    ids = sorted(ids, key=lambda pid: not koop_info(pid))[:6]
    query = f"voor={wie}&stap=2" if wie else ""
    knop = kop_keuzehulp_html(base, "gids-boven", query, knop=True)
    if not ids:
        return f'<section class="breed gids-hier" aria-label="De keuzehulp">{knop}</section>'
    kaartjes = "".join(parfum_kaart_html(BY_ID[pid], base, "gids-boven", blok="boven", event="kaart-gids", klein=True, kop="p", lui=i >= 3)
                       for i, pid in enumerate(ids))
    return (f'<section class="breed gids-hier" aria-labelledby="gids-hier-kop"><p class="gids-hier-kop" id="gids-hier-kop">In deze gids</p>'
            f'<ul class="gids-hier-rij" role="list">{kaartjes}</ul>{knop}</section>')

def lees_ook_gidsen(a, n=2):
    """Eerst gidsen met dezelfde soort en een voor die past (iedereen past bij alles), daarna de nieuwste."""
    def past(x):
        if not (a.get("soort") and x.get("soort") == a.get("soort")):
            return False
        return "iedereen" in (x.get("voor", "iedereen"), a.get("voor", "iedereen")) or x.get("voor") == a.get("voor")
    andere = sorted((x for x in ARTICLES if x is not a), key=lambda x: x["datum"], reverse=True)
    return sorted(andere, key=lambda x: not past(x))[:n]

def build_gidsen():
    path = GIDS_PAD
    base = depth_base(path)
    if ARTICLES:
        eerste = next((a for a in ARTICLES if a.get("uitgelicht")), ARTICLES[0])
        rest = sorted((a for a in ARTICLES if a is not eerste), key=lambda a: a["datum"], reverse=True)
        # Groepen op soort zodra elke groep er minstens twee heeft. Tot die tijd één raster, nieuwste eerst.
        groepen = [(naam, [a for a in rest if a.get("soort") == s]) for s, naam in GIDS_SOORTEN]
        gevuld = [(naam, g) for naam, g in groepen if g]
        los = [a for a in rest if a.get("soort") not in dict(GIDS_SOORTEN)]
        if not los and len(gevuld) > 1 and all(len(g) >= 2 for _, g in gevuld):
            lijst_html = "\n".join(
                f'<section class="go-groep" aria-labelledby="go-{i}"><h2 id="go-{i}" class="lo-groep-kop">{naam}</h2>'
                f'<ul class="art-grid go-raster" role="list">{"".join(gids_kaart_html(x, base, tag="li") for x in g)}</ul></section>'
                for i, (naam, g) in enumerate(gevuld, 1))
        elif rest:
            lijst_html = (f'<h2 class="go-kop">Meer gidsen</h2>'
                          f'<ul class="art-grid go-raster" role="list">{"".join(gids_kaart_html(x, base, tag="li") for x in rest)}</ul>')
        else:
            lijst_html = ""
        overzicht = f'''<section class="breed artikelen-over" aria-label="Alle gidsen">
  {gids_kaart_html(eerste, base, groot=True)}
  {lijst_html}
</section>'''
    else:
        overzicht = f'<section class="breed artikelen-over"><p class="lede">Er staan nog geen gidsen klaar. Kijk zolang bij <a href="{rel(LIJSTJE_PAD, base)}">de lijstjes</a>.</p></section>'
    content = f'''
{pagina_kop("Gidsen over parfum kiezen en <em>geven</em>", "Korte stukken voor als je een parfum zoekt, geeft of hebt gekregen. Elk te lezen in een paar minuten.", foto=foto_html("winter-bevroren-raam", "(min-width: 900px) 360px, 1px", base, alt=""), na=kop_keuzehulp_html(base, "gidsen-boven", knop=True), klasse_kop="pagina-kop--klein")}
{overzicht}
{slot_link_html(base, "Lijstjes met parfums om uit te <em>kiezen</em>", "Daar zie je meteen wat er te koop is, met foto en prijs.", LIJSTJE_PAD, "Naar de lijstjes")}
'''
    write_page(path, base_page("Gidsen over parfum kiezen en geven | ParfumPicker.nl", "Korte gidsen over parfum kiezen, geven en dragen: wat EDT en EDP betekenen, hoe lang een geur blijft hangen en wat je doet met een cadeau dat je niet lekker vindt.", content, path, active_nav="artikelen", ld=[breadcrumb_ld(("Gidsen", path))]))

    _n, winkel, datum = te_koop_aantal()
    for a in ARTICLES:
        apath = f'{GIDS_PAD}{a["slug"]}/'
        abase = depth_base(apath)
        # De stockfoto staat niet meer in de kop maar klein onder In het kort, zodat In deze gids in het eerste scherm staat.
        foto = f'<figure class="gids-foto">{foto_html(a["foto"], "(min-width: 900px) 300px, 100vw", abase, alt="")}</figure>' if a.get("foto") else ""
        boven = (f'<p class="kop-boven gids-boven"><a class="terug-link" href="{rel(GIDS_PAD, abase)}">&larr; Alle gidsen</a>'
                 f'<span class="leestijd">{a["minuten"]} minuten lezen · bijgewerkt op <time datetime="{a["datum"]}">{datum_nl(a["datum"])}</time></span></p>')
        tekst, koppen = gids_tekst(a, abase)
        kort = ""
        if a.get("samenvatting"):
            kort = ('<aside class="gids-kort" aria-labelledby="gids-kort-kop"><h2 id="gids-kort-kop">In het kort</h2><ul>'
                    + "".join(f"<li>{_relatief(x, abase)}</li>" for x in a["samenvatting"]) + "</ul></aside>")
        # Genoemd in deze gids: de parfums die nu te koop zijn, hooguit zes, met knop
        ids = [pid for pid in gids_parfums(a) if koop_info(pid)][:6]
        genoemd = ""
        if ids:
            kaartjes = "\n".join(parfum_kaart_html(BY_ID[pid], abase, "gids", blok=None, event="kaart-gids") for pid in ids)
            genoemd = f'''<section class="genoemd" aria-labelledby="genoemd-kop">
  <div class="breed">
    <h2 id="genoemd-kop" class="genoemd-kop">Genoemd in deze gids</h2>
    <ul class="gids-genoemd" role="list">
{kaartjes}
    </ul>
    <p class="gids-prijsdatum">Prijzen van {esc(winkel)} van {datum_nl(datum)}.</p>
  </div>
</section>'''
        wie = a.get("voor") if a.get("voor") in ("haar", "hem") else ""
        # In deze gids: direct onder titel en intro de geuren die de gids noemt (kleine kaartjes met naam en prijs, naar de parfumpagina)
        # en een knop naar de keuzehulp. Geen h2 hier: de knop moet in het bovenste blok staan (check_paden eis 1).
        hier_html = in_deze_gids_html(gids_parfums(a), abase, wie)
        lijstjes_hier = sorted(nieuwste_lijstjes(), key=lambda l: not (wie and lijstje_voor(l) == wie))[:1]
        lees = lees_ook_html("Lees ook", [gids_kaart_html(x, abase) for x in lees_ook_gidsen(a)],
                             [lijstje_kaart_html(l, abase, tag="") for l in lijstjes_hier])
        slot = slot_html(abase, "Probeer de <em>keuzehulp</em>", "Zes korte vragen, daarna weet je welke geur past.", van="gids",
                         query=f"voor={wie}&stap=2" if wie else "")
        acontent = f'''
{pagina_kop(esc(a["title"]), esc(a["excerpt"]), boven, klasse_kop="pagina-kop--gids")}
{hier_html}
<div class="breed gids-lijf">
  {kort}
  {foto}
  <article class="leestekst gids-tekst">{tekst}</article>
</div>
{genoemd}
{lees}
{slot}
'''
        artikel_ld = {"@context": "https://schema.org", "@type": "Article", "headline": a["title"], "description": a["excerpt"],
                      "datePublished": a["datum"], "dateModified": a["datum"], "inLanguage": "nl-NL",
                      "mainEntityOfPage": {"@type": "WebPage", "@id": SITE_URL + apath},
                      "author": org_ld(), "publisher": org_ld()}
        if a.get("foto"):
            artikel_ld["image"] = [f'{SITE_URL}/assets/foto/{a["foto"]}-{max(FOTOS[a["foto"]]["breedtes"])}.jpg']
        write_page(apath, base_page(f'{a["title"]} | ParfumPicker.nl', a["excerpt"], acontent, apath, active_nav="artikelen",
                                    ld=[breadcrumb_ld(("Gidsen", GIDS_PAD), (a["title"], apath)), artikel_ld]))


build_homepage()
print("homepage geschreven")
build_hoe_het_werkt()
build_over_ons()
build_faq()
build_lijstjes()
build_gidsen()
print("subpaginas geschreven")

# ---------- sitemap & robots (blijven absolute site-URLs, dit is voor Google, niet voor lokaal bekijken) ----------
# Wanneer een pagina voor het laatst echt veranderde (voor <lastmod> in sitemap.xml). Het bouwmoment zou elke dag alles
# "nieuw" noemen, en Google leert dan dat de datum niets zegt. Dus:
#  - gidsen: de datum uit de kop van het bestand
#  - alles wat van de prijzen afhangt (Home, parfums, lijstjes, Voor haar en Voor hem): de datum van de feed (aanbod.json, "bijgewerkt")
#  - tekstpagina's: hieronder; pas de datum aan als je de tekst echt verandert
TEKSTPAGINA_GEWIJZIGD = {"/hoe-het-werkt/": "2026-12-20", "/over-ons/": "2026-12-20", "/faq/": "2026-12-20", "/privacy/": "2026-12-20"}

def build_sitemap():
    feed = _lees_json("aanbod.json")["bijgewerkt"]
    nieuwste_gids = max((a["datum"] for a in ARTICLES), default=feed)
    static_paths = ["/", "/voor-haar/", "/voor-hem/", "/hoe-het-werkt/", "/over-ons/", "/faq/", "/privacy/", GIDS_PAD, "/lijstjes/"]
    static_paths += [f'{GIDS_PAD}{a["slug"]}/' for a in ARTICLES]
    static_paths += [f'/lijstjes/{l["slug"]}/' for l in lijstjes.LIJSTJES]
    perfume_paths = [f'/parfums/{p["id"]}/' for p in PERFUMES if p["id"] in VERHALEN]   # zonder verhaal: noindex en niet in de sitemap
    all_paths = static_paths + perfume_paths
    gids_datum = {f'{GIDS_PAD}{a["slug"]}/': a["datum"] for a in ARTICLES}
    def lastmod(pad):
        if pad in gids_datum:
            return gids_datum[pad]
        if pad == GIDS_PAD:
            return nieuwste_gids
        return TEKSTPAGINA_GEWIJZIGD.get(pad, feed)
    urls = "\n".join(f'  <url><loc>{SITE_URL}{p}</loc><lastmod>{lastmod(p)}</lastmod></url>' for p in all_paths)
    xml = f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n'
    with open(os.path.join(DIST, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(xml)
    print(f"sitemap.xml geschreven met {len(all_paths)} URLs")

def build_robots():
    txt = f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n"
    with open(os.path.join(DIST, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(txt)
    print("robots.txt geschreven")

# ---------- doorverwijzingen: een kleine pagina op elk oud adres ----------
def doorverwijs_html(oud, nieuw):
    """Een pagina die doorstuurt: meta refresh (en een script dat ook de query en #-deel meeneemt), canonical naar het nieuwe adres,
    noindex en een gewone link. Niet in de sitemap."""
    base = depth_base(oud if oud.endswith("/") else oud.rsplit("/", 1)[0] + "/")
    doel = rel(nieuw, base)
    return f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Deze pagina is verhuisd | ParfumPicker.nl</title>
<link rel="canonical" href="{SITE_URL}{nieuw}">
<meta name="robots" content="noindex,follow">
<script>location.replace({json.dumps(doel)} + location.search + location.hash);</script>
<meta http-equiv="refresh" content="0; url={doel}">
</head>
<body>
<p>Deze pagina is verhuisd. Ga naar de <a href="{doel}">nieuwe pagina</a>.</p>
</body>
</html>'''

def build_doorverwijzingen():
    for oud, nieuw in DOORVERWIJZINGEN.items():
        for pad in (oud, nieuw):
            if not pad.startswith("/"):
                raise SystemExit(f"doorverwijzing {oud} naar {nieuw}: een adres begint met /")
        doel_bestand = os.path.join(DIST, nieuw.lstrip("/"), "index.html") if nieuw.endswith("/") else os.path.join(DIST, nieuw.lstrip("/"))
        if not os.path.exists(doel_bestand):
            raise SystemExit(f"doorverwijzing {oud} gaat naar {nieuw}, maar die pagina bestaat niet")
        bestand = os.path.join(DIST, oud.lstrip("/"), "index.html") if oud.endswith("/") else os.path.join(DIST, oud.lstrip("/"))
        if bestand in GESCHREVEN:
            raise SystemExit(f"doorverwijzing {oud}: op dat adres staat al een echte pagina")
        write_page(oud, doorverwijs_html(oud, nieuw))
    print(f"{len(DOORVERWIJZINGEN)} doorverwijzing(en) geschreven")

def controleer_zoekwoorden():
    """Na het bouwen: wijst elke regel in data/zoekwoorden.json naar iets wat er echt is? Een situatie, filter of vraag die niet bestaat laat de bouw
    stoppen. Een filter zonder geuren (door de feed van vandaag) krijgt een waarschuwing: de pagina toont dan 'geen geuren', er breekt niets."""
    def pagina(pad):
        with open(os.path.join(DIST, pad.strip("/"), "index.html"), encoding="utf-8") as f:
            return f.read()
    html_van = {"voor-haar": pagina("voor-haar"), "voor-hem": pagina("voor-hem"), "faq": pagina("faq")}
    sleutels = {"richting": set(RICHTING_LABEL), "seizoen": {k for k, _ in SEIZOENEN}, "moment": {k for k, _ in MOMENTEN},
                "sterkte": {k for k, _ in STERKTES}, "budget": {str(b) for b in budgetstappen()}}
    def past(p, wie, sleutel, waarde):
        if sleutel == "richting": return waarde in richting_kaart(p).split()
        if sleutel == "seizoen": return waarde in {SEIZOEN_GROEP.get(x) for x in p.get("seizoen", [])}
        if sleutel == "moment": return waarde in p.get("moment", [])
        if sleutel == "sterkte": return STERKTE_VAN.get(p.get("sillage")) == waarde
        return koop_info(p["id"])["maat"]["prijs"] <= float(waarde)
    for _woorden, regels, _v in ZOEKWOORDEN:
        for titel, _sub, pad in regels:
            m = re.fullmatch(r"(voor-(haar|hem))/(?:\?([a-z_]+)=([a-z0-9_,]+))?(?:#([a-z-]+))?", pad)
            if not m:
                if pad.startswith("faq/#") and f'id="{pad[5:]}"' not in html_van["faq"]:
                    raise SystemExit(f"data/zoekwoorden.json: {pad} ('{titel}'): zo'n vraag staat niet in inhoud/faq.md (zet {{#{pad[5:]}}} achter de vraag)")
                continue
            kant, wie, sleutel, waarden, frag = m.group(1), m.group(2), m.group(3), m.group(4), m.group(5)
            if frag and frag != "alle" and f'id="{frag}"' not in html_van[kant]:
                raise SystemExit(f"data/zoekwoorden.json: {pad} ('{titel}'): op /{kant}/ staat geen blok met id {frag}")
            if frag == "alle" and 'id="alle"' not in html_van[kant]:
                raise SystemExit(f"data/zoekwoorden.json: {pad}: op /{kant}/ staat geen Alle geuren")
            if sleutel:
                if sleutel not in sleutels:
                    raise SystemExit(f"data/zoekwoorden.json: {pad}: het filter '{sleutel}' bestaat niet")
                for w in waarden.split(","):
                    if w not in sleutels[sleutel]:
                        raise SystemExit(f"data/zoekwoorden.json: {pad}: '{w}' is geen keuze van het filter '{sleutel}'")
                n = sum(1 for p in voor_lijst(wie) if any(past(p, wie, sleutel, w) for w in waarden.split(",")))
                if n == 0:
                    print(f"waarschuwing: zoekwoorden: {pad} ('{titel}') heeft nu geen geuren te koop")
    print(f"zoekwoorden gecontroleerd: {sum(len(g[1]) for g in ZOEKWOORDEN)} regels bij {sum(len(g[0]) for g in ZOEKWOORDEN)} woorden")

controleer_zoekwoorden()
build_doorverwijzingen()
build_sitemap()
build_robots()
