# Engine v2: ontwerp en contract

Vastgelegd door de dirigent, 9 december 2026. Versie 2, bijgesteld na de eerste echte uitkomsten. De Bouwer bouwt dit in `src/assets/js/engine.js`; de Vormgever werkt tegen de uitvoer van `explain()`. Wijzigingen aan dit document lopen via de dirigent.

## Uitgangspunten

- Eén rekenmodel voor teller, ranking en uitleg. Geen ondergrenzen, geen afronding die iets mooier maakt.
- Elk getal is uit te leggen in één zin. De gewichten zijn een keuze en staan op de pagina "Hoe het werkt".
- Prijs en beschikbaarheid bepalen in welke groep een parfum staat, nooit de volgorde binnen een groep. Commissie komt nergens in de data voor.

## Gegevens

- `data/parfums.jsonl`: de feiten per parfum (752). Bron voor kennis.
- `data/accord-map.json`: opgeschoonde woordenlijst. Elk accord krijgt een `kern` (vaste schrijfwijze, 127 stuks) en een `groep` (13 geurgroepen). Noten gebruiken dezelfde lijst waar de term erin staat.
- `data/kloonmerken.json`: merken die geuren maken naar het voorbeeld van bekende parfums.
- `data/koppelingen.json`: handmatige beslissingen van de dirigent over welk feedproduct bij welk parfum hoort (`goedgekeurd`) en welke niet (`afgewezen`).
- `data/aanbod.json`: door `scripts/update_feed.py` gemaakt uit de AWIN-feed. Bron voor alles rond kopen. Vorm:

```json
{ "bijgewerkt": "2026-12-09", "winkel": "ICI Paris XL",
  "parfums": { "dior-sauvage-edt": {
    "maten": [ { "ml": 100, "prijs": 108.48, "url": "https://www.awin1.com/...", "ean": "3348901250146", "voorraad": 1161 } ],
    "vanaf": 108.48, "foto": "https://www.iciparisxl.nl/medias/prd-front-...jpg?context=...",
    "levertijd": "1 tot 2 werkdagen", "verzendkosten": 0 } } }
```

`build.py` voegt het aanbod bij het bouwen samen met de parfums. Een parfum is **te koop** als het in `aanbod.json` staat met minstens één maat op voorraad.

**Foto.** `foto` is de `merchant_image_url` (954×1192). In een echte browser laadt die (55 van 55 getest); scripts en testbrowsers krijgen een 403. De AWIN-proxy (`aw_image_url`, `aw_thumb_url`) geeft alleen een plaatje "No image available" en gebruiken we niet.

**Maten.** Bij een parfum horen alle feedregels met hetzelfde `BP_`-nummer en dezelfde kernnaam. De kernnaam is de productnaam zonder verpakkingswoorden (spray, verstuiver, vapo, navulbaar, hervulbaar, natural, repack), zonder woorden voor wie het is (mannen, vrouwen, dames, heren, damesparfum, herenparfum, pour homme, pour femme, for him, for her, man, men, woman), zonder de merknaam en zonder herhalingen. Niet als maat tellen: navullingen (navulling, refill), rollers, sets, haarproducten, alles onder 15 ml en alles wat niet in ml is. `vanaf` is de goedkoopste maat die overblijft.

## Antwoorden (invoer)

```js
{ voorWie: "dames" | "heren" | "alle",
  bekendeGeurIds: ["chanel-coco-mademoiselle-edp"],   // 0 tot 2, uit alle 752
  richting: "fris" | "bloemig" | "warm" | "houtig" | null,   // alleen gevraagd zonder bekende geur
  karakter: ["elegant", "klassiek"],                   // 0 tot 3
  sterkte: "subtiel" | "gemiddeld" | "opvallend" | null,
  moment: ["dagelijks"], seizoen: ["herfst_winter"],
  budgetMax: 80 | null,                                // euro
  cadeau: true }
```

De definitieve vragenlijst volgt in fase 3c. De engine behandelt elk antwoord als een los criterium, zodat vragen kunnen wisselen zonder dat het model verandert.

