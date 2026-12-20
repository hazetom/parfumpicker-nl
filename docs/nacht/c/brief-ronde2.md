# Werkinstructie tweede ronde geurverhalen (nacht 20 december 2026)

De 230 geurverhalen in `data/verhalen.jsonl` zijn al één keer nagekeken. Een frisse lezer vond daarna: per zin klinkt het als een mens, maar lees je er drie achter elkaar, dan hoor je een sjabloon. Plus een aantal taalfouten. Jij lost dat op voor jouw portie. Werk zelfstandig, stel geen vragen.

## Lees eerst (verplicht)
- `docs/stem.md` en `docs/woordenlijst.md` (let op twee nieuwe regels: de geur is "het", de drager "hij" of "ze"; amber als noot mag, met erbij wat je ruikt)
- `docs/nacht/c/lezer-verhalen.md`: het rapport van de lezer, met per id de problemen en voorstellen. Neem alles over wat over jouw ids gaat (ook de voorstellen in hoofdstuk 3, 4 en 6), tenzij het voorstel zelf slechter is: dan maak je het beter.
- `docs/nacht/c/brief-verhalen.md`: de eerste werkinstructie (velden, lengtes, regels). Die geldt nog steeds.

## Doelen voor jouw portie (tel ze aan het eind na)
- **Het skelet doorbreken.** Hooguit de helft van je verhalen heeft "Daarna". Hooguit een kwart begint met "Eerst" of "Het begint". Begin vaker met wat het meest opvalt (zoals bij Angel: "Het ruikt naar chocolade en karamel"). Twee stappen in de tijd is vaak genoeg.
- **De slotzin over hoe lang of hoe ver je het ruikt** alleen waar het iets zegt (zoals de sjaal of de trui de volgende dag): hooguit een derde van je verhalen. En nooit twee keer hetzelfde in zo_ruikt_het en goed_om_te_weten.
- **"Een beetje"** hooguit één keer per verhaal, en in hooguit een kwart van je verhalen. Ook "wat" als verzachter niet stapelen.
- **"Donker"** kun je niet ruiken: zeg wat je ruikt. "Sappig" alleen waar het echt iets toevoegt. "Maar niet zwaar", "nooit te zoet": hooguit twee keer in je portie.
- **past_bij**: geen regels die op elk zwaar parfum passen. Laat het verschil zien met wat er in het eigen verhaal staat. Geen "Hij kan hem ... dragen" of "Ze kan het ... dragen": past_bij staat ook los onder een parfum in een lijstje en moet dan kloppen.
- **goed_om_te_weten**: "de gewone X" alleen als het echt helpt kiezen (en zeg dan wat het verschil is). Spuitadvies hooguit in een paar verhalen. Leeg is prima.
- **Hij/hem voor de geur**: overal "het". Controleer elke "hem".

Feiten en noten blijven gelijk (alleen noten die bij dat id in `data/parfums.jsonl` staan). Een zin die goed is, blijft staan: herschrijf niet om het herschrijven, maar het sjabloon moet weg.

## Opleveren
1. `docs/nacht/c/ronde2-<N>.jsonl`: ALLE verhalen uit je portie, in dezelfde volgorde, ook ongewijzigde, met precies de vier velden (UTF-8, `ensure_ascii=False`). Verander geen enkel ander bestand.
2. `python scripts/check_verhalen.py docs/nacht/c/ronde2-<N>.jsonl` moet 0 fouten geven. Grep zelf op de woorden uit de woordenlijst en op " hem ", "Daarna", "Eerst", "een beetje", "blijft lang hangen", "de hele avond".
3. Eindantwoord van hooguit 8 regels: de tellingen voor en na (Daarna, Eerst/Het begint, slotzin over duur, een beetje, hem voor de geur) en het aantal veranderde verhalen.
