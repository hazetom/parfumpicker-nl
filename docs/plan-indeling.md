# Indelingsplan ParfumPicker

20 december 2026. Voor de bouwer die de pagina's opnieuw indeelt. Dit plan zegt per pagina wat erop staat, in welke volgorde, met welke tekst en wat we meten. Stijl en onderdelen blijven zoals ze nu zijn (inktblauw #1B2340, goud, Instrument Serif en Plus Jakarta Sans, de bestaande kaartjes en koopblokken). Teksten voor de site staan er letterlijk in en volgen `docs/stem.md`. Getallen tussen accolades, zoals {110}, rekent build.py uit bij het bouwen; tik ze nooit vast.

## Wat we uit het onderzoek halen

Douglas, Notino, ICI Paris XL, Sephora, Coolblue, Wirecutter en Tweakers blokkeren automatisch ophalen. Wat daarover staat, komt uit zoekresultaten en algemene kennis. Parfumado en de Consumentenbond zijn wel bekeken. "Onderzoek" verwijst naar de stukken in `C:\ParfumIdee\Onderzoeken\`.

1. **Eén eerste keuze plus twee of drie andere met een eigen rol** werkt beter dan één winnaar of een lange lijst. Wie maar één optie ziet, gaat elders zoeken (Mochon 2013, onderzoek "Gedragswetenschappelijk ontwerp" 2.3; Wirecutter: eerste keus, budgetkeus, upgrade).
2. **Te veel keuze verlamt vooral bij een moeilijke keuze en een onbekende smaak** (Chernev 2015, onderzoek 2.2). Dat is de cadeaugever. Dus Voor haar en Voor hem beginnen met ingangen, de volle lijst komt daarna.
3. **Gevers kiezen voor het uitpakken, ontvangers voor het dragen** (Galak, Givi en Williams 2016; Yang en Urminsky 2018). Onze situatieteksten en "Deze geur als cadeau" sturen op dragen.
4. **Ontvangers waarderen het als de gever uitgaat van wat zij al mooi vinden** (Gino en Flynn 2011). Overal: begin bij wat diegene nu draagt, met een knop "Start de keuzehulp met {naam}".
5. **"Omdat je dit koos" wekt vertrouwen, een score niet** (onderzoek 4.1 en 4.4). Bevestigt: geen getallen in de uitslag.
6. **Een concrete beschrijving van de geur maakt blind kopen minder spannend** (Argyanti 2025, onderzoek "Doorklik en aankoop"; Krishna over "smellizing"). Dus één geurregel op elk kaartje en een foto van wat je ruikt bij de geurrichtingen.
7. **Vier ingangen: voor wie, budget, gelegenheid, smaak** (Uncommon Goods, cadeaugids van bol, Etsy; Parfumado zet de vier geurfamilies als tegels op Home).
8. **Een categoriepagina begint kort, lange tekst staat onderaan** (Douglas, ICI Paris XL).
9. **Snelfilters in woorden van de situatie**, niet van specificaties (Consumentenbond). Bij ons "voor op kantoor", niet "sillage: intiem".
10. **Eerste scherm van een product: maten met prijs, knop en korte kenmerken** (Notino, Sephora).
11. **Levertijd en verzendkosten bij de knop verhogen de doorklik; verrassende kosten jagen weg** (onderzoek "Doorklik en aankoop", Baymard). De feed heeft beide, dus we tonen ze.
12. **Een affiliatemelding in gewone taal bij de link is verplicht en geeft vertrouwen** (Reclamecode, ACM; onderzoek 4.5).
13. **Een datum en een regel over hoe er gekozen is** (Wirecutter, Tweakers). Bij ons "Prijs van {datum}" en "Zo kozen we" bij elk lijstje.
14. **Een lege uitslag noemt het filter dat de lijst leegmaakt en laat je alleen dat filter weghalen**, met altijd een uitweg (algemeen patroon). Bij ons de keuzehulp.
15. **Schaarste werkt kort, maar kost vertrouwen als het niet klopt** (onderzoek "Doorklik en aankoop"). Wij gebruiken het niet, ook al staat de voorraad in de feed.

## Volgorde van bouwen

| Stap | Wat | Waarom eerst |
|---|---|---|
| 1 | **Gedeelde onderdelen:** nieuwe namen (Gidsen, "Start de keuzehulp"), de nieuwe metingen via `PPMeet` (zie Wat we meten), het nieuwe parfumkaartje, `inhoud/bekende-namen.md`, de korte geurregel met terugval | Alles hieronder gebruikt ze |
| 2 | **Voor haar en Voor hem**, prioriteit 1 | Grootste gat, en de pagina's waar Google mensen het eerst heen stuurt |
| 3 | **Parfumpagina**, prioriteit 1 | 209 pagina's die in Google staan; prijs en knop moeten in het eerste scherm |
| 4 | **Zoeken in de kop** | Nodig voor Voor haar, Voor hem en 404 |
| 5 | **Uitslag**, prioriteit 1 | Kleine ingrepen, groot effect op de koopklik |
| 6 | **Home**, prioriteit 1 | |
| 7 | **/gidsen/ met doorverwijzingen**, gids en lijstje, prioriteit 1 | |
| 8 | Overzichten, Zo werkt het, FAQ, 404 | |
| 9 | Alle prioriteit 2, daarna prioriteit 3 | |

Parallel vanaf stap 1, schrijfwerk in porties zoals bij de geurverhalen: het veld `kort` en het veld `als_cadeau` in `data/verhalen.jsonl` voor de 209 parfums die te koop zijn. Elke portie door `scripts/check_stem.py`, en een Opus-lezer leest één op de vijf.

---

## Gedeelde onderdelen

### Kop en menu
- **Desktop:** logo, dan Voor haar · Voor hem · Lijstjes · Gidsen · Zo werkt het, dan het zoekveld, dan de knop **Start de keuzehulp**. Vanaf 1280 px breed staat het zoekveld open (220 px). Tussen 900 en 1279 px is het een loep; klik je erop, dan schuift het veld over het menu heen. Zo breekt het menu niet meer af op een laptop.
- **Telefoon:** logo, loep, Menu. De loep opent het menuscherm met de cursor al in het zoekveld. In het menuscherm staan van boven naar beneden: het zoekveld, de vijf links, de knop **Start de keuzehulp** en het blok van het seizoen (uit `inhoud/seizoen.md`, zie Home).
- Op Home scrolt de knop naar het vak. Op andere pagina's gaat hij naar `/#vak`.

### Zoeken op de hele site
- **Gegevens:** build.py schrijft `assets/data/zoek.json` met alle 752 parfums (id, naam, merk, voor wie, prijs vanaf of leeg, te koop ja of nee) plus de titels en adressen van gidsen en lijstjes. Ongeveer 60 KB. Het bestand laadt pas als iemand het veld aanraakt.
- **Zoeken:** hoofdletters, accenten, apostrof en koppeltekens tellen niet mee ("acqua di gio" vindt Acqua di Giò). Elk woord moet het begin zijn van een woord in de naam of het merk. Volgorde: naam begint met de zoekterm, dan merk, dan de rest. Binnen elke groep staat wat te koop is eerst. Gebruik dezelfde functie als het zoekveld in vraag 2 van de keuzehulp.
- **Lijst onder het veld:**
  - **Parfums**, hooguit zes: klein fotootje, naam, merk, en "vanaf € 34,95" of grijs "Nu niet te koop".
  - **Merk**, als de term een merk is: "Alle geuren van Dior voor haar ({8})" en "voor hem ({6})". Die gaan naar `/voor-haar/?merk=dior`.
  - **Gidsen en lijstjes**, hooguit drie.
- **Bediening:** pijltjes, Enter en Esc, als combobox. De ARIA-opbouw van vraag 2 kun je hergebruiken.
- **Label en placeholder:** label (onzichtbaar) "Zoek een parfum op naam of merk", placeholder "Zoek op naam of merk".
- **Niets gevonden:** "Geen parfum gevonden met ‘{term}’. Kijk of het anders gespeld wordt, of laat [de keuzehulp](/#vak) zoeken." Lijkt de term op een merk (hooguit twee letters verschil), dan erboven: "Bedoel je {Merk}?"
- Zonder JavaScript is het veld verborgen.

### Het parfumkaartje (Voor haar, Voor hem, lijstjes, zoeken, vergelijkbaar)
- **Wat erop staat:** productfoto, merk, naam, één regel hoe het ruikt, "Vanaf € 34,95 · 30 ml" en een knop **Bekijk bij ICI Paris XL**. Is het kaartje smaller dan 180 px, dan wordt de knop **Naar de winkel**.
  - Foto en naam gaan naar de parfumpagina.
  - De knop gaat via AWIN naar de winkel, met `rel="sponsored nofollow noopener"` en `target="_blank"`. Maak de link met `winkel_link(url, plek)`, zodat de plek als clickref meegaat (zie `docs/metingen.md`).
