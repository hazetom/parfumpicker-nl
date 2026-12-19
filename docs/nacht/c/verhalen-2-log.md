# Taalslag geurverhalen, portie 2 (regels 30 tot en met 58)

**24 van de 29 verhalen veranderd, 5 ongewijzigd** (ch-212-men, hermes-terre-dhermes, bvlgari-omnia-coral, davidoff-cool-water-woman, hermes-elixir-des-merveilles). In de veranderde verhalen bleven de goede zinnen staan: meestal ging het om één zin of één veld.

`python scripts/check_verhalen.py docs/nacht/c/verhalen-2.jsonl`: 0 fouten. Grep op onderin, bovenin, eronder, in de basis, houtachtig, musk, sillage, projectie, " - ", em-dash, en-dash, net gewassen, "ruikt als" en uitroepteken: niets gevonden.

## Soorten veranderingen
- **Onderin (15 keer), daarachter en zakt naar** vervangen door tijd: later, na een uurtje, na een tijdje, uiteindelijk, wat blijft is, op je huid, dan. Bewust afgewisseld, zodat er geen nieuwe formule ontstaat: "Wat blijft is" staat nu 3 keer in 29 verhalen, "Aan het eind" 2 keer, "Later komen/komt" 3 keer.
- **Openingen afgewisseld.** Minder "Eerst" en "voorop" achter elkaar (Boss, Divine, Narciso, Gucci Guilty, Dolce, MYSLF); "Het begint met" staat er 2 keer.
- **Typering van de drager weg uit past_bij**: "als hij graag opvalt" (Eros), "als hij best mag opvallen" (Invictus Victory), 3 keer "als hij/ze zich mooi heeft aangekleed" (Dior Homme Intense, Prada, Elie Saab), "als ze het niet erg vindt dat iedereen het ruikt" (J'adore L'Or). Daarvoor in de plaats: wanneer en waar.
- **Formule in goed_om_te_weten** ("sterk, dus een of twee keer spuiten is genoeg") per parfum anders gezegd, met wat er echt bijzonder aan is: de zoetste van de Stronger With You-lijn, wie naast hem aan tafel zit ruikt hem, zachter dan de gewone Narciso. "Je ruikt het van dichtbij" stond 5 keer, nu 3 keer en steeds anders gezegd.
- **Taalfouten en stijl**: "ruikt als schone huid" werd "ruikt naar", "Een of twee keer" werd "één keer", komma tussen twee hoofdzinnen werd dubbele punt, dubbele woorden weg (citroen met een schijfje citroen; zachte ... zachte; warme huid ... warmer), "droog cederhout dat warm ruikt" rechtgezet.
- **Concreter**: jeneverbes "die een beetje naar gin ruikt", lavendel "zoals bij de kapper", roos "een beetje als make-uppoeder", salie bij naam genoemd waar er alleen "kruidiger" stond. Alleen noten uit `data/parfums.jsonl`.

## Drie voorbeelden, voor en na

**dior-homme-intense**
- Voor: "Onderin komen vetiver en amber, en dan wordt het droger en warmer." / past_bij: "Bij een diner of een avond uit als het koud is, en hij zich mooi heeft aangekleed." / goed_om_te_weten: "Hij blijft heel lang hangen, dus twee keer spuiten is ruim genoeg."
- Na: "Na een uurtje komen vetiver en amber erbij, en dan wordt het droger en warmer." / past_bij: "Bij een diner of een avond uit in de herfst of winter, als het wat chiquer mag." / goed_om_te_weten: "Hij blijft heel lang hangen: doet hij hem om zeven uur op, dan ruik je hem na middernacht nog."

**narciso-rodriguez-narciso-poudree**
- Voor: "Roos voorop, en het ruikt meteen poederig. Daarna komt muskus, en dan ruikt het als schone, warme huid. Onderin zitten amber en vanille, en dat blijft uren hangen." / goed_om_te_weten: "Het vult geen kamer: je ruikt het vooral als je dichtbij komt."
- Na: "Je ruikt meteen roos, en het is poederig, een beetje als make-uppoeder. Daarna komt muskus, en dan ruikt het naar schone, warme huid. Later komen amber en vanille erbij, een beetje zoet, en dat blijft uren hangen." / goed_om_te_weten: "Het is zachter en poederiger dan de gewone Narciso."

**versace-eros-edt** (past_bij)
- Voor: "Als hij graag opvalt, is dit iets voor een feestje of een warme avond in de stad."
- Na: "Op een feestje of een warme zomeravond in de stad."
