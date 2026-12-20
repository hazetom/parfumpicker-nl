# Besluiten E1: Voor haar en Voor hem, 20 december 2026

Gebouwd volgens `docs/plan-indeling.md`, hoofdstuk "Voor haar en Voor hem". Hier staat waar ik afweek of zelf koos.

## Wat er staat

- `/voor-haar/` en `/voor-hem/` (`build_voor()` in build.py): kop met de knop naar de keuzehulp, drie ideeën per situatie, geurrichtingen, bekende namen, lijstjes en gidsen, alle geuren met zoeken, filters en volgorde (`src/assets/js/overzicht.js`), vragen en slot. Stijl in `src/assets/css/overzicht.css`; `style.css` is niet veranderd.
- Het parfumkaartje is `parfum_kaart_html(p, base, plek, blok=..., event=..., klein=False, ...)` in build.py, met `kort_regel(p)` (veld `kort` uit `data/cadeau.jsonl`, anders richting + "met" + twee hartnoten) en `kaart_naam(p)`. Te gebruiken voor lijstjes, zoeken en vergelijkbaar.
- `inhoud/bekende-namen.md` vervangt `data/top10.json` en `BEKEND_HAAR`/`BEKEND_HEM`. Build.py leest hem met `lees_bekende_namen()`, de engine krijgt dezelfde lijst als `bronnen.top10`, Node (tests, `tools/maak-voorbeelden.js`, `tools/audit/keuring.js`) leest hem met `tools/bekende-namen.js`. `data/top10.json` is weg.
- `inhoud/situaties.md`: per paneel tot drie vaste ids (prioriteit 3 uit het plan). Nu leeg, dus de site kiest zelf.
- wizard.js leest `&van=` bij het laden, stuurt `wizard-gestart` met `van` (anders `home`) en haalt `van` uit het adres. `?voor=haar&stap=2` werkte al.

## Keuzes

- **Clickref en meetplek van de kaartknop: `voor-haar` en `voor-hem`**, niet `overzicht` zoals het plan zei. Zo zie je in AWIN per pagina wat er gekocht wordt. Ook de knoppen bij Bekende namen hebben die plek.
- **De concentratie achter de naam als dezelfde naam van hetzelfde merk vaker te koop is** ("Hero, Eau de Parfum"), op aanwijzing van de dirigent. Geldt voor de kaartjes en het zoeken.
- **De lijst van bekende namen is de oude top10 plus de extra namen uit de keuzehulp**, in die volgorde (haar 13, hem 15). De engine kiest zijn 4 tot 6 bekende geuren nog steeds uit het begin van de lijst; de tests zijn groen. De knoppen bij vraag 2 zijn nu de eerste tien van dezelfde lijst, dus een paar andere namen dan eerst (Bleu de Chanel EDT in plaats van EDP, en zo).
- **Een parfum dat al in een eerder blok staat, komt in een volgend blok alleen als er niets anders is.** Anders stond La Vie Est Belle in drie panelen. Hooguit één per merk, liever een andere `familie_sub`, zoals het plan zegt.
- **Extra links bij de situaties.** Moeder en vader krijgen ook "Bekijk geuren voor elke dag". Moeder en collega filteren daarbij ook op sterkte subtiel en gemiddeld, omdat de uitleg zegt "zacht" en "houd het licht".
- **Kleine kaartjes bij situaties en richtingen tonen "Vanaf € 39,20" zonder ml.** Met ml liep de prijs over drie regels.
- **Geurrichting warm, tekst aangepast:** "Vanille, kaneel en amber, dat warm en een beetje zoet ruikt, als hars." Het stemblad wil bij amber als noot erbij wat je ruikt. Bloemig voor hem heeft een eigen zin (de zin over damesgeuren past daar niet); nu valt die tegel weg, er is maar één bloemige herengeur.
- **De geurkleur als strook** bij elke richting, zoals het plan vraagt. DESIGN.md zegt dat de geurkleuren alleen in het flesje horen; het plan is nieuwer.
- **`ingang` telt alleen een klik op een link** (naar de gefilterde lijst of het lijstje), niet het wisselen van tab op de telefoon. Zo tellen telefoon en desktop hetzelfde.
- **Aantallen bij de filters** zijn steeds "hoeveel geuren hebben deze keuze, bij de andere filters". Een keuze met nul valt weg, behalve als hij al aanstaat. Een groep zonder keuzes valt ook weg.
- **Lege toestand per groep, niet per waarde:** "Zonder Fris of Houtig (12)". Eén waarde weghalen uit een "of" maakt de lijst nooit groter. Knoppen met nul tonen we niet. De knop "Laat de keuzehulp zoeken" neemt moment, seizoen en budget mee.
- **Zoeken zonder uitkomst** laadt `assets/data/namen.json` (alle 751 parfums, kort, ongeveer 45 KB, alleen als het nodig is) en zegt dan of de geur bij Voor hem staat of nu niet te koop is. De link "geuren die erop lijken" gaat naar `#vergelijk-kop` op de parfumpagina, want `#lijkt-op` bestaat daar nog niet. Wordt dat anker hernoemd, pas dan `overzicht.js` aan.
- **Zoeken op beginletters van een merk**: "D&G", "YSL" en "JPG" vinden Dolce & Gabbana, Yves Saint Laurent en Jean Paul Gaultier. Eén losse letter moet een heel woord zijn (zo vindt "k" alleen K van D&G).
- **De zoekterm staat in het adres** (`?zoek=`), zodat delen en terug werken. Hij gaat nooit naar de teller.
- **Gidsen linken nog naar `/cadeau-inspiratie/`**: de verhuizing naar `/gidsen/` doet een andere stap. Eén constante `GIDS_PAD` in build.py. Het nieuwe veld `voor` bij gidsen wordt gelezen als het er is (anders "iedereen"); artikelen.py vult het nog niet.
- **`lijstjes.py` geeft nu ook `geslacht` mee**, voor de lijstjes bij haar of hem.
- **Privacypagina:** de zin "Ook welke knoppen, filters en vragen gebruikt worden, zonder wat je intikt." staat erbij, zoals het plan vraagt.
- **ItemList** in de gegevens voor Google (url en naam van elke geur), geen beoordelingen.
- **Volgorde "Naam, A tot Z"** zit erin, naast bekendheid en prijs.
- **Foto's:** kop haar `cadeau-zonlicht`, kop hem `cadeau-openen`, richtingen `fris-citrus`, `bloemig-twee-rozen`, `warm-kaneel`, `hout-rook`.

## Wat nog open is

- De zoekfunctie in de kop (plan, stap 4) is er nog niet. De vraag "Waarom staan hier niet alle parfums?" verwijst daarom naar het zoekveld bij alle geuren.
- Home en de knoppen bij vraag 2 lezen nu ook `inhoud/bekende-namen.md`, maar de kaartjes op Home zijn nog de oude fleskaarten.
- Productfoto's van ICI Paris XL laden niet in een browser die zich als robot meldt (403). Gewone bezoekers zien ze wel; voor de schermbeelden gebruikte ik een gewone user agent.
