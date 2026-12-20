"""Woordtijden uit een stemopname (faster-whisper) of geschat zonder opname.

Gebruik:
  python tijden.py --controleer              vergelijk met film2/cues.js
  python tijden.py <audio> <tekstbestand>    woorden als JSON
  python tijden.py --schat <tekstbestand>    geschatte woorden als JSON
"""
import difflib
import json
import re
import sys
import unicodedata
from pathlib import Path

# Schattingsconstanten, gekalibreerd op stem/stem-film3.wav (ElevenLabs, Martine).
SEC_PER_LETTER = 0.065   # s per letter: roosterzoektocht op de zinsbegin-tijden uit film2/cues.js (stem-film3.wav)
SEC_PER_WOORD = 0.03     # vaste tijd per woord, idem
PAUZE_KOMMA = 0.15       # extra stilte na een komma (opname: 0,04 tot 0,36), idem
PAUZE_PUNT = 0.50        # na punt of vraagteken (opname: 0,30 tot 0,49), idem
PAUZE_PUNTJES = 0.60     # na "..." (opname: 0,55), idem

VERDEEL_PER_LETTER = 0.055  # gewicht per letter bij het verdelen van woorden over zinsdelen (proefondervindelijk, stem-film3.wav)
VERDEEL_PER_WOORD = 0.10    # idem per woord
GEWICHT_WHISPER = 1.0  # hoe zwaar de afstand tot de whisper-woordgrens meetelt in de verdeling over zinsdelen
# Bijstellen met de klank: whisper legt woorden soms tot 0,4 s naast de echte grens. Een zinsgrens valt altijd in een stilte.
STIL_ONDER_PIEK = 24   # dB: een frame is stil als hij zoveel onder de luide delen (95e percentiel) zit
MIN_STILTE = 0.07      # s: kortste stilte die als grens tussen zinnen telt (een k of p in een woord is korter; zinsgrenzen bij Martine: 0,09 s en meer)
MIN_STILTE_KOMMA = 0.04
BLIP = 0.04            # s: een korter stukje klank tussen twee stiltes telt als stilte (adem, klik)
KLAP = 0.08           # s: een stukje klank tussen twee stiltes rond een zinsgrens dat korter is, hoort bij het woord ervoor (de t van 'minuut')
ZOEK_ZIN = 0.5         # s: zo ver zoeken we rond de whisper-grens naar de stilte tussen twee zinnen
ZOEK_KOMMA = 0.25

_modellen = {}


def _model(naam):
    if naam not in _modellen:
        from faster_whisper import WhisperModel
        _modellen[naam] = WhisperModel(naam, device="cpu", compute_type="int8")
    return _modellen[naam]


def _norm(w):
    w = unicodedata.normalize("NFKD", w.lower())
    w = "".join(c for c in w if not unicodedata.combining(c))
    return re.sub(r"[^\w]", "", w)


def _verdeel(woorden, t0, t1):
    """Verdeel de span t0..t1 over woorden naar verhouding van het aantal letters."""
    gew = [max(1, len(_norm(w))) for w in woorden]
    tot = sum(gew)
    uit, t = [], t0
    for w, g in zip(woorden, gew):
        e = t + (t1 - t0) * g / tot
        uit.append([t, e])
        t = e
    return uit


def _koppel(script, whisper):
    """script: lijst woorden; whisper: lijst (woord, s, e). Geeft per scriptwoord [s, e]."""
    a = [_norm(w) for w in script]
    b = [_norm(w[0]) for w in whisper]
    tijden = [None] * len(script)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                tijden[i1 + k] = [whisper[j1 + k][1], whisper[j1 + k][2]]
        elif op == "replace":
            tijden[i1:i2] = _verdeel(script[i1:i2], whisper[j1][1], whisper[j2 - 1][2])
        elif op == "delete":
            vorig = whisper[j1 - 1][2] if j1 > 0 else 0.0
            volgend = whisper[j1][1] if j1 < len(whisper) else vorig
            tijden[i1:i2] = _verdeel(script[i1:i2], vorig, max(vorig, volgend))
        # "insert": extra whisperwoorden negeren
    # altijd oplopend
    t = 0.0
    for tw in tijden:
        tw[0] = max(tw[0], t)
        tw[1] = max(tw[1], tw[0])
        t = tw[1]
    return tijden


def _laad(pad):
    """Audio als mono float32 op 16 kHz, via ffmpeg (PyAV in faster-whisper is hier te nieuw voor de eigen decoder)."""
    import subprocess
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", str(pad), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype="float32")


