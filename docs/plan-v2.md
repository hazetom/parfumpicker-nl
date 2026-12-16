> **Verouderd sinds 16 december 2026.** Tom keurde de richting hieronder af. Volg `docs/plan-v3.md`; dit bestand wordt in ronde 3 herschreven.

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
| 4 | **Prototypes signature-moment.** Twee of drie losse pagina's in `prototypes/`, gevoed met vaste, echte engine-uitvoer. Loopt parallel aan 3b. | Vormgever | Reviewer-oordeel per prototype, Tom kiest. **Twee rondes gedaan:** A (zeef) en B (weging) staan er. Tom kiest B, met A achter de hand. Ronde 3 verwerkt het onderzoek (zie verderop) |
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

## Onderzoek A, B en C: wat we overnemen (9 december 2026)

Gelezen: Gemini A, B en C en ChatGPT A en B, in `C:\ParfumIdee\Onderzoeken\`. D ontbreekt nog. De rapporten van Gemini zijn grondig en zeggen zelf waar het bewijs dun is; die van ChatGPT zijn dun. Geen bron is nagelezen, en de juridische punten zijn geen advies. Het onderzoek weegt mee, maar beslist niet.

**Wat het zegt over het rekenmoment.** Wachttijd op zich wekt geen vertrouwen: van een algoritme verwachten mensen snelheid, en traag lezen ze als minder goed (Efendić 2020). Wat wel werkt, is laten zien welke afweging er is gemaakt. Zichtbaar werk gevolgd door een matige uitkomst werkt averechts (Buell en Norton 2011). Geen enkele studie test een kort, geregisseerd uitlegmoment van een paar seconden, dus "schrap het rekenmoment" volgt er niet uit. Wel dat de waarde uit de inhoud moet komen en niet uit de duur. Dat pleit voor B: B toont de afweging, A toont vooral inspanning.

**Besluit voor ronde 3 van de prototypes:**
1. B is de hoofdrichting. A blijft achter de hand als wisselbare variant met dezelfde aansluiting, en krijgt alleen de gedeelde wijzigingen.
2. Korter en beter te volgen: eerste keer rond 3 seconden (was 4,1), met minder stappen die elk minstens een halve seconde staan. De trechter verschijnt in één keer, de tijd gaat naar de weging. Herhaling blijft onder de seconde, "Sla over" staat er vanaf het eerste beeld.
3. Bij een zwakke uitkomst (weinig informatie, of geen match vanaf de helft van de punten) altijd de korte versie, zonder winnaar die omhoog schuift. Geen opbouw naar iets wat we niet waarmaken.
4. Het percentage blijft, maar staat nooit los: altijd met "x van y punten" en de balk, en nergens het woord kans of zekerheid. Het onderzoek raadt percentages af omdat ze als schoolcijfer of als schijnprecisie lezen; dat bewijs is indirect, en onze eigen Reviewers noemden het verdiende percentage juist sterk. Percentage tegenover alleen punten is iets om later te meten.
5. Hoofdkaart: hooguit drie redenen en één eerlijk voorbehoud in beeld, de volledige weging daaronder uitklapbaar.
6. Overgang van rekenmoment naar kaart vloeiend, met View Transitions waar de browser het kan en een gewone overgang als terugval.
7. Fase 6 test ook op een vier keer vertraagde processor en met een schermlezer.

**Uitkomst ronde 3.** Gebouwd en nagekeken: B duurt 3,2 seconden (herhaling en zwakke uitkomst 0,9), A 3,3. Een derde Reviewer, alleen beelden, zei "dichtbij, nog niet" om vier punten, die daarna zijn opgelost:
- *"Hoogste score" klopte niet* als een parfum zonder prijs hoger scoort. Het label is nu "Hoogste score, direct te koop".
- *De trechter telde niet overal gelijk.* Rekenmoment en uitkomst tonen nu dezelfde vier aantallen: alle parfums, om te wegen, binnen budget, direct te koop. De engine geeft de lijst kandidaten mee (`trechterLeden.kandidaten`).
- *Rekenmoment te druk.* Geen legenda en geen sorteren meer: twee weegstappen van 0,8 seconde, de hoogste rij licht op en loopt door in de kaart.
- *Kaart 2 en 3 toonden geen verschil.* Ze heten nu "Anders dan [nummer 1]" en tonen per afwijkend criterium de punten naast die van nummer 1.

Na deze laatste ronde is er niet opnieuw gereviewd; dat gebeurt in fase 6 op de echte wizard. Niet overgenomen van de Reviewer: "veilige, bekende keuze" bij weinig informatie (meet de engine niet) en het weglaten van de regels "boven je budget".

**Voor de resultaatkaart (onderzoek B):**
- *Melding over commissie op het resultaatscherm zelf,* in gewone woorden en vóór de koopknop. Alleen op Over ons is volgens beide rapporten te weinig (reclame moet herkenbaar zijn waar je haar tegenkomt). Dit wijkt af van Toms besluit 4, dus Tom beslist. In ronde 3 staat een voorstel in beeld.
- *"Direct te koop" eerst valt samen met "waar wij aan verdienen".* Dat moet er eerlijk bij staan: bovenaan staat wat je nu kunt kopen, de hoogte van de commissie telt niet mee, en wat geen prijs heeft staat eronder met dezelfde score.
- *"Onafhankelijk"* staat op vijf plekken op de site (`build.py`). Vervangen door een feitelijke zin; een toezichthouder leest dat woord streng.
- *Geen doorgestreepte prijzen* of kortingen uit de feed. Het idee om de oude prijs uit de feed te tonen vervalt.
- *Prijs met datum* staat er al. Bij een maandelijkse feed is een prijs tot een maand oud; voorstel aan Tom: de feed dagelijks automatisch ophalen.
- *Foto's van de winkel* laden zonder verwijzer (`referrerpolicy="no-referrer"`).
- *Cadeautip over de verzegeling* (ruilen kan meestal alleen ongeopend): pas na controle van de voorwaarden van de winkel.

**Niet overgenomen:**
- Het rekenmoment helemaal schrappen (Gemini A, regel 6). We nemen de voorwaarden over, niet de conclusie.
- Getallen over andere gebruikers ("25 van 30 mensen"), "95% kans" en beoordelingen. Die gegevens hebben we niet.
- De top 3 afdwingen op onderling verschil. Dat verandert de ranking; hoort bij 3c en is Toms keuze.
- Meer winkels, proefmonsters en kleine flessen als vangnet. Toms besluit 3 staat; dit is de grootste kans voor later.
- Een live teller in de wizard en beelden van geurbronnen. Gokken, voor 3c of later.

## Fase 5: wizard en uitkomst opnieuw (gestart 9 december 2026)

Tom: "Ga door", met toestemming voor een flinke herziening: professioneel ontwerp, zoals Apple het zou maken. De vormgeving van de prototypes gold als schets; het gedrag is goedgekeurd.

**Besluiten van de dirigent:**
- De wizard wordt een eigen, gefocuste flow op `/wizard/`. De homepage krijgt een rustige hero met één knop daarheen. De stippenring, de opstartreeks, de zwevende stipjes en de tweekolommer vervallen.
- Eén signature-moment in de hele flow: het rekenmoment (B). De vragen zelf zijn stil en direct. A blijft bereikbaar via `/wizard/?rekenmoment=zeef`.
- Geen live teller tijdens de vragen. De zachte criteria filteren niet, dus een teller zou stilstaan of liegen.
- De gegevens gaan uit de HTML naar één los bestand dat de browser kan bewaren. De wizard praat alleen met `explain()`.

**Vragenlijst (fase 3c, voorstel; Tom keurt hem in de werkende wizard):** zes schermen, elk vanuit de ontvanger gesteld, elke smaakvraag met "Weet ik niet".
1. Voor wie: cadeau voor haar, cadeau voor hem, of voor mezelf.
2. Bekende geur (mag leeg, hooguit twee). Zonder bekende geur op hetzelfde scherm: welke kant mag het op (fris, bloemig, warm, houtig).
3. Karakter, hooguit drie.
4. Sterkte.
5. Moment, met het seizoen klein en optioneel eronder.
6. Budget in echte euro's: tot 40, tot 80, tot 150, of maakt niet uit.

Nog niet erin: een vraag bij gelijke stand, "net boven je budget" als eigen groep, en een signaal voor een veilige keuze. Die vragen eerst iets van de engine.

**Stand (9 december 2026):** gebouwd en twee keer gepoetst. `/wizard/` is een eigen flow van zes vragen op engine v2; de homepage heeft een rustige hero met echte aantallen. De gegevens staan in `dist/assets/data/bronnen.js` (624 KB, 106 KB gzip) en komen binnen terwijl de bezoeker vraag 1 leest; de homepage ging van 719 naar 20 KB. Op de uitkomst staat het parfum bovenaan: naam, percentage met punten, hoofdreden, prijs en knop passen op het eerste mobiele scherm, de commissieregel staat onder de knop en de trechter is dezelfde rij van vier getallen als in het rekenmoment. Controle met `tools/audit/wizard-check.js`: nul fouten op scenario 2, 3 en 4, mobiel en desktop.

Na de tweede Reviewer (oordeel: goed): vijf rijen in het rekenmoment, twee kleuren (inkt en teal, geen goud in de wizard), punten in de gewone letter, uitleg bij weinig informatie of een score onder 70% boven de kaart, en erbij gezegd dat het percentage naar beneden is afgerond. Gemeten met vier keer tragere processor: vloeiend, één frame van ongeveer 0,2 s bij de start van de berekening.

Niet overgenomen van de Reviewer: aftellende trechtergetallen (tussenstanden zijn geen echte aantallen) en automatisch doorgaan na één keuze (elk scherm werkt hetzelfde, ook met toetsenbord), het trechterlabel "voor haar" (het getal is iets anders) en "veilige keuze" bij weinig informatie (meet de engine niet).

Nog te doen: v1-functies en oude tests opruimen (Bouwer), test met vertraagde CPU en schermlezer, "onafhankelijk" op vijf plekken in `build.py` (wacht op Tom).

## Stijl: Glas en licht (besluit Tom, 9 december 2026)

Tom keurde de sobere versie van fase 5 af: "lelijk en basic", koopknop zonder kleur, en de wizard hoort in Home, niet op een aparte pagina. De logica blijft; de buitenkant gaat opnieuw. Uit twee stijlproeven (`prototypes/stijl-licht/`, `prototypes/stijl-avond/`) koos hij **Glas en licht**.

- Licht en luchtig, kaarten als matglas, teal knoppen met diepte, goud alleen voor de winnaar.
- Signatuur: de kleur van de geur. De vier geurfamilies (Bloemig, Amber, Fris, Houtachtig) hebben elk een vloeistofkleur, die terugkomt in het licht rond de fles en in de puntenbalk als glazen buisje.
- De wizard draait in de hero van de homepage: de hero is vraag 1 en groeit na een keuze ter plekke uit. `/wizard/` blijft alleen als doorverwijzing voor oude links.
- Stand (9 december 2026): doorgevoerd. Wizard in Home, alle zes vragen, rekenmoment en uitkomst, parfumpagina's (met prijs, koopknop en commissieregel als het parfum te koop is) en de inhoudspagina's. Eén Reviewer-ronde op schoonheid gedaan en verwerkt (oordeel daarvoor: "net, met mooie onderdelen"); na die verwerking heeft geen Reviewer meer gekeken. Checker nul fouten, 34 tests, geen gebroken links.
- Engine: `puntenTonen` (punten op één decimaal, naar beneden) en het percentage volgt daaruit, zodat het na te rekenen is.
- "Hoe het werkt" beschrijft nu het echte rekenmodel en hoe we verdienen (concepttekst; Tom past aan naar eigen stem). Het antwoord in de veelgestelde vragen over gratis klopt weer.
- Feedback Tom (16 december 2026): richting goed. Wizard moet in het vak blijven met de site eromheen; minder kleurwaas; rustigere knoppen op desktop; uitleg moet laten zien dat er meer achter zit dan vier kleuren; drie tot vijf artikelen met één uitgelicht, plus lijstjes. Alles doorgevoerd.
- Nieuw: `uitleg.py` (uitlegblok, getallen uit `data/uitleg.json` via `tools/maak-uitleg.js`, bewaakt door een test), `artikelen.py` (vijf artikelen; tien zwakke korte gidsen verwijderd), `lijstjes.py` (vier lijstjes op regels, volgorde op prijs, opnieuw gemaakt bij elke bouw), `/privacy/` en `404.html`.
- "Top 10" is "Bekende geuren" geworden met een rij voor haar en voor hem: we hebben geen cijfers voor een rangorde. Tom mag dit terugdraaien.
- Voor livegang: domein koppelen (parfumpicker.nl toont nog de standaardpagina van de host), verse feed, Tom test koopknoppen en mail, akkoord op teksten.
- Nog te doen: Tom keurt stijl en vragenlijst; v1-functies opruimen; schermlezertest; "onafhankelijk" (wacht op Tom); variant A (zeef) is niet in de nieuwe stijl gezet.
- Les voor de dirigent: "Apple" is bij Tom rijk en verzorgd, niet kaal. Reviewers oordelen voortaan ook op schoonheid.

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

Onderzoek B is binnen: een uitleg op Over ons alleen is te weinig, en "onafhankelijk" is een risicowoord. Zie "Onderzoek A, B en C" hierboven. Tom beslist over de regel op het resultaatscherm.

### Nog nodig van Tom

- Nakijken in AWIN: stond er bij Create-a-Feed een productselectie aan? De feed van december is veel kleiner dan die van juli en Chanel ontbreekt (zie hieronder).
- Onderzoek D (gereedschap). A, B en C zijn binnen.
- Akkoord op de regel over commissie op het resultaatscherm, en op dagelijks ophalen van de feed.
- Later, in fase 3a: een account bij de gekozen statistiekdienst. Voorstel volgt na onderzoek B.

### Feed van december 2026

Ontvangen op 9 december, in `C:\ParfumIdee\Feeddec2026`. Het ontwerp van engine v2 staat in `docs/engine-contract.md`.

- 2.684 regels (juli: 17.896), waarvan 1.130 verschillende parfums van 63 merken. Chanel staat er niet meer in, Tom Ford grotendeels niet.
- Van de 336 oude kooplinks bestonden er nog 247. Daarvan wezen er 57 naar een ander parfum of een andere concentratie; die zijn weg. Na controle per geval zijn er nu 209 parfums te koop, waarvan 9 met een fles tot €40 en 119 tot €80.
- De beslissingen per koppeling staan in `data/koppelingen.json` en blijven gelden bij elke nieuwe feed.
- Prijs per flesmaat bij 93% van de regels, plus voorraad, levertijd en verzendkosten. Geen beoordelingen.

