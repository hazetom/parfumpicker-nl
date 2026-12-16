#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ParfumPicker.nl - statische site generator (geen build-framework nodig op de hosting).
Alle interne links zijn RELATIEF (met index.html-suffix) zodat de site zowel op een
echte server als lokaal via dubbelklikken (file://) werkt."""
import json, os, re, html, shutil
import artikelen, lijstjes, uitleg

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, "dist")
DATA_FILE = os.path.join(ROOT, "data", "parfums.jsonl")
AANBOD_FILE = os.path.join(ROOT, "data", "aanbod.json")
SITE_URL = "https://parfumpicker.nl"
ASSET_VERSION = "2026-12-17-vak2"  # ophogen bij elke CSS/JS-wijziging om browsercaches te forceren te verversen

# Bronbestanden (JS, CSS, fonts, afbeeldingen) staan in src/assets en worden naar dist/assets gekopieerd.
shutil.copytree(os.path.join(ROOT, "src", "assets"), os.path.join(DIST, "assets"), dirs_exist_ok=True)

# Echte stockfoto's: uitsluitend voor marketing/sfeercontent (hero, cadeau-inspiratie,
# over-ons) waar geen claim wordt gemaakt dat dit een specifiek product is.
MARKETING_PHOTOS = [
    "https://images.unsplash.com/photo-1622618991746-fe6004db3a47?fm=jpg&q=70&w=700&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1543422655-ac1c6ca993ed?fm=jpg&q=70&w=700&auto=format&fit=crop",
]
HERO_PHOTO = "https://images.unsplash.com/photo-1622618991746-fe6004db3a47?fm=jpg&q=75&w=1200&auto=format&fit=crop"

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

# ---------- relatieve links ----------
def depth_base(path):
    segs = [s for s in path.split("/") if s]
    return "../" * len(segs)

def rel(target, base):
    """Zet een absoluut site-pad (bv. '/wizard/', '/assets/css/style.css', '/#top10')
    om naar een relatief pad t.o.v. de huidige pagina, met index.html-suffix voor mappen."""
    if target.startswith("/#"):
        return base + "index.html" + target[1:]
    if target == "/":
        return base + "index.html"
    t = target.lstrip("/")
    last = t.rsplit("/", 1)[-1]
    if "." in last:  # bestand met extensie: assets/css/style.css, sitemap.xml, ...
        return base + t
    if not t.endswith("/"):
        t += "/"
    return base + t + "index.html"

# ---------- iconen (stroke-based, currentColor) ----------
ICONS = {
"tag": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12.6 2.6H4a1.4 1.4 0 0 0-1.4 1.4v8.6c0 .4.2.7.4 1l9 9c.5.6 1.5.6 2 0l7.6-7.6c.6-.5.6-1.5 0-2l-9-9c-.3-.2-.6-.4-1-.4Z"/><circle cx="7.6" cy="7.6" r="1.4"/></svg>',
"search": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8" stroke-linecap="round"/></svg>',
"tap": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12V5a1.5 1.5 0 0 1 3 0v6"/><path d="M12 11V4a1.5 1.5 0 0 1 3 0v7"/><path d="M15 11.5V6a1.5 1.5 0 0 1 3 0v9c0 4-2.5 7-6.5 7-3 0-4.3-1-6-3l-3-4.3c-.6-.9-.3-2 .6-2.5.8-.4 1.7-.2 2.3.5L8 15"/></svg>',
"user": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.4-3.8 4.2-5.6 7.5-5.6s6.1 1.8 7.5 5.6" stroke-linecap="round"/></svg>',
"card": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="5.5" width="19" height="13" rx="2.2"/><path d="M2.5 10h19" /><path d="M6 14.5h4" stroke-linecap="round"/></svg>',
"shield": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l7 3v5.5c0 4.6-3 8.3-7 9.5-4-1.2-7-4.9-7-9.5V6l7-3Z"/><path d="M9 12l2 2 4-4" stroke-linecap="round"/></svg>',
"gift": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="9" width="18" height="4.2" rx="1"/><rect x="4.4" y="13.2" width="15.2" height="8" rx="1"/><path d="M12 9v12.2"/><path d="M12 9c-1.2-3-3-4.6-4.6-4.6a2.2 2.2 0 0 0 0 4.6Z"/><path d="M12 9c1.2-3 3-4.6 4.6-4.6a2.2 2.2 0 0 1 0 4.6Z"/></svg>',
"chat": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5.5h16a1 1 0 0 1 1 1V15a1 1 0 0 1-1 1H9l-4.5 4V16H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1Z"/></svg>',
"lock": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
"check": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6"/></svg>',
"arrow": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
"leaf": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 19c8-1 14-6 15-15C10 5 5 11 4 19Z"/><path d="M6 18c3-4 6-7 12-12"/></svg>',
"compass": '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M15 9l-2 6-6 2 2-6 6-2Z" stroke-linejoin="round"/></svg>',
"star": '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.6 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9 2.9-6Z"/></svg>',
}
def icon(name):
    return ICONS.get(name, "")

def esc(s):
    return html.escape(str(s), quote=True)

def marketing_photo_html(seed_or_index, alt=""):
    """Real stock photography for marketing/mood content only (hero, cadeau-
    inspiratie, over-ons). Never used to represent a specific named product -
    see bottle_visual_html() for that."""
    idx = seed_or_index if isinstance(seed_or_index, int) else sum(ord(c) for c in (seed_or_index or ""))
    src = MARKETING_PHOTOS[idx % len(MARKETING_PHOTOS)]
    return f'<img class="bottle-photo" src="{src}" alt="{esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="700" height="467">'

# ---------- productillustraties (geen echte foto's - zie afbeelding_url voor de
# affiliate-fallback zodra we die hebben) ----------
FAMILY_TINT = {
    "Fris": ("#BFE3DE", "#5FA79E"),
    "Amber": ("#F0D9B5", "#C2833F"),
    "Houtachtig": ("#DCD3C1", "#8C7355"),
    "Bloemig": ("#F2D9E6", "#C97AA0"),
}
SHAPE_COUNT = 6

def shape_index(id_seed):
    """Stable per-id shape pick (0-5). Not Python's hash() - that's randomized
    per-process (PYTHONHASHSEED) and would disagree with wizard.js's mirror
    of this same rule on every page load."""
    if not id_seed:
        return 0
    return sum(ord(c) for c in id_seed) % SHAPE_COUNT

