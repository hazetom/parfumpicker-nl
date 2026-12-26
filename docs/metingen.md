# Metingen en winkellinks

Wat we meten, waar het afgaat en hoe de winkellinks de plek meekrijgen. Anoniem: geen cookies, geen persoonsgegevens, geen IP-adressen. De privacypagina (`build_privacy()` in build.py) zegt hetzelfde.

De teller is Umami (`data/teller.json`). Staat `website_id` daar leeg, dan staat er niets op de pagina's en doet elke meting niets. Een event telt alleen als `window.umami` bestaat; een fout in de teller breekt nooit iets.

Namen: kleine letters met streepjes. Eigenschappen zijn korte woorden of getallen. Eén soort vrije tekst sinds 20 december 2026 (besluit Tom: Iris meet zoveel mogelijk, en dat staat op de privacypagina): het getypte `zoekwoord`, schoongemaakt (kleine letters, hooguit 40 tekens, niets met @, niets met 6 of meer cijfers, ook niet met spaties ertussen). Daarnaast het begin van een foutmelding bij `js-fout`, alleen uit onze eigen scripts en met mailadressen en nummers vervangen. De zoekterm van Alle geuren (`?zoek=` in het adres) haalt `ppVoorUmami` (build.py, `data-before-send`) uit de paginaweergave die Umami telt.

Wat Umami zelf telt, zonder event: paginaweergaven, bezoekers, tijd op de site, de verwijzende website (referrer) en UTM-campagne, binnenkomstpagina, land, apparaat, browser, besturingssysteem en schermgrootte.

## Events

