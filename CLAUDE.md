# ParfumPicker.nl

Nederlandse parfum-matchingsite. Een korte wizard beveelt een parfum aan, vooral voor mensen die een cadeau zoeken. Verdienmodel: affiliate-links (nu ICI Paris XL via AWIN).

## Lees eerst

- **`docs/plan-livegang.md`: scan en plan van 18 december 2026 om smal live te gaan.** Waar het smaller is dan plan-v3, geldt het livegangplan. Bevat ook hoe Iris (Superblaze) de site daarna overneemt.
- **`docs/plan-v3.md`: het lopende plan (ronde 3: van prototype naar website). Dit gaat voor alles hieronder.** Het bevat Toms feedback van 16 december 2026, het nieuwe kompas, de fases en het eerste bericht voor een nieuwe chat.
- `docs/ronde3-voortgang.md`: wat er in ronde 3 gedaan en besloten is (historisch: letters en kleuren daarin zijn vervangen door huisstijl F, zie `docs/design/wizard-f.md`).
- `docs/stem.md` en `docs/woordenlijst.md`: hoe we schrijven en welke parfumwoorden we wel en niet gebruiken.
- `docs/plan-indeling.md`: wat er per pagina staat, van boven naar beneden (20 december 2026).
- `docs/engine-contract.md`: het rekenmodel en de vorm van `explain()`. Engine en interface praten alleen via die vorm.
- `docs/scenarios.md`: de cadeau-scenario's waarmee we testen.
- Alleen als naslag: `docs/plan-v2.md` (ronde 2, afgesloten) en `docs/audit-v2.md`.
- `PRODUCT.md` (bijgewerkt op 20 december 2026) en `DESIGN.md` (huisstijl F) beschrijven de huidige stijl. **Nog verouderd:** de agents in `.claude/agents/`. Ze sturen op "het rekenwerk is de boodschap", en dat keurde Tom af. Geef ze niet mee aan ontwerpers of Reviewers.

## Stand van zaken

**De site staat sinds 18 december 2026 live op https://parfumpicker.nl** (GitHub Pages, `main` deployt zelf). Ronde 3 is af: ontwerp A, schets 6 voor het vak op Home, eigen foto's, 209 geurverhalen, gidsen en lijstjes als tekstbestanden in `inhoud/`, alleen de 209 koopbare parfums zijn indexeerbaar. Zie `docs/plan-livegang.md` en `docs/ronde3-voortgang.md`. Sinds 19 december 2026 staan de Umami-teller (`data/teller.json`) en het secret `AWIN_FEED_URL` erin: elke build haalt de feed opnieuw op, ook bij een push. De workflow commit `data/aanbod.json` niet terug, dus de versie in de repo blijft op 9 december staan; de live site heeft verse prijzen. Sinds de feed van 19 december zit Chanel er wel in (21 parfums). `inhoud/over-ons.md` is sinds 19 december de vaste tekst (op basis van data, geen namen), op aanwijzing van Tom.

**Iris (Superblaze) runt de site.** Zij voegt gidsen en lijstjes toe in `inhoud/` en pusht ze naar `main` (de eerste tien keurt Tom). Alles buiten `inhoud/` is niet van haar. Haar regels staan in de datarepo (`teams/iris/team.md`), niet hier.

Agents in `.claude/agents/` (bouwer, vormgever, reviewer) laden alleen als de sessie in deze map start; vanuit `C:\ParfumIdee` geef je dezelfde opdracht en hetzelfde model mee aan een algemene subagent.

## Hoe het in elkaar zit

- `build.py` genereert alle HTML naar `dist/` uit `data/parfums.jsonl` (751 parfums sinds CK One op 20 december 2026 samengevoegd is; oude adressen verwijzen door via `data/doorverwijzingen.json`) en kopieert `src/assets/` naar `dist/assets/`. `dist/` staat niet in git; CI bouwt hem zelf.
- `data/aanbod.json`: wat te koop is, met prijs per flesmaat, link en foto. Gemaakt door `scripts/update_feed.py` uit de AWIN-feed; niet met de hand bewerken. `data/koppelingen.json` bevat de handmatige beslissingen over welk feedproduct bij welk parfum hoort.
- `src/assets/js/engine.js`: de matching-engine. Pure functies, geen DOM, draait ook in Node. De keuzehulp gebruikt alleen `explain()` (v2); de v1-functies zijn op 20 december 2026 weggehaald.
- `src/assets/js/adres.js` (antwoorden en adres, gedeeld), `wizard.js` (het venster op Home: vragen, rekenmoment, daarna naar `/uitslag/`), `uitslag.js` (schil van de uitslag), `fles.js`, `ring.js`, `main.js` (menu, tabs). Stijl: één bestand, `src/assets/css/style.css`; lettertypes eigen woff2 in `src/assets/fonts/`. Foto's via `foto_html()` in build.py uit `data/fotos.json`.
- Voor haar en Voor hem: `build_voor()` en het parfumkaartje `parfum_kaart_html()` in build.py, zoeken en filters in `src/assets/js/overzicht.js`, stijl in `src/assets/css/overzicht.css`. Bekende namen staan in `inhoud/bekende-namen.md` (vervangt `data/top10.json`; Node leest hem met `tools/bekende-namen.js`).
- `tests/engine.test.js`: gouden tests op de negen scenario's (`tests/fixtures/`). Wie het gedrag van de engine bewust verandert, werkt de gouden uitvoer bewust bij.
- Eigenaarschap van mappen per agent: zie de tabel in `docs/plan-v2.md`.
- Push naar `main` deployt automatisch naar GitHub Pages.

