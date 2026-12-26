# Backlog

Iris houdt dit bij. Bovenaan wat het meest oplevert. Per punt: wat, waarom (welke klik gebeurt nu niet), bron, en of het binnen haar mandaat valt of eerst naar Tom moet (hoofdstuk 3 van haar werkwijze). Het werkplek-tabblad Backlog leest dit bestand.

Geordend op 25 december 2026, herordend op 26 december (Athena). Eerste week met cijfers (18 t/m 24 december: 17 bezoekers, 0 kliks uit Google, 322 vertoningen op gemiddeld positie 23,7, 2 winkelkliks in Umami, 14 kliks bij AWIN).

**Scores.** I = impact (3: merkbaar meer bezoekers of winkelkliks), Z = zekerheid dat het helpt (3: zeker), M = moeite (1: een tekstje of een uur, 3: een hele run of meer). Volgorde op I + Z − M, met de seizoenskalender als harde grens. Bij 17 bezoekers per week is meer bezoekers uit Google het belangrijkste werk; conversie komt daarna.

**Seizoenskalender** (werkwijze hoofdstuk 6): Valentijn staat live (gids en twee lijstjes, blok vanaf 1 januari). Moederdag (9 mei 2027) online uiterlijk 28 maart. Vaderdag (20 juni 2027) online uiterlijk 9 mei. Black Friday 15 oktober, Sinterklaas 24 oktober, kerst half november.

## Nu

Herordend op 26 december 2026, op advies van Athena: het lek is dat er bijna niemand uit Google komt, dus pagina's op een vraag gaan voor de keuzehulp. Een gids krijgt moeite 3, maar weegt zwaarder omdat alleen gidsen nieuwe ingangen op een vraag maken. Keuzehulp en uitslag wachten tot er bezoekers zijn die ze gebruiken.

1. **Gids "Parfum voor een date"** (iris-seo, 26 december): zoekwoord "parfum voor een date", "parfum eerste date". Dekt ook wie voor zichzelf kiest rond Valentijn. Moet uiterlijk half januari live, zodat Google hem rond Valentijn kent. Schrijver, Redacteur, bouwer. I3 Z2 M3. Mandaat. Eerst in de volgende run.
2. **Seizoensblok Moederdag en twee gidsen erbij.** Het seizoen moet vóór 14 februari in seizoen.md, anders valt de site op het reserveblok. Foto voor lijstje moederdag-parfum: `bloemig-rozen` (iris-aanbod). Gids "Lentegeuren voor haar" (half februari, vult het gat na Valentijn) en gids "Parfum voor oma of schoonmoeder" (Moederdag; link naar de gids voor iemand die je niet goed kent). Vooraf: lijstje Moederdag standaard op bekende namen in plaats van goedkoopste eerst. I3 Z2 M3. Mandaat. Uiterlijk eind februari.
3. **AWIN tegen Umami: 11 kliks tegen 2** (week 19 t/m 25 december). Het cijferscript haalt bij AWIN alleen weektotalen op. Nodig: AWIN-kliks per dag en per clickref, en de koopknop per dag en per plek uit Umami. Het script staat in de datarepo (`scripts/iris-cijfers.mjs`) en is van Tom: gevraagd op 26 december. Tot dan beide getallen naast elkaar. I2 Z3 M1. Tom.
4. **Bestaande vraagpagina's die al vertoningen halen: titel op de vraag.** /cadeau-inspiratie/wat-betekent-edt-edp-parfum/ wordt "Eau de toilette of eau de parfum: wat is het verschil?"; ook parfum-cadeau-kiezen-zonder-kennis en warme-wintergeuren-voor-hem nalopen. Samen met de meting van merk in de h1 (rond 8 januari). I1 Z2 M1. Mandaat.
5. **Gids "Parfum voor een tienermeisje".** Geen seizoensgrens; eerst nagaan welke tienergeuren echt in de feed staan. I2 Z1 M3. Mandaat.
6. **Browsercontrole op zichtbaarheid.** De fout van 26 december (seizoenknoppen en parfumkaartjes verborgen door main.js) ving geen controle tot techniek wizard-check draaide. Een controle die nagaat dat de knoppen van vraag 5 en de kaartjes op Voor haar en Voor hem zichtbaar zijn, en een eigen attribuut voor de seizoensblokken in plaats van `data-seizoen` (build.py, main.js, seizoenblok-check). I2 Z3 M2. Mandaat.