def bottle_svg(familie_hoofd="Fris", id_seed="", w=140, h=180):
    light, dark = FAMILY_TINT.get(familie_hoofd, FAMILY_TINT["Fris"])
    shape = shape_index(id_seed)
    if shape == 1:
        # tall narrow capsule
        body = f'<path d="M70 30c-12 0-22 4-22 16v112c0 10 10 18 22 18s22-8 22-18V46c0-12-10-16-22-16Z" fill="{light}" stroke="{dark}" stroke-width="2"/>'
        cap = '<rect x="58" y="16" width="24" height="14" rx="3" fill="#ccc"/><rect x="54" y="4" width="32" height="14" rx="4" fill="#3a3a3a"/>'
        label = f'<rect x="54" y="86" width="32" height="40" rx="4" fill="#FDFCFB" opacity=".78"/><rect x="58" y="96" width="24" height="4" rx="2" fill="{dark}" opacity=".55"/><rect x="58" y="104" width="16" height="4" rx="2" fill="{dark}" opacity=".35"/>'
    elif shape == 2:
        # squat rounded flacon
        body = f'<rect x="20" y="32" width="100" height="118" rx="35" fill="{light}" stroke="{dark}" stroke-width="2"/>'
        cap = '<rect x="50" y="20" width="20" height="12" rx="3" fill="#ccc"/><rect x="46" y="10" width="28" height="12" rx="4" fill="#3a3a3a"/>'
        label = f'<rect x="35" y="70" width="70" height="50" rx="6" fill="#FDFCFB" opacity=".78"/><rect x="45" y="85" width="50" height="4" rx="2" fill="{dark}" opacity=".55"/><rect x="45" y="97" width="34" height="4" rx="2" fill="{dark}" opacity=".35"/>'
    elif shape == 3:
        # faceted / angular shoulders
        body = f'<path d="M48 32h44l14 20v92c0 10-8 18-18 18H52c-10 0-18-8-18-18V52Z" fill="{light}" stroke="{dark}" stroke-width="2"/>'
        cap = '<rect x="58" y="18" width="24" height="16" rx="2" fill="#ccc"/><rect x="54" y="6" width="32" height="14" rx="3" fill="#3a3a3a"/>'
        label = f'<rect x="34" y="76" width="72" height="48" rx="4" fill="#FDFCFB" opacity=".78"/><rect x="42" y="88" width="50" height="4" rx="2" fill="{dark}" opacity=".55"/><rect x="42" y="98" width="34" height="4" rx="2" fill="{dark}" opacity=".35"/>'
    elif shape == 4:
        # slim cylinder
        body = f'<rect x="42" y="36" width="56" height="124" rx="12" fill="{light}" stroke="{dark}" stroke-width="2"/>'
        cap = '<rect x="58" y="20" width="24" height="16" rx="3" fill="#ccc"/><rect x="54" y="8" width="32" height="14" rx="4" fill="#3a3a3a"/>'
        label = f'<rect x="46" y="82" width="48" height="46" rx="4" fill="#FDFCFB" opacity=".78"/><rect x="52" y="94" width="36" height="4" rx="2" fill="{dark}" opacity=".55"/><rect x="52" y="104" width="24" height="4" rx="2" fill="{dark}" opacity=".35"/>'
    elif shape == 5:
        # hourglass / pinched waist
        body = f'<path d="M34 34c0-4 3-6 7-6h58c4 0 7 2 7 6v26c0 8-16 14-16 36s16 28 16 36v26c0 4-3 6-7 6H41c-4 0-7-2-7-6v-26c0-8 16-14 16-36S34 68 34 60Z" fill="{light}" stroke="{dark}" stroke-width="2"/>'
        cap = '<rect x="58" y="14" width="24" height="16" rx="3" fill="#ccc"/><rect x="54" y="2" width="32" height="14" rx="4" fill="#3a3a3a"/>'
        label = f'<rect x="40" y="70" width="60" height="42" rx="4" fill="#FDFCFB" opacity=".78"/><rect x="48" y="80" width="44" height="4" rx="2" fill="{dark}" opacity=".55"/><rect x="48" y="90" width="30" height="4" rx="2" fill="{dark}" opacity=".35"/>'
    else:
        # classic flask
        body = f'<path d="M36 34h40c6 0 10 5 10 11v96c0 8-6 14-14 14H40c-8 0-14-6-14-14V45c0-6 4-11 10-11Z" fill="{light}" stroke="{dark}" stroke-width="2"/>'
        cap = '<rect x="44" y="18" width="24" height="16" rx="3" fill="#ccc"/><rect x="40" y="6" width="32" height="16" rx="4" fill="#3a3a3a"/>'
        label = f'<rect x="26" y="70" width="60" height="50" rx="4" fill="#FDFCFB" opacity=".78"/><rect x="32" y="82" width="48" height="4" rx="2" fill="{dark}" opacity=".55"/><rect x="32" y="92" width="34" height="4" rx="2" fill="{dark}" opacity=".35"/>'
    return f'<svg viewBox="0 0 140 180" width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg">{cap}{body}{label}</svg>'

# Generic (non-brand-specific) product photos for heren/dames, shown with an
# explicit "Geen productfoto gevonden" label so it never reads as a photo of
# the specific bottle - chosen over the abstract SVG illustration because
# user testing (3 mockups) preferred a real bottle silhouette over an
# invented shape. No unisex photo exists, so unisex still falls back to the
# SVG illustration below.
FALLBACK_PHOTO = {"heren": "/assets/img/fallback-heren.jpg", "dames": "/assets/img/fallback-dames.jpg"}

def bottle_visual_html(p, w=140, h=180, base="", lui=True):
    """Product visual for one specific perfume. Uses a real affiliate product
    photo once p['afbeelding_url'] is set (see data/parfums.jsonl); until then,
    a generic gendered fallback photo (explicitly labeled - see FALLBACK_PHOTO)
    for heren/dames, or the illustration for unisex."""
    url = p.get("afbeelding_url")
    if url:
        fb = FALLBACK_PHOTO.get(p.get("geslacht"))
        fb_attr = f' data-fallback="{rel(fb, base)}"' if fb else ""
        laden = ' loading="lazy"' if lui else ' fetchpriority="high"'
        return f'<img class="bottle-photo" src="{esc(url)}" alt="{esc(p["naam"])}"{laden} decoding="async" referrerpolicy="no-referrer" width="{w}" height="{h}"{fb_attr}>'
    fallback = FALLBACK_PHOTO.get(p.get("geslacht"))
    laden = ' loading="lazy"' if lui else ""
    if fallback:
        return (f'<img class="bottle-photo bottle-photo-fallback" src="{rel(fallback, base)}" alt="{esc(p["naam"])}"{laden} decoding="async" width="{w}" height="{h}">'
                f'<span class="photo-label">Geen productfoto gevonden</span>')
    return bottle_svg(p.get("familie_hoofd", "Fris"), p.get("id", ""), w=w, h=h)

print(f"Dataset geladen: {len(PERFUMES)} parfums")

# ---------- layout ----------
NAV_LINKS = [
    ("/hoe-het-werkt/", "Hoe het werkt"),
    ("/cadeau-inspiratie/", "Cadeau-inspiratie"),
    ("/over-ons/", "Over ons"),
    ("/faq/", "FAQ"),
]

def header_html(base, active=""):
    def _link(href, label):
        cur = ' aria-current="page"' if active == href else ""
        return f'<a href="{rel(href, base)}"{cur}>{label}</a>'
    links = "\n".join(_link(href, label) for href, label in NAV_LINKS)
    mobile_links = "\n".join(_link(href, label) for href, label in NAV_LINKS)
    return f'''<header class="site-header">
  <div class="inner">
    <a href="{rel("/", base)}" class="logo"><img src="{rel("/assets/img/logo.svg", base)}" alt="" width="38" height="38">ParfumPicker</a>
    <nav class="nav-links">{links}</nav>
    <div class="header-actions">
      <a href="{rel("/", base)}" class="btn btn-primary" data-start>Start ParfumPicker</a>
      <button class="hamburger" onclick="document.getElementById('mobileNav').classList.add('open')" aria-label="Menu openen">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
    </div>
  </div>
</header>
<div class="mobile-nav" id="mobileNav">
  <div class="panel">
    <button class="close" onclick="document.getElementById('mobileNav').classList.remove('open')" aria-label="Sluiten">&times;</button>
    {mobile_links}
    <a href="{rel("/", base)}" class="btn btn-primary btn-block" data-start>Start ParfumPicker</a>
  </div>
</div>'''

