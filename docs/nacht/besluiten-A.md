# Besluiten bouwer A (nacht 19 op 20 december 2026)

Keuzes die ik zonder Tom maakte, met één regel waarom.

## A1 Gestructureerde gegevens

- **Product met meerdere maten:** een `AggregateOffer` (lowPrice, highPrice, offerCount) met daarin per maat een eigen `Offer`. Google leest zowel een los Offer als een AggregateOffer; deze vorm laat de laagste prijs zien en blijft toch kloppen per maat. Eén maat: een los `Offer`.
- **gtin13:** per maat de EAN van die maat (elke maat heeft een eigen EAN, dus bij meer maten staat gtin13 op het Offer, niet op het Product). Bij één maat staat hij op het Product. Alleen met een kloppend controlecijfer.
- **EAN zonder voorloopnul:** 22 EAN's uit de feed hadden elf of twaalf cijfers (de voorloopnul was weg). Ik vul aan tot dertien en neem hem alleen over als het controlecijfer dan klopt; dat gold voor alle 22.
- **Product-naam:** merk, naam en concentratie ("Dior Sauvage EDT"), want alleen "Sauvage" is niet uniek (EDT, EDP, Elixir).
- **image bij Product:** de productfoto van de winkel (staat al op de pagina). Geen foto: geen `image`.
- **Pagina's met aanbod maar zonder verhaal** (noindex) krijgen ook een Product; het blok hangt aan het aanbod, niet aan het verhaal.
- **BreadcrumbList parfum:** Home, Voor haar of Voor hem, het parfum. Unisex en parfums zonder aanbod: Home, het parfum (er is geen overzichtspagina waar ze in staan). Niet op `/uitslag/`, `/404.html` en de doorverwijzingen: die zijn noindex.
- **Lijstjes:** ItemList staat op de lijstjespagina zelf, niet op het overzicht.
- **Article:** `dateModified` is gelijk aan `datePublished` (we houden geen wijzigingsdatum bij). Auteur en uitgever zijn Organization ParfumPicker; het logo is `apple-touch-icon.png` (180 px, PNG).
- **lastmod in sitemap.xml:** gidsen de `datum` uit het bestand; alles wat van prijzen afhangt (Home, parfums, lijstjes, Voor haar, Voor hem) de datum van de feed (`bijgewerkt` in aanbod.json); tekstpagina's een vaste datum in `TEKSTPAGINA_GEWIJZIGD` in build.py. De bouwdatum zou elke dag alles als nieuw melden, en Google leert dan dat de datum niets zegt.

## A2 Titels van parfumpagina's

- **Geen achtervoegsel "| ParfumPicker.nl"** op parfumpagina's, ook niet als de titel kort genoeg is: het voorbeeld van Tom heeft het niet en Google kent de sitenaam uit de WebSite-gegevens.
- **Volgorde van inkorten:** "geur, noten en prijs", dan "noten en prijs", dan "prijs"; zonder prijs "geur en noten", dan "geur"; dan alleen merk, naam en concentratie; dan zonder concentratie.
- **Concentratie als afkorting:** "Eau de Parfum" wordt EDP en "Eau de Toilette" EDT. Staat de concentratie al in de naam (Dior Homme Parfum, Y Eau de Parfum Intense), dan komt ze niet dubbel. Staat het merk al in de naam (Dior Homme van Dior), dan komt het merk niet dubbel.
- `og:title` volgt vanzelf de `<title>` (zelfde waarde in `base_page`).

## A3 Vaste spaties

- **Eén nabewerking in `write_page()`** (`vaste_spaties()` in build.py) voor `€ ` plus cijfer en voor `'s`, `’s`, `&#x27;s` plus avonds, ochtends, middags, nachts, winters, zomers en morgens. Zo gaat het ook goed in tekst uit data en inhoud. `euro()` geeft zelf al de vaste spatie.
- **Gedeelde JS-helper `src/assets/js/tekst.js`** (`PPTekst.vast`, `euro`, `euroHeel`), geladen op Home en de uitslag. `uitslag.js` haalt alle tekst door `esc()`, dus ook de geurverhalen uit `verhalen.json` en de tekst uit `explain()`. De bestanden `verhalen.json` en `bronnen.js` zelf laat ik ongemoeid.
- **Bij een bezit blijft de spatie gewoon** ("Rob's avonds" bestaat niet, maar het patroon vereist dat er geen letter voor de apostrof staat) en bij een langer woord ("'s avondsdienst").
- **Controle:** `check_html.py` faalt nu op een gewone spatie na het euroteken en in 's avonds. Test: `tests/tekst.test.js`.
- `ASSET_VERSION` is opgehoogd (JS gewijzigd).

