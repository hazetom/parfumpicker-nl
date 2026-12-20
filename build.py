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
ASSET_VERSION = "2026-12-20-nacht-e1"  # ophogen bij elke CSS/JS-wijziging om browsercaches te forceren te verversen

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
TELLER_TAG = (f'<script defer src="{html.escape(TELLER["script"], quote=True)}" data-website-id="{html.escape(TELLER["website_id"].strip(), quote=True)}" '
              f'data-domains="parfumpicker.nl"></script>') if TELLER_AAN else ""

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

# Sprite met de tekeningen die op elke pagina kunnen voorkomen (pijl, flesje voor de terugval van een productfoto).
SPRITE = '''<svg class="sprite" aria-hidden="true" focusable="false">
  <symbol id="fles" viewBox="0 0 60 90"><g fill="none" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"><rect x="24" y="3" width="12" height="11" rx="2.5"/><rect x="20.5" y="14" width="19" height="6.5" rx="1"/><path d="M24 20.5V23c0 3.5-16 3-16 9.5V82q0 5 5 5h34q5 0 5-5V32.5c0-6.5-16-6-16-9.5v-2.5"/><rect x="17" y="50" width="26" height="16"/></g></symbol>
  <symbol id="pijl" viewBox="0 0 24 24"><path d="M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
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

def parfum_volnaam(p):
    """Merk, naam en concentratie, kort: 'Dior Sauvage EDT'. Het merk staat niet dubbel (Dior Homme van Dior) en de concentratie ook niet
    (Dior Homme Parfum, Y Eau de Parfum Intense). Eau de Parfum en Eau de Toilette worden EDP en EDT."""
    naam = re.sub(r"(?<![A-Za-z'])Eau de (Parfum|Toilette)\b", lambda m: "EDP" if m.group(1) == "Parfum" else "EDT", p["naam"]).strip()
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
    merk = "" if laag.startswith(p["merk"].lower()) else p["merk"]
    return " ".join(x for x in (merk, naam, extra) if x)

TITEL_MAX = 59   # een titel van 60 tekens of meer wordt in Google afgekapt

def parfum_titel(p, met_prijs):
    """De <title> van een parfumpagina: merk vooraan, hooguit 59 tekens, zonder naam van de site erachter.
    Te lang? Dan eerst de staart korter ('noten en prijs', 'prijs'), dan alleen merk, naam en concentratie, en als dat nog te lang is zonder concentratie."""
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

def fles_kaart_html(p, base, tag="li", event=None):
    """Een kaartje met productfoto, merk, naam en prijs vanaf (Home, Voor haar, Voor hem, vergelijkbare geuren, gidsen)."""
    k = koop_info(p["id"])
    prijs = f'<span class="fles-prijs">{"vanaf " if k["aantal"] > 1 else ""}{euro(k["maat"]["prijs"])} <span class="fles-ml">voor {fmt_ml(k["maat"]["ml"])} ml</span></span>' if k else '<span class="fles-prijs fles-prijs--geen">Nu niet te koop</span>'
    kaart = (f'<a class="fles" href="{rel("/parfums/" + p["id"] + "/", base)}"{meet_attr(event)}>{pack_html(p)}'
             f'<span class="fles-merk">{esc(p["merk"])}</span><span class="fles-naam">{esc(p["naam"])}</span>{prijs}</a>')
    return f"<li>{kaart}</li>" if tag == "li" else kaart

# ---------- kop, menu en voet ----------
NAV = [
    ("voor-haar", "/voor-haar/", "Voor haar"),
    ("voor-hem", "/voor-hem/", "Voor hem"),
    ("lijstjes", "/lijstjes/", "Lijstjes"),
    ("artikelen", "/cadeau-inspiratie/", "Gidsen"),
    ("zo-werkt-het", "/hoe-het-werkt/", "Zo werkt het"),
]

def header_html(base, active=""):
    def _link(sleutel, href, label):
        cur = ' aria-current="page"' if active == sleutel else ""
        return f'<a href="{rel(href, base)}"{cur}>{label}</a>'
    links = "\n      ".join(_link(*n) for n in NAV)
    groot = "\n    ".join(_link(*n) for n in NAV)
    logo = rel("/assets/img/logo.svg", base)
    return f'''<header class="kop">
  <div class="kop-in">
    <a class="merk" href="{rel("/", base)}" aria-label="ParfumPicker, naar de homepage"><img src="{logo}" width="40" height="40" alt=""><span>ParfumPicker</span></a>
    <nav class="menu" aria-label="Hoofdmenu">
      {links}
    </nav>
    <a class="knop kop-knop" href="{rel("/#vak", base)}" data-start>Start de keuzehulp</a>
    <button class="menu-open" type="button" aria-expanded="false" aria-controls="menu-scherm" aria-label="Menu openen"><span class="menu-streep" aria-hidden="true"></span>Menu</button>
  </div>
</header>
<div class="menu-scherm" id="menu-scherm" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="menu-scherm-kop">
    <a class="merk" href="{rel("/", base)}" aria-label="ParfumPicker, naar de homepage"><img src="{logo}" width="40" height="40" alt=""><span>ParfumPicker</span></a>
    <button class="menu-dicht" type="button" aria-label="Menu sluiten">Sluiten <span aria-hidden="true" class="kruis"></span></button>
  </div>
  <nav class="menu-groot" aria-label="Hoofdmenu">
    {groot}
  </nav>
  <a class="knop knop-groot" href="{rel("/#vak", base)}" data-start>Start de keuzehulp</a>
  <a class="menu-uitgelicht" href="{rel("/lijstjes/", base)}">{foto_html("cadeau-doos-touw", "96px", base, "menu-foto")}<span>Cadeau-ideeën voor de feestdagen<small>Lijstjes met wat er nu te koop is</small></span></a>
</div>'''

def footer_html(base):
    logo = rel("/assets/img/logo/logo-icoon-donker.svg", base)
    return f'''<footer class="voet">
  <div class="breed voet-in">
    <div class="voet-merk">
      <a class="merk merk-licht" href="{rel("/", base)}" aria-label="ParfumPicker, naar de homepage"><img src="{logo}" width="47" height="47" alt=""><span>ParfumPicker</span></a>
      <p>Gratis parfumadvies, zonder account. Koop je via onze links, dan krijgen we een klein bedrag van de winkel. Dat verandert niets aan ons advies.</p>
    </div>
    <nav class="voet-kolom" aria-labelledby="voet-vinden">
      <h2 id="voet-vinden">Een parfum vinden</h2>
      <a href="{rel("/#vak", base)}" data-start>Start de keuzehulp</a>
      <a href="{rel("/voor-haar/", base)}">Voor haar</a>
      <a href="{rel("/voor-hem/", base)}">Voor hem</a>
      <a href="{rel("/lijstjes/", base)}">Lijstjes</a>
      <a href="{rel("/cadeau-inspiratie/", base)}">Gidsen</a>
    </nav>
    <nav class="voet-kolom" aria-labelledby="voet-pp">
      <h2 id="voet-pp">Over ParfumPicker</h2>
      <a href="{rel("/hoe-het-werkt/", base)}">Zo werkt het</a>
      <a href="{rel("/hoe-het-werkt/#zo-rekenen-we", base)}">Hoe wij rekenen en verdienen</a>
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

