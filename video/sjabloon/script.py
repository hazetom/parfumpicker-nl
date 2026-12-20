"""Leest het script van een video (script.txt) en rekent alle tijden uit zodra de woordtijden bekend zijn.

Vorm van script.txt (zie HOE-MAAK-IK-EEN-VIDEO.md):

    titel: Eau de toilette of eau de parfum
    [titel]
    kop: Eau de toilette | of eau de *parfum?*
    > Eau de toilette, of eau de parfum?
    [naast]
    links: Eau de | toilette
    ...

Regels met `>` zijn de stem. `*woorden*` worden goud in de ondertitel, ` / ` dwingt een nieuw ondertitelblok af.
Velden die vaker mogen (rij, fase, fles, punt) worden lijsten. Een veld mag eindigen op `@woord`: dan komt het in beeld
als dat woord gezegd wordt.
"""
import json, re, unicodedata, pathlib

SOORTEN = {"titel", "naast", "tijd", "flessen", "lijst", "telefoon", "eind"}
LIJSTVELDEN = {"rij": "rijen", "fase": "fases", "fles": "flessen", "punt": "punten"}
STEM_VOORAF = 0.4          # stilte voor de stem, zoals in de productfilm
NA_OPROEP = 1.9            # zo lang blijft de eindkaart staan na het laatste woord
VOOR_SCENE = 0.3           # een scène begint zo lang voor zijn eerste woord
MAX_BLOK = 36              # tekens per ondertitelblok
MAX_REGEL = 18             # tekens per regel in de staande versie
ZWAK = {"de", "een", "en", "of", "op", "in", "met", "voor", "van", "aan", "te", "dan", "als", "om", "naar", "bij", "zo", "zijn", "mijn", "onze"}   # hier eindigt een regel liever niet


class ScriptFout(Exception):
    pass


def norm(w):
    w = unicodedata.normalize("NFKD", w.lower())
    return "".join(c for c in w if c.isalnum())


def markeer(tekst):
    """'Wat is het *verschil?*' -> [('Wat', False), ..., ('verschil?', True)]. Een sterretje mag voor of na een leesteken sluiten."""
    uit, aan = [], False
    for tok in tekst.split():
        schoon = tok.replace("*", "")
        if tok.startswith("*"): aan = True
        em = aan
        if re.search(r"\*[.,?!:;…]*$", tok) and not (tok.startswith("*") and tok.count("*") == 1): aan = False
        if schoon: uit.append((schoon, em))
    return uit


def html_kop(tekst):
    """'Eau de | *toilette*' -> 'Eau de<br><i>toilette</i>' (voor koppen in de serif-letter)."""
    regels = []
    for r in tekst.split("|"):
        delen, open_ = [], False
        for w, em in markeer(r):
            if em and not open_: delen.append("<i>"); open_ = True
            if not em and open_: delen[-1] += "</i>"; open_ = False
            delen.append(w)
        if open_: delen[-1] += "</i>"
        regels.append(" ".join(delen).replace("<i> ", "<i>"))
    return "<br>".join(regels)


def html_tekst(tekst):
    return html_kop(tekst).replace("<i>", "<em>").replace("</i>", "</em>")


