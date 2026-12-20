"""De stem via de ElevenLabs-API, als er een sleutel is. De sleutel staat in C:\\ParfumIdee\\video\\.env (nooit in git):
    ELEVENLABS_API_KEY=...
    ELEVENLABS_VOICE_ID=...      (niet verplicht: zonder zoekt het script de stem "Martine" in je stemmen)
Stem en model zoals in de productfilm: "Martine - Warm, Engaging & Natural", Eleven v4."""
import json, os, pathlib, urllib.error, urllib.parse, urllib.request

API = "https://api.elevenlabs.io"
MODEL = "eleven_v4"
STEMNAAM = "Martine"
ENV = pathlib.Path(r"C:\ParfumIdee\video\.env")


def instellingen():
    w = {}
    pad = pathlib.Path(os.environ.get("PP_VIDEO_ENV") or ENV)
    if pad.exists():
        for r in pad.read_text(encoding="utf-8-sig").splitlines():
            if "=" in r and not r.strip().startswith("#"):
                k, v = r.split("=", 1); w[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID", "ELEVENLABS_MODEL"):
        if os.environ.get(k): w[k] = os.environ[k]
    return w


def _vraag(pad, sleutel, data=None, methode=None):
    req = urllib.request.Request(API + pad, data=json.dumps(data).encode() if data is not None else None, method=methode,
                                 headers={"xi-api-key": sleutel, "Content-Type": "application/json", "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r: return r.read()
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"ElevenLabs gaf fout {e.code}: {e.read()[:300].decode(errors='replace')}") from None


def stem_id(sleutel):
    j = json.loads(_vraag("/v2/voices?" + urllib.parse.urlencode({"search": STEMNAAM, "page_size": 20}), sleutel))
    for v in j.get("voices", []):
        if v.get("name", "").lower().startswith(STEMNAAM.lower()): return v["voice_id"]
    raise RuntimeError(f"De stem '{STEMNAAM}' staat niet bij je stemmen in ElevenLabs. Voeg hem toe via Voice Library "
                       f"(zoek op Martine, klik op Add to my voices), of zet ELEVENLABS_VOICE_ID=... in {ENV}.")


def maak(tekst, doel):
    """Maakt de stem als mp3 (44,1 kHz). Geeft het pad terug, of None als er geen sleutel is."""
    w = instellingen()
    sleutel = w.get("ELEVENLABS_API_KEY")
    if not sleutel: return None
    vid = w.get("ELEVENLABS_VOICE_ID") or stem_id(sleutel)
    mp3 = _vraag(f"/v1/text-to-speech/{vid}?output_format=mp3_44100_128", sleutel,
                 {"text": tekst, "model_id": w.get("ELEVENLABS_MODEL", MODEL), "language_code": "nl"}, "POST")
    pathlib.Path(doel).write_bytes(mp3)
    return doel