def base_page(title, description, content, path="/", noindex=False, active_nav="", extra_head="", scripts=(), ld=()):
    base = depth_base(path)
    canonical = SITE_URL + path
    robots = '<meta name="robots" content="noindex,follow">' if noindex else ""
    v = ASSET_VERSION
    fonts = "".join(
        f'<link rel="preload" href="{rel("/assets/fonts/" + n, base)}" as="font" type="font/woff2" crossorigin>\n'
        for n in ("PlusJakartaSans-var.woff2", "InstrumentSerif-Regular.woff2"))
    js = "".join(f'<script src="{rel("/assets/js/" + n, base)}?v={v}" defer></script>\n' for n in (*scripts, "main.js"))
    ld_html = "".join(ld_script(o) + "\n" for o in ld)
    return f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<link rel="canonical" href="{canonical}">
{robots}
<link rel="icon" href="{rel("/assets/img/logo/favicon.ico", base)}" sizes="48x48">
<link rel="icon" href="{rel("/assets/img/logo/favicon.svg", base)}" type="image/svg+xml">
<link rel="apple-touch-icon" href="{rel("/assets/img/logo/apple-touch-icon.png", base)}">
<link rel="manifest" href="{rel("/assets/img/logo/site.webmanifest", base)}">
{fonts}<link rel="stylesheet" href="{rel("/assets/css/style.css", base)}?v={v}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canonical}">
<meta property="og:site_name" content="ParfumPicker">
<meta property="og:locale" content="nl_NL">
<meta property="og:image" content="{DEEL_BEELD}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{DEEL_BEELD}">
{TELLER_TAG}
{extra_head}
{ld_html}</head>
<body>
<a class="overslaan" href="#inhoud">Naar de inhoud</a>
{SPRITE}
{header_html(base, active_nav)}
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
# accordMap, kloonmerken, top10 }, dezelfde vorm als tools/maak-voorbeelden.js aan de engine geeft (explain gebruikt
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
               "top10": {"ids": TOP10_IDS, "ids_dames": TOP10_DAMES}}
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

def write_verhalen():
    import hashlib
    teksten = {pid: v for pid, v in VERHALEN.items() if koop_info(pid)}
    tekst = json.dumps(teksten, ensure_ascii=False, separators=(",", ":")) + chr(10)
    map_ = os.path.join(DIST, "assets", "data")
    os.makedirs(map_, exist_ok=True)
    with open(os.path.join(map_, "verhalen.json"), "w", encoding="utf-8", newline="") as f:
        f.write(tekst)
    return hashlib.sha1(tekst.encode("utf-8")).hexdigest()[:10]

VERHALEN_VERSIE = write_verhalen()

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
              {wz_ico("chevron-right", "wz-chevron")}
            </button></li>'''
    return f'''<section class="vak vak-start wz-vak" id="vak" aria-labelledby="vak-kop" data-stap="1">
  {iconen.sprite(WZ_ICONEN)}
  <figure class="vak-foto">
    {foto_html("cadeau-zonlicht", "100vw", "{BASE}", eager=True)}
  </figure>
  <div class="wz-in">
    <div class="wz-omslag">
      <h1 id="vak-kop" class="wz-kop"><span>Vind in</span> <em>één minuut</em> <span>het perfecte</span> <span>parfum.</span></h1>
      <p class="wz-lede">Zes korte vragen, voor een cadeau of voor jezelf. Daarna weet je welke geur wij zouden kopen, en waarom.</p>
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
          <p class="wz-hint" id="wz-hint2">Zoek op naam of merk, dan zoeken we geuren die erop lijken. Je mag er twee kiezen.</p>
          <ul class="wz-gekozen-lijst" role="list" data-wz-gekozen></ul>
          <div class="wz-zoek-blok">
            <div class="wz-zoek">
              <label class="vh" for="wz-zoekveld">Zoek een parfum op naam of merk</label>
              {wz_ico("search", "wz-zoek-loep")}
              <input class="wz-veld wz-zoek-veld" id="wz-zoekveld" type="search" placeholder="Bijvoorbeeld Dior Homme Intense" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="wz-lijst" aria-describedby="wz-hint2">
              <ul class="wz-lijst" id="wz-lijst" role="listbox" aria-label="Gevonden parfums" hidden></ul>
            </div>
            <p class="wz-zoek-status" aria-live="polite"></p>
            <p class="wz-label" id="wz-bekend-label">Of kies een bekende naam</p>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="haar" hidden>{wz_chips(BEKEND_HAAR)}</ul>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="hem" hidden>{wz_chips(BEKEND_HEM)}</ul>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="zelf" hidden>{wz_chips(BEKEND_HEM[:5] + BEKEND_HAAR[:5])}</ul>
          </div>
          <div class="wz-weet-rij">{weet("geur")}</div>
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

    # Cadeau-ideeën: de lijstjes, elk met een eigen foto.
    kaarten = "\n".join(lijstje_kaart_html(l, base) for l in lijstjes.LIJSTJES)
    cadeaus = f'''<section class="cadeaus" id="lijstjes" aria-labelledby="cadeaus-kop">
  <div class="breed cadeaus-kop">
    <div class="cadeaus-tekst">
      <h2 id="cadeaus-kop">Cadeau-ideeën voor de feestdagen</h2>
      <p class="lede">Lijstjes met wat er nu te koop is, voor onder de boom.</p>
      <a class="lees-link lees-link-licht" href="{rel("/lijstjes/", base)}">Alle lijstjes {icon("arrow")}</a>
    </div>
    <figure class="cadeaus-foto">{foto_html("avond-kaarsen", "(min-width: 900px) 56vw, 100vw", base)}</figure>
  </div>
  <ul class="breed lijstjes" role="list">
{kaarten}
  </ul>
</section>'''

    # Gidsen: één uitgelichte gids groot, vier andere met foto.
    arts = list(artikelen.ARTIKELEN)
    eerste = next((a for a in arts if a.get("uitgelicht")), arts[0])
    rest = [a for a in arts if a is not eerste][:4]
    uitgelicht = f'''<article class="uitgelicht">
    <figure class="uitgelicht-foto">{foto_html(eerste["foto"], "100vw", base)}</figure>
    <div class="breed uitgelicht-in">
      <div class="uitgelicht-blad">
        <p class="rubriek">Uitgelicht</p>
        <h3><a href="{rel("/cadeau-inspiratie/" + eerste["slug"] + "/", base)}">{esc(eerste["title"])}</a></h3>
        <p>{esc(eerste["excerpt"])}</p>
        <p class="leestijd">{eerste["minuten"]} minuten lezen</p>
      </div>
    </div>
  </article>''' if eerste.get("foto") else ""
    kleine = "\n".join(
        f'''    <li><a class="artikel" href="{rel("/cadeau-inspiratie/" + a["slug"] + "/", base)}">
      <span class="artikel-foto">{foto_html(a["foto"], "(min-width: 900px) 25vw, 40vw", base)}</span>
      <span class="artikel-tekst"><span class="artikel-titel">{esc(a["title"])}</span><span class="leestijd">{a["minuten"]} minuten lezen</span></span>
    </a></li>''' for a in rest)
    lezen = f'''<section class="lezen" id="artikelen" aria-labelledby="lezen-kop">
  <div class="breed sectie-kop lezen-kop">
    <h2 id="lezen-kop">Gidsen over parfum kiezen en geven</h2>
    <a class="lees-link" href="{rel("/cadeau-inspiratie/", base)}">Alle gidsen {icon("arrow")}</a>
  </div>
  {uitgelicht}
  <ul class="breed artikelen" role="list">
{kleine}
  </ul>
</section>'''

    # Bekende namen: voor haar en voor hem, alleen wat te koop is.
    def bekend_paneel(sleutel, ids, alles_href, alles_tekst):
        kaarten_ = [fles_kaart_html(BY_ID[i], base) for i in ids if i in BY_ID and koop_info(i)][:7]
        kaarten_.append(f'<li><a class="fles fles-meer" href="{alles_href}"><span class="fles-meer-tekst">{alles_tekst}</span>{icon("arrow")}</a></li>')
        verborgen = "" if sleutel == "haar" else " hidden"
        return f'''  <div class="breed" role="tabpanel" id="paneel-{sleutel}" aria-labelledby="tab-{sleutel}"{verborgen}>
    <ul class="flessen" role="list">
{chr(10).join(kaarten_)}
    </ul>
  </div>'''
    bekend = f'''<section class="bekend" id="bekend" aria-labelledby="bekend-kop">
  <div class="breed sectie-kop bekend-kop">
    <div>
      <h2 id="bekend-kop">Bekende namen, met wat ze nu kosten</h2>
      <p class="lede">Geuren die je vast weleens bent tegengekomen.</p>
    </div>
    <div class="wissel" role="tablist" aria-label="Bekende namen voor haar of voor hem">
      <button type="button" role="tab" id="tab-haar" aria-controls="paneel-haar" aria-selected="true">Voor haar</button>
      <button type="button" role="tab" id="tab-hem" aria-controls="paneel-hem" aria-selected="false" tabindex="-1">Voor hem</button>
    </div>
  </div>
{bekend_paneel("haar", TOP10_DAMES, rel("/voor-haar/", base), f"Alle {len(voor_lijst('haar'))} geuren voor haar")}
{bekend_paneel("hem", TOP10_IDS, rel("/voor-hem/", base), f"Alle {len(voor_lijst('hem'))} geuren voor hem")}
</section>'''

    content = "\n\n".join((vak, uitleg_html(base), cadeaus, lezen, bekend))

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
        <p class="lede">Twintig seconden: zes korte vragen, en je ziet welke geur we zouden nemen.</p>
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