def lees(pad):
    pad = pathlib.Path(pad)
    meta, scenes, sc = {}, [], None
    for nr, ruw in enumerate(pad.read_text(encoding="utf-8-sig").splitlines(), 1):
        s = ruw.strip()
        if not s or s.startswith("#"): continue
        m = re.fullmatch(r"\[\s*(\w+)\s*\]", s)
        if m:
            soort = m.group(1).lower()
            if soort not in SOORTEN: raise ScriptFout(f"regel {nr}: onbekende scène [{soort}]. Kies uit: {', '.join(sorted(SOORTEN))}")
            sc = {"soort": soort, "velden": {}, "regels": [], "nr": nr}; scenes.append(sc); continue
        if s.startswith(">"):
            if sc is None: raise ScriptFout(f"regel {nr}: een stemregel (>) moet in een scène staan")
            sc["regels"].append(s[1:].strip()); continue
        if ":" in s:
            k, v = (x.strip() for x in s.split(":", 1)); k = k.lower()
            if sc is None: meta[k] = v
            elif k in LIJSTVELDEN: sc["velden"].setdefault(LIJSTVELDEN[k], []).append(v)
            else: sc["velden"][k] = v
            continue
        raise ScriptFout(f"regel {nr}: niet begrepen: {s!r}")
    if not scenes: raise ScriptFout("het script heeft geen scènes")
    if scenes[-1]["soort"] != "eind": raise ScriptFout("de laatste scène moet [eind] zijn (logo, parfumpicker.nl en de oproep)")
    if not scenes[-1]["regels"]: raise ScriptFout("de eindscène heeft een stemregel nodig: de oproep om de keuzehulp te proberen")
    # woorden van de stem, met per woord: tekst, goud, knip na dit woord (voor de ondertitels), scène, regel
    woorden = []
    for i, sc in enumerate(scenes):
        sc["regel_w"] = []
        for r in sc["regels"]:
            w0 = len(woorden)
            for deel_nr, deel in enumerate(r.split(" / ")):
                for w, em in markeer(deel):
                    woorden.append({"w": w, "em": em, "knip": False, "scene": i})
                if woorden and deel_nr < r.count(" / "): woorden[-1]["knip"] = True
            sc["regel_w"].append((w0, len(woorden) - 1))
    meta.setdefault("titel", pad.parent.name)
    return {"meta": meta, "scenes": scenes, "woorden": woorden}


def stemtekst(script):
    """De tekst om in ElevenLabs te plakken: één zin per regel, zonder opmaaktekens."""
    regels = []
    for sc in script["scenes"]:
        for a, b in sc["regel_w"]:
            regels.append(" ".join(w["w"] for w in script["woorden"][a:b + 1]))
    return "\n".join(regels) + "\n"


# ---------------------------------------------------------------- ondertitels
def _knip_score(woorden, i, met_leesteken=True):
    """kosten om te knippen voor woord i (links = woorden[:i])"""
    links = len(" ".join(w["toon"] for w in woorden[:i])); rechts = len(" ".join(w["toon"] for w in woorden[i:]))
    if links < 5 or rechts < 5: return 1e9
    k = abs(links - rechts)
    if met_leesteken and not re.search(r"[,.:;?!]$", woorden[i - 1]["w"]): k += 14
    if norm(woorden[i - 1]["w"]) in ZWAK: k += 25
    return k


def _splits(ws, maxlen):
    if len(" ".join(w["toon"] for w in ws)) <= maxlen or len(ws) < 2: return [ws]
    i = min(range(1, len(ws)), key=lambda i: _knip_score(ws, i))
    return _splits(ws[:i], maxlen) + _splits(ws[i:], maxlen)


def _toon(w):
    """het laatste woord van een ondertitelblok: zonder punt, komma, dubbele punt en puntkomma aan het eind"""
    return w if w.endswith("...") or w.endswith("…") else re.sub(r"[.,;:]+$", "", w)


def _html(ws, staand):
    def stuk(ws_):
        delen, open_ = [], False
        for w in ws_:
            if w["em"] and not open_: delen.append("<em>" + w["toon"]); open_ = True; continue
            if not w["em"] and open_: delen[-1] += "</em>"; open_ = False
            delen.append(w["toon"])
        if open_: delen[-1] += "</em>"
        return " ".join(delen)
    tekst = " ".join(w["toon"] for w in ws)
    if staand and len(tekst) > MAX_REGEL and len(ws) > 1:
        i = min(range(1, len(ws)), key=lambda i: _knip_score(ws, i, met_leesteken=False))
        if _knip_score(ws, i, False) < 1e9: return stuk(ws[:i]) + "<br>" + stuk(ws[i:])
    return stuk(ws)


