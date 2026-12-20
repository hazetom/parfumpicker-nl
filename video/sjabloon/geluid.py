"""Het geluid van een video: zachte effecten (zelf gemaakt uit ruis en tonen, dus zonder rechten van anderen),
de muziek op de maat geknipt zodat de band invalt op de eerste scènewissel en de slotklap op de oproep valt,
ducking onder de stem en loudnorm. Instellingen zoals in video/LEESMIJ.md (de productfilm)."""
import json, pathlib, subprocess, tempfile
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, lfilter

SR = 48000
STEM_VOORAF = 0.4
# ---- muziek: "Clear Horizons", 112 BPM ----
MAAT = 60 / 112 * 4              # 2,143 s
BAND = 4                         # maat 4 (8,57 s): hier valt de band in; daarvoor is het intro
OUTRO = 10                       # maat 10: aanloop naar de slotklap
KLAP = 11                        # maat 11 (23,57 s): de slotklap
LUS = [4, 5, 6, 7]               # deze maten mogen herhaald worden (een frase van vier)
VOOR_OUTRO = [8, 9]              # en deze gaan altijd vlak voor de outro
MUZIEK_DB = -17                  # muziek in totaal zachter
INTRO_X = 1.6                    # het intro 1,6 keer zo luid (het is van zichzelf heel zacht)
FADE_IN = 0.6
LUIDHEID = -14                   # loudnorm I, met TP -1,5
ZONDER_STEM_DB = 5               # zonder stem: vaste versterking in plaats van loudnorm (anders wordt de muziek te hard)

rng = np.random.default_rng(21)


# ---------------------------------------------------------------- effecten (uit scripts/geluid.py van de productfilm)
def t_as(d): return np.arange(int(d * SR)) / SR
def env(d, aanval, val, vorm=2.0):
    t = t_as(d); a = np.clip(t / max(aanval, 1e-4), 0, 1) ** vorm
    return a * np.exp(-np.clip(t - aanval, 0, None) / val)
def norm(x): return x / (np.max(np.abs(x)) + 1e-9)


def band_sweep(d, f0, f1, q=1.2, krom=1.0):
    n = int(d * SR); x = rng.standard_normal(n); y = np.zeros(n); blok = 256; zi = np.zeros(2)
    for i in range(0, n, blok):
        f = f0 * (f1 / f0) ** ((i / n) ** krom)
        w0 = 2 * np.pi * f / SR; al = np.sin(w0) / (2 * q)
        b = np.array([al, 0, -al]); a = np.array([1 + al, -2 * np.cos(w0), 1 - al])
        y[i:i + blok], zi = lfilter(b / a[0], a / a[0], x[i:i + blok], zi=zi)
    return y


def swoosh(d=.55, f0=350, f1=3200, piek=.55):
    x = band_sweep(d, f0, f1, q=1.4)
    t = t_as(d); e = np.where(t < piek * d, (t / (piek * d)) ** 2, np.exp(-(t - piek * d) / (d * .18)))
    return norm(x * e)


def zuig(d=.45): return norm(swoosh(d, 3000, 400, piek=.85))


def tik(f=2600, d=.05):
    t = t_as(d); s = np.sin(2 * np.pi * f * t) * np.exp(-t / .006)
    r = sosfilt(butter(2, 1800, 'hp', fs=SR, output='sos'), rng.standard_normal(len(t))) * np.exp(-t / .002) * .5
    return norm(s + r)


def plop(f0=760, f1=330, d=.12):
    t = t_as(d); f = f1 + (f0 - f1) * np.exp(-t / .02)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(d, .003, .035, 1))


def dof(d=.35):
    t = t_as(d); f = 55 + 45 * np.exp(-t / .03)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .09)
    k = sosfilt(butter(2, 900, 'lp', fs=SR, output='sos'), rng.standard_normal(len(t))) * np.exp(-t / .01) * .4
    return norm(s + k)


def effect(m):
    s = m["soort"]
    if s == "swoosh": return swoosh(m.get("d", .55), m.get("f0", 350), m.get("f1", 3200), m.get("piek", .55))
    if s == "zuig": return zuig(m.get("d", .45))
    if s == "tik": return tik(m.get("f", 2600), m.get("d", .05))
    if s == "plop": return plop(m.get("f0", 760), m.get("f1", 330), m.get("d", .12))
    if s == "dof": return dof(m.get("d", .35))
    return None


def effecten(momenten, duur):
    spoor = np.zeros((int((duur + 1) * SR), 2))
    for m in momenten:
        x = effect(m)
        if x is None: continue
        g = 10 ** (m["db"] / 20); i = max(0, int(m["t"] * SR)); x = x[: len(spoor) - i]
        pan = m.get("pan", 0); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        spoor[i:i + len(x), 0] += x * g * l * 1.414; spoor[i:i + len(x), 1] += x * g * r * 1.414
    return spoor[: int(duur * SR)]


