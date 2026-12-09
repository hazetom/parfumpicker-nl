#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ParfumPicker.nl - statische site generator (geen build-framework nodig op de hosting).
Alle interne links zijn RELATIEF (met index.html-suffix) zodat de site zowel op een
echte server als lokaal via dubbelklikken (file://) werkt."""
import json, os, re, html, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, "dist")
DATA_FILE = os.path.join(ROOT, "data", "parfums.jsonl")
AANBOD_FILE = os.path.join(ROOT, "data", "aanbod.json")
SITE_URL = "https://parfumpicker.nl"
ASSET_VERSION = "2026-12-09-glas4"  # ophogen bij elke CSS/JS-wijziging om browsercaches te forceren te verversen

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
    ("lock", "Jouw privacy is veilig", "We slaan niets op en delen geen gegevens."),
    ("gift", "Perfect als cadeau", "Zo kies je altijd iets dat écht bij iemand past."),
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
      </ul></div>
      <div><h4>Ontdekken</h4><ul>
        <li><a href="{rel("/", base)}">Start ParfumPicker</a></li>
        <li><a href="{rel("/cadeau-inspiratie/", base)}">Cadeau-inspiratie</a></li>
        <li><a href="{rel("/#top10", base)}">Top 10 populaire geuren</a></li>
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
    TOP10_IDS = json.load(f)["ids"]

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
        <a href="{rel("/#top10", base)}" class="btn btn-outline">Top 10 geuren</a>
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
        f'''      <label class="hkeuze" data-voor="{w}"><input type="radio" name="voor" value="{w}"><span class="lens" aria-hidden="true">{LENS[ic]}</span><span class="hkeuze-tekst"><b>{esc(t)}</b><small>{esc(sub)}</small></span><span class="hkeuze-pijl" aria-hidden="true">{CHEVRON}</span></label>'''
        for w, t, sub, ic in HERO_KEUZES)
    return f'''<section class="podium" id="wizard" aria-labelledby="hero-kop">
  <div class="podium-licht" aria-hidden="true"><i class="licht-prisma"></i><i class="licht-straal"></i><i class="licht-fam"></i></div>
  <div class="hero" id="hero">
    <p class="eyebrow"><span class="eyebrow-stip" aria-hidden="true"></span>Gratis keuzehulp, zonder account</p>
    <h1 id="hero-kop" class="hero-titel" tabindex="-1">Voor wie zoek je een parfum?</h1>
    <p class="lead">Zes korte vragen, ongeveer een minuut. Daarna zie je welk parfum het best past, en waarom.</p>
    <fieldset class="hero-keuzes" aria-labelledby="hero-kop">
{keuzes}
    </fieldset>
    <p class="feit"><span class="feit-stip" aria-hidden="true"></span><span><b data-bron="parfums.jsonl">{totaal}</b> parfums in de weging, <b data-bron="aanbod.json">{koop}</b> direct te koop bij {esc(winkel)} (prijzen van <span data-bron="aanbod.json">{datum_nl(datum)}</span>)</span></p>
    <noscript><p class="feit">De vragen en de berekening draaien in je browser. Zet JavaScript aan om te beginnen.</p></noscript>
  </div>
  <div class="wz-balk" id="wz-balk" hidden>
    <a href="{rel("/", base)}" class="logo wz-logo"><img src="{rel("/assets/img/logo.svg", base)}" alt="" width="30" height="30"><span class="wz-logo-tekst">ParfumPicker</span></a>
    <div class="wz-voortgang"><p class="wz-stap" id="wz-stap"></p><span class="wz-buis" aria-hidden="true"><i id="wz-lijn"></i></span></div>
    <a class="wz-sluit" id="wz-sluit" href="{rel("/", base)}" aria-label="Sluiten en terug naar het begin">{SLUIT}</a>
  </div>
  <div id="wz" class="wz-main" tabindex="-1" hidden></div>
</section>
<div class="sr-only" id="wz-meld" aria-live="polite"></div>'''

FAMILIE_KLEUR = [("Bloemig", "roz&eacute;"), ("Amber", "amber"), ("Fris", "zeegroen"), ("Houtachtig", "cognac")]

def kleur_sectie_html():
    """Elke geur heeft een kleur: de vier families met het echte aantal parfums per familie."""
    tel = {}
    for p in PERFUMES:
        tel[p.get("familie_hoofd")] = tel.get(p.get("familie_hoofd"), 0) + 1
    hoogste = max(tel.get(f, 0) for f, _ in FAMILIE_KLEUR) or 1
    flesjes = "\n".join(
        f'''      <li class="flesje-item"><span class="flesje fam-{f.lower()}" style="--h:{tel.get(f, 0) / hoogste * 0.86:.3f}" aria-hidden="true"><span class="flesje-sap"></span><span class="flesje-glans"></span></span><span class="flesje-naam">{f}</span><span class="flesje-aantal"><b data-bron="parfums.jsonl">{tel.get(f, 0)}</b> parfums</span><span class="flesje-kleur">{k}</span></li>'''
        for f, k in FAMILIE_KLEUR)
    return f'''<section class="home-sectie kleur" id="geurfamilies" aria-labelledby="kleur-kop">
  <div class="container kleur-grid">
    <div class="kleur-tekst">
      <p class="eyebrow eyebrow--klein">Hoe we wegen</p>
      <h2 id="kleur-kop" class="sectie-titel">Elke geur heeft een kleur.</h2>
      <p>We delen alle parfums in vier families in. Die kleur zie je terug in de uitkomst: in het licht achter de fles en in het buisje dat zich per criterium vult. Zo zie je meteen welke kant een parfum op gaat.</p>
      <p class="zacht">Elk parfum krijgt punten per criterium. Je ziet altijd hoeveel, en ook wat minder goed past.</p>
    </div>
    <ul class="flesjes" aria-label="Aantal parfums per geurfamilie">
{flesjes}
    </ul>
  </div>
</section>'''