def ondertitels(script, tijden):
    W = [{**w, "toon": w["w"], **tijden[i]} for i, w in enumerate(script["woorden"])]
    blokken, laatste = [], script["scenes"][-1]["regel_w"][-1]
    for sc in script["scenes"]:
        kop = sc["velden"].get("kop") or " ".join(sc["regels"])          # zonder kop staat de zin zelf groot in beeld
        kopwoorden = {norm(w) for w, _ in markeer(kop.replace("|", " "))} if sc["soort"] == "titel" else set()
        for a, b in sc["regel_w"]:
            if kopwoorden and sum(norm(w["w"]) in kopwoorden for w in W[a:b + 1]) >= .5 * (b - a + 1): continue   # staat al groot in beeld
            delen, huidig = [], []
            for w in W[a:b + 1]:
                huidig.append(w)
                if w["knip"]: delen.append(huidig); huidig = []
            if huidig: delen.append(huidig)
            for deel in delen:
                for blok in _splits(deel, MAX_BLOK):
                    blok = blok[:-1] + [{**blok[-1], "toon": _toon(blok[-1]["w"])}]
                    blokken.append({"t": blok[0]["s"], "e": blok[-1]["e"], "html": _html(blok, True), "groot": False})
            if (a, b) == laatste: blokken[-1]["groot"] = True
    return blokken


# ---------------------------------------------------------------- tijden en ankers
def _zoek_woord(W, a, b, doel, vanaf):
    d = norm(doel)
    for i in range(max(a, vanaf), b + 1):
        if norm(W[i]["w"]).startswith(d): return i
    for i in range(a, b + 1):
        if norm(W[i]["w"]).startswith(d): return i
    raise ScriptFout(f"anker @{doel}: dat woord staat niet in de stem van deze scène")


def _anker(v):
    m = re.search(r"\s@(\S+)\s*$", v)
    return (v[: m.start()].strip(), m.group(1)) if m else (v, None)


