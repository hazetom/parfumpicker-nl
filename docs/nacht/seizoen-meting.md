# Seizoen zwaarder en geen eerste keuze die tegen een antwoord ingaat

Meting van 20 december 2026 (E4, branch `nacht-voorstellen`). Opnieuw meten: `node tools/audit/seizoen.js` (4000 zoekopdrachten, seed 2026, ongeveer 40 seconden). Voor een voor-en-na: `git show <commit>:src/assets/js/engine.js > oud.js` en `node tools/audit/seizoen.js --engine oud.js --bewaar voor.json`, daarna `node tools/audit/seizoen.js --vorige voor.json`.

## Hoe gemeten

- **Steekproef:** 4000 zoekopdrachten met een vaste seed, verdeeld zoals in de keuzehulp: voor haar, hem of jezelf (dames, heren of allebei); in de helft een bekende geur (70 procent uit wat te koop is), in een tiende twee; anders vaak een richting; 0 tot 3 karakters; sterkte of "weet ik niet"; 0 tot 2 momenten; seizoen lente en zomer (35 procent), herfst en winter (35), allebei (15) of niets (15); budget 60, 80, 100 of maakt niet uit.
- **Buiten het seizoen:** alleen bij precies één gekozen groep. Het veld `seizoen` van het parfum noemt geen enkel seizoen uit die groep. Strenger, "leunt naar het andere seizoen": het noemt er meer uit de andere groep (herfst, lente en winter bij een vraag om de zomer).
- **Goed om te weten tegen een antwoord:** de uitslag toont de zin van de engine, en anders die uit het geurverhaal (`uitslag.js`: `eerste.goedOmTeWeten || verhaal.g`). Van de engine gaan de zinnen over sterkte (een stap naast de keuze) en seizoen (past niet) tegen een antwoord in. Van de verhaalzinnen heb ik met de hand gelezen waar ze tegen ingaan (`data/weten-tegen.json`; na de taalslag van ronde 2 opnieuw gelezen: 105 zinnen, 64 met een label, de meting bleef gelijk): bijvoorbeeld "Hij is sterk" tegen subtiel, "op een zomerdag kun je beter iets lichters kiezen" tegen lente en zomer, "op kantoor al snel te veel" tegen kantoor.
- Tom mat 13 procent buiten het seizoen. In deze steekproef was het 17,2 procent; het verschil komt van de verdeling van de antwoorden.

## Voor en na

| | Voor | Na |
|---|---|---|
| Eerste keuze buiten het seizoen | 17,2% | 0,0% |
| Eerste keuze leunt naar het andere seizoen | 25,6% | 1,7% |
| Andere keuzes buiten het seizoen | 23,5% | 9,3% |
| Andere keuzes leunen naar het andere seizoen | 28,4% | 11,3% |
| Eerste keuze met een "Goed om te weten" tegen een antwoord | 33,3% (1256 engine, 76 verhaal) | 0,0% |
| Waarvan over sterkte / seizoen / moment | 916 / 404 / 12 | 0 / 0 / 0 |
| Eerste keuze twee stappen naast de gekozen sterkte (zonder zin) | 4,4% | 0,0% |
| Verschillende parfums als eerste keuze | 199 | 198 |
| Aandeel van de vijf vaakste eerste keuzes | 12,1% | 13,9% |
| Met bekende geur: gemiddelde gelijkenis van de eerste keuze | 0,706 | 0,628 |
| Met bekende geur: eerste keuze verwant of sterk verwant | 80,2% | 69,8% |
| Buiten budget of verkeerd geslacht | 0 | 0 |
| Andere eerste keuze dan voorheen | | 36,3% |
| Eerste keuze naar voren gehaald | | 11,5% (gemiddeld 1,1 punt lager; 93 keer meer dan 2 punten) |

## Wat ik veranderde

