"""Zet de mediamap klaar die het sjabloon nodig heeft (standaard C:\\ParfumIdee\\video\\sjabloon, of PP_VIDEO_MEDIA).
Alles komt uit deze branch zelf, dus op een andere computer maakt dit script de map gewoon opnieuw:
  korrel.png        de filmkorrel (zelf gemaakt, vaste ruis)
  muziek.wav        "Clear Horizons", zoals Tom hem aanleverde (uit video/muziek/)
  schermen/         de echte wizard op de telefoon (uit video/film2/schermen/)
  flessen/          het 3D-flesje in de kleuren die een script vraagt (wordt per kleur en etiket één keer gerenderd)
"""
import hashlib, json, os, pathlib, shutil, subprocess, sys

HIER = pathlib.Path(__file__).resolve().parent
VIDEO = HIER.parent
STANDAARD = pathlib.Path(r"C:\ParfumIdee\video\sjabloon")


def media():
    m = pathlib.Path(os.environ.get("PP_VIDEO_MEDIA") or STANDAARD)
    m.mkdir(parents=True, exist_ok=True)
    return m


def korrel(doel):
    """Tegel van 512x512 met fijne, zachte ruis rond middengrijs (overlay op 30 procent: alleen een vleugje korrel)."""
    import numpy as np
    from PIL import Image, ImageFilter
    rng = np.random.default_rng(7)
    r = rng.normal(128, 46, (512, 512)).clip(0, 255).astype("uint8")
    im = Image.fromarray(r, "L").filter(ImageFilter.GaussianBlur(.55))
    im.save(doel, optimize=True)


def zet_klaar(stil=False):
    m = media()
    if not (m / "korrel.png").exists(): korrel(m / "korrel.png")
    if not (m / "muziek.wav").exists(): shutil.copy2(VIDEO / "muziek/muziek.wav", m / "muziek.wav")
    s = m / "schermen"; s.mkdir(exist_ok=True)
    for f in (VIDEO / "film2/schermen").glob("*.png"):
        if not (s / f.name).exists(): shutil.copy2(f, s / f.name)
    (m / "flessen").mkdir(exist_ok=True)
    if not stil: print("mediamap klaar:", m)
    return m


def fles_naam(kleur, etiket):
    return f"{kleur}-{hashlib.sha1(etiket.encode()).hexdigest()[:6]}-v2.png"


def wit_naar_alfa(im):
    """Het flesje is op wit gerenderd; maak het wit doorzichtig (de schaduw wordt half doorzichtig donker),
    zodat het op elke achtergrond en tijdens elke overgang goed staat."""
    import numpy as np
    from PIL import Image
    x = np.asarray(im.convert("RGB")).astype("float32") / 255
    a = np.clip((1 - x).max(axis=2), 0, 1)
    kleur = np.where(a[..., None] > 1e-3, (x - (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0)
    return Image.fromarray((np.dstack([np.clip(kleur, 0, 1), a]) * 255).round().astype("uint8"), "RGBA")


def flessen(lijst):
    """lijst van (kleur, etiket): rendert wat nog ontbreekt met drie/fles3d.html (three.js, WebGL via SwiftShader)."""
    from script import KLEUREN
    m = media(); nodig = [(k, e) for k, e in dict.fromkeys(lijst) if not (m / "flessen" / fles_naam(k, e)).exists()]
    if not nodig: return
    if not (VIDEO / "npm/node_modules/three").exists():
        print("three.js installeren (npm install in video/npm) ...")
        subprocess.run("npm install --silent", cwd=VIDEO / "npm", shell=True, check=True)
    from playwright.sync_api import sync_playwright
    from render import chrome, _route
    from PIL import Image, ImageChops
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome(), args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": 900, "height": 1200})
        pg.route("http://film.local/**", _route(VIDEO / "drie/fles3d.html", m))
        pg.goto("http://film.local/index.html")
        pg.wait_for_function("window.klaar === true", timeout=60000)
        for kleur, etiket in nodig:
            onder, boven = KLEUREN[kleur]
            pg.evaluate("o => render(o)", {"achter": "#FFFFFF", "lagen": [[0, onder], [1, boven]], "etikettekst": etiket,
                                          "cam": [0, 1.05, 6.4], "kijk": [0, .78, 0], "fov": 24})
            pg.wait_for_timeout(200)
            doel = m / "flessen" / fles_naam(kleur, etiket)
            pg.screenshot(path=str(doel))
            im = Image.open(doel).convert("RGB")
            verschil = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).convert("L")
            vak, smal = verschil.point(lambda v: 255 if v > 6 else 0).getbbox(), verschil.point(lambda v: 255 if v > 40 else 0).getbbox()
            if vak and smal:
                l, t, r, o = smal[0] - 60, vak[1], smal[2] + 60, vak[3]; mg = 24   # breedte: het flesje, hoogte: met de zachte schaduw
                im = im.crop((max(0, l - mg), max(0, t - mg), min(im.width, r + mg), min(im.height, o + mg)))
            wit_naar_alfa(im).save(doel, optimize=True)
            print("  flesje gerenderd:", kleur, etiket)
        b.close()


if __name__ == "__main__":
    sys.path.insert(0, str(HIER))
    zet_klaar()
