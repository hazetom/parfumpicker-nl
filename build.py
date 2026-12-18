#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ParfumPicker.nl - statische site generator (geen build-framework nodig op de hosting).
Alle interne links zijn RELATIEF (met index.html-suffix) zodat de site zowel op een
echte server als lokaal via dubbelklikken (file://) werkt."""
import json, os, re, html, shutil, unicodedata
import artikelen, lijstjes, uitleg
from ring import RING_HTML

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, "dist")
DATA_FILE = os.path.join(ROOT, "data", "parfums.jsonl")
AANBOD_FILE = os.path.join(ROOT, "data", "aanbod.json")
SITE_URL = "https://parfumpicker.nl"
ASSET_VERSION = "2026-12-18-ronde3-site"  # ophogen bij elke CSS/JS-wijziging om browsercaches te forceren te verversen

# Bronbestanden (JS, CSS, fonts, afbeeldingen) staan in src/assets en worden naar dist/assets gekopieerd.
# Eerst opruimen, zodat bestanden die uit src zijn verdwenen ook uit dist verdwijnen.
shutil.rmtree(os.path.join(DIST, "assets"), ignore_errors=True)
shutil.copytree(os.path.join(ROOT, "src", "assets"), os.path.join(DIST, "assets"), dirs_exist_ok=True)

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

# ---------- relatieve links ----------
def depth_base(path):
    segs = [s for s in path.split("/") if s]
    return "../" * len(segs)

