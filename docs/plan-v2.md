# Plan ronde 2: wow-factor en vertrouwen

Versie 3, 9 december 2026. Status: fase 1 klaar, Toms besluiten verwerkt (zie onderaan), fase 2 loopt. Achtergrond: `docs/audit-v2.md`.

## Doel

De bezoeker ziet en voelt dat er echt gerekend wordt, en vertrouwt daardoor de uitkomst. Apple-achtig: rustig, precies, vloeiend. Elk getal komt uit de engine.

**Volgorde die daaruit volgt:** eerst de engine eerlijk maken, dan pas het rekenmoment bouwen. De huidige "100% match" is geen meting; een mooi rekenmoment eromheen zou de belofte uit PRODUCT.md breken.

## Fases

| Fase | Wat | Wie | Klaar als |
|---|---|---|---|
| 1 | Audit, onderzoeksprompts, plan | Dirigent | Gedaan |
| 2 | **Fundament.** Bronbestanden uit `dist/` naar `src/`, `build.py` kopieert ze, `dist/` uit git (CI bouwt al). Engine als losse module zonder DOM, gedrag ongewijzigd. Capture-script en scenario-test in de repo. | Bouwer, alleen | Zelfde uitkomsten als nu, alle checks groen. **Gedaan** |
| 3a | **Snelle reparaties** die niet van ontwerpkeuzes afhangen: accentloos zoeken, onjuiste claims, lege advertentievakken, concepttekst over affiliate voor Over ons, scroll en focus, fallback bij dode foto. | Bouwer | Audit-punten 5, 6, 7, 9, 11 weg. **Gedaan** |
| 3b | **Engine v2.** Top 3 komt uit wat direct te koop is; parfums zonder kooplink volgen in een aparte groep eronder; bekende geur zoekt in alle 752. Accords opschonen, één model voor teller en ranking, eerlijk percentage, gelijke stand, klonen apart, echte prijzen en voorraad uit verse feed. Levert `explain()`: per parfum de punten per criterium. | Bouwer, woordenlijst door Dirigent | Scenario-tests en invarianten groen. **Gedaan**, op de vaste scenario-verwachtingen na (die volgen na 3c) |
| 3c | **Vragenlijst herzien** (cadeau-context erbij, zwakke vragen eruit). Na onderzoek A en Toms keuze. | Dirigent ontwerpt, Bouwer bouwt | Tom akkoord op de vragen |
| 4 | **Prototypes signature-moment.** Twee of drie losse pagina's in `prototypes/`, gevoed met vaste, echte engine-uitvoer. Loopt parallel aan 3b. | Vormgever | Reviewer-oordeel per prototype, Tom kiest. **Twee rondes gedaan:** A (zeef) en B (weging) staan er, de Reviewer kiest B. Wacht op Toms keuze (zie hieronder). |
| 5 | **Integratie.** Gekozen richting in de wizard, nieuwe resultaatkaart (prijs met datum, voorraad, winkel), mobiel eerst. | Vormgever, daarna Bouwer voor koppeling | Getal-herleidbaarheidstest groen |
| 6 | **Review en poetsen.** Reviewer, punchlist, fix. Maximaal twee rondes. Toegankelijkheid en snelheid. | Reviewer, Vormgever | Tom akkoord, daarna pas merge en deploy |

Onderzoek A tot en met D (`docs/research/prompts.md`) loopt bij Tom parallel aan fase 2 en 3a. A stuurt 3c en 4, B stuurt de resultaatkaart in 5, C stuurt 4, D kan het gereedschap in 6 aanvullen.

## Agent-team

Zo klein mogelijk: drie subagents plus de dirigent.

| Rol | Model | Waarom | Schrijft in |
|---|---|---|---|
| **Dirigent** | Fable (hoofdsessie) | Plan, opdrachten, beslissingen, samenvoegen, gesprek met Tom. Schrijft zelf de dingen waar parfumkennis en oordeel in zitten: de accord-woordenlijst, de vragenlijst, de teksten. | `docs/`, `build.py`, `data/` |
| **Bouwer** | Sonnet | Werk met een scherpe specificatie en tests: herstructureren, engine, koppeling. Hier telt nauwkeurig uitvoeren, niet smaak. | `src/assets/js/engine.js`, `tests/`, `scripts/`, `tools/` |
| **Vormgever** | Opus | Motion en interface vragen oordeel over timing en hiërarchie. Hier loont het zwaarste model. | `prototypes/`, `src/assets/js/wizard.js`, `src/assets/css/` |
| **Reviewer** | Opus, elke keer verse context | Onafhankelijk UI/UX-oordeel. Krijgt alleen screenshots, contactvellen met frames, PRODUCT.md en `docs/scenarios.md`. Geen code, geen opdrachten, geen bouwverslag. Alleen-lezen. | niets |

