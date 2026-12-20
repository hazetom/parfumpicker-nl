"""Maakt zachte geluidseffecten (swooshes, tikjes, belletjes) op de momenten uit film2/film.js en mixt ze met de stem.
Alles wordt hier zelf gesynthetiseerd, dus vrij van rechten. Uitvoer: stem/mix.wav (48 kHz stereo)."""
import json, subprocess, numpy as np
from scipy.signal import butter, sosfilt, lfilter
import soundfile as sf

SR = 48000
W = "/home/claude/video-work"
cu = json.loads(subprocess.run(["node", "-e", f"global.window={{}};require('{W}/film2/cues.js');console.log(JSON.stringify(window.CUES))"],
                               capture_output=True, text=True, check=True).stdout)
C = [(z["s"], z["e"]) for z in cu["zinnen"]]; EIND = cu["eind"]
woord = lambda i, f: C[i][0] + (C[i][1] - C[i][0]) * f
rng = np.random.default_rng(21)

# ---------- bouwstenen ----------
def t_as(d): return np.arange(int(d * SR)) / SR
def env(d, aanval, val, vorm=2.0):
    t = t_as(d); a = np.clip(t / max(aanval, 1e-4), 0, 1) ** vorm
    return a * np.exp(-np.clip(t - aanval, 0, None) / val)
def norm(x): return x / (np.max(np.abs(x)) + 1e-9)

def band_sweep(d, f0, f1, q=1.2, krom=1.0):
    """ruis door een bandfilter waarvan de frequentie verschuift (swoosh)"""
    n = int(d * SR); x = rng.standard_normal(n); y = np.zeros(n); blok = 256
    zi = np.zeros(2)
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

def zuig(d=.45):                     # omgekeerde swoosh: naar binnen
    return norm(swoosh(d, 3000, 400, piek=.85))

def tik(f=2600, d=.05):
    t = t_as(d); s = np.sin(2 * np.pi * f * t) * np.exp(-t / .006)
    r = sosfilt(butter(2, 1800, 'hp', fs=SR, output='sos'), rng.standard_normal(len(t))) * np.exp(-t / .002) * .5
    return norm(s + r)

def plop(f0=760, f1=330, d=.12):
    t = t_as(d); f = f1 + (f0 - f1) * np.exp(-t / .02)
    fase = 2 * np.pi * np.cumsum(f) / SR
    return norm(np.sin(fase) * env(d, .003, .035, 1))

def bel(grond=1568, d=1.1, delen=((1, 1), (1.5, .45), (2, .3), (3.01, .12))):
    t = t_as(d); s = sum(a * np.sin(2 * np.pi * grond * m * t + rng.uniform(0, 6)) * np.exp(-t / (d * .32 / m ** .3)) for m, a in delen)
    return norm(s * np.clip(t / .004, 0, 1))

def fonkel():                        # drie piepkleine belletjes oplopend
    uit = np.zeros(int(.75 * SR))
    for i, f in enumerate((2093, 2637, 3136)):
        b = bel(f, .55) * (.9 - i * .15); o = int(i * .045 * SR); uit[o:o + len(b)] += b
    return norm(uit)

def dof(d=.35):                      # zachte lage klap
    t = t_as(d); f = 55 + 45 * np.exp(-t / .03)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .09)
    k = sosfilt(butter(2, 900, 'lp', fs=SR, output='sos'), rng.standard_normal(len(t))) * np.exp(-t / .01) * .4
    return norm(s + k)

def stijger(d=.55):                  # aanloop naar de duik in het scherm
    x = band_sweep(d, 300, 5200, q=2.0, krom=1.6)
    t = t_as(d); return norm(x * (t / d) ** 2.2)

# ---------- momenten (dezelfde formules als film.js) ----------
T_NIET, T_MERK, T3 = C[2][0], cu["merk"], C[3][0] - .25
t0, tE = C[3][0] + .25, C[5][0] - .25; D = (tE - t0) / 6
TK = [t0 + k * D for k in range(6)]
D0, E0, F0 = C[5][0] - .15, C[6][0] - .15, C[8][0] - .3

spoor = np.zeros((int((EIND + 1) * SR), 2))
def zet(t, x, db, pan=0.0):
    g = 10 ** (db / 20); i = int(t * SR); x = x[: len(spoor) - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    spoor[i:i + len(x), 0] += x * g * l * 1.414; spoor[i:i + len(x), 1] += x * g * r * 1.414

zet(C[1][0] - .02, dof(), -21)                                   # "Lastig?"
zet(T_NIET - .05, swoosh(.6, 300, 3400, .5), -25)                # muur weg
zet(T_NIET + .25, swoosh(.8, 220, 1500, .35), -27, -.1)          # telefoon komt binnen
zet(T_MERK - .12, swoosh(.38, 1400, 5200, .55), -35, .2)        # logo: alleen een zacht luchtje
zet(T3 + .05, swoosh(.5, 500, 1800, .5), -31, .15)               # telefoon schuift opzij
for k, T in enumerate(TK):
    zet(T + .38 * D, tik(2500 + 120 * k), -27, .25)              # tik op het scherm
    zet(T + .5 * D, plop(700 + 40 * k, 300 + 20 * k), -27, -.35)  # antwoord vliegt naar links
zet(D0, tik(2700), -27, .25)                                     # "Zoek het parfum"
zet(D0 + .1, zuig(.5), -27)                                      # antwoorden het scherm in
for i in range(4):
    zet(D0 + .45 + i * .36, tik(1900 + 260 * i, .04), -28, (i - 1.5) * .2)   # getallen bovenin
zet(E0 + .02, stijger(.55), -24)                                 # duik in het scherm
zet(E0 + .55, dof(.4), -25)                                      # zachte landing bij de uitslag
zet(F0, swoosh(.75, 260, 2600, .45), -26)                        # uitslag weg, telefoon terug
zet(C[9][0] - .04, plop(620, 280, .16), -26)                    # "Probeer het nu"

# ---------- mix met de stem ----------
stem, sr_s = sf.read(f"{W}/stem/stem-film3.wav")
if sr_s != SR:
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{W}/stem/stem-film3.wav", "-ar", str(SR), f"{W}/stem/stem48.wav"], check=True)
    stem, _ = sf.read(f"{W}/stem/stem48.wav")
if stem.ndim == 1: stem = np.stack([stem, stem], 1)
n = int(EIND * SR); mix = np.zeros((n, 2)); mix[: min(n, len(stem))] += stem[:n]; mix += spoor[:n]
sf.write(f"{W}/stem/effecten.wav", spoor[:n].astype(np.float32), SR)
sf.write(f"{W}/stem/mix-ruw.wav", mix.astype(np.float32), SR)
print("momenten:", dict(niet=round(T_NIET, 2), merk=T_MERK, D0=round(D0, 2), E0=round(E0, 2), F0=round(F0, 2)))