**Keuzehulp en uitslag, als er minstens 25 uitslagen per week zijn** (drempel gekozen op 26 december; nu 5):

7. **Uitweg "Laat nu al de uitslag zien" wordt over het hoofd gezien** (proef 3; op 1280 bij vraag 2 onder de vouw). Een echte tweede knop, of de budgetknoppen direct na "Weet ik niet". Voor en na meten. I2 Z2 M2.
8. **"Meer ideeën" op de uitslag past bij de antwoorden.** Avond of winter: warme wintergeuren; kantoor: zachte geuren; laag budget: tot € 50; geen cadeaugids bij "voor mezelf". Audit 2.10. I2 Z2 M1.
9. **Seizoen en moment wegen te weinig in de engine.** *Poging van 25 december niet live:* de reviewer vond over 2430 combinaties 79 eerste keuzes buiten de gekozen richting (fris plus avond of uitgaan, laag budget). Oorzaak: de zware botsing op moment in `botsing()`; `zoekEerste` pakt dan een vervanger die de richting mist. Volgende stap: een vervanger als eerste keuze mag niet slechter scoren op richting of gelijkenis, met drie vaste tests (haar/fris/avond/tot 40; haar/fris/uitgaan/lente-zomer/tot 80; hem/fris/subtiel/avond/lente-zomer), en op /hoe-het-werkt/ "past het best" in plaats van "de meeste punten". Patch: `teams/iris/bestanden/engine-seizoen-moment-2026-12-25.patch` in de datarepo. Minstens een uur. I2 Z2 M3.
10. **Elke parfumnaam in lopende tekst een link** op de uitslag en Zo werkt het. Audit 2.3. I2 Z2 M1.
11. **Keuzehulp vraag 2: de richtingen** verschijnen pas na "Weet ik niet". Proef 3. I2 Z2 M1.
12. **Tellen welk lijstje en welke gids verkoopt** (slug in clickref en event). Audit 2.9. I1 Z3 M1.

## Daarna

Kort per punt: I, Z, M.

- Grote fles goedkoper dan een kleine in de repo-feed van 9 december (iris-aanbod, 26 december): Cool Water 75 ml 53,60 tegen 125 ml 29,99; CK One 100 ml 51,20 tegen 200 ml 39,99; Boss Bottled 50 ml 72,80 tegen 100 ml 58,99, en vier kleinere. Nakijken op de live pagina's; klopt het, dan zegt de maattip dat al. I1 Z1 M1.
- Na Valentijn: "2027" en "woensdag 10 februari" staan vast in de Valentijn-gids en de twee lijstjes; bijwerken voor 2028. I1 Z3 M1.
- Openingszin op parfumpagina's: op ongeveer 590 van de 738 valt het bijvoeglijk naamwoord weg omdat de geurregel eronder dezelfde richting noemt ("… is een geur voor hem"). Klopt, maar zegt de bezoeker weinig. Een zin die iets anders toevoegt (moment of seizoen uit de data). Reviewer, 25 december. I1 Z2 M1.