def tijdlijn(script, tijden):
    """Vult per scène begin, eind en de tijden van alles wat in beeld komt. tijden: per woord {"s", "e"} in filmtijd."""
    W = [{**w, **tijden[i]} for i, w in enumerate(script["woorden"])]
    scenes = script["scenes"]
    for i, sc in enumerate(scenes):
        if sc["regels"]:
            a = sc["regel_w"][0][0]; b = sc["regel_w"][-1][1]
            sc["w"] = (a, b)
            vorig_eind = W[a - 1]["e"] if a > 0 else 0
            sc["s"] = 0.0 if i == 0 else max(vorig_eind + .05, W[a]["s"] - VOOR_SCENE)
        else:
            raise ScriptFout(f"scène [{sc['soort']}] (regel {sc['nr']}) heeft geen stemregels")
    for i, sc in enumerate(scenes):
        sc["e"] = scenes[i + 1]["s"] if i + 1 < len(scenes) else W[-1]["e"] + NA_OPROEP
    eind = scenes[-1]["e"]

    def plaats(items, sc):
        """ken elk item een tijd toe: een @anker, anders verdeeld over de stemregels van de scène"""
        a, b = sc["w"]; regels = sc["regel_w"]; n, nr = len(items), len(regels)
        uit, vanaf = [], a
        for k, (tekst, ank) in enumerate(items):
            if ank:
                j = _zoek_woord(W, a, b, ank, vanaf); vanaf = j + 1; t = W[j]["s"]
            elif n <= nr:
                t = W[regels[k * nr // n][0]]["s"]
            else:
                t0, t1 = W[a]["s"], W[a]["s"] + (W[b]["e"] - W[a]["s"]) * .7
                t = t0 + (t1 - t0) * k / max(1, n - 1)
            uit.append((tekst, round(t, 3)))
        return uit

    film = []
    for i, sc in enumerate(scenes):
        v, soort = sc["velden"], sc["soort"]
        d = {"soort": soort, "s": round(sc["s"], 3), "e": round(sc["e"], 3), "logo": soort in ("naast", "tijd", "flessen", "lijst")}
        if soort == "titel":
            a, b = sc["w"]
            kop = v.get("kop") or " ".join(w["w"] for w in W[a:b + 1])
            regels, vanaf, vorige = [], a, sc["s"] + .2
            for r in kop.split("|"):
                rij = []
                for w, em in markeer(r):
                    try:
                        j = _zoek_woord(W, vanaf, b, w, vanaf) if vanaf <= b else None
                    except ScriptFout:
                        j = None
                    if j is not None and j >= vanaf: t = W[j]["s"]; vanaf = j + 1
                    else: t = vorige + .12
                    vorige = t; rij.append({"w": w, "em": em, "t": round(t, 3)})
                regels.append(rij)
            d.update(kop=regels, muur=v.get("muur", "ja" if i == 0 else "nee").lower() == "ja")
        elif soort == "naast":
            if "links" not in v or "rechts" not in v or not v.get("rijen"): raise ScriptFout("[naast] heeft links:, rechts: en minstens één rij: nodig")
            rijen = []
            for tekst, t in plaats([_anker(r) for r in v["rijen"]], sc):
                delen = [x.strip() for x in tekst.split("|")]
                if len(delen) == 2: delen = [""] + delen
                if len(delen) != 3: raise ScriptFout(f"rij: {tekst!r} moet 'links | rechts' of 'label | links | rechts' zijn")
                rijen.append({"label": delen[0], "links": html_tekst(delen[1]), "rechts": html_tekst(delen[2]), "t": t})
            d.update(links=html_kop(v["links"]), rechts=html_kop(v["rechts"]), rijen=rijen)
        elif soort == "tijd":
            fases = []
            for tekst, t in plaats([_anker(f) for f in v.get("fases", [])], sc):
                delen = [x.strip() for x in tekst.split("|")]
                if len(delen) < 2: raise ScriptFout(f"fase: {tekst!r} moet 'naam | wanneer | noot, noot' zijn")
                noten = [x.strip() for x in (delen[2] if len(delen) > 2 else "").split(",") if x.strip()]
                fases.append({"naam": html_kop(delen[0]), "wanneer": delen[1], "noten": [{"tekst": x, "icoon": icoon_voor(x)} for x in noten], "t": t})
            if not 2 <= len(fases) <= 4: raise ScriptFout("[tijd] heeft twee tot vier fase:-regels nodig")
            d.update(fases=fases)
        elif soort == "flessen":
            items = plaats([_anker(f) for f in v.get("flessen", [])], sc)
            if not 2 <= len(items) <= 4: raise ScriptFout("[flessen] heeft twee tot vier fles:-regels nodig")
            d.update(flessen=[dict(fles_gegevens(tekst), t=t) for tekst, t in items])
        elif soort == "lijst":
            punten = plaats([_anker(p) for p in v.get("punten", [])], sc)
            if not 2 <= len(punten) <= 4: raise ScriptFout("[lijst] heeft twee tot vier punt:-regels nodig")
            d.update(kop=html_kop(v["kop"]) if v.get("kop") else None, kop_t=round(sc["s"] + .15, 3),
                     punten=[{"html": html_tekst(p), "t": t} for p, t in punten])
        elif soort == "telefoon":
            d.update(vragen=int(v.get("vragen", 3)), reken=v.get("reken", "nee").lower() == "ja")
        elif soort == "eind":
            d.update(oproep_t=round(W[sc["regel_w"][-1][0]]["s"], 3))
        film.append(d)
    return film, round(eind, 3)


# ---------------------------------------------------------------- noten en flessen
ICONEN = {
    "citrus": ["citroen", "bergamot", "sinaasappel", "mandarijn", "grapefruit", "limoen", "citrus"],
    "flower-2": ["bloem", "bloemen", "roos", "jasmijn", "lelie", "viooltje", "iris", "pioenroos", "oranjebloesem", "tuberoos"],
    "leaf": ["kruiden", "lavendel", "munt", "salie", "basilicum", "rozemarijn", "thee", "gras"],
    "flame": ["peper", "kaneel", "kardemom", "gember", "nootmuskaat", "kruidnagel"],
    "trees": ["hout", "cederhout", "sandelhout", "vetiver", "eikenmos", "mos"],
    "bean": ["vanille", "tonkaboon", "koffie", "cacao"],
    "feather": ["muskus"],
    "sun": ["amber", "hars"],
    "cherry": ["fruit", "peer", "perzik", "framboos", "appel", "bes", "bessen"],
}


def icoon_voor(noot):
    n = norm(noot)
    for ic, woorden in ICONEN.items():
        if any(n == norm(w) or n.endswith(norm(w)) for w in woorden): return ic
    return None


KLEUREN = {   # vloeistof van het 3D-flesje: kleur onderin, kleur bovenin
    "roze": ["#EFA3B5", "#FBDCE3"], "lichtblauw": ["#9FBBD8", "#E1EBF5"], "blauw": ["#4F6FA3", "#A3B9DB"],
    "donkerblauw": ["#243663", "#5B74A6"], "amber": ["#B8712A", "#EBBE78"], "goud": ["#D4A04A", "#F4E0AA"],
    "helder": ["#E9E2D6", "#FAF7F1"], "groen": ["#86AE93", "#D5E7DA"], "paars": ["#957CB5", "#DDD1EC"],
}
CONCENTRATIE = {"EDT": "eau de toilette", "EDP": "eau de parfum", "EDC": "eau de cologne", "Parfum": "parfum", "Extrait": "extrait"}
REPO = pathlib.Path(__file__).resolve().parents[2]
_data = {}


def _parfums():
    if "p" not in _data:
        _data["p"] = {}
        pf = REPO / "data/parfums.jsonl"
        if pf.exists():
            for r in pf.read_text(encoding="utf-8").splitlines():
                if r.strip(): x = json.loads(r); _data["p"][x["id"]] = x
        af = REPO / "data/aanbod.json"
        _data["a"] = json.loads(af.read_text(encoding="utf-8")) if af.exists() else {"parfums": {}}
    return _data["p"], _data["a"]


def prijs_tekst(bedrag):
    return "vanaf € " + f"{bedrag:.2f}".replace(".", ",")


def fles_gegevens(tekst):
    """fles: <id uit data/parfums.jsonl> | <kleur> [| naam=... | sub=... | prijs=... | etiket=...]
       of:   fles: <naam> | <onderregel> | <prijs> | <kleur>"""
    delen = [x.strip() for x in tekst.split("|")]
    extra = dict(x.split("=", 1) for x in delen if "=" in x)
    delen = [x for x in delen if "=" not in x]
    parfums, aanbod = _parfums()
    if delen[0] in parfums:
        p = parfums[delen[0]]
        conc = p.get("concentratie", "")
        naam = re.sub(r"\s*(Eau de (Parfum|Toilette|Cologne)|Parfum|Extrait)\s*$", "", p["naam"], flags=re.I) or p["naam"]
        sub = p["merk"] + (" · " + CONCENTRATIE.get(conc, conc.lower()) if conc else "")
        a = aanbod["parfums"].get(p["id"])
        prijs = prijs_tekst(a["vanaf"]) if a and a.get("vanaf") else ""
        kleur = delen[1] if len(delen) > 1 else "helder"
        etiket = "ELIXIR" if "elixir" in p["naam"].lower() else CONCENTRATIE.get(conc, "eau de parfum").upper()
        bron = f"data/parfums.jsonl en data/aanbod.json ({aanbod.get('bijgewerkt', '?')})"
    else:
        while len(delen) < 4: delen.append("")
        naam, sub, prijs, kleur = delen[:4]; kleur = kleur or "helder"
        etiket = "EAU DE PARFUM"; bron = "script"
    naam, sub, prijs, etiket = extra.get("naam", naam), extra.get("sub", sub), extra.get("prijs", prijs), extra.get("etiket", etiket).upper()
    if kleur not in KLEUREN: raise ScriptFout(f"fles: onbekende kleur {kleur!r}. Kies uit: {', '.join(KLEUREN)}")
    return {"naam": html_kop(naam), "sub": sub, "prijs": prijs, "kleur": kleur, "etiket": etiket, "bron": bron}