def lijstjes_html(base):
    return f'''<section class="home-sectie" id="hoe-werkt-het">
  <div class="container duo">
    <article class="glaskaart">
      <h2>Zo werkt het</h2>
      <p>Je beantwoordt zes korte vragen: voor wie je zoekt, of je een geur kent die diegene draagt, hoe je de persoon zou omschrijven, hoe opvallend het mag zijn, wanneer het gedragen wordt en je budget. Daarna wegen we elk parfum en zie je bij de uitkomst precies waarom er &eacute;&eacute;n bovenaan staat.</p>
      <a class="tekstlink" href="{rel("/hoe-het-werkt/", base)}">Hoe wij rekenen en verdienen {icon('arrow')}</a>
    </article>
    <article class="glaskaart">
      <h2>Liever meteen een lijstje?</h2>
      <p>Geen zin in vragen? Dan zijn er kant-en-klare lijstjes: van de tien meest gedragen geuren tot gidsen per gelegenheid.</p>
      <div class="knoppenrij">
        <a href="#top10" class="btn btn-outline">Top 10 geuren</a>
        <a href="{rel("/cadeau-inspiratie/", base)}" class="btn btn-outline">Alle lijstjes en gidsen</a>
      </div>
    </article>
  </div>
</section>'''

# ---------- homepage ----------
def build_homepage():
    path = "/"
    base = depth_base(path)
    v = ASSET_VERSION
    top10 = [BY_ID[i] for i in TOP10_IDS if i in BY_ID]
    cards = "\n".join(perfume_card_html(p, base, rank=idx+1) for idx, p in enumerate(top10))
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
{kleur_sectie_html()}

<section class="home-sectie" id="top10" aria-labelledby="top10-kop">
  <div class="container">
    <div class="sectie-kop">
      <p class="eyebrow eyebrow--klein">Populair</p>
      <h2 id="top10-kop" class="sectie-titel">Top 10 populaire geuren</h2>
      <p class="zacht">Veel gedragen, en niet zonder reden.</p>
    </div>
    <div class="perfume-scroll-wrap">
      <div class="perfume-scroll" id="top10Scroll">{cards}</div>
      <button type="button" class="scroll-next" aria-label="Meer geuren tonen" onclick="document.getElementById('top10Scroll').scrollBy({{left:260, behavior:'smooth'}})">{icon('arrow')}</button>
    </div>
  </div>
</section>

{lijstjes_html(base)}

<section class="home-sectie slot">
  <div class="container slot-binnen">
    <h2 class="sectie-titel">Klaar om te kiezen?</h2>
    <p class="zacht">Zes vragen, daarna zie je welk parfum past en waarom.</p>
    <a href="#wizard" class="btn btn-primary btn-groot" data-start>Naar de eerste vraag {icon('arrow')}</a>
  </div>
</section>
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

def euro(v):
    return "€ " + f"{v:.2f}".replace(".", ",")