FOOTER_TRUST = [
    ("shield", "Eerlijk & onafhankelijk", "We sturen op match, niet op populariteit of prijs."),
    ("lock", "Geen account, geen cookies", "We slaan je antwoorden niet op."),
    ("gift", "Perfect als cadeau", "Je ziet waarom een geur bij iemand past."),
    ("chat", "Vragen?", "We staan klaar om je te helpen."),
]

def footer_html(base):
    trust_items = "\n".join(
        f'''<div class="item"><div class="icon">{icon(i)}</div><div><strong>{esc(t)}</strong><span>{esc(d)}</span></div></div>'''
        for i, t, d in FOOTER_TRUST
    )
    return f'''<div class="footer-trust"><div class="container grid">{trust_items}</div></div>
<footer class="site-footer">
  <div class="container">
    <div class="cols">
      <div>
        <a href="{rel("/", base)}" class="logo" style="margin-bottom:10px"><img src="{rel("/assets/img/logo.svg", base)}" alt="" width="32" height="32">ParfumPicker</a>
        <p style="max-width:36ch">Gratis, eerlijk parfumadvies voor iedereen die een geurcadeau zoekt en zelf geen parfumkennis heeft. Geen account, geen abonnement.</p>
      </div>
      <div><h4>ParfumPicker</h4><ul>
        <li><a href="{rel("/hoe-het-werkt/", base)}">Hoe het werkt</a></li>
        <li><a href="{rel("/over-ons/", base)}">Over ons</a></li>
        <li><a href="{rel("/faq/", base)}">FAQ</a></li>
        <li><a href="{rel("/privacy/", base)}">Privacy</a></li>
      </ul></div>
      <div><h4>Ontdekken</h4><ul>
        <li><a href="{rel("/", base)}">Start ParfumPicker</a></li>
        <li><a href="{rel("/cadeau-inspiratie/", base)}">Cadeau-inspiratie</a></li>
        <li><a href="{rel("/#top10", base)}">Bekende geuren</a></li>
      </ul></div>
      <div><h4>Contact</h4><ul>
        <li><a href="mailto:hallo@parfumpicker.nl">hallo@parfumpicker.nl</a></li>
      </ul></div>
    </div>
    <div class="footer-bottom">
      <span>&copy; 2026 ParfumPicker.nl</span>
      <span>Gemaakt in Nederland &middot; Onafhankelijk parfumadvies</span>
    </div>
  </div>
</footer>'''

def base_page(title, description, content, path="/", noindex=False, active_nav="", extra_head="", hero=""):
    base = depth_base(path)
    canonical = SITE_URL + path
    robots = '<meta name="robots" content="noindex,follow">' if noindex else ""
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
<link rel="preload" href="{rel("/assets/fonts/Geist-Regular.woff2", base)}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{rel("/assets/fonts/Geist-SemiBold.woff2", base)}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{rel("/assets/css/style.css", base)}?v={ASSET_VERSION}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canonical}">
{extra_head}
</head>
<body>
{header_html(base, active_nav)}
{body_inhoud(hero, content, base)}
<script src="{rel("/assets/js/main.js", base)}?v={ASSET_VERSION}" defer></script>
</body>
</html>'''

def body_inhoud(hero, content, base):
    """Gewone pagina: inhoud plus voet. Homepage: de hero met de wizard staat los, de rest van de
    pagina (met de voet) staat in #home-rest, zodat de wizard die als geheel kan verbergen."""
    if not hero:
        return f"<main>{content}</main>" + chr(10) + footer_html(base)
    return f'''<main id="home">
{hero}
<div id="home-rest">
{content}
{footer_html(base)}
</div>
</main>'''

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

with open(os.path.join(ROOT, "data", "top10.json"), encoding="utf-8") as f:
    _top10 = json.load(f)
    TOP10_IDS = _top10["ids"]                    # heren
    TOP10_DAMES = _top10.get("ids_dames", [])   # dames

# ---------- componenten ----------
TRUST_ROW = [
    ("tag", "Gratis", "Helemaal gratis, zonder verborgen kosten."),
    ("search", f"Slim algoritme, {len(PERFUMES)} geuren", "We vergelijken ze allemaal, in een paar seconden."),
    ("tap", "Klaar in enkele klikken", "Snel, simpel en toegankelijk."),
    ("user", "Geen account nodig", "Geen registratie, geen gedoe."),
    ("card", "Geen abonnement", "Geen onverwachte kosten, ooit."),
]

def trust_row_html():
    items = "\n".join(
        f'''<div class="trust-item"><div class="icon">{icon(i)}</div><div><strong>{esc(t)}</strong><span>{esc(d)}</span></div></div>'''
        for i, t, d in TRUST_ROW
    )
    return f'<section class="trust-row"><div class="container grid">{items}</div></section>'

def steps_html():
    return '''<section class="steps container" id="hoe-werkt-het">
  <h2>Zo werkt het</h2>
  <p class="steps-prose">Je beantwoordt zes korte vragen: voor wie je zoekt, of je een geur kent die diegene draagt, hoe je de persoon zou omschrijven, hoe opvallend het mag zijn, wanneer het gedragen wordt en je budget. Daarna wegen we elk parfum en zie je bij de uitkomst precies waarom er één bovenaan staat.</p>
</section>'''

def explainer_html(base):
    return f'''<section class="explainer container" id="hoe-werkt-het">
  <div class="explainer-grid">
    <div class="explainer-col">
      <h2>Zo werkt de wizard</h2>
      <p class="explainer-prose">Je beantwoordt een paar simpele vragen: voor wie je een parfum zoekt en hoe je die persoon zou omschrijven. Ken je al een merk dat diegene mooi vindt? Dan vullen we dat aan met details over hoe opvallend de geur mag zijn, wanneer hij gedragen wordt en je budget. Binnen een minuut zetten we al je antwoorden om in persoonlijk parfumadvies, m&eacute;t een duidelijke uitleg waarom elke geur past.</p>
    </div>
    <div class="explainer-col">
      <h2>Liever meteen een populaire aanrader?</h2>
      <p class="explainer-prose">Geen zin in vragen en gewoon een topper scoren? We hebben ook kant-en-klare lijstjes: van de tien meest gedragen geuren tot verrassende toppers die niet iedereen draagt.</p>
      <div class="explainer-cta-row">
        <a href="{rel("/#top10", base)}" class="btn btn-outline">Bekende geuren</a>
        <a href="{rel("/cadeau-inspiratie/", base)}" class="btn btn-outline">Alle toplijstjes</a>
      </div>
    </div>
  </div>
</section>'''

def perfume_card_html(p, base, rank=None, badge=None):
    rank_html = f'<div class="rank{" top" if rank == 1 else ""}">{rank}</div>' if rank else ""
    badge_html = f'<div class="badge">{esc(badge)}</div>' if badge else ""
    return f'''<article class="perfume-card">
  {rank_html}{badge_html}
  <div class="bottle">{bottle_visual_html(p, base=base)}</div>
  <h3>{esc(p["naam"])}</h3>
  <div class="meta">{esc(p["merk"])} &middot; {esc(p["concentratie"])}</div>
  <p>{esc(p["beschrijving"][:70])}{"…" if len(p["beschrijving"])>70 else ""}</p>
  <a class="details-link" href="{rel('/parfums/'+p['id']+'/', base)}">Bekijk details {icon('arrow')}</a>
