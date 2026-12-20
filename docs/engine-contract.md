# Engine v2: ontwerp en contract

Vastgelegd door de dirigent, 9 december 2026. Versie 2, bijgesteld na de eerste echte uitkomsten. De Bouwer bouwt dit in `src/assets/js/engine.js`; de Vormgever werkt tegen de uitvoer van `explain()`. Wijzigingen aan dit document lopen via de dirigent.

## Uitgangspunten

- Eén rekenmodel voor teller, ranking en uitleg. Geen ondergrenzen, geen afronding die iets mooier maakt.
- Elk getal is uit te leggen in één zin. De gewichten zijn een keuze en staan op de pagina "Hoe het werkt".
- Prijs en beschikbaarheid bepalen in welke groep een parfum staat, nooit de volgorde binnen een groep. Commissie komt nergens in de data voor.

## Gegevens

- `data/parfums.jsonl`: de feiten per parfum (751). Bron voor kennis.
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
  bekendeGeurIds: ["chanel-coco-mademoiselle-edp"],   // 0 tot 2, uit alle 751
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
| Gelijkenis met bekende geur | 6 (was 5, sinds 20 december 2026) | glijdend, zie hieronder |
| Geurrichting | 3 | 1 als de hoofdfamilie past, 0,5 als de richting als geurgroep in de accords voorkomt |
| Karakter | 3 | aandeel gekozen kenmerken dat het parfum heeft |
| Sterkte | 2 | 1 in de gekozen klasse, 0,5 in de klasse ernaast |
| Moment | 1 | aandeel gekozen momenten dat past |
| Seizoen | 3 (was 1, sinds 20 december 2026) | één gekozen groep: het aandeel van de eigen seizoenen van het parfum dat in die groep valt (lente en zomer bij zomer 1, herfst en lente 0,5, herfst en winter 0); beide groepen: 1 als er een past |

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
- `totaal`: alle parfums (751).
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

## Uitbreiding ronde 3 (livegang, 18 december 2026)

Vastgelegd door de dirigent van de livegang. De uitslag toont geen percentage en geen punten meer. Die blijven intern bestaan (volgorde, tests). Wat de uitslag wel nodig heeft, levert `explain()` zelf. De interface verzint niets.

### Voornaamwoord

`antwoorden.cadeau === false` geeft "je". Anders `heren` "hij", `dames` "ze", `alle` "diegene". Bezittelijk: "zijn", "haar", "diens", "je". Na een voorzetsel: "hem", "haar", "diegene", "je" ("alleen wie naast haar staat"). Wie je omschreef: "hem", "haar", "diegene", "jezelf". Alle nieuwe teksten gebruiken dit. De geur zelf is altijd "het" of "deze", nooit "hij" (docs/stem.md, 20 december 2026).

### Per item in `top`, `tips` en `tipBovenBudget`

- `redenen`: 1 tot 3 korte zinnen in spreektaal, op volgorde van `punten` van het criterium (hoogste eerst). Alleen criteria met score minstens 0,5; gelijkenis alleen vanaf niveau `verwant`. Per criterium meerdere zinsvormen, gekozen op score en antwoord, en deterministisch gekozen (bijvoorbeeld op een hash van parfum-id plus sleutel), zodat drie kaarten niet dezelfde zin krijgen. Voorbeelden van de toon:
  - gelijkenis sterk: "Hij draagt Sauvage, en deze heeft datzelfde frisse en kruidige." Verwant: "Net als Sauvage heeft deze een frisse kant, maar verder is het een eigen geur." De bijvoeglijke woorden komen uit de gedeelde geurgroepen (`accord-map.json` groepen), niet uit losse noten. Hooguit twee.
  - karakter alles raak: "Je zocht iets gedurfds en klassieks. Dat is deze." of "Je omschreef hem als gedurfd en klassiek, en zo is deze geur ook." Deels: "Deze heeft het klassieke dat je zocht."
  - sterkte raak: opvallend "Je wilde dat het opvalt, en dat doet deze: je ruikt het als hij binnenkomt." Subtiel "Je ruikt het alleen van dichtbij, zoals je wilde."
  - richting: "Een echte frisse geur, zoals je vroeg."
  - moment en seizoen samen in één zin waar dat kan: "Op zijn best op een avond als het buiten koud is."