FAMILIES = ("Bloemig", "Amber", "Fris", "Houtachtig")
def fam_klasse(f):
    return "fam-" + (f.lower() if f in FAMILIES else "overig")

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
def pagina_kop(titel, lead="", boven=""):
    """De kop van een inhoudspagina: hetzelfde podium van licht als de homepage, kleiner."""
    lead_html = f'<p class="lead">{lead}</p>' if lead else ""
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
<section class="section container prose">
  <h2>Waarom vragen we dit niet gewoon: &ldquo;welke geur vind jij lekker?&rdquo;</h2>
  <p>Omdat je waarschijnlijk niet voor jezelf shopt. De meeste bezoekers van ParfumPicker zoeken een cadeau voor iemand anders, een partner, ouder, vriend(in) of collega, en kennen diens neus niet uit het hoofd. Daarom vragen we vooral naar dingen die jij wél weet: hoe je die persoon zou omschrijven, hoe opvallend de geur mag zijn, en je budget.</p>
  <h2 id="zo-rekenen-we">Zo rekenen we</h2>
  <p>Je antwoorden zijn het enige waar we mee rekenen. Elk parfum krijgt punten per onderdeel dat je hebt ingevuld:</p>
  <ul>
    <li>Lijkt op een geur die je noemde: hooguit 5 punten.</li>
    <li>Past bij het karakter dat je koos: hooguit 3 punten.</li>
    <li>Wist je geen geur en koos je een richting (fris, bloemig, warm of houtig): hooguit 3 punten.</li>
    <li>De sterkte: hooguit 2 punten.</li>
    <li>Het moment: 1 punt. Het seizoen: 1 punt.</li>
  </ul>
  <p>Sla je een vraag over, dan telt dat onderdeel niet mee. Het percentage is het deel van de punten dat een parfum haalt, naar beneden afgerond. De punten staan er altijd bij, zodat je het kunt narekenen. Bij elk parfum zie je ook wat minder goed past.</p>
  <p>Het percentage zegt hoe goed een parfum past bij wat jij invulde. Het voorspelt niet of iemand de geur ook echt lekker vindt. Ruiken blijft het beste bewijs.</p>
  <h2 id="wat-bovenaan-staat">Wat je bovenaan ziet</h2>
  <p>Bovenaan staan de parfums die je direct kunt kopen en die binnen je budget passen, op volgorde van hun punten. Voor het budget kijken we naar de prijs van de goedkoopste fles bij de winkel.</p>
  <p>Parfums waar we geen prijs voor vonden staan in een eigen groep, met dezelfde punten. Scoort zo'n parfum hoger dan onze eerste keuze, dan zeggen we dat erbij. Zoek je een cadeau, dan zetten we voordelige alternatieven niet bovenaan maar apart als tip. De geur die iemand al heeft laten we weg.</p>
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