## Commando's

```
python build.py
python scripts/validate_parfums.py
python scripts/check_html.py
python scripts/check_links.py
python scripts/check_verhalen.py
python scripts/check_stem.py                              (zinnen die naar AI klinken, zie docs/stem.md)
npm test
python -m http.server 4173 --bind 127.0.0.1 --directory dist
node tools/audit/gevoeligheid.js data/parfums.jsonl
node tools/maak-voorbeelden.js
node tools/maak-uitleg.js                                  (getallen voor /hoe-het-werkt/)
node tools/maak-vergelijkbaar.js                            (data/vergelijkbaar.json: 4 vergelijkbare geuren per parfum, na een nieuwe feed of engine-wijziging)
node tools/audit/uitslagverdeling.js C:/ParfumIdee/parfumpicker-nl   (hoe hoog uitslagen uitvallen)
node tools/audit/livecheck.js https://parfumpicker.nl                  (korte controle van een live adres: Home, wizard, uitslag, deelafbeelding, robots, sitemap)
bekijk-prototypes.bat                                     (dubbelklik: opent prototypes/index.html via een lokale server)
bekijk-site.bat                                           (dubbelklik: bouwt de site en opent hem op poort 4181)
node tools/audit/wizard-check.js <uitvoermap>               (tien zoekopdrachten door wizard en uitslag, telefoon en desktop; start zelf een server; zie tools/audit/README.md)
python -I scripts/update_feed.py <feed.csv.gz>            (rapport)
python -I scripts/update_feed.py <feed.csv.gz> --apply    (schrijft data/aanbod.json; de workflow doet dit elke maandag met --datum <vandaag> als secret AWIN_FEED_URL gevuld is)
python scripts/deelbeeld.py                               (maakt src/assets/img/deel.jpg, 1200x630)
```

Nieuwe feed: eerst het rapport lezen, twijfelgevallen beslissen in `data/koppelingen.json`, dan pas `--apply`, daarna voorbeelden en tests opnieuw.

Live zetten (domein, DNS, Search Console, Umami-teller in `data/teller.json`, AWIN-secret): zie `docs/live-zetten.md`.
Controles met de browser: zie `tools/audit/README.md`.
Metingen (Umami-events en de AWIN-clickref per plek): zie `docs/metingen.md`.

## Spelregels

- **Eerlijk, zonder verantwoording.** We tonen weinig getallen; de getallen die we tonen kloppen met de engine. Geen percentages of punten in de uitslag (zie plan-v3, hoofdstuk 3). Geen nepgetallen, geen verzonnen zekerheid. Commissie of affiliate-prijs heeft nooit invloed op de ranking.
- **Kooplink heeft voorrang, maar is geen eis.** De top 3 komt uit wat direct te koop is (nu 208 van de 751, via ICI Paris XL; zie `data/aanbod.json`). Parfums zonder kooplink krijgen in ronde 3 hooguit een rustige link onderaan. Bij een cadeau staan klonen niet in de top 3 maar als tip eronder. Affiliate-uitleg staat op Over ons.
- Het rekenmoment mag langer in beeld zijn dan het rekenen duurt, zolang de stappen en aantallen echt zijn. Korter bij herhaling.
- Mobiel eerst, snel laden, toegankelijk, altijd een `prefers-reduced-motion`-variant.
- Geen zwaar framework zonder overtuigende reden.
- Teksten op de site: Nederlands, rustig en vriendelijk, niet zakelijk. Nooit em-dashes.
- Code, ontwerp, data en tests: werk op een aparte branch. Niet naar `main` pushen of deployen zonder akkoord van Tom. Uitzondering: Iris mag gidsen en lijstjes in `inhoud/` naar `main` pushen, na de controles uit `inhoud/LEESMIJ.md` (zie `teams/iris/team.md` in de datarepo).
- Zuinig met tokens: subagents krijgen een strakke opdracht en leveren een korte samenvatting. Documenten niet groter dan nodig.
- Data: schema-geldig is niet hetzelfde als feitelijk juist. Nieuwe of gewijzigde parfumfeiten altijd tegen een bron controleren.
- Agents pas vastleggen in `.claude/agents/` na akkoord van Tom.