1. **Seizoen weegt 3 in plaats van 1, en glijdend.** Bij één gekozen groep telt het aandeel van de seizoenen van het parfum in die groep: lente en zomer bij een zomervraag 1, herfst en lente 0,5, herfst en winter 0. Wie beide groepen kiest, wil het hele jaar: dan 1 als er een past. Een seizoen dat maar half past is geen reden meer in de uitslag ("op zijn best als het buiten warm is" zou dan te veel beloven).
2. **Gelijkenis weegt 6 in plaats van 5,** zodat de bekende geur ongeveer hetzelfde aandeel in het totaal houdt (6 van 15 tegen 5 van 12).
3. **De eerste keuze botst niet met een antwoord.** Zwaar botsen: het seizoen past helemaal niet, de sterkte zit twee stappen naast de wens, of het eigen geurverhaal gaat tegen een antwoord in. Dan wordt de hoogste zonder botsing de eerste keuze als die hooguit 3 punten lager staat; lukt dat niet, de hoogste zonder zware botsing (in 93 van de 4000 zoekopdrachten lag die meer dan 2 punten lager, meestal als de bekende geur zelf tegen een ander antwoord ingaat, bijvoorbeeld Sauvage kennen en subtiel kiezen). Licht botsen, de sterkte een stap ernaast: alleen ruilen met een parfum zonder botsing en evenveel punten.
4. **Een stap naast de sterkte is geen tegenspraak.** Blijft de eerste keuze een stap naast de gekozen sterkte (die telt half, zoals op "Hoe het werkt" staat), dan krijgt hij een spuittip in plaats van "Deze is wat steviger dan je vroeg": "Eén keer spuiten is genoeg: deze heeft niet veel nodig." of "Spuit gerust wat royaler, dan komt hij beter uit." De informatie blijft, de tegenspraak niet. Bij de andere items in `top` blijft de gewone zin.
5. **Andere keuzes** die zwaar botsen komen pas aan bod als het zonder hen niet lukt om er twee te vinden.

## Bijwerkingen en afwegingen

- **De bekende geur verliest wat terrein** (gemiddelde gelijkenis 0,706 naar 0,628). Dat komt vooral door regel 3, niet door het gewicht: met seizoen op 1 en een vergelijkbare keuzeregel was het ook 0,628, met alleen seizoen 3 en zonder keuzeregel 0,655 (beide 2000 zoekopdrachten). Het is de prijs van nooit tegen een antwoord ingaan: wie Sauvage noemt maar subtiel kiest, krijgt nu iets subtiels dat minder op Sauvage lijkt. De tip boven budget en "Lijkt meer op ..." bij de andere keuzes wijzen nog steeds naar wat er het dichtst bij zit, en de eerste reden zegt dat eerlijk ("Er zijn geuren die meer op ... lijken").
- **Spreiding blijft gelijk:** 198 in plaats van 199 verschillende eerste keuzes. De vijf vaakste nemen iets meer in (13,9 tegen 12,1 procent). CK One is de vaakste (unisex, dus in elke pool, en goedkoop).
- **Budget en voor wie** zijn harde grenzen en blijven dat (0 fouten voor en na).
- Getoetste varianten (2000 zoekopdrachten, met keuzeregel): gelijkenis 5 gaf 0,582 tot 0,611; gelijkenis 7 gaf 0,648 maar meer andere keuzes buiten het seizoen (18 procent); seizoen 2 liet de andere keuzes vaker buiten het seizoen (21 procent); ruilen bij een lichte botsing tot 1 punt lager kostte nog eens 0,02 gelijkenis zonder winst voor de bezoeker.

## Gouden tests

- `tests/engine-v2.test.js`, "gelijkenis is glijdend": gewicht 5 wordt 6 (bewuste keuze, zie hierboven).
- `data/uitleg.json` opnieuw gemaakt met `node tools/maak-uitleg.js` (gewichten en het voorbeeld op "Hoe het werkt": 4,6 van 5 wordt 5,5 van 6).
- Toms geval (tip boven budget Prada L'Homme Intense) en de andere tests bleven ongewijzigd groen.
- Nieuw: `tests/engine-seizoen.test.js` (seizoenscore, eerste keuze zonder botsing, spuittip, `weten-tegen.json` in de pas met de verhalen, andere keuzes).
- `prototypes/voorbeeld/` heb ik niet opnieuw gemaakt (`node tools/maak-voorbeelden.js`): dat zijn prototypes, en een tweede sessie verandert tegelijk de teksten in de engine. Na het samenvoegen één keer draaien.

## Na E7 (vaste lijst bij bijna niets ingevuld)

Dezelfde 4000 zoekopdrachten: 27 (0,7 procent) gebruiken de vaste lijst; in de steekproef vult vrijwel iedereen wel iets in. Verder gelijk aan E5: eerste keuze buiten het seizoen 0,0 procent (leunt 1,8), andere keuzes buiten 9,3 procent, "Goed om te weten" tegen een antwoord 0,0 procent, 198 verschillende eerste keuzes, 0 fouten in budget of voor wie, unisex in de eerste drie 13,7 procent. Wizard-check (10 zoekopdrachten, telefoon en desktop): 20 controles, 0 fouten.
