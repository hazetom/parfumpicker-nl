"""Legt de echte wizard vast op telefoonformaat, per stap voor en na de keuze."""
from playwright.sync_api import sync_playwright
U = "/home/claude/video-work/film2/schermen"
G = "voor=haar&geur=lancome-la-vie-est-belle"
STATEN = [
    ("start", ""),
    ("v1", "stap=1"),
    ("v1k", "voor=haar&stap=1"),
    ("v2", "voor=haar&stap=2"),
    ("v2k", f"{G}&stap=2"),
    ("v3", f"{G}&stap=3"),
    ("v3k", f"{G}&karakter=elegant,speels&stap=3"),
    ("v4", f"{G}&karakter=elegant,speels&stap=4"),
    ("v4k", f"{G}&karakter=elegant,speels&sterkte=subtiel&stap=4"),
    ("v5", f"{G}&karakter=elegant,speels&sterkte=subtiel&stap=5"),
    ("v5k", f"{G}&karakter=elegant,speels&sterkte=subtiel&moment=dagelijks&stap=5"),
    ("v6", f"{G}&karakter=elegant,speels&sterkte=subtiel&moment=dagelijks&stap=6"),
    ("v6k", f"{G}&karakter=elegant,speels&sterkte=subtiel&moment=dagelijks&budget=80&stap=6"),
]
VERBERG = ".kop, header, .site-kop, [role=banner], main > section:not(#vak), footer { display:none !important; } body { padding-top:56px !important; } #vak { min-height:100vh !important; } *{ transition:none !important; animation:none !important; }"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    for naam, q in STATEN:
        pg.goto(f"http://127.0.0.1:4181/?{q}")
        pg.add_style_tag(content=VERBERG)
        pg.wait_for_timeout(1400)
        pg.screenshot(path=f"{U}/{naam}.png")
    # het rekenmoment: op de knop Volgende bij vraag 6 drukken en halverwege vastleggen
    pg.goto(f"http://127.0.0.1:4181/?{G}&karakter=elegant,speels&sterkte=subtiel&moment=dagelijks&budget=80&stap=6")
    pg.add_style_tag(content=".kop, header, .site-kop, [role=banner], main > section:not(#vak), footer { display:none !important; } body { padding-top:56px !important; } #vak { min-height:100vh !important; }")
    pg.wait_for_timeout(1200)
    pg.evaluate("sessionStorage.removeItem('pp-gerekend')")
    pg.route("**/uitslag/**", lambda r: r.abort())
    pg.click(".wz-verder, [data-wz-verder], button:has-text('Volgende'), button:has-text('Bekijk')", timeout=5000)
    for i, ms in enumerate([700, 900, 900]):
        pg.wait_for_timeout(ms)
        pg.screenshot(path=f"{U}/reken{i + 1}.png")
    b.close()
print("klaar")