</article>'''

# ---------- gegevens voor de wizard ----------
# Eén los, cachebaar bestand: dist/assets/data/bronnen.js met window.PP_BRONNEN = { parfums, aanbod,
# accordMap, kloonmerken }, dezelfde vorm als tools/maak-voorbeelden.js aan de engine geeft. Alleen /wizard/
# laadt het. Velden die engine en uitkomst niet lezen laten we weg; de controle (tools/audit/wizard-check.js)
# vergelijkt de uitvoer in de browser met explain() in Node op de volledige data.
BRON_WEG_PARFUM = ("jaar", "familie_sub", "longevity", "cadeau_gelegenheid")
BRON_WEG_MAAT = ("ean",)

def _lees_json(naam):
    with open(os.path.join(ROOT, "data", naam), encoding="utf-8") as f:
        return json.load(f)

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
    bronnen = {"parfums": parfums, "aanbod": aanbod, "accordMap": _lees_json("accord-map.json"), "kloonmerken": _lees_json("kloonmerken.json")}
    tekst = "window.PP_BRONNEN=" + json.dumps(bronnen, ensure_ascii=False, separators=(",", ":")) + ";" + chr(10)
    map_ = os.path.join(DIST, "assets", "data")
    os.makedirs(map_, exist_ok=True)
    with open(os.path.join(map_, "bronnen.js"), "w", encoding="utf-8", newline="") as f:
        f.write(tekst)
    return hashlib.sha1(tekst.encode("utf-8")).hexdigest()[:10]

BRONNEN_VERSIE = write_bronnen()

def te_koop_aantal():
    """Hoeveel parfums nu te koop zijn, met dezelfde regel als de engine: minstens één maat op voorraad met een prijs."""
    aanbod = _lees_json("aanbod.json")
    n = 0
    for p in PERFUMES:
        a = aanbod.get("parfums", {}).get(p["id"])
        if a and any(m.get("voorraad", 0) > 0 and m.get("prijs", 0) > 0 for m in a.get("maten", [])):
            n += 1
    return n, aanbod.get("winkel", ""), aanbod.get("bijgewerkt", "")

MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"]
def datum_nl(iso):
    j, m, d = (int(x) for x in iso.split("-"))
    return f"{d} {MAANDEN[m - 1]}"

HERO_KEUZES = [
    ("haar", "Een cadeau voor haar", "Ook als je haar smaak half kent", "gift"),
    ("hem", "Een cadeau voor hem", "Ook als je zijn smaak half kent", "gift"),
    ("zelf", "Voor mezelf", "Je eigen smaak, of iets nieuws", "flacon"),
]
LENS = {
    "gift": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 13.5h20v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M4.5 9.5h23v4h-23z"/><path d="M16 9.5v19"/><path d="M16 9.5c-1.6-3.8-6.6-5.6-7.4-2.6-.6 2.3 3.8 2.6 7.4 2.6zM16 9.5c1.6-3.8 6.6-5.6 7.4-2.6.6 2.3-3.8 2.6-7.4 2.6z"/></svg>',
    "flacon": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12.5 4.5h7v4h-7z"/><path d="M14 8.5v3M18 8.5v3"/><path d="M9.5 11.5h13a2 2 0 0 1 2 2v12a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-12a2 2 0 0 1 2-2z"/><path d="M11 19.5c3-1.6 7-1.6 10 0"/></svg>',
}
CHEVRON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>'
SLUIT = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'

def hero_html(base):
    """De hero is vraag 1 van de wizard: statische HTML met echte radioknoppen, direct zichtbaar.
    Na een keuze laadt de wizard (als dat nog niet gebeurd was) en groeit de hero uit tot het podium."""
    totaal = len(PERFUMES)
    koop, winkel, datum = te_koop_aantal()
    keuzes = "\n".join(
        f'''      <li><button type="button" class="hkeuze" data-voor="{w}"><span class="lens" aria-hidden="true">{LENS[ic]}</span><span class="hkeuze-tekst"><b>{esc(t)}</b><small>{esc(sub)}</small></span><span class="hkeuze-pijl" aria-hidden="true">{CHEVRON}</span></button></li>'''
        for w, t, sub, ic in HERO_KEUZES)
    return f'''<section class="podium" id="wizard" aria-labelledby="hero-kop">
  <div class="podium-licht" aria-hidden="true"><i class="licht-prisma"></i><i class="licht-straal"></i><i class="licht-fam"></i></div>
  <div class="hero" id="hero">
    <p class="eyebrow"><span class="eyebrow-stip" aria-hidden="true"></span>Gratis keuzehulp, zonder account</p>
    <h1 id="hero-kop" class="hero-titel" tabindex="-1">Voor wie zoek je een parfum?</h1>
    <p class="lead">Zes korte vragen, ongeveer een minuut. Daarna zie je welk parfum het best past, en waarom.</p>
    <ul class="hero-keuzes" aria-labelledby="hero-kop">
{keuzes}
    </ul>
    <p class="feit"><span class="feit-stip" aria-hidden="true"></span><span><b data-bron="parfums.jsonl">{totaal}</b> parfums in de weging, <b data-bron="aanbod.json">{koop}</b> direct te koop bij {esc(winkel)} (prijzen van <span data-bron="aanbod.json">{datum_nl(datum)}</span>)</span></p>
    <noscript><p class="feit">De vragen en de berekening draaien in je browser. Zet JavaScript aan om te beginnen.</p></noscript>
  </div>
  <div class="wz-balk" id="wz-balk" hidden>
    <div class="wz-voortgang"><p class="wz-stap" id="wz-stap"></p><span class="wz-buis" aria-hidden="true"><i id="wz-lijn"></i></span></div>
    <a class="wz-sluit" id="wz-sluit" href="{rel("/", base)}" aria-label="Sluiten en terug naar het begin">{SLUIT}</a>
  </div>
  <div id="wz" class="wz-main" tabindex="-1" hidden></div>
</section>
<div class="sr-only" id="wz-meld" aria-live="polite"></div>'''

FAMILIE_KLEUR = [("Bloemig", "roz&eacute;"), ("Amber", "amber"), ("Fris", "zeegroen"), ("Houtachtig", "cognac")]

def euro(v):
    return "€ " + f"{v:.2f}".replace(".", ",")

FAMILIES = ("Bloemig", "Amber", "Fris", "Houtachtig")
def fam_klasse(f):
    return "fam-" + (f.lower() if f in FAMILIES else "overig")

def kleur_sectie_html(base):
    """Zo werkt het: de vier families als buisjes met het echte aantal parfums, daaronder de zes
    criteria met hun gewicht en, ingeklapt, een rekenvoorbeeld met twee echte geuren (uitleg.py)."""
    tel = {}
    for p in PERFUMES:
        tel[p.get("familie_hoofd")] = tel.get(p.get("familie_hoofd"), 0) + 1
    hoogste = max(tel.get(f, 0) for f, _ in FAMILIE_KLEUR) or 1
    flesjes = "\n".join(
        f'''      <li class="flesje-item"><span class="flesje fam-{f.lower()}" style="--h:{tel.get(f, 0) / hoogste * 0.86:.3f}" aria-hidden="true"><span class="flesje-sap"></span><span class="flesje-glans"></span></span><span class="flesje-naam">{f}</span><span class="flesje-aantal"><b data-bron="parfums.jsonl">{tel.get(f, 0)}</b> parfums</span><span class="flesje-kleur">{k}</span></li>'''
        for f, k in FAMILIE_KLEUR)
    return f'''<section class="home-sectie kleur uitleg" id="hoe-werkt-het" aria-labelledby="kleur-kop">
  <div class="container">
    <div class="kleur-grid">
      <div class="kleur-tekst">
      {uitleg.kop_html()}
      </div>
      <ul class="flesjes" id="geurfamilies" aria-label="Aantal parfums per geurfamilie">
{flesjes}
      </ul>
    </div>
    <div class="uitleg-onder">
      <h3 class="uitleg-kop">Waar elk parfum punten voor krijgt</h3>
      {uitleg.criteria_html()}
      {uitleg.meer_html()}
      <a class="tekstlink" href="{rel("/hoe-het-werkt/", base)}">Hoe wij rekenen en verdienen {icon('arrow')}</a>
    </div>
  </div>