ARTICLES = [
    {
        "slug": "parfum-cadeau-kiezen-zonder-kennis",
        "title": "Parfum cadeau kiezen zonder zelf verstand van parfum te hebben",
        "excerpt": "De meeste parfumgidsen gaan ervan uit dat je al weet wat een chypre-geur is. Wij niet. Hier is hoe je toch een goede keuze maakt.",
        "body": '''<p>Parfum is een van de meest gekozen cadeaus, en een van de moeilijkste om goed te doen als je zelf geen neus voor geuren hebt. Het goede nieuws: je hoeft geen kenner te zijn om een goede keuze te maken.</p>
<h2>Begin bij de persoon, niet bij de geur</h2>
<p>In plaats van te proberen "de juiste geurfamilie" te vinden, begin bij hoe je de ontvanger zou omschrijven. Stoer, elegant, speels, klassiek? Dat is veel makkelijker te bepalen dan of iemand van "aromatisch-fougère" houdt.</p>
<h2>Let op de gelegenheid</h2>
<p>Een verjaardagscadeau mag iets gedurfder zijn dan een eerste cadeau. Voor Kerst of een jubileum kan een net iets duurdere, meer luxe fles goed werken.</p>
<h2>Gebruik een tool die voor jou vertaalt</h2>
<p>Precies daarom bestaat ParfumPicker: jij beantwoordt vragen die je wél kan beantwoorden, wij vertalen dat naar een concreet advies, gratis en zonder verplichtingen.</p>''',
    },
    {
        "slug": "geurfamilies-uitgelegd",
        "title": "Geurfamilies uitgelegd: fris, houtachtig, amber en bloemig",
        "excerpt": "Vier hoofdcategorieën waarin (bijna) elk parfum past. Geen ingewikkelde vaktaal, gewoon een praktische uitleg.",
        "body": '''<p>Elk parfum valt grofweg in een van vier hoofdfamilies. Je hoeft ze niet uit je hoofd te kennen, maar een beetje gevoel ervoor helpt.</p>
<h2>Fris</h2><p>Citrus, water, groene tonen. Denkt aan een schone, actieve uitstraling, populair voor overdag en in de zomer.</p>
<h2>Houtachtig</h2><p>Cederhout, vetiver, sandelhout. Warm en aards, vaak veelzijdig genoeg voor overdag én 's avonds.</p>
<h2>Amber (voorheen "oosters")</h2><p>Vanille, kruiden, hars. Warm, soms zoet, meestal een avondkeuze.</p>
<h2>Bloemig</h2><p>Minder gangbaar bij herenparfum, maar wel aanwezig als subtiele laag in veel geuren.</p>
<p>Twijfel je nog steeds? Onze <a href="../../index.html">gratis wizard</a> vertaalt dit automatisch voor je.</p>''',
    },
    {
        "slug": "wat-betekent-edt-edp-parfum",
        "title": "Wat betekent EDT, EDP en Parfum eigenlijk?",
        "excerpt": "Die letters op het flesje zeggen meer dan je denkt: over hoe lang de geur blijft hangen én over de prijs. Kort uitgelegd.",
        "body": '''<p>Op bijna elk parfumflesje staat een afkorting: EDT, EDP, soms gewoon "Parfum". Dat is geen marketingtaal, het zegt iets concreets over wat je koopt.</p>
<h2>Het draait om concentratie</h2><p>Deze letters verwijzen naar het percentage geurolie in het flesje. Hoe meer geurolie, hoe intenser de geur ruikt en hoe langer hij blijft hangen. Eau de Toilette (EDT) zit meestal rond de 5-15%, Eau de Parfum (EDP) rond de 15-20%, en Parfum (of Extrait) kan boven de 20% zitten.</p>
<h2>Wat betekent dat in de praktijk?</h2><p>Een EDT is over het algemeen lichter en frisser, en werkt goed voor overdag of als je liever een subtiele geur draagt. Een EDP of Parfum trekt meer aandacht, houdt langer stand, vaak 6 tot 8 uur of meer, en is meestal ook duurder per flesje, al gebruik je er doorgaans ook minder van per keer.</p>
<h2>Wat betekent dit voor een cadeau?</h2><p>Voor een cadeau is dit vooral relevant als je weet hoe iemand geuren draagt. Houdt de ontvanger van een subtiele, alledaagse geur? Dan is een EDT een veilige keuze. Zoekt diegene juist iets met meer statement voor de avond of een speciale gelegenheid? Dan is een EDP of Parfum vaak een betere match.</p>
<p>Twijfel je welke concentratie bij iemand past? Onze <a href="../../index.html">gratis wizard</a> houdt hier automatisch rekening mee.</p>''',
    },
    {
        "slug": "hoe-lang-blijft-parfum-ruiken",
        "title": "Hoe lang blijft een parfum ruiken?",
        "excerpt": "Longevity en sillage zijn de twee termen die bepalen hoe een geur zich gedraagt. Wat betekenen ze, en wat kun je realistisch verwachten?",
        "body": '''<p>Een van de meestgestelde vragen bij een parfumcadeau: hoe lang ruik je dit eigenlijk nog? Het antwoord hangt af van twee dingen: longevity en sillage.</p>
<h2>Longevity: hoe lang je 'm zelf nog ruikt</h2><p>Longevity is de tijd dat je de geur op je eigen huid kunt blijven waarnemen. Dit varieert van een paar uur bij lichte, frisse geuren tot een hele dag bij zwaardere, houtachtige of amberachtige parfums. Concentratie speelt hierin een grote rol, zie ook ons artikel over EDT versus EDP.</p>
<h2>Sillage: wat anderen ruiken</h2><p>Sillage (Frans voor "spoor") is hoeveel geur er om je heen hangt, en hoe ver anderen het kunnen ruiken. Een parfum kan een prima longevity hebben maar toch een intieme sillage, wat betekent dat je 'm zelf nog goed ruikt terwijl anderen het pas merken als ze dichtbij komen.</p>
<h2>Wat is realistisch?</h2><p>Verwacht geen wondermiddel: huidtype, temperatuur en zelfs wat je eet kunnen invloed hebben op hoe een parfum zich gedraagt. Wat wij aangeven bij elke geur op ParfumPicker is een realistische inschatting op basis van het type parfum, geen belofte, maar een handvat om te weten wat je kunt verwachten.</p>
<p>Zoek je een geur die de hele dag meegaat? Geef dat aan in <a href="../../index.html">de wizard</a> en we houden er rekening mee.</p>''',
    },
    {
        "slug": "veelgemaakte-fouten-parfum-cadeau",
        "title": "De meest gemaakte fouten bij het kiezen van een parfumcadeau",
        "excerpt": "Een parfum cadeau doen lijkt simpel, tot je voor het schap staat. Dit zijn de valkuilen die een goedbedoeld cadeau alsnog laten mislukken.",
        "body": '''<p>Parfum is een populair cadeau, maar ook een cadeau waar je makkelijk de plank mee mis kunt slaan. Dit zijn de fouten die we het vaakst zien.</p>
<h2>Kiezen op basis van je eigen smaak</h2><p>De meest voorkomende valkuil: je koopt een geur die jíj lekker vindt, in plaats van iets dat past bij de persoonlijkheid en stijl van de ontvanger. Wat voor jou een fijne, frisse geur is, kan voor iemand anders volledig niet aanvoelen.</p>
<h2>Een te opvallende geur voor een onbekende gelegenheid</h2><p>Een sterke, gedurfde avondgeur is geweldig, voor de juiste gelegenheid. Als je niet zeker weet wanneer of waar iemand het gaat dragen, is een veelzijdigere, minder uitgesproken geur vaak de veiligere keuze.</p>
<h2>Afgaan op prijs in plaats van match</h2><p>Duurder is niet automatisch beter passend. Een goedkopere geur die precies bij iemand past, is een beter cadeau dan een prijzige fles die niemand ooit opmaakt.</p>
<h2>Geen idee hebben en dan maar gokken</h2><p>Begrijpelijk, parfumjargon is ontoegankelijk als je er niet middenin zit. Maar gokken op een merknaam die je toevallig kent, is niet nodig. Beantwoord een paar simpele vragen over de ontvanger en laat een tool het uitzoeken.</p>
<p>Precies hiervoor bestaat <a href="../../index.html">onze gratis wizard</a>: geen giswerk, wel een onderbouwd advies.</p>''',
    },
    {
        "slug": "prijsklasses-parfum-cadeau-uitgelegd",
        "title": "Wat kost een goed parfumcadeau? Prijsklasses uitgelegd",
        "excerpt": "Van budgetvriendelijk tot luxe: wat kun je verwachten voor je geld, en hoeveel moet je eigenlijk uitgeven voor een goed cadeau?",
        "body": '''<p>Een van de praktischste vragen bij een parfumcadeau: hoeveel geef je eigenlijk uit? Op ParfumPicker werken we met vier prijsklasses, van &euro; tot &euro;&euro;&euro;&euro;, zodat je precies binnen jouw budget kunt zoeken.</p>
<h2>&euro; - tot &euro;40</h2><p>In dit segment vind je toegankelijke, vaak fris-frisse geuren die prima werken als dagelijkse geur of als eerste kennismaking. Denk aan geuren als <a href="../../parfums/paco-1million/index.html">1 Million</a> of vergelijkbare toegankelijke klassiekers, niet de meest exclusieve keuze, maar wel een veilige.</p>
<h2>&euro;&euro; - &euro;40 tot &euro;80</h2><p>Dit is het segment waar de meeste bekende, veelgeprezen herengeuren in zitten, denk aan geuren als <a href="../../parfums/dior-sauvage-edt/index.html">Sauvage</a> of <a href="../../parfums/chanel-bleu-edt/index.html">Bleu de Chanel</a>. Een prima balans tussen prijs en kwaliteit voor de meeste cadeau-gelegenheden.</p>
<h2>&euro;&euro;&euro; - &euro;80 tot &euro;150</h2><p>Hier kom je in het segment van geconcentreerdere versies (EDP, Parfum) en meer exclusieve merken. Een goede keuze als je net iets meer wilt uitgeven voor een verjaardag of jubileum.</p>
<h2>&euro;&euro;&euro;&euro; - geen limiet</h2><p>Niche- en luxemerken, vaak met een meer uitgesproken karakter en kleinere oplages. Voor wie echt indruk wil maken of houdt van iets minder alledaags.</p>
<h2>Duurder is niet automatisch beter</h2><p>Het belangrijkste om te onthouden: een hogere prijs betekent niet automatisch een betere match. Een geur van &euro;35 die precies bij iemand past, is een beter cadeau dan een fles van &euro;120 die niet aanslaat.</p>
<p>Geef je budget aan in <a href="../../index.html">de wizard</a> en we zoeken binnen die grens naar de beste match.</p>''',
    },
    {
        "slug": "parfum-cadeau-verjaardag",
        "title": "Beste parfums voor een verjaardagscadeau (mannen)",
        "excerpt": "Een verjaardag is misschien wel de meest voorkomende gelegenheid om parfum cadeau te doen. Waar let je op, en welke geuren zijn een veilige gok?",
        "body": '''<p>Een verjaardag is de meest gekozen gelegenheid voor een parfumcadeau, en ook de gelegenheid met de meeste ruimte. Er is geen vaste "verjaardagsgeur", wat het juist makkelijker maakt: je hebt meer vrijheid om te kiezen op basis van wie de persoon is, in plaats van wat de gelegenheid vereist.</p>
<h2>Ken je de persoon goed? Ga wat gedurfder</h2><p>Bij een verjaardag van een partner, goede vriend of familielid die je goed kent, kun je iets specifieker kiezen, een geur die echt bij zijn of haar persoonlijkheid past, ook als die iets uitgesprokener is.</p>
<h2>Ken je de persoon minder goed? Kies veelzijdig</h2><p>Voor een collega of iemand die je minder goed kent, is een breed inzetbare, niet te overheersende geur de veiligere keuze. Klassiekers als <a href="../../parfums/dior-sauvage-edt/index.html">Sauvage</a> of <a href="../../parfums/chanel-bleu-edt/index.html">Bleu de Chanel</a> werken bij bijna iedereen, precies omdat ze veelzijdig zijn.</p>
<h2>Budget hoeft geen probleem te zijn</h2><p>Een verjaardagscadeau hoeft niet duur te zijn om goed te zijn, zie ook ons artikel over prijsklasses. Een geur die goed past, wint het altijd van een dure geur die niet aanslaat.</p>
<p>Beantwoord een paar vragen in <a href="../../index.html">de wizard</a> en ontvang een advies afgestemd op deze specifieke verjaardag.</p>''',
    },
    {
        "slug": "parfum-cadeau-kerst-sinterklaas",
        "title": "Parfum cadeau doen met Kerst en Sinterklaas",
        "excerpt": "De feestdagen zijn hét moment voor een iets luxere geur. Wat maakt een parfum geschikt als kerst- of sinterklaascadeau?",
        "body": '''<p>Kerst en Sinterklaas zijn traditioneel de piekmomenten voor parfumcadeaus, en met reden. De feestdagen lenen zich goed voor een iets luxere, warmere keuze dan je misschien de rest van het jaar zou kiezen.</p>
<h2>Warmere, rijkere geuren passen bij het seizoen</h2><p>Winterse gelegenheden zijn een goed moment voor houtachtige of amberachtige geuren, warmer en voller dan de frisse geuren die in de zomer populair zijn. Denk aan geuren met kruidige, houtige of vanille-achtige accenten.</p>
<h2>Het cadeau-moment zelf mag ook meespelen</h2><p>Bij Kerst wordt een cadeau vaak in gezelschap uitgepakt, en bij Sinterklaas hoort er soms een gedicht of verpakking bij. Een net iets mooiere doos of een bekender merk kan hier net dat beetje extra feestelijkheid geven, zonder dat het cadeau zelf duurder hoeft te zijn.</p>
<h2>Twijfel je? Een breed toepasbare geur is nooit fout</h2><p>Als je niet zeker weet wat iemand mooi vindt, blijft een veelzijdige, herkenbare geur als <a href="../../parfums/dior-sauvage-edt/index.html">Sauvage</a> of <a href="../../parfums/chanel-bleu-parfum/index.html">Bleu de Chanel Parfum</a> een solide keuze voor onder de kerstboom.</p>
<p>Laat <a href="../../index.html">onze wizard</a> een geur uitzoeken die past bij het seizoen én bij de ontvanger.</p>''',
    },
    {
        "slug": "parfum-cadeau-valentijn",
        "title": "Parfum als Valentijnscadeau: waar moet je op letten?",
        "excerpt": "Valentijn vraagt om een net iets persoonlijkere, verleidelijkere keuze. Dit maakt het verschil tussen een standaardcadeau en een cadeau dat opvalt.",
        "body": '''<p>Valentijnsdag is anders dan de meeste andere cadeau-momenten: het is intiemer, persoonlijker, en de geur mag best iets meer aandacht trekken dan op een doordeweekse dag.</p>
<h2>Ga voor iets met meer karakter</h2><p>Waar je bij een verjaardag of kantoorcadeau vaak kiest voor iets veelzijdigs, mag een Valentijnscadeau best iets gedurfder of sensueler zijn. Geuren als <a href="../../parfums/versace-eros-edt/index.html">Eros</a> zijn precies om deze reden populair rond Valentijn, warm, opvallend, gemaakt om herinnerd te worden.</p>
<h2>Denk aan het moment waarop het gedragen wordt</h2><p>Een Valentijnsgeur wordt meestal 's avonds gedragen, vaak tijdens een etentje of avondje uit. Dat betekent dat een geur met wat meer sillage (de "wolk" om iemand heen) hier juist goed op zijn plek is, in tegenstelling tot een subtiele kantoorgeur.</p>
<h2>Persoonlijk, maar niet te specifiek</h2><p>Het blijft een cadeau, dus je hoeft niet te gokken op iets heel specifieks. Een geur die bij de persoonlijkheid van je partner past, gedurfd, klassiek, speels, is een betere gok dan een geur die alleen "romantisch" moet klinken.</p>
<p><a href="../../index.html">Onze wizard</a> vraagt naar persoonlijkheid en hoe opvallend de geur mag zijn, dus je krijgt automatisch geuren die bij dit soort avond passen.</p>''',
    },
    {
        "slug": "parfum-cadeau-jubileum",
        "title": "Het perfecte parfumcadeau voor een jubileum",
        "excerpt": "Een jubileum, werk, huwelijk of anderszins, vraagt om een cadeau dat de gelegenheid recht doet. Zo kies je iets met net dat beetje meer statuur.",
        "body": '''<p>Een jubileum is een gelegenheid met gewicht, of het nu een werkjubileum, huwelijksjubileum of een andere mijlpaal is. Dat mag het cadeau ook laten zien, zonder dat het meteen extravagant hoeft te worden.</p>
<h2>Kies iets met net iets meer statuur</h2><p>Bij een jubileum is dit een goed moment om net een stap hoger te gaan dan je normaal zou doen, bijvoorbeeld een geconcentreerdere variant (EDP of Parfum in plaats van EDT) van een geur die de persoon al kent en waardeert, zoals <a href="../../parfums/chanel-bleu-parfum/index.html">Bleu de Chanel Parfum</a>.</p>
<h2>Klassieke, tijdloze geuren werken goed</h2><p>Een jubileum vraagt niet om het nieuwste, meest opvallende parfum, maar eerder om iets tijdloos, een geur waarvan je weet dat hij over jaren nog steeds relevant aanvoelt. Klassiekers hebben die status niet voor niets.</p>
<h2>De verpakking en presentatie mogen meetellen</h2><p>Bij een mijlpaalcadeau als dit hoort vaak ook een mooiere verpakking of een iets uitgebreidere presentatie. Dat verandert niets aan de geur zelf, maar versterkt wel het gevoel dat het cadeau bij de gelegenheid past.</p>
<p>Kies in <a href="../../index.html">de wizard</a> voor een verfijnde, klassieke persoonlijkheid en een iets hoger budget voor een advies dat recht doet aan het moment.</p>''',
    },
    {
        "slug": "frisse-geuren-uitgelegd",
        "title": "Frisse geuren uitgelegd: wanneer werkt een fris parfum het beste?",
        "excerpt": "Citrus, groen, watergedreven: frisse geuren zijn de meest gedragen categorie, en niet zonder reden. Dit is wanneer ze het beste werken.",
        "body": '''<p>Fris is verreweg de meest gedragen geurfamilie bij herenparfum, en dat is geen toeval. Deze geuren zijn ontworpen om schoon, actief en breed toepasbaar aan te voelen, wat ze tot een veilige keuze maakt in bijna elke situatie.</p>
<h2>Wat maakt een geur "fris"?</h2><p>Frisse geuren leunen op citrusnoten (bergamot, citroen, grapefruit), groene of aromatische tonen en soms watergedreven accenten. Ze missen de zwaarte van amber of hout, wat ze luchtiger en directer laat aanvoelen.</p>
<h2>Wanneer werkt een frisse geur het beste?</h2><p>Overdag, op kantoor, in warmere maanden en bij dagelijks gebruik, dit zijn de momenten waar frisse geuren het meest op hun plek zijn. Ze zijn subtieler dan een zware avondgeur en vallen minder snel op in een besloten ruimte zoals een kantoor.</p>
<h2>Goede voorbeelden</h2><p>Geuren als <a href="../../parfums/dior-sauvage-edt/index.html">Sauvage</a> combineren frisheid met net genoeg diepte om ook 's avonds te werken, precies waarom ze zo populair zijn als allround keuze.</p>
<p>Wil je weten of een frisse geur bij iemand past? <a href="../../index.html">Onze wizard</a> houdt rekening met de geurfamilie op basis van persoonlijkheid en hoe opvallend de geur mag zijn. Lees ook onze <a href="../geurfamilies-uitgelegd/index.html">algemene uitleg over geurfamilies</a> voor het volledige overzicht.</p>''',
    },
    {
        "slug": "amber-oosterse-geuren-uitgelegd",
        "title": "Amber en oosterse geuren uitgelegd: voor wie is dit een goed cadeau?",
        "excerpt": "Warm, kruidig, soms zoet: amber-geuren zijn de tegenpool van fris. Voor wie is dit een goede match, en wanneer werkt het het beste?",
        "body": '''<p>Waar frisse geuren luchtig en direct zijn, is de amberfamilie (vroeger vaak "oosters" genoemd) juist warm, rijk en soms zoet. Het is een geurfamilie met karakter, en niet voor elke gelegenheid de eerste keuze, maar wanneer het past, valt het echt op.</p>
<h2>Wat maakt een geur "amber"?</h2><p>Denk aan vanille, kruiden zoals kaneel of kardemom, harsachtige noten en soms tabak of leer. Deze noten geven een geur meer gewicht en een langere nazin dan de meeste frisse geuren.</p>
<h2>Voor wie is dit een goed cadeau?</h2><p>Amber-geuren passen goed bij iemand met een zelfverzekerde, warme of gedurfde persoonlijkheid, iemand die niet bang is om op te vallen. Het is ook een sterke keuze voor de koudere maanden, wanneer een frisse geur soms wat te licht aanvoelt.</p>
<h2>Wanneer werkt het het beste?</h2><p>'s Avonds, in de herfst en winter, en bij gelegenheden waar een geur mag opvallen, denk aan een avondje uit of een feestelijke gelegenheid. Geuren zoals <a href="../../parfums/paco-1million/index.html">1 Million</a> zijn een goed voorbeeld van hoe amber-accenten een geur direct herkenbaar en gedurfd maken.</p>
<p>Twijfel je of amber bij iemand past? <a href="../../index.html">De wizard</a> vraagt naar persoonlijkheid en moment, en weegt dat automatisch mee.</p>''',
    },
    {
        "slug": "houtachtige-geuren-uitgelegd",
        "title": "Houtachtige geuren uitgelegd: de klassieke, tijdloze keuze",
        "excerpt": "Cederhout, vetiver, sandelhout: houtachtige geuren zitten tussen fris en amber in, en zijn daardoor een van de veelzijdigste categorieën.",
        "body": '''<p>Houtachtige geuren zijn misschien wel de meest tijdloze categorie binnen herenparfum. Ze combineren de toegankelijkheid van fris met net iets meer diepte, wat ze geschikt maakt voor bijna elke gelegenheid.</p>
<h2>Wat maakt een geur "houtachtig"?</h2><p>De basis ligt in noten als cederhout, vetiver, sandelhout en patchouli, aardse, droge tonen die een geur warmte geven zonder dat het meteen zwaar of zoet wordt.</p>
<h2>Waarom deze categorie zo veelzijdig is</h2><p>Houtachtige geuren zitten precies tussen fris en amber in qua karakter. Ze werken overdag én 's avonds, in de zomer én de winter, wat ze tot een van de veiligste keuzes maakt als je niet zeker weet in welke context de geur gedragen gaat worden.</p>
<h2>Goede voorbeelden</h2><p>Klassiekers als <a href="../../parfums/chanel-bleu-edt/index.html">Bleu de Chanel</a> laten precies zien waarom deze familie zo populair is: elegant genoeg voor kantoor, veelzijdig genoeg voor de avond.</p>
<p>Zoek je een geur die niet te uitgesproken is, maar ook niet saai? <a href="../../index.html">Onze wizard</a> houdt hier rekening mee. Meer weten over de andere families? Bekijk onze <a href="../geurfamilies-uitgelegd/index.html">algemene uitleg over geurfamilies</a>.</p>''',
    },
    {
        "slug": "lijkt-op-parfums-dupes-uitgelegd",
        "title": "'Lijkt op'-parfums: hoe werkt dupe-zoeken en is het de moeite waard?",
        "excerpt": "Een goedkopere geur die lijkt op een bekende, dure klassieker, hoe eerlijk is dat eigenlijk, en wanneer is het een goed idee?",
        "body": '''<p>Je ziet het steeds vaker: een parfum dat wordt aangeprezen als "lijkt op" een bekende, duurdere geur. Dat roept een logische vraag op: is dat eigenlijk eerlijk, en is het de moeite waard?</p>
<h2>Wat betekent "lijkt op" precies?</h2><p>Het gaat hier niet om een illegale kopie of namaak, dat is iets anders en raden we altijd af. Het gaat om geuren die, door overlappende noten en accords, een vergelijkbaar geurprofiel hebben als een bekendere, vaak duurdere geur, zonder de formule te kopiëren. Op ParfumPicker gebruiken we dit veld puur als extra informatie: welke geuren een vergelijkbaar karakter hebben, zodat je een budgetvriendelijker alternatief kunt overwegen.</p>
<h2>Een bekend voorbeeld</h2><p><a href="../../parfums/dior-sauvage-edt/index.html">Sauvage</a> van Dior is een van de meest "gedupliceerde" geuren ter wereld, juist omdat het zo'n herkenbaar en populair profiel heeft. Alternatieven met een vergelijkbaar karakter zijn vaak een fractie van de prijs.</p>
<h2>Is het de moeite waard?</h2><p>Dat hangt af van wat je zoekt. Voor een budgetvriendelijk cadeau of als eerste kennismaking met een bepaald geurprofiel, kan een "lijkt op"-alternatief prima werken. Maar een dupe is zelden identiek, de nuances en de nazin verschillen vaak net genoeg om het geen 1-op-1 vervanging te maken. Zie het als een verwant alternatief, niet als een kopie.</p>
<p>Op elke <a href="../../parfums/dior-sauvage-edt/index.html">parfumpagina</a> op ParfumPicker vind je, waar relevant, vergelijkbare geuren, zodat je zelf kunt vergelijken.</p>''',
    },
]

