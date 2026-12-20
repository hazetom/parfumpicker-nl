"""Rendert het 3D-flesje via fles3d.html. Gebruik: fles3d.py uit.png breedte hoogte '<json opties>'"""
import sys, json
from playwright.sync_api import sync_playwright
uit, w, h, opt = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), json.loads(sys.argv[4])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome",
                          args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": w, "height": h})
    fouten = []; pg.on("console", lambda m: fouten.append(m.text) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: fouten.append(str(e)))
    pg.goto("http://127.0.0.1:4182/drie/fles3d.html")
    pg.wait_for_function("window.klaar === true", timeout=60000)
    pg.evaluate("o => render(o)", opt)
    pg.wait_for_timeout(300)
    pg.screenshot(path=uit)
    b.close()
    if fouten: print("\n".join(fouten[:8]))
