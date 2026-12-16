# ParfumPicker.nl

Nederlandse parfum-matchingsite. Een korte wizard beveelt een parfum aan, vooral voor mensen die een cadeau zoeken. Verdienmodel: affiliate-links (nu ICI Paris XL via AWIN).

## Lees eerst

- `PRODUCT.md` en `DESIGN.md`: merk en ontwerpprincipes. Leidend.
- `docs/plan-v2.md`: het lopende plan (ronde 2: wow-factor en vertrouwen), fases, team, open vragen.
- `docs/audit-v2.md`: wat er nu goed, basic en kapot is, met meetgegevens.
- `docs/engine-contract.md`: het rekenmodel van engine v2 en de vorm van `explain()`. Engine en interface praten alleen via die vorm.
- `docs/scenarios.md`: de negen cadeau-scenario's waarmee we testen.
- `docs/research/prompts.md`: onderzoeksprompts; resultaten komen in dezelfde map.

## Stand van zaken

Fase 1 (audit en plan) is klaar, 9 december 2026. Toms besluiten staan onderaan het plan. Fase 2 (fundament) en 3a (snelle reparaties) zijn klaar. Werkbranch: `ronde-2-wow`. Fase 3b (engine v2 en feedscript) is klaar; het ontwerp staat in `docs/engine-contract.md`, voorbeelduitvoer per scenario in `prototypes/voorbeeld/`. Fase 4 (prototypes van het rekenmoment) heeft twee rondes gehad: `prototypes/a-zeef/` en `prototypes/b-weging/`, met één gedeeld resultaatscherm. Tom kiest B en houdt A achter de hand. De onderzoeken A, B en C zijn gelezen (`C:\ParfumIdee\Onderzoeken\`); wat we overnemen staat in het plan en gaat in ronde 3 van de prototypes. Fase 5 is gebouwd en daarna opnieuw vormgegeven: Tom keurde de sobere versie af en koos de stijl **Glas en licht** (zie `DESIGN.md` en het plan). De wizard draait in het vak op de homepage, met de site er zichtbaar omheen (zes vragen, rekenmoment, uitkomst op `explain()`), `/wizard/` verwijst alleen door, en de gegevens staan in `dist/assets/data/bronnen.js`. Parfumpagina's en inhoudspagina's hebben dezelfde stijl. Teksten: `uitleg.py` (na een wijziging in engine of parfums: `node tools/maak-uitleg.js`), `artikelen.py`, `lijstjes.py`. Tom moet het resultaat en de vragenlijst (3c) nog keuren. Daarna: v1-functies opruimen en fase 6. De stijlproeven staan in `prototypes/stijl-licht/` en `prototypes/stijl-avond/`.

Agents staan in `.claude/agents/` (bouwer, vormgever, reviewer). Ze laden alleen als de sessie in deze map start; vanuit `C:\ParfumIdee` geef je dezelfde opdracht en hetzelfde model mee aan een algemene subagent.

## Hoe het in elkaar zit

- `build.py` genereert alle HTML naar `dist/` uit `data/parfums.jsonl` (752 parfums) en kopieert `src/assets/` naar `dist/assets/`. `dist/` staat niet in git; CI bouwt hem zelf.
- `data/aanbod.json`: wat te koop is, met prijs per flesmaat, link en foto. Gemaakt door `scripts/update_feed.py` uit de AWIN-feed; niet met de hand bewerken. `data/koppelingen.json` bevat de handmatige beslissingen over welk feedproduct bij welk parfum hoort.
- `src/assets/js/engine.js`: de matching-engine. Pure functies, geen DOM, draait ook in Node. De wizard gebruikt alleen `explain()` (v2); de v1-functies staan er nog in en moeten weg.
- `src/assets/js/wizard.js` (vragen en URL-toestand), `wizard-weging.js` (rekenmoment B), `wizard-zeef.js` (rekenmoment A, alleen op verzoek geladen), `wizard-uitkomst.js` (uitkomst). Stijl: `src/assets/css/style.css` (site) en `wizard.css` (wizard).
- `tests/engine.test.js`: gouden tests op de negen scenario's (`tests/fixtures/`). Wie het gedrag van de engine bewust verandert, werkt de gouden uitvoer bewust bij.
- Eigenaarschap van mappen per agent: zie de tabel in `docs/plan-v2.md`.
- Push naar `main` deployt automatisch naar GitHub Pages.

## Commando's

```
python build.py
python scripts/validate_parfums.py
python scripts/check_html.py
python scripts/check_links.py
npm test
python -m http.server 4173 --bind 127.0.0.1 --directory dist
node tools/audit/gevoeligheid.js data/parfums.jsonl
node tools/maak-voorbeelden.js
bekijk-prototypes.bat                                     (dubbelklik: opent prototypes/index.html via een lokale server)
bekijk-site.bat                                           (dubbelklik: bouwt de site en opent hem op poort 4181)
node tools/audit/wizard-check.js <uitvoermap> 4176        (controle van de wizard; zie tools/audit/README.md)
python -I scripts/update_feed.py <feed.csv.gz>            (rapport)
python -I scripts/update_feed.py <feed.csv.gz> --apply    (schrijft data/aanbod.json)
```

Nieuwe feed: eerst het rapport lezen, twijfelgevallen beslissen in `data/koppelingen.json`, dan pas `--apply`, daarna voorbeelden en tests opnieuw.

Screenshots en animatieframes: zie `tools/audit/README.md`.

## Spelregels

- **Eerlijkheid boven effect.** Elk getal in beeld is herleidbaar naar de engine. Geen nepgetallen, geen verzonnen zekerheid. Commissie of affiliate-prijs heeft nooit invloed op de ranking.
- **Kooplink heeft voorrang, maar is geen eis.** De top 3 komt uit wat direct te koop is (nu 209 van de 752, via ICI Paris XL; zie `data/aanbod.json`). Parfums zonder kooplink volgen in een eigen groep met "geen prijs gevonden" en dezelfde, echte matchscore. Bij een cadeau staan klonen niet in de top 3 maar als tip eronder. Affiliate-uitleg staat op Over ons.
- Het rekenmoment mag langer in beeld zijn dan het rekenen duurt, zolang de stappen en aantallen echt zijn. Korter bij herhaling.
- Mobiel eerst, snel laden, toegankelijk, altijd een `prefers-reduced-motion`-variant.
- Geen zwaar framework zonder overtuigende reden.
- Teksten op de site: Nederlands, rustig en vriendelijk, niet zakelijk. Nooit em-dashes.
- Werk op een aparte branch. Niet naar `main` pushen of deployen zonder akkoord van Tom.
- Zuinig met tokens: subagents krijgen een strakke opdracht en leveren een korte samenvatting. Documenten niet groter dan nodig.
- Data: schema-geldig is niet hetzelfde als feitelijk juist. Nieuwe of gewijzigde parfumfeiten altijd tegen een bron controleren.
- Agents pas vastleggen in `.claude/agents/` na akkoord van Tom.
