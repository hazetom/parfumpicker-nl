# Taalslag geurverhalen, portie 3 (regels 59 tot en met 87)

29 verhalen: 27 veranderd, 2 helemaal blijven staan (ysl-libre-edp, montblanc-explorer). In de veranderde verhalen bleven de goede zinnen staan. Vaak ging het om één zin per verhaal.

`python scripts/check_verhalen.py docs/nacht/c/verhalen-3.jsonl`: 0 fouten. Met grep niets gevonden van onderin, bovenin, eronder, daaronder, houtachtig, musk, sillage, projectie, los streepje, em-dash, en-dash, net gewassen of uitroepteken.

## Wat er veranderde

- **Onderin weg (18 keer) en ook geen nieuwe formule.** De vervangers wisselen elkaar af: later, na een uurtje, na een tijdje, na een paar uur, uiteindelijk, aan het eind, wat volgt is, op je huid wordt het, hoe langer ze het draagt, of de noot zonder tijdwoord ("Leer en amber maken het warm"). Bij Mon Guerlain stond "meteen daaronder": dat werd "komen tegelijk".
- **Openingen gevarieerd.** Er waren te veel "Eerst ...", "Het begint ..." en "... voorop". "Voorop" staat er nu nog één keer (Paradoxe), en een opening als formule ("Bergamot met lavendel, fris maar ook wat droog.") werd een gewone zin.
- **Fout Nederlands.** Twee keer "net gewassen" (Wanted, Luna Rossa Carbon). Bij Mon Guerlain stond "tegelijk" twee keer achter elkaar, bij Acqua di Gioia "munt" twee keer in één zin, en bij Light Blue stond er "wordt het wat bloemig met jasmijn".
- **past_bij: loze typering weg.** Weg zijn "als ze graag een beetje opvalt", "als hij best wat aandacht mag trekken", "als hij stoer en warm wil ruiken", "als ze netjes maar niet saai wil ruiken" en "als hij iets nieuws wil proberen". Daarvoor kwamen plekken en momenten (kroeg, etentje, kerstborrel, terras) of een smaak ("als hij van lavendel houdt"). Seizoenen gelijkgetrokken met de data (Gucci Guilty Pour Femme, Amor Amor, Eros Pour Femme).
- **goed_om_te_weten: twee formules doorbroken.** Vijf keer stond er "Wil ze/hij iets ..., kijk dan naar ...", en zes keer "X-er en Y-er dan de gewone ...". Nu is elke zin anders gebouwd. Waar het kon staat er een echt verschil uit de data ("meer peper" bij MYSLF Le Parfum, "minder fris" bij Eros Flame). De sterkte-tips zijn per parfum anders: "anders wordt het snel te zoet" (Angel Nova), "het vult al snel de kamer" (Organza), "wees zuinig met spuiten" (Stronger With You Intensely).
- **Herhaalde slotjes verspreid.** "Blijft lang hangen", "de hele dag" en "tot laat op de avond" kwamen in te veel verhalen terug. Lege goed_om_te_weten bleven leeg.
- **Noten.** Nergens een noot toegevoegd die niet in parfums.jsonl staat. Waar een zin te kort werd, kwam er een noot uit de data bij: pioenroos (Eros Pour Femme), framboos (212), bergamot (Mon Guerlain), peper (Boss Orange) en vanille (Paradoxe). "Sering" staat er niet: in de data heet de noot "lila" en het script kent alleen dat woord, dus "voorjaarsbloem" bleef staan.

## Drie voorbeelden

**azzaro-wanted** (zo_ruikt_het)
- Voor: "Eerst citroen, met wat kardemom erdoor. Daarna komt lavendel, en dat ruikt als net gewassen. Onderin zit een beetje toffee, en dat is verrassend in zo'n frisse geur."
- Na: "Hij begint met citroen en wat kardemom. Daarna komt lavendel, en dan ruikt het schoon, een beetje als bij de kapper. Aan het eind ruik je een vleugje toffee, en dat is verrassend in zo'n frisse geur."

**gucci-guilty-pour-femme** (past_bij)
- Voor: "Als ze graag een beetje opvalt, overdag en op een avondje uit in het voorjaar of de herfst."
- Na: "Overdag en op een avondje uit, in de lente en de herfst."

**guerlain-mon-guerlain** (zo_ruikt_het)
- Voor: "Eerst lavendel, en meteen daaronder jasmijn. Dat maakt het fris en bloemig tegelijk. Daarna wordt het romig, met zachte vanille en sandelhout, en dat blijft lang hangen."
- Na: "Lavendel en jasmijn komen tegelijk, met wat bergamot, en dat maakt het fris en bloemig. Daarna wordt het romig, met zachte vanille en sandelhout, en dat blijft lang hangen."