- `goedOmTeWeten`: één zin of `null`. Alleen als het de aankoop raakt, in deze volgorde: sterkte een klasse naast de keuze ("Deze is wat steviger dan je vroeg. Eén keer spuiten is genoeg."), seizoen mist ("Deze is op zijn best in de kou. Op een warme zomerdag is het wat zwaar."), concentratie of naam lijkt op de bekende geur maar is een andere geur. Nooit "past niet". De uitslag zet deze zin onder de kop "Handig om te weten".
- Staat er een andere keuze of de tip boven budget die meer op de bekende geur lijkt, dan krijgt de eerste keuze als laatste reden een zin die dat eerlijk zegt ("Wil je zo dicht mogelijk bij Dior Homme Intense blijven, kijk dan hieronder. Deze past het best bij de rest van wat je vertelde."). Eerst komen hooguit twee gewone redenen, zonder de zin over de bekende geur.

`criteria[].tekst` blijft bestaan voor `/hoe-het-werkt/` en de tests. De uitslag gebruikt alleen `redenen` en `goedOmTeWeten`.

### `keuzes`: de eerste keuze en echt andere opties

```js
keuzes: { eerste: "<id>", anderen: [ { id, label: "Iets frisser" }, ... ] }   // 2 of 3 anderen
```

- `eerste` is `top[0]`.
- `anderen` komen uit `top` (alleen te koop), in de volgorde van de ranking, maar een kandidaat telt alleen als hij een label krijgt dat nog niet gebruikt is. Labels, vergeleken met de eerste keuze:
  - "Voordeliger": goedkoopste maat minstens 15 procent lager.
  - "Iets frisser", "Iets bloemiger", "Iets warmer", "Iets houtiger": andere `familie_hoofd` (Fris, Bloemig, Amber, Houtachtig; overige families volgen hun naaste richting).
  - "Iets zachter", "Iets steviger": andere sterkteklasse.
  - "Lijkt meer op <naam bekende geur>": hogere gelijkenis-score dan de eerste, met verschil minstens 0,15.
  - Bij meerdere passende labels: het eerste uit deze volgorde dat nog vrij is: gelijkenis, familie, sterkte, prijs.
- Dezelfde geur in een andere concentratie of maat van de eerste keuze telt niet als ander (basisnaam en merk gelijk).
- Lukt het niet om 2 anderen met een label te vinden, vul dan aan met de volgende in de ranking en label `"Past ook goed"`.
- Kijk niet verder dan de eerste 10 van `top`.

### `tipBovenBudget`

Eén item of `null`. Alleen met een budget en een bekende geur. Kandidaat: te koop, zelfde pool behalve het budget, goedkoopste maat boven `budgetMax` maar hooguit `budgetMax × 1,6`. Voorwaarde: gelijkenis-score minstens `NIVEAU_STERK` en minstens 0,25 hoger dan die van de eerste keuze. Bij meer kandidaten de hoogste gelijkenis. Vorm: het gewone item plus `tekst`: "Mag het iets meer zijn? Prada L'Homme Intense lijkt het meest op wat hij al draagt." Toms geval (hem, Dior Homme Intense, gedurfd en klassiek, opvallend, avond en kantoor, herfst en winter, tot € 80) hoort deze tip te geven. Een tip is nooit de eerste keuze.

### Niets of bijna niets ingevuld

`bekend`: altijd aanwezig, 4 tot 6 parfums uit `inhoud/bekende-namen.md` (tot 20 december 2026 `data/top10.json`) (`ids` voor heren, `ids_dames` voor dames, gemengd bij `alle`), alleen te koop en binnen budget, met `koop`. Als `maximum === 0` toont de interface die in plaats van een uitslag, met de vraag om één ding te vertellen. `explain` krijgt `top10` als extra bron in `bronnen`; ontbreekt die, dan is `bekend` leeg.

### Budgetstappen

`BUDGET_STAPPEN = [60, 80, 100]` plus "maakt niet uit" (`null`), geëxporteerd door de engine. De wizard gebruikt deze. Oude adressen met `budget=40` of `150` vallen terug op de dichtstbijzijnde stap (40 naar 60, 150 naar "maakt niet uit").

