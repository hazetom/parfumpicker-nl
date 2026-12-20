# Productfilm ParfumPicker: de bronbestanden

**Een nieuwe uitlegvideo in deze stijl maak je met het sjabloon in `sjabloon/`. Zie `HOE-MAAK-IK-EEN-VIDEO.md`.** Deze LEESMIJ gaat over de bron van de eerste film.

De uitlegfilm van ongeveer 19,5 seconden (december 2026) bestaat in twee versies: verticaal 1080x1920 en liggend 1920x1080.
Deze map bevat alles om de film opnieuw te maken. De mp4's zelf staan hier niet in.
Een webversie van de liggende film staat op de branch `video-op-home`, in `src/assets/video/`.

De film is een HTML-pagina met een eigen klok. Een script zet die klok stap voor stap verder in Chrome, maakt van elk moment een schermafbeelding, en ffmpeg maakt daar video van. Er wordt niets "live" afgespeeld, dus elke render is precies gelijk.

## Wat er in deze map zit

| Pad | Wat het is |
|---|---|
| `film2/film.js` | De tijdlijn: wat er wanneer beweegt. Alle animatie zit hier. |
| `film2/cues.js` | De gemeten tijden van de stem (begin en eind van elke zin) en de ondertitels. Beeld en geluid hangen hieraan. |
| `film2/index.html`, `index-liggend.html` | De filmpagina's. Ze worden gemaakt door `scripts/bouw_film2.py` en staan hier alleen voor het gemak. |
| `film2/schermen/` | Schermafbeeldingen van de echte wizard (390x844, 3x), per vraag voor en na de keuze. Die zie je in de telefoon. |
| `film2/tikken.json` | Waar de vinger in elk scherm tikt (in CSS-pixels). |
| `film2/namen.json` | De 752 parfumnamen die aan het begin door beeld lopen. |
| `film2/uitslag-fles.png`, `uitslag-fles-liggend.png` | Het 3D-flesje bij de uitslag, vooraf gerenderd. |
| `engine-uitkomst.json`, `engine-stappen.json` | Uitkomst van de echte engine met de voorbeeldantwoorden uit de film. De getallen in beeld komen hieruit. |
| `drie/` | De lettertypes en `fles3d.html` (de 3D-scène van het flesje). |
| `stem/stem.mp3` | De originele voice-over uit ElevenLabs. |
| `stem/stem-film3.wav` | De stem zoals hij in de film zit: 0,4 s stilte ervoor, aangevuld tot 19,5 s. |
| `stem/effecten.wav` | Alleen de geluidseffecten (gemaakt door `scripts/geluid.py`). |
| `stem/mix-ruw.wav` | Stem plus effecten, nog zonder muziek. |
| `muziek/muziek.wav` | De muziek, zoals Tom hem aanleverde ("Clear Horizons", 25 s). |
| `muziek/muziek-onder.wav` | De muziek zoals hij onder de film ligt: geknipt, zachter, met ducking. |
| `muziek/eindmix.wav` | Het eindgeluid van de film: stem, effecten en muziek. |
| `npm/package.json` | Node-pakketten voor de film: three 0.170 (het flesje) en lucide-static 1.94 (icoontjes). Draai `npm install` in `npm/`. |
| `scripts/` | `bouw_film2.py` (maakt de filmpagina's), `render2.py` (stills en video), `geluid.py` (effecten en mix), `schermen2.py` en `tikken.py` (wizard vastleggen), `fles3d.py` (flesje renderen), `reken.js` (engine laten rekenen). |

Bewust niet meegenomen: alle renders (scènebestanden, stills, mp4's), de oudere schetsen en stijlvoorstellen, en `npm/node_modules`, want `npm install` haalt die opnieuw op.

## Instellingen

**Beeld**
- 30 fps.
- Bewegingsonscherpte: per frame 6 tussenbeelden met een sluiter van 180 graden. ffmpeg middelt ze met `tmix=frames=6` en houdt elk zesde beeld over. Met 3 tussenbeelden zag je dubbele randen.
- Per scène één videobestand: libx264, `-crf 17 -preset veryfast -pix_fmt yuv420p`. Daarna worden de scènes zonder opnieuw coderen aan elkaar gezet, met de concat-demuxer en `-c copy`.
- De scènegrenzen staan in `render2.py`. Ze hangen aan de zinnen in `cues.js`.
- De wizard op de telefoon is 390 pixels breed en vastgelegd op 3x.

**Lettertypes**
- Plus Jakarta Sans, variabel (`drie/PlusJakartaSans-var.woff2`). In de film heet hij `Jakarta`. Hij is voor de ondertitels, het logo en alle interface-tekst.
- Instrument Serif, gewoon en cursief (`drie/InstrumentSerif-*.woff2`). In de CSS heet hij `PPSerif`, omdat de naam "Serif" botste met de algemene serif-letter van de browser. Hij is voor de grote koppen zoals "Lastig?".

**Ondertitels**
- Verticaal: 88 px, en 124 px bij "Probeer het nu". Het midden ligt op y = 1430.
- Liggend: 74 px, en 108 px bij "Probeer het nu". Het midden ligt op y = 955, op één regel.
- Ze staan op een wit vlak met ronde hoeken. Zo zijn ze ook zonder geluid goed te volgen.

**Kleuren en logo**
- Inkt #1B2340, goud #A06B1C, crème #FCFAF6.
- Het logo komt uit `src/assets/img/logo.svg` in deze repo. Dat bestand wordt gemaakt door `scripts/logo.py`.

**Geluid**
- *Stem:* ElevenLabs, stem "Martine - Warm, Engaging & Natural", model Eleven v4, 44,1 kHz mono. Het origineel duurt 17,5 s. Er zijn geen extra pauzes ingevoegd. De tijden in `cues.js` zijn gemeten met ffmpeg `silencedetect`.
- *Effecten:* alle effecten zijn in `geluid.py` zelf gemaakt uit ruis en tonen, dus zonder rechten van anderen. Het zijn zachte swooshes, tikjes en plopjes, tussen -35 en -24 dB. Belletjes en sterretjes zijn er op verzoek uit gehaald.
- *Muziek:* zo ging het van `muziek.wav` naar `muziek-onder.wav`:
  - geknipt op de maatgrenzen (112 BPM, een maat is 2,14 s), van 4,345 tot 19,29 s en van 21,43 s tot het eind. Eén maat valt eruit, zodat de band invalt op "Niet met" en de slotklap valt op "Probeer het nu";
  - 0,6 s fade-in;
  - highpass op 45 Hz en -4 dB rond 2,6 kHz, zodat de muziek niet met de stem botst;
  - in totaal -17 dB, met het intro (tot 4,15 s) 1,6 keer zo luid;
  - een zachte sidechain op de stem: drempel 0,05, ratio 2, attack 40 ms, release 600 ms.
- *Eindmix:* `mix-ruw.wav` plus `muziek-onder.wav`, daarna `loudnorm=I=-14:TP=-1.5`.
- *Gemeten:*

  | Spoor | Luidheid |
  |---|---|
  | Eindmix | -13,6 LUFS, piek -1,5 dBFS |
  | Muziek los (`muziek-onder.wav`) | -35,2 LUFS |
  | Stem (vóór de normalisatie) | ongeveer -19 LUFS |

  De muziek zit dus zo'n 15 à 18 LU onder de stem. Tom wil de muziek echt ver op de achtergrond, dus niet luider maken.

## Opnieuw renderen

**Nodig:**
- Python 3 met `playwright`, `numpy`, `scipy` en `soundfile`;
- Node;
- ffmpeg;
- Google Chrome.

De scripts verwachten Chrome op `/usr/bin/google-chrome`. Pas dat aan op een andere computer.

**Paden.** De scripts zijn geschreven voor de map `/home/claude/video-work`. Zet die paden om naar deze map `video/`. Het gaat om:
- `W` in `bouw_film2.py` en in `geluid.py`;
- `F` in `render2.py`;
- `U` in `schermen2.py`;
- het uitvoerpad in `tikken.py` en `reken.js`.

`bouw_film2.py` leest het logo van `/home/claude/parfumpicker-nl/src/assets/img/logo.svg`. Dat is `src/assets/img/logo.svg` in deze repo.

1. **Alleen als de wizard veranderd is:** bouw de site met `python build.py` en zet hem op poort 4181 met `python -m http.server 4181 --directory dist`. Draai daarna `python scripts/schermen2.py` en `python scripts/tikken.py`. Controleer of de tikplekken nog kloppen.
2. **Alleen als de engine veranderd is:** draai `node scripts/reken.js <pad naar de repo>`. In de film staan nu deze getallen: 752 parfums, dan 370 voor haar, 209 binnen budget en 70 te koop. De winnaar is Kenzo Amour.
3. Zet deze map op poort 4182 met `python -m http.server 4182 --directory video`. De 3D-scène zoekt three.js op `/npm/node_modules/`.
4. Maak de filmpagina's met `python scripts/bouw_film2.py` (verticaal) en `python scripts/bouw_film2.py liggend`.
5. Bekijk eerst losse beelden met `python scripts/render2.py stills 6.3,9.4,17.6`. Zet `FORMAAT=liggend` ervoor voor de liggende versie. De beelden komen in `film2/stills/`.
6. Render de video met `python scripts/render2.py video film2/productfilm.mp4`, en voor liggend met `FORMAAT=liggend python scripts/render2.py video film2/productfilm-liggend.mp4`. Reken op zo'n 10 minuten per versie op twee processorkernen.
7. **Alleen bij een nieuwe stem of andere tijden:** draai `python scripts/geluid.py`, doe daarna de muziekstappen hierboven en maak de eindmix opnieuw.
8. Zet beeld en geluid samen:
   `ffmpeg -i film2/productfilm.mp4 -i muziek/eindmix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "ParfumPicker uitleg productfilm.mp4"`
9. Maak de webversie voor de site:
   - 1080p: `-c:v libx264 -preset slow -crf 24 -c:a aac -b:a 128k -movflags +faststart`;
   - 720p: `scale=1280:720` met `-crf 23` en audio op 112k;
   - poster: het beeld op 2,3 s ("Een parfum kiezen voor iemand anders...").

Het 3D-flesje hoef je bijna nooit opnieuw te maken, want de beelden staan erbij. Moet het toch, gebruik dan `scripts/fles3d.py` met `drie/fles3d.html`:
- verticaal camera `[0, 1.05, 5.6]` en verschuiving `[-300, -430]`;
- liggend camera `[0, 1.05, 4.6]` en verschuiving `[-500, -170]` op 1920x1080.

WebGL draait dan via SwiftShader. Die vlaggen staan al in het script.
