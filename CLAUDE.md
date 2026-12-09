# ParfumPicker.nl

Nederlandse parfum-matchingsite. Een korte wizard beveelt een parfum aan, vooral voor mensen die een cadeau zoeken. Verdienmodel: affiliate-links (nu ICI Paris XL via AWIN).

## Lees eerst

- `PRODUCT.md` en `DESIGN.md`: merk en ontwerpprincipes. Leidend.
- `docs/plan-v2.md`: het lopende plan (ronde 2: wow-factor en vertrouwen), fases, team, open vragen.
- `docs/audit-v2.md`: wat er nu goed, basic en kapot is, met meetgegevens.
- `docs/scenarios.md`: de negen cadeau-scenario's waarmee we testen.
- `docs/research/prompts.md`: onderzoeksprompts; resultaten komen in dezelfde map.

## Stand van zaken

Fase 1 (audit en plan) is klaar, 9 december 2026. Toms besluiten staan onderaan het plan. Er is nog niets gebouwd. Werkbranch: `ronde-2-wow`. Fase 2 (fundament) loopt.

Agents staan in `.claude/agents/` (bouwer, vormgever, reviewer). Ze laden alleen als de sessie in deze map start; vanuit `C:\ParfumIdee` geef je dezelfde opdracht en hetzelfde model mee aan een algemene subagent.

## Hoe het in elkaar zit

- `build.py` genereert alle HTML naar `dist/` uit `data/parfums.jsonl` (752 parfums).
- Let op: `dist/assets/js/wizard.js` en `dist/assets/css/style.css` zijn bronbestanden die met de hand worden bewerkt, ook al staan ze in `dist/`. Fase 2 van het plan verhuist ze naar `src/`.
- De matching-engine zit in `wizard.js` (`scoreItem`, `rankedList`, `liveMatchCount`).
- Push naar `main` deployt automatisch naar GitHub Pages.

## Commando's

```
python build.py
python scripts/validate_parfums.py
python scripts/check_html.py
python scripts/check_links.py
python -m http.server 4173 --bind 127.0.0.1 --directory dist
node tools/audit/engine-port.js data/parfums.jsonl
```

Screenshots en animatieframes: zie `tools/audit/README.md`.

## Spelregels

- **Eerlijkheid boven effect.** Elk getal in beeld is herleidbaar naar de engine. Geen nepgetallen, geen verzonnen zekerheid. Commissie of affiliate-prijs heeft nooit invloed op de ranking.
- **Kooplink heeft voorrang, maar is geen eis.** De top 3 komt uit wat direct te koop is (nu 336 van de 752, via ICI Paris XL). Parfums zonder kooplink volgen in een eigen groep met "geen prijs gevonden" en dezelfde, echte matchscore. Bij een cadeau staan klonen niet in de top 3 maar als tip eronder. Affiliate-uitleg staat op Over ons.
- Het rekenmoment mag langer in beeld zijn dan het rekenen duurt, zolang de stappen en aantallen echt zijn. Korter bij herhaling.
- Mobiel eerst, snel laden, toegankelijk, altijd een `prefers-reduced-motion`-variant.
- Geen zwaar framework zonder overtuigende reden.
- Teksten op de site: Nederlands, rustig en vriendelijk, niet zakelijk. Nooit em-dashes.
- Werk op een aparte branch. Niet naar `main` pushen of deployen zonder akkoord van Tom.
- Zuinig met tokens: subagents krijgen een strakke opdracht en leveren een korte samenvatting. Documenten niet groter dan nodig.
- Data: schema-geldig is niet hetzelfde als feitelijk juist. Nieuwe of gewijzigde parfumfeiten altijd tegen een bron controleren.
- Agents pas vastleggen in `.claude/agents/` na akkoord van Tom.
