# Werkinstructie: korte geurregel en "Deze geur als cadeau" (nacht 20 december 2026)

Je schrijft voor ParfumPicker.nl twee nieuwe teksten per parfum. Werk zelfstandig, stel geen vragen.

## Lees eerst (verplicht)
- `docs/stem.md` (de toon: een vriend met verstand van parfum, je-vorm, kort, concreet; verboden woorden; zinnen die naar AI klinken)
- `docs/woordenlijst.md` (welke parfumwoorden wel en niet)
- `docs/grondstof/skills/parfumkennis-community/SKILL.md` en `docs/grondstof/skills/parfumkennis-youtube/SKILL.md` (achtergrond; neem er geen feiten uit over die niet in onze data staan)

## Bronnen per parfum
- `data/parfums.jsonl`: naam, merk, geslacht, familie, noten (top, hart, basis), seizoen, moment, sillage (hoe ver je het ruikt), persoonlijkheid, enzovoort.
- `data/verhalen.jsonl`: het geurverhaal (zo_ruikt_het, past_bij, goed_om_te_weten). Dat staat al op de pagina; herhaal het niet.
- `data/aanbod.json`: de maten die te koop zijn (alleen om te weten welke maten er zijn; noem NOOIT prijzen of prijsverschillen, die veranderen elke week).

## Veld 1: `kort`
Eén regel op een kaartje: hoe het ruikt. Hooguit acht woorden, geen punt aan het eind, begint met een hoofdletter. Wat je ruikt, niet wat het is.
Goed: "Warm en kruidig, met leer en hout" · "Citroen en zeelucht, fris als na het zwemmen" · "Zoete vanille met een beetje koffie"
Fout: "Een tijdloze klassieker" · "Houtig-aromatisch" · "Fris en luchtig en licht"
Varieer: niet elke regel "X en Y, met A en B".

## Veld 2: `als_cadeau`
Twee of drie zinnen, samen 25 tot 60 woorden, voor het blok "Deze geur als cadeau" op de parfumpagina. Wat iemand die het cadeau koopt wil weten:
- voor wie het een goed cadeau is: zeg dat met wat de ontvanger nu draagt of mooi vindt, of met het moment (voor wie al iets fris draagt; voor iemand die vaak uit eten gaat), niet met een karaktertypering ("iemand die iets eigens durft", "een man met smaak" zijn fout);
- wanneer het een gok is (heel zoet, heel sterk, een bijzondere geur die niet iedereen mooi vindt). Zeg het alleen als het waar is volgens de data. Is het een makkelijk cadeau dat bij veel mensen goed valt, zeg dat dan gewoon;
- eventueel welke maat je neemt als je twijfelt (alleen als er meer maten te koop zijn, en niet bij elk parfum: dan wordt het een formule).
Gebruik "hij" of "ze" volgens `geslacht`; bij unisex "je" of een rol ("de ontvanger", "je partner").
Voorbeeld (Dior Fahrenheit, heren, sterk, herfst en winter): "Een mooi cadeau voor wie nu iets warms of kruidigs draagt. Draagt hij vooral frisse geuren, dan is dit een flinke stap, en dan kun je beter met de kleinste fles beginnen. Voor een kerstavond of een etentje in de winter zit je goed."

## Regels
- Correct Nederlands (Groene Boekje). Geen em-dash, geen en-dash, geen los streepje als leesteken, geen uitroepteken.
- Alleen feiten uit onze data. Geen noten die niet bij dat parfum staan. Geen "bestseller", "populair", "iconisch", "tijdloos", "perfect", "veilige keuze", "must-have".
- Geen vaste formules over de parfums heen. Tel aan het eind je eigen openingen: geen opening vaker dan vijf keer in je portie.
- Lees elke tekst hardop in je hoofd: zou je dit tegen een vriend in de winkel zeggen?

## Opleveren
1. `docs/nacht/e/cadeau-<N>.jsonl`: per id uit jouw lijst één regel JSON met precies `{"id": ..., "kort": ..., "als_cadeau": ...}`, in de volgorde van je lijst, UTF-8 (`ensure_ascii=False`). Verander geen enkel ander bestand.
2. Controleer: elke regel geldige JSON, `kort` hooguit acht woorden zonder punt, `als_cadeau` 25 tot 60 woorden, geen verboden woorden of tekens (grep), en draai de woorden ook langs de lijst in `scripts/check_stem.py` (lees welke patronen erin staan en test je tekst ermee, bijvoorbeeld door de functies te importeren).
3. Eindantwoord van hooguit 6 regels, met je drie beste en je drie twijfelachtigste regels. Commit niets.
