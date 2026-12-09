# Engine v2: ontwerp en contract

Vastgelegd door de dirigent, 9 december 2026. De Bouwer bouwt dit in `src/assets/js/engine.js`; de Vormgever werkt tegen de uitvoer van `explain()`. Wijzigingen aan dit document lopen via de dirigent.

## Uitgangspunten

- Eén rekenmodel voor teller, ranking en uitleg. Geen ondergrenzen, geen afronding die iets mooier maakt.
- Elk getal is uit te leggen in één zin. De gewichten zijn een keuze en staan op de pagina "Hoe het werkt".
- Prijs en beschikbaarheid bepalen in welke groep een parfum staat, nooit de volgorde binnen een groep. Commissie komt nergens in de data voor.

## Gegevens

- `data/parfums.jsonl`: de feiten per parfum (752). Bron voor kennis.
- `data/accord-map.json`: opgeschoonde woordenlijst. Elk accord krijgt een `kern` (vaste schrijfwijze, 127 stuks) en een `groep` (13 geurgroepen). Noten gebruiken dezelfde lijst waar de term erin staat.
- `data/kloonmerken.json`: merken die geuren maken naar het voorbeeld van bekende parfums.
- `data/aanbod.json`: door `scripts/update_feed.py` gemaakt uit de AWIN-feed. Bron voor alles rond kopen. Vorm:

```json
{ "bijgewerkt": "2026-12-09", "winkel": "ICI Paris XL",
  "parfums": { "dior-sauvage-edt": {
    "maten": [ { "ml": 100, "prijs": 108.48, "url": "https://www.awin1.com/...", "ean": "3348901250146", "voorraad": 1161 } ],
    "vanaf": 108.48, "foto": "https://images2.productserve.com/?w=400&h=400&...",
    "levertijd": "1 tot 2 werkdagen", "verzendkosten": 0 } } }
```

De velden `affiliate_url` en `afbeelding_url` verdwijnen uit `parfums.jsonl`; `build.py` voegt het aanbod bij het bouwen samen. Een parfum is **te koop** als het in `aanbod.json` staat met minstens één maat op voorraad.

## Antwoorden (invoer)

```js
{ voorWie: "dames" | "heren" | "alle",
  bekendeGeurIds: ["chanel-coco-mademoiselle-edp"],   // 0 tot 2, uit alle 752
  richting: "bloemig" | null,                          // alleen gevraagd zonder bekende geur
  karakter: ["elegant", "klassiek"],                   // 0 tot 3
  sterkte: "subtiel" | "gemiddeld" | "opvallend" | null,
  moment: ["dagelijks"], seizoen: ["herfst_winter"],
  budgetMax: 80 | null,                                // euro
  cadeau: true }
```

De definitieve vragenlijst volgt in fase 3c. De engine behandelt elk antwoord als een los criterium, zodat vragen kunnen wisselen zonder dat het model verandert.

## Rekenmodel

**1. Pool (hard).** Voor wie, en budget. Te koop: de goedkoopste maat op voorraad kost hooguit `budgetMax`. Niet te koop: de prijsklasse valt binnen het budget (€ tot 40, €€ tot 80, €€€ tot 150). De bekende geur zelf valt af, en ook dezelfde geur in een andere concentratie (zelfde merk en naam).

**2. Criteria (zacht).** Elk beantwoord criterium geeft een score tussen 0 en 1, maal een gewicht.

| Criterium | Gewicht | Score |
|---|---|---|
| Gelijkenis met bekende geur | 4 | niveau: sterk 1, verwant 0,7, enige overlap 0,4, anders 0 |
| Geurrichting | 3 | 1 als de hoofdgroep past, 0,5 als de richting als nevengroep voorkomt |
| Karakter | 3 | aandeel gekozen kenmerken dat het parfum heeft |
| Sterkte | 2 | 1 in de gekozen klasse, 0,5 in de klasse ernaast |
| Moment | 1 | aandeel gekozen momenten dat past |
| Seizoen | 1 | 1 als een gekozen seizoen past |

**Gelijkenis** tussen parfum P en bekende geur R:

```
ruw = 0,35 × J(kern-accords) + 0,35 × J(noten) + 0,20 × J(geurgroepen) + 0,10 × [zelfde hoofdfamilie]
```

J is de overlap gedeeld door de vereniging. Niveaus: sterk vanaf 0,50, verwant vanaf 0,38, enige overlap vanaf 0,25. Staat het ene parfum in de `lijkt_op` van het andere (in beide richtingen), dan is het niveau minstens sterk. Bij twee bekende geuren telt de hoogste. De Bouwer rapporteert de verdeling van `ruw` over alle paren; de dirigent stelt daarna de drempels definitief vast.

**3. Percentage.** `punten / maximum × 100`, waarbij het maximum de som van de gewichten van de beantwoorde criteria is. Nummer 1 mag dus 71% zijn. Zonder beantwoorde criteria is er geen percentage.

