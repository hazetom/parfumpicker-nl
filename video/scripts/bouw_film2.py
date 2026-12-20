"""Bouwt film2/index.html: de uitlegvideo in richting 1 (productfilm), met grote letters voor begin en uitslag.
De beweging staat in film2/film.js; de timing in film2/cues.js (zinnen in de stem)."""
import re, json, pathlib, sys
LIGGEND = sys.argv[1:] == ["liggend"]

W = pathlib.Path("/home/claude/video-work")
ICONS = W / "npm/node_modules/lucide-static/icons"


def icoon(naam, maat, kleur, dikte=1.9):
    s = (ICONS / f"{naam}.svg").read_text()
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r'width="\d+"', f'width="{maat}"', s, count=1)
    s = re.sub(r'height="\d+"', f'height="{maat}"', s, count=1)
    s = s.replace('stroke="currentColor"', f'stroke="{kleur}"')
    s = re.sub(r'stroke-width="[\d.]+"', f'stroke-width="{dikte}"', s)
    return re.sub(r'class="[^"]*"', "", s).strip()


# het echte logo uit de site (scripts/logo.py), met ids op de golfjes zodat film.js ze kan laten verschijnen
_logo = pathlib.Path("/home/claude/parfumpicker-nl/src/assets/img/logo.svg").read_text().strip()
_delen = re.findall(r"<(?:path|circle)[^>]*/>", _logo)
LOGO = ('<svg class="logo" viewBox="0 -11 75 75" width="63" height="63" aria-hidden="true">'
        f'<g id="mblok">{_delen[0]}{_delen[1]}</g>'
        + "".join(re.sub(r"^<(path|circle)", rf'<\1 id="{i}"', d) for i, d in zip(("mg0", "mg1", "mp0", "mp1"), _delen[2:]))
        + "</svg>")
assert len(_delen) == 6, _delen

PILLEN = [("gift", "Voor haar"), ("spray-can", "La Vie Est Belle"), ("heart", "Elegant, speels"),
          ("feather", "Subtiel"), ("calendar-days", "Elke dag"), ("wallet", "Tot € 80")]
pillen = "".join(f'<div class="pil" id="pil{i}">{icoon(ic, 34, "#EBCB8B", 2)}<span>{t}</span></div>' for i, (ic, t) in enumerate(PILLEN))
eindpillen = (f'<div class="pil" id="epil0">{icoon("check", 36, "#EBCB8B", 3)}<span>Gratis</span></div>'
              f'<div class="pil" id="epil1">{icoon("check", 36, "#EBCB8B", 3)}<span>Zonder account</span></div>')
eng = json.loads((W / "engine-stappen.json").read_text())["trechter"]
TRECHTER = [(eng["totaal"], "parfums"), (eng["voorWie"], "voor haar"), (eng["binnenBudget"], "binnen budget"), (eng["teKoop"], "te koop")]
trechter = ('<span class="pijl">' + icoon("chevron-right", 34, "#A06B1C", 2.4) + "</span>").join(
    f'<div class="tel" id="tel{i}"><b>{n}</b><span>{l}</span></div>' for i, (n, l) in enumerate(TRECHTER))
REDEN = [("Lijkt op La Vie Est Belle", "Vanille en jasmijn"), ("Karakter", "Elegant en speels"), ("Sterkte", "Subtiel, voor elke dag")]
redenen = "".join(f'<li id="red{i}"><b>{l}</b><span>{icoon("check", 30, "#A06B1C", 2.6)}{t}</span></li>' for i, (l, t) in enumerate(REDEN))
statusbalk = (f'<div class="status"><span>9:41</span><span class="rechts">{icoon("signal", 26, "#1B2340", 2.4)}'
              f'{icoon("wifi", 26, "#1B2340", 2.4)}{icoon("battery-full", 30, "#1B2340", 2)}</span></div>')
namen = json.loads((W / "film2/namen.json").read_text())
NK = 8 if LIGGEND else 5; PK = 90 if LIGGEND else 150
kolommen = "".join(
    f'<div class="kol" id="kol{k}">' + "".join(f"<p>{n}</p>" for n in (namen[k * PK:(k + 1) * PK] * 2)) + "</div>" for k in range(NK))