### Gebouwd en gekozen waar het contract zweeg

- Elk item in `top`, `zonderPrijs`, `tips` en `tipBovenBudget` heeft `redenen` en `goedOmTeWeten`. `explain` geeft ook `keuzes`, `tipBovenBudget` en `bekend` terug, ook als ze leeg zijn (`keuzes.eerste` is dan null, `tipBovenBudget` null, `bekend` []).
- `redenen` kan leeg zijn als geen enkel criterium 0,5 haalt. De interface laat dan de reden weg.
- Sterkte telt alleen als reden bij een volle raak (score 1). Een sterkte een klasse ernaast (score 0,5) komt als `goedOmTeWeten`. Moment en seizoen vormen samen één zin (of één van de twee, als de ander onder 0,5 zit) en tellen als één reden met de som van hun punten.
- Het voornaamwoord staat alleen in zinnen die over de ontvanger gaan. De geur zelf heet "deze". Een bekende geur staat zonder concentratie in de zin ("Coco Mademoiselle", niet "Coco Mademoiselle Eau de Parfum").
- Karakterwoorden krijgen "s" voor "iets gedurfds" en "e" voor "het gedurfde". Geurgroepen worden twee bijvoeglijke woorden: citrus en aromatisch zijn "fris", waterig "zilt", amber "warm", muskus "poederig", leer "leerachtig", mos "aards".
- `goedOmTeWeten`, derde geval: zelfde merk en de ene basisnaam begint met de andere (Dior Homme tegen Dior Homme Intense). De zin is "Niet te verwarren met X: de naam lijkt erop, maar het is een andere geur."
- `keuzes.anderen` kijkt naar `top[1]` tot en met `top[9]`. Ook een kandidaat met dezelfde basisnaam als een eerder gekozen andere valt af. Lukt het niet om twee gelabelde anderen te vinden, dan krijgt de eerste aanvuller "Past ook goed" en de tweede "Ook het bekijken waard" (labels blijven uniek).
- `tipBovenBudget` zoekt in de pool zonder budgetfilter. De eerste keuze waarmee de gelijkenis wordt vergeleken is `top[0]`; is die er niet, dan geldt 0.
- `bekend` voor `alle` wisselt heren en dames af. Valt er door het budget te veel weg (minder dan 4), dan vult de engine aan met de bovenste van `top`. Elk item is `{id, naam, merk, concentratie, koop}`.
- `budgetNaarStap(x)` is geëxporteerd naast `BUDGET_STAPPEN`: tot en met 100 de dichtstbijzijnde stap, daarboven en bij leeg of onbekend `null`.
- De v1-engine (`scoreItem`, `rankedList`, `liveMatchCount`, `matchChecklist`, `percentages`, `pctFor` en hun constanten) is verwijderd, samen met `tests/fixtures/golden.json` en `scenarios.js`. Alleen `normalize` is blijven staan (de wizard zoekt ermee). `findMatches`, `exactMatch`, `findRef`, `genderPool` en `autocompletePool` zijn op 20 december 2026 ook verwijderd: de wizard heeft een eigen zoekfunctie en niets riep ze nog aan.
- Keuring: `node tools/audit/keuring.js [nummer]` toont 15 vaste zoekopdrachten zoals de bezoeker ze ziet.
- Labels gaan niet tegen de wens in. "Iets zachter" en "Iets steviger" alleen zonder gekozen sterkte, of als de andere niet verder van de gekozen klasse ligt dan de eerste keuze. Familielabels bij een gekozen richting alleen als de andere in die richting valt. Valt een label af, dan probeert de kandidaat het volgende uit de volgorde.
- Bij `voorWie: "alle"` met bekende geuren die allemaal hetzelfde geslacht hebben (heren of dames, geen unisex) bestaat de pool uit dat geslacht plus unisex. Het voornaamwoord blijft "diegene" (of "je").
- Elk criterium heeft vijf of zes zinsvormen, zodat zinnen minder snel terugkomen. De toon is die van het stemblad: een vriend die zegt welke hij zou nemen, en waarom.

