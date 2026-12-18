# Opdracht: geurverhalen schrijven

Je krijgt een lijst van 35 parfum-id's. Voor elk schrijf je een geurverhaal in `data/verhalen.jsonl`.

## Lees eerst
1. `docs/stem.md`: het stemblad. Dat is de wet, ook voor de verboden woorden.
2. De tien voorbeelden die al in `data/verhalen.jsonl` staan. Dat is de maatstaf: zo klinkt het, zo lang is het.
3. Per parfum het record in `data/parfums.jsonl` (noten, accords, seizoen, moment, persoonlijkheid, geslacht, longevity, sillage). Negeer de oude `beschrijving`: die schendt het stemblad.

## Vorm
Eén regel per parfum, achteraan toevoegen:
`{"id": "...", "zo_ruikt_het": "...", "past_bij": "...", "goed_om_te_weten": ""}`

- **zo_ruikt_het**: 2 of 3 zinnen, 30 tot 60 woorden. Eerst wat je meteen ruikt, dan waar het naartoe gaat. Noem 2 tot 4 noten of accords uit het record, in gewone woorden.
- **past_bij**: 1 zin, 10 tot 25 woorden. Bij wie en wanneer, uit persoonlijkheid, moment en seizoen.
- **goed_om_te_weten**: meestal leeg. Alleen 1 zin als het de aankoop raakt: heel sterk, vooral voor de kou, erg zoet, blijft dicht bij de huid, of er is een lichtere of zwaardere broer die ook te koop is.

## Regels
- Over de ontvanger: "hij" bij heren, "zij" of "ze" bij dames, "diegene" bij unisex. Over de geur zelf mag "hem" of "deze geur".
- Alleen noten die in het record staan. Algemene woorden als fris, warm, zoet, bloemig, houtig en kruidig mogen als het record die kant op gaat.
- Feiten alleen uit het record of de skills `parfumkennis-youtube` en `parfumkennis-community`. Geen verzonnen citaten, reviews of mensen. Twijfel je over een jaar, parfumeur of maker: laat het weg.
- Geen gedachtestreepjes, geen uitroeptekens, geen percentages. Geen "versie van", "lijkt op", "voor de moderne man", "elk moment", "perfect".
- Wissel af. Niet elke `past_bij` begint met "Voor een".
- Lees elk verhaal hardop. Zou je dit zeggen tegen een vriend naast je in de winkel? Zo niet, opnieuw.

## Controleren
Draai na elke portie, vanuit de map `parfumpicker-nl`:

```
python scripts/check_verhalen.py
```

Elke fout staat op een eigen regel met id en reden. Los alles op tot je "0 fouten" ziet. Meldt het script een noot die niet in het record staat, haal die noot weg: het record wint. `python scripts/check_verhalen.py --dekking` laat zien welke parfums te koop nog geen verhaal hebben.

Het script is een vangnet, geen keurmeester. Ook als het niets meldt, moet het verhaal de hardop-toets halen.