- Gidsen uit het oude gidsenplan, na punt 1, 2 en 5: vaderdag (uiterlijk 9 mei), man 50 plus, puberjongen, bruiloft als gast. Daarna zomergeuren en beste parfum onder € 50 voor hem en voor haar. I3 Z2 M3 per gids. Gids "parfum cadeau partner" niet (nee van Tom, 21 december).
- Uitslag bij "lijkt op Sauvage, maar net anders": één zin wat er anders is. I2 Z2 M2.
- Versieblok: bij Sauvage hebben Elixir en Parfum dezelfde regel. Een zin per versie uit de gids EDT/EDP. I2 Z2 M2.
- Delen ook op parfumpagina's en lijstjes. I1 Z2 M1.
- Telzin op de uitslag telt één geur te weinig als de eigen geur onder het budget valt (uitslag.js, tekortZin). I1 Z3 M1.
- "Voordeliger" staat soms boven een goedkopere keuze. Audit 3.1. I1 Z3 M1.
- Een maat boven het budget krijgt "Boven je budget". Audit 3.11. I1 Z3 M1.
- "Onze eerste keuze voor diegene" op een kale uitslag. Audit 3.13. I1 Z3 M1.
- Home eindigt met een knop naar de keuzehulp. Audit 3.14. I1 Z2 M1.
- Knopjes zonder merk bij vraag 2 ("Homme", "Y", "Si"). Audit 3.2. I1 Z3 M1.
- Op een uitslag voor jezelf staan soms nog "ze" en "je draagt"; van een parfumpagina is er geen weg terug naar de uitslag. Proef 3. I1 Z3 M2.
- tegenspraak.js vangt nog niet: "Voor winteravonden uit" (Crystal Noir bij elke dag), "vaak 's avonds de stad in" (The Most Wanted bij kantoor), "licht genoeg voor elke zomerdag" (Omnia Coral bij uitgaan), en de korte zinnen bij Andere keuzes. Dubbele zin bij Chloé Nomade. I2 Z2 M2.
- Uitslag: de andere keuzes passen soms niet bij de antwoorden (Flowerbomb "waar het mag opvallen" na gemiddeld en elke dag; CK One 200 ml voor een klassieke schoonmoeder). Hoort bij punt 7. I2 Z2 M3.
- "Passen ook, maar nu niet te koop" op de uitslag alleen bij weinig alternatieven, en niet op alfabet. Audit 3.4, proef 2. I1 Z2 M1.
- Teller in de keuzehulp beweegt niet bij vraag 3 tot 5. Audit 2.11. I1 Z2 M1.
- Zoeken met twee woorden ("frisse geur voor man", "valentijn vriend") kiest voor de tweede groep altijd de regel voor haar. I1 Z3 M1.
- Zoeken op een onbekende flanker ("sauvage intense") geeft alleen een losse-woordtip. Val terug op de naam. I1 Z2 M2.
- "50 ml" in het zoekveld wijst naar het lijstje tot € 50. Woorden die ontbreken: herenparfum, damesparfum, ysl, vanile, moder. I1 Z3 M1.
- Voor haar/hem: bij zoeken zonder resultaat blijft "Alle 110 geuren" staan; filterknop "Warm" tegen "Zoet en warm"; de richtingknoppen tonen niet welke aan staat. I1 Z3 M1.
- Flesfoto als `og:image` op parfumpagina's. Audit 3.6. I1 Z2 M2.
- /cadeau-inspiratie/ naar /lijstjes/ in plaats van /gidsen/index.html. Audit 3.7. I1 Z3 M1.
- Interne links zonder `index.html` (bijvoorbeeld `/parfums/ysl-libre-intense/index.html`). Werkt wel, maar twee vormen van hetzelfde adres. I1 Z2 M2.
- De keuzehulp heeft twee adressen (`/?voor=…` en `index.html?voor=…`). Eén vorm is netter voor delen en tellen. I1 Z2 M1.
- Zonder JavaScript werken de drie keuzes op Home niet: gewone links naar Voor haar en Voor hem. Audit 2.7. I1 Z3 M1.
- Vraag 4: één, twee en drie kringen in plaats van drie keer hetzelfde icoon. Audit 3.3. I1 Z2 M1.
- Keuzehulp: bij een gekozen geur zie je niet welke versie (EDT of EDP); op 390 worden twee lange namen erg kort. I1 Z2 M2.
- Keuzehulp op 1366 x 650: Volgende staat bij vraag 2 en 4 net onder de rand. I1 Z2 M2.
- "Voor mezelf" vraagt niet naar geslacht (deels opgelost met de keuze op de uitslag). I1 Z2 M2.
- Gidsen: de geuren staan bovenaan én onderaan. Onderzoek of één weg kan zonder kliks te verliezen. Pas met cijfers per plek. I1 Z1 M1.
- Op de telefoon (360 tot 479 px) valt het woordmerk weg naast de knop Keuzehulp. Kijk in Umami of de knop gebruikt wordt. I1 Z1 M1.
- Direct openen van /voor-hem/#sit-collega en /faq/#belgie op de telefoon verspringt eerst. I1 Z2 M2.
- `faq-open` telt mee als /faq/#belgie vanzelf opengaat. I1 Z3 M1.
- A/B: bezoekers bij wie de browser niets kan bewaren zitten altijd in a. Pas nodig als er een test loopt. I1 Z3 M1.
- Uitslag op de laptop: het koopblok staat alleen met CSS boven; voor schermlezers en Tab nog onder Zo ruikt het. I1 Z3 M2.
- Laptop: "Laat nu al de uitslag zien" bij vraag 2 onder de vouw op 1280 x 800. Hoort bij punt 5.
- Taal: "hebben we er nu 1" en "er nu 6 voor haar" lezen beter als "nog maar één geur" en "zes geuren voor haar". I1 Z3 M1.
- Geurverhalen: 94 van de 230 openen met "… in de topnoten", 112 gebruiken "als basisnoot". Varieer. Middennoot "meteen" tegen de uitlegregel (gucci-bloom, kenzo-homme, vr-bonbon, mugler-alien). Kromme zinnen bij acqua-di-gioia, girl-of-now-forever, versace-eros-edt. I1 Z2 M3.
- "cardamom" op de uitslag wordt niet vertaald (NOOT_WOORD). I1 Z3 M1.
- Kleine tegenspraak in de data: For Her "Duidelijk aanwezig" tegen "zacht"; Sauvage "Het hele jaar" tegen "van de lente tot in de herfst"; bij "lijkt op" heeft maar één kaartje een label. I1 Z3 M1.
- armani-adg-profondo staat als EDT, Profondo is een EDP. Acqua di Giò EDP: na de feedrun nakijken of de goede foto er staat (BP_1340905). I1 Z3 M1.
- Op tien parfumpagina's linkt dezelfde geur twee keer; bij Chance, Allure en Miss Dior linkt alleen het eerste woord. I1 Z3 M1.
- Uitslag: "Prijs van 9 december" terwijl de feed nieuwer zou moeten zijn. Nakijken of de prijsdatum uit de feed goed meekomt. I1 Z2 M1.
- Kop op 320 px is 6 px te breed; op Home vanaf 1000 px staat het menu dichter op het logo. I1 Z3 M1.
- 404 op een dieper adres: vaste paden. Audit 3.8. I1 Z3 M1.
- Escape sluit het mobiele menu. Audit 3.12. I1 Z3 M1.
- Korte linkvorm in gidsen (`[tekst](gids:slug)`, `[tekst](pagina:over-ons)`) zodat een tikfout bij het bouwen opvalt. Uit site-wensen. I1 Z3 M2.