**4. Volgorde.** Aflopend op punten. Bij gelijke punten: eerst hogere ruwe gelijkenis, dan meer criteria met score 1, dan alfabetisch op merk en naam. Staat een parfum gelijk met zijn voorganger na de eerste twee regels, dan krijgt het `gelijkMetVorige: true`, zodat de interface dat kan zeggen.

**5. Groepen.**
- `top`: te koop, op volgorde.
- `zonderPrijs`: niet te koop, zelfde score, zelfde volgorde.
- `tips`: bij `cadeau: true` gaan voordelige alternatieven van de bekende geur niet naar `top` of `zonderPrijs` maar hierheen. Een parfum is een voordelig alternatief als het merk in `kloonmerken.json` staat en het via `lijkt_op` aan de bekende geur gekoppeld is; het krijgt dan `alternatiefVoor`.

**6. Trechter en teller.** Dezelfde getallen voor de live teller en het rekenmoment:
`totaal` (752), `voorWie`, `binnenBudget`, `teKoop`, `volledig` (percentage 100), `goed` (percentage 70 of hoger). `volledig` kan alleen dalen als er antwoorden bijkomen en mag 0 zijn.

**7. Weinig informatie.** Is het maximum kleiner dan 4 punten, dan staat `weinigInfo: true`. De interface zegt dan eerlijk dat de keuze breed is.

## Uitvoer van `explain(bronnen, antwoorden)`

`bronnen` is `{ parfums, aanbod, accordMap, kloonmerken }`. In de browser levert `build.py` ze aan, in Node komen ze uit `data/`.

```js
{ referenties: [ { id, naam, merk } ],
  trechter: { totaal: 752, voorWie: 370, binnenBudget: 242, teKoop: 96, volledig: 3, goed: 11 },
  maximum: 10, weinigInfo: false,
  top: [ {
    id, punten: 7.1, percentage: 71, gelijkMetVorige: false,
    criteria: [
      { sleutel: "gelijkenis", gewicht: 4, score: 0.7, punten: 2.8, niveau: "verwant",
        met: "chanel-coco-mademoiselle-edp", gedeeld: ["patchouli", "muskus", "roos"],
        tekst: "Verwant aan Coco Mademoiselle: deelt patchouli, muskus en roos" },
      { sleutel: "karakter", gewicht: 3, score: 0.5, punten: 1.5, raak: ["elegant"], mis: ["klassiek"],
        tekst: "Past bij elegant" } ],
    koop: { vanaf: 64.95, maat: { ml: 50, prijs: 81.6, url: "..." }, winkel: "ICI Paris XL",
            bijgewerkt: "2026-12-09", levertijd: "1 tot 2 werkdagen" } } ],
  zonderPrijs: [ /* zelfde vorm, koop: null, prijsklasse erbij */ ],
  tips: [ /* zelfde vorm, met alternatiefVoor */ ] }
```

`koop.maat` is de grootste maat die binnen het budget past (zonder budget: de goedkoopste). Teksten in `tekst` zijn Nederlands, zonder em-dashes, en beschrijven alleen wat het getal ernaast zegt.

## Invarianten (tests)

1. Geen percentage boven 100 of onder 0; `punten` is exact de som van de criteria.
2. Zelfde invoer geeft zelfde uitvoer; de volgorde van het databestand heeft geen invloed (test: data omkeren).
3. De volgorde binnen `top` verandert niet als prijzen of links in `aanbod.json` veranderen, zolang dezelfde parfums te koop blijven.
4. `trechter.volledig` daalt of blijft gelijk bij elk extra antwoord.
5. Elk accord in `parfums.jsonl` staat in `accord-map.json`.
6. De negen scenario's uit `docs/scenarios.md` met verwachtingen die de dirigent aanlevert.

## Feed bijwerken: `scripts/update_feed.py <feed.csv.gz> [--datum JJJJ-MM-DD] [--apply]`

- Alleen rijen met categorie `Parfum>Damesgeuren>Geuren` of `Parfum>Herengeuren>Geuren`.
- Maten van één parfum horen bij elkaar via het `BP_`-nummer in `merchant_deep_link`. Inhoud uit `ShoppingNL:size`.
- Koppelen aan onze parfums: eerst op bestaand product-id, dan op EAN, dan op naam met de bestaande logica uit `import_awin_feed.py` (alleen zekere treffers; twijfel gaat naar het rapport).
- Zonder `--apply` alleen een rapport: nieuw gekoppeld, verdwenen, prijs gewijzigd, twijfelgevallen. Met `--apply` wordt `data/aanbod.json` geschreven.
- Let op: `delivery_cost` gebruikt soms een komma als decimaalteken.
- Zeven parfums bestaan in twee concentraties met dezelfde naam (bijvoorbeeld Terre d'Hermès EDT en EDP). Het script houdt ze uit elkaar op concentratie; de interface toont de concentratie altijd bij de naam.

## Nog open

- De vragenlijst (fase 3c), na onderzoek A.
- Een signaal voor "veilige keuze". De feed bevat geen beoordelingen, dus dat moet uit onze eigen data of een aparte bron komen.
- Slimme vervolgvraag bij gelijke stand: de engine stelt de ene vraag die de gelijk scorende parfums het best uit elkaar trekt.