Geen Haiku-rol: het mechanische werk (screenshots maken, links controleren, valideren) zit in scripts, niet in agents. Dat is goedkoper en herhaalbaar.

**Reviewer-protocol.** Vaste map `review/<ronde>/` met beelden van desktop en mobiel, inclusief reduced-motion. Vaste vragen: begrijp ik wat er gerekend wordt, geloof ik de uitkomst, zou ik doorklikken, wat stoort, wat is het zwakste scherm. Antwoord: maximaal tien punten, op ernst. Waar het kan krijgt de reviewer voor en na zonder te weten welke welke is.

**Elkaar niet in de weg zitten.**
- Fase 2 doet één agent alleen. Pas daarna bestaat er een structuur waarin twee agents naast elkaar kunnen werken.
- Elke map heeft één eigenaar (zie tabel). `build.py` en `data/` wijzigt alleen de dirigent.
- Engine en interface praten via één afgesproken vorm: de uitvoer van `explain()`, vastgelegd in `docs/engine-contract.md` voordat 3b en 4 starten. De vormgever werkt tegen een bevroren voorbeeldbestand.
- Elke agent werkt in een eigen git-worktree en branch. De dirigent voegt samen in `ronde-2-wow`, één voor één.
- Opdrachten zijn kort en afgebakend; een agent levert een samenvatting van hooguit tien regels terug.

Agents worden pas vastgelegd in `.claude/agents/` na akkoord.

## Signature-moment: drie richtingen

Voor alle drie geldt: eerste keer ongeveer 3,5 tot 4,5 seconde, tikken slaat over, bij "meer alternatieven" of opnieuw onder de seconde, reduced-motion krijgt dezelfde inhoud als stilstaande lijst.

**A. De zeef.** Een rustig veld van 752 puntjes, één per parfum, getint naar geurfamilie. Bij elke echte stap doven de afvallers en staat het echte aantal in mono: 752, dan 370 voor haar, dan 242 binnen budget, dan de sterke kandidaten. De laatste drie puntjes stijgen op en worden de drie kaarten.
- *Eerlijk omdat* elk puntje een echt parfum is en elke stap een echt filter met het echte aantal.
- *Kost:* middel. Canvas voor het veld, overgang naar kaarten. Vraagt dat teller en ranking één model zijn (engine v2).
- *Risico:* mooi maar zegt weinig over waarom deze drie.

**B. De weging.** De beste acht kandidaten staan als rijen. Per criterium (karakter, sterkte, lijkt op haar eigen geur, budget) vullen balkjes zich met de echte punten, en de rijen wisselen live van plek. De winnaar schuift naar boven en klapt open tot de resultaatkaart. De balkjes blijven staan als de uitleg "waarom deze".
- *Eerlijk omdat* het letterlijk de scoretabel van de engine is, in beeld gebracht.
- *Kost:* laag tot middel. DOM, FLIP en Web Animations API. Werkt van nature goed op een smal scherm.
- *Risico:* kan druk worden als een dashboard. Vraagt terughoudendheid: één ding tegelijk laten bewegen.

**C. Het geurprofiel.** Tijdens de wizard groeit uit de antwoorden een profiel: een rustige vorm met een handvol assen (fris, bloemig, warm, houtig, sterkte). Bij de onthulling schuift het profiel van elke kandidaat eroverheen; de overlap kleurt in en is de match.
- *Eerlijk alleen als* de engine de match ook echt zo berekent: gelijkenis tussen twee profielen over opgeschoonde geurfamilies.
- *Kost:* hoog. Vraagt een ander rekenmodel en een datapass over alle 752 parfums.
- *Risico:* zo'n vorm is voor leken lastig te lezen, en van persoonlijkheid naar geur is een subjectieve stap.

**Advies vooraf:** B als basis, met de aantallen van A als korte aanloop in tekst. C alleen als schets. De prototypes en de reviewer beslissen.