def lijstje_kaart_html(l, base):
    vanaf = min(m["prijs"] for _, m in l["parfums"]) if l["parfums"] else None
    foto = f'<span class="lijstje-foto">{foto_html(l["foto"], "(min-width: 900px) 24vw, 70vw", base)}</span>' if l.get("foto") else '<span class="lijstje-foto lijstje-foto--leeg"></span>'
    prijs = f'<span class="lijstje-prijs">vanaf {euro(vanaf)}</span>' if vanaf is not None else ""
    return f'''    <li><a class="lijstje" href="{rel("/lijstjes/" + l["slug"] + "/", base)}">
      {foto}
      <span class="lijstje-titel">{esc(l["title"])}</span>
      <span class="lijstje-kort">{esc(l["kort"])}</span>
      {prijs}
    </a></li>'''

print("componenten geladen")

build_homepage()
print("homepage geschreven")

# De geurrichting zoals de keuzehulp hem noemt (familie_hoofd in de data heet Amber en Houtachtig).
RICHTING_WOORD = {"Bloemig": "Bloemig", "Amber": "Warm", "Fris": "Fris", "Houtachtig": "Houtig"}
# Noten zoals we ze laten zien: de data volgt de winkels, op de site volgen we docs/woordenlijst.md.
# De uitslag krijgt deze lijst mee via PP_CONFIG (nootWoord), zodat er maar één lijst is.
NOOT_WOORD = {"musk": "muskus", "witte musk": "witte muskus", "tonka": "tonkaboon", "ambroxan": "ambergrijsgeur", "ambrox": "ambergrijsgeur",
              "houtachtig": "hout", "houtachtige noten": "hout", "aquatische noten": "zeelucht", "opoponax": "zoete hars",
              "daisy-accord": "madeliefje", "zilte accord": "zout", "kaviaar-accord": "kaviaar", "fruitig accord": "fruit",
              "mineraal accord": "steen", "houtaccoorden": "hout"}

def noot_tekst(n):
    n = n.strip().lower()
    return NOOT_WOORD.get(n, n)

# ---------- /uitslag/: de uitslag ----------
COMMISSIE = "Koop je via deze knop, dan krijgen wij een klein bedrag van de winkel. Jij betaalt hetzelfde en ons advies verandert er niet door."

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
        "commissie": COMMISSIE,
        "nootWoord": NOOT_WOORD,
        "idAlias": ID_ALIAS,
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
    write_page(path, base_page("Je uitslag | ParfumPicker.nl", "Het parfum dat we zouden nemen, waarom het past en wat het kost.", content, path, noindex=True, extra_head=extra_head, scripts=("tekst.js", "meet.js", "adres.js", "fles.js", "maat.js", "uitslag.js")))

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

def parfum_kaart_html(p, base, plek, blok="lijst", event="kaart-overzicht", klein=False, lui=True, attrs="", kop="h3"):
    """Het parfumkaartje. Foto en naam gaan naar de parfumpagina; de knop gaat via AWIN naar de winkel, met de plek als clickref.
    - plek: de plek voor de clickref en de meting koopknop (bijvoorbeeld voor-haar).
    - blok en event: de meting bij een klik op foto of naam (kaart-overzicht, blok situatie, richting, bekend of lijst).
    - klein: alleen foto, merk, naam en prijs (de drie voorbeelden bij een situatie of richting), zonder geurregel en knop.
    - attrs: extra attributen op het <li> (de data-velden voor filteren en sorteren).
    - Niet te koop: geen knop, grijs 'Nu niet te koop'. Geen foto: het flesje met de naam dat main.js tekent.
    - Een geur met geslacht unisex krijgt een klein label 'Voor haar en hem'.
    Is het kaartje smaller dan 180 px, dan wordt de knop 'Naar de winkel' (container query in overzicht.css)."""
    k = koop_info(p["id"])
    href = rel("/parfums/" + p["id"] + "/", base)
    naam = kaart_naam(p)
    meet = f' data-umami-event="{event}" data-umami-event-blok="{blok}"' if event else ""
    label = '<p class="pk-label">Voor haar en hem</p>' if p.get("geslacht") == "unisex" else ""
    if k:
        prijs = (f'<p class="pk-prijs">{"Vanaf " if k["aantal"] > 1 else ""}{euro(k["maat"]["prijs"])}</p>' if klein
                 else f'<p class="pk-prijs">{prijs_regel(k)}</p>')
    else:
        prijs = '<p class="pk-prijs pk-prijs--geen">Nu niet te koop</p>'
    kort = "" if klein else f'<p class="pk-kort">{esc(kort_regel(p))}</p>'
    knop = ""
    if k and not klein:
        winkel = esc(k["winkel"] or "de winkel")
        knop = (f'<a class="knop pk-knop" href="{esc(winkel_link(k["maat"]["url"], plek))}" target="_blank" rel="sponsored nofollow noopener" '
                f'data-umami-event="koopknop" data-umami-event-plek="{plek}">'
                f'<span class="pk-knop-lang">Bekijk bij {winkel}</span><span class="pk-knop-kort">Naar de winkel</span>'
                f'<span class="vh">: {esc(naam)} van {esc(p["merk"])}</span></a>')
    klasse = "pk pk--klein" if klein else "pk"
    return (f'<li class="pk-li"{attrs}><article class="{klasse}">'
            f'<a class="pk-foto" href="{href}" tabindex="-1" aria-hidden="true"{meet}>{pack_html(p, lui)}</a>{label}'
            f'<div class="pk-tekst"><p class="pk-merk">{esc(p["merk"])}</p>'
            f'<{kop} class="pk-naam"><a href="{href}"{meet}>{esc(naam)}</a></{kop}>{kort}{prijs}</div>{knop}</article></li>')

