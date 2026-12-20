# Besluitenlog nacht 19 op 20 december 2026

Keuzes die ik zonder Tom maakte, met één regel waarom.

- **A7:** de nieuwste versie van `parfumkennis-youtube` (uit de gesynchroniseerde skills) staat in `docs/grondstof/`, niet de oudere kopie uit `C:\ParfumIdee\skills`. Die twee verschillen licht; de gesynchroniseerde is de versie die Claude laadt.
- **A7:** de conceptartikelen staan in `docs/grondstof/` met een LEESMIJ die zegt dat ze niet direct publiceerbaar zijn. Ze gebruiken nog woorden die het stemblad verbiedt.
- **Namen (C):** de keuzehulp heet overal "de keuzehulp" (niet wizard, "Vind een parfum" of "de gratis tool"): het is gewoon Nederlands en zegt wat het doet. De artikelen heten "gidsen", adres `/gidsen/` (op nacht-voorstellen, met doorverwijzing vanaf `/cadeau-inspiratie/`): "gids" staat al in LEESMIJ en in Iris' werk, en het dekt ook stukken die niet over cadeaus gaan.
- **A5 documenten:** `PRODUCT.md` kreeg een sectie Huisstijl (F), `docs/ronde3-voortgang.md` een kop dat het historisch is, `DESIGN.md` is herschreven naar stijl F. Het voortgangsdocument zelf heb ik niet herschreven: het is een verslag van ronde 3, geen handleiding.
- **B:** de nieuwe vermijdwoorden in `check_stem.py` geven een waarschuwing, geen fout. De deploy draait dat script; een fout zou elke push van Iris blokkeren om één woord als "houtachtig". Met `--streng` falen ze wel. De taalslag (C) haalt ze allemaal weg.
- **B:** houtig (niet houtachtig), warm met amber als familienaam (niet oriëntaals), muskus (niet musk), poederig, "blijft lang hangen" (niet houdbaarheid), eau de parfum voluit. Gekozen op wat Nederlandse winkels en fora schrijven; zie `docs/woordenlijst.md`.
- **C, tweede ronde verhalen:** een frisse lezer vond per zin goed Nederlands, maar over de verhalen heen een sjabloon (Daarna in 190 van 230, een slotzin over hoe lang je het ruikt in 68%). Daarom een tweede ronde met doelen per portie, in plaats van het te laten staan.
- **De geur is "het", de drager "hij" of "ze".** In 15 herenverhalen was "hij" zowel de man als het parfum. Nu als regel in stemblad en woordenlijst.
- **Amber als noot mag,** met erbij wat je ruikt. De woordenlijst stond het alleen als familienaam toe, maar het staat in de data als noot en de regel "feiten blijven gelijk" weegt zwaarder.
- **"Daarna" en "Eerst" blijven deels:** een geur beschrijf je nu eenmaal in de tijd. Doel was het sjabloon breken, niet het woord verbieden.
- **Ambroxan in de notenlijst heet "ambergrijsgeur", niet "ambergrijs".** Ambroxan is een gemaakte stof die naar ambergrijs ruikt; "ambergrijs" zou zeggen dat het echte ambergrijs erin zit. Het vakwoord zelf vermijden we (woordenlijst).
- **Van de schermtekstredacteur overgenomen:** "Goed om te weten" heet "Handig om te weten", de notenlabels "Eerst / Daarna / Aan het eind" (in plaats van top, hart, basis), "Geurfamilie" heet "Geurrichting". Past bij de woordenlijst (de geur verandert in de tijd) en bij de woorden van de keuzehulp.