## Rekenmodel

**1. Pool (hard).** Voor wie, en budget. Te koop: de goedkoopste maat op voorraad kost hooguit `budgetMax`. Niet te koop: de prijsklasse valt binnen het budget (€ tot 40, €€ tot 80, €€€ tot 150).

Apart gezet, dus niet in de pool:
- De bekende geur zelf.
- **Dezelfde geur in een andere concentratie:** zelfde merk en zelfde basisnaam. De basisnaam is de naam zonder concentratiewoorden aan het eind (eau de parfum, eau de toilette, edp, edt, extrait de parfum, extrait, parfum). "Sauvage", "Sauvage Eau de Parfum" en "Sauvage Parfum" zijn dus één geur; "Sauvage Elixir" en "Le Male Le Parfum" niet. Ze komen in `zelfdeGeur`, zodat de interface ze apart kan noemen.
- **Bij een cadeau: voordelige alternatieven.** Dat is elk parfum van een merk uit `kloonmerken.json` dat zelf een `lijkt_op` heeft. Ze staan bij een cadeau nooit in `top` of `zonderPrijs`.

**2. Criteria (zacht).** Elk beantwoord criterium geeft een score tussen 0 en 1, maal een gewicht.

| Criterium | Gewicht | Score |
|---|---|---|
| Gelijkenis met bekende geur | 5 | glijdend, zie hieronder |
| Geurrichting | 3 | 1 als de hoofdfamilie past, 0,5 als de richting als geurgroep in de accords voorkomt |
| Karakter | 3 | aandeel gekozen kenmerken dat het parfum heeft |
| Sterkte | 2 | 1 in de gekozen klasse, 0,5 in de klasse ernaast |
| Moment | 1 | aandeel gekozen momenten dat past |
| Seizoen | 1 | 1 als een gekozen seizoen past |

**Gelijkenis** tussen parfum P en bekende geur R is alleen gemeten overlap:

```
ruw   = 0,35 × J(kern-accords) + 0,35 × J(noten) + 0,20 × J(geurgroepen) + 0,10 × [zelfde hoofdfamilie]
score = (ruw − 0,20) / 0,35, begrensd tussen 0 en 1
```

J is de overlap gedeeld door de vereniging. De ondergrens 0,20 is de mediaan over paren van hetzelfde geslacht (over alle paren samen is die 0,13), de bovengrens 0,55 ligt rond het hoogste procent. Het woord erbij volgt uit de score: sterk verwant vanaf 0,75, verwant vanaf 0,45, enige overlap vanaf 0,15, anders weinig overlap (in de uitvoer `niveau`: `sterk`, `verwant`, `overlap`, `geen`). Een variant die zeldzame kenmerken zwaarder weegt is getoetst en gaf geen duidelijk betere buren; de eenvoudige formule blijft. Bij twee bekende geuren telt de hoogste.

`lijkt_op` telt niet mee in de score. Dat veld bleek bij controle niet betrouwbaar genoeg (Sauvage zou op een Aventus-kloon lijken). Het wordt alleen gebruikt om kloon-tips te vinden, en daar moet de gemeten overlap het bevestigen.

**3. Percentage.** `puntenTonen / maximum × 100`, naar beneden afgerond op een heel getal. `puntenTonen` is `punten` op één decimaal, ook naar beneden afgerond; dat is het getal dat de interface toont, zodat het percentage na te rekenen is. De volgorde en gelijke stand blijven op de onafgeronde `punten`. Het maximum is de som van de gewichten van de beantwoorde criteria. Nummer 1 mag dus 71% zijn. Zonder beantwoorde criteria is het percentage `null`.

**4. Volgorde.** Aflopend op punten. Bij gelijke punten: eerst hogere ruwe gelijkenis, dan meer criteria met score 1, dan alfabetisch op merk en naam. Is een parfum op de eerste drie regels gelijk aan zijn voorganger, dan krijgt het `gelijkMetVorige: true`. Elk parfum in zo'n groep, ook het eerste, krijgt `gelijkeStand: true`, zodat de interface het bij allemaal kan zeggen of bij geen.

