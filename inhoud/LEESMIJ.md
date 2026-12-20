# Een gids of lijstje toevoegen

Een gids schrijven is een tekstbestand toevoegen. Je hoeft geen Python te kennen.

## Een gids

1. Maak een bestand in `inhoud/artikelen/`. De bestandsnaam is het webadres: `parfum-voor-moederdag.md` wordt `/gidsen/parfum-voor-moederdag/`. Gebruik kleine letters en streepjes.
2. Zet bovenaan een kop tussen twee `---`-regels:

```
---
titel: Parfum voor Moederdag
kort: Eén of twee zinnen die op de kaart staan.
minuten: 4
uitgelicht: nee
foto: slug-van-een-foto (mag leeg)
datum: 2026-12-18
---
```

3. Schrijf daaronder de tekst. Alle velden zijn verplicht, behalve `foto`. `uitgelicht: ja` zet de gids bovenaan; doe dat maar bij een. Wil je dat een gids pas later bovenaan komt (Valentijn na de feestdagen), zet er dan ook `uitgelicht_vanaf: 2026-12-27` onder. Tot die dag telt hij als `nee`. De site bouwt elke maandag opnieuw, dus hij wisselt op de eerste maandag na die datum.

Drie velden mogen erbij, ze zijn niet verplicht:

```
soort: cadeau
voor: iedereen
samenvatting: Eerste punt. | Tweede punt. | Derde punt.
```

- `soort` is `cadeau`, `uitleg` of `na-het-kopen`. Op `/gidsen/` komen de gidsen in groepen zodra elke soort er minstens twee heeft. Tot die tijd staan ze in één rij, de nieuwste eerst. Onder een gids staan bij Lees ook eerst gidsen van dezelfde soort.
- `voor` is `haar`, `hem` of `iedereen` (leeg is iedereen). Bij haar of hem staat dat bij de knop naar de keuzehulp al ingevuld.
- `samenvatting` wordt het blok In het kort boven de tekst: hooguit drie punten, gescheiden door `|`. Zonder samenvatting is er geen blok.

De oude adressen `/cadeau-inspiratie/...` sturen door naar `/gidsen/...` (zie `data/doorverwijzingen.json`). Een nieuwe gids hoeft daar niet bij.

## Opmaak

- Een lege regel tussen alinea's.
- `## Kop` en `### Kleinere kop`.
- Lijst met `- ` aan het begin van elke regel, genummerd met `1. `.
- `**vet**` voor nadruk.
- Link naar een parfum: `[Acqua di Giò](parfum:armani-acqua-di-gio)`. Het id staat in `data/parfums.jsonl`. Een onbekend id geeft bij het bouwen een foutmelding met je bestandsnaam.
- Link naar de keuzehulp: `[keuzehulp](home)`.
- Link naar een lijstje: `[parfum tot 50 euro](lijstje:parfum-tot-50-euro)`. Een onbekend lijstje geeft bij het bouwen een foutmelding.
- Link naar een andere pagina: `[tekst](https://...)`.
- Een parfum als kaartje in de tekst, met foto, prijs en knop: zet `[[parfum:armani-acqua-di-gio]]` op een eigen regel. Is hij nu niet te koop, dan staat er "Nu niet te koop" en geen knop.
- Het vlak "Laat de keuzehulp meedenken" met de knop: zet `[[keuzehulp]]` op een eigen regel, één keer per gids. Laat je het weg, dan zet de site het vlak voor de derde tussenkop (of aan het eind als er minder koppen zijn).
- Parfums die je noemt en die te koop zijn, staan onder de gids nog eens bij Genoemd in deze gids (hooguit zes).

## Een lijstje

Maak een bestand in `inhoud/lijstjes/`. De kop bevat de regel. Laat een veld leeg als het niet meedoet:

```
---
titel: Frisse geuren voor de zomer
kort: Licht en fris voor warme dagen.
foto:
geslacht: dames of heren, of leeg
familie: Fris
seizoen: zomer
moment: kantoor
sillage: licht, intiem
max_prijs: 60
---
```