# ---------------------------------------------------------------- muziek
def maten_voor(n):
    """welke maten van de muziek tussen het invallen van de band en de outro komen (n maten)"""
    if n <= 0: return []
    if n == 1: return [VOOR_OUTRO[-1]]
    kern = (LUS * (n // len(LUS) + 1))[: n - 2]
    return kern + VOOR_OUTRO


def muziek_plan(t_band, t_klap):
    """Lijst (filmtijd, muziek_van, muziek_tot): de muziek in stukken van hele maten.
    De slotklap valt op t_klap; de band valt in op de maatgrens die het dichtst bij t_band ligt."""
    t_outro = t_klap - (KLAP - OUTRO) * MAAT
    n = max(0, round((t_outro - t_band) / MAAT))
    t_band = t_outro - n * MAAT
    plan = []
    # intro achterstevoren vanaf de band: maat 3, 2, 1, 0, 3, 2, ... tot het begin van de film
    t, b = t_band, BAND - 1
    while t > 0:
        van = max(0.0, t - MAAT)
        plan.insert(0, (van, b * MAAT + (MAAT - (t - van)), (b + 1) * MAAT))
        t -= MAAT; b = b - 1 if b > 0 else BAND - 1
    t = t_band
    for m in maten_voor(n):
        plan.append((t, m * MAAT, (m + 1) * MAAT)); t += MAAT
    plan.append((t, OUTRO * MAAT, None))
    return plan, t_band


def muziek(pad, plan, t_band, duur):
    x, sr = sf.read(pad, always_2d=True)
    if sr != SR: raise ValueError("muziek.wav moet 48 kHz zijn")
    uit = np.zeros((int(duur * SR), 2)); xf = int(.012 * SR)
    for t, van, tot in plan:
        a = int(van * SR); b = len(x) if tot is None else int(tot * SR)
        stuk = x[a:b].copy()
        stuk[:xf] *= np.linspace(0, 1, xf)[:, None] ** .5          # korte overvloeiing, geen tikjes op de knip
        if tot is not None: stuk[-xf:] *= np.linspace(1, 0, xf)[:, None] ** .5
        i = int(t * SR); stuk = stuk[: max(0, len(uit) - i)]
        uit[i:i + len(stuk)] += stuk
    # intro luider, fade-in
    nb = int(t_band * SR); r = int(.05 * SR)
    g = np.ones(len(uit)); g[:nb] = INTRO_X
    if 0 < nb < len(uit): g[nb:nb + r] = np.linspace(INTRO_X, 1, len(g[nb:nb + r]))
    uit *= g[:, None]
    fi = int(FADE_IN * SR); uit[:fi] *= np.linspace(0, 1, fi)[:, None]
    return uit


def ff(*args):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *map(str, args)], check=True)


def luidheid(pad):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(pad), "-af", "loudnorm=I=-14:TP=-1.5:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    j = p.stderr[p.stderr.rindex("{"):]
    return json.loads(j[: j.index("}") + 1])


def maak(momenten, stem, muziek_pad, t_band, t_klap, duur, doel, werk):
    """stem: pad naar de stem (wav/mp3) of None. Schrijft doel (wav, 48 kHz stereo) en geeft de metingen terug."""
    werk = pathlib.Path(werk); werk.mkdir(parents=True, exist_ok=True)
    n = int(duur * SR)
    fx = effecten(momenten, duur)
    if stem:
        ff("-i", stem, "-af", f"adelay={int(STEM_VOORAF * 1000)}:all=1,apad", "-ar", SR, "-ac", 2, "-t", f"{duur:.3f}", werk / "stem48.wav")
        st, _ = sf.read(werk / "stem48.wav", always_2d=True); st = st[:n]
        st = np.pad(st, ((0, n - len(st)), (0, 0)))
    else:
        st = np.zeros((n, 2))
    plan, t_band = muziek_plan(t_band, t_klap)
    mu = muziek(muziek_pad, plan, t_band, duur)
    sf.write(werk / "muziek-ruw.wav", mu.astype(np.float32), SR)
    sf.write(werk / "stem-sleutel.wav", st.astype(np.float32), SR)
    filt = f"[0:a]highpass=f=45,equalizer=f=2600:t=q:w=1:g=-4,volume={MUZIEK_DB}dB[m]"
    if stem: filt += ";[m][1:a]sidechaincompress=threshold=0.05:ratio=2:attack=40:release=600[uit]"
    else: filt += ";[m]anull[uit]"
    ff("-i", werk / "muziek-ruw.wav", "-i", werk / "stem-sleutel.wav", "-filter_complex", filt, "-map", "[uit]", "-c:a", "pcm_f32le", werk / "muziek-onder.wav")
    mo, _ = sf.read(werk / "muziek-onder.wav", always_2d=True); mo = np.pad(mo[:n], ((0, max(0, n - len(mo))), (0, 0)))
    mix = st + fx + mo
    sf.write(werk / "mix-ruw.wav", mix.astype(np.float32), SR)
    if stem:
        m = luidheid(werk / "mix-ruw.wav")
        ff("-i", werk / "mix-ruw.wav", "-af",
           f"loudnorm=I={LUIDHEID}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
           f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample={SR}", "-c:a", "pcm_s24le", doel)
    else:
        ff("-i", werk / "mix-ruw.wav", "-af", f"volume={ZONDER_STEM_DB}dB,alimiter=limit=0.84:level=false", "-ar", SR, "-c:a", "pcm_s24le", doel)
    uit = luidheid(doel)
    muz = luidheid(werk / "muziek-onder.wav")
    return {"eindmix_lufs": float(uit["input_i"]), "eindmix_piek": float(uit["input_tp"]), "muziek_lufs": float(muz["input_i"]),
            "band_valt_in": round(t_band, 2), "slotklap": round(t_klap, 2)}
