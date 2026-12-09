# Audit-gereedschap

Eenmalig `npm install` in de repo-root (haalt `playwright-core`).

- `walk.js`: loopt de wizard door met Playwright en maakt screenshots plus contactvellen met animatieframes.
  Vereist een gebouwde `dist/` (`python build.py`) en een draaiende server op poort 4173:
  `python -m http.server 4173 --bind 127.0.0.1 --directory dist`, daarna
  `node tools/audit/walk.js <desktop|mobile> <uitvoermap> <pad-naar-chrome.exe>`.
- `gevoeligheid.js`: meet per vraag hoeveel de top 3 verandert als je het antwoord weglaat. Gebruikt de echte engine (`src/assets/js/engine.js`).
  `node tools/audit/gevoeligheid.js` (optioneel met pad naar `data/parfums.jsonl`).

De negen cadeau-scenario's staan in `tests/fixtures/scenarios.js` en worden gedeeld met de tests (`npm test`).
`engine-port.js` is vervallen: de engine is nu een losse module.
- `wizard-check.js`: controle van de wizard op `/wizard/` (fase 5). Bouwt niets zelf; verwacht `dist/` op poort 4176:
  `python -m http.server 4176 --bind 127.0.0.1 --directory dist`, daarna `node tools/audit/wizard-check.js <uitvoermap> [poort]`.
  Loopt scenario 2, 3 en 4 door op mobiel en desktop (plus overloop op 360 breed), maakt beelden per vraag, een contactvel
  van het rekenmoment en de volledige uitkomst, en schrijft `rapport.json` (data-engine tegen `window.__pp`, uitvoer tegen
  `explain()` in Node, losse cijfers, consolefouten, overloop, CLS, terugknop, reduced motion, duren, paginagewicht).
  Stopt met code 1 als er fouten zijn.