- **Hoe-het-ruikt-regel:** het nieuwe veld `kort` in `data/verhalen.jsonl`. Hooguit acht woorden, zonder punt aan het eind, bijvoorbeeld "Warm en kruidig, met leer en hout". Zolang dat veld leeg is, maakt build.py de regel zelf: het bijvoeglijk naamwoord van de familie (`FAMILIE_BIJV`), daarna "met" en de eerste twee hartnoten. Bijvoorbeeld "Bloemig, met jasmijn en roos".
- **Geen labels als "bestseller", "populair" of "nieuw".**
- **Zonder prijs** (alleen bij zoeken en vergelijkbaar): geen knop, en grijs "Nu niet te koop".
- **Geen foto:** het flesje met de naam dat main.js al tekent.

### Regel over de vergoeding
- Bij elke koopknop, of één keer boven een rij kaartjes met knoppen: "Koop je via een knop naar de winkel, dan krijgen wij een klein bedrag. Jij betaalt hetzelfde, en de volgorde verandert er niet door."
- In het koopblok blijft de bestaande zin `COMMISSIE` staan.

### Koopbalk op telefoon (prioriteit 2)
- Op de parfumpagina en de uitslag komt onderin een vaste balk zodra het koopblok uit beeld is: naam, prijs van de gekozen maat, en een knop **Bekijk bij ICI Paris XL**.
- De balk verdwijnt weer als het koopblok in beeld komt, of als het toetsenbord open is.
- De balk volgt de maat die in het koopblok gekozen is (`maat.js`).

### De keuzehulp starten vanaf een andere pagina
- **Adressen, die `adres.js` nu al begrijpt:**
  - `/?voor=haar&stap=2#vak`: voor wie is al ingevuld, de keuzehulp begint bij vraag 2.
  - `/?voor=hem&moment=kantoor&stap=2#vak`: het moment staat al aangevinkt als de bezoeker bij vraag 5 komt.
  - `/?voor=hem&budget=60&stap=2#vak`
  - `/?voor=hem&geur={id}&stap=3#vak`: met een bekende geur, vanaf de parfumpagina.
- **Herkomst:** voeg `&van={plek}` toe. wizard.js leest die waarde bij het laden, geeft hem mee aan `wizard-gestart` en laat hem weg uit het adres. Let op: `wizard-gestart` telt nu een adres met antwoorden niet als start (dat is een gedeelde link). Een adres met `van` is wel een start, ook al staat `voor` er al in.

### Namen
- "de keuzehulp", nooit wizard, tool of "Vind een parfum". In schermtekst ook niet "quiz" of "test".
- "Gidsen" met adres `/gidsen/`.
  - Elk oud adres onder `/cadeau-inspiratie/` krijgt een doorverwijspagina zoals `/wizard/` nu heeft: canonical naar het nieuwe adres, `location.replace` en meta refresh.
  - Sitemap, interne links, `inhoud/LEESMIJ.md` en `inhoud/over-ons.md` gaan mee. In `[tekst](/cadeau-inspiratie/...)` wordt dat `/gidsen/...`.
- "Lijstjes" blijft.

---

## Home `/` · prioriteit 1

**Voor wie en waarmee:** iemand die een parfum zoekt, meestal voor een ander, en die via Google, een gedeelde link of een advertentie binnenkomt. Typische zoekopdrachten: "parfum kiezen", "welk parfum past bij mij", "parfum cadeau", "parfumtest", "parfumpicker".
**Doel en hoofdklik:** de keuzehulp beginnen (`wizard-gestart`).

**Blokken, van boven naar beneden**

1. **Het vak met de keuzehulp.** Blijft zoals het is, kop en vragen ook. Alleen de nieuwe metingen erbij (zie Meten).
2. **Zelf rondkijken (nieuw).**
   Kop: **Zelf rondkijken, zonder vragen**. Zin: "Alle geuren die je nu kunt bestellen, met foto en prijs."
   Vier tegels met een foto, een titel en een regel eronder:
   - **Parfum voor haar**, "{110} geuren, van fris tot warm"
   - **Parfum voor hem**, "{99} geuren, van fris tot houtig"
   - **Tot € 50**, "Bekende namen voor een kleiner budget" (naar het lijstje `parfum-tot-50-euro`)
   - **Lijstjes**, "Rijtjes per seizoen en gelegenheid"

   Telefoon: twee bij twee. Desktop: vier naast elkaar, laag. Zo blijft de keuzehulp het grootste ding op de pagina.
3. **De uitlegvideo.** Blijft. De kop "Zo werkt ParfumPicker" wordt **Zo werkt de keuzehulp**. De zin wordt "Twintig seconden: zes korte vragen, en je ziet welke geur we zouden nemen." De link blijft "Meer over hoe we kiezen".
4. **Het blok van het seizoen.**
   - Kop en zin komen uit het nieuwe bestand `inhoud/seizoen.md`, met de velden `kop`, `zin`, `lijstjes` (de slugs van de lijstjes, in volgorde), `foto` en `tot` (een datum).
   - Iris houdt dat bestand bij. Is de datum `tot` voorbij en staat er geen nieuw seizoen klaar, dan valt het blok terug op **Lijstjes om uit te kiezen** met de nieuwste drie lijstjes. Zo staat er nooit "feestdagen" in februari.
   - Nu: kop **Cadeau-ideeën voor de feestdagen**, zin "Lijstjes met wat er nu te koop is, voor onder de boom.", tot 31 december.
   - Daarna: kop **Parfum voor Valentijnsdag**, zin "Voor een avond samen, voor haar en voor hem.", tot 14 februari. Dat lijstje moet Iris nog maken.
5. **Bekende namen.**
   - Kop **Bekende namen, met wat ze nu kosten**. Zin: "Geuren die je vast weleens bent tegengekomen." De tabs Voor haar en Voor hem blijven.
   - Het laatste kaartje wordt "Alle {110} geuren voor haar" en gaat naar `/voor-haar/#alle`.
   - De volgorde komt uit `inhoud/bekende-namen.md` (zie Voor haar, blok 5).
6. **Gidsen.**
   - Kop **Gidsen over parfum kiezen en geven**, link "Alle gidsen".
   - Eén uitgelicht groot, vier klein, zoals nu.

**Telefoon en desktop:** de volgorde is overal hetzelfde. Op telefoon worden de bekende namen en de kleine gidsen een rij om opzij te vegen.

**Randgevallen**
- Minder dan drie lijstjes voor het seizoen: vul aan met de nieuwste lijstjes.
- Een bekende naam niet meer te koop: die slaat de build over en het volgende kaartje schuift door. Zijn er minder dan vier over, dan verbergt de build de tab.

**Meten:** `wizard-gestart`, `wizard-verder`, `video-afgespeeld`, `ingang`, `naar-lijstje`, `naar-gids`, `kaart-home`.

**Prioriteit:**
1. Kopteksten vervangen, de namen Gidsen en keuzehulp.
2. Zelf rondkijken, en het seizoensblok uit `inhoud/seizoen.md`.
3. Het seizoen dat vanzelf terugvalt als de datum voorbij is.

---

## Voor haar `/voor-haar/` en Voor hem `/voor-hem/` · prioriteit 1

Hieronder de tekst voor haar. Waar hem anders is, staat het erbij. Alle aantallen zijn de koopbare parfums met `geslacht` dames (haar) of heren (hem), plus unisex.

**Voor wie en waarmee:** iemand die een cadeau zoekt voor een vrouw of een man en nog geen naam in gedachten heeft. Of iemand die een naam kent en de prijs wil weten. Zoekopdrachten voor haar: "parfum cadeau vrouw", "parfum cadeau vriendin", "damesparfum", "parfum voor moeder", "lekkere damesparfum". Voor hem: "parfum cadeau man", "herenparfum cadeau", "parfum voor vader", "lekkerste herenparfum".
**Doel en hoofdklik:** de keuzehulp met voor haar al ingevuld. Tweede klik: de knop naar de winkel op een kaartje.

**Paginatitel:** "Parfum voor haar: {110} geuren met prijs, en hulp bij kiezen | ParfumPicker.nl".
**Beschrijving:** "Een parfum voor haar kiezen: ideeën voor je moeder, je partner of een collega, uitleg per geurrichting en alle {110} geuren die je nu kunt bestellen, met prijs."

### Blokken