HTML = f"""<!doctype html><html lang="nl"><head><meta charset="utf-8"><style>
@font-face {{ font-family:"Jakarta"; font-weight:400 800; src:url("/drie/PlusJakartaSans-var.woff2") format("woff2"); }}
@font-face {{ font-family:"PPSerif"; font-style:normal; src:url("/drie/InstrumentSerif-Regular.woff2") format("woff2"); }}
@font-face {{ font-family:"PPSerif"; font-style:italic; src:url("/drie/InstrumentSerif-Italic.woff2") format("woff2"); }}
:root {{ --ink:#1B2340; --muted:#565B70; --gold:#A06B1C; --gold-d:#74500F; --gold-l:#EBCB8B; --cream:#FCFAF6; }}
* {{ box-sizing:border-box; margin:0; padding:0; }}
html, body {{ width:1080px; height:1920px; overflow:hidden; background:var(--cream); }}
body {{ position:relative; color:var(--ink); font-family:Jakarta, sans-serif; -webkit-font-smoothing:antialiased; }}
.abs {{ position:absolute; left:0; top:0; }}
.serif {{ font-family:"PPSerif", Georgia, serif; font-weight:400; }}
#achter {{ position:absolute; inset:0; background:radial-gradient(120% 80% at 50% 42%, #FFFFFF 0%, #FBF7F1 45%, #EFE5D8 100%); }}
#korrel {{ position:absolute; inset:-60px; background:url(/richting/korrel.png); mix-blend-mode:overlay; opacity:.30; z-index:90; pointer-events:none; }}
#flits {{ position:absolute; inset:0; background:var(--cream); z-index:80; opacity:0; }}

/* opening: muur van echte parfumnamen */
#muur {{ position:absolute; inset:0; overflow:hidden; }}
.kol {{ position:absolute; top:0; width:240px; font:600 25px/50px Jakarta; letter-spacing:-.01em; color:var(--ink); white-space:nowrap; }}
#zacht {{ position:absolute; inset:0; background:radial-gradient(70% 45% at 34% 44%, rgba(252,250,246,.96) 0%, rgba(252,250,246,.7) 55%, rgba(252,250,246,0) 100%); }}
.groot {{ position:absolute; left:84px; font-family:"PPSerif"; letter-spacing:-.02em; line-height:.94; white-space:nowrap; }}
.groot span {{ display:inline-block; }}
.groot i {{ color:var(--gold); }}
#zin1 {{ top:560px; font-size:168px; }}
#lastig {{ top:700px; font-size:330px; }}

/* merk en kop */
#merk {{ display:flex; align-items:center; gap:13px; font:800 30px/1 Jakarta; letter-spacing:-.02em; white-space:nowrap; }}
#merk .logo {{ flex:none; transform:translateY(-4.6px); overflow:visible; }}
#url {{ font:500 36px/1 Jakarta; color:var(--muted); }}
#kop {{ left:84px; top:236px; font-size:150px; line-height:.9; letter-spacing:-.025em; white-space:nowrap; }}
#kop span {{ display:inline-block; }}
#kop i {{ color:var(--gold); }}
#trechter {{ width:1080px; display:flex; justify-content:center; align-items:flex-start; gap:10px; }}
.tel {{ display:flex; flex-direction:column; align-items:center; gap:12px; min-width:180px; }}
.tel b {{ font:800 92px/1 Jakarta; letter-spacing:-.04em; font-variant-numeric:tabular-nums; }}
.tel span {{ font:600 24px/1 Jakarta; color:var(--muted); letter-spacing:.02em; white-space:nowrap; }}
#tel3 b {{ color:var(--gold); }}
.pijl {{ margin-top:30px; display:flex; }}

/* telefoon */
#ruimte {{ position:absolute; inset:0; perspective:2600px; perspective-origin:540px 900px; }}
#vloer {{ position:absolute; width:620px; height:120px; border-radius:50%; background:radial-gradient(closest-side, rgba(27,35,64,.32), rgba(27,35,64,0)); filter:blur(20px); }}
#tel {{ position:absolute; left:0; top:0; width:510px; height:1103px; border-radius:92px; padding:14px; transform-style:preserve-3d;
  background:linear-gradient(135deg, #3a3f4d 0%, #1b1e26 30%, #4a4f5c 52%, #16181e 75%, #2c303a 100%);
  box-shadow: 0 2px 0 1px rgba(255,255,255,.25) inset, 0 60px 120px -20px rgba(27,35,64,.42), 0 30px 50px -30px rgba(27,35,64,.5); }}
.scherm {{ position:relative; width:100%; height:100%; border-radius:80px; overflow:hidden; background:#FCFAF6; }}
.scherm img {{ position:absolute; top:0; left:50%; height:100%; width:auto; transform:translateX(-50%); }}
.eiland {{ position:absolute; left:50%; top:24px; width:150px; height:44px; margin-left:-75px; border-radius:22px; background:#0b0c10; z-index:6; }}
.status {{ position:absolute; left:0; right:0; top:22px; height:50px; padding:0 52px 0 60px; display:flex; justify-content:space-between; align-items:center;
  font:700 27px/1 Jakarta; z-index:5; }}
.status .rechts {{ display:flex; gap:8px; align-items:center; }}
#glans {{ position:absolute; inset:0; border-radius:80px; z-index:7; pointer-events:none; }}
#tik {{ position:absolute; width:120px; height:120px; margin:-60px 0 0 -60px; border-radius:50%; z-index:8;
  background:radial-gradient(circle, rgba(255,255,255,.75) 0%, rgba(255,255,255,.35) 45%, rgba(255,255,255,0) 70%); border:3px solid rgba(255,255,255,.9); }}
.mark {{ position:absolute; width:2px; height:2px; }}

/* zwevende antwoorden */
.pil {{ position:absolute; left:0; top:0; display:flex; align-items:center; gap:14px; height:92px; padding:0 38px 0 28px; border-radius:999px;
  background:var(--ink); color:#fff; font:700 35px/1 Jakarta; letter-spacing:-.01em; white-space:nowrap; z-index:20;
  box-shadow: 0 34px 60px -18px rgba(27,35,64,.55), 0 10px 20px -8px rgba(27,35,64,.35), inset 0 1px 0 rgba(255,255,255,.18); }}

/* uitslag */
#fles {{ position:absolute; inset:0; background:url(/film2/uitslag-fles.png) center/cover; }}
#u-label {{ left:84px; top:300px; display:flex; align-items:center; gap:18px; font:700 24px/1 Jakarta; letter-spacing:.18em; text-transform:uppercase; color:var(--gold-d); }}
#u-label i {{ display:block; width:60px; height:2px; background:var(--gold); }}
.u-naam {{ position:absolute; left:80px; font-family:"PPSerif"; font-size:262px; line-height:.86; letter-spacing:-.025em; white-space:nowrap; }}
#u-n1 {{ top:360px; }} #u-n2 {{ top:580px; color:var(--gold); font-style:italic; }}
#u-sub {{ left:88px; top:850px; font:500 32px/1 Jakarta; color:var(--muted); }}
#u-red {{ left:88px; top:950px; width:420px; list-style:none; display:flex; flex-direction:column; gap:30px; }}
#u-red li {{ display:flex; flex-direction:column; gap:10px; }}
#u-red b {{ font:700 19px/1 Jakarta; letter-spacing:.14em; text-transform:uppercase; color:var(--gold-d); }}
#u-red span {{ display:flex; align-items:center; gap:12px; font:600 34px/1.15 Jakarta; letter-spacing:-.01em; }}

/* ondertitel */
#ot {{ position:absolute; left:540px; top:1430px; width:max-content; max-width:1000px; text-align:center; padding:24px 44px 28px; border-radius:38px;
  background:rgba(255,255,255,.96); box-shadow:0 20px 48px -14px rgba(27,35,64,.30), 0 2px 6px rgba(27,35,64,.06);
  font:800 88px/1.06 Jakarta; letter-spacing:-.025em; color:var(--ink); z-index:60; }}
#ot.groot {{ font-size:124px; padding:28px 52px 34px; border-radius:44px; }}
#ot em {{ font-style:normal; color:var(--gold); }}
</style></head><body>
<div id="achter"></div>
<div id="muur">{kolommen}</div><div id="zacht"></div>
<h1 class="groot" id="zin1"><span id="z0">Een</span> <span id="z1">parfum</span><br><span id="z2">kiezen</span> <span id="z3">voor</span><br><span id="z4">iemand</span> <span id="z5"><i>anders...</i></span></h1>
<h1 class="groot" id="lastig"><span id="l0">Lastig</span><span id="l1"><i>?</i></span></h1>
<div id="merk" class="abs">{LOGO}<span>ParfumPicker</span></div>
<div id="url" class="abs">parfumpicker.nl</div>
<h1 id="kop" class="abs serif"><span id="k0">Zes</span> <span id="k1">korte</span><br><span id="k2"><i>vragen.</i></span></h1>
<div id="trechter" class="abs">{trechter}</div>
<div id="fles"></div>
<div id="u-label" class="abs"><i></i>Onze aanrader</div>
<div class="u-naam" id="u-n1">Kenzo</div><div class="u-naam" id="u-n2">Amour.</div>
<div id="u-sub" class="abs">Kenzo · Eau de Parfum</div>
<ul id="u-red" class="abs">{redenen}</ul>
<div id="vloer" class="abs"></div>
<div id="ruimte"><div id="tel"><div class="scherm" id="scherm">
  <img id="sA" src=""><img id="sB" src="">
  <div class="eiland"></div>{statusbalk}<div id="tik"></div>
  <div class="mark" id="mTik"></div><div class="mark" id="mMidden" style="left:241px; top:520px"></div>
  <div id="glans"></div></div></div></div>
{pillen}{eindpillen}
<p id="ot"></p>
<div id="flits"></div>
<div id="korrel"></div>
<script src="cues.js"></script>
<script>window.TIK = {(W / "film2/tikken.json").read_text()};</script>
<script src="film.js"></script>
</body></html>"""
if LIGGEND:
    for a, n in [("html, body { width:1080px; height:1920px;", "html, body { width:1920px; height:1080px;"),
                 ("perspective-origin:540px 900px;", "perspective-origin:960px 540px;"),
                 ("url(/film2/uitslag-fles.png)", "url(/film2/uitslag-fles-liggend.png)"),
                 ('<span id="z1">parfum</span><br><span id="z2">kiezen</span> <span id="z3">voor</span><br>',
                  '<span id="z1">parfum</span> <span id="z2">kiezen</span><br><span id="z3">voor</span> ')]:
        assert a in HTML, a; HTML = HTML.replace(a, n)
    extra = """
.groot { left:140px; }
#zin1 { top:290px; font-size:178px; } #lastig { top:300px; font-size:340px; }
#zacht { background:radial-gradient(60% 55% at 30% 45%, rgba(252,250,246,.96) 0%, rgba(252,250,246,.7) 55%, rgba(252,250,246,0) 100%); }
#trechter { width:1000px; }
#ot { left:960px; top:955px; max-width:1560px; font-size:74px; padding:20px 42px 24px; border-radius:34px; }
#ot.groot { font-size:108px; padding:24px 52px 30px; }
#u-label { left:140px; top:235px; } .u-naam { left:130px; font-size:236px; } #u-n1 { top:275px; } #u-n2 { top:480px; }
#u-sub { left:140px; top:745px; }
"""
    HTML = HTML.replace("</style>", extra + "</style>", 1)
    laag = """<script>window.LAYOUT = { breed: 1920, hoog: 1080, eenRegel: true,
  P: { in: { x: 1500, y: 1750, rx: 38, ry: -14, rz: -14, s: .78 }, held: { x: 1240, y: 520, rx: 5, ry: -13, rz: 2, s: .8 },
       zij: { x: 1290, y: 520, rx: 6, ry: -18, rz: 3, s: .78 }, duik: { x: 1290, y: 470, rx: 0, ry: 0, rz: 0, s: 3.2 },
       laag: { x: 1320, y: 1750, rx: 30, ry: 14, rz: 10, s: .76 }, eind: { x: 1320, y: 500, rx: 4, ry: 12, rz: -2, s: .76 } },
  merkGroot: [560, 500, 1.9], merkKlein: 'links', merkKleinY: 72, merkEind: [560, 450, 1.9], url: [560, 540],
  slot: { rechts: 1030, y0: 210, dy: 104 }, trechter: [560, 520],
  kolX: [20, 255, 490, 725, 960, 1195, 1430, 1665], kolV: [34, 58, 26, 47, 38, 52, 30, 44],
  kolO: [.10, .15, .07, .13, .09, .12, .08, .11], kolB: [0, 1.5, 3.5, 0, 2, 0, 3, 1] };</script>"""
    HTML = HTML.replace('<script src="cues.js"></script>', laag + '\n<script src="cues.js"></script>')
    (W / "film2/index-liggend.html").write_text(HTML, encoding="utf-8"); print("index-liggend.html geschreven")
else:
    (W / "film2/index.html").write_text(HTML, encoding="utf-8"); print("index.html geschreven")
