# Taalslag geurverhalen, portie 6 (regels 146 tot en met 174)

29 verhalen. 26 veranderd, 3 ongewijzigd gelaten (guerlain-shalimar, kenzo-flower-by-kenzo, paco-1million-parfum). Binnen de veranderde verhalen bleven de goede zinnen staan; vaak ging het om één zin of alleen het past_bij.

`python scripts/check_verhalen.py docs/nacht/c/verhalen-6.jsonl`: 0 fouten. Grep op onderin, bovenin, eronder, daaronder, houtachtig, musk, sillage, projectie, streepjes, "net gewassen" en uitroeptekens: niets gevonden.

## Soorten veranderingen

- **Hoogte wordt tijd.** 18 keer onderin of daaronder weggehaald. Telkens een ander tijdwoord, zodat er geen nieuwe formule ontstaat: later, na een uurtje, na een tijdje, na een paar uur, wat blijft is, op haar huid wordt het later. Ook twee keer "Aan het eind blijft ... over" vervangen.
- **Amber zeggen zoals je het ruikt.** Bij Poison, The Scent for Her en Miracle wordt amber nu warm, of maakt het plaats voor een noot die wel in de data staat (vanille, sandelhout, muskus). Bij Miracle rook "amber" ook nog eens "schoon": dat is de muskus.
- **past_bij zonder typering van de drager.** Weg: "als ze best wat aandacht wil", "als ze best mag opvallen", "als hij liever niet opvalt", "als hij iets stoers wil", "als hij zich netjes heeft aangekleed". In de plaats: seizoen en plek uit de data (kantoor, etentje, terras, borrel), of een smaak ("als ze van zoete geuren houdt").
- **goed_om_te_weten minder eenvormig.** Vier keer stond er "één keer spuiten is genoeg". Nu staat dat nog bij Le Male Elixir (de vorm uit het voorbeeld); Poison, Flowerbomb en Sauvage Elixir zeggen elk iets eigens (de kamer vullen, liever te weinig dan te veel, hoe anders hij is dan de gewone Sauvage).
- **Stoplappen eruit.** "Het is bloemig, maar niet zwaar", "maar nooit zwaar" en "wordt nooit te zwaar" kwamen in vijf verhalen voor. Ze staan nu alleen nog bij Pi, waar het echt iets zegt.
- **Openingen gevarieerd.** Minder "Eerst" en "Het begint": een paar verhalen openen nu met "Je ruikt eerst", "Het prikt eerst", "In het begin is het fris" of "Lavendel en een beetje munt zijn het eerste wat je ruikt".
- **Concreter.** Poederig krijgt een keer een beeld (make-uppoeder), lavendel de kapper, muskus de was uit de droger. Bij Bottled Night komt "koel" nu van de munt uit de data. Herhalingen opgelost ("frisse citroen ... ruikt fris", "Wat blijft ... blijft hangen").
- **Data gecontroleerd.** Le Male Elixir: geen tonkaboon in de data, dus vanille en amber, zoals het al stond. Prada: het vakwoord amberhout wordt cederhout, en dat staat ook in de data. Pi krijgt tonkaboon erbij, ook uit de data.

## Drie voorbeelden

**giorgio-armani-si, zo_ruikt_het**
- Voor: "Eerst zoete zwarte bes, en daarna komt roos. Onderin zitten patchouli en vanille, die het warmer en zachter maken. Het wordt nooit te zwaar, ook niet als ze het de hele dag draagt."
- Na: "Eerst zoete zwarte bes, en daarna komt roos. Na een uurtje ruik je vooral vanille en patchouli, en dat maakt het warmer. Ze kan het de hele dag dragen zonder dat het te veel wordt."

**lancome-miracle, zo_ruikt_het**
- Voor: "Eerst sappige lychee en een beetje gember. Daarna wordt het bloemig, vooral freesia. Aan het eind blijft er wat zachte amber over, en dat ruikt schoon en licht."
- Na: "Eerst sappige lychee, met wat gember erdoor. Daarna komt freesia, en dan wordt het bloemig en licht. Na een paar uur is het vooral zachte muskus, schoon als was die net uit de droger komt."

**vr-flowerbomb, past_bij en goed_om_te_weten**
- Voor: "Op een feest of een avond uit in de kou, als ze best mag opvallen." / "Eén of twee keer spuiten is genoeg, want het blijft heel lang hangen."
- Na: "Op een feest of een avond uit in de kou." / "Het vult snel een kamer en blijft heel lang hangen, dus spuit liever te weinig dan te veel."
