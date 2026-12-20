# Vaste teksten

Deze teksten heeft Tom zelf gekozen. Alleen Tom verandert ze. Ze gaan voor `docs/stem.md` en `docs/woordenlijst.md`:
woorden die daar niet mogen (zoals "tool", "match" of een uitroepteken), mogen in deze teksten wel.

Wil iemand (ook Iris) een andere versie testen, dan vraagt hij dat eerst aan Tom (zie hoofdstuk 3 van Iris' werkwijze).

`python scripts/check_stem.py` leest dit bestand. Het laat de teksten toe, en het faalt als een tekst niet meer letterlijk
op zijn plek in de gebouwde site staat. Zo zet niemand ze per ongeluk terug.

Vorm per tekst: een kop met de plek, een regel `Bestand:` (de pagina in `dist/`) en de tekst zelf als citaat (`> `), op één regel.

## Home, bovenaan (de zin onder de kop naast de keuzehulp)

Bestand: index.html
Gekozen: 20 december 2026

> Zes korte vragen en je weet welk parfum een goede match is. Gratis en zonder account!

## Home, bij de video over de keuzehulp

Bestand: index.html
Gekozen: 20 december 2026

> Welk parfum past perfect bij hem of haar? ParfumPicker is een gratis tool die je helpt bij je keuze. In deze video leggen we in 20 seconden uit hoe het werkt.

## Parfumpagina en uitslag, de namen van de noten

Bestand: parfums/dior-sauvage-edt/index.html
Gekozen: 20 december 2026

Tom wil de noten overal bij naam: topnoten, middennoten en basisnoten, in de specificaties en in de geurverhalen. Niet "eerst, daarna, aan het eind" als label, en niet "hartnoten".

> Topnoten
> Middennoten
> Basisnoten