def build_cadeau_inspiratie():
    path = "/cadeau-inspiratie/"
    base = depth_base(path)
    cards = "".join(
        f'''<a href="{rel("/cadeau-inspiratie/"+a["slug"]+"/", base)}" class="article-card">
<div class="bottle">{marketing_photo_html(aidx, a["title"])}</div>
<div class="art-body"><h3>{esc(a["title"])}</h3><p>{esc(a["excerpt"])}</p>
<span class="details-link">Lees verder {icon("arrow")}</span></div></a>'''
        for aidx, a in enumerate(ARTICLES)
    )
    content = f'''
{pagina_kop("Cadeau-inspiratie", "Praktische gidsen om zonder gedoe het juiste parfumcadeau te kiezen.")}
<section class="container artikelen"><div class="artikel-grid">{cards}</div></section>
{slot_html(base, "Liever een advies op maat?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
    html_out = base_page("Cadeau-inspiratie | ParfumPicker.nl", "Praktische artikelen en gidsen over het kiezen van het perfecte parfumcadeau.", content, path, active_nav="/cadeau-inspiratie/")
    write_page(path, html_out)

    for a in ARTICLES:
        apath = f'/cadeau-inspiratie/{a["slug"]}/'
        abase = depth_base(apath)
        acontent = f'''
{pagina_kop(esc(a["title"]), "", f'<a class="terug-link" href="{rel("/cadeau-inspiratie/", abase)}">&larr; Cadeau-inspiratie</a>')}
<section class="container pagina-foto"><div class="bottle">{marketing_photo_html(a["slug"], a["title"])}</div></section>
<section class="container prose artikel">{a["body"]}</section>
{slot_html(abase, "Zelf proberen?", "Zes vragen, daarna zie je welk parfum past en waarom.")}
'''
        ahtml = base_page(f'{a["title"]} | ParfumPicker.nl', a["excerpt"], acontent, apath, active_nav="/cadeau-inspiratie/")
        write_page(apath, ahtml)

build_hoe_het_werkt()
build_over_ons()
build_faq()
build_cadeau_inspiratie()
print("subpaginas geschreven")

# ---------- sitemap & robots (blijven absolute site-URLs, dit is voor Google, niet voor lokaal bekijken) ----------
def build_sitemap():
    static_paths = ["/", "/hoe-het-werkt/", "/over-ons/", "/faq/", "/cadeau-inspiratie/"]
    static_paths += [f'/cadeau-inspiratie/{a["slug"]}/' for a in ARTICLES]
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