**Uitkomst ronde 1 (9 december 2026).** A en B zijn gebouwd (`prototypes/a-zeef/`, `prototypes/b-weging/`), met één gedeeld resultaatscherm. De Reviewer, die alleen de beelden zag, kiest B: B laat zien waarom een parfum wint, A alleen dat er gezeefd wordt, en de stippenwolk van A lijkt te veel op de decoratie die PRODUCT.md afwijst. Zo live zetten: nee. Wat ronde 2 oplost:
- *Rekenmoment B:* rijen botsen en de volgorde springt heen en weer. Balken vullen voortaan op hun plek, er wordt één keer gesorteerd, de legenda staat er vanaf het begin, de trechterstappen krijgen elk even de tijd.
- *Weinig informatie:* geen groot "100%" op drie punten.
- *Zwakke matches:* onder de 50% geen zware koopknop; dezelfde geur in een andere concentratie komt direct onder de hoofdkaart.
- *Geen prijs gevonden:* ingeklapt, met uitleg als er een hoger scoort dan de hoofdkaart.
- *Prijs:* altijd de flesmaat bij het bedrag.
- *Waarom deze:* tekst die ook zegt wat niet past, en dezelfde balk als in het rekenmoment.

Wel overgenomen, tegen het eerdere plan in: geen aflopende teller meer. Tussenstanden als "417" lezen als echte aantallen, dus elk getal verschijnt meteen op zijn eindwaarde.

Niet overgenomen: bij weinig informatie een reden tonen als "veilig cadeau", en bij gelijke stand "bekender gekozen". De engine meet geen van beide; dat signaal staat nog open in het contract.

**Uitkomst ronde 2.** Een tweede Reviewer, zonder kennis van ronde 1, vindt het rekenmoment begrijpelijk en de eerlijkheid het sterkste punt, maar zegt nog nee om vier kleine punten. Die zijn daarna opgelost of verklaard:
- *Aantal zonder uitleg ("334 in aanmerking"):* de zin zegt nu wat apart staat.
- *Kloontips met een hoger percentage dan de hoofdkaart:* een tip toont de gelijkenis in woorden, en moet minstens "verwant" zijn (contract aangepast).
- *CK One, 200 ml goedkoper dan 100 ml:* klopt met de feed (200 ml is afgeprijsd). Er staat nu een regel bij.
- *Dezelfde geur twee keer in beeld:* nog maar één keer.

Mee naar fase 5 en 6:
- *Beweging:* de weegstappen gaan te snel om te volgen, de kaartjes tijdens het sorteren ogen druk, de overgang naar de kaart is een knip, en op mobiel leest het raster van vier getallen niet als trechter.
- *Kaart 2 en 3* herhalen regels die bij alle drie gelijk zijn.
- *Data:* de zin onder "Hoe het ruikt" is soms zwak of wervend, en CK One staat twee keer in de data (`ck-one` voor heren, `calvin-klein-ck-one` voor dames). Hoort bij de datacontrole.

## Hoe we testen

1. **Engine-tests** (`node tests/engine.test.js`): de negen scenario's met verwachtingen ("moet in de top 10", "mag niet in de top 3"), plus invarianten: geen percentage boven 100, geen ondergrenzen, zelfde invoer geeft zelfde uitkomst, gelijke stand is expliciet, en de ranking verandert niet als je alle affiliate-velden weghaalt.
2. **Getal-herleidbaarheid:** elk getal in beeld krijgt een `data-engine`-attribuut; Playwright leest ze uit en vergelijkt met `explain()`. Faalt de test, dan gaat het niet live.
3. **Beeld:** capture-script op 390×844 en 1440×900, met contactvellen van frames per overgang, ook met reduced-motion aan.
4. **Bestaande checks:** `validate_parfums.py`, `check_html.py`, `check_links.py`.
5. **Snelheid en toegankelijkheid:** alleen `transform` en `opacity` animeren, getest met vertraagde CPU; toetsenbord, focus, contrast, `aria-live` voor de teller.

## Zelf besloten (zeg het als je het anders wilt)

- Engine v2 hoort bij deze ronde en komt vóór het rekenmoment.
- Bronbestanden verhuizen uit `dist/`; `dist/` gaat uit git.
- Geen framework. CSS, Web Animations API en waar het helpt View Transitions; een kleine library alleen als een prototype aantoont dat het nodig is.
- De lege advertentievakken gaan weg tot er echte advertenties zijn.
- "Unisex / geen voorkeur" wordt "Maakt niet uit" (er staan geen unisex-parfums in de data).
- De teller stuitert niet meer en de radar-puls en het stippelraster verdwijnen (DESIGN.md).
- Productfoto's blijven voorlopig van de winkel laden, met nette fallback. Onderzoek B moet uitwijzen wat mag.

