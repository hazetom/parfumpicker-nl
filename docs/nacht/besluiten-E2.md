# Besluiten bouwer E2 (zoekveld op elke pagina, nacht van 20 december 2026)

Keuzes die ik zonder Tom maakte, met één regel waarom. Gebouwd op de branch `nacht-zoek`.

## Wat er is

- `src/assets/js/zoek.js`: de logica (geen DOM, getest in Node, `tests/zoek.test.js`). `src/assets/js/zoekveld.js`: de bediening. `src/assets/css/zoek.css`: alle nieuwe stijl (style.css is niet aangeraakt).
- `build.py` schrijft `assets/data/zoek.json` (751 parfums, 9 gidsen en lijstjes, 102 KB, 35 KB ingepakt) en zet het veld in de kop, in het menuscherm en op de 404.
- Meten: `zoek-gekozen` met `soort`, in `docs/metingen.md`.

## Keuzes

- **Het menu blijft vanaf 1000 px staan, niet vanaf 900 zoals in het plan.** Het menu met de knop past vanaf 1000 px; tussen 900 en 999 staat al "Menu", en daar is de loep het telefoonkopje (loep naast Menu, opent het menuscherm met de cursor in het veld). Tussen 1000 en 1279 schuift het veld over het menu. Vanaf 1280 staat het open (220 px). Gemeten op 1000, 1100, 1279, 1280 en 1440: het menu staat overal op één regel en er is geen horizontale scroll. Tussen 1000 en 1119 is de ruimte tussen de menulinks iets kleiner gemaakt, anders paste het menu er precies niet naast de loep.
- **Het veld op 1280 en breder is 15 px met een muis, 16 px met een aanraakscherm.** Anders past "Zoek op naam of merk" niet in 220 px. Op een aanraakscherm blijft het 16 px, omdat iOS anders inzoomt bij het typen.
- **Eén zoeklogica voor de hele site, de keuzehulp (vraag 2) is niet omgebouwd.** De wizard heeft zijn eigen zoekfunctie op de bronnen van de engine en laadt engine.js; dat bestand wil ik niet op elke pagina laden. `normaliseer()` in zoek.js doet hetzelfde als `normalize()` in engine.js (een test vergelijkt de twee), met "&" er ook uit. De wizard zoekt ruimer (ook midden in een woord); dat laat ik zo, want het veld in de kop volgt de regel uit het plan (elk woord is het begin van een woord). Omzetten kan later door `PPZoek.zoek()` in wizard.js te gebruiken.
- **"terre dhermes":** een apostrof of koppelteken wordt in de zoekterm én in de naam op twee manieren gelezen: als spatie ("terre d hermes") en als niets ("terre dhermes"). Een woord van de term mag aan een van beide kanten het begin van een woord zijn. Zo vinden "d'hermes", "d hermes" en "dhermes" allemaal Terre d'Hermès.
- **Volgorde:** naam begint met de term, dan merk (of merk plus naam) begint ermee, dan de rest. Binnen een groep staat wat te koop is eerst, dan de kortste naam (Sauvage voor Sauvage Elixir), dan alfabet.
- **Een term van één teken geeft niets.** "d" zou de halve lijst zijn. Gevolg: een parfum met een naam van één letter (Dolce & Gabbana K) vind je met "dolce k", niet met "k".
- **Merkregel ("Alle geuren van Dior" met het aantal):** Voor haar en Voor hem hebben nog geen merkfilter (`?merk=dior`). In plaats van naar de eerste parfumpagina te linken, klapt de regel in het veld zelf alle geuren van het merk uit (te koop eerst, hooguit 40). Dat blijft waar, het kost geen nieuwe pagina. Komt er een filter, dan zet je in build.py een `"m": {"Dior": "voor-haar/?merk=dior"}` in zoek.json (zie `write_zoek_json` in build.py en `bouwIndex` in zoek.js); de regel wordt dan vanzelf een gewone link. De regel komt alleen als het merk meer geuren heeft dan er al in de lijst staan. De plan-tekst "voor haar ({8}) en voor hem ({6})" kan pas met het filter.
- **Ik toon hooguit één merk** (bij "armani" zijn het twee merken met dezelfde naam; die staan dan in de parfumlijst).
- **Bedoel je:** alleen als er niets gevonden is, alleen voor merken, hooguit twee letters verschil (Levenshtein, dus "chanle" is 2) en alleen voor termen van vier letters of meer. Klikken zet het merk in het veld.
- **Foto's in de lijst:** de productfoto van de winkel in 40 x 50 px op een zandvlak, met `loading="lazy"` en `referrerpolicy="no-referrer"` (zoals elders). De winkel levert alleen de grote foto (954 x 1192); een ander formaat kan ik niet vragen, want het adres is ondertekend. Er worden hooguit zes tegelijk geladen. Zonder foto of bij een fout staat het flesje uit de sprite erin.
- **Prijs in de lijst: altijd "vanaf € ..."**, zoals in het plan, ook bij een parfum met één maat. De Voor haar-kaartjes zeggen alleen "vanaf" bij meer maten; dat zit nu net anders.
- **Enter zonder gekozen regel** gaat naar de eerste regel, net als bij vraag 2 in de keuzehulp. Esc sluit de lijst, de tweede Esc wist het veld, de derde sluit het veld (loep op 1000 tot 1279) of het menuscherm.
- **Telefoon:** de lijst staat in het menuscherm gewoon tussen de rest (geen zwevend vlak), zodat het scherm zelf scrolt en het toetsenbord er niet voor zit. De 404 doet hetzelfde en laat de foto op de telefoon weg (plan).
- **404:** de tekst bovenaan is die uit het plan ("Zoek hieronder verder, of begin bij de keuzehulp"). Komt het adres onder `/parfums/`, dan staan de woorden uit het adres in het veld en zijn de resultaten open. Daar zoekt het zachter: wat de meeste woorden van het adres haalt wint, want "edp" komt zelden in een naam voor. De lijst op de 404 is hoogstens 340 px hoog, zodat de drie knoppen eronder in beeld blijven.
- **Gidsen en lijstjes** komen uit `artikelen.ARTIKELEN` en `lijstjes.LIJSTJES`, op titel. Het adres van gidsen staat nu nog als `cadeau-inspiratie/` (constante `GIDS_PAD` in build.py); gaat de verhuizing naar `/gidsen/` door, pas die ene regel aan.
- **Adressen in zoek.json** staan zonder beginstreep; `data-wortel` op het veld zet de weg naar de root ervoor. De site gebruikt overal relatieve links, dus dat klopt op elke diepte en op de 404.
- **JavaScript uit:** een regel in de kop zet de klasse `js` op de html; zonder die klasse zijn veld en loep verborgen.
- **`meet.js`** wordt nu op elke pagina geladen (kleine bestanden, defer), omdat het zoekveld op elke pagina meet.
- **De uitleg van de plantekst "Zoeken" in Umami:** het plan noemt een event `zoeken` met plek en soort; de opdracht vroeg `zoek-gekozen` met alleen `soort`. Ik heb `zoek-gekozen` gebouwd. Een event voor "niets gevonden" bestaat niet (we zouden dan iets over de term bijhouden).

## Niet gedaan

- De privacypagina noemt het meten van het zoeken niet apart (plan: "welke knoppen, filters en vragen gebruikt worden, zonder wat je intikt"). Dat hoort bij de metingen als geheel.
- Het merkfilter op Voor haar en Voor hem (zie boven).
- De keuzehulp gebruikt `zoek.js` niet (zie boven).