**1. Kop met de belofte**
- H1 **Een parfum voor haar** (hem: **Een parfum voor hem**).
- Zin (sinds 20 december 2026, proef ronde 2: veel bezoekers zoeken voor zichzelf): "Een cadeau, of voor jezelf? Kies een geurrichting, of laat de keuzehulp een geur voor haar kiezen."
- **Rij korte knoppen** direct onder de zin: Zoet en warm (richting warm), Fris, Bloemig, Houtig, Zacht (sterkte subtiel). Een richting met minder dan drie geuren valt weg. Gewone links naar de filters (`data-ov-filter`): met JavaScript filtert overzicht.js de lijst en springt naar `#alle`, zonder JavaScript laadt de pagina met het filter. Meting: `ingang`, soort `kop`.
- Knop **Start de keuzehulp voor haar** naar `/?voor=haar&stap=2&van=voor-haar#vak`. Daaronder klein: "Voor wie weten we al. Nog vijf korte vragen, gratis en zonder account."
- Tweede link: **Naar alle {110} geuren** (springt naar `#alle`).
- **Telefoon:** geen grote foto; de knop staat in het eerste scherm. Wel een smalle fotostrook van 120 px hoog boven de kop.
- **Desktop:** de foto rechts, zoals `pagina_kop()` nu doet.

**2. Drie ideeën per situatie**
- Kop **Drie ideeën per situatie**. Zin: "Per situatie zeggen we waar je op kunt letten, met drie geuren die daarbij passen."
- **Telefoon:** een rij knoppen (Je moeder · Je partner · Een collega · Tot € 50) en één paneel tegelijk. Wisselen gaat zonder herladen.
- **Desktop:** vier vakken, twee bij twee.
- **Zonder JavaScript** staan alle vier de panelen onder elkaar.
- Elk paneel heeft een titel, de uitleg, drie kleine kaartjes (foto, naam, prijs) en twee links.

| Paneel | Uitleg (haar) | Links |
|---|---|---|
| **Voor je moeder** (hem: **Voor je vader**) | "Kies iets wat ze elke dag kan dragen: zacht en niet te zoet. Draagt ze al jaren hetzelfde parfum? Dan is iets in die richting een goed begin." | "Laat de keuzehulp kiezen" (`?voor=haar&stap=2&van=situatie-moeder`) |
| **Voor je partner** | "Weet je wat ze nu draagt, begin dan daar. Zo niet: een geur voor een avond samen mag wat meer opvallen, warm of bloemig." | "Bekijk geuren voor 's avonds" (`#alle` met `?moment=avond`), "Laat de keuzehulp kiezen" (met `moment=avond`) |
| **Voor een collega** | "Houd het licht. Een geur voor op kantoor ruik je van dichtbij, niet aan de andere kant van de kamer. Een kleine fles is genoeg." | "Bekijk geuren voor op kantoor" (`?moment=kantoor`), "Laat de keuzehulp kiezen" (met `moment=kantoor`) |
| **Tot € 50** | "Een goede geur hoeft niet duur te zijn. Kijk wel naar de maat: voor dit bedrag is het soms een fles van 30 ml." | "Bekijk het lijstje tot € 50", "Laat de keuzehulp kiezen" (met `budget=60`) |

Teksten voor hem:
- **Voor je vader:** "Draagt hij al jaren hetzelfde? Zoek dan iets wat daarop lijkt, maar net anders. Weet je het niet, begin dan bij iets fris of houtig voor elke dag."
- **Voor je partner:** "Weet je wat hij nu draagt, begin dan daar. Zo niet: iets warms voor de avond, met vanille of kruiden, mag wat meer opvallen."
- **Voor een collega** en **Tot € 50:** dezelfde tekst als voor haar.

**Hoe de drie voorbeelden gekozen worden.** build.py kiest ze uit `data/parfums.jsonl`, `data/aanbod.json` en `data/verhalen.jsonl`. Het parfum moet te koop zijn en een verhaal hebben. Daarna geldt per paneel:

| Paneel | Regel |
|---|---|
| Moeder | `moment` bevat dagelijks; `sillage` is intiem, licht of gemiddeld; `persoonlijkheid` bevat elegant, klassiek of verfijnd; vanaf hooguit € 100 |
| Vader | `moment` bevat dagelijks of kantoor; `sillage` is gemiddeld of sterk; `persoonlijkheid` bevat klassiek, verfijnd, elegant, volwassen of betrouwbaar; vanaf hooguit € 100 |
| Partner | `moment` bevat avond of uitgaan; `cadeau_gelegenheid` bevat valentijn of jubileum; `sillage` is gemiddeld of sterk |
| Collega | `moment` bevat kantoor; `sillage` is intiem, licht of gemiddeld; vanaf hooguit € 80 |
| Tot € 50 | vanaf hooguit € 50 |

Volgorde binnen een regel:
1. Eerst wat in `inhoud/bekende-namen.md` staat, in die volgorde.
2. Dan de goedkoopste.
3. Hooguit één per merk, en bij gelijke stand liever een andere `familie_sub`.

Wil Iris een voorbeeld vastzetten, dan kan ze per paneel tot drie ids noemen in `inhoud/situaties.md`. Die gaan voor, als ze nog te koop zijn.

**3. Geurrichtingen**
- Kop **Fris, bloemig, warm of houtig: zo ruikt elke richting** (hem: **Fris, warm of houtig: zo ruikt elke richting**).
- Zin: "Weet je welke kant haar smaak op gaat, begin dan hier. Je hoeft geen noten te kennen."
- Elke tegel heeft:
  - de geurkleur als strook;
  - een foto van wat je ruikt (citrus, bloemen, vanille en kaneel, hout);
  - de naam en de uitleg;
  - drie kleine kaartjes;
  - de link **Alle {n} frisse geuren**, naar `?richting=fris#alle`.

| Richting | Uitleg |
|---|---|
| Fris | "Citroen, bergamot, iets groens of zeelucht. Licht en schoon, zoals na het douchen. Fijn overdag en als het warm is." |
| Bloemig | "Roos, jasmijn, oranjebloesem. Van zacht en poederig tot vol en zoet. De meeste damesgeuren horen hierbij." |
| Warm | "Vanille, amber en kruiden zoals kaneel. Zoet en rond, op zijn best 's avonds en als het buiten koud is." |
| Houtig | "Ceder, sandelhout, soms wat leer. Droog en rustig, minder zoet dan de rest. Een beetje als een boswandeling." |

- **Regel:** `familie_hoofd` is gelijk aan de richting, met dezelfde vertaling als de engine (Fris, Bloemig, Amber voor warm, Houtachtig voor houtig). De volgorde is dezelfde als bij de situaties.
- **Een richting met minder dan drie koopbare geuren valt weg.** Voor hem is dat nu bloemig (er is er één), dus hem krijgt drie tegels. Dat rekent build.py zelf uit, zodat bloemig vanzelf terugkomt als het aanbod groeit.
- **Telefoon:** de tegels onder elkaar, foto links (96 px), tekst rechts, de drie kaartjes eronder als rij. **Desktop:** vier (of drie) kolommen.

**4. Bekende namen**
- Kop **Bekende namen voor haar**. Zin: "Geuren die je vast weleens bent tegengekomen, met wat ze nu kosten."
- Een rij van acht tot tien kaartjes. Op telefoon veeg je opzij, op desktop staan ze in twee rijen van vijf.
- Link: **Alle geuren, bekende namen eerst** (naar `#alle`).
- **Bron:** het nieuwe bestand `inhoud/bekende-namen.md` met twee lijsten ids, voor haar en voor hem.
  - Het vervangt `data/top10.json` en de lijsten `BEKEND_HAAR` en `BEKEND_HEM` in build.py. De keuzehulp leest dan dezelfde lijst.
  - Iris houdt het bij. Bovenin het bestand staat: "Namen die je in bijna elke parfumerie ziet. Geen verkoopcijfers."

**5. Lijstjes en gidsen erbij**
- Kop **Lijstjes en gidsen bij een cadeau voor haar**.
- Hooguit drie lijstjes, met `geslacht` dames of leeg, de nieuwste eerst, en hooguit twee gidsen met `voor: haar` of `voor: iedereen` (nieuw veld, zie Gids).
- Telefoon: een rij om opzij te vegen. Desktop: vijf kaartjes naast elkaar.