## Vervallen of al gedaan

- Home-blok "Welk parfum past bij mij?": live op 26 december (uit punt 4 van 25 december).
- Fout seizoenknoppen en parfumkaartjes onzichtbaar (sinds 974224b): hersteld op 26 december, 848a71d.
- Kapotte link /parfums/chanel-allure-edp/ uit de dagcheck van 25 december: de pagina bestaat live, loos alarm.
- Seizoenen tussen twee bouwen: live op 26 december. De bouw zet alle komende seizoenen verborgen in de HTML, main.js toont het blok bij de datum van de bezoeker, de bouw rekent met Amsterdam.
- Titeluitzondering "Armani Stronger With You Intensely EDP: noten en prijs": live op 26 december (uit punt 4).
- Valentijn: laatste besteldag in de gids en de twee lijstjes (woensdag 10 februari): live op 26 december.
- Seizoensblok na Kerst: live op 25 december, "Warme geuren voor de rest van de winter" tot en met 3 januari.
- Zoekwoordenronde op de 322 vertoningen (iris-seo, 25 december): merk in de h1, openingszin met volle naam, vaste meta-omschrijving met prijs. Live op 25 december.
- Gids en lijstje voor Moederdag: live op 25 december.

- Titel van parfumpagina's met "| ParfumPicker.nl" (audit 3.9): vervalt. De titel is bewust zonder sitenaam (build.py, hooguit 59 tekens) zodat de parfumnaam heel blijft in Google.
- Chanel vervangen in de gidsen: niet nodig. Geen gids of lijstje noemt Chanel (nagekeken 25 december).
- Seizoensblok dat Iris in `inhoud/` kan wisselen: bestaat (`inhoud/seizoen.md`).
- Kapotte link naar `/parfums/ysl-libre-intense/index.html` uit de dagcheck van 25 december: de pagina staat live, het was een misser van de dagcheck.

## Eerst naar Tom

- **Over ons zonder gezicht.** Eén zin over wie ParfumPicker maakt. Audit 3.13. Tom beslist wat er over hem op de site komt.
- **Koopknop na een budgettik (390x664).** Zonder budget in het adres zakt de koopknop na een tik op een budget naar 626–684 door de regel "De 30 ml kost ...". Oplossen door die regel korter of naast de prijs te zetten. Mag Iris zelf (geen hoofdstuk 3); staat hier nog van review 7. I2 Z3 M1, hoort eigenlijk bij Nu.
- **Wie-vraag blijft staan na een keuze, en de kop "Fris, bloemig, zoet en warm of houtig" leest stroef.** (review 6). Mag Iris zelf. I1 Z2 M1.