| Event | Eigenschappen | Gaat af wanneer | Waar in de code |
| --- | --- | --- | --- |
| `uitslag` | alle antwoorden: `geur` (ids, of `weet-niet`), `richting`, `karakter`, `sterkte`, `moment`, `seizoen`, `wie`, en `eerste` (het id van de eerste keuze); lege antwoorden vallen weg. Verder: `voor` (haar, hem, zelf), `budget` (getal, `geen` bij Maakt niet uit, of `niet-gekozen` als de bezoeker nog geen budget gaf, bijvoorbeeld na Laat nu al de uitslag zien), `gedeeld` (`ja`, alleen als de link met Link kopiëren of Stuur door gedeeld was) | de uitslag is getoond | `uitslag.js`, `tel()` |
| `wizard-nu-uitslag` | `vraag` (2 tot 5: de vraag waar de bezoeker op "Laat nu al de uitslag zien" drukte) | de bezoeker slaat de rest van de vragen over en gaat meteen naar de uitslag | `wizard.js`, de knop `data-wz-nu` |
| `hielp-dit` | `antwoord` (`ja` of `nee`), `eerste` (het id van de eerste keuze) | op Ja of Niet echt gedrukt onder de uitslag, hooguit één keer per uitslag per tabblad (sessionStorage, geen cookie) | `uitslag.js`, `hielp()` |
| `gedeeld-opnieuw` | geen | op Begin opnieuw gedrukt in de regel "Iemand stuurde je deze uitslag" | `data-umami-event` in `uitslag.js`, `maakMeldingen()` |
| `koopknop` | `plek` (zie de tabel met plekken hieronder) | klik op een knop naar de winkel | `data-umami-event` in `uitslag.js`, `koopblok_html()`, `parfum_kaart_html()`, `vergelijk_kaart_html()` en `koopbalk_html()` |
| `wizard-gestart` | `van` (de plek van de knop die de keuzehulp startte, bijvoorbeeld `voor-haar`, `voor-haar-slot`, `situatie-moeder`, `voor-hem-leeg`, `parfum` vanaf een parfumpagina; `lijstje`, `lijstjes`, `gids`, `zo-werkt-het`, `over-ons`, `faq`, `privacy` en `404` vanaf de knop onderaan die pagina's; `zo-werkt-het-boven`, `over-ons-boven`, `faq-boven`, `privacy-boven`, `gidsen-boven`, `lijstjes-boven`, `gids-boven` (bij In deze gids) en `lijstje-boven` (alleen een lijstje zonder Onze keuze) vanaf de knop of link in het eerste scherm; `home` als er niets in het adres stond) | het eerste antwoord in de keuzehulp, hooguit één keer per paginabezoek. Een gedeelde link met antwoorden telt niet als start, een adres met `&van=` wel (meteen bij het laden). wizard.js haalt `van` daarna uit het adres | `wizard.js`, `gestart()` |
| `wizard-verder` | `vraag` (1 tot 6: de vraag die net beantwoord is) | de bezoeker gaat zelf door: Volgende, of de automatische stap na vraag 1 en vraag 4. Niet bij Terug | `wizard.js`, `meetVerder()` |
| `uitslag-budget` | `budget` (het bedrag, of `geen` bij Maakt niet uit) | een tik op "Wat mag het kosten?" op de uitslag; de uitslag rekent opnieuw. Het weghalen van een gekozen budget telt niet | `uitslag.js`, `kiesBudget()` |
| `uitslag-wie` | `wie` (`dames` of `heren`) | voor jezelf: een tik op "Alleen damesgeuren of herengeuren?" in de samenvatting; de uitslag rekent opnieuw. Het weghalen telt niet | `uitslag.js`, `kiesWie()` |
| `uitslag-alle-onder-budget` | geen | klik op "Bekijk alle zes" in de regel "Tot € 40 hebben we nu zes geuren voor haar" (naar Voor haar of Voor hem met het budget-filter) | `uitslag.js`, `maakMeldingen()` |
| `uitslag-andere-keuze` | geen | klik op een van de andere keuzes op de uitslag (foto, naam of Bekijk) | `uitslag.js`, `anderen()` |
| `tip-boven-budget` | geen | klik op de tip iets boven het budget | `uitslag.js`, `tip()` |
| `vergelijkbaar` | geen | klik op foto of naam van een vergelijkbare geur op een parfumpagina | `vergelijk_kaart_html()` (het gewone parfumkaartje) in build.py |
| `versie` | `van` (het id van de parfumpagina waar het blokje staat) | klik op de naam van een versie in het blokje Andere versies van deze geur op een parfumpagina | `versies_html()` in build.py |
| `kaart-lijstje` | geen | klik op foto of naam van een parfumkaartje in een lijstje, ook bij Onze keuze uit dit lijstje | `parfum_kaart_html(event="kaart-lijstje")` en `build_lijstjes()` in build.py |
| `kaart-gids` | `blok` (`boven` bij In deze gids bovenaan; anders geen) | klik op foto of naam van een parfumkaartje in een gids: bij In deze gids, onder Genoemd in deze gids of als kaartje in de tekst (`[[parfum:id]]`) | `parfum_kaart_html(event="kaart-gids")` in `build_gidsen()` en `in_deze_gids_html()` |
| `video-afgespeeld` | `start` (`vanzelf` als de video begon doordat hij in beeld kwam, `zelf` als de bezoeker op afspelen drukte) | de uitlegvideo op Home speelt, hooguit één keer per paginabezoek | `uitleg.js` |
| `link-gekopieerd` | `plek` (`onder`: Link kopiëren onderaan; `boven`: de link "Stuur deze uitslag door" zonder deelmenu, die kopieert) | op Link kopiëren in de uitslag gedrukt | `uitslag.js`, `kopieer()` en `deelBoven()` |
| `zoek-gekozen` | `soort` (`parfum`, `merk`, `gids`, `lijstje`, `tip`), `zoekwoord` (wat er in het veld stond, schoongemaakt) | klik, tik of Enter op een regel in de lijst van het zoekveld (kop, menuscherm op de telefoon, 404). `merk` is de regel "Alle geuren van Dior". `tip` is de regel bovenaan bij een woord als vanille, moeder, valentijn of belgie (zie `data/zoekwoorden.json`). Het wachtende `zoekwoord` gaat eerst. | `zoekveld.js`, `meet()` |
| `zoek-geen-resultaat` | `zoekwoord` | iemand typte in het zoekveld (kop, menu, groot) iets waar niets bij past, als het 1,5 seconde stil is, één keer per woord per pagina | `zoekveld.js`, `woordSturen()` |
| `zoekwoord` | `zoekwoord`, `resultaten` (aantal regels in de lijst, 0 = niets), `plek` (`kop`, `menu`, `groot`, of `overzicht` voor het zoekveld in Alle geuren) | elk woord dat iemand zelf typte, als het 1,5 seconde stil is, één keer per woord per pagina. De bron voor contentideeën: waar zoeken mensen naar, en wat vinden ze niet | `zoekveld.js` `zoekWoord()`, `overzicht.js` `meetWoord()` |
| `link-gedeeld` | `via` (`deelmenu`, `whatsapp`, `mail`) | de uitslag doorgestuurd: het deelmenu van de telefoon is afgerond (weggeklikt telt niet), of op Via WhatsApp of Per mail gedrukt. Het plan noemde dit `gedeeld` | `uitslag.js`, `deelKnoppen()` en `deelBoven()`. Eigenschap `plek`: `boven` (de link "Stuur deze uitslag door" bij de samenvatting) of `onder` |
| `maat-gekozen` | `ml` (getal) | de bezoeker kiest zelf een andere maat in een koopblok (parfumpagina of uitslag). De maat die vooraf klaarstaat telt niet | `maat.js` |
| `koopbalk-getoond` | geen | de koopbalk onderin op de telefoon kwam in beeld, hooguit één keer per paginabezoek. Samen met `koopknop` plek `koopbalk-*` zie je hoe vaak hij gebruikt wordt | `koopbalk.js` |
| `naar-lijstje` | geen | klik op een kaartje van een lijstje: Home (het blok van het seizoen), het overzicht `/lijstjes/`, Andere lijstjes en een gids (onder een lijstje), Lees ook (onder een gids), Staat ook in (parfumpagina), Meer ideeën in deze richting (uitslag), en "Lijstjes en gidsen" op Voor haar en Voor hem | `lijstje_kaart_html()`, `staat_ook_in_html()` en `idee_html()` in build.py |
| `naar-gids` | geen | klik op een kaartje van een gids: Home (Gidsen), het overzicht `/gidsen/`, Lees ook (onder een gids en een lijstje), Staat ook in, Meer ideeën in deze richting, de regel "Wat je doet als het parfum toch niet bevalt" in de uitslag, en "Lijstjes en gidsen" op Voor haar en Voor hem | `gids_kaart_html()` en de rest in build.py, `uitslag.js` |
| `kaart-overzicht` | `blok` (`situatie`, `richting`, `bekend` of `lijst`) | klik op foto of naam van een parfumkaartje op Voor haar of Voor hem | `parfum_kaart_html()` in build.py |
| `ingang` | `soort` (`situatie`, `richting`, `kop`, `zoekwoord`, `tegel` of `blok`), `naam` (`moeder`, `vader`, `partner`, `collega`, `budget`, `fris`, `bloemig`, `warm`, `houtig`; bij `kop`: `warm`, `fris`, `bloemig`, `houtig`, `zacht`; bij `zoekwoord`: de naam van de groep in `data/zoekwoorden.json`, nooit het getypte woord; bij `tegel`: `haar`, `hem`, `budget`, `lijstjes`; bij `blok`: `welk-parfum`) | klik op een link bij een situatie of geurrichting die naar de lijst of een lijstje gaat, op een knop in de rij bovenaan Voor haar en Voor hem (`kop`), of op de regel "Zoete en warme geuren: 28" boven de lijst als je een woord als zoet typt in het zoekveld van de lijst (`zoekwoord`) (niet het wisselen van tab op de telefoon; de link naar de keuzehulp telt als `wizard-gestart` met `van`), of op een tegel bij Zelf rondkijken op Home, of op de link in het blok "Welk parfum past bij mij?" op Home (`blok`; scrolt naar de keuzehulp, de start telt daarna als `wizard-gestart`) | `build_voor()` en `build_homepage()` in build.py |
| `filter-gebruikt` | `filter` (`richting`, `budget`, `seizoen`, `moment`, `sterkte`; in een lijstje `voor` of `prijs`), `waarde`, in een lijstje ook `plek` (`lijstje`) | een filter gaat aan in Alle geuren, of in een lijstje (Allebei / Voor haar / Voor hem, of Alle prijzen / Tot € ...; `waarde` is dan `haar`, `hem`, een bedrag of `alle`) | `overzicht.js`, `lijst.js` |
| `filter-leeg` | geen | de filters geven samen niets (niet bij het laden van een adres) | `overzicht.js`, `tekenLeeg()` |
| `sorteren` | `op` (`bekend`, `prijs`, `prijs-af`, `naam`) | andere volgorde gekozen in Alle geuren op Voor haar of Voor hem, of in een lijstje (daar alleen `prijs` en `bekend`) | `overzicht.js`, `lijst.js` |
| `zoeken` | `plek` (`overzicht`), `soort` (`parfum`, `woord` of `niets`) | in Alle geuren: een klik op een kaartje terwijl er een zoekterm staat (één keer per bezoek), of een zoekterm zonder uitkomst (`woord` als het een woord als zoet is dat naar een filter wijst, `niets` als er niets bij past). Nooit de zoekterm zelf | `overzicht.js` |
| `faq-open` | `nr` (op Voor haar en Voor hem 1 tot 7; op `/faq/` 1 tot 11, doorgeteld over de groepen in `inhoud/faq.md`; sinds 20 december 2026 is nr 8 de vraag over België, wat daarna kwam schoof op: oude nr 8 tot 10 zijn nu 9 tot 11) | een vraag gaat open, onderaan Voor haar of Voor hem of op `/faq/`. Umami ziet op welke pagina | `overzicht.js`, `main.js` |
| `ab-weergave` | `test`, `variant` | alleen als er een A/B-test aan staat: één keer per test per paginabezoek. Samen met de `ab-<test>`-eigenschap op de andere events geeft dit per variant het aantal bezoeken en het aantal klikken. Uitleg in `docs/tests.md` | `src/ab/kop.js`, `meet.js`, `start()` |
| `pagina-niet-gevonden` | `pad` (het adres zonder alles na `?` of `#`, hooguit 200 tekens) | de 404 is getoond | `main.js` |
| `kaart-home` | geen | klik op foto of naam van een bekende naam op Home | `parfum_kaart_html(event="kaart-home")` in `build_homepage()` |
| `gelezen` | `diepte` (50 of 90, procent van de pagina), `pagina` (het eerste deel van het pad: `home`, `parfums`, `gidsen`, `lijstjes`, `voor-haar` ...) | iemand scrolde zo ver, één keer per diepte per paginabezoek | `main.js` |
| `menu` | `plek` (`kop`, `menu` voor het menuscherm op de telefoon, `voet`), `naar` (het pad) | klik op een link in de kop, het menuscherm of de footer die geen eigen event heeft | `main.js` |
| `link-buiten` | `naar` (alleen de domeinnaam) | klik op een link naar een andere website, behalve de winkel (die telt als `koopknop`) | `main.js` |
| `js-fout` | `bericht` (eerste 100 tekens), `bestand`, `pagina` | een fout in een script van de site, hooguit drie per paginabezoek | `main.js` |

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
| `uitslag-1` | de koopknop in het koopblok bij de eerste keuze op `/uitslag/` (ook na een andere maat kiezen) |
| `uitslag-1-boven` | de knop direct onder naam en merk van de eerste keuze, alleen op de telefoon |
| `koopbalk-uitslag` | de knop in de koopbalk onderin op de uitslag (telefoon) |
| `uitslag-alt` | de knop Naar de winkel bij een van de andere keuzes op de uitslag |
| `parfum` | de koopknop in het koopblok op een parfumpagina (ook na een andere maat kiezen) |
| `parfum-boven` | de knop in het eerste scherm van een parfumpagina, alleen op de telefoon |
| `koopbalk-parfum` | de knop in de koopbalk onderin op een parfumpagina (telefoon) |
| `vergelijkbaar` | de knop op een kaartje bij Geuren die op ... lijken (parfumpagina) |
| `home-bekend` | de knop op een kaartje bij Bekende namen op Home |
| `voor-haar`, `voor-hem` | de knop op elk parfumkaartje op Voor haar en Voor hem (bekende namen en alle geuren) |
| `lijstje` | de knop op elk parfumkaartje in een lijstje (`/lijstjes/{slug}/`) |
| `lijstje-keuze` | de knop bij Onze keuze uit dit lijstje (alleen als het lijstje `eerste_keuze` heeft) |
| `gids` | de knop op een parfumkaartje in een gids (`/gidsen/{slug}/`), onder Genoemd in deze gids of in de tekst |

De knoppen boven, in het koopblok en in de koopbalk volgen allemaal de gekozen maat, elk met hun eigen plek (`maat.js` zet de clickref opnieuw met `PPMeet.winkelLink`). Komt er een winkellink bij, geef hem dan een eigen plek (bijvoorbeeld `lijstje`) via `winkel_link(url, plek)` in build.py of `PPMeet.winkelLink(url, plek)` in JavaScript.

Hoe het werkt:

- build.py: `winkel_link(url, plek)`. JavaScript: `PPMeet.winkelLink(url, plek)` in `meet.js`. Beide doen hetzelfde: plek schoonmaken (kleine letters, cijfers, streepjes, 50 tekens), een clickref die er al in staat vervangen, `&clickref=` of `?clickref=` erachter zetten.
- `scripts/check_html.py` controleert dat elke AWIN-link in `dist/` precies één geldige clickref heeft (ook de `data-url` van de maatkeuze).
- Links die de browser maakt (de uitslag) krijgen de plek in `uitslag.js`, en `maat.js` leest de maat-url uit `data-url`, die al een clickref heeft.
- In de clickref staat nooit iets over de bezoeker: geen antwoorden, geen budget, geen id.
