# Audit-gereedschap

Eenmalig `npm install` in de repo-root (haalt `playwright-core`). Voor de browsercontroles is Chrome nodig, standaard
`C:/Program Files/Google/Chrome/Application/chrome.exe` (anders via het laatste argument of de omgevingsvariabele `CHROME`).
Bouw eerst de site: `python build.py`.

- `wizard-check.js`: de belangrijkste controle. Loopt twaalf verschillende zoekopdrachten van begin tot eind door op Home door echt
  te klikken (voor haar, hem en jezelf; met en zonder bekende geur; verschillende karakters, sterktes, momenten, seizoenen en
  budgetstappen; "Weet ik niet"; de terugknop in het venster en die van de browser; de uitweg "Laat nu al de uitslag zien" bij
  vraag 2 en vraag 4, die in beeld moet staan, de rest als Weet ik niet meegeeft, het budget open laat en met Umami telt; daarna kiest hij op de uitslag "Tot € 40" en haalt dat weer weg, zonder herladen), op telefoon (390x844) en
  desktop (1440x900). De echte teller laadt het script niet; een nepteller vangt de events op.
  Per zoekopdracht moet de uitslag op `/uitslag/` laden met een eerste keuze met naam, prijs en koopknop, zonder `%`, "punten",
  `undefined`, `NaN` of `null`, zonder consolefouten en zonder horizontale overloop, en de link opnieuw openen moet dezelfde
  eerste keuze geven. De server (`python -m http.server <poort> --bind 127.0.0.1 --directory dist`) start en stopt het script zelf.
  `node tools/audit/wizard-check.js <uitvoermap> [poort] [pad-naar-chrome.exe]`. Schrijft een schermbeeld per uitslag en
  `rapport.json` in de uitvoermap. Exit-code 1 bij fouten. Duurt een paar minuten (het rekenmoment heeft timers).
- `rust-check.js`: verspringt er iets in de keuzehulp? Loopt de keuzehulp door op 390 en 1280 en meet per stap de grootste verplaatsing in één beeld (meer dan 24 px is een sprong), hoeveel de kaart op de pagina verschuift (bij een keuze moet dat 0 zijn), hoeveel de pagina scrolt, de layout shift, en of de keuzehulp vanzelf doorgaat (mag alleen bij vraag 1). `node tools/audit/rust-check.js <uitvoermap> [poort] [pad-naar-chrome.exe]`. Exit-code 1 bij een sprong.
- `zoek-check.js`: het zoekveld in een echte browser: typen, pijltjes, Enter, Esc, de loep op 1000 tot 1279 px, het menuscherm op de telefoon (375 en 390), de 404 met woorden uit het adres, zonder JavaScript en met een kapotte `zoek.json`. Meet ook dat `zoek-gekozen` nooit de term meestuurt en dat het menu op één regel blijft. `node tools/audit/zoek-check.js <uitvoermap> [poort] [pad-naar-chrome.exe]`; start zelf een server, schrijft schermbeelden `zoek-*.png`, exit-code 1 bij fouten.
- `livecheck.js`: korte controle van een live adres: Home laadt, de keuzehulp start, een uitslag laadt, de deelafbeelding,
  `robots.txt` en `sitemap.xml` zijn bereikbaar. `node tools/audit/livecheck.js [adres]` (standaard https://parfumpicker.nl).
- `gevoeligheid.js`: meet per vraag hoeveel de top 3 verandert als je het antwoord weglaat. Gebruikt de echte engine
  (`src/assets/js/engine.js`). `node tools/audit/gevoeligheid.js data/parfums.jsonl`.
- `seizoen.js`: draait de engine over 4000 vaste zoekopdrachten en meet hoe vaak de eerste keuze (en de andere keuzes) buiten
  het gekozen seizoen valt, hoe vaak de eerste keuze een "Goed om te weten" heeft dat tegen een antwoord ingaat, de spreiding van
  de eerste keuzes, de gelijkenis met de bekende geur en hoe vaak een unisexgeur in de eerste drie staat. `--engine` voor een oude
  versie, `--bewaar` en `--vorige` voor een voor-en-na. Zie `docs/nacht/seizoen-meting.md`.
- `seizoenblok-check.js`: opent de gebouwde site met nagebootste datums (1 december 2026 tot 15 februari 2027) en kijkt of op Home, bij
  Lijstjes en in het menu het goede seizoensblok staat, of niets dubbel staat, of het blok zonder JavaScript klopt en of verborgen
  blokken hun foto niet laden. Bouw eerst op een dag voor 4 januari (`python3 build.py`). `node tools/audit/seizoenblok-check.js [poort] [chrome]`.
- `uitslagverdeling.js`, `ruw-verdeling.js`, `keuring.js`: losse metingen op de engine (hoe hoog uitslagen uitvallen en dergelijke).

De cadeau-scenario's voor de engine staan in `tests/fixtures/` en worden gedeeld met de tests (`npm test`).
