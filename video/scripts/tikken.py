"""Leest de plek van elke knop waarop in de film getikt wordt (in CSS-pixels van het 390x844-scherm)."""
import json
from playwright.sync_api import sync_playwright
G = "voor=haar&geur=lancome-la-vie-est-belle"
DOEL = [
    ("v1", "stap=1", "Een cadeau voor haar"),
    ("v2", "voor=haar&stap=2", "La Vie Est Belle"),
    ("v3", f"{G}&karakter=elegant&stap=3", "Speels"),
    ("v4", f"{G}&karakter=elegant,speels&stap=4", "Subtiel"),
    ("v5", f"{G}&karakter=elegant,speels&sterkte=subtiel&stap=5", "Elke dag"),
    ("v6", f"{G}&karakter=elegant,speels&sterkte=subtiel&moment=dagelijks&stap=6", "Tot € 80"),
    ("v6k", f"{G}&karakter=elegant,speels&sterkte=subtiel&moment=dagelijks&budget=80&stap=6", "Zoek het parfum"),
]
VERBERG = ".kop, header, .site-kop, [role=banner], main > section:not(#vak), footer { display:none !important; } body { padding-top:56px !important; } #vak { min-height:100vh !important; } *{ transition:none !important; animation:none !important; }"
uit = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True).new_page()
    for naam, q, tekst in DOEL:
        pg.goto(f"http://127.0.0.1:4181/?{q}"); pg.add_style_tag(content=VERBERG); pg.wait_for_timeout(900)
        el = pg.locator(f"button:visible:has-text('{tekst}')").first
        bb = el.bounding_box()
        uit[naam] = [round(bb["x"] + bb["width"] / 2), round(bb["y"] + bb["height"] / 2)]
    b.close()
json.dump(uit, open("/home/claude/video-work/film2/tikken.json", "w"))
print(uit)