**5. Groepen.**
- `top`: te koop, op volgorde. Hooguit 10.
- `zonderPrijs`: niet te koop, zelfde score, zelfde volgorde. Hooguit 10.
- `tips`: alleen bij een cadeau met een bekende geur. Voordelige alternatieven waarvan de eigen `lijkt_op` de bekende geur noemt en waarvan de gelijkenis-score minstens 0,45 is (niveau verwant of sterk): een tip belooft dat hij erop lijkt, dus dat moet gemeten zijn. Hooguit 3, met `alternatiefVoor`. De interface toont bij een tip de gelijkenis in woorden en geen percentage, want een hoger percentage dan de hoofdkaart leest als "de goedkope past beter".
- `zelfdeGeur`: de bekende geur in andere concentraties, met `koop` als die te koop is.

**6. Trechter en teller.** Dezelfde getallen voor de live teller en het rekenmoment:
- `totaal`: alle parfums (752).
- `voorWie`: van het gekozen geslacht.
- `kandidaten`: `voorWie` min de bekende geur en wat apart gezet is. Zo telt elke stap zichtbaar op.
- `binnenBudget`: de kandidaten binnen budget. Dit is de pool.
- `teKoop`: de pool voor zover te koop.
- `goed` en `volledig`: te koop met percentage vanaf 70, en met percentage 100.
- `apartGezet: { zelfdeGeur, alternatieven }`: hoeveel er om die twee redenen buiten de pool bleven, geteld binnen "voor wie" en los van het budget.

`zelfdeGeur` toont de andere concentraties ook als ze boven het budget liggen; `tips` volgen het budget wel.

`volledig` kan alleen dalen als er antwoorden bijkomen (vanaf het eerste criterium) en mag 0 zijn.

**7. Weinig informatie.** Is het maximum kleiner dan 4 punten, dan staat `weinigInfo: true`. De interface zegt dan eerlijk dat de keuze breed is en toont geen percentage als blikvanger: "100%" op drie punten is verzonnen zekerheid.

## Uitvoer van `explain(bronnen, antwoorden)`

`bronnen` is `{ parfums, aanbod, accordMap, kloonmerken }`. In de browser levert `build.py` ze aan, in Node komen ze uit `data/`.

```js
{ referenties: [ { id, naam, merk } ],
  trechter: { totaal: 752, voorWie: 370, binnenBudget: 242, teKoop: 96, volledig: 0, goed: 4,
              apartGezet: { zelfdeGeur: 1, alternatieven: 31 } },
  maximum: 11, weinigInfo: false,
  top: [ {
    id, punten: 7.05, puntenTonen: 7.0, percentage: 63, gelijkMetVorige: false,
    criteria: [
      { sleutel: "gelijkenis", gewicht: 5, score: 0.71, punten: 3.55, ruw: 0.448, niveau: "verwant",
        met: "chanel-coco-mademoiselle-edp", gedeeld: ["patchouli", "muskus", "roos"],
        tekst: "Verwant aan Coco Mademoiselle: deelt patchouli, muskus en roos" },
      { sleutel: "karakter", gewicht: 3, score: 0.5, punten: 1.5, raak: ["elegant"], mis: ["klassiek"],
        tekst: "Past bij elegant" } ],
    koop: { vanaf: 64.95, maat: { ml: 50, prijs: 81.6, url: "..." }, winkel: "ICI Paris XL",
            bijgewerkt: "2026-12-09", levertijd: "1 tot 2 werkdagen" } } ],
  zonderPrijs: [ /* zelfde vorm, koop: null, prijsklasse erbij */ ],
  tips: [ /* zelfde vorm, met alternatiefVoor */ ],
  zelfdeGeur: [ { id, naam, merk, concentratie, koop } ] }
```

Met `explain(bronnen, antwoorden, { leden: true })` komt er `trechterLeden: { voorWie, kandidaten, binnenBudget, teKoop, goed }` bij: de id's per stap, voor een beeld waarin elk parfum een punt is. De voorbeeldbestanden in `prototypes/voorbeeld/` bevatten die, plus `families` (hoofdfamilie per parfum).

