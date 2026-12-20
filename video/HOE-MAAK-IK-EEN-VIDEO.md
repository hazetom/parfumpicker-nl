# Hoe maak ik een video?

Een uitlegvideo van 30 tot 60 seconden in de stijl van de productfilm, verticaal (1080x1920) en liggend (1920x1080), met ondertitels, effecten en muziek. Je schrijft alleen een script; de rest doet één commando.

## In drie stappen

**1. Schrijf het script.** Maak een map `C:\ParfumIdee\video\uit\<naam-van-de-video>\` en zet daarin `script.txt`. Begin met een kopie van een voorbeeld (`video/sjabloon/voorbeelden/`). Schrijf volgens `docs/stem.md` en `docs/woordenlijst.md`, en check de feiten tegen de artikelen in `inhoud/artikelen/`.

**2. Bekijk het beeld.** Draai in de map van de repo (zolang het sjabloon nog niet op `main` staat: `C:\ParfumIdee\video-sjabloon`, branch `video-sjabloon`):

```
python video/sjabloon/maak.py C:\ParfumIdee\video\uit\<naam-van-de-video>
```

Zonder stem maakt dit `<naam>-staand-voorlopig.mp4` en `<naam>-liggend-voorlopig.mp4`, met geschatte tijden en zonder stem. Het zet ook `stem-tekst.txt` in de map. Wil je snel kijken, gebruik dan `--stills 2,8,15` (losse beelden in `werk/stills/`) of `--snel` (zonder bewegingsonscherpte).

**3. Zet de stem erbij en draai hetzelfde commando opnieuw.** Plak `stem-tekst.txt` in ElevenLabs (stem "Martine - Warm, Engaging & Natural", model Eleven v4), download de mp3 en zet hem als `stem.mp3` (of `stem.wav`) in de map. Het commando haalt nu per woord de tijden uit de stem en maakt `<naam>-staand.mp4` en `<naam>-liggend.mp4`. De voorlopige versies verdwijnen.
Staat er een sleutel in `C:\ParfumIdee\video\.env`, dan maakt het commando de stem zelf en is stap 3 niet nodig.

Een video van 30 tot 45 seconden rendert in ongeveer 2 minuten, beide formaten samen. De eerste keer met stem komt daar een paar minuten bij, omdat het spraakmodel dan wordt opgehaald.

## Het script

```
titel: Eau de toilette of eau de parfum: wat is het verschil?

[titel]
kop: Eau de toilette | of eau de *parfum?*
> Eau de toilette, of eau de *parfum?*
> Wat is nou het *verschil?*

[naast]
links: Eau de | toilette
rechts: Eau de | *parfum*
rij: Geurolie | minder | meer
> In een eau de parfum zit *meer geurolie.*