def _stiltes(x):
    """Stiltes in het signaal als (begin, eind) in seconden, op 10 ms nauwkeurig."""
    import numpy as np
    hop, win = 160, 480                                  # 10 ms stap, 30 ms venster bij 16 kHz
    n = max(1, (len(x) - win) // hop)
    fr = np.lib.stride_tricks.sliding_window_view(x, win)[::hop][:n]
    db = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    stil = db < np.percentile(db, 95) - STIL_ONDER_PIEK
    runs, i = [], 0                                      # (begin, eind, stil?) in frames
    while i < n:
        j = i
        while j < n and stil[j] == stil[i]: j += 1
        runs.append([i, j, bool(stil[i])]); i = j
    for k in range(1, len(runs) - 1):                    # korte klank tussen twee stiltes: stilte
        if not runs[k][2] and (runs[k][1] - runs[k][0]) * .01 < BLIP and runs[k - 1][2] and runs[k + 1][2]: runs[k][2] = True
    uit = []
    for a, b, st in runs:
        if st and uit and uit[-1][1] == a: uit[-1][1] = b
        elif st: uit.append([a, b])
    midden = win / 2 / 16000
    return [(a * .01 + midden, b * .01 + midden) for a, b in uit], (n * .01)


def _stel_bij(tijden, woorden, regels, x):
    """Zet de grenzen tussen zinnen (en waar dat kan tussen zinsdelen met een komma) in de stilte die bij de whisper-grens hoort,
    en schaal de woorden daartussen mee. Zo komen scènegrenzen en ondertitels op de klank."""
    stiltes, duur = _stiltes(x)
    groepen = []                                         # (begin, eind, begin van de laatste stilte): stiltes met korte klappen ertussen
    for a, b in stiltes:
        if groepen and a - groepen[-1][1] <= KLAP: groepen[-1] = (groepen[-1][0], b, a)
        else: groepen.append((a, b, a))
    einden = set(); i = 0
    for r in regels:
        i += len(r.split()); einden.add(i - 1)
    nieuw = {}                                           # woordindex k -> (nieuw eind van k, nieuw begin van k+1)
    for k in range(len(woorden) - 1):
        zin = k in einden
        if not (zin or re.search(r"[,;:]$", woorden[k])): continue
        b = (tijden[k][1] + tijden[k + 1][0]) / 2
        zoek, minst = (ZOEK_ZIN, MIN_STILTE) if zin else (ZOEK_KOMMA, MIN_STILTE_KOMMA)
        kand = [g for g in groepen if g[1] - g[2] >= minst and g[1] >= b - zoek and g[0] <= b + zoek and g[0] > tijden[k][0] + .05]
        if kand:
            def kosten(g):                               # dichtbij de whisper-grens, lang, en het liefst eromheen
                s, e, _ = g; afstand = 0 if s <= b <= e else min(abs(b - s), abs(b - e))
                return 2 * afstand / zoek - min(e - s, .3) / .3 - (1 if s - .03 <= b <= e + .03 else 0)
            _, e, s = min(kand, key=kosten)              # het woord eindigt waar de laatste stilte begint
            nieuw[k] = (s, e)
    # begin van de eerste en eind van de laatste klank
    if stiltes and stiltes[0][0] <= .02 and abs(stiltes[0][1] - tijden[0][0]) < 1.0: begin = stiltes[0][1]
    else: begin = tijden[0][0]
    if stiltes and stiltes[-1][1] >= duur - .02 and abs(stiltes[-1][0] - tijden[-1][1]) < .5: eind = stiltes[-1][0]
    else: eind = tijden[-1][1]
    # whisper zet het eerste woord vaak op 0: alleen dat begin rechtzetten, de rest niet meeschuiven
    tijden = [list(t) for t in tijden]
    if tijden[0][0] < begin: tijden[0][0] = min(begin, tijden[0][1] - .05)
    # stukken tussen de vaste grenzen lineair meeschalen
    uit, a = [list(t) for t in tijden], 0
    grenzen = sorted(nieuw) + [len(woorden) - 1]
    ns = begin
    for k in grenzen:
        ne = nieuw[k][0] if k in nieuw else eind
        os_, oe = tijden[a][0], tijden[k][1]
        f = (ne - ns) / (oe - os_) if oe > os_ else 1
        for j in range(a, k + 1):
            uit[j] = [ns + (tijden[j][0] - os_) * f, ns + (tijden[j][1] - os_) * f]
        if k in nieuw: ns = nieuw[k][1]
        a = k + 1
    return uit


def woorden_uit_audio(pad, tekst: str, taal: str = "nl", model: str = "small") -> list[dict]:
    """`tekst`: één zin of zinsdeel per regel (zoals stem-tekst.txt); een regelgrens valt altijd in een stilte.
    Eén dict per woord van `tekst` (split op witruimte, in volgorde, originele spelling incl. leestekens):
    {"w": "parfum,", "s": 1.08, "e": 1.41}. Tijden in seconden vanaf het begin van het bestand, 2 decimalen."""
    script = tekst.split()
    regels = [r for r in tekst.splitlines() if r.strip()]
    x = _laad(pad)
    segmenten, _ = _model(model).transcribe(
        x, language=taal, initial_prompt=" ".join(script), word_timestamps=True,
        vad_filter=False, beam_size=5)
    whisper = [(w.word, w.start, w.end) for s in segmenten for w in (s.words or [])]
    tijden = _koppel(script, whisper)
    tijden = _stel_bij(tijden, script, regels, x)
    return [{"w": w, "s": round(float(s), 2), "e": round(float(e), 2)} for w, (s, e) in zip(script, tijden)]


def schat_woorden(tekst: str, begin: float = 0.4) -> list[dict]:
    """Zelfde vorm, maar geschat zonder opname (voor een voorlopige render)."""
    uit, t = [], begin
    for w in tekst.split():
        d = SEC_PER_WOORD + SEC_PER_LETTER * len(_norm(w))
        uit.append({"w": w, "s": round(t, 2), "e": round(t + d, 2)})
        t += d
        if w.endswith("..."):
            t += PAUZE_PUNTJES
        elif w[-1] in ".?!":
            t += PAUZE_PUNT
        elif w[-1] in ",;:":
            t += PAUZE_KOMMA
    return uit


# ---- controle tegen de met de hand gemeten tijden ----

SCRIPT = ["Een parfum kiezen voor iemand anders...", "Lastig?", "Niet met de gratis tool ParfumPicker.",
          "Zes korte vragen,", "en onze database berekent", "welk parfum een goede match is.",
          "Zo vind je binnen één minuut", "het perfecte parfum.", "Gratis, en zonder account.",
          "Probeer het nu."]


def _zinnen(woorden):
    """Begin en eind per zin van SCRIPT uit een woordlijst."""
    uit, i = [], 0
    for z in SCRIPT:
        n = len(z.split())
        uit.append((woorden[i]["s"], woorden[i + n - 1]["e"]))
        i += n
    return uit


def _cues(pad):
    js = Path(pad).read_text(encoding="utf-8")
    zinnen = [(float(s), float(e)) for s, e in re.findall(r"\{\s*s:\s*([\d.]+),\s*e:\s*([\d.]+)\s*\}", js)]
    aw = re.search(r"a_woorden:\s*\[([^\]]*)\]", js).group(1)
    return zinnen, [float(x) for x in aw.split(",")]


def _tabel(naam, woorden, zinnen_ref):
    z = _zinnen(woorden)
    print(f"\n{naam}\n zin  cues_s  nu_s   dif    cues_e  nu_e   dif")
    ds, de = [], []
    for k, ((cs, ce), (ns, ne)) in enumerate(zip(zinnen_ref, z), 1):
        ds.append(ns - cs); de.append(ne - ce)
        print(f"{k:4d} {cs:7.2f} {ns:6.2f} {ns - cs:+.2f}   {ce:6.2f} {ne:6.2f} {ne - ce:+.2f}")
    print(f"begin: gem {sum(map(abs, ds)) / len(ds):.3f}, max {max(map(abs, ds)):.2f};  "
          f"eind: gem {sum(map(abs, de)) / len(de):.3f}, max {max(map(abs, de)):.2f}")
    return z


def controleer(model="small"):
    import time
    hier = Path(__file__).resolve().parent.parent
    zinnen_ref, a_ref = _cues(hier / "film2" / "cues.js")
    tekst = "\n".join(SCRIPT)
    t0 = time.time()
    woorden = woorden_uit_audio(hier / "stem" / "stem-film3.wav", tekst, model=model)
    print(f"model {model}, run {time.time() - t0:.1f} s")
    _tabel("Whisper", woorden, zinnen_ref)
    print("a_woorden cues:", a_ref)
    print("a_woorden nu:  ", [w["s"] for w in woorden[:6]])
    schat = schat_woorden(tekst)
    z = _tabel("Schatting", schat, zinnen_ref)
    print(f"totale duur: schatting {schat[-1]['e']:.2f} s, echt {zinnen_ref[-1][1]:.2f} s")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    a = sys.argv[1:]
    if a[:1] == ["--controleer"]:
        controleer(*a[1:2])
    elif a[:1] == ["--schat"]:
        print(json.dumps(schat_woorden(Path(a[1]).read_text(encoding="utf-8")), ensure_ascii=False, indent=1))
    elif len(a) == 2:
        print(json.dumps(woorden_uit_audio(a[0], Path(a[1]).read_text(encoding="utf-8")), ensure_ascii=False, indent=1))
    else:
        print(__doc__)
