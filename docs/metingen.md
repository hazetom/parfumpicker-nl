# Metingen en winkellinks

Wat we meten, waar het afgaat en hoe de winkellinks de plek meekrijgen. Anoniem: geen cookies, geen persoonsgegevens, geen IP-adressen. De privacypagina (`build_privacy()` in build.py) zegt hetzelfde.

De teller is Umami (`data/teller.json`). Staat `website_id` daar leeg, dan staat er niets op de pagina's en doet elke meting niets. Een event telt alleen als `window.umami` bestaat; een fout in de teller breekt nooit iets.

Namen: kleine letters met streepjes. Eigenschappen zijn korte woorden of getallen, nooit vrije tekst.

## Events

| Event | Eigenschappen | Gaat af wanneer | Waar in de code |
| --- | --- | --- | --- |
| `uitslag` | `voor` (haar, hem, zelf), `budget` (getal of `geen`) | de uitslag is getoond | `uitslag.js`, `tel()` |
| `koopknop` | `plek` (`uitslag-1` of `parfum`) | klik op de koopknop naar de winkel | `data-umami-event` in `uitslag.js` en `koopblok_html()` |
| `wizard-gestart` | geen | het eerste antwoord in de keuzehulp, hooguit één keer per paginabezoek. Een gedeelde link met antwoorden telt niet als start | `wizard.js` |
| `wizard-verder` | `vraag` (1 tot 6: de vraag die net beantwoord is) | de bezoeker gaat zelf door: Volgende, of de automatische stap na vraag 1 en vraag 4. Niet bij Terug | `wizard.js`, `meetVerder()` |
| `uitslag-andere-keuze` | geen | klik op een van de andere keuzes op de uitslag (foto, naam of Bekijk) | `uitslag.js`, `anderen()` |
| `tip-boven-budget` | geen | klik op de tip iets boven het budget | `uitslag.js`, `tip()` |
| `vergelijkbaar` | geen | klik op een vergelijkbare geur op een parfumpagina | `fles_kaart_html(event=...)` in build.py |
| `kaart-lijstje` | geen | klik op een parfumkaartje in een lijstje | `lijst_kaart_html()` in build.py |
| `kaart-gids` | geen | klik op een parfumkaartje onder "Genoemd in dit artikel" in een gids | `fles_kaart_html(event=...)` in build.py |
| `video-afgespeeld` | `start` (`vanzelf` als de video begon doordat hij in beeld kwam, `zelf` als de bezoeker op afspelen drukte) | de uitlegvideo op Home speelt, hooguit één keer per paginabezoek | `uitleg.js` |
| `link-gekopieerd` | geen | op Link kopiëren in de uitslag gedrukt | `uitslag.js`, `kopieer()` |
| `zoek-gekozen` | `soort` (`parfum`, `merk`, `gids`, `lijstje`) | klik, tik of Enter op een regel in de lijst van het zoekveld (kop, menuscherm op de telefoon, 404). `merk` is de regel "Alle geuren van Dior". Nooit de zoekterm zelf, en niet als er niets gevonden is | `zoekveld.js`, `meet()` |

Welke pagina het was, ziet Umami zelf in het adres (de gids of het lijstje, de parfumpagina). Daarom hebben de kaart-events geen eigenschap met de naam.

Opmerkingen:

- `video-afgespeeld` telt ook het vanzelf starten (zonder geluid, als de video voor de helft in beeld is). Wie echt kijkt, zie je aan `start = zelf`.
- `koopknop` had eerder `plek` = `eerste` en `parfumpagina`. Sinds 20 december zijn dat `uitslag-1` en `parfum`, gelijk aan de clickref (zie hieronder). De tellingen van 19 december staan nog onder de oude namen.
- Geteld wordt met `data-umami-event` waar het een link in de HTML is (Umami luistert zelf op het hele document, ook bij wat de uitslag later tekent) en met `PPMeet.event()` (`src/assets/js/meet.js`) waar de code beslist.

## Winkellinks: AWIN clickref

De parameter heet `clickref` (kleine letters). Een link wordt `https://www.awin1.com/pclick.php?p=...&a=...&m=...&clickref=uitslag-1`. AWIN laat je die waarde terugzien in het rapport Click References. Regels van AWIN: kleine letters en cijfers, hooguit 50 tekens, geen `#`, `+`, `"`, `;`, `&`, `|` of `'`. Alleen de eerste clickref (`clickref`, ook wel ClickRef1) is zichtbaar voor de adverteerder.

Bronnen:

- https://help.awin.com/developers/docs/click-appends-dyn-params (parameter `&clickref=`, alleen `clickref` gaat mee naar de adverteerder)
- https://success.awin.com/articles/en_US/Knowledge/What-is-click-reference-and-what-can-I-use-this-for (6 clickrefs per link, 50 tekens, toegestane tekens)
- https://success.awin.com/articles/en_US/Knowledge/What-does-an-affiliate-link-look-like (de vorm van `pclick.php` en `cread.php`)

Let op: AWIN beschrijft `clickref` nergens apart voor `pclick.php`-links (de productlinks uit de feed). Voor die links is `&clickref=` achteraan de gebruikelijke manier. Controleer na de eerste klikken in het AWIN-rapport Click References of de waarden `uitslag-1` en `parfum` binnenkomen.

| Plek | Waar |
| --- | --- |
| `uitslag-1` | de koopknop bij de eerste keuze op `/uitslag/` (ook na een andere maat kiezen) |
| `parfum` | de koopknop op een parfumpagina (ook na een andere maat kiezen) |

Dit zijn alle winkellinks die er zijn. De andere plekken waar je aan kunt denken (de andere keuzes, de tip, een lijstje, een gids, vergelijkbare geuren) wijzen naar een parfumpagina op onze eigen site, niet naar de winkel; die klikken tellen we als event hierboven. Komt er een winkellink bij, geef hem dan een eigen plek (bijvoorbeeld `uitslag-alt` of `lijstje`) via `winkel_link(url, plek)` in build.py of `PPMeet.winkelLink(url, plek)` in JavaScript.

Hoe het werkt:

- build.py: `winkel_link(url, plek)`. JavaScript: `PPMeet.winkelLink(url, plek)` in `meet.js`. Beide doen hetzelfde: plek schoonmaken (kleine letters, cijfers, streepjes, 50 tekens), een clickref die er al in staat vervangen, `&clickref=` of `?clickref=` erachter zetten.
- `scripts/check_html.py` controleert dat elke AWIN-link in `dist/` precies één geldige clickref heeft (ook de `data-url` van de maatkeuze).
- Links die de browser maakt (de uitslag) krijgen de plek in `uitslag.js`, en `maat.js` leest de maat-url uit `data-url`, die al een clickref heeft.
- In de clickref staat nooit iets over de bezoeker: geen antwoorden, geen budget, geen id.