**6. Alle geuren** (anker `#alle`)
- Kop **Alle {110} geuren voor haar**. Na een richting gaat de kop mee ("28 zoete en warme geuren voor haar"; op de telefoon staat "geuren voor haar" op een eigen regel, zodat de kop altijd twee regels hoog is). Zin: "Allemaal nu te bestellen bij ICI Paris XL." (de rest van de uitleg stond er dubbel: het label en de knop Filters zeggen het al, en zo staat de eerste winkelknop na een tik op de telefoon nog in beeld).
- Een zoekterm in dit veld die een woord uit `data/zoekwoorden.json` is ("zoet", "vanille", "fris", "tot 60") geeft een regel "Zoete en warme geuren: 28" met één tik naar dat filter. Geeft de term niets op naam, dan is die regel het antwoord in plaats van "Geen geur gevonden". Per groep staat de naam in `lijst` in het JSON-bestand.
- **Zoekveld** binnen de lijst: label "Zoek op naam of merk", placeholder "Bijvoorbeeld Libre of Lancôme" (hem: "Bijvoorbeeld Sauvage of Hugo Boss").
- **Filters.** Je mag er meer kiezen binnen een groep. Een keuze die nu niets oplevert, valt weg. Tussen haakjes staat steeds het aantal dat je overhoudt.

| Filter | Keuzes | Data |
|---|---|---|
| Geurrichting | Fris, Bloemig, Warm, Houtig | `familie_hoofd` |
| Budget (één keuze) | Tot € 60, Tot € 80, Tot € 100, Alles | prijs vanaf, dezelfde stappen als de keuzehulp (`BUDGET_STAPPEN`) |
| Seizoen | Lente en zomer, Herfst en winter | `seizoen` |
| Wanneer | Elke dag, Op kantoor, 's Avonds, Uitgaan | `moment` |
| Sterkte (prioriteit 3) | Subtiel, Gemiddeld, Opvallend | `sillage` volgens `STERKTE_KLASSEN` |
| Merk (alleen via het adres en vanuit zoeken) | | `merk` |

- **Volgorde:** Bekende namen eerst (standaard), Prijs laag naar hoog, Prijs hoog naar laag, Naam A tot Z. Bij "Bekende namen eerst" komt na de lijst uit `inhoud/bekende-namen.md` de rest op naam.
- **Boven de kaartjes:**
  - "{24} geuren", als live gebied voor een schermlezer;
  - de gekozen filters als knopjes met een kruisje;
  - **Alles wissen**;
  - de regel over de vergoeding.
- **Kaartjes:** het parfumkaartje. De eerste 24 staan in beeld, daaronder **Toon er nog {86}**.
- **Telefoon:** zoekveld, dan een balk met **Filters** (met het aantal gekozen filters) en **Volgorde**.
  - Filters opent een paneel van onderen, met kop "Filters" en onderaan **Toon {24} geuren**.
  - De kaartjes staan twee naast elkaar.
- **Desktop:** zoekveld en vier filterknoppen met een uitklaplijst in één rij, rechts Volgorde. Vier of vijf kaartjes naast elkaar.
- **Techniek:**
  - Alle kaartjes staan als HTML in de pagina, met `data-`velden voor richting, prijs, seizoen, moment, sterkte, merk en bekend.
  - Een klein script (`overzicht.js`) filtert en sorteert zonder herladen en zet de keuzes in het adres met `replaceState`, bijvoorbeeld `?richting=fris&budget=60&sort=prijs`. Zo werken delen, de terugknop en de links vanuit de situaties.
  - Zonder JavaScript zie je alle kaartjes, met bekende namen eerst.

**7. Vragen**
- Kop **Vragen over een parfum voor haar** (hem: **Vragen over een parfum voor hem**). Uitklapbaar, zoals de FAQ.

Voor haar:
- **Ik weet niet welk parfum ze nu draagt. Wat dan?**
  "Kies dan iets wat bijna niemand tegenstaat: niet te zwaar, niet te zoet, iets voor overdag. Weet je hoe je haar zou omschrijven, laat de keuzehulp dan meedenken. Die werkt ook als je bij de geur ‘Weet ik niet’ kiest."
- **Welke maat geef ik?**
  "Twijfel je over haar smaak, neem dan de kleinste fles. Weet je het zeker, dan is 50 ml een mooi cadeau. Kijk wel even naar de maten: soms kost een grotere fles bijna hetzelfde."
- **Eau de parfum of eau de toilette?**
  "Een eau de parfum is steviger en blijft langer. Een eau de toilette is lichter, fijn voor overdag en op kantoor. Meer daarover in [de gids over EDT en EDP](/gidsen/wat-betekent-edt-edp-parfum/)."
- **Wat als ze het niet lekker vindt?**
  "Laat de fles dicht en bewaar de bon, dan is ruilen het makkelijkst. Hoe dat bij ICI Paris XL gaat, lees je op hun site. In [deze gids](/gidsen/parfum-gekregen-niet-lekker/) staat wat ze verder kan doen."
- **Waarom staan hier niet alle parfums?**
  "Hier staan alleen geuren die je nu kunt bestellen. We kennen er meer, {752} in totaal. Die vind je met het zoekveld bovenaan, ook als ze nu niet te koop zijn."
- **Hoe bepalen jullie de volgorde?**
  "Bovenaan staan bekende namen: geuren die je in bijna elke parfumerie ziet. Dat lijstje houden we zelf bij, het zijn geen verkoopcijfers. Je kunt ook op prijs sorteren. Wat wij aan een parfum verdienen, telt nergens mee."

Voor hem zijn er twee vragen anders. De eerste vervangt de vraag over wat ze nu draagt, de tweede komt erbij:
- **Hij draagt al jaren hetzelfde. Moet ik iets anders geven?**
  "Dat hoeft niet. Je kunt dezelfde geur geven, of iets wat erop lijkt maar net anders is. Vul zijn parfum in bij de keuzehulp, dan zoeken we geuren die in de buurt komen en laten we zijn eigen geur weg."
- **Is een sterke geur een goed cadeau?**
  "Alleen als je weet dat hij dat mooi vindt. Bij twijfel is een geur die je van dichtbij ruikt makkelijker. Die kan hij overal dragen, ook op kantoor."

**8. Slot**
- Kop **Laat de keuzehulp een geur voor haar kiezen**. Zin: "Vijf korte vragen. Daarna zie je welke geur we zouden nemen, en waarom."
- Knop **Start de keuzehulp voor haar** (`van=voor-haar-slot`).

### Lege toestanden en randgevallen
- **Filters zonder uitkomst:**
  - Kop "Niets dat bij al deze keuzes past".
  - Zin: "Met {Houtig} en {Tot € 60} samen vinden we geen geur voor haar. Haal er één weg:"
  - Per gekozen filter een knopje dat alleen dat filter weghaalt, met het aantal dat je dan krijgt, bijvoorbeeld "Zonder Houtig ({12})".
  - Daaronder **Laat de keuzehulp zoeken**.
- **Zoeken zonder uitkomst in de lijst:** "Geen geur voor haar gevonden met ‘{term}’." Daaronder, als het zo is:
  - "Bij Voor hem staat wel {Naam}." (link)
  - "We kennen {Naam}, maar die is nu niet te koop. [Bekijk geuren die erop lijken]({parfumpagina}#lijkt-op)."
  - In alle andere gevallen: "Kijk of het anders gespeld wordt."
- **Een situatie met minder dan drie voorbeelden:** het paneel toont wat er is. Bij nul valt het paneel weg. Bij Tot € 50 geldt iets anders: zijn er voor dit geslacht minder dan drie geuren tot € 50, dan wordt het paneel **Tot € 60**, met de regel en de link naar `?budget=60`.
- **Een adres met onbekende filterwaarden** (`?richting=paars`): die negeer je.
- **De prijs in de winkel is veranderd:** het kaartje toont de prijs van de laatste build. Onder de lijst staat klein: "Prijzen van ICI Paris XL van {datum}."
- **Snelheid op telefoon:** alleen de eerste 24 foto's laden meteen, de rest pas als je scrolt (`loading="lazy"`).

**Meten:** `wizard-gestart` (van voor-haar of voor-hem), `ingang`, `kaart-overzicht`, `filter-gebruikt`, `filter-leeg`, `sorteren`, `zoeken`, `faq-open`, `koopknop` (plek overzicht), `naar-lijstje`, `naar-gids`.

**Prioriteit:**
1. Kop met de knop naar de keuzehulp, alle geuren met zoeken, filters en volgorde, de kaartjes met de geurregel en de knop, en de lege toestanden.
2. Situaties, geurrichtingen, bekende namen en vragen.
3. Lijstjes en gidsen erbij, het filter sterkte, en voorbeelden vastzetten in `inhoud/situaties.md`.

---

## Parfumpagina `/parfums/{id}/` · prioriteit 1

**Voor wie en waarmee:**
- Iemand die een naam heeft en wil weten hoe het ruikt, wat het kost en of het een goed cadeau is.
- Iemand die een geur zoekt die lijkt op wat diegene al draagt.
- Mensen die via de uitslag, een lijstje of zoeken komen.