Daaronder komt een inleiding van twee of drie zinnen. De parfums zoeken we zelf op en staan op volgorde van prijs. Een lijstje met minder dan drie parfums verschijnt niet; de bouw zegt dan welk bestand het is. Bij drie tot vijf staat er onder de geuren dat het een kort lijstje is, met een link naar Voor haar of Voor hem met dezelfde filters. Meer dan twaalf? Dan staan de eerste twaalf in beeld en de rest achter "Toon er nog ...".

Drie velden mogen erbij, ze zijn niet verplicht:

```
eerste_keuze: paco-invictus
eerste_reden: Eén of twee zinnen waarom je deze zou nemen.
datum: 2026-12-20
```

- `eerste_keuze` en `eerste_reden` maken bovenaan het blok "Onze keuze uit dit lijstje", met foto, de reden, prijs en knop. Staat dat parfum nu niet in het lijstje of is het niet te koop, dan valt het blok weg en meldt de bouw het.
- `datum` is de dag dat je het lijstje maakte. De site gebruikt hem om "de nieuwste lijstjes" te kiezen (bijvoorbeeld als het seizoen voorbij is). Zonder datum telt een lijstje als ouder.

De regel "Hier staan ..." onder de kop maakt de site zelf uit de velden. Daar hoef je niets voor te doen.

## Het seizoen

`seizoen.md` bepaalt het blok van het seizoen: op Home onder de video, bovenaan bij Lijstjes en in het menu op de telefoon. Per seizoen een kop met `##` en de velden `kop`, `zin`, `lijstjes` (bestandsnamen met komma's), `foto` en `tot` (de laatste dag). Is de datum voorbij en staat er geen volgend seizoen met een bestaand lijstje klaar, dan staat er "Lijstjes om uit te kiezen" met de nieuwste lijstjes. Maak dus eerst het lijstje (bijvoorbeeld voor Valentijnsdag), en zet het daarna bij het seizoen.

Keuzes: `seizoen` is lente, zomer, herfst of winter. `moment` is dagelijks, kantoor, avond of uitgaan. `sillage` is intiem, licht, gemiddeld, sterk of zeer sterk, en mag een lijstje met komma's zijn.

## Bekende namen en vaste voorbeelden

`bekende-namen.md` heeft twee lijsten ids, Voor haar en Voor hem, bovenaan het bekendst. Die volgorde zie je op Home, op Voor haar en Voor hem (bij "Bekende namen eerst" en de drie ideeën per situatie) en bij vraag 2 van de keuzehulp. Het zijn namen die je in bijna elke parfumerie ziet, geen verkoopcijfers. Een parfum dat nu niet te koop is, slaat de site over.

`situaties.md` is voor als je bij een situatie op Voor haar of Voor hem (je moeder, je vader, je partner, een collega, het budget) zelf een voorbeeld wilt vastzetten. Zet tot drie ids onder de kop. Laat je een kop leeg, dan kiest de site zelf.

## Schrijfstijl

Het stemblad `docs/stem.md` geldt voor elke tekst. Lees het eerst: er staan verboden woorden in, we gebruiken geen streepje als leesteken, en er staat een tabel met zinnen die naar AI klinken. Goede voorbeelden van de toon: `artikelen/parfum-cadeau-kiezen-zonder-kennis.md` en `artikelen/parfum-gekregen-niet-lekker.md`.

## Daarna

Draai in de hoofdmap:

```
python build.py
python scripts/check_html.py
python scripts/check_stem.py
```

`check_stem.py` zoekt zinnen die naar AI klinken. Het vangt er maar een deel van: lees je tekst ook zelf hardop.

Staat er een foutmelding, dan noemt die het bestand en wat er niet klopt.

Over ons en de veelgestelde vragen staan in `inhoud/over-ons.md` en `inhoud/faq.md`.

## Live zetten

Klaar? Bouw (`python build.py`) en draai alle controles uit `CLAUDE.md`, ook `python scripts/check_stem.py` en `python scripts/check_paden.py`. Laat een frisse reviewer meelezen. Zijn ze groen, zet het dan naar `main`; GitHub Pages zet het binnen een paar minuten live. Schrijf een regel in `docs/wijzigingen.md`. Tom hoeft niets goed te keuren, behalve de teksten in `docs/vaste-teksten.md`: die verandert alleen hij.