def rel(target, base):
    """Zet een absoluut site-pad (bv. '/uitslag/', '/assets/css/style.css', '/#vak', '/cadeau-inspiratie/#lijstjes')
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
    return "€ " + f"{v:.2f}".replace(".", ",")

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

def fles_kaart_html(p, base, tag="li"):
    """Een kaartje met productfoto, merk, naam en prijs vanaf (Home, Voor haar, Voor hem, vergelijkbare geuren)."""
    k = koop_info(p["id"])
    prijs = f'<span class="fles-prijs">{"vanaf " if k["aantal"] > 1 else ""}{euro(k["maat"]["prijs"])}</span>' if k else '<span class="fles-prijs fles-prijs--geen">Nu niet te koop bij onze winkel</span>'
    kaart = (f'<a class="fles" href="{rel("/parfums/" + p["id"] + "/", base)}">{pack_html(p)}'
             f'<span class="fles-merk">{esc(p["merk"])}</span><span class="fles-naam">{esc(p["naam"])}</span>{prijs}</a>')
    return f"<li>{kaart}</li>" if tag == "li" else kaart

# ---------- kop, menu en voet ----------
NAV = [
    ("voor-haar", "/voor-haar/", "Voor haar"),
    ("voor-hem", "/voor-hem/", "Voor hem"),
    ("lijstjes", "/cadeau-inspiratie/#lijstjes", "Lijstjes"),
    ("artikelen", "/cadeau-inspiratie/#artikelen", "Artikelen"),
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
    <a class="merk" href="{rel("/", base)}"><img src="{logo}" width="36" height="36" alt=""><span>ParfumPicker</span></a>
    <nav class="menu" aria-label="Hoofdmenu">
      {links}
    </nav>
    <a class="knop kop-knop" href="{rel("/#vak", base)}" data-start>Vind een parfum</a>
    <button class="menu-open" type="button" aria-expanded="false" aria-controls="menu-scherm"><span class="menu-streep" aria-hidden="true"></span>Menu</button>
  </div>
</header>
<div class="menu-scherm" id="menu-scherm" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="menu-scherm-kop">
    <a class="merk" href="{rel("/", base)}"><img src="{logo}" width="36" height="36" alt=""><span>ParfumPicker</span></a>
    <button class="menu-dicht" type="button">Sluiten <span aria-hidden="true" class="kruis"></span></button>
  </div>
  <nav class="menu-groot" aria-label="Hoofdmenu">
    {groot}
  </nav>
  <a class="knop knop-groot" href="{rel("/#vak", base)}" data-start>Vind een parfum</a>
  <a class="menu-uitgelicht" href="{rel("/cadeau-inspiratie/#lijstjes", base)}">{foto_html("cadeau-doos-touw", "96px", base, "menu-foto")}<span>Cadeau-ideeën voor de feestdagen<small>Kant-en-klare lijstjes</small></span></a>
</div>'''

def footer_html(base):
    logo = rel("/assets/img/logo.svg", base)
    return f'''<footer class="voet">
  <div class="breed voet-in">
    <div class="voet-merk">
      <a class="merk merk-licht" href="{rel("/", base)}"><img src="{logo}" width="40" height="40" alt=""><span>ParfumPicker</span></a>
      <p>Gratis parfumadvies, zonder account. Koop je via onze links, dan krijgen we een klein bedrag van de winkel. Dat verandert niets aan ons advies.</p>
    </div>
    <nav class="voet-kolom" aria-labelledby="voet-ontdekken">
      <h2 id="voet-ontdekken">Ontdekken</h2>
      <a href="{rel("/voor-haar/", base)}">Voor haar</a>
      <a href="{rel("/voor-hem/", base)}">Voor hem</a>
      <a href="{rel("/cadeau-inspiratie/#lijstjes", base)}">Lijstjes</a>
      <a href="{rel("/cadeau-inspiratie/#artikelen", base)}">Artikelen</a>
    </nav>
    <nav class="voet-kolom" aria-labelledby="voet-pp">
      <h2 id="voet-pp">ParfumPicker</h2>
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

def base_page(title, description, content, path="/", noindex=False, active_nav="", extra_head="", scripts=()):
    base = depth_base(path)
    canonical = SITE_URL + path
    robots = '<meta name="robots" content="noindex,follow">' if noindex else ""
    v = ASSET_VERSION
    fonts = "".join(
        f'<link rel="preload" href="{rel("/assets/fonts/" + n, base)}" as="font" type="font/woff2" crossorigin>\n'
        for n in ("AlbertSans-var.woff2", "LibreCaslonDisplay-Regular.woff2"))
    js = "".join(f'<script src="{rel("/assets/js/" + n, base)}?v={v}" defer></script>\n' for n in (*scripts, "main.js"))
    return f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<link rel="canonical" href="{canonical}">
{robots}
<link rel="icon" href="{rel("/assets/img/logo.svg", base)}" type="image/svg+xml">
{fonts}<link rel="stylesheet" href="{rel("/assets/css/style.css", base)}?v={v}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canonical}">
{extra_head}
</head>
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

def write_page(rel_path, html_str):
    if rel_path.endswith("/"):
        out = os.path.join(DIST, rel_path.lstrip("/"), "index.html")
    else:
        out = os.path.join(DIST, rel_path.lstrip("/"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(html_str)
    return out

print("layout-functies geladen")

TOP10 = _lees_json("top10.json")
TOP10_IDS = TOP10["ids"]                  # heren
TOP10_DAMES = TOP10.get("ids_dames", [])  # dames

# ---------- gegevens voor de wizard en de uitslag ----------
# Eén los, cachebaar bestand: dist/assets/data/bronnen.js met window.PP_BRONNEN = { parfums, aanbod,
# accordMap, kloonmerken, top10 }, dezelfde vorm als tools/maak-voorbeelden.js aan de engine geeft (explain gebruikt
# bronnen.top10 voor de lijst "bekend"). Velden die engine en uitslag niet lezen laten we weg.
BRON_WEG_PARFUM = ("jaar", "familie_sub", "longevity", "cadeau_gelegenheid")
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

def te_koop_aantal():
    """Hoeveel parfums nu te koop zijn, met dezelfde regel als de engine: minstens één maat op voorraad met een prijs."""
    n = sum(1 for p in PERFUMES if koop_info(p["id"]))
    return n, _AANBOD.get("winkel", ""), _AANBOD.get("bijgewerkt", "")

def budgetstappen():
    """De budgetstappen komen uit de engine (BUDGET_STAPPEN), zodat wizard en engine hetzelfde zeggen."""
    with open(os.path.join(ROOT, "src", "assets", "js", "engine.js"), encoding="utf-8") as f:
        m = re.search(r"BUDGET_STAPPEN\s*=\s*\[([^\]]+)\]", f.read())
    if not m:
        raise SystemExit("BUDGET_STAPPEN niet gevonden in engine.js")
    return [int(x) for x in m.group(1).split(",")]

# ---------- de Home: hero met het glazen appvenster ----------
# Bekende parfums om aan te klikken bij vraag 2 (ids uit data/parfums.jsonl).
BEKEND_HAAR = ["chanel-coco-mademoiselle-edp", "lancome-la-vie-est-belle", "ysl-black-opium", "carolina-herrera-good-girl", "dior-jadore-edp",
               "ysl-libre-edp", "dior-miss-dior-edp", "giorgio-armani-si", "vr-flowerbomb", "mugler-alien"]
BEKEND_HEM = ["dior-sauvage-edt", "chanel-bleu-de-chanel-eau-de-parfum", "armani-acqua-di-gio", "dior-homme-intense", "paco-invictus",
              "versace-eros-edt", "armani-stronger-with-you", "jpg-le-male", "paco-1million", "boss-bottled"]
for _id in BEKEND_HAAR + BEKEND_HEM:
    if _id not in BY_ID:
        raise SystemExit(f"bekende geur '{_id}' staat niet in data/parfums.jsonl")

KARAKTERS = ["zelfverzekerd", "elegant", "fris", "warm", "modern", "gedurfd", "verfijnd", "speels", "klassiek", "mysterieus", "sportief", "stoer"]
MOMENTEN = [("dagelijks", "Elke dag"), ("kantoor", "Op kantoor"), ("avond", "'s Avonds"), ("uitgaan", "Uitgaan")]
SEIZOENEN = [("lente_zomer", "Lente en zomer"), ("herfst_winter", "Herfst en winter")]
RICHTINGEN = [("fris", "Fris", "fris"), ("bloemig", "Bloemig", "bloemig"), ("warm", "Warm", "warm"), ("houtig", "Houtachtig", "hout")]
TEGELS = [
    ("haar", "Een cadeau voor haar", "Ook als je haar smaak maar half kent", "bloemig", "wz-cadeau"),
    ("hem", "Een cadeau voor hem", "Ook als je zijn smaak maar half kent", "hout", "wz-cadeau"),
    ("zelf", "Voor mezelf", "Je eigen smaak, of juist iets nieuws", "fris", "wz-flesje"),
]
VINK = '<span class="wz-vink" aria-hidden="true"><svg><use href="#wz-vink"/></svg></span>'

def wz_chips(ids):
    return "".join(
        f'<li><button type="button" class="wz-chip" data-id="{esc(i)}" title="{esc(BY_ID[i]["merk"])}" aria-label="{esc(naam_kort(BY_ID[i]))} van {esc(BY_ID[i]["merk"])}">{esc(naam_kort(BY_ID[i]))}</button></li>'
        for i in ids)

def wizard_venster(totaal, koop):
    tegels = "\n".join(
        f'''            <li><button class="wz-tegel" type="button" data-voor="{w}" aria-pressed="false">
              <span class="wz-lens wz-lens-{kl}" aria-hidden="true"><svg><use href="#{sym}"/></svg></span>
              <span class="wz-tegel-tekst"><b>{t}</b><small>{sub}</small></span>
              <span class="wz-knopje" aria-hidden="true"><svg class="wz-knopje-pijl"><use href="#wz-pijl"/></svg><svg class="wz-knopje-vink"><use href="#wz-vink"/></svg></span>
            </button></li>''' for w, t, sub, kl, sym in TEGELS)
    karakters = "\n".join(
        f'            <button class="wz-pilknop" type="button" aria-pressed="false" data-karakter="{k}">{VINK}{k.capitalize()}</button>' for k in KARAKTERS)
    momenten = "\n".join(
        f'            <button class="wz-pilknop" type="button" aria-pressed="false" data-moment="{w}">{VINK}{esc(t)}</button>' for w, t in MOMENTEN)
    seizoenen = "\n".join(
        f'            <button class="wz-pilknop" type="button" aria-pressed="false" data-seizoen="{w}">{VINK}{t}</button>' for w, t in SEIZOENEN)
    richtingen = "\n".join(
        f'              <button class="wz-richting" type="button" aria-pressed="false" data-richting="{w}"><i class="wz-kleurstip wz-kleur-{k}" aria-hidden="true"></i>{t}</button>' for w, t, k in RICHTINGEN)
    stappen = budgetstappen()
    budgetten = "\n".join(
        [f'            <button class="wz-budget" type="button" aria-pressed="false" data-budget="{b}">{VINK}<b>Tot &euro;&nbsp;{b}</b></button>' for b in stappen]
        + [f'            <button class="wz-budget" type="button" aria-pressed="false" data-budget="geen">{VINK}<b>Maakt niet uit</b></button>'])
    weet = lambda w: f'<button class="wz-weet" type="button" aria-pressed="false" data-wz-weet="{w}">{VINK}<span>Weet ik niet</span></button>'
    return f'''<section class="vak vak-start wz-vak" id="vak" aria-labelledby="vak-kop">
  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="wz-cadeau" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8.6" width="17" height="4.4" rx="1.2"/><path d="M5 13v6.2c0 .7.5 1.3 1.3 1.3h11.4c.8 0 1.3-.6 1.3-1.3V13M12 8.6v11.9"/><path d="M12 8.6c-1.3-3.2-5.3-4.3-5.6-2-.3 2 3.3 2 5.6 2Zm0 0c1.3-3.2 5.3-4.3 5.6-2 .3 2-3.3 2-5.6 2Z"/></g></symbol>
    <symbol id="wz-flesje" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9.5" y="2.5" width="5" height="3.6" rx="1"/><path d="M10.4 6.1v2.1M13.6 6.1v2.1"/><rect x="5.5" y="8.2" width="13" height="13.3" rx="3.4"/><path d="M9 14.6h6"/></g></symbol>
    <symbol id="wz-pijl" viewBox="0 0 24 24"><path d="M9.5 6.5 15 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="wz-terug" viewBox="0 0 24 24"><path d="M14.5 6.5 9 12l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="wz-vink" viewBox="0 0 24 24"><path d="m6.5 12.6 3.6 3.6 7.4-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="wz-kruis" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
    <symbol id="wz-loep" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4.6 4.6"/></g></symbol>
  </svg>
  <figure class="vak-foto">
    {foto_html("cadeau-zonlicht", "100vw", "{BASE}", eager=True)}
  </figure>
  <div class="wz-in">
    <div class="wz-omslag">
      <h1 id="vak-kop" class="wz-kop">Vind in <em>één minuut</em> het perfecte parfum.</h1>
      <p class="wz-lede">Zes korte vragen, voor een cadeau of voor jezelf. We kennen <span data-wz-totaal>{totaal}</span> parfums. <span data-wz-koopbaar>{koop}</span> kun je direct kopen.</p>
    </div>

    <div class="wz-app" data-wz data-stap="1" role="region" aria-label="Keuzehulp">
      <div class="wz-app-kop">
        <p class="wz-pil"><span class="wz-stip" aria-hidden="true"></span><span data-wz-pil>Gratis keuzehulp, zonder account</span></p>
        <div class="wz-bediening" hidden>
          <p class="wz-telling">Vraag <b data-wz-nr>2</b> van 6</p>
          <span class="wz-balk" aria-hidden="true"><i></i></span>
          <button class="wz-sluit" type="button" aria-label="Sluiten en opnieuw beginnen"><svg aria-hidden="true"><use href="#wz-kruis"/></svg></button>
        </div>
      </div>

      <div class="wz-podium">
        <!-- Vraag 1 -->
        <div class="wz-stap" data-stap="1" role="group" aria-labelledby="wz-v1">
          <h2 class="wz-vraag" id="wz-v1" tabindex="-1">Voor wie zoek je een <em>parfum?</em></h2>
          <ul class="wz-tegels" role="list">
{tegels}
          </ul>
        </div>

        <!-- Vraag 2 -->
        <div class="wz-stap" data-stap="2" role="group" aria-labelledby="wz-v2" hidden>
          <h2 class="wz-vraag" id="wz-v2" tabindex="-1" data-wz-tekst="v2">Draagt hij nu al een parfum dat je <em>kent?</em></h2>
          <p class="wz-hint" id="wz-hint2">Zoek op naam of merk. Dan zoeken we geuren die erop lijken. Hooguit twee.</p>
          <ul class="wz-gekozen-lijst" role="list" data-wz-gekozen></ul>
          <div class="wz-zoek-blok">
            <div class="wz-zoek">
              <label class="vh" for="wz-zoekveld">Zoek een parfum op naam of merk</label>
              <svg class="wz-zoek-loep" aria-hidden="true"><use href="#wz-loep"/></svg>
              <input class="wz-zoek-veld" id="wz-zoekveld" type="search" placeholder="Bijvoorbeeld Dior Homme Intense" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="wz-lijst" aria-describedby="wz-hint2">
              <ul class="wz-lijst" id="wz-lijst" role="listbox" aria-label="Gevonden parfums" hidden></ul>
            </div>
            <p class="wz-zoek-status" aria-live="polite"></p>
            <p class="wz-label" id="wz-bekend-label">Bekende parfums</p>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="haar" hidden>{wz_chips(BEKEND_HAAR)}</ul>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="hem" hidden>{wz_chips(BEKEND_HEM)}</ul>
            <ul class="wz-chips" role="list" aria-labelledby="wz-bekend-label" data-wz-bekend="zelf" hidden>{wz_chips(BEKEND_HEM[:5] + BEKEND_HAAR[:5])}</ul>
          </div>
          {weet("geur")}
          <div class="wz-richtingen" role="group" aria-labelledby="wz-richting-label" hidden>
            <p class="wz-label" id="wz-richting-label" data-wz-tekst="richting">Welke kant gaat zijn smaak op?</p>
            <div class="wz-richting-rij">
{richtingen}
            </div>
          </div>
        </div>

        <!-- Vraag 3 -->
        <div class="wz-stap" data-stap="3" role="group" aria-labelledby="wz-v3" hidden>
          <h2 class="wz-vraag" id="wz-v3" tabindex="-1" data-wz-tekst="v3">Hoe zou je hem <em>omschrijven?</em></h2>
          <p class="wz-hint" id="wz-hint3">Kies er hooguit drie.</p>
          <div class="wz-karakters" role="group" aria-labelledby="wz-v3" aria-describedby="wz-hint3">
{karakters}
          </div>
          <p class="wz-noot" aria-live="polite"></p>
          {weet("karakter")}
        </div>

        <!-- Vraag 4 -->
        <div class="wz-stap" data-stap="4" role="group" aria-labelledby="wz-v4" hidden>
          <h2 class="wz-vraag" id="wz-v4" tabindex="-1">Hoe aanwezig mag de geur <em>zijn?</em></h2>
          <ul class="wz-tegels" role="list">
            <li><button class="wz-tegel wz-tegel-sterkte" type="button" data-sterkte="subtiel" aria-pressed="false">
              <span class="wz-lens wz-golf" data-n="1" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="wz-tegel-tekst"><b>Subtiel</b><small data-wz-tekst="subtiel">Dichtbij, alleen wie naast hem staat ruikt het</small></span>
              <span class="wz-knopje wz-knopje-keus" aria-hidden="true"><svg class="wz-knopje-vink"><use href="#wz-vink"/></svg></span>
            </button></li>
            <li><button class="wz-tegel wz-tegel-sterkte" type="button" data-sterkte="gemiddeld" aria-pressed="false">
              <span class="wz-lens wz-golf" data-n="2" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="wz-tegel-tekst"><b>Gemiddeld</b><small>Merkbaar in een kamer, zonder te overheersen</small></span>
              <span class="wz-knopje wz-knopje-keus" aria-hidden="true"><svg class="wz-knopje-vink"><use href="#wz-vink"/></svg></span>
            </button></li>
            <li><button class="wz-tegel wz-tegel-sterkte" type="button" data-sterkte="opvallend" aria-pressed="false">
              <span class="wz-lens wz-golf" data-n="3" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="wz-tegel-tekst"><b>Opvallend</b><small data-wz-tekst="opvallend">Blijft even hangen als hij voorbijloopt</small></span>
              <span class="wz-knopje wz-knopje-keus" aria-hidden="true"><svg class="wz-knopje-vink"><use href="#wz-vink"/></svg></span>
            </button></li>
          </ul>
          {weet("sterkte")}
        </div>

        <!-- Vraag 5 -->
        <div class="wz-stap" data-stap="5" role="group" aria-labelledby="wz-v5" hidden>
          <h2 class="wz-vraag" id="wz-v5" tabindex="-1" data-wz-tekst="v5">Wanneer draagt hij het <em>vooral?</em></h2>
          <p class="wz-hint">Kies wat past. Meer mag.</p>
          <div class="wz-momenten" role="group" aria-labelledby="wz-v5">
{momenten}
          </div>
          <p class="wz-label" id="wz-seizoen-label">Seizoen</p>
          <div class="wz-seizoenen" role="group" aria-labelledby="wz-seizoen-label">
{seizoenen}
          </div>
          {weet("moment")}
        </div>

        <!-- Vraag 6 -->
        <div class="wz-stap" data-stap="6" role="group" aria-labelledby="wz-v6" hidden>
          <h2 class="wz-vraag" id="wz-v6" tabindex="-1">Hoeveel wil je <em>uitgeven?</em></h2>
          <p class="wz-hint">We kijken naar de prijs van een fles bij de winkel.</p>
          <div class="wz-budgetten" role="group" aria-labelledby="wz-v6">
{budgetten}
          </div>
        </div>

        <!-- Het rekenmoment -->
        <div class="wz-stap wz-reken" data-stap="7" role="group" aria-labelledby="wz-reken-kop" hidden>
          <h2 class="vh" id="wz-reken-kop" tabindex="-1">We zoeken het parfum</h2>
          <div class="wz-reken-fles" data-wz-rekenfles aria-hidden="true"></div>
          <ol class="wz-reken-regels" data-wz-regels aria-live="polite"></ol>
          <button class="wz-overslaan" type="button">Overslaan</button>
        </div>
      </div>

      <div class="wz-voet">
        <div class="wz-dok" hidden>
          <button class="wz-terug" type="button" aria-label="Vorige vraag"><svg aria-hidden="true"><use href="#wz-terug"/></svg></button>
          <button class="wz-verder" type="button" data-wz-verder aria-disabled="true">Volgende</button>
        </div>
        <div class="wz-live">
          <div class="wz-fles" data-wz-fles aria-hidden="true"></div>
          <div class="wz-live-tekst">
            <p class="wz-zin wz-leeg" data-wz-zin>Bij elk antwoord kleurt dit flesje mee.</p>
            <div class="wz-tal">
              <b class="wz-getal" data-wz-getal>{koop}</b>
              <p class="wz-tal-tekst"><span><span data-wz-tekst-aantal>parfums direct te koop</span><span data-wz-budget></span><span class="wz-winkel"> bij {{WINKEL}}</span></span> <span class="wz-richting-tekst" data-wz-richting>Nog alle kanten op</span></p>
            </div>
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
           .replace("{WINKEL}", esc(winkel)).replace("{LIJSTJES}", rel("/cadeau-inspiratie/#lijstjes", base)))

    # Cadeau-ideeën: de lijstjes, elk met een eigen foto.
    kaarten = "\n".join(lijstje_kaart_html(l, base) for l in lijstjes.LIJSTJES)
    cadeaus = f'''<section class="cadeaus" id="lijstjes" aria-labelledby="cadeaus-kop">
  <div class="breed cadeaus-kop">
    <div class="cadeaus-tekst">
      <h2 id="cadeaus-kop">Cadeau-ideeën voor de feestdagen</h2>
      <p class="lede">Kant-en-klare lijstjes, met wat er nu te koop is.</p>
      <a class="lees-link lees-link-licht" href="{rel("/cadeau-inspiratie/#lijstjes", base)}">Alle lijstjes {icon("arrow")}</a>
    </div>
    <figure class="cadeaus-foto">{foto_html("avond-kaarsen", "(min-width: 900px) 56vw, 100vw", base)}</figure>
  </div>
  <ul class="breed lijstjes" role="list">
{kaarten}
  </ul>
</section>'''

    # Lezen voor je kiest: één uitgelicht artikel groot, vier andere met foto.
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
    <h2 id="lezen-kop">Lezen voor je kiest</h2>
    <a class="lees-link" href="{rel("/cadeau-inspiratie/#artikelen", base)}">Alle artikelen {icon("arrow")}</a>
  </div>
  {uitgelicht}
  <ul class="breed artikelen" role="list">
{kleine}
  </ul>
</section>'''

    # Bekende geuren: voor haar en voor hem, alleen wat te koop is.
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
      <h2 id="bekend-kop">Bekende geuren</h2>
      <p class="lede">Namen die je vast weleens bent tegengekomen, met wat ze nu kosten.</p>
    </div>
    <div class="wissel" role="tablist" aria-label="Bekende geuren voor">
      <button type="button" role="tab" id="tab-haar" aria-controls="paneel-haar" aria-selected="true">Voor haar</button>
      <button type="button" role="tab" id="tab-hem" aria-controls="paneel-hem" aria-selected="false" tabindex="-1">Voor hem</button>
    </div>
  </div>
{bekend_paneel("haar", TOP10_DAMES, rel("/voor-haar/", base), "Alles voor haar")}
{bekend_paneel("hem", TOP10_IDS, rel("/voor-hem/", base), "Alles voor hem")}
</section>'''

    ring = RING_HTML.replace("{HOE}", rel("/hoe-het-werkt/", base))
    content = "\n\n".join((vak, ring, cadeaus, lezen, bekend))

    cfg = json.dumps({
        "home": rel("/", base),
        "uitslag": "uitslag/",
        "uitslagIndex": rel("/uitslag/", base),
        "engine": rel("/assets/js/engine.js", base) + "?v=" + v,
        "data": base + "assets/data/bronnen.js?v=" + BRONNEN_VERSIE,
    })
    # Staat er al een antwoord in het adres, dan houden we het venster onzichtbaar tot de wizard het goed heeft gezet.
    extra_head = f'''<script>
(function(){{var d=document.documentElement;if(/[?&](stap|voor)=/.test(location.search)){{d.classList.add('wz-laadt');setTimeout(function(){{d.classList.remove('wz-laadt');}},4000);}}}})();
window.PP_CONFIG = {cfg};
</script>'''
    html_out = base_page(
        title="ParfumPicker.nl: vind in één minuut het perfecte parfum",
        description="Vind in één minuut het perfecte parfum, voor een cadeau of voor jezelf. Zes korte vragen, gratis en zonder account. Je ziet welke geur we zouden nemen, en waarom.",
        content=content, path=path, extra_head=extra_head, scripts=("adres.js", "fles.js", "wizard.js", "ring.js"))
    write_page(path, html_out)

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

# ---------- /uitslag/: de schil van de uitslag (een volgende bouwer maakt hem af) ----------
COMMISSIE = "Via deze knop krijgen wij een kleine commissie van de winkel. Jij betaalt niets extra, en de commissie telt niet mee in de volgorde."

def build_uitslag():
    path = "/uitslag/"
    base = depth_base(path)
    v = ASSET_VERSION
    cfg = json.dumps({
        "home": rel("/", base),
        "base": base,
        "engine": rel("/assets/js/engine.js", base) + "?v=" + v,
        "data": base + "assets/data/bronnen.js?v=" + BRONNEN_VERSIE,
        "commissie": COMMISSIE,
    })
    content = f'''<section class="uitslag" aria-labelledby="uitslag-kop">
  <div class="breed" data-uitslag>
    <p class="uitslag-label" data-uitslag-label>Je uitslag</p>
    <h1 id="uitslag-kop" class="uitslag-kop" tabindex="-1">We zoeken je parfum</h1>
    <p class="uitslag-laden" data-uitslag-laden aria-live="polite">Een momentje.</p>
    <noscript><p>De uitslag rekent in je browser. Zet JavaScript aan, of kijk bij <a href="{rel("/cadeau-inspiratie/#lijstjes", base)}">de lijstjes</a>.</p></noscript>
  </div>
</section>'''
    extra_head = f"<script>window.PP_CONFIG = {cfg};</script>"
    write_page(path, base_page("Je uitslag | ParfumPicker.nl", "Het parfum dat we voor je zouden nemen.", content, path, noindex=True, extra_head=extra_head, scripts=("adres.js", "uitslag.js")))

build_uitslag()
print("uitslag-schil geschreven")

# ---------- Voor haar en Voor hem: eenvoudige overzichten ----------
def build_voor(wie):
    soort = "dames" if wie == "haar" else "heren"
    path = f"/voor-{wie}/"
    base = depth_base(path)
    lijst = sorted((p for p in PERFUMES if p["geslacht"] in (soort, "unisex") and koop_info(p["id"])), key=lambda p: (sorteersleutel(p["naam"]), p["id"]))
    kaarten = "\n".join(fles_kaart_html(p, base) for p in lijst)
    winkel = koop_info(lijst[0]["id"])["winkel"]
    content = f'''
{pagina_kop(f"Parfums voor {wie}", f"{len(lijst)} parfums die je nu kunt kopen bij {esc(winkel)}, op alfabet. Liever dat wij kiezen? Zes korte vragen en je weet welke geur we zouden nemen.")}
<section class="breed rij-sectie">
  <ul class="flessen flessen--raster" role="list">
{kaarten}
  </ul>
</section>
{slot_html(base, "Liever dat wij kiezen?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
    write_page(path, base_page(f"Parfums voor {wie} | ParfumPicker.nl", f"Alle {len(lijst)} parfums voor {wie} die nu te koop zijn, met foto en prijs, op naam gesorteerd.", content, path, active_nav=f"voor-{wie}"))

# ---------- parfumpagina's ----------
def _tag_list(items):
    return "".join(f'<span class="tag">{esc(t)}</span>' for t in items)

def _find_similar_link(name):
    """Brand-blind substring match on 'naam' alone, so short names (e.g. 'CH')
    can spuriously match inside an unrelated word (e.g. 'GivenCHy'). Guard
    against that with a minimum length, and prefer the longest (most
    specific) match instead of the first one in list order, so a precise
    match like 'L'Interdit Eau de Parfum Intense' wins over a short
    incidental one."""
    name_l = name.lower()
    best, best_len = None, 0
    for p in PERFUMES:
        naam_l = p["naam"].lower()
        if len(naam_l) < 4:
            continue
        if naam_l in name_l or name_l in naam_l:
            if len(naam_l) > best_len:
                best, best_len = p, len(naam_l)
    return best

FAMILIES = ("Bloemig", "Amber", "Fris", "Houtachtig")
def fam_klasse(f):
    return "fam-" + (f.lower() if f in FAMILIES else "overig")

def build_perfume_page(p):
    path = f'/parfums/{p["id"]}/'
    base = depth_base(path)
    fk = fam_klasse(p.get("familie_hoofd"))
    notes_html = "".join(
        f'<div class="noot-kaart"><h4>{label}</h4><p>{esc(", ".join(p.get(key, [])) or "n.v.t.")}</p></div>'
        for key, label in [("noten_top","Topnoten"),("noten_hart","Hartnoten"),("noten_basis","Basisnoten")]
    )
    similar_html = ""
    gezien = set()
    for naam in p.get("lijkt_op", []):
        match = _find_similar_link(naam)
        if match and match["id"] != p["id"] and match["id"] not in gezien:
            gezien.add(match["id"])
            similar_html += fles_kaart_html(match, base)

    spec_items = [
        ("Merk", esc(p["merk"])), ("Jaar", esc(p["jaar"])), ("Concentratie", esc(p["concentratie"])),
        ("Geurfamilie", f'{esc(p["familie_hoofd"])} &middot; {esc(p["familie_sub"])}'),
        ("Longevity", esc(p["longevity"].capitalize())), ("Sillage", esc(p["sillage"].capitalize())),
        ("Prijsklasse", esc(p["prijsklasse"])), ("Geslacht", esc(p["geslacht"].capitalize())),
        ("Seizoen", esc(", ".join(p.get("seizoen", [])).capitalize())),
    ]
    specs_html = "".join(
        f'<div class="spec-item"><div class="k">{k}</div><div class="v">{v}</div></div>' for k, v in spec_items
    )

    k = koop_info(p["id"])
    if k:
        m = k["maat"]
        vanaf = "Vanaf " if k["aantal"] > 1 else ""
        lever = f', levertijd <span data-bron="aanbod.json">{esc(k["levertijd"])}</span>' if k.get("levertijd") else ""
        koop_html = f'''<div class="pd-koop">
      <p class="pd-prijs">{vanaf}<b data-bron="aanbod.json">{euro(m["prijs"])}</b> <span class="pd-maat">voor <span data-bron="aanbod.json">{m["ml"]} ml</span></span></p>
      <p class="pd-datum">Prijs bij {esc(k["winkel"])} van <span data-bron="aanbod.json">{datum_nl(k["datum"])}</span>{lever}.</p>
      <a class="knop knop-groot pd-koopknop" href="{esc(m["url"])}" target="_blank" rel="sponsored nofollow noopener">Bekijk bij {esc(k["winkel"])} {icon('arrow')}</a>
      <p class="pd-commissie">{COMMISSIE} <a class="tekstlink-klein" href="{rel("/hoe-het-werkt/", base)}">Hoe wij rekenen en verdienen</a></p>
    </div>'''
    else:
        koop_html = '<p class="pd-geen-prijs">Geen prijs gevonden. We vonden nu geen winkel met een prijs voor dit parfum.</p>'

    # De wizard op de homepage, met dit parfum al ingevuld als bekende geur (vraag 2).
    match_href = rel("/", base) + "?geur=" + p["id"] + "&stap=1"

    content = f'''
<section class="pd-boven">
  <div class="breed pd-hero">
    <div class="pd-podium {fk}">
      {pack_html(p, lui=False)}
      <p class="fam-label"><i class="fam-druppel {fk}" aria-hidden="true"></i>{esc(p["familie_hoofd"])}</p>
    </div>
    <div class="pd-info">
      <h1 class="pd-naam">{esc(p["naam"])}</h1>
      <p class="pd-sub">{esc(p["merk"])} &middot; {esc(p["concentratie"])}</p>
      <p class="lede">{esc(p["beschrijving"])}</p>
      <div class="pd-tags">{_tag_list(p.get("persoonlijkheid", []))}</div>
      {koop_html}
      <div class="pd-cta">
        <a href="{match_href}" class="knop knop-stil">Check de match {icon('arrow')}</a>
        <span class="pd-cta-noot">Start de keuzehulp met {esc(p["naam"])} als geur die je kent.</span>
      </div>
    </div>
  </div>
</section>

<section class="breed pd-feiten" aria-label="Kenmerken">
  <div class="note-cols">{notes_html}</div>
  <div class="spec-grid">{specs_html}</div>
  <div class="noot-kaart pd-cadeau">
    <h4>Goed cadeau bij</h4>
    {_tag_list(p.get("cadeau_gelegenheid", []))}
  </div>
</section>

{f'<section class="rij-sectie rij-sectie--linnen"><div class="breed"><div class="sectie-kop"><h2>Lijkt op {esc(p["naam"])}</h2></div><ul class="flessen flessen--raster">{similar_html}</ul></div></section>' if similar_html else ""}

{slot_html(base, "Twijfel je nog?", "Doe de gratis keuzehulp en krijg een advies op maat.")}
'''
    title = f'{p["naam"]} ({p["merk"]}): geurprofiel en cadeautip | ParfumPicker.nl'
    desc = f'{p["naam"]} van {p["merk"]}: {p["beschrijving"]} Notenpiramide, geurfamilie en cadeautips op ParfumPicker.nl.'
    html_out = base_page(title=title, description=desc, content=content, path=path)
    write_page(path, html_out)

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
    <a href="{rel("/#vak", base)}" class="knop knop-groot" data-start>Vind een parfum {icon('arrow')}</a>
  </div>
</section>'''

def build_hoe_het_werkt():
    path = "/hoe-het-werkt/"
    base = depth_base(path)
    content = f'''
{pagina_kop("Zo werkt ParfumPicker", "Geen account, geen abonnement, geen verborgen addertjes. Gewoon een eerlijk advies, in een paar minuten.")}
<section class="breed prose uitleg-pagina" id="hoe-werkt-het">
  <p>Je beantwoordt zes korte vragen: voor wie je zoekt, of je een geur kent die diegene draagt, hoe je de persoon zou omschrijven, hoe opvallend het mag zijn, wanneer het gedragen wordt en je budget. Daarna wegen we elk parfum en zie je bij de uitkomst waarom er één bovenaan staat.</p>
  <h2 id="zo-rekenen-we">Zo rekenen we</h2>
  <p>Je antwoorden zijn het enige waar we mee rekenen. Elk parfum krijgt punten per onderdeel dat je hebt ingevuld:</p>
  {uitleg.criteria_html()}
  <p>Sla je een vraag over, dan telt dat onderdeel niet mee. Het percentage is het deel van de punten dat een parfum haalt, naar beneden afgerond. De punten staan er altijd bij, zodat je het kunt narekenen.</p>
  <p>Het percentage zegt hoe goed een parfum past bij wat jij invulde. Het voorspelt niet of iemand de geur ook echt lekker vindt. Ruiken blijft het beste bewijs.</p>
  {uitleg.meer_html()}
  <h2 id="wat-bovenaan-staat">Wat je bovenaan ziet</h2>
  <p>Bovenaan staan de parfums die je direct kunt kopen en die binnen je budget passen, op volgorde van hun punten. Voor het budget kijken we naar de prijs van de goedkoopste fles bij de winkel.</p>
  <p>Zoek je een cadeau, dan zetten we voordelige alternatieven niet bovenaan maar apart als tip. De geur die iemand al heeft laten we weg.</p>
  <h2>Waarom vragen we dit niet gewoon: &ldquo;welke geur vind jij lekker?&rdquo;</h2>
  <p>Omdat je waarschijnlijk niet voor jezelf shopt. De meeste bezoekers van ParfumPicker zoeken een cadeau voor iemand anders, een partner, ouder, vriend(in) of collega, en kennen diens neus niet uit het hoofd. Daarom vragen we vooral naar dingen die jij wél weet: hoe je die persoon zou omschrijven, hoe opvallend de geur mag zijn, en je budget.</p>
  <h2 id="zo-verdienen-we">Zo verdienen we</h2>
  <p>ParfumPicker is gratis en dat blijft zo. Bij veel parfums staat een knop naar een winkel. Koop je iets nadat je op zo'n knop hebt geklikt, dan krijgen wij een kleine vergoeding van die winkel. Jij betaalt daardoor niets extra.</p>
  <ul>
    <li>De punten komen alleen uit jouw antwoorden. Hoeveel wij ergens aan verdienen telt niet mee. Die bedragen staan niet eens in onze gegevens.</li>
    <li>Aan parfums zonder prijs verdienen we niets.</li>
    <li>Prijzen veranderen. We zetten de datum erbij. De prijs in de winkel zelf is altijd de juiste.</li>
  </ul>
</section>
{slot_html(base, "Klaar om het te proberen?")}
'''
    html_out = base_page("Zo werkt het | ParfumPicker.nl", "Zo werkt de gratis ParfumPicker-keuzehulp: geen account, geen abonnement, gewoon een eerlijk, uitgelegd parfumadvies.", content, path, active_nav="zo-werkt-het")
    write_page(path, html_out)

def build_privacy():
    path = "/privacy/"
    base = depth_base(path)
    content = f'''
{pagina_kop("Privacy", "Kort en duidelijk: wat we wel en niet van je weten.")}
<section class="breed prose">
  <h2>Je antwoorden</h2>
  <p>De keuzehulp rekent in je eigen browser. We ontvangen je antwoorden niet en slaan ze niet op. Ze staan wel in het adres van de pagina, zodat je terug kunt en de uitkomst kunt bewaren. Deel je die link, dan ziet de ander dus ook wat je hebt ingevuld. Open of ververs je hem, dan komt het adres langs GitHub, waar de site staat.</p>
  <h2>Cookies en statistieken</h2>
  <p>ParfumPicker plaatst geen cookies en houdt geen bezoekersstatistieken bij. Je hebt geen account nodig.</p>
  <h2>Foto's van de winkel</h2>
  <p>De productfoto's komen rechtstreeks van ICI Paris XL. Als je browser zo'n foto ophaalt, ziet de winkel je IP-adres, net als bij elk ander bezoek. We geven niet door op welke pagina je was en ook niet wat je hebt ingevuld.</p>
  <h2>Klik je op een koopknop?</h2>
  <p>Dan ga je via AWIN naar de winkel. AWIN houdt bij dat je via ons kwam, zodat wij onze vergoeding krijgen, en kan daarvoor cookies plaatsen. Vanaf dat moment gelden de privacyregels van AWIN en van de winkel.</p>
  <h2>Waar de site staat</h2>
  <p>De site draait op GitHub Pages. GitHub kan IP-adressen van bezoekers vastleggen om de dienst te beveiligen. Wij gebruiken die gegevens niet.</p>
  <h2>Vragen</h2>
  <p>Stuur een bericht naar <a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a>. We gebruiken je e-mailadres alleen om je te antwoorden.</p>
</section>
'''
    write_page(path, base_page("Privacy | ParfumPicker.nl", "Wat ParfumPicker wel en niet van je weet: geen account, geen cookies, en je antwoorden slaan we niet op.", content, path))

def build_404():
    """Eigen foutpagina. GitHub Pages toont dit bestand op elk onbekend adres, dus zonder relatieve verwijzingen."""
    with open(os.path.join(DIST, "404.html"), "w", encoding="utf-8") as f:
        f.write('''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Deze pagina bestaat niet | ParfumPicker.nl</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF6F0;color:#241B16;font:400 18px/1.6 "Albert Sans",system-ui,sans-serif}
main{max-width:30rem;margin:24px;padding:48px 32px;text-align:center}
h1{margin:0 0 12px;font:400 clamp(32px,7vw,46px)/1.05 "Libre Caslon Display",Georgia,serif}
p{margin:0 0 28px;color:#5B4E45}
a{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:4px;background:#025F61;color:#fff;font-weight:600;font-size:16px;text-decoration:none}
a:hover{background:#014446}
a:focus-visible{outline:3px solid #025F61;outline-offset:3px}
</style>
</head>
<body>
<main>
<h1>Deze pagina bestaat niet</h1>
<p>Misschien is hij verhuisd, of zat er een foutje in de link. Het goede parfum vind je hier nog steeds.</p>
<a id="home" href="https://parfumpicker.nl/">Naar ParfumPicker</a>
</main>
<script>
document.getElementById("home").href = /github\\.io$/.test(location.hostname) ? "/" + location.pathname.split("/")[1] + "/" : "/";
</script>
</body>
</html>''')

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
build_voor("haar")
build_voor("hem")
print("Voor haar en Voor hem geschreven")

def build_over_ons():
    path = "/over-ons/"
    base = depth_base(path)
    content = f'''
{pagina_kop("Over ParfumPicker", "Gemaakt voor iedereen die weleens voor een parfumschap heeft gestaan en geen idee had waar te beginnen.", foto=foto_html("avond-bureaulamp", "(min-width: 900px) 40vw, 100vw", base, eager=True))}
<section class="breed prose">
  <p>ParfumPicker.nl is gestart vanuit een simpele frustratie: parfum kopen als cadeau is verrassend lastig als je zelf geen parfumkenner bent. Bestaande parfumsites zijn gebouwd vóór en dóór liefhebbers, met vaktermen als "chypre" en "oosters-houtachtig" die weinig zeggen als je gewoon een leuk cadeau zoekt voor je moeder, partner of collega.</p>
  <p>Daarom bouwden we een tool die andersom werkt: jij beschrijft de persoon, wij vertalen dat naar een parfum dat past, mét uitleg waarom.</p>
  <p>We werken onafhankelijk: we sturen op match, niet op wat toevallig het duurst is of het meest in de aanbieding. Waar het kan bouwen we onze database uit en verbeteren we de aanbevelingen, altijd met hetzelfde uitgangspunt: eerlijk, gratis en zonder gedoe.</p>
</section>
'''
    html_out = base_page("Over ons | ParfumPicker.nl", "Waarom ParfumPicker bestaat: eerlijk, gratis parfumadvies voor iedereen die geen parfumkenner is.", content, path)
    write_page(path, html_out)

FAQS = [
    ("Is ParfumPicker echt helemaal gratis?", "Ja. Je betaalt niets. Koop je iets via een knop op onze site, dan krijgen wij een kleine vergoeding van de winkel. Dat kost jou niets extra en het bepaalt nooit welk parfum we aanraden. Op de pagina Zo werkt het lees je precies hoe dat zit."),
    ("Moet ik me registreren of een e-mailadres achterlaten?", "Nee. Je kunt de keuzehulp direct gebruiken zonder account, zonder e-mailadres."),
    ("Hoe weten jullie of een parfum echt goed past?", "We combineren data over notenpiramide, geurfamilie en stemmingen met jouw antwoorden over persoonlijkheid, sillage en budget. Bij elk resultaat leggen we uit waarom het past."),
    ("Verkopen jullie zelf parfum?", "Nee, ParfumPicker is geen webshop. We geven onafhankelijk advies; waar je het uiteindelijk koopt is aan jou."),
    ("Waarom zie ik soms een parfum die ik niet ken?", "Omdat we bewust niet alleen bestsellers tonen. Een minder bekende geur kan alsnog de beste match zijn, dat is precies waar we op sturen."),
    ("Hebben jullie ook parfum voor dames?", "Ja, voor dames en voor heren. Bij Voor haar en Voor hem zie je alles wat nu te koop is."),
]

def build_faq():
    path = "/faq/"
    items = "".join(f'<details class="faq-item"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in FAQS)
    content = f'''
{pagina_kop("Veelgestelde vragen", "Antwoorden op de vragen die we het vaakst krijgen over ParfumPicker.")}
<section class="breed prose faq-lijst">{items}</section>
'''
    html_out = base_page("Veelgestelde vragen | ParfumPicker.nl", "Antwoorden op veelgestelde vragen over ParfumPicker: gratis, geen account, onafhankelijk parfumadvies.", content, path)
    write_page(path, html_out)

ARTICLES = artikelen.ARTIKELEN

def artikel_body(a, base):
    """Vult de verwijzingen in een artikel in: {{HOME}} en {{PARFUM:id}}."""
    def parfum(m):
        if m.group(1) not in BY_ID:
            raise SystemExit(f'artikel {a["slug"]} verwijst naar onbekend parfum {m.group(1)}')
        return rel(f"/parfums/{m.group(1)}/", base)
    return re.sub(r"\{\{PARFUM:([^}]+)\}\}", parfum, a["body"]).replace("{{HOME}}", rel("/", base))

def build_lijstjes():
    for l in lijstjes.LIJSTJES:
        path = f'/lijstjes/{l["slug"]}/'
        base = depth_base(path)
        rijen = "\n".join(
            f'''<li class="lijst-rij {fam_klasse(p["familie_hoofd"])}">
  <a class="lijst-link" href="{rel("/parfums/" + p["id"] + "/", base)}">
    <span class="lijst-foto">{pack_html(p)}</span>
    <span class="lijst-tekst"><strong>{esc(p["naam"])}</strong><span>{esc(p["merk"])}, {esc(p["concentratie"])}, {"voor haar" if p["geslacht"] == "dames" else "voor hem"}</span><span class="lijst-zin">{esc(p["beschrijving"])}</span></span>
    <span class="lijst-prijs"><b>{euro(m["prijs"])}</b> <span>{m["ml"]} ml</span></span>
  </a></li>''' for p, m in l["parfums"])
        n = len(l["parfums"])
        hoeveel = f'Dit zijn de {n} voordeligste van de {l["gevonden"]}' if l["gevonden"] > n else f'Dit zijn alle {n}'
        foto = foto_html(l["foto"], "(min-width: 900px) 40vw, 100vw", base, eager=True) if l.get("foto") else ""
        content = f'''
{pagina_kop(esc(l["title"]), esc(l["kort"]), f'<a class="terug-link" href="{rel("/cadeau-inspiratie/#lijstjes", base)}">&larr; Lijstjes</a>', foto)}
<section class="breed lijst-sectie">
  <p class="lijst-uitleg">{hoeveel} {esc(l["regel"])}, op volgorde van prijs. Prijzen van ICI Paris XL op {datum_nl(lijstjes.DATUM)}.</p>
  <ol class="lijst">{rijen}</ol>
</section>
{slot_html(base, "Liever op maat?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
        write_page(path, base_page(f'{l["title"]} | ParfumPicker.nl', f'{l["kort"]} Een lijstje van {n} parfums met prijzen van de winkel.', content, path, active_nav="lijstjes"))

def build_cadeau_inspiratie():
    path = "/cadeau-inspiratie/"
    base = depth_base(path)
    eerste = next((a for a in ARTICLES if a.get("uitgelicht")), ARTICLES[0])
    rest = [a for a in ARTICLES if a is not eerste]
    def kaart(a, groot=False):
        foto = foto_html(a["foto"], "(min-width: 900px) 30vw, 100vw", base) if a.get("foto") else ""
        return f'''<a class="art-kaart{" art-kaart--groot" if groot else ""}" href="{rel("/cadeau-inspiratie/" + a["slug"] + "/", base)}">
  <span class="art-kaart-foto">{foto}</span>
  <span class="art-kaart-tekst">{'<span class="rubriek">Uitgelicht</span>' if groot else ""}<span class="art-kaart-titel">{esc(a["title"])}</span><span class="art-kaart-kort">{esc(a["excerpt"])}</span><span class="leestijd">{a["minuten"]} minuten lezen</span></span>
</a>'''
    kaarten = "\n".join(kaart(a) for a in rest)
    lijsten = "\n".join(lijstje_kaart_html(l, base) for l in lijstjes.LIJSTJES)
    content = f'''
{pagina_kop("Cadeau-inspiratie", "Kant-en-klare lijstjes en praktische gidsen om zonder gedoe het juiste parfumcadeau te kiezen.")}
<section class="breed lijstjes-blok" id="lijstjes" aria-labelledby="lijstjes-kop">
  <h2 id="lijstjes-kop" class="blok-kop">Kant-en-klare lijstjes</h2>
  <ul class="lijstjes lijstjes--licht" role="list">
{lijsten}
  </ul>
</section>
<section class="breed artikelen-blok" id="artikelen" aria-labelledby="artikelen-kop">
  <h2 id="artikelen-kop" class="blok-kop">Gidsen om te lezen</h2>
  {kaart(eerste, True)}
  <div class="art-grid">
{kaarten}
  </div>
</section>
{slot_html(base, "Liever een advies op maat?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
    html_out = base_page("Cadeau-inspiratie | ParfumPicker.nl", "Lijstjes en praktische artikelen over het kiezen van het perfecte parfumcadeau.", content, path)
    write_page(path, html_out)

    for i, a in enumerate(ARTICLES):
        apath = f'/cadeau-inspiratie/{a["slug"]}/'
        abase = depth_base(apath)
        foto = foto_html(a["foto"], "(min-width: 900px) 40vw, 100vw", abase, eager=True) if a.get("foto") else ""
        acontent = f'''
{pagina_kop(esc(a["title"]), "", f'<a class="terug-link" href="{rel("/cadeau-inspiratie/#artikelen", abase)}">&larr; Artikelen</a>', foto)}
<section class="breed prose artikel">{artikel_body(a, abase)}</section>
{slot_html(abase, "Zelf proberen?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
        ahtml = base_page(f'{a["title"]} | ParfumPicker.nl', a["excerpt"], acontent, apath, active_nav="artikelen")
        write_page(apath, ahtml)

build_hoe_het_werkt()
build_over_ons()
build_faq()
build_lijstjes()
build_cadeau_inspiratie()
print("subpaginas geschreven")

# ---------- sitemap & robots (blijven absolute site-URLs, dit is voor Google, niet voor lokaal bekijken) ----------
def build_sitemap():
    static_paths = ["/", "/voor-haar/", "/voor-hem/", "/hoe-het-werkt/", "/over-ons/", "/faq/", "/privacy/", "/cadeau-inspiratie/"]
    static_paths += [f'/cadeau-inspiratie/{a["slug"]}/' for a in ARTICLES]
    static_paths += [f'/lijstjes/{l["slug"]}/' for l in lijstjes.LIJSTJES]
    perfume_paths = [f'/parfums/{p["id"]}/' for p in PERFUMES]
    all_paths = static_paths + perfume_paths
    urls = "\n".join(f'  <url><loc>{SITE_URL}{p}</loc></url>' for p in all_paths)
    xml = f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n'
    with open(os.path.join(DIST, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(xml)
    print(f"sitemap.xml geschreven met {len(all_paths)} URLs")

def build_robots():
    txt = f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n"
    with open(os.path.join(DIST, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(txt)
    print("robots.txt geschreven")

build_sitemap()
build_robots()