## Besluiten van Tom (9 december 2026, bijgewerkt)

1. **Vragenlijst mag veranderen.** Cadeau-context erbij, zwakke vragen eruit of samengevoegd.
2. **Kooplink heeft voorrang, maar is geen eis.** De top 3 komt uit wat direct te koop is. Parfums zonder kooplink komen daarna, in een eigen groep met het label "geen prijs gevonden", zodat de bezoeker er zelf naar kan zoeken.
3. **Affiliate:** voorlopig alleen wat er al is (ICI Paris XL via AWIN). Later komen er meer bij.
4. **Affiliate-uitleg staat op Over ons**, niet bij de uitslag. Tom zet hem daar zelf netjes neer; de dirigent levert een concepttekst.
5. **Klonen bij cadeaus:** niet in de top 3, wel als aparte tip eronder.
6. **Feed bijhouden:** Tom downloadt maandelijks een verse feed en laat de site bijwerken.
7. **Budget tot €40:** rekenen met echte prijzen en de goedkoopste verkrijgbare flesmaat.
8. **Meten:** cookieloze statistiek mag.
9. **Team en modellen:** akkoord. Vastgelegd in `.claude/agents/`.

### Hoe we dit eerlijk uitwerken

- **Twee groepen, één maatstaf.** Beide groepen tonen dezelfde, echte matchscore. De kop boven de top 3 zegt wat hij is: "Beste matches die je direct kunt kopen". Scoort een parfum zonder kooplink hoger dan nummer 1, dan is dat in de tweede groep gewoon te zien.
- **Beide getallen zijn echt:** 752 parfums doorzocht, waarvan 209 nu te koop (110 dames, 99 heren). Stand van de feed van december 2026.
- **Echte prijzen.** De feed heeft per flesinhoud een prijs, voorraad en verzendkosten. De kaart toont "vanaf" met de datum van de feed. Parfums die uit de feed verdwijnen of niet op voorraad zijn, schuiven vanzelf naar de groep zonder prijs.
- **Maandelijks bijwerken** gaat via `scripts/update_feed.py` (fase 3b): feed inlezen, prijs, voorraad, link en foto bijwerken, en een kort rapport van wat veranderde of verdween. Het script kan later ongewijzigd in een geplande GitHub Action draaien als maandelijks te traag blijkt.
- **Foto's komen van de winkel zelf** (954×1192). De kleine AWIN-foto's bleken alleen "No image available" te geven.

### Openstaand punt: affiliate-melding

Onderzoek B (vraag 7 en 8) moet uitwijzen of een uitleg op Over ons genoeg is. De Reclamecode en de ACM vragen in de regel dat reclame herkenbaar is op de plek waar je haar tegenkomt, en de site noemt zich "onafhankelijk". Blijkt een melding bij de knop nodig, dan leggen we Tom een algemene regel voor die niet aan één winkel vastzit en dus ook klopt als er meer partners bijkomen.

### Nog nodig van Tom

- Nakijken in AWIN: stond er bij Create-a-Feed een productselectie aan? De feed van december is veel kleiner dan die van juli en Chanel ontbreekt (zie hieronder).
- De vier onderzoeken uit `docs/research/prompts.md`. A en C zijn het eerst nodig.
- Later, in fase 3a: een account bij de gekozen statistiekdienst. Voorstel volgt na onderzoek B.

### Feed van december 2026

Ontvangen op 9 december, in `C:\ParfumIdee\Feeddec2026`. Het ontwerp van engine v2 staat in `docs/engine-contract.md`.

- 2.684 regels (juli: 17.896), waarvan 1.130 verschillende parfums van 63 merken. Chanel staat er niet meer in, Tom Ford grotendeels niet.
- Van de 336 oude kooplinks bestonden er nog 247. Daarvan wezen er 57 naar een ander parfum of een andere concentratie; die zijn weg. Na controle per geval zijn er nu 209 parfums te koop, waarvan 9 met een fles tot €40 en 119 tot €80.
- De beslissingen per koppeling staan in `data/koppelingen.json` en blijven gelden bij elke nieuwe feed.
- Prijs per flesmaat bij 93% van de regels, plus voorraad, levertijd en verzendkosten. Geen beoordelingen.