</section>'''

# Een getekende kop per artikel, in de kleuren van de geurfamilies: een woord en een paar glazen
# flesjes. Geen stockfoto's. Per slug een familie en een woord; onbekende slugs krijgen er een op volgorde.
ARTIKEL_BEELD = {
    "parfum-cadeau-kiezen-zonder-kennis": ("bloemig", "Voor wie?"),
    "wat-betekent-edt-edp-parfum": ("amber", "EDT EDP"),
    "hoe-lang-blijft-parfum-ruiken": ("fris", "Uren"),
    "geurfamilies-uitgelegd": ("alle", "Families"),
    "parfum-gekregen-niet-lekker": ("houtachtig", "Ruilen?"),
}
_FAM_RIJ = ("bloemig", "amber", "fris", "houtachtig")

def artikel_beeld_html(a, i=0, groot=False):
    fam, woord = ARTIKEL_BEELD.get(a["slug"], (_FAM_RIJ[i % 4], a["title"].split()[0]))
    hoogtes = (0.42, 0.78, 0.58, 0.9)
    if fam == "alle":
        fams = _FAM_RIJ
    else:
        fams = (fam, fam, fam)
    flesjes = "".join(
        f'<span class="flesje fam-{f}" style="--h:{hoogtes[(n + i) % 4]}"><span class="flesje-sap"></span><span class="flesje-glans"></span></span>'
        for n, f in enumerate(fams))
    klasse = f'artikel-beeld fam-{fam if fam != "alle" else "fris"}' + (" artikel-beeld--groot" if groot else "")
    return f'<div class="{klasse}" aria-hidden="true"><span class="ab-woord">{esc(woord)}</span><span class="ab-flesjes">{flesjes}</span></div>'

def kop_flesjes_html(a, i=0):
    """Alleen de getekende flesjes van een artikel, voor rechts in de paginakop (het woord staat al in de titel)."""
    fam = ARTIKEL_BEELD.get(a["slug"], (_FAM_RIJ[i % 4], ""))[0]
    fams = _FAM_RIJ if fam == "alle" else (fam, fam, fam)
    flesjes = "".join(
        f'<span class="flesje fam-{f}" style="--h:{(0.62, 0.86, 0.5, 0.74)[(n + i) % 4]}"><span class="flesje-sap"></span><span class="flesje-glans"></span></span>'
        for n, f in enumerate(fams))
    return f'<div class="kop-flesjes" aria-hidden="true">{flesjes}</div>'

def artikel_kaart_html(a, base, i=0, uitgelicht=False):
    href = rel("/cadeau-inspiratie/" + a["slug"] + "/", base)
    kop = "h3"
    return f'''<a href="{href}" class="article-card{" article-card--uitgelicht" if uitgelicht else ""}">
{artikel_beeld_html(a, i, uitgelicht)}
<div class="art-body">{'<p class="art-label">Uitgelicht</p>' if uitgelicht else ""}<{kop}>{esc(a["title"])}</{kop}><p>{esc(a["excerpt"])}</p>
<span class="art-voet"><span class="art-minuten">{a.get("minuten", "")} minuten lezen</span><span class="details-link">Lees verder {icon("arrow")}</span></span></div></a>'''

def lijstkaart_html(l, base, i=0):
    n = len(l["parfums"])
    vanaf = min(m["prijs"] for _, m in l["parfums"]) if l["parfums"] else None
    fams = [fam_klasse(p.get("familie_hoofd")) for p, _ in l["parfums"][:3]]
    stippen = "".join(f'<i class="fam-druppel {f}"></i>' for f in fams)
    prijs = f', vanaf {euro(vanaf)}' if vanaf is not None else ""
    return f'''<a class="lijstkaart" href="{rel("/lijstjes/" + l["slug"] + "/", base)}">
  <span class="lijstkaart-stippen" aria-hidden="true">{stippen}</span>
  <span class="lijstkaart-titel">{esc(l["title"])}</span>
  <span class="lijstkaart-kort">{esc(l["kort"])}</span>
  <span class="lijstkaart-meta">{n} parfums{prijs}</span>
</a>'''

def leesvoer_html(base):
    """Artikelen en lijstjes op de homepage: één uitgelicht artikel, vier kaarten en een rij lijstjes."""
    arts = list(artikelen.ARTIKELEN)
    eerste = next((a for a in arts if a.get("uitgelicht")), arts[0] if arts else None)
    rest = [a for a in arts if a is not eerste][:4]
    kaarten = "\n".join(artikel_kaart_html(a, base, i + 1) for i, a in enumerate(rest))
    lijsten = "\n".join(lijstkaart_html(l, base, i) for i, l in enumerate(lijstjes.LIJSTJES))
    return f'''<section class="home-sectie lezen" id="lijstjes" aria-labelledby="lezen-kop">
  <div class="container">
    <div class="sectie-kop">
      <p class="eyebrow eyebrow--klein">Lijstjes en artikelen</p>
      <h2 id="lezen-kop" class="sectie-titel">Liever eerst wat lezen?</h2>
    </div>
    {artikel_kaart_html(eerste, base, 0, True) if eerste else ""}
    <div class="artikel-grid artikel-grid--vier">
{kaarten}
    </div>
    <h3 class="lijstjes-kop">Kant-en-klare lijstjes</h3>
    <div class="lijstkaarten">
{lijsten}
    </div>
    <p class="lezen-meer"><a class="tekstlink" href="{rel("/cadeau-inspiratie/", base)}">Alle artikelen en lijstjes {icon('arrow')}</a></p>
  </div>