[eind]
> Probeer het *nu.*
```

- `[scène]` begint een scène. Regels met `>` zijn de stem: één zin of zinsdeel per regel. Velden (`kop:`, `rij:`) bepalen wat er in beeld komt.
- `*woorden*` worden goud. In een kop worden ze schuin goud, in de ondertitel goud.
- `|` in een kop of kolomkop is een nieuwe regel.
- ` / ` in een stemregel begint daar een nieuw ondertitelblok. Zonder `/` knipt het commando lange zinnen zelf.
- Iets komt in beeld als zijn stemregel begint: de eerste rij bij de eerste regel, de tweede bij de tweede, enzovoort. Zijn er minder items dan regels, dan worden ze verdeeld. Wil je het precies, zet dan `@woord` achter het item: `rij: Geurolie | minder | meer @geurolie`.
- Houd tekst in beeld kort. De ondertitels vertellen het verhaal, het beeld laat het zien.

| Scène | Velden | Wat je ziet |
|---|---|---|
| `[titel]` | `kop:` (zonder kop: de zin zelf), `muur: ja/nee` | Grote letters, woord voor woord op de stem. De eerste titel krijgt de muur van parfumnamen. Wat al groot in beeld staat, krijgt geen ondertitel. |
| `[naast]` | `links:`, `rechts:`, 1 tot 4x `rij: label \| links \| rechts` | Twee kaarten om te vergelijken, met per rij een kenmerk. |
| `[tijd]` | 2 tot 4x `fase: naam \| wanneer \| noot, noot` | Een tijdbalk met topnoten, hartnoten en basisnoten na elkaar. Bekende noten krijgen een icoontje. |
| `[flessen]` | 2 tot 4x `fles: <id> \| <kleur>` | Het 3D-flesje per parfum, met naam, merk en prijs uit `data/parfums.jsonl` en `data/aanbod.json`. |
| `[lijst]` | `kop:` (mag weg), 2 tot 4x `punt:` | Korte punten die één voor één verschijnen. |
| `[telefoon]` | `vragen: 1 tot 6`, `reken: ja/nee` | De telefoon met de echte keuzehulp, die door de vragen tikt. |
| `[eind]` | geen | Logo, parfumpicker.nl en de telefoon. De laatste stemregel is de oproep en komt groot in beeld. Verplicht als laatste scène. |

**Flessen.** De id komt uit `data/parfums.jsonl` (bijvoorbeeld `dior-sauvage-edt`). Kleuren: roze, lichtblauw, blauw, donkerblauw, amber, goud, helder, groen, paars. Het flesje is het vaste ParfumPicker-flesje, geen foto van het echte parfum. Het etiket volgt de concentratie. Je kunt alles overschrijven: `fles: dior-sauvage-edt | lichtblauw | prijs=` (zonder prijs) of `| naam=Sauvage | sub=Dior`. Zonder id: `fles: Naam | onderregel | prijs | kleur`.
**Let op de prijs.** Die komt uit `data/aanbod.json` in de repo, en die is niet altijd van vandaag. Check hem voor je publiceert, of laat hem weg.

## Wat er waar staat

- `video/sjabloon/` (in git): `maak.py` (het commando), `script.py` (script lezen, tijden en ondertitels), `tijden.py` (woordtijden met faster-whisper), `pagina.py`, `web/` (stijl, klok en scènes), `render.py`, `geluid.py`, `stem_api.py`, `klaarzetten.py`.
- `C:\ParfumIdee\video\sjabloon\`: media voor het sjabloon (korrel, muziek, schermen van de keuzehulp, gerenderde flesjes). Ontbreekt de map, dan maakt het commando hem opnieuw uit deze branch. Een andere plek kan met `PP_VIDEO_MEDIA`.
- `C:\ParfumIdee\video\uit\<naam>\`: per video het script, de stem, `stem-tekst.txt`, de mp4's en `werk/` (tussenbestanden, mag weg).
- `C:\ParfumIdee\video\uit\proef-productfilm\`: de eerste productfilm, nagemaakt met dit sjabloon en Toms stem. Een voorbeeld van een script mét stem.

## Eenmalig nodig

Python 3 met `pip install playwright numpy scipy soundfile pillow faster-whisper`, ffmpeg, Node (alleen voor nieuwe kleuren van het flesje) en Google Chrome. Het spraakmodel (whisper small, ongeveer 500 MB) haalt faster-whisper de eerste keer zelf op.

## De stem via de API

Zet in `C:\ParfumIdee\video\.env` (dat bestand gaat nooit in git):

```
ELEVENLABS_API_KEY=...
```

Het commando zoekt zelf de stem "Martine" in je stemmen. Staat die er niet bij, voeg hem dan in ElevenLabs toe via Voice Library, of zet `ELEVENLABS_VOICE_ID=...` erbij.

## Als het misgaat

- *Fout in script.txt:* de melding zegt welke regel en wat er mist.
- *Een ondertitel of scène valt te vroeg of te laat:* kijk in `werk/tijden.json`. Wijkt de stem af van het script (een ander woord), dan klopt de koppeling minder; pas het script aan zodat het precies is wat er gezegd wordt.
- *Muziek:* de band valt in op de eerste scènewissel en de slotklap valt op de oproep. De muziek staat ver onder de stem (ongeveer -35 LUFS tegen -14 LUFS voor de eindmix). Maak hem niet luider, dat wil Tom niet.
