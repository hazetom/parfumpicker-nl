# A/B-tests

Met een A/B-test laat je de helft van de bezoekers een andere versie van iets zien, en kijk je in Umami welke versie vaker tot een klik leidt. De machine is gebouwd, **alles staat uit**. Zolang geen enkele test aan staat, komt er niets van A/B in de pagina's: geen script, geen attribuut.

## De regel voor Iris

Iris zet een test alleen aan als die binnen haar mandaat past: een proef met tekst, volgorde of opmaak van wat zij zelf mag beslissen. Raakt de proef iets uit hoofdstuk 3 van haar werkwijze (geld, accounts, merk, de vaste teksten, juridisch, mensen benaderen, privacy van bezoekers, eerlijkheid), dan vraagt ze het eerst aan Tom. Een paar voorbeelden daarvan:

- Nooit twee versies van een **vaste tekst** (`docs/vaste-teksten.md`) tegen elkaar zetten.
- Nooit een proef die de **volgorde van de adviezen** laat afhangen van wat ons het meest oplevert. De volgorde blijft eerlijk (`CLAUDE.md`: vergoeding bepaalt nooit de rangorde).
- Nooit een proef waarbij de ene variant minder eerlijk is over prijs, voorraad of wat we weten.
- Nooit iets meten of bewaren dat naar een persoon wijst. De machine bewaart alleen de letter van de variant (a, b) in de browser van de bezoeker.

## Zo maak je een test

1. Open `data/tests.json` en zet er een blok bij:

   ```json
   {
     "naam": "voorbeeld-knoptekst",
     "omschrijving": "Krijgt de knop Start de keuzehulp op Home meer klikken met een andere tekst?",
     "varianten": ["a", "b"],
     "aan": false
   }
   ```

   - `naam`: kleine letters, cijfers en streepjes, hooguit 30 tekens, begint met een letter. Dit wordt de naam in Umami.
   - `omschrijving`: wat je wilt weten, in een zin. Verplicht: over een maand weet je dit anders niet meer.
   - `varianten`: twee tot vijf korte namen. **De eerste is de huidige situatie** (`a`). Ziet iemands browser niets te bewaren, dan krijgt die bezoeker altijd de eerste variant.
   - `gewichten` (optioneel): bijvoorbeeld `[1, 3]` voor 25 procent b en 75 procent a. Zonder is de verdeling gelijk.
   - `aan`: `false` tot je klaar bent.

   `python build.py` stopt met een duidelijke melding als een naam, de varianten of de schakelaar niet kloppen.

2. Laat de pagina op de variant reageren. De variant staat op het `html`-element als `data-ab-<naam>="<variant>"`, nog voor er iets getekend wordt. Variant `a` is de pagina zoals hij nu is, schrijf er dus niets voor.

   In CSS (liefst in de CSS van de pagina, bijvoorbeeld `home.css`):

   ```css
   html[data-ab-voorbeeld-knoptekst="b"] .kop-knop { background: var(--gold); }
   ```

   Wil je een andere tekst, zet dan beide teksten in de HTML en verberg de ene met CSS (`html[data-ab-...="b"] .tekst-a { display: none; }`). Verwissel nooit teksten met JavaScript nadat de pagina getekend is: dan verspringt hij.

   In JavaScript (als CSS niet genoeg is): `document.documentElement.dataset.abVoorbeeldKnoptekst` of `window.PPAB['voorbeeld-knoptekst']`. Doe daar niets mee dat de pagina na het laden laat verspringen.

3. Controleer in een browser op 390 en 1280 pixels, met en zonder `prefers-reduced-motion`, dat beide varianten goed staan en niets verspringt. Zet de test lokaal aan, bouw, en kijk. Je kunt een variant afdwingen door in de console `localStorage.setItem('pp-ab-voorbeeld-knoptekst', 'b')` te doen en te verversen.

## Zo zet je hem aan

1. Zet `"aan": true` en draai de controles (`python build.py`, `check_html`, `check_links`, `check_stem`, `check_paden`, `npm test`, en bij een proef op de zoekfunctie of keuzehulp ook de audits in `tools/audit/`).
2. Zet het naar `main` zoals elke wijziging, met een regel in `docs/wijzigingen.md`: welke test, sinds wanneer, wat je wilt weten en na hoeveel bezoeken je kijkt.
3. De privacypagina krijgt er vanzelf een zin bij zolang een test aan staat (de browser onthoudt de variant; geen cookie).

Wat er dan in de pagina's staat: één klein script in de `<head>`, vóór de CSS, dat de variant kiest en bewaart in `localStorage` onder `pp-ab-<naam>`. Daarna weet de bezoeker bij elk volgend bezoek weer dezelfde variant. Er gaat niets naar een server en er komt geen cookie.

## Zo lees je het uit in Umami

Umami ziet de variant op twee manieren (`docs/metingen.md`):

- **`ab-weergave`** met de eigenschappen `test` en `variant`: één keer per test per paginabezoek. Dat is je noemer: hoeveel bezoeken kreeg elke variant.
- **Elk ander event** (een klik op een koopknop, een gekozen zoekresultaat, een gestarte keuzehulp) krijgt de eigenschap **`ab-<naam>`** met de variant. In Umami: Events, kies het event, kijk onder Eigenschappen naar `ab-<naam>`. Daar staat per variant hoeveel keer het event gebeurde.

Deel de klikken van een variant door het aantal `ab-weergave` van diezelfde variant. Wacht tot er per variant minstens een paar honderd bezoeken zijn voor je een conclusie trekt, en laat de test minstens een volle week lopen (weekend en doordeweeks gedragen bezoekers zich anders). Is het verschil klein, dan is het geen verschil.

De pageview zelf krijgt geen variant mee: de teller start vanzelf en laten we ongemoeid. Wil je pageviews per variant zien, tel dan `ab-weergave`.

## Zo ruim je op

1. Kies de winnaar (of laat het bij `a`).
2. Haal de CSS of JavaScript voor de verliezer weg, en zet de winnende versie vast in de gewone code of CSS (zonder `data-ab-...`).
3. Zet in `data/tests.json` `"aan": false`, of haal het blok weg. Bij de volgende build verdwijnen script en attribuut uit de pagina's. Staat geen enkele test meer aan, dan is de pagina weer precies zoals voor de proef.
4. Schrijf in `docs/wijzigingen.md` wat de uitkomst was en wat je ervan geleerd hebt.

Bij bezoekers die de test eerder zagen blijft een waarde `pp-ab-<naam>` in hun browser staan. Die doet niets meer en verdwijnt als zij hun browsergegevens wissen.

## Waar het in de code zit

| Wat | Waar |
| --- | --- |
| De tests en de schakelaar | `data/tests.json` |
| Controle op het bestand, het script in de kop | `build.py`: `_lees_tests()`, `ab_kop_html()`, in `base_page()` vóór de CSS |
| Het script zelf | `src/ab/kop.js` (staat niet in `dist/assets`, alleen inline als een test aan staat) |
| De variant naar Umami | `src/assets/js/meet.js`: `event()` en `start()` |
| Tests | `tests/ab.test.js` (onder andere: een test die uit staat laat niets achter in de HTML) |