</section>'''

# ---------- homepage ----------
def build_homepage():
    path = "/"
    base = depth_base(path)
    v = ASSET_VERSION
    # Bekende geuren: twee rijen zonder rangnummers (we hebben geen cijfers voor een volgorde).
    # Zonder js staan beide rijen onder elkaar; main.js maakt er tabbladen van.
    def bekend_rij(sleutel, label, ids):
        kaarten = "\n".join(perfume_card_html(BY_ID[i], base) for i in ids if i in BY_ID)
        return f'''<div class="bekend-rij" id="rij-{sleutel}" data-tab-paneel aria-labelledby="tab-{sleutel}">
      <h3 class="bekend-rij-kop">{label}</h3>
      <div class="perfume-scroll-wrap">
        <div class="perfume-scroll" id="scroll-{sleutel}" tabindex="0" aria-label="{label}">{kaarten}</div>
        <button type="button" class="scroll-next" aria-label="Meer geuren {label.lower()}" aria-controls="scroll-{sleutel}">{icon('arrow')}</button>
      </div>
    </div>'''
    bekend = bekend_rij("haar", "Voor haar", TOP10_DAMES) + "\n    " + bekend_rij("hem", "Voor hem", TOP10_IDS)
    # De wizard laadt pas bij de eerste interactie of op een rustig moment (main.js); zie PP_CONFIG.laad.
    cfg = json.dumps({
        "home": rel("/", base),
        "hoeHetWerkt": rel("/hoe-het-werkt/", base),
        "img": base + "assets/img/",
        "zeef": rel("/assets/js/wizard-zeef.js", base) + "?v=" + v,
        "laad": {
            "css": rel("/assets/css/wizard.css", base) + "?v=" + v,
            "js": [rel("/assets/js/" + n, base) + "?v=" + v for n in ("engine.js", "wizard.js", "wizard-uitkomst.js", "wizard-weging.js")],
            "data": base + "assets/data/bronnen.js?v=" + BRONNEN_VERSIE,
        },
    })
    extra_head = f'''<script>
(function(){{if(/[?&](stap|voor)=/.test(location.search))document.documentElement.classList.add('wz-aan','wz-laadt');}})();
window.PP_CONFIG = {cfg};
</script>'''
    content = f'''
{kleur_sectie_html(base)}

<section class="home-sectie bekend" id="top10" aria-labelledby="top10-kop" data-tabs>
  <div class="container">
    <div class="sectie-kop bekend-kop">
      <div>
        <p class="eyebrow eyebrow--klein">Ter inspiratie</p>
        <h2 id="top10-kop" class="sectie-titel">Bekende geuren</h2>
        <p class="zacht">Namen die je vast weleens bent tegengekomen.</p>
      </div>
      <div class="tabs" role="tablist" aria-label="Bekende geuren" hidden>
        <button type="button" role="tab" class="tab" id="tab-haar" aria-controls="rij-haar" aria-selected="true">Voor haar</button>
        <button type="button" role="tab" class="tab" id="tab-hem" aria-controls="rij-hem" aria-selected="false" tabindex="-1">Voor hem</button>
      </div>
    </div>
    {bekend}
  </div>
</section>

{leesvoer_html(base)}
'''
    html_out = base_page(
        title="ParfumPicker.nl: gratis parfumadvies voor het perfecte cadeau",
        description="Vind in zes korte vragen het parfum dat echt bij hem of haar past, met uitleg waarom. Gratis, geen account, geen abonnement.",
        content=content,
        path=path,
        active_nav="",
        extra_head=extra_head,
        hero=hero_html(base),
    )
    write_page(path, html_out)

print("componenten geladen")

build_homepage()
print("homepage geschreven")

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

_AANBOD = None
def koop_info(pid):
    """Wat er nu te koop is, met dezelfde regel als de engine: op voorraad en met een prijs.
    Geeft de goedkoopste maat (prijs, dan ml), het aantal maten, en winkel, datum en levertijd."""
    global _AANBOD
    if _AANBOD is None:
        _AANBOD = _lees_json("aanbod.json")
    aanbod = _AANBOD
    a = aanbod.get("parfums", {}).get(pid)
    if not a:
        return None
    maten = [m for m in a.get("maten", []) if m.get("voorraad", 0) > 0 and m.get("prijs", 0) > 0]
    if not maten:
        return None
    m = min(maten, key=lambda x: (x["prijs"], x["ml"]))
    return {"maat": m, "aantal": len(maten), "winkel": aanbod.get("winkel", ""), "datum": aanbod.get("bijgewerkt", ""), "levertijd": a.get("levertijd")}

COMMISSIE = "Via deze knop krijgen wij een kleine commissie van de winkel. Jij betaalt niets extra, en de commissie telt niet mee in de volgorde."

def build_perfume_page(p):
    path = f'/parfums/{p["id"]}/'
    base = depth_base(path)
    fk = fam_klasse(p.get("familie_hoofd"))
    notes_html = "".join(
        f'<div class="noot-kaart"><h4>{label}</h4><p>{esc(", ".join(p.get(key, [])) or "n.v.t.")}</p></div>'
        for key, label in [("noten_top","Topnoten"),("noten_hart","Hartnoten"),("noten_basis","Basisnoten")]
    )
    similar_html = ""
    for sidx, naam in enumerate(p.get("lijkt_op", [])):
        match = _find_similar_link(naam)
        if match and match["id"] != p["id"]:
            similar_html += f'<a class="perfume-card" href="{rel("/parfums/"+match["id"]+"/", base)}">' \
                             f'<div class="bottle">{bottle_visual_html(match, base=base)}</div>' \
                             f'<h3>{esc(match["naam"])}</h3><div class="meta">{esc(match["merk"])}</div></a>'
        else:
            similar_html += f'<div class="perfume-card"><div class="bottle">{bottle_svg(p.get("familie_hoofd","Fris"), p.get("id","")+naam)}</div>' \
                             f'<h3>{esc(naam)}</h3><div class="meta">Vergelijkbare geur</div></div>'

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
      <a class="btn btn-primary btn-groot pd-koopknop" href="{esc(m["url"])}" target="_blank" rel="sponsored nofollow noopener">Bekijk bij {esc(k["winkel"])} {icon('arrow')}</a>
      <p class="pd-commissie">{COMMISSIE} <a class="tekstlink-klein" href="{rel("/hoe-het-werkt/", base)}">Hoe wij rekenen en verdienen</a></p>
    </div>'''
    else:
        koop_html = '<p class="pd-geen-prijs">Geen prijs gevonden. We vonden nu geen winkel met een prijs voor dit parfum.</p>'

    # De wizard op de homepage, met dit parfum al ingevuld als bekende geur (vraag 2).
    match_href = rel("/", base) + "?geur=" + p["id"] + "&stap=1"

    content = f'''
<section class="pd-boven">
  <div class="container pd-hero">
    <div class="pd-podium {fk}">
      <span class="foto-gloed" aria-hidden="true"></span><span class="foto-vloer" aria-hidden="true"></span>
      {bottle_visual_html(p, w=400, h=500, base=base, lui=False)}
      <p class="fam-label"><i class="fam-druppel {fk}" aria-hidden="true"></i>{esc(p["familie_hoofd"])}</p>
    </div>
    <div class="pd-info">
      <h1 class="pd-naam">{esc(p["naam"])}</h1>
      <p class="pd-sub">{esc(p["merk"])} &middot; {esc(p["concentratie"])}</p>
      <p class="lead">{esc(p["beschrijving"])}</p>
      <div class="pd-tags">{_tag_list(p.get("persoonlijkheid", []))}</div>
      {koop_html}
      <div class="hero-cta">
        <a href="{match_href}" class="btn btn-glas">Check de match {icon('arrow')}</a>
        <span class="pd-cta-noot">Start de keuzehulp met {esc(p["naam"])} als geur die je kent.</span>
      </div>
    </div>
  </div>
</section>

<section class="container pd-feiten" aria-label="Kenmerken">
  <div class="spec-grid">{specs_html}</div>
  <div class="note-cols">{notes_html}</div>
  <div class="noot-kaart pd-cadeau">
    <h4>Goed cadeau bij</h4>
    {_tag_list(p.get("cadeau_gelegenheid", []))}
  </div>
</section>

{f'<section class="section bg-soft"><div class="container"><div class="section-head"><h2>Lijkt op {esc(p["naam"])}</h2><p class="sub">Vergelijkbare geuren om ook te overwegen.</p></div><div class="perfume-grid">{similar_html}</div></div></section>' if similar_html else ""}

<section class="section">
  <div class="container slot-binnen">
    <h2 class="sectie-titel sectie-titel--klein">Twijfel je nog?</h2>
    <p class="sub">Doe de gratis wizard en krijg een advies op maat, inclusief eerlijke alternatieven.</p>
    <a href="{rel("/", base)}" class="btn btn-primary" data-start>Start ParfumPicker {icon('arrow')}</a>
  </div>
</section>
'''
    title = f'{p["naam"]} ({p["merk"]}): geurprofiel en cadeautip | ParfumPicker.nl'
    desc = f'{p["naam"]} van {p["merk"]}: {p["beschrijving"]} Notenpiramide, geurfamilie en cadeautips op ParfumPicker.nl.'
    html_out = base_page(title=title, description=desc, content=content, path=path)
    write_page(path, html_out)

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