## A4 Meten en winkellinks

- **AWIN-parameter:** `clickref` (kleine letters, achter aan de link: `&clickref=uitslag-1`). Bronnen en regels staan in `docs/metingen.md`. AWIN beschrijft hem niet apart voor `pclick.php`-links; dit is wel de gewone manier voor productlinks, en na de eerste klikken is het in het AWIN-rapport Click References te controleren.
- **Alleen twee plekken:** `uitslag-1` en `parfum`. Er zijn maar twee soorten winkellinks (koopknop op de uitslag en op een parfumpagina). Andere keuzes, tip, lijstje, gids en vergelijkbaar wijzen naar onze eigen parfumpagina, niet naar de winkel; die klikken tellen we als event. Ik heb geen `?via=` aan interne links gehangen, om adressen schoon te houden en omdat de paginaweergave in Umami al zegt waar iemand vandaan kwam.
- **Eigenschap `plek` van het event `koopknop`** hernoemd naar dezelfde waarden als de clickref (`uitslag-1`, `parfum`), zodat Umami en AWIN dezelfde woorden gebruiken. De oude waarden (`eerste`, `parfumpagina`) bestonden pas sinds 19 december.
- **Events als `data-umami-event` waar het een link in de HTML is** (werkt ook voor wat de uitslag later tekent, want Umami luistert op het hele document), en `PPMeet.event()` waar de code beslist (wizard, video, kopiëren). Eén gedeelde helper `meet.js`, met een test.
- **`wizard-gestart`** bij het eerste antwoord, niet bij het openen van de pagina of een gedeelde link met antwoorden: we willen mensen tellen die echt beginnen. **`wizard-verder`** heeft `vraag` = het nummer van de net beantwoorde vraag (1 tot 6) en telt alleen als de bezoeker zelf doorgaat.
- **`video-afgespeeld`** telt ook de video die vanzelf begint (stil, als hij in beeld is), met de eigenschap `start` = `vanzelf` of `zelf`, zodat echte kijkers te onderscheiden zijn.
- **Controle:** `check_html.py` faalt op een AWIN-link zonder precies één geldige clickref.
- **Privacypagina:** tekst bijgewerkt (telt kliks, niets over jou; de winkellink noemt alleen de plek), datum 20 december. De datum in `TEKSTPAGINA_GEWIJZIGD` voor `/privacy/` klopt daarmee.

## A5 Opruimen

- **`beschrijving` uit `bronnen.js`:** weg (`BRON_WEG_PARFUM` in build.py). Gecontroleerd: engine.js en alle andere JS in `src/` lezen het niet. Het bestand is 88 kB kleiner (624 kB naar 536 kB). `lijstjes.py` en `build.py` lezen `beschrijving` nog wel uit `parfums.jsonl`, als terugval voor een lijstje zonder verhaal.
- **v1 uit `engine.js`:** weg zijn `genderPool`, `autocompletePool`, `matchesQuery`, `findMatches`, `exactMatch` en `findRef`. De echte v1-rekenfuncties (`scoreItem` en dergelijke) waren al eerder verwijderd. Gebleven: `normalize` (de wizard zoekt ermee) en alles van v2. Per functie gezocht in `src/`, `tools/`, `tests/`, `scripts/` en `build.py`: alleen `tests/engine.test.js` riep ze aan.
- **Tests:** in `tests/engine.test.js` zijn de tests van de zes functies weg (findMatches twee keer, genderPool en autocompletePool, findRef, exactMatch). Voor `normalize` staan nu de zoektermen uit die tests als losse controle erbij (Hermès, n°5, J'adore, enzovoort). Alle v2- en ronde 3-tests blijven.
- **Tools:** geen enkele tool gebruikte v1; alleen v2 (`explain`, `maakIndex`, `maakProfiel`, `ruweGelijkenis`, `gelijkenisScore`, `niveauVoorScore`, `basisNaam`, `RUW_BOVEN`).
- **`docs/engine-contract.md`** noemde die functies nog als "blijven"; die regel is bijgewerkt. `CLAUDE.md` zegt nog dat de v1-functies moeten weggaan; dat is niet aangeraakt (niet van mij).