Zoekopdrachten: "{naam} {merk}", "{naam} prijs", "{naam} noten", "{naam} lijkt op", "{naam} cadeau", "wat lijkt op {naam}".
**Doel en hoofdklik:** de koopknop. Voor wie al weet wat diegene draagt, is de keuzehulp met deze geur de tweede klik.

**Paginatitel:** "{naam} van {merk}: zo ruikt het, prijs en geuren die erop lijken | ParfumPicker.nl".

### Blokken
1. **Eerste scherm.** Prijs en knop staan hier altijd, ook op een telefoon van 375 bij 667.
   - Bovenaan klein: "← Alle geuren voor {haar of hem}".
   - H1 met de naam. Daaronder "{merk}, {eau de parfum}".
   - Telefoon: een rij met links de foto (40 procent breed, hooguit 220 px hoog) en rechts de geurregel (`kort`) en "Vanaf **€ 67,20** voor 30 ml". Daaronder de knop over de hele breedte.
   - Desktop: links de foto, rechts naam, merk, geurregel en het hele koopblok.
2. **Kenmerken.** Een rij rustige labels uit de data:
   - geurrichting (Fris, Bloemig, Warm, Houtig);
   - sterkte (Subtiel, Gemiddeld, Opvallend);
   - seizoen ("Herfst en winter", of "Het hele jaar" bij drie of vier seizoenen);
   - moment ("'s Avonds", "Op kantoor").

   Op telefoon één regel die je opzij kunt vegen.
3. **Koopblok.** Zoals nu: maten als keuzerondjes, prijs, knop **Bekijk bij ICI Paris XL**, en daaronder in deze volgorde:
   - "Levertijd {1 tot 2 werkdagen}.", gevolgd door "Gratis verzonden." als `verzendkosten` 0 is, en anders door "Verzendkosten € {x}.";
   - "Prijs van {datum}.";
   - de regel over de vergoeding.

   Nieuw, de maattip: kost een grotere fles hooguit 10 procent meer dan een kleinere, dan staat er "De {100} ml kost nu bijna hetzelfde als de {50} ml." Kost hij minder, dan staat er "De {100} ml is nu goedkoper dan de {50} ml." Dat rekent build.py uit de feed; geen tip als het niet zo is.
4. **Zo ruikt het** (`zo_ruikt_het`) en **Past bij** (`past_bij`), zoals nu.
5. **Deze geur als cadeau (nieuw).**
   - Kop **Deze geur als cadeau**. Tekst uit het nieuwe veld `als_cadeau` in `data/verhalen.jsonl`: twee of drie zinnen over voor wie het een goed cadeau is, wanneer het een gok is, en welke maat je neemt als je twijfelt.
   - Voorbeeld bij Fahrenheit: "Een cadeau voor iemand die iets eigens durft te dragen. Draagt hij nu iets fris en lichts, dan is dit een flinke stap, en dan kun je beter met de kleinste fles beginnen. Voor een kerstavond of een etentje in de winter zit je goed."
   - Alleen feiten uit ons record en de verhalen. Zolang het veld leeg is, blijft het blok weg.
6. **Goed om te weten**, zoals nu.
7. **Noten:** top, hart en basis, rustig, zoals nu.
8. **Geuren die op {naam} lijken** (anker `#lijkt-op`).
   - Zin: "Alle vier nu te bestellen."
   - Vier parfumkaartjes uit `data/vergelijkbaar.json`.
   - Prioriteit 3: een label boven een kaartje als het echt klopt. "Voordeliger" als het minstens 15 procent minder kost. "Frisser", "Warmer", "Houtiger" of "Bloemiger" als `familie_hoofd` anders is; dat zijn dezelfde woorden als `FAMILIE_LABEL` in de engine.
9. **Zoek verder vanaf {naam}.**
   - Zin: "Draagt hij {naam} al? Dan zoekt de keuzehulp geuren die erop lijken en die hij nog niet heeft." (dames: "Draagt ze ...")
   - Knop **Start de keuzehulp met {naam}**, naar `/?voor={hem of haar}&geur={id}&stap=3&van=parfum#vak`.
   - Dit vervangt de kleine link `pf-match` en het slot "Twijfel je nog?".
10. **Staat ook in** (prioriteit 3): links naar de lijstjes waarin dit parfum staat en de gidsen die het noemen.
11. **Feiten:** klein onderaan, zoals nu.

