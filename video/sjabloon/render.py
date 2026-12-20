"""Filmt de filmpagina in Chrome: per frame zes tussenbeelden (sluiter van 180 graden) die ffmpeg middelt tot
bewegingsonscherpte. Het werk wordt in stukken verdeeld over meerdere browsers; daarna worden de stukken zonder
opnieuw coderen aan elkaar gezet."""
import math, os, pathlib, subprocess, sys
from concurrent.futures import ProcessPoolExecutor

HIER = pathlib.Path(__file__).resolve().parent
VIDEO = HIER.parent
FPS, SUB = 30, 6
MAAT = {"staand": {"width": 1080, "height": 1920}, "liggend": {"width": 1920, "height": 1080}}
TYPES = {".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".png": "image/png", ".jpg": "image/jpeg",
         ".woff2": "font/woff2", ".json": "application/json", ".svg": "image/svg+xml"}


def chrome():
    for p in [os.environ.get("CHROME"), r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe", "/usr/bin/google-chrome",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]:
        if p and pathlib.Path(p).exists(): return p
    return None   # dan de Chromium van Playwright (playwright install chromium)


def _route(pagina, media):
    """Alle bestanden komen lokaal: de pagina zelf, web/ (vorm), drie/ (lettertypes) en de mediamap."""
    wortels = {"/web/": HIER / "web", "/drie/": VIDEO / "drie", "/media/": pathlib.Path(media), "/npm/": VIDEO / "npm"}

    def afhandelen(route):
        pad = "/" + route.request.url.split("://", 1)[1].split("/", 1)[1].split("?")[0]
        if pad in ("/", "/index.html"):
            return route.fulfill(body=pathlib.Path(pagina).read_bytes(), content_type="text/html")
        for voor, wortel in wortels.items():
            if pad.startswith(voor):
                f = wortel / pad[len(voor):]
                if f.is_file(): return route.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "application/octet-stream"))
        return route.fulfill(status=404, body=b"")
    return afhandelen


def open_pagina(p, pagina, formaat, media):
    b = p.chromium.launch(executable_path=chrome())
    pg = b.new_page(viewport=MAAT[formaat])
    fouten = []
    pg.on("pageerror", lambda e: fouten.append(str(e)))
    pg.on("console", lambda m: fouten.append(m.text) if m.type == "error" else None)
    pg.route("http://film.local/**", _route(pagina, media))
    pg.goto("http://film.local/index.html")
    pg.evaluate("document.fonts.ready")
    pg.wait_for_function("[...document.images].every(i => i.complete && i.naturalWidth > 0)", timeout=60000)
    pg.wait_for_timeout(200)
    if fouten: raise RuntimeError("fout in de filmpagina: " + "; ".join(fouten[:5]))
    pg.evaluate("zet(0)")
    return b, pg


def stills(pagina, formaat, media, tijden, map_):
    from playwright.sync_api import sync_playwright
    map_ = pathlib.Path(map_); map_.mkdir(parents=True, exist_ok=True)
    uit = []
    with sync_playwright() as p:
        b, pg = open_pagina(p, pagina, formaat, media)
        for t in tijden:
            pg.evaluate(f"zet({t})")
            f = map_ / f"{formaat}-t{t:05.2f}.png"; pg.screenshot(path=str(f)); uit.append(f)
        b.close()
    return uit


def geluidsmomenten(pagina, formaat, media):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b, pg = open_pagina(p, pagina, formaat, media)
        g = pg.evaluate("window.GELUID"); b.close()
    return g


def _stuk(args):
    pagina, formaat, media, f0, f1, doel, sub = args
    from playwright.sync_api import sync_playwright
    bezig = str(doel) + ".bezig.mp4"
    vf = f"tmix=frames={sub},select='eq(mod(n\\,{sub})\\,{sub - 1})',setpts=N/({FPS}*TB)" if sub > 1 else "null"
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS * sub), "-c:v", "mjpeg", "-i", "-",
                           "-vf", vf, "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", str(FPS), bezig],
                          stdin=subprocess.PIPE)
    with sync_playwright() as p:
        b, pg = open_pagina(p, pagina, formaat, media)
        for f in range(f0, f1):
            for s in range(sub):
                t = f / FPS + ((s / (sub - 1) - .5) * (.5 / FPS) if sub > 1 else 0)   # sluiter van 180 graden
                pg.evaluate(f"zet({max(0, t)})")
                ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
        b.close()
    ff.stdin.close()
    if ff.wait() != 0: raise RuntimeError(f"ffmpeg faalde bij frames {f0}-{f1}")
    os.replace(bezig, doel)
    return doel


def video(pagina, formaat, media, eind, doel, werk, sub=SUB, werkers=None):
    """Rendert de hele film naar doel (zonder geluid)."""
    werk = pathlib.Path(werk); werk.mkdir(parents=True, exist_ok=True)
    n = math.ceil(eind * FPS)
    werkers = werkers or max(1, min(8, (os.cpu_count() or 2) // 2))
    stukken = min(werkers * 2, max(1, n // 30))
    grenzen = [round(n * i / stukken) for i in range(stukken + 1)]
    taken = [(str(pagina), formaat, str(media), grenzen[i], grenzen[i + 1], werk / f"{formaat}-stuk{i:02d}.mp4", sub) for i in range(stukken)]
    with ProcessPoolExecutor(werkers) as pool:
        for i, d in enumerate(pool.map(_stuk, taken)):
            print(f"  {formaat}: stuk {i + 1}/{stukken} klaar", flush=True)
    lijst = werk / f"{formaat}-lijst.txt"
    lijst.write_text("".join(f"file '{t[5].as_posix()}'\n" for t in taken), encoding="utf-8")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lijst), "-c", "copy", str(doel)], check=True)
    for t in taken: t[5].unlink(missing_ok=True)
    return doel