# ---------- subpagina's ----------
def pagina_kop(titel, lead="", boven="", beeld=""):
    """De kop van een inhoudspagina: hetzelfde podium van licht als de homepage, kleiner.
    Met beeld (de getekende flesjes van een artikel) staat dat rechts in de kop."""
    lead_html = f'<p class="lead">{lead}</p>' if lead else ""
    if beeld:
        return f'''<section class="pagina-kop">
  <div class="pagina-podium">
    <div class="podium-licht" aria-hidden="true"><i class="licht-prisma"></i></div>
    <div class="pagina-kop-binnen pagina-kop-binnen--beeld"><div class="pagina-kop-tekst">{boven}<h1>{titel}</h1>{lead_html}</div>{beeld}</div>
  </div>
</section>'''
    return f'''<section class="pagina-kop">
  <div class="pagina-podium">
    <div class="podium-licht" aria-hidden="true"><i class="licht-prisma"></i></div>
    <div class="pagina-kop-binnen">{boven}<h1>{titel}</h1>{lead_html}</div>
  </div>
</section>'''

def slot_html(base, titel, tekst=""):
    tekst_html = f'<p class="zacht">{tekst}</p>' if tekst else ""
    return f'''<section class="home-sectie slot">
  <div class="container slot-binnen">
    <h2 class="sectie-titel sectie-titel--klein">{titel}</h2>{tekst_html}
    <a href="{rel("/", base)}" class="btn btn-primary btn-groot" data-start>Start ParfumPicker {icon('arrow')}</a>
  </div>
</section>'''

def build_hoe_het_werkt():
    path = "/hoe-het-werkt/"
    base = depth_base(path)
    content = f'''
{pagina_kop("Hoe ParfumPicker werkt", "Geen account, geen abonnement, geen verborgen addertjes. Gewoon een eerlijk advies, in een paar minuten.")}
{steps_html()}
<section class="section container prose uitleg-pagina">
  <h2 id="zo-rekenen-we">Zo rekenen we</h2>
  <p>Je antwoorden zijn het enige waar we mee rekenen. Elk parfum krijgt punten per onderdeel dat je hebt ingevuld:</p>
  {uitleg.criteria_html()}
  <p>Sla je een vraag over, dan telt dat onderdeel niet mee. Het percentage is het deel van de punten dat een parfum haalt, naar beneden afgerond. De punten staan er altijd bij, zodat je het kunt narekenen. Bij elk parfum zie je ook wat minder goed past.</p>
  <p>Het percentage zegt hoe goed een parfum past bij wat jij invulde. Het voorspelt niet of iemand de geur ook echt lekker vindt. Ruiken blijft het beste bewijs.</p>
  {uitleg.meer_html()}
  <h2 id="wat-bovenaan-staat">Wat je bovenaan ziet</h2>
  <p>Bovenaan staan de parfums die je direct kunt kopen en die binnen je budget passen, op volgorde van hun punten. Voor het budget kijken we naar de prijs van de goedkoopste fles bij de winkel.</p>
  <p>Parfums waar we geen prijs voor vonden staan in een eigen groep, met dezelfde punten. Scoort zo'n parfum hoger dan onze eerste keuze, dan zeggen we dat erbij. Zoek je een cadeau, dan zetten we voordelige alternatieven niet bovenaan maar apart als tip. De geur die iemand al heeft laten we weg.</p>
  <h2>Waarom vragen we dit niet gewoon: &ldquo;welke geur vind jij lekker?&rdquo;</h2>
  <p>Omdat je waarschijnlijk niet voor jezelf shopt. De meeste bezoekers van ParfumPicker zoeken een cadeau voor iemand anders, een partner, ouder, vriend(in) of collega, en kennen diens neus niet uit het hoofd. Daarom vragen we vooral naar dingen die jij wél weet: hoe je die persoon zou omschrijven, hoe opvallend de geur mag zijn, en je budget.</p>
  <h2 id="zo-verdienen-we">Zo verdienen we</h2>
  <p>ParfumPicker is gratis en dat blijft zo. Bij veel parfums staat een knop naar een winkel. Koop je iets nadat je op zo'n knop hebt geklikt, dan krijgen wij een kleine vergoeding van die winkel. Jij betaalt daardoor niets extra.</p>
  <ul>
    <li>De punten komen alleen uit jouw antwoorden. Hoeveel wij ergens aan verdienen telt niet mee. Die bedragen staan niet eens in onze gegevens.</li>
    <li>Aan parfums zonder prijs verdienen we niets. We laten ze toch zien, met dezelfde punten.</li>
    <li>Prijzen veranderen. We zetten de datum erbij. De prijs in de winkel zelf is altijd de juiste.</li>
  </ul>
</section>
{slot_html(base, "Klaar om het te proberen?")}
'''
    html_out = base_page("Hoe het werkt | ParfumPicker.nl", "Zo werkt de gratis ParfumPicker-wizard: geen account, geen abonnement, gewoon een eerlijk, uitgelegd parfumadvies.", content, path, active_nav="/hoe-het-werkt/")
    write_page(path, html_out)

def build_privacy():
    path = "/privacy/"
    base = depth_base(path)
    content = f'''
{pagina_kop("Privacy", "Kort en duidelijk: wat we wel en niet van je weten.")}
<section class="section container prose">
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

build_privacy()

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
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F3F1EC;color:#0A1F1E;font:400 18px/1.6 Geist,system-ui,sans-serif}
main{max-width:30rem;margin:24px;padding:48px 32px;text-align:center;background:#FFFEFC;border-radius:34px;box-shadow:0 0 0 1px rgba(10,31,30,.05),0 30px 60px -40px rgba(10,31,30,.25)}
h1{margin:0 0 12px;font-size:clamp(30px,7vw,42px);line-height:1.1;letter-spacing:-.03em}
p{margin:0 0 28px;color:#56625F}
a{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:999px;background:linear-gradient(180deg,#0B7778 0%,#03696A 55%,#025F61 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(10,31,30,.16),0 4px 10px -6px rgba(10,31,30,.3);color:#fff;font-weight:600;font-size:16px;text-decoration:none}
a:hover{background:linear-gradient(180deg,#0A7172 0%,#025F61 60%,#015456 100%)}
a:focus-visible{outline:3px solid #0B7F80;outline-offset:3px}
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

build_404()

def build_over_ons():
    path = "/over-ons/"
    content = f'''
{pagina_kop("Over ParfumPicker", "Gemaakt voor iedereen die weleens voor een parfumschap heeft gestaan en geen idee had waar te beginnen.")}
<section class="container pagina-foto"><div class="bottle">{marketing_photo_html("over-ons", "ParfumPicker")}</div></section>
<section class="section container prose">
  <p>ParfumPicker.nl is gestart vanuit een simpele frustratie: parfum kopen als cadeau is verrassend lastig als je zelf geen parfumkenner bent. Bestaande parfumsites zijn gebouwd vóór en dóór liefhebbers, met vaktermen als "chypre" en "oosters-houtachtig" die weinig zeggen als je gewoon een leuk cadeau zoekt voor je moeder, partner of collega.</p>
  <p>Daarom bouwden we een tool die andersom werkt: jij beschrijft de persoon, wij vertalen dat naar een parfum dat past, mét uitleg waarom.</p>
  <p>We werken onafhankelijk: we sturen op match, niet op wat toevallig het duurst is of het meest in de aanbieding. Waar het kan bouwen we onze database uit en verbeteren we de aanbevelingen, altijd met hetzelfde uitgangspunt: eerlijk, gratis en zonder gedoe.</p>