# ---------- Voor haar en Voor hem ----------
# Zie docs/plan-indeling.md, hoofdstuk "Voor haar en Voor hem". Van boven naar beneden: de belofte met de knop naar de keuzehulp,
# drie ideeën per situatie, de geurrichtingen, bekende namen, lijstjes en gidsen, alle geuren (zoeken, filters, volgorde:
# src/assets/js/overzicht.js) en de vragen. Zonder JavaScript staan alle kaartjes er, bekende namen eerst.
GIDS_PAD = "/cadeau-inspiratie/"          # de gidsen; wordt /gidsen/ als die verhuizing er is
RICHTING_VAN = {"Fris": "fris", "Bloemig": "bloemig", "Amber": "warm", "Houtachtig": "houtig"}
RICHTING_LABEL = {"fris": "Fris", "bloemig": "Bloemig", "warm": "Warm", "houtig": "Houtig"}
RICHTING_BIJV = {"fris": "frisse", "bloemig": "bloemige", "warm": "warme", "houtig": "houtige"}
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
        "zoek_voorbeeld": "Bijvoorbeeld Libre of Lancôme",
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
        "zoek_voorbeeld": "Bijvoorbeeld Sauvage of Hugo Boss",
        "situaties": [
            ("vader", "Je vader", "Voor je vader",
             "Draagt hij al jaren hetzelfde? Zoek dan iets wat daarop lijkt, maar net anders. Weet je het niet, begin dan bij iets fris of houtig voor elke dag.",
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
    Hooguit één per merk, liever een andere familie_sub. Wat al in een eerder blok op de pagina staat, komt alleen als er niets anders is.
    Vaste ids (inhoud/situaties.md) gaan voor, als ze te koop zijn en bij de pagina horen."""
    bekend = {pid: i for i, pid in enumerate(BEKENDE_NAMEN[wie])}
    ids_lijst = {p["id"] for p in voor_lijst(wie)}
    gekozen = [BY_ID[i] for i in vast if i in ids_lijst][:aantal]
    volgorde = sorted(kandidaten, key=lambda p: (bekend.get(p["id"], 10_000), koop_info(p["id"])["maat"]["prijs"], p["id"]))
    for strengheid in (3, 2, 1, 0):
        for p in volgorde:
            if len(gekozen) >= aantal:
                break
            if p in gekozen:
                continue
            if strengheid >= 1 and any(q["merk"] == p["merk"] for q in gekozen):
                continue
            if strengheid >= 2 and any(q.get("familie_sub") == p.get("familie_sub") for q in gekozen):
                continue
            if strengheid >= 3 and p["id"] in al_getoond:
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
    getoond = set()

    # 1. Kop met de belofte
    kop = f'''<section class="ov-kop" aria-labelledby="ov-titel">
  <div class="breed ov-kop-in">
    <figure class="ov-kop-foto">{foto_html(cfg["foto"], "(min-width: 900px) 46vw, 100vw", base, eager=True, alt="")}</figure>
    <div class="ov-kop-tekst">
      <h1 id="ov-titel">Een parfum voor <em>{wie}</em></h1>
      <p class="lede">Vertel ons wat je van {wie} weet, dan zeggen wij welke geur we zouden nemen. Je kunt ook zelf kijken: hieronder staan ideeën per situatie en alle {n} geuren die je nu kunt bestellen.</p>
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
                    else [(f"Bekijk geuren tot € {budget_grens}", _filter_href(base, path, f"budget={60 if budget_grens <= 60 else budget_grens}"), "filter")])
    situaties.append((f"budget", f"Tot € {budget_grens}", f"Tot € {budget_grens}",
                      "Een goede geur hoeft niet duur te zijn. Kijk wel naar de maat: voor dit bedrag is het soms een fles van 30 ml.",
                      budget_links, "budget=60"))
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
        in_richting = [p for p in lijst if RICHTING_VAN.get(p["familie_hoofd"]) == r]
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

    # 4. Bekende namen
    bekend_p = [BY_ID[i] for i in BEKENDE_NAMEN[wie] if i in {p["id"] for p in lijst}][:10]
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
    <p class="ov-vergoeding">Koop je via een knop naar de winkel, dan krijgen wij een klein bedrag. Jij betaalt hetzelfde, en de volgorde verandert er niet door.</p>
  </div>
</section>''' if len(bekend_p) >= 4 else ""

    # 5. Lijstjes en gidsen erbij
    soort = "dames" if wie == "haar" else "heren"
    bij_lijstjes = sorted((l for l in lijstjes.LIJSTJES if l.get("geslacht", "") in (soort, "")), key=lambda l: (l.get("geslacht", "") != soort,))[:3]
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

    # 6. Alle geuren: kaartjes met data-velden voor overzicht.js. Zonder JavaScript: alles zichtbaar, bekende namen eerst.
    volgorde = sorted(lijst, key=lambda p: (bekend_rang.get(p["id"], 10_000), sorteersleutel(kaart_naam(p)), p["id"]))
    kaarten = []
    for i, p in enumerate(volgorde):
        seizoenen = sorted({SEIZOEN_GROEP[s] for s in p.get("seizoen", []) if s in SEIZOEN_GROEP})
        attrs = (f' data-richting="{RICHTING_VAN.get(p["familie_hoofd"], "")}" data-prijs="{prijs[p["id"]]:.2f}"'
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
        ("richting", "Geurrichting", "checkbox", [(r, RICHTING_LABEL[r], telling(lambda p, r=r: RICHTING_VAN.get(p["familie_hoofd"]) == r)) for r in ("fris", "bloemig", "warm", "houtig")]),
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
    volgordes = [("bekend", "Bekende namen eerst"), ("prijs", "Prijs, laag naar hoog"), ("prijs-af", "Prijs, hoog naar laag"), ("naam", "Naam, A tot Z")]
    alle_html = f'''<section class="ov-alle" id="alle" aria-labelledby="ov-alle-kop" data-overzicht="{wie}">
  <div class="breed">
    <div class="ov-sectie-kop">
      <h2 id="ov-alle-kop" tabindex="-1">Alle {n} geuren voor <em>{wie}</em></h2>
      <p class="lede">Allemaal nu te bestellen bij {esc(winkel)}. Zoek op naam of merk, of maak de lijst kleiner met de filters.</p>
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
    <p class="ov-vergoeding">Koop je via een knop naar de winkel, dan krijgen wij een klein bedrag. Jij betaalt hetzelfde, en de volgorde verandert er niet door.</p>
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
         "Bovenaan staan bekende namen: geuren die je in bijna elke parfumerie ziet. Dat lijstje houden we zelf bij, het zijn geen verkoopcijfers. Je kunt ook op prijs sorteren. Wat wij aan een parfum verdienen, telt nergens mee."),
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

def _eerste_zin(tekst, max_len=160):
    m = re.match(r".*?[.!?](?=\s|$)", tekst, re.S)
    zin = (m.group(0) if m else tekst).strip()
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
    # Topnoten, hartnoten en basisnoten, in de woorden van docs/woordenlijst.md: wat je eerst ruikt, daarna en aan het eind.
    rijen = [(label, p.get(key) or []) for label, key in (("Eerst", "noten_top"), ("Daarna", "noten_hart"), ("Aan het eind", "noten_basis"))]
    rijen = [(l, n) for l, n in rijen if n]
    if not rijen:
        return ""
    dl = "".join(f"<dt>{l}</dt><dd>{esc(', '.join(dict.fromkeys(noot_tekst(x) for x in n)))}</dd>" for l, n in rijen)
    return f'<section class="keus-deel keus-noten" aria-labelledby="{kop_id}"><h2 id="{kop_id}">Noten</h2><dl class="noten">{dl}</dl></section>'

def koopblok_html(p, base):
    """Maten om uit te kiezen, prijs, koopknop, levertijd, prijsdatum en één regel over de commissie. Zonder prijs: een rustige regel."""
    k = koop_info(p["id"])
    if not k:
        winkel = esc(_AANBOD.get("winkel", "") or "de winkel")
        verder = " Hieronder staan geuren die erop lijken en die je wel kunt bestellen." if VERGELIJKBAAR.get(p["id"]) else ""
        return f'<div class="koop keus-koop"><p class="koop-geen">Nu niet te koop bij {winkel}, de winkel waar wij mee werken.{verder}</p></div>'
    maten = koop_maten(p["id"])
    gekozen = k["maat"]
    radios = ""
    if len(maten) > 1:
        radios = ('<fieldset class="maten"><legend>Kies een maat</legend><div class="maten-rij">' + "".join(
            f'<label class="maat"><input type="radio" name="maat" value="{m["ml"]}" data-ml="{m["ml"]}" data-prijs="{euro(m["prijs"])}" data-url="{esc(winkel_link(m["url"], "parfum"))}"'
            f'{" checked" if m["ml"] == gekozen["ml"] else ""}><span><b>{m["ml"]} ml</b><em>{euro(m["prijs"])}</em></span></label>' for m in maten)
            + '</div></fieldset>')
    lever = f'Levertijd {esc(k["levertijd"])}. ' if k.get("levertijd") else ""
    return (f'<div class="koop keus-koop" data-koop>{radios}'
            f'<div class="koop-rij"><p class="prijs" aria-live="polite">{euro(gekozen["prijs"])} <small>{gekozen["ml"]} ml</small></p>'
            f'<a class="knop knop-groot" data-maat-knop data-umami-event="koopknop" data-umami-event-plek="parfum" href="{esc(winkel_link(gekozen["url"], "parfum"))}" target="_blank" rel="sponsored nofollow noopener">Bekijk bij {esc(k["winkel"])} {icon("arrow")}</a></div>'
            f'<p class="koop-klein">{lever}Prijs van {datum_nl(k["datum"])}.</p>'
            f'<p class="koop-klein">{COMMISSIE} <a class="tekstlink-klein" href="{rel("/hoe-het-werkt/#zo-rekenen-we", base)}">Hoe wij rekenen en verdienen</a></p></div>')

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

def build_perfume_page(p):
    path = f'/parfums/{p["id"]}/'
    base = depth_base(path)
    naam = naam_kort(p)
    v = VERHALEN.get(p["id"])
    k = koop_info(p["id"])

    # Zo ruikt het, Past bij, Handig om te weten (alleen met verhaal). Zonder verhaal: familie en seizoen, rustig.
    if v:
        geur = f'<section class="keus-deel keus-geur" aria-labelledby="geur-kop"><h2 id="geur-kop">Zo ruikt het</h2><p>{esc(v["z"])}</p></section>'
        past = f'<section class="keus-deel keus-waarom" aria-labelledby="past-kop"><h2 id="past-kop">Past bij</h2><p class="past-bij">{esc(v["p"])}</p></section>' if v["p"] else ""
        weten = f'<aside class="keus-deel keus-weten" aria-labelledby="weten-kop"><h2 id="weten-kop">Handig om te weten</h2><p>{esc(v["g"])}</p></aside>' if v["g"] else ""
    else:
        bijv = FAMILIE_BIJV.get(p.get("familie_hoofd"))
        sub = (p.get("familie_sub") or "").lower()
        zinnen = []
        if bijv:
            hart = list(dict.fromkeys(noot_tekst(n) for n in (p.get("noten_hart") or [])))[:2]
            zinnen.append(f'Een {bijv} geur' + (f' met {esc(_opsomming(hart))}' if hart else "") + ".")
        seizoenen = p.get("seizoen") or []
        if len(seizoenen) >= 3:
            zinnen.append("Je kunt het in elk seizoen dragen.")
        elif seizoenen:
            zinnen.append(f'Op zijn best in de {esc(_opsomming(seizoenen))}.')
        geur = f'<section class="keus-deel keus-geur keus-geur--stil" aria-labelledby="geur-kop"><h2 id="geur-kop">De geur in het kort</h2><p>{" ".join(zinnen)}</p></section>' if zinnen else ""
        past = weten = ""

    match_href = rel("/", base) + "?geur=" + p["id"] + "&stap=2#vak"
    drager = {"dames": "ze", "heren": "hij"}.get(p["geslacht"], "iemand")
    match = (f'<p class="pf-match">Draagt {drager} {esc(naam)} al? Dan zoekt de keuzehulp geuren die erop lijken. '
             f'<a class="tekstlink-klein" href="{match_href}" data-start>Start de keuzehulp met {esc(naam)}</a></p>')

    lang = " keus-naam--lang" if len(naam) > 24 else " keus-naam--midden" if len(naam) > 14 else ""
    boven = f"""<section class="breed pf uk" aria-labelledby="pf-naam">
  <div class="keus">
    <div class="keus-links">
      <figure class="keus-foto">{pack_html(p, lui=False)}</figure>
      {noten_html(p)}
    </div>
    <div class="keus-rechts">
      <h1 id="pf-naam" class="keus-naam{lang}">{esc(naam)}</h1>
      <p class="keus-merk">{esc(p["merk"])}, {esc(CONC_VOLUIT.get(p["concentratie"], p["concentratie"]))}</p>
      {geur}{past}{koopblok_html(p, base)}{weten}{match}
    </div>
  </div>
</section>"""

    # Vergelijkbare geuren: de 4 meest gelijkende die te koop zijn (data/vergelijkbaar.json).
    kaarten = "".join(fles_kaart_html(BY_ID[i], base, event="vergelijkbaar") for i in VERGELIJKBAAR.get(p["id"], []) if i in BY_ID)
    vergelijkbaar = (f'<section class="rij-sectie rij-sectie--linnen" aria-labelledby="vergelijk-kop"><div class="breed"><div class="sectie-kop"><h2 id="vergelijk-kop">Geuren die op {esc(naam)} lijken</h2></div>'
                     f'<ul class="flessen" role="list">{kaarten}</ul></div></section>') if kaarten else ""

    # De feitentabel is klein en staat onderaan.
    geslacht = {"heren": "Heren", "dames": "Dames", "unisex": "Unisex"}.get(p["geslacht"], p["geslacht"].capitalize())
    feiten = [("Merk", p["merk"]), ("Jaar", p["jaar"]), ("Concentratie", CONC_VOLUIT.get(p["concentratie"], p["concentratie"]).capitalize()),
              ("Geurrichting", RICHTING_WOORD.get(p["familie_hoofd"], p["familie_hoofd"])), ("Voor", geslacht)]
    tabel = "".join(f"<div><dt>{k_}</dt><dd>{esc(w)}</dd></div>" for k_, w in feiten)
    feiten_html = f'<section class="breed pf-feiten" aria-label="Kenmerken"><dl>{tabel}</dl></section>'

    content = f"""{boven}
{vergelijkbaar}
{feiten_html}
{slot_html(base, "Laat de keuzehulp meedenken", "Vertel wat je weet over de persoon voor wie je zoekt. Daarna zie je welke geur we zouden nemen, en waarom.")}
"""
    if v:
        title = parfum_titel(p, bool(k))
        desc = f'{_eerste_zin(v["z"])} {naam} van {p["merk"]}, met noten, maten en prijs.'
        extra = ""
    else:
        title = parfum_titel(p, bool(k))
        desc = f'{naam} van {p["merk"]}: noten, geurrichting en geuren die erop lijken.'
        extra = '<meta name="robots" content="noindex">'
    ld = [x for x in (product_ld(p, naam, desc, path), parfum_kruimel(p, naam, path)) if x]
    write_page(path, base_page(title=title, description=desc, content=content, path=path, extra_head=extra, scripts=("maat.js",), ld=ld))

# ---------- subpagina's ----------
def pagina_kop(titel, lead="", boven="", foto=""):
    """De kop van een inhoudspagina. Met een foto staat die rechts naast de tekst."""
    lead_html = f'<p class="lede">{lead}</p>' if lead else ""
    foto_html_ = f'<figure class="pagina-kop-foto">{foto}</figure>' if foto else ""
    klasse = " pagina-kop-in--foto" if foto else ""
    return f'''<section class="pagina-kop">
  <div class="breed pagina-kop-in{klasse}"><div class="pagina-kop-tekst">{boven}<h1>{titel}</h1>{lead_html}</div>{foto_html_}</div>
</section>'''

def slot_html(base, titel, tekst=""):
    tekst_html = f'<p class="lede">{tekst}</p>' if tekst else ""
    return f'''<section class="slot">
  <div class="breed slot-binnen">
    <h2>{titel}</h2>{tekst_html}
    <a href="{rel("/#vak", base)}" class="knop knop-groot" data-start>Start de keuzehulp {icon('arrow')}</a>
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
{pagina_kop("Zo vinden we een parfum dat past", "Jij vertelt wat je weet over de persoon voor wie je zoekt. Wij zoeken de geur die erbij past, en zeggen erbij waarom.", foto=foto_html("cadeau-zonlicht", "(min-width: 900px) 40vw, 100vw", base, eager=True))}
<section class="breed stappen" aria-label="In drie stappen">
  <ol class="stappen-lijst" role="list">
{stap_html}
  </ol>
</section>
<section class="diep" aria-labelledby="diep-kop">
  <div class="breed">
    <p class="rubriek">Voor wie het precies wil weten</p>
    <h2 id="diep-kop" class="diep-titel">De berekening en hoe we verdienen</h2>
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
      <p>ParfumPicker is gratis en dat blijft zo. Bij veel parfums staat een knop naar de winkel. Koop je iets nadat je op zo'n knop hebt geklikt, dan krijgen wij een kleine vergoeding van die winkel. Jij betaalt daardoor niets extra.</p>
      <ul>
        <li>De punten komen alleen uit jouw antwoorden. Wat wij ergens aan verdienen telt niet mee. Die bedragen staan niet eens in onze gegevens.</li>
        <li>Aan parfums zonder prijs verdienen we niets.</li>
        <li>Prijzen veranderen. Waar we een prijs tonen, staat de datum erbij. De prijs in de winkel zelf is altijd de juiste.</li>
      </ul>
    </div>
  </div>
</section>
{slot_html(base, "Klaar om het te proberen?", "Zes korte vragen, daarna weet je welke geur past.")}
'''
    html_out = base_page("Zo werkt het | ParfumPicker.nl", "Zo werkt de keuzehulp van ParfumPicker: je vertelt wat je weet, wij zoeken de geur die past. Gratis en zonder account. Je leest ook hoe we rekenen en hoe we geld verdienen.", content, path, active_nav="zo-werkt-het",
                          ld=[breadcrumb_ld(("Zo werkt het", path))])
    write_page(path, html_out)

def build_privacy():
    path = "/privacy/"
    base = depth_base(path)
    if TELLER_AAN:
        teller_blok = """  <h2>Geen cookies, wel een teller</h2>
  <p>ParfumPicker plaatst geen cookies en je hebt geen account nodig. Wel tellen we anoniem wat er op de site gebeurt, met Umami. Dat werkt zonder cookies en zonder dat je herkend wordt: we weten niet wie je bent en ook niet of je eerder langskwam.</p>
  <p>We tellen hoeveel mensen een pagina bekijken en waar ze op klikken. Bijvoorbeeld hoeveel mensen de keuzehulp beginnen, bij welke vraag ze doorgaan, of ze op een koopknop of een kaartje klikken, of ze de uitlegvideo starten en of ze de link van hun uitslag kopiëren. Ook welke knoppen, filters en vragen gebruikt worden, zonder wat je intikt. Het blijft bij tellen: er hoort geen naam, geen e-mailadres en geen profiel van jou bij. Van je antwoorden tellen we alleen voor wie je zoekt en welk budget je koos, de rest niet. IP-adressen bewaren we niet. De cijfers delen we met niemand.</p>"""
        antw_zin = "Op voor wie je zoekt en je budget na (zie hierboven) ontvangen we je antwoorden niet en slaan we ze niet op."
    else:
        antw_zin = "We ontvangen je antwoorden niet en slaan ze niet op."
        teller_blok = """  <h2>Geen cookies, geen teller</h2>
  <p>ParfumPicker plaatst geen cookies en je hebt geen account nodig. We tellen op dit moment ook geen bezoekers. Komt er later een teller, dan werken we deze pagina bij.</p>"""
    content = f'''
{pagina_kop("Privacy", "Kort en duidelijk: wat we wel en niet van je weten.")}
<div class="breed"><div class="leestekst leestekst--recht">
{teller_blok}
  <h2>Je antwoorden</h2>
  <p>De keuzehulp rekent in je eigen browser. {antw_zin} Ze staan wel in het adres van de pagina, zodat de terugknop werkt en je de uitslag kunt bewaren. Deel je die link, dan ziet de ander ook wat je hebt ingevuld.</p>
  <h2>Lettertypes en foto's</h2>
  <p>De lettertypes en alle foto's op de site staan op onze eigen site. Daarvoor wordt niets bij een andere partij opgehaald.</p>
  <h2>Foto's van de parfumflessen</h2>
  <p>Alleen de productfoto's komen rechtstreeks van ICI Paris XL (iciparisxl.nl). Haalt je browser zo'n foto op, dan ziet de winkel je IP-adres, net als bij elk ander bezoek aan hun site. We geven niet door op welke pagina je was en ook niet wat je hebt ingevuld.</p>
  <h2>Klik je op een koopknop?</h2>
  <p>Dan ga je via AWIN naar ICI Paris XL. AWIN houdt bij dat je via ons kwam, zodat wij onze vergoeding krijgen. AWIN en ICI Paris XL zetten daarbij hun eigen cookies. Vanaf dat moment gelden hun privacyregels, niet de onze.</p>
  <p>In die link zit één ding van ons: op welke plek van onze site je klikte, bijvoorbeeld op je uitslag of op een parfumpagina. Zo zien wij welke plek werkt. Er staat niets over jou in.</p>
  <h2>Waar de site staat</h2>
  <p>De site draait op GitHub Pages. Een bezoek loopt dus langs GitHub, en dat kan IP-adressen vastleggen om de dienst te beveiligen. Ook het adres van de pagina, met je antwoorden erin, gaat dan mee, net als bij elke website. Wij gebruiken die gegevens niet.</p>
  <h2>Vragen</h2>
  <p>Stuur een bericht naar <a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a>. We gebruiken je e-mailadres alleen om je te antwoorden.</p>
  <p class="bijgewerkt">Bijgewerkt op 20 december 2026.</p>
</div></div>
{slot_html(base, "Op zoek naar een parfum?", "Zes korte vragen, daarna weet je welke geur past.")}
'''
    write_page(path, base_page("Privacy | ParfumPicker.nl", "Wat ParfumPicker wel en niet van je weet: geen cookies, geen account, en je antwoorden slaan we niet op.", content, path, ld=[breadcrumb_ld(("Privacy", path))]))

def build_404():
    """Eigen foutpagina in dezelfde stijl. GitHub Pages toont dit bestand op elk onbekend adres, op elke diepte.
    Daarom zet een klein script <base> op de root van de site (of op de map van het project bij github.io),
    zodat de relatieve links en bestanden van een gewone pagina kloppen."""
    base = ""
    content = f'''<section class="fout">
  <div class="breed fout-in">
    <div class="fout-tekst">
      <p class="rubriek">Pagina niet gevonden</p>
      <h1>Deze pagina bestaat niet</h1>
      <p class="lede">Misschien is hij verhuisd, of zat er een foutje in de link. Begin bij de keuzehulp, of kijk zelf rond bij de geuren voor haar of voor hem.</p>
      <p class="fout-knoppen"><a class="knop knop-groot" href="{rel("/#vak", base)}">Start de keuzehulp {icon("arrow")}</a><a class="lees-link" href="{rel("/voor-haar/", base)}">Parfum voor haar {icon("arrow")}</a><a class="lees-link" href="{rel("/voor-hem/", base)}">Parfum voor hem {icon("arrow")}</a><a class="lees-link" href="{rel("/lijstjes/", base)}">Kijk bij de lijstjes {icon("arrow")}</a></p>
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

def _md_secties(naam, base):
    """Leest inhoud/<naam> en splitst op koppen met ##. Geeft [(kop, html)]. Een regel <!-- ... --> blijft onzichtbaar."""
    bestand = "inhoud/" + naam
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
    kop = pagina_kop(esc(titel), lede, foto=foto_html("hand-glas", "(min-width: 900px) 40vw, 100vw", base, eager=True))
    content = f'''
{kop}
<div class="breed"><div class="leestekst leestekst--recht">{rest}</div></div>
{slot_html(base, "Probeer het zelf", "Zes korte vragen, daarna weet je welke geur past.")}
'''
    html_out = base_page("Over ons | ParfumPicker.nl", "Waarom ParfumPicker bestaat: gratis parfumadvies op basis van gegevens over ruim 750 parfums, in gewone woorden.", content, path, ld=[breadcrumb_ld(("Over ons", path))])
    write_page(path, html_out)

def build_faq():
    path = "/faq/"
    base = depth_base(path)
    items = "\n".join(f'  <details class="faq-item"><summary>{esc(q)}</summary><div class="faq-antwoord">{a}</div></details>' for q, a in _md_secties("faq.md", base))
    content = f'''
{pagina_kop("Veelgestelde vragen", "Kort antwoord op wat je misschien wilt weten.")}
<div class="breed"><div class="leestekst leestekst--recht faq-lijst">
{items}
</div></div>
{slot_html(base, "Nog iets anders?", 'Stuur een mailtje naar <a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a>, of probeer de keuzehulp.')}
'''
    html_out = base_page("Veelgestelde vragen | ParfumPicker.nl", "Antwoorden op vragen over ParfumPicker: wat het kost, hoe we aan een advies komen en waar de prijzen vandaan komen.", content, path, ld=[breadcrumb_ld(("Veelgestelde vragen", path))])
    write_page(path, html_out)

ARTICLES = artikelen.ARTIKELEN

def artikel_body(a, base):
    """Vult de verwijzingen in een artikel in: {{HOME}} en {{PARFUM:id}}."""
    def parfum(m):
        if m.group(1) not in BY_ID:
            raise SystemExit(f'artikel {a["slug"]} verwijst naar onbekend parfum {m.group(1)}')
        return rel(f"/parfums/{m.group(1)}/", base)
    return re.sub(r"\{\{PARFUM:([^}]+)\}\}", parfum, a["body"]).replace("{{HOME}}", rel("/", base))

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

def lijst_kaart_html(p, base):
    """Een parfum in een lijstje: grote productfoto, merk, naam, waarom hij erin staat en de prijs vanaf."""
    p = BY_ID.get(p["id"], p)  # lijstjes.py leest de ruwe gegevens, zonder productfoto
    k = koop_info(p["id"])
    wie = {"dames": "voor haar", "heren": "voor hem"}.get(p["geslacht"], "voor haar en hem")
    prijs = f'<span class="lk-prijs">{"vanaf " if k["aantal"] > 1 else ""}{euro(k["maat"]["prijs"])}</span>' if k else ""
    return f'''    <li><a class="lk" href="{rel("/parfums/" + p["id"] + "/", base)}"{meet_attr("kaart-lijstje")}>
      <span class="lk-foto">{pack_html(p)}</span>
      <span class="lk-tekst"><span class="fles-merk">{esc(p["merk"])} &middot; {wie}</span><span class="lk-naam">{esc(p["naam"])}</span><span class="lk-zin">{esc(past_bij_zin(p))}</span>{prijs}</span>
    </a></li>'''

def build_lijstjes():
    # Het overzicht
    path = "/lijstjes/"
    base = depth_base(path)
    kaarten = "\n".join(lijstje_kaart_html(l, base) for l in lijstjes.LIJSTJES)
    content = f'''
{pagina_kop("Lijstjes met parfums om uit te kiezen", "Rijtjes met wat er nu te koop is, met foto en prijs. Handig als je liever uit een paar kiest dan uit honderd.", foto=foto_html("cadeau-doos-touw", "(min-width: 900px) 40vw, 100vw", base, eager=True))}
<section class="breed lijstjes-over" aria-label="Alle lijstjes">
  <ul class="lijstjes lijstjes--licht lijstjes--raster" role="list">
{kaarten}
  </ul>
</section>
{slot_html(base, "Liever een geur op maat?", "Vertel wat je weet over de persoon voor wie je zoekt. Daarna zie je welke geur we zouden nemen, en waarom.")}
'''
    write_page(path, base_page("Lijstjes met parfums om uit te kiezen | ParfumPicker.nl", "Kant-en-klare parfumlijstjes met foto en prijs, bijvoorbeeld warme wintergeuren of parfum tot 50 euro.", content, path, active_nav="lijstjes", ld=[breadcrumb_ld(("Lijstjes", path))]))

    # Elk lijstje
    for l in lijstjes.LIJSTJES:
        path = f'/lijstjes/{l["slug"]}/'
        base = depth_base(path)
        n = len(l["parfums"])
        telling = (f'De {n} goedkoopste van de {l["gevonden"]} geuren die hierbij passen, van laag naar hoog in prijs.' if l["gevonden"] > n
                   else f'Alle {n} geuren die hierbij passen, van laag naar hoog in prijs.')
        inleiding = " ".join(re.findall(r"<p>(.*?)</p>", l["inleiding"], re.S)) or esc(l["kort"])
        rijen = "\n".join(lijst_kaart_html(p, base) for p, _m in l["parfums"])
        content = f'''
{pagina_kop(esc(l["title"]), inleiding, f'<a class="terug-link" href="{rel("/lijstjes/", base)}">&larr; Alle lijstjes</a>', foto_html(l["foto"], "(min-width: 900px) 40vw, 100vw", base, eager=True) if l.get("foto") else "")}
<section class="breed lk-sectie">
  <p class="lk-noot">{telling} Prijzen van {esc(te_koop_aantal()[1])} van {datum_nl(lijstjes.DATUM)}.</p>
  <ul class="lk-raster" role="list">
{rijen}
  </ul>
</section>
{slot_html(base, "Liever een geur op maat?", "Vertel wat je weet over de persoon voor wie je zoekt. Daarna zie je welke geur we zouden nemen, en waarom.")}
'''
        lijst_ld = {"@context": "https://schema.org", "@type": "ItemList", "name": l["title"], "numberOfItems": n, "itemListOrder": "https://schema.org/ItemListOrderAscending",
                    "itemListElement": [{"@type": "ListItem", "position": i, "url": SITE_URL + f'/parfums/{pp["id"]}/', "name": parfum_volnaam(pp)} for i, (pp, _m) in enumerate(l["parfums"], 1)]}
        write_page(path, base_page(f'{l["title"]} | ParfumPicker.nl', f'{l["kort"]} {n} geuren met foto en prijs.', content, path, active_nav="lijstjes",
                                   ld=[breadcrumb_ld(("Lijstjes", "/lijstjes/"), (l["title"], path)), lijst_ld]))

# ---------- artikelen ----------
def build_cadeau_inspiratie():
    path = "/cadeau-inspiratie/"
    base = depth_base(path)
    eerste = next((a for a in ARTICLES if a.get("uitgelicht")), ARTICLES[0])
    rest = [a for a in ARTICLES if a is not eerste]
    def kaart(a, kbase, groot=False):
        foto = foto_html(a["foto"], "(min-width: 900px) 60vw, 100vw" if groot else "(min-width: 900px) 30vw, 100vw", kbase) if a.get("foto") else ""
        return f'''<a class="art-kaart{" art-kaart--groot" if groot else ""}" href="{rel("/cadeau-inspiratie/" + a["slug"] + "/", kbase)}">
  <span class="art-kaart-foto">{foto}</span>
  <span class="art-kaart-tekst">{'<span class="rubriek">Uitgelicht</span>' if groot else ""}<span class="art-kaart-titel">{esc(a["title"])}</span><span class="art-kaart-kort">{esc(a["excerpt"])}</span><span class="leestijd">{a["minuten"]} minuten lezen</span></span>
</a>'''
    kaarten = "\n".join(kaart(a, base) for a in rest)
    content = f'''
{pagina_kop("Gidsen over parfum kiezen en geven", "Korte stukken voor als je een parfum zoekt, geeft of hebt gekregen. Elk te lezen in een paar minuten.", foto=foto_html("winter-bevroren-raam", "(min-width: 900px) 40vw, 100vw", base, eager=True))}
<section class="breed artikelen-over" aria-label="Alle gidsen">
  {kaart(eerste, base, True)}
  <div class="art-grid">
{kaarten}
  </div>
</section>
{slot_link_html(base, "Lijstjes met parfums om uit te kiezen", "Daar zie je meteen wat er te koop is, met foto en prijs.", "/lijstjes/", "Naar de lijstjes")}
'''
    write_page(path, base_page("Gidsen over parfum kiezen en geven | ParfumPicker.nl", "Korte gidsen over parfum kiezen, geven en dragen: wat EDT en EDP betekenen, hoe lang een geur blijft hangen en wat je doet met een cadeau dat je niet lekker vindt.", content, path, active_nav="artikelen", ld=[breadcrumb_ld(("Gidsen", path))]))

    for i, a in enumerate(ARTICLES):
        apath = f'/cadeau-inspiratie/{a["slug"]}/'
        abase = depth_base(apath)
        foto = foto_html(a["foto"], "(min-width: 900px) 40vw, 100vw", abase, eager=True) if a.get("foto") else ""
        boven = f'<p class="kop-boven"><a class="terug-link" href="{rel("/cadeau-inspiratie/", abase)}">&larr; Alle gidsen</a><span class="leestijd">{a["minuten"]} minuten lezen</span></p>'
        # Parfums die in de tekst voorkomen en te koop zijn, nog eens als kleine kaartjes
        ids = []
        for pid in re.findall(r"\{\{PARFUM:([^}]+)\}\}", a["body"]):
            if pid in BY_ID and pid not in ids and koop_info(pid):
                ids.append(pid)
        genoemd = ""
        if ids:
            kaartjes = "\n".join(fles_kaart_html(BY_ID[pid], abase, event="kaart-gids") for pid in ids[:6])
            genoemd = f'''<section class="genoemd" aria-labelledby="genoemd-kop">
  <div class="breed">
    <h2 id="genoemd-kop" class="genoemd-kop">Genoemd in deze gids</h2>
    <ul class="flessen flessen--klein" role="list">
{kaartjes}
    </ul>
  </div>
</section>'''
        ander = [ARTICLES[(i + 1) % len(ARTICLES)], ARTICLES[(i + 2) % len(ARTICLES)]]
        ander = [x for j, x in enumerate(ander) if x is not a and x not in ander[:j]]
        lees_ook = f'''<section class="breed lees-ook" aria-labelledby="lees-ook-kop">
  <h2 id="lees-ook-kop" class="genoemd-kop">Lees ook</h2>
  <div class="lees-ook-raster">
{chr(10).join(kaart(x, abase) for x in ander)}
  </div>
</section>''' if ander else ""
        acontent = f'''
{pagina_kop(esc(a["title"]), esc(a["excerpt"]), boven, foto)}
<div class="breed"><article class="leestekst">{artikel_body(a, abase)}</article></div>
{genoemd}
{lees_ook}
{slot_html(abase, "Probeer de keuzehulp", "Zes korte vragen, daarna weet je welke geur past.")}
'''
        artikel_ld = {"@context": "https://schema.org", "@type": "Article", "headline": a["title"], "description": a["excerpt"],
                      "datePublished": a["datum"], "dateModified": a["datum"], "inLanguage": "nl-NL",
                      "mainEntityOfPage": {"@type": "WebPage", "@id": SITE_URL + apath},
                      "author": org_ld(), "publisher": org_ld()}
        if a.get("foto"):
            artikel_ld["image"] = [f'{SITE_URL}/assets/foto/{a["foto"]}-{max(FOTOS[a["foto"]]["breedtes"])}.jpg']
        write_page(apath, base_page(f'{a["title"]} | ParfumPicker.nl', a["excerpt"], acontent, apath, active_nav="artikelen",
                                    ld=[breadcrumb_ld(("Gidsen", "/cadeau-inspiratie/"), (a["title"], apath)), artikel_ld]))


build_hoe_het_werkt()
build_over_ons()
build_faq()
build_lijstjes()
build_cadeau_inspiratie()
print("subpaginas geschreven")

# ---------- sitemap & robots (blijven absolute site-URLs, dit is voor Google, niet voor lokaal bekijken) ----------
# Wanneer een pagina voor het laatst echt veranderde (voor <lastmod> in sitemap.xml). Het bouwmoment zou elke dag alles
# "nieuw" noemen, en Google leert dan dat de datum niets zegt. Dus:
#  - gidsen: de datum uit de kop van het bestand
#  - alles wat van de prijzen afhangt (Home, parfums, lijstjes, Voor haar en Voor hem): de datum van de feed (aanbod.json, "bijgewerkt")
#  - tekstpagina's: hieronder; pas de datum aan als je de tekst echt verandert
TEKSTPAGINA_GEWIJZIGD = {"/hoe-het-werkt/": "2026-12-19", "/over-ons/": "2026-12-19", "/faq/": "2026-12-19", "/privacy/": "2026-12-20"}

def build_sitemap():
    feed = _lees_json("aanbod.json")["bijgewerkt"]
    nieuwste_gids = max((a["datum"] for a in ARTICLES), default=feed)
    static_paths = ["/", "/voor-haar/", "/voor-hem/", "/hoe-het-werkt/", "/over-ons/", "/faq/", "/privacy/", "/cadeau-inspiratie/", "/lijstjes/"]
    static_paths += [f'/cadeau-inspiratie/{a["slug"]}/' for a in ARTICLES]
    static_paths += [f'/lijstjes/{l["slug"]}/' for l in lijstjes.LIJSTJES]
    perfume_paths = [f'/parfums/{p["id"]}/' for p in PERFUMES if p["id"] in VERHALEN]   # zonder verhaal: noindex en niet in de sitemap
    all_paths = static_paths + perfume_paths
    gids_datum = {f'/cadeau-inspiratie/{a["slug"]}/': a["datum"] for a in ARTICLES}
    def lastmod(pad):
        if pad in gids_datum:
            return gids_datum[pad]
        if pad == "/cadeau-inspiratie/":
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

build_doorverwijzingen()
build_sitemap()
build_robots()
