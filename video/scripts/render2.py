"""Filmt film2/index.html. stills: render2.py stills 3.2,9.5   video: render2.py video uit.mp4
Video: per frame drie tussenbeelden (90 per seconde) die ffmpeg middelt tot bewegingsonscherpte, per scene een bestand."""
import sys, json, math, subprocess, pathlib, os
from playwright.sync_api import sync_playwright

F = pathlib.Path("/home/claude/video-work/film2")
LIG = os.environ.get("FORMAAT") == "liggend"
VP = {"width": 1920, "height": 1080} if LIG else {"width": 1080, "height": 1920}
PAGINA = "index-liggend.html" if LIG else "index.html"
SCENES = "scenes-liggend" if LIG else "scenes"
STILLS = "stills-liggend" if LIG else "stills"
FPS, SUB = 30, 6


def pagina(p):
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport=VP)
    pg.goto(f"http://127.0.0.1:4182/film2/{PAGINA}")
    pg.evaluate("document.fonts.ready")
    pg.wait_for_function("[...document.images].every(i => i.complete && i.naturalWidth > 0)", timeout=30000)
    pg.wait_for_timeout(300)
    pg.evaluate("zet(0)")
    return b, pg


def cues():
    out = subprocess.run(["node", "-e", f"global.window={{}};require('{F}/cues.js');console.log(JSON.stringify(window.CUES))"],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def stills(tijden):
    d = F / STILLS; d.mkdir(exist_ok=True)
    with sync_playwright() as p:
        b, pg = pagina(p)
        for t in tijden:
            pg.evaluate(f"zet({t})"); pg.screenshot(path=str(d / f"t{t:05.2f}.png"))
        b.close()


def video(doel, alleen=None):
    c = cues(); z, eind = c["zinnen"], c["eind"]
    grenzen = [0, z[2]["s"], z[3]["s"] - .25, z[5]["s"] - .15, z[6]["s"] - .15, z[8]["s"] - .3, eind]
    fr = [round(g * FPS) for g in grenzen]; fr[-1] = math.ceil(eind * FPS)
    tmp = F / SCENES; tmp.mkdir(exist_ok=True)
    with sync_playwright() as p:
        b, pg = pagina(p)
        for i in range(len(fr) - 1):
            if alleen and (i + 1) not in alleen: continue
            naam, bezig = tmp / f"scene{i + 1}.mp4", tmp / f"scene{i + 1}.bezig.mp4"
            ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS * SUB), "-c:v", "mjpeg", "-i", "-",
                                   "-vf", f"tmix=frames={SUB},select='eq(mod(n\\,{SUB})\\,{SUB - 1})',setpts=N/({FPS}*TB)",
                                   "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", str(FPS), str(bezig)],
                                  stdin=subprocess.PIPE)
            for f in range(fr[i], fr[i + 1]):
                for s in range(SUB):
                    t = f / FPS + (s / (SUB - 1) - .5) * (.5 / FPS)   # sluiter van 180 graden
                    pg.evaluate(f"zet({max(0, t)})")
                    ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
            ff.stdin.close()
            if ff.wait() != 0: sys.exit(f"ffmpeg faalde bij scene {i + 1}")
            os.replace(bezig, naam)
            print(f"scene {i + 1}: {fr[i + 1] - fr[i]} frames", flush=True)
        b.close()
    delen = [tmp / f"scene{i + 1}.mp4" for i in range(len(fr) - 1)]
    if not all(d.exists() for d in delen): print("nog niet alle scenes klaar"); return
    lijst = tmp / "lijst.txt"
    lijst.write_text("".join(f"file '{tmp / f'scene{i + 1}.mp4'}'\n" for i in range(len(fr) - 1)))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lijst), "-c", "copy", doel], check=True)
    print("klaar:", doel)


if __name__ == "__main__":
    if sys.argv[1] == "stills": stills([float(x) for x in sys.argv[2].split(",")])
    else: video(sys.argv[2], [int(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else None)