</section>
'''
    html_out = base_page("Over ons | ParfumPicker.nl", "Waarom ParfumPicker bestaat: eerlijk, gratis parfumadvies voor iedereen die geen parfumkenner is.", content, path, active_nav="/over-ons/")
    write_page(path, html_out)

FAQS = [
    ("Is ParfumPicker echt helemaal gratis?", "Ja. Je betaalt niets. Koop je iets via een knop op onze site, dan krijgen wij een kleine vergoeding van de winkel. Dat kost jou niets extra en het bepaalt nooit welk parfum we aanraden. Op de pagina Hoe het werkt lees je precies hoe dat zit."),
    ("Moet ik me registreren of een e-mailadres achterlaten?", "Nee. Je kunt de wizard direct gebruiken zonder account, zonder e-mailadres."),
    ("Hoe weten jullie of een parfum echt goed past?", "We combineren data over notenpiramide, geurfamilie en stemmingen met jouw antwoorden over persoonlijkheid, sillage en budget. Bij elk resultaat leggen we uit waarom het past."),
    ("Verkopen jullie zelf parfum?", "Nee, ParfumPicker is geen webshop. We geven onafhankelijk advies; waar je het uiteindelijk koopt is aan jou."),
    ("Waarom zie ik soms een parfum die ik niet ken?", "Omdat we bewust niet alleen bestsellers tonen. Een minder bekende geur kan alsnog de beste match zijn, dat is precies waar we op sturen."),
    ("Hebben jullie ook parfum voor dames?", "Onze database wordt uitgebreid; op dit moment is het aanbod het meest volledig voor herenparfums."),
]

def build_faq():
    path = "/faq/"
    items = "".join(f'<details class="faq-item"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in FAQS)
    content = f'''
{pagina_kop("Veelgestelde vragen", "Antwoorden op de vragen die we het vaakst krijgen over ParfumPicker.")}
<section class="container prose faq-lijst">{items}</section>
'''
    html_out = base_page("Veelgestelde vragen | ParfumPicker.nl", "Antwoorden op veelgestelde vragen over ParfumPicker: gratis, geen account, onafhankelijk parfumadvies.", content, path, active_nav="/faq/")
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
    <span class="lijst-foto">{bottle_visual_html(BY_ID.get(p["id"], p), w=96, h=120, base=base)}</span>
    <span class="lijst-tekst"><strong>{esc(p["naam"])}</strong><span>{esc(p["merk"])}, {esc(p["concentratie"])}, {"voor haar" if p["geslacht"] == "dames" else "voor hem"}</span><span class="lijst-zin">{esc(p["beschrijving"])}</span></span>
    <span class="lijst-prijs"><b>{euro(m["prijs"])}</b> <span>{m["ml"]} ml</span></span>
  </a></li>''' for p, m in l["parfums"])
        n = len(l["parfums"])
        hoeveel = f'Dit zijn de {n} voordeligste van de {l["gevonden"]}' if l["gevonden"] > n else f'Dit zijn alle {n}'
        content = f'''
{pagina_kop(esc(l["title"]), esc(l["kort"]), f'<a class="terug-link" href="{rel("/cadeau-inspiratie/", base)}">&larr; Cadeau-inspiratie</a>')}
<section class="container lijst-sectie">
  <p class="zacht lijst-uitleg">{hoeveel} {esc(l["regel"])}, op volgorde van prijs. Prijzen van ICI Paris XL op {datum_nl(lijstjes.DATUM)}.</p>
  <ol class="lijst">{rijen}</ol>
</section>
{slot_html(base, "Liever op maat?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
        write_page(path, base_page(f'{l["title"]} | ParfumPicker.nl', f'{l["kort"]} Een lijstje van {n} parfums met prijzen van de winkel.', content, path, active_nav="/cadeau-inspiratie/"))

def build_cadeau_inspiratie():
    path = "/cadeau-inspiratie/"
    base = depth_base(path)
    eerste = next((a for a in ARTICLES if a.get("uitgelicht")), ARTICLES[0])
    rest = [a for a in ARTICLES if a is not eerste]
    kaarten = "\n".join(artikel_kaart_html(a, base, i + 1) for i, a in enumerate(rest))
    lijsten = "\n".join(lijstkaart_html(l, base, i) for i, l in enumerate(lijstjes.LIJSTJES))
    content = f'''
{pagina_kop("Cadeau-inspiratie", "Praktische gidsen om zonder gedoe het juiste parfumcadeau te kiezen.")}
<section class="container artikelen lezen">
  {artikel_kaart_html(eerste, base, 0, True)}
  <div class="artikel-grid artikel-grid--vier">
{kaarten}
  </div>
  <h2 class="lijstjes-kop">Kant-en-klare lijstjes</h2>
  <div class="lijstkaarten">
{lijsten}
  </div>
</section>
{slot_html(base, "Liever een advies op maat?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
    html_out = base_page("Cadeau-inspiratie | ParfumPicker.nl", "Praktische artikelen en gidsen over het kiezen van het perfecte parfumcadeau.", content, path, active_nav="/cadeau-inspiratie/")
    write_page(path, html_out)

    for i, a in enumerate(ARTICLES):
        apath = f'/cadeau-inspiratie/{a["slug"]}/'
        abase = depth_base(apath)
        acontent = f'''
{pagina_kop(esc(a["title"]), "", f'<a class="terug-link" href="{rel("/cadeau-inspiratie/", abase)}">&larr; Cadeau-inspiratie</a>', kop_flesjes_html(a, i))}
<section class="container prose artikel">{artikel_body(a, abase)}</section>
{slot_html(abase, "Zelf proberen?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
        ahtml = base_page(f'{a["title"]} | ParfumPicker.nl', a["excerpt"], acontent, apath, active_nav="/cadeau-inspiratie/")
        write_page(apath, ahtml)

build_hoe_het_werkt()
build_over_ons()
build_faq()
build_lijstjes()
build_cadeau_inspiratie()
print("subpaginas geschreven")

# ---------- sitemap & robots (blijven absolute site-URLs, dit is voor Google, niet voor lokaal bekijken) ----------
def build_sitemap():
    static_paths = ["/", "/hoe-het-werkt/", "/over-ons/", "/faq/", "/privacy/", "/cadeau-inspiratie/"]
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
