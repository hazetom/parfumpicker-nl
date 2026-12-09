# Audit-gereedschap (tijdelijk, tot de engine een eigen module is)

- `walk.js`: loopt de wizard door met Playwright en maakt screenshots plus contactvellen met animatieframes.
  Vereist `playwright-core` (niet in deze repo; installeer in een tijdelijke map) en een draaiende server op poort 4173:
  `python -m http.server 4173 --bind 127.0.0.1` vanuit `dist/`, daarna
  `node walk.js <desktop|mobile> <uitvoermap> <pad-naar-chrome.exe>`.
- `engine-port.js`: 1-op-1 kopie van de matching-logica uit `dist/assets/js/wizard.js` (stand december 2026), met negen cadeau-scenario's.
  `node engine-port.js ../../data/parfums.jsonl`
- `gevoeligheid.js`: meet per vraag hoeveel de top 3 verandert als je het antwoord weglaat.
  `node gevoeligheid.js ../../data/parfums.jsonl`

Zodra de engine in fase 2 een losse module wordt, vervalt `engine-port.js` en testen we de echte code.