## Seizoen zwaarder en geen eerste keuze die tegen een antwoord ingaat (20 december 2026, voorstel op `nacht-voorstellen`)

Gemeten met `node tools/audit/seizoen.js`; cijfers en afwegingen in `docs/nacht/seizoen-meting.md`.

- **Gewichten.** Seizoen 3 (was 1) en glijdend (zie de tabel). Gelijkenis 6 (was 5), zodat de bekende geur ongeveer hetzelfde aandeel in het maximum houdt (6 van 15 tegen 5 van 12). Een seizoen dat maar half past (score 0,5 of lager) is geen reden in `redenen`.
- **Botsing.** Per parfum in `top` bepaalt de engine of het met een antwoord botst. Zwaar: het seizoen past helemaal niet (score 0), de sterkte zit twee stappen naast de wens (score 0), of het "goed om te weten" uit het geurverhaal gaat tegen een antwoord in volgens `data/weten-tegen.json`. Licht: de sterkte zit één stap ernaast (score 0,5).
- **Eerste keuze.** Botst `top[0]` zwaar, dan wordt de hoogste zonder botsing de eerste keuze als die hooguit 3 punten lager staat (`MARGE_ZWAAR`); anders de hoogste zonder zware botsing binnen 3 punten; anders de hoogste zonder zware botsing, hoe ver ook. Botst `top[0]` licht, dan alleen een parfum zonder botsing met evenveel punten (`MARGE_LICHT` 0). Het gekozen parfum gaat naar voren in `top`; de rest blijft op volgorde. `keuzes.eerste` blijft `top[0]`. `eersteVerschoven` is `null` of `{id, plaats, minder, botsing}`: van welke plaats hij kwam en hoeveel punten lager hij stond.
- **Een stap naast de sterkte.** Blijft de eerste keuze één stap naast de gekozen sterkte, dan is zijn `goedOmTeWeten` een spuittip zonder "dan je vroeg" (een stap ernaast telt half en gaat niet tegen de wens in). Bij de andere items blijft de gewone zin.
- **`wetenSoort`** op elk item: `"sterkte"`, `"seizoen"`, `"naam"`, `"sterktetip"` of `null`: waar `goedOmTeWeten` over gaat.
- **Andere keuzes.** Kandidaten die zwaar botsen komen in `keuzes.anderen` pas aan bod als het zonder hen niet lukt.
- **Bron.** `bronnen.wetenTegen` is `data/weten-tegen.json` (`build.py` geeft alleen de labels mee). Ontbreekt die, dan tellen de verhalen niet mee. `tests/engine-seizoen.test.js` faalt als een verhaal verandert zonder dat de regel opnieuw gelezen is.

## Vaste lijst bij (bijna) niets ingevuld (20 december 2026, voorstel op `nacht-voorstellen`)

- Geen bekende geur, richting, karakter en sterkte (moment en seizoen mogen): de engine kiest uit `bronnen.standaardkeuzes` (`data/standaardkeuzes.json`), lijst `haar` (dames), `hem` (heren) of `mezelf` (alle), stap `60`, `80`, `100` of `geen` via `budgetNaarStap`. Daarna de andere stappen van dezelfde lijst. Alleen wat in `top` staat.
- Op lijstvolgorde; met moment of seizoen eerst op punten (gelijk: lijstvolgorde), en de eerste botst niet zwaar als het anders kan. Deze parfums gaan vooraan in `top`; de rest volgt op de gewone volgorde. `keuzes.anderen` komen uit de lijst (lukt dat niet met twee, dan gewoon).
- Uitvoer `standaard: {lijst, stap, tekst}` of `null`. `tekst` is de uitleg voor de uitslag. De redenen van deze parfums beginnen met een zin per geurfamilie, bij een cadeau gevolgd door "Een bekende naam, en dat maakt het als cadeau makkelijk."
- Blijft er niets over, of ontbreekt het bestand, dan `standaard: null` en het oude gedrag (`bekend` en de lege toestand). `bekend` blijft altijd gevuld.
- De uitslag toont bij `standaard` gewoon een eerste keuze (ook als `maximum` 0 is), met de uitleg en een link om één ding te vertellen.