### Randgevallen
- **Niet te koop** (543 pagina's, noindex):
  - In het eerste scherm staat in plaats van prijs en knop: "Nu niet te koop bij ICI Paris XL, de winkel waar wij mee werken. Hieronder staan geuren die erop lijken en die je wel kunt bestellen."
  - Knop **Bekijk geuren die erop lijken** (naar `#lijkt-op`), en daaronder de link **Start de keuzehulp met {naam}**.
  - De hoofdklik is hier dus een vergelijkbare geur.
- **Te koop maar nog zonder verhaal** (dat gebeurt bij nieuwe feedregels, zoals de 21 Chanel-parfums):
  - Geurregel, kenmerken, noten en koopblok staan er wel.
  - "Zo ruikt het" valt terug op de korte zin die er nu al is.
  - De pagina blijft noindex en staat niet in de sitemap tot het verhaal er is. Zo staat het nu ook in de code.
  - build.py meldt bij het bouwen hoeveel van zulke pagina's er zijn, zodat Iris weet welke verhalen ze moet schrijven.
- **Eén maat:** geen keuzerondjes en geen maattip.
- **Geen vergelijkbare geuren te koop:** blok 8 valt weg. Blok 9 blijft.
- **Foto laadt niet:** het flesje met de naam.

**Meten:** `koopknop` (plek parfum of koopbalk-parfum), `maat-gekozen`, `vergelijkbaar`, `wizard-gestart` (van parfum).

**Prioriteit:**
1. Eerste scherm met prijs en knop, levertijd en verzendkosten, de variant zonder prijs, en blok 9.
2. Deze geur als cadeau (nadat de porties `als_cadeau` geschreven zijn), kenmerken, maattip en koopbalk.
3. Labels bij vergelijkbaar en Staat ook in.

---

## Uitslag `/uitslag/` · prioriteit 1

**Voor wie en waarmee:** iemand die net de vragen heeft beantwoord, of iemand die een gedeelde link opent. Komt niet via Google (noindex).
**Doel en hoofdklik:** de koopknop van de eerste keuze. Tweede: een andere keuze bekijken.

De opbouw is goed en blijft: wat je vertelde met "Aanpassen", de eerste keuze, Zo ruikt het, Waarom deze bij hem past, het koopblok, Goed om te weten, de noten, de tip boven budget, Andere mooie keuzes, de regel over een voordeliger alternatief, en onderaan aanpassen, kopiëren en opnieuw beginnen. Wat verandert:

1. **Prijs en knop in het eerste scherm op telefoon.**
   - Direct onder naam en merk komt op telefoon een korte regel: "Vanaf **€ 67,20** voor 30 ml", met de knop **Bekijk bij ICI Paris XL** over de hele breedte.
   - De foto gaat op telefoon naar hooguit 38 procent van de schermhoogte.
   - Het volledige koopblok met maten blijft waar het staat. Op desktop verandert er niets, want daar staat het koopblok al in beeld.
2. **Koopbalk op telefoon** (zie Gedeelde onderdelen).
3. **Deze geur als cadeau.**
   - Het veld `als_cadeau`, na "Waarom deze bij hem past".
   - Alleen als `voor` haar of hem is, niet bij "voor mezelf".
4. **Wat als het tegenvalt.** Eén regel onder het koopblok: "[Wat je doet als het parfum toch niet bevalt](/gidsen/parfum-gekregen-niet-lekker/)". Dat neemt angst weg zonder iets te beloven wat de winkel niet belooft.
5. **Meer ideeën in deze richting.**
   - Na Andere mooie keuzes, kop **Meer ideeën in deze richting**: hooguit twee lijstjes en één gids.
   - Lijstjes passen als hun `geslacht` past (of leeg is) en hun `familie` gelijk is aan de familie van de eerste keuze, of als hun `max_prijs` het budget niet overschrijdt.
   - De gids komt uit een vaste koppeling:
     - koos de bezoeker "Weet ik niet" bij de geur, dan "Parfum cadeau geven aan iemand die je niet goed kent";
     - anders "Wat betekent EDT, EDP en parfum".
6. **Doorsturen.**
   - Naast "Link kopiëren" komt op telefoon **Stuur door**. Die opent het deelmenu van de telefoon (Web Share); de bezoeker kiest zelf de app en verstuurt zelf.
   - Bij kopiëren blijft "Gekopieerd" staan.
7. **Teksten in de lege toestanden** blijven, met één aanpassing. "Hier vonden we nu niets voor" wordt **Daar is nu niets voor te koop**, met de zin "Met deze antwoorden vinden we geen geur die je nu kunt bestellen. Vaak helpt een ruimer budget. Of kijk naar deze bekende namen." De knop blijft "Antwoorden aanpassen".

### Randgevallen
- **Een gedeelde link van weken oud:** de uitslag rekent opnieuw met de prijzen van vandaag. Dat is goed, maar de eerste keuze kan dan anders zijn dan wat de afzender zag.
  - Kan het adres de oude eerste keuze meegeven (nieuw veld `&gezien={id}`, gezet bij kopiëren en doorsturen) en wijkt die af van de nieuwe eerste keuze, dan komt bovenaan: "Sinds deze link gedeeld is, zijn de prijzen veranderd. {Naam} staat nu hieronder bij de andere keuzes." Staat die geur er niet meer tussen, dan wordt het: "... {Naam} is nu niet te koop."
  - Dat is prioriteit 3.
- **De tip boven budget is dezelfde geur als een andere keuze:** de engine sluit dat al uit. Houd de test erop.
- **Geen andere keuzes te koop:** het blok valt weg. De eerste keuze staat er dan alleen, met daaronder Meer ideeën in deze richting, zodat er toch iets te vergelijken is.

**Meten:** `uitslag`, `uitslag-leeg`, `koopknop` (plek uitslag-1 of koopbalk-uitslag), `uitslag-andere-keuze`, `tip-boven-budget`, `link-gekopieerd`, `gedeeld`, `naar-lijstje`, `naar-gids`.

**Prioriteit:**
1. Prijs en knop in het eerste scherm op telefoon, en de metingen.
2. Deze geur als cadeau, wat als het tegenvalt, koopbalk, en meer ideeën in deze richting.
3. Doorsturen, en de melding bij een oude link.

---

## Lijstje `/lijstjes/{slug}/` · prioriteit 1

**Voor wie en waarmee:** iemand die liever uit een paar kiest dan uit honderd, vaak met een budget of seizoen in het hoofd. Zoekopdrachten: "parfum onder 50 euro", "wintergeur dames", "parfum voor op kantoor", "warme herenparfum".
**Doel en hoofdklik:** de koopknop op een kaartje.

**Blokken**
1. **Kop.**
   - Titel en inleiding uit het bestand, "← Alle lijstjes". De foto staat alleen op de laptop, klein naast de titel (20 december 2026: zo staat Onze keuze in het eerste scherm).
   - Nieuw onder de inleiding, klein, als regel: "{9} geuren · voor haar · prijzen van {datum}".
   - Heeft het lijstje geen Onze keuze, dan staat hier een knop naar de keuzehulp.
2. **Zo kozen we (nieuw).** Eén regel die build.py maakt uit de kop van het bestand. Bijvoorbeeld: "In dit lijstje: damesgeuren uit de familie warm, voor de winter, die je nu kunt bestellen. De goedkoopste staat bovenaan."
3. **Onze keuze uit dit lijstje (nieuw, als het bestand het noemt).**
   - Twee nieuwe velden in de kop: `eerste_keuze` (een id) en `eerste_reden` (één of twee zinnen).
   - Klein label **Onze keuze uit dit lijstje** (geen h2: de knop moet in het bovenste blok staan, check_paden eis 1). Een kaartje met foto, merk, naam, prijs, de reden en de knop, direct onder de kop, in het eerste scherm op 390 x 844 en 1280 x 800.
   - Iris kiest, de build controleert of het parfum in het lijstje zit en te koop is. Zo niet, dan valt het blok weg en meldt de build het.
4. **De geuren.**
   - Het parfumkaartje; de ene zin is hier de `past_bij`-zin (waarom hij erin staat).
   - Boven de rij een filter: **Allebei / Voor haar / Voor hem** als het lijstje damesgeuren en herengeuren heeft (dan heeft elk kaartje ook een label), anders **Alle prijzen / Tot € ...** (stappen 40, 50, 60, 80, 100 waarbij er minstens drie overblijven). Daarnaast de keuze tussen **Goedkoopste eerst** en **Bekende namen eerst**. Filter, volgorde en Toon er nog werken samen (lijst.js).
   - Telefoon: één kaartje per rij, foto links. Desktop: drie naast elkaar.
5. **Lees ook.**
   - Kop **Andere lijstjes en een gids**: twee lijstjes (bij voorkeur hetzelfde geslacht of hetzelfde seizoen) en één gids.
6. **Slot.**
   - Kop **Liever een geur op maat** (niet "uit dit lijstje", want de keuzehulp kiest uit alles), zin "Vertel wat je van diegene weet. Daarna zie je welke geur we zouden nemen, en waarom."
   - Knop **Start de keuzehulp**. Waar het lijstje een geslacht heeft, zit dat al in het adres, en `max_prijs` wordt de dichtstbijzijnde budgetstap.

**Lege toestanden en randgevallen**
- **Minder dan drie geuren:** het lijstje verschijnt niet (zoals nu) en de build zegt welk bestand het is.
- **Drie tot vijf geuren:** het lijstje verschijnt, met onder de kaartjes: "Een kort lijstje: meer geuren die hieraan voldoen zijn nu niet te koop." Daarbij een link naar het overzicht met dezelfde filters, bijvoorbeeld "Bekijk alle warme geuren voor haar" naar `/voor-haar/?richting=warm`.
- **Meer dan twaalf:** de eerste twaalf, en **Toon er nog {n}**. De regel "Dit zijn de 12 voordeligste van de 30" vervalt, omdat alles in de pagina staat.

**Meten:** `koopknop` (plek lijstje), `kaart-lijstje`, `naar-lijstje`, `naar-gids`, `wizard-gestart` (van lijstje).

**Prioriteit:**
1. Kopregel met aantal en datum, Zo kozen we, knop op elk kaartje, en de korte-lijstjesregel.
2. Onze keuze uit dit lijstje, en de keuze van volgorde.
3. Lees ook met keuze op geslacht.

---

## Overzicht lijstjes `/lijstjes/` · prioriteit 2

**Voor wie en waarmee:** iemand die vanuit het menu komt. Weinig Google, hooguit "parfum lijstjes" of "parfum ideeën".
**Doel en hoofdklik:** een lijstje openen (`naar-lijstje`). Daarna de keuzehulp.

**Blokken**
1. **Kop.**
   - H1 **Lijstjes met parfums om uit te kiezen**.
   - Zin: "Rijtjes met wat er nu te koop is, met foto en prijs. Handig als je liever uit een paar kiest dan uit honderd."
   - Een rustige link **Start de keuzehulp**. Op de telefoon een lagere foto bij het eerste lijstje, zodat titel en prijs in het eerste scherm staan.
2. **Nu.** Kop en lijstjes uit `inhoud/seizoen.md`, de eerste groot.
3. **Groepen.** Zodra een groep minstens twee lijstjes heeft, deel je ze in op de velden die er al zijn. Met minder lijstjes blijft het één raster.
   - **Voor haar** (`geslacht: dames`)
   - **Voor hem** (`geslacht: heren`)
   - **Per budget** (`max_prijs` gevuld)
   - **Per moment en seizoen** (de rest)
4. **Elk kaartje:** foto, titel, `kort`, en "{9} geuren, vanaf € 29,95".
5. **Slot:** kop **Liever een geur op maat**, knop **Start de keuzehulp**.

**Telefoon:** de groepen onder elkaar, elk een rij om opzij te vegen. **Desktop:** een raster van drie.
**Randgeval:** een lijstje dat in de build wegvalt, verdwijnt ook hier.
**Meten:** `naar-lijstje`, `wizard-gestart` (van lijstjes).
**Prioriteit:**
1. Kop en kaartjes met aantal.
2. Het blok Nu.
3. Groepen.

---

## Gids `/gidsen/{slug}/` · prioriteit 1

**Voor wie en waarmee:** iemand met een vraag. Zoekopdrachten: "parfum cadeau geven", "verschil edt edp", "hoe lang blijft parfum ruiken", "parfum gekregen niet lekker ruilen", "geurfamilies".
**Doel en hoofdklik:** de keuzehulp, of een genoemd parfum en dan de winkel.

**Blokken**
1. **Kop.**
   - Titel en `kort`. De kopfoto staat sinds 20 december 2026 klein onder In het kort.
   - Eén regel klein: "← Alle gidsen · {5} minuten lezen · bijgewerkt op {19 december 2026}". De datum komt uit het veld `datum`. Geen naam van een schrijver.
2. **In deze gids (20 december 2026).** Direct onder de kop: de geuren die de gids noemt (eerst wat te koop is, hooguit zes) als kleine kaartjes met foto, merk, naam en prijs, naar de parfumpagina, en de knop **Start de keuzehulp** (met haar of hem ingevuld als de gids `voor` heeft). Telefoon: een rij om opzij te vegen.
2b. **In het kort (nieuw, optioneel).**
   - Nieuw veld `samenvatting` met hooguit drie regels.
   - Kop **In het kort**, een lijst met drie punten in een rustig vlak.
   - Op telefoon staat het direct onder de kop. Het antwoord staat zo bovenaan, zoals het stemblad vraagt: eerst het antwoord, dan het waarom.
3. **Inhoud** (prioriteit 3). Bij vier of meer tussenkoppen een inhoudsopgave. Op telefoon ingeklapt, op desktop vast in een smalle kolom links.
4. **De tekst.** Tussenkoppen, foto's zoals nu.
   - Nieuw: een parfum op een eigen regel als `[[parfum:dior-fahrenheit]]` wordt een klein liggend kaartje in de tekst: foto, naam, merk, geurregel, prijs en knop.
   - `[keuzehulp](home)` blijft een gewone link.
   - Nieuw: `[[keuzehulp]]` op een eigen regel wordt een vlak met kop **Laat de keuzehulp meedenken**, de zin "Vertel wat je weet over de persoon voor wie je zoekt. Daarna zie je welke geur we zouden nemen, en waarom." en de knop **Start de keuzehulp**.
     - Heeft de gids `voor: haar` of `voor: hem`, dan staat dat al ingevuld.
     - Staat er geen `[[keuzehulp]]` in de tekst, dan zet de build het vlak na de tweede tussenkop.
5. **Genoemd in deze gids.** Zoals nu, hooguit zes kaartjes, nu met knop en geurregel.
6. **Lees ook.** Twee gidsen en één lijstje.
   - Eerst gidsen met dezelfde `soort` en een overlappend `voor`. Een gids met `voor: iedereen` past bij alles.
   - Daarna de nieuwste.
7. **Slot:** kop **Probeer de keuzehulp**, zin "Zes korte vragen, daarna weet je welke geur past.", knop **Start de keuzehulp**.

**Nieuwe velden in de kop van een gids:**
- `soort`: cadeau, uitleg of na-het-kopen.
- `voor`: haar, hem of iedereen.
- `samenvatting`: optioneel.

`inhoud/LEESMIJ.md` krijgt de nieuwe velden en de twee nieuwe regels (`[[parfum:...]]` en `[[keuzehulp]]`). Een onbekend id in `[[parfum:...]]` geeft een foutmelding met de bestandsnaam, zoals nu bij links. Een parfum dat niet meer te koop is, wordt een kaartje zonder knop met "Nu niet te koop".

**Telefoon:** leesbreedte over de hele breedte, kaartjes in de tekst over de hele breedte. **Desktop:** leesbreedte hooguit 68 tekens, kaartjes in de tekst even breed als de tekst.

**Meten:** `wizard-gestart` (van gids), `koopknop` (plek gids), `kaart-gids`, `naar-gids`, `leesdiepte` (prioriteit 3).

**Prioriteit:**
1. Verhuizen naar /gidsen/ met doorverwijzingen, de datumregel, en het keuzehulpvlak.
2. Kaartjes in de tekst, In het kort, en de velden `soort` en `voor`.
3. Inhoud en `leesdiepte`.

---

## Overzicht gidsen `/gidsen/` · prioriteit 1 (alleen de verhuizing), anders 2

**Voor wie en waarmee:** iemand uit het menu of van onderaan een gids. Weinig Google.
**Doel en hoofdklik:** een gids openen (`naar-gids`).

**Blokken**
1. **Kop.**
   - H1 **Gidsen over parfum kiezen en geven**.
   - Zin: "Korte stukken voor als je een parfum zoekt, geeft of hebt gekregen. Elk te lezen in een paar minuten."
   - Paginatitel: "Gidsen over parfum kiezen en geven | ParfumPicker.nl".
2. **Uitgelicht.** De gids met `uitgelicht: ja`, groot met foto, zoals nu.
3. **Groepen op `soort`.** Zodra elke groep minstens twee gidsen heeft. Tot die tijd één raster, nieuwste eerst.
   - **Een parfum als cadeau**
   - **Parfum begrijpen**
   - **Als het cadeau er is**
4. **Filterknoppen per groep:** pas bij meer dan twaalf gidsen (prioriteit 3).
5. **Slot.** Kop **Lijstjes met parfums om uit te kiezen**, zin "Daar zie je meteen wat er te koop is, met foto en prijs.", knop **Naar de lijstjes**.

**Telefoon:** uitgelicht over de hele breedte, de rest één kolom met foto links. **Desktop:** drie kolommen.
**Meten:** `naar-gids`.
**Prioriteit:**
1. Nieuw adres, nieuwe kop.
2. Groepen.
3. Filterknoppen.

---

## Zo werkt het `/hoe-het-werkt/` · prioriteit 2

**Voor wie en waarmee:** iemand die wil weten of dit te vertrouwen is, vaak net voor of net na de uitslag. Zoekopdrachten: "parfumpicker", "parfumpicker betrouwbaar", "hoe werkt parfumpicker".
**Doel en hoofdklik:** de keuzehulp beginnen.

**Blokken**
1. **Kop en drie stappen.** Blijven, met één aanpassing. In stap 3 wordt "Bevalt het, dan bestel je bij ICI Paris XL" de zin "Bevalt het, dan bestel je bij ICI Paris XL. Je kunt ook eerst verder kijken bij de andere keuzes."
2. **Wat we van een parfum weten (nieuw).**
   - Kop **Wat we van een parfum weten**.
   - Tekst: "Van {752} parfums weten we de noten, de geurfamilie, hoe sterk ze zijn, hoe lang ze blijven en in welk seizoen en bij welk moment ze passen. {209} daarvan kun je nu bestellen bij ICI Paris XL. Alleen die zetten we bovenaan in je uitslag. Prijzen halen we elke week opnieuw op, de datum staat er altijd bij."
3. **Wat de woorden in je uitslag betekenen (nieuw).**
   - Kop **Wat de woorden in je uitslag betekenen**.
   - Een korte lijst:
     - "**Iets frisser, warmer, houtiger of bloemiger**: deze keuze zit in een andere geurrichting dan de eerste.
     - **Iets zachter of steviger**: hij ruikt minder of juist meer om je heen.
     - **Voordeliger**: hij kost minder dan de eerste keuze.
     - **Mag het iets meer zijn?**: een geur net boven je budget die duidelijk dichter bij de bekende geur ligt. Die tonen we hooguit één keer."
   - Neem de woorden over die `explain()` echt geeft; controleer de lijst tegen `engine.js`.
4. **Wat we niet doen (nieuw).**
   - Kop **Wat we niet doen**.
   - Tekst: "We tonen geen sterren of reviews, want die hebben we niet. We zetten niets bovenaan omdat een merk of winkel ervoor betaalt. En we noemen niets ‘populair’ zonder cijfers. Wat bij ons ‘bekende namen’ heet, is een lijstje dat we zelf bijhouden: geuren die je in bijna elke parfumerie ziet."
5. **De berekening en hoe we verdienen.** Blijft zoals het is, inclusief de punten.
6. **Slot.** Blijft, met de knop **Start de keuzehulp**.

**Meten:** `wizard-gestart` (van zo-werkt-het).
**Prioriteit:**
1. Woorden in je uitslag, en wat we niet doen.
2. Wat we van een parfum weten.
3. Geen.

---

## Over ons `/over-ons/` · prioriteit 3

**Voor wie en waarmee:** wie wil weten wie hierachter zit. Zoekopdracht: "parfumpicker".
**Doel en hoofdklik:** de keuzehulp (slot).

De tekst in `inhoud/over-ons.md` is sinds 19 december de vaste tekst, op aanwijzing van Tom. Die blijft staan. Alleen:
- de link naar `/cadeau-inspiratie/...` wordt `/gidsen/...`;
- onder de tekst een vlak **Contact** met "Een vraag, een fout gezien of een parfum dat je mist? Mail naar hallo@parfumpicker.nl.";
- het slot blijft: **Probeer het zelf**, met de knop **Start de keuzehulp**.

**Meten:** `wizard-gestart` (van over-ons).
**Prioriteit:** 3. Alleen de link is prioriteit 1, die hoort bij de verhuizing naar /gidsen/.

---

## Veelgestelde vragen `/faq/` · prioriteit 2

**Voor wie en waarmee:** twijfelaars die willen weten of het gratis is, of de prijs klopt en of ze kunnen ruilen. Zoekopdrachten: "parfumpicker gratis", "parfumpicker ici paris xl".
**Doel en hoofdklik:** de keuzehulp. Tweede: Zo werkt het.

**Opbouw:** drie groepen met een tussenkop. In `inhoud/faq.md` kan dat met `#` voor een groep en `##` voor een vraag; build.py leest het zo.
- H1 **Veelgestelde vragen**. Zin: "Kort antwoord op wat je misschien wilt weten."
- **Over de keuzehulp:** de vragen over gratis, account, hoe we weten wat past, en waarom je soms een onbekend parfum ziet. Die blijven, met deze aanpassingen:
  - "Waarom zie ik soms een parfum dat ik niet ken?": de laatste zin "We laten je ook niet alleen bestsellers zien" gaat weg, want we hebben geen verkoopcijfers. Nieuw antwoord: "Omdat de beste keuze niet altijd de bekendste is. Een minder bekende geur kan precies zijn wat je zoekt. Je leest er altijd bij waarom hij past."
  - Nieuw: **Kan ik de keuzehulp gebruiken als ik bijna niets weet?** "Ja. Bij elke vraag kun je ‘Weet ik niet’ kiezen. Hoe meer je invult, hoe gerichter we zoeken, maar één ding is al genoeg."
- **Over kopen en prijzen:**
  - "Verkopen jullie zelf parfum?" blijft.
  - "Waar komen de prijzen vandaan?" wordt: "Van ICI Paris XL. We halen ze elke week opnieuw op, en overal waar een prijs staat, staat de datum erbij. Prijzen kunnen in de winkel veranderen. De prijs in hun winkelmandje is altijd de juiste."
  - Nieuw: **Waarom alleen ICI Paris XL?** "Omdat we daar nu prijzen, foto's en voorraad van krijgen. Komen er winkels bij, dan zie je dat bij de koopknop."
  - Nieuw: **Kan ik ruilen als het niet bevalt?** "Dat regelt de winkel, niet wij. Laat de fles dicht en bewaar de bon, dan is ruilen het makkelijkst. Hoe het bij ICI Paris XL gaat, lees je op hun site. In [deze gids](/gidsen/parfum-gekregen-niet-lekker/) staat wat je verder kunt doen."
- **Over ons:**
  - "Is ParfumPicker echt gratis?" komt hier te staan.
  - Nieuw: **Wie maakt ParfumPicker?** met een korte verwijzing naar Over ons, zonder namen.
- **Slot:** zoals nu, met **Start de keuzehulp**.

**Telefoon en desktop:** hetzelfde, uitklapbaar. Op desktop staan rechts de drie groepen als vaste inhoudsopgave.
**Meten:** `faq-open`, `wizard-gestart` (van faq).
**Prioriteit:**
1. De zin over bestsellers eruit, en de prijsvraag aangepast.
2. Groepen en nieuwe vragen.
3. Inhoudsopgave op desktop.

---

## 404 · prioriteit 2

**Voor wie en waarmee:** iemand met een oude of kapotte link. Vaak een gedeelde link naar een parfum of een gids.
**Doel en hoofdklik:** de keuzehulp. Tweede: zoeken.

**Blokken**
1. H1 **Deze pagina bestaat niet**. Zin: "Misschien is hij verhuisd, of zat er een foutje in de link. Zoek hieronder verder, of begin bij de keuzehulp."
2. **Zoekveld** (hetzelfde als in de kop), groot.
   - Komt het kapotte adres onder `/parfums/` vandaan, dan staan de woorden uit dat adres er al in. Van `/parfums/dior-sauvage-edp/` wordt dat "dior sauvage edp". De resultaten staan dan direct open.
3. **Drie knoppen:** **Start de keuzehulp**, **Parfum voor haar**, **Parfum voor hem**. Daaronder de link "Kijk bij de lijstjes".
4. De foto blijft.

**Telefoon:** foto weg, zoekveld bovenaan. **Desktop:** zoals nu, foto rechts.
**Randgeval:** oude adressen onder `/cadeau-inspiratie/` komen hier niet, want die hebben een doorverwijzing.
**Meten:** `pagina-niet-gevonden`, `zoeken`, `wizard-gestart` (van 404).
**Prioriteit:**
1. Knoppen naar de keuzehulp en de overzichten.
2. Zoekveld met de woorden uit het adres.

---

## Wat we meten

Dit bouwt voort op `docs/metingen.md` en `src/assets/js/meet.js`, die een andere sessie op 20 december maakte. Tellen gaat met `PPMeet.event()` of `data-umami-event`. Winkellinks krijgen hun plek als AWIN-clickref met `winkel_link()` of `PPMeet.winkelLink()`. Nooit vrije tekst meesturen: geen zoekterm, geen "Anders, namelijk". Umami ziet zelf op welke pagina iets gebeurt, dus een event heeft geen eigenschap met de pagina.

**Bestaat al, blijft:** `uitslag`, `wizard-gestart`, `wizard-verder` (vraag), `uitslag-andere-keuze`, `tip-boven-budget`, `vergelijkbaar`, `kaart-lijstje` (parfumkaartje in een lijstje), `kaart-gids` (parfumkaartje in een gids), `video-afgespeeld`, `link-gekopieerd`, `koopknop` (plek).

**Uitbreiding op wat bestaat:**
- `wizard-gestart` krijgt de eigenschap `van` (home als er niets staat).
- `koopknop` krijgt nieuwe plekken, elk ook als clickref: `overzicht`, `lijstje`, `gids`, `koopbalk-uitslag`, `koopbalk-parfum`.

**Nieuw:**

| Event | Gaat af wanneer | Eigenschappen |
|---|---|---|
| `kaart-overzicht` | klik op een parfumkaartje op Voor haar of Voor hem | blok: situatie, richting, bekend, lijst |
| `kaart-home` | klik op een bekende naam op Home | |
| `naar-lijstje` | klik op een kaartje van een lijstje (niet op een parfum erin) | |
| `naar-gids` | klik op een kaartje van een gids | |
| `ingang` | klik op een situatie, een geurrichting of een tegel bij Zelf rondkijken | soort, naam |
| `filter-gebruikt` | een filter gaat aan | filter, waarde |
| `filter-leeg` | de filters geven niets | |
| `sorteren` | andere volgorde | op |
| `zoeken` | iemand kiest een zoekresultaat, of krijgt niets | plek (kop, overzicht, 404), soort (parfum, merk, gids, niets) |
| `maat-gekozen` | andere maat in een koopblok | ml |
| `uitslag-leeg` | de uitslag heeft niets | soort (leeg, niets-te-koop) |
| `gedeeld` | het deelmenu op de uitslag | |
| `faq-open` | een vraag gaat open | nr |
| `leesdiepte` | de helft of het eind van een gids is in beeld geweest, één keer per bezoek | procent (50, 100) |
| `pagina-niet-gevonden` | de 404 is getoond | pad, zonder alles na het vraagteken |

Werk `docs/metingen.md` bij met elke nieuwe naam. De privacypagina zegt nu dat we bezoeken, het afmaken van de keuzehulp en klikken op koopknoppen tellen. Daar komt bij: "welke knoppen, filters en vragen gebruikt worden, zonder wat je intikt".

**Drie cijfers voor Iris.** Haar maandagrapport leest elke week:
- hoeveel bezoekers van Voor haar en Voor hem de keuzehulp starten;
- hoeveel uitslagen een `koopknop` opleveren;
- welke filters vaak tot `filter-leeg` leiden.

## Keuzes die ik zelf maakte

- **Tot € 50 als situatie.** Het past bij het lijstje en bij hoe mensen zoeken. Voor hem zijn er nu maar vijf geuren tot € 50, dus het paneel valt terug op € 60 als er minder dan drie zijn. De filters houden de stappen van de keuzehulp (60, 80 en 100), zodat filters en keuzehulp hetzelfde zeggen.
- **Voor hem drie geurrichtingen.** Er is maar één bloemige herengeur te koop. Vier tegels met een lege vierde zou niet eerlijk zijn.
- **"Bekende namen eerst" als standaardvolgorde**, met een lijst die we zelf bijhouden en dat ook zo zeggen. Er zijn geen verkoopcijfers. Daarom geen "populair", en geen volgorde die doet alsof.
- **Een winkelknop op elk kaartje.** Wie de naam al kent, hoeft niet eerst de parfumpagina te openen. Dat kan meer directe kliks geven, en minder mensen die eerst lezen.
- **Geen zoektermen in de teller.** Ze zouden Iris helpen (welke parfums missen we), maar het is vrije tekst. Wil Tom ze toch, dan kan dat alleen voor zoekopdrachten zonder uitkomst, en dan moet de privacypagina mee.
- **Geen schrijver boven de gidsen.** Er is geen redactie met namen. Alleen een datum.
- **De kop op Home blijft "Vind in één minuut het perfecte parfum."** Tom koos die kop. Het woord "perfecte" schuurt wel tegen het stemblad aan.