`koop.maat` is de grootste maat die binnen het budget past (zonder budget: de goedkoopste). `koop.vanafMl` is de maat bij de `vanaf`-prijs en `koop.maten` zijn alle maten op voorraad, zodat de interface bij elke prijs de maat kan noemen. Teksten in `tekst` zijn Nederlands, zonder em-dashes, en beschrijven alleen wat het getal ernaast zegt.

## Invarianten (tests)

1. Geen percentage boven 100 of onder 0; `punten` is de som van de criteria.
2. Zelfde invoer geeft zelfde uitvoer; de volgorde van het databestand heeft geen invloed (test: data omkeren).
3. De volgorde binnen `top` verandert niet als prijzen of links in `aanbod.json` veranderen, zolang dezelfde parfums te koop blijven.
4. `trechter.volledig` daalt of blijft gelijk bij elk extra antwoord.
5. Elk accord in `parfums.jsonl` staat in `accord-map.json`.
6. Bij een cadeau staat er geen voordelig alternatief in `top` of `zonderPrijs`, en nooit de bekende geur of dezelfde geur in een andere concentratie.
7. De scenario's uit `tests/fixtures/scenarios-v2.js` met vaste verwachtingen. Die leggen we vast na fase 3c, tegen een bevroren kopie van het aanbod, zodat een nieuwe feed de tests niet breekt.

## Feed bijwerken: `scripts/update_feed.py <feed.csv.gz> [--datum JJJJ-MM-DD] [--apply]`

- Alleen rijen met `merchant_product_category_path` gelijk aan `Parfum>Damesgeuren>Geuren`, `Parfum>Herengeuren>Geuren` of `Parfum>Unisex geuren>Geuren`. Een unisex-product mag bij een dames- en een herenparfum van ons horen (CK One staat er bij ons twee keer in).
- Koppelen aan onze parfums, in deze volgorde: `goedgekeurd` uit `koppelingen.json` (de EAN wijst het product aan, zonder naamcontrole), dan de EAN's uit het vorige `aanbod.json`, dan op naam (alleen zekere treffers). Zekere kandidaten met hetzelfde BP-nummer en dezelfde kernnaam zijn één product, geen twijfelgeval.
- Wat in `afgewezen` staat wordt niet gekoppeld en niet opnieuw als twijfelgeval gemeld.
- Een goedgekeurde EAN die niet meer als maat in de feed staat, laat het parfum niet stil verdwijnen: de andere stappen mogen het nog koppelen, en anders is het een twijfelgeval.
- Zonder `--apply` alleen een rapport: nieuw gekoppeld, verdwenen, prijs gewijzigd, twijfelgevallen. Met `--apply` wordt `data/aanbod.json` geschreven.
- Let op: `delivery_cost` gebruikt soms een komma als decimaalteken.
- Zeven parfums bestaan in twee concentraties met dezelfde naam (bijvoorbeeld Terre d'Hermès EDT en EDP). Het script houdt ze uit elkaar op concentratie; de interface toont de concentratie altijd bij de naam.

## Nog open

- De vragenlijst (fase 3c), na onderzoek A. De gewichten kunnen daarna nog verschuiven.
- "Net boven je budget": in scenario 2 valt de beste match af omdat hij €80,80 kost bij een budget van €80. Een aparte regel voor wat er vlak boven zit is eerlijker dan een harde grens.
- Een signaal voor "veilige keuze". De feed bevat geen beoordelingen, dus dat moet uit onze eigen data of een aparte bron komen.
- Slimme vervolgvraag bij gelijke stand of weinig informatie: de engine stelt de ene vraag die de gelijk scorende parfums het best uit elkaar trekt. Tot die er is beslist het alfabet bij gelijke stand, en dat is geen inhoudelijke reden.
- Controle van de parfumgegevens zelf. Er staat minstens één parfum in dat niet bestaat ("Maison Francis Kurkdjian Gentleman Boisée") en `lijkt_op` bevat fouten.
