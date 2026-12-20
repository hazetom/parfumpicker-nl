"""Eén commando voor een uitlegvideo in de stijl van de productfilm, verticaal (1080x1920) en liggend (1920x1080).

    python video/sjabloon/maak.py C:\\ParfumIdee\\video\\uit\\<naam-van-de-video>

In die map staat script.txt. Het commando:
  1. schrijft stem-tekst.txt (om in ElevenLabs te plakken);
  2. zoekt de stem: stem.wav of stem.mp3 in de map, anders via de ElevenLabs-API als er een sleutel is;
  3. haalt de woordtijden uit de stem (of schat ze, zonder stem);
  4. rendert beide formaten met ondertitels, effecten en muziek.
Zonder stem komen er voorlopige versies (<naam>-staand-voorlopig.mp4): het beeld klopt, de tijden zijn geschat.

Opties:  --alleen staand|liggend   --stills 2.5,8,14   --snel (zonder bewegingsonscherpte, voor een proef)
"""
import argparse, hashlib, json, pathlib, sys, time

HIER = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import script as S, tijden, klaarzetten, pagina, render, geluid, stem_api  # noqa: E402

FORMATEN = ("staand", "liggend")


def zoek_stem(map_):
    for naam in ("stem.wav", "stem.mp3", "stem.m4a"):
        if (map_ / naam).exists(): return map_ / naam
    return None


def woordtijden(map_, stem, tekst, werk):
    """per woord {"s","e"} in filmtijd (met de stilte vooraf), uit de stem of geschat; uit de stem bewaard in tijden.json"""
    if stem is None:
        return [{"s": round(w["s"] + S.STEM_VOORAF, 3), "e": round(w["e"] + S.STEM_VOORAF, 3)} for w in tijden.schat_woorden(tekst, begin=0)]
    sleutel = hashlib.sha1(stem.read_bytes() + tekst.encode()).hexdigest()
    cache = werk / "tijden.json"
    if cache.exists():
        c = json.loads(cache.read_text(encoding="utf-8"))
        if c.get("sleutel") == sleutel: return c["woorden"]
    print("woordtijden uit de stem halen (faster-whisper) ...", flush=True)
    w = tijden.woorden_uit_audio(stem, tekst)
    uit = [{"s": round(x["s"] + S.STEM_VOORAF, 3), "e": round(x["e"] + S.STEM_VOORAF, 3)} for x in w]
    cache.write_text(json.dumps({"sleutel": sleutel, "woorden": uit, "ruw": w}, ensure_ascii=False, indent=0), encoding="utf-8")
    return uit


def main():
    ap = argparse.ArgumentParser(description="Maak een uitlegvideo uit script.txt")
    ap.add_argument("map", help="map van de video, met script.txt")
    ap.add_argument("--alleen", choices=FORMATEN)
    ap.add_argument("--stills", help="alleen beelden op deze tijden, bijvoorbeeld 2.5,8,14")
    ap.add_argument("--snel", action="store_true", help="zonder bewegingsonscherpte (zes keer sneller), voor een proef")
    a = ap.parse_args()
    map_ = pathlib.Path(a.map).resolve()
    if not (map_ / "script.txt").exists(): sys.exit(f"Geen script.txt in {map_}")
    naam = map_.name
    werk = map_ / "werk"; werk.mkdir(exist_ok=True)
    t0 = time.time()

    sc = S.lees(map_ / "script.txt")
    tekst = S.stemtekst(sc)
    (map_ / "stem-tekst.txt").write_text(tekst, encoding="utf-8")
    media = klaarzetten.zet_klaar(stil=True)

    stem = zoek_stem(map_)
    if stem is None and not a.stills:
        try:
            if stem_api.maak(tekst, map_ / "stem.mp3"):
                print("stem gemaakt via de ElevenLabs-API: stem.mp3"); stem = map_ / "stem.mp3"
        except RuntimeError as e:
            print("Stem via de API lukte niet:", e)
    voorlopig = stem is None
    print(f"{naam}: {'geen stem, dus geschatte tijden (voorlopige versie)' if voorlopig else 'stem: ' + stem.name}")

    tw = woordtijden(map_, stem, tekst, werk)
    scenes, eind = S.tijdlijn(sc, tw)
    ot = S.ondertitels(sc, tw)
    woorden = [{"w": w["w"], **tw[i]} for i, w in enumerate(sc["woorden"])]
    flessen = [(f["kleur"], f["etiket"]) for s in scenes for f in s.get("flessen", [])]
    klaarzetten.flessen(flessen)
    for s in scenes:
        for f in s.get("flessen", []): f["beeld"] = "/media/flessen/" + klaarzetten.fles_naam(f["kleur"], f["etiket"])
    (werk / "tijdlijn.json").write_text(json.dumps({"eind": eind, "scenes": scenes, "ondertitels": ot}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"duur {eind:.1f} s, {len(scenes)} scènes: " + ", ".join(f"{s['soort']} {s['s']:.1f}" for s in scenes))

    formaten = [a.alleen] if a.alleen else list(FORMATEN)
    paginas = {}
    for f in formaten:
        paginas[f] = werk / f"{f}.html"
        paginas[f].write_text(pagina.bouw(scenes, eind, woorden, ot, f), encoding="utf-8")

    if a.stills:
        ts = [float(x) for x in a.stills.split(",")]
        for f in formaten:
            for p in render.stills(paginas[f], f, media, ts, werk / "stills"): print(p)
        return

    momenten = render.geluidsmomenten(paginas[formaten[0]], formaten[0], media)
    t_band = next((s["s"] for s in scenes if s["soort"] != "titel"), .5)   # de band valt in na de titels, zoals in de productfilm
    t_klap = scenes[-1]["oproep_t"]
    meting = geluid.maak(momenten, stem, media / "muziek.wav", t_band, t_klap, eind, werk / "eindmix.wav", werk)
    print("geluid:", meting)

    achter = "-voorlopig" if voorlopig else ""
    for f in formaten:
        beeld = render.video(paginas[f], f, media, eind, werk / f"{f}-beeld.mp4", werk, sub=1 if a.snel else render.SUB)
        doel = map_ / f"{naam}-{f}{achter}.mp4"
        geluid.ff("-i", beeld, "-i", werk / "eindmix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                  "-shortest", "-movflags", "+faststart", doel)
        print("klaar:", doel, flush=True)
        if not voorlopig: (map_ / f"{naam}-{f}-voorlopig.mp4").unlink(missing_ok=True)
    print(f"tijd: {(time.time() - t0) / 60:.1f} min")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        main()
    except S.ScriptFout as e:
        sys.exit(f"Fout in script.txt: {e}")
