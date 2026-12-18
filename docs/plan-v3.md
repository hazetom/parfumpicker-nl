# Plan ronde 3: van prototype naar website

Versie 1, 16 december 2026. Geschreven door de dirigent van ronde 2, voor een nieuwe chat zonder voorkennis.

**Stand van zaken:** fase 0 en 1 zijn uitgevoerd en Tom heeft gekozen. Lees daarna `docs/ronde3-voortgang.md`.
Status: **nog niets van uitgevoerd.** Dit plan gaat vóór `docs/plan-v2.md`, `PRODUCT.md` en `DESIGN.md` waar ze elkaar tegenspreken.

Werkbranch: `ronde-2-wow`, niets gepusht. Werk verder op een nieuwe branch `ronde-3-website` vanaf daar. Niet naar `main` pushen of live zetten zonder Toms akkoord.

Beeldmateriaal, buiten de repo: `C:\ParfumIdee\feedback\2026-12-16\`. `5.webp` (uitslag) en `6.webp` (home) horen bij deze feedback, `1` tot en met `4` bij de ronde ervoor. In `stand\` staan volledige beelden van hoe het nu is. Bekijk die eerst.

---

## 1. Wat Tom zegt

Letterlijk, want de vorige ronde ging mis op interpretatie:

- "Over veel afzonderlijke onderdelen ben ik best tevreden, maar [...] dit oogt op dit moment niet echt als een website. [...] Een website die meteen ook aanvoelt als: hé, dit is een website met inhoud, met karakter."
- "Wat ik heel erg mis, is natuurlijk gewoon ook een afbeelding."
- "Het menu [...] in ieder geval aan de desktopversie, niet duidelijk genoeg."
- "Het is zo duidelijk een prototype in alles. [...] hier moet echt nog een flinke humanizer overheen."
- Over de puntenkaartjes: "hele lelijke kaartjes waar je dan punten in schuift. Dat kan veel smaakvoller [...] iets met een parfumflesje met dingen eromheen, dat het mooi minimalistisch, elegant is en dat het gewoon kloppend is."
- "Hoe wij rekenen en verdienen, dat moet ook van home af."
- Over de uitslag: "Sowieso moet je niet die procent tonen, in ieder geval niet als het vrij laag is. [...] door nu 49% te tonen, heb je eigenlijk het gevoel dat je een slechte match hebt." En: "eigenlijk heel erg onduidelijk", "heel slordig".
- "Het lijkt wel alsof jij [...] per se soort van uberwetenschappelijk wil zijn en maar verantwoorden dat die berekening klopt. Daar gaat het niet om. Het gaat erom dat je het gevoel krijgt [...] 'Oh, fijn, dit is dus mijn nummer één keuze.' Dat daaronder ook nog andere keuzes staan, zodat je opties hebt."
- "In een soort poging om je maar te verantwoorden, heb je nu alles slechter en slordiger gemaakt."
- De site moet iemand echt helpen, verleiden om door te klikken, de inhoud fijn presenteren, gebruiksvriendelijk uitleggen hoe het werkt, en "het menselijke sausje" hebben.
- "Ik vraag nu niet om een kleine verbetering hier en een kleine touch-up daar. Ik vraag echt om een behoorlijke bezinning en een nieuw plan."

Uit de ronde ervoor, blijft gelden: de wizard speelt zich af in het vak op Home met de site eromheen; geen kleurwaas; knoppen met kleur maar op desktop niet te zwaar; "Dit is geen exacte wetenschap waar we ons over moeten verantwoorden. Het is een gratis tool"; drie tot vijf artikelen met één uitgelicht; de vier geurbuisjes mogen blijven.

---

## 2. Waarom het misging

1. **De leidraad wees de verkeerde kant op.** `PRODUCT.md` zegt dat het rekenwerk zelf de reclameboodschap is ("The tool is the proof, not the illustration") en dat versiering weg moet. Elke ontwerper en Reviewer kreeg dat mee. Zo werd elk scherm een bewijsstuk. Dit document moet dus als eerste om, anders gebeurt het weer.
2. **Eerlijkheid werd verantwoording.** Tom vroeg om geen nepgetallen. Dat werd: alle getallen tonen. Iets weglaten is niet oneerlijk. Een verkoper die goed adviseert noemt ook geen score.
3. **Er is nooit een website ontworpen, alleen een wizard.** De stijlproef ging over vier wizardschermen. Home, artikelen en lijstjes zijn er later omheen gezet met dezelfde onderdelen.
4. **Alles heeft dezelfde vorm:** wit afgerond kaartje op beige, kleine grijze tekst, evenveel gewicht. Niets trekt de aandacht, er is geen ritme, en nergens zie je een mens, een bloem, een flacon of een cadeau.
5. **We beoordeelden kapotte beelden.** Testbrowsers krijgen geen winkelfoto's. Ontwerper en Reviewers keken steeds naar dezelfde tekenfles.
6. **We poetsten in rondes op detail** en vroegen Tom te laat om een oordeel over het geheel.

---

## 3. Het nieuwe kompas

**Een vriend met verstand van parfum, geen rekenmachine.** Je vertelt voor wie je zoekt, en die vriend zegt: "Dan zou ik deze nemen, en dit is waarom." Het rekenwerk zit eronder, net als bij een goede verkoper de ervaring.

Toets bij elk onderdeel, in deze volgorde:
1. Helpt het iemand kiezen?
2. Krijg je er zin in?
3. Zou een mens het zo zeggen?
4. Klopt het?

Faalt een onderdeel op 1 tot en met 3, dan gaat het weg, ook als het klopt.

| Regel uit ronde 2 | Vanaf nu |
|---|---|
| Elk getal herleidbaar naar de engine | Blijft voor getallen die we tonen. We tonen er veel minder. |
| Percentage altijd met punten erbij | **Vervalt.** Geen percentages en punten in de uitslag. |
| Laten zien wat minder past | **Vervalt als vast onderdeel.** Alleen nog één zin "Goed om te weten" als het de aankoop raakt, bijvoorbeeld dat de geur steviger is dan gevraagd. |
| Melding bij een zwakke score | **Vervalt.** Geen "haalt minder dan de helft". |
| Trechter met aantallen op de uitslag | **Vervalt.** |
| Geen nepgetallen, verzonnen reviews, valse schaarste of "perfecte match" | Blijft. |
| Commissie heeft geen invloed op de volgorde | Blijft. Eén korte regel bij de koopknop blijft ook, want bezoekers moeten het kunnen weten. |
| Wizard in het vak op Home | Blijft. |
| Mobiel eerst, snel, toegankelijk, `prefers-reduced-motion` | Blijft. |
| Rustig, vriendelijk Nederlands, nooit em-dashes | Blijft, en weegt zwaarder. |

---

## 4. Gemeten op 16 december 2026

Opnieuw te draaien met `node tools/audit/uitslagverdeling.js C:/ParfumIdee/parfumpicker-nl` (600 willekeurige zoekopdrachten).

- **Lage scores horen bij het model.** Met een bekende geur haalt de winnaar in het midden 66%, en 59% van die uitslagen zit onder de 70%. Zonder bekende geur is het midden 75%. Bijstellen van het percentage helpt dus niet. Het getal is gewoon geen goede manier om dit te vertellen.
- **Bij 56% scoort een parfum zonder prijs hoger** dan onze nummer één. De uitslag vertelt de bezoeker dus vaak dat er iets beters is wat hij niet kan kopen.
- **Toms voorbeeld** (hem, draagt Dior Homme Intense, gedurfd en klassiek, opvallend, avond en kantoor, herfst en winter, tot € 80) geeft Fahrenheit. Puur op gelijkenis is Prada L'Homme Intense bijna een tweeling van zijn geur, maar die kost € 122,40. Een vriend zou dat zeggen. Wij zwegen erover.
- **De omschrijvingen zijn te mager.** Van de 209 parfums die te koop zijn is de omschrijving in het midden 14 woorden lang. 38 ervan verwijzen vooral naar een ander parfum ("Intensere versie van L'Homme"). Bij Fahrenheit stond: "je ruikt hem, of je ruikt hem niet, tussenweg bestaat niet". Dat is de tekst waarmee we iemand moeten verleiden.
- **Er is geen overzicht van parfums.** Er zijn 752 parfumpagina's, maar er is geen pagina "voor haar" of "voor hem". Een bezoeker die niet aan de vragen wil, kan nergens rondkijken.
- **Fout gevonden:** Over ons laadt een foto rechtstreeks van Unsplash, terwijl `/privacy/` dat niet noemt. Opgelost zodra alle foto's op onze eigen site staan (fase 2). Tot die tijd klopt de privacypagina niet helemaal.

---

## 5. De site, pagina voor pagina

Dit is de inhoud en de bedoeling. De vormgeving volgt uit fase 1. **Blijvend: logo, teal als merkkleur, de wizard in het vak, de vier geurkleuren.** De rest mag op de schop, ook lettertype, achtergrondkleur en de kaartjes.

### Kop en menu
- Duidelijk een menu van een echte site: grotere, donkere tekst, duidelijke huidige pagina, vast bovenaan.
- Voorstel: **Voor haar · Voor hem · Lijstjes · Artikelen · Zo werkt het**, plus de knop "Vind een parfum". Over ons en FAQ naar de voet.
- Mobiel: het menu over het hele scherm, met dezelfde namen.

### Home, van boven naar beneden
1. **Hero met een echte foto en de wizard.** Je ziet in één blik: dit gaat over parfum en iemand blij maken. De eerste vraag staat er direct in. De foto blijft zichtbaar tijdens de vragen, of wisselt rustig mee.
2. **Zo werkt het, rond één parfumfles.** Vervangt de zes puntenkaartjes. Een mooi getekende of gefotografeerde fles zonder merk, met dunne lijntjes naar wat we meewegen: de geurnoten (top, hart, basis), het karakter, hoe aanwezig hij is, het moment, het seizoen en de geur die diegene al draagt. Eén korte zin per stuk. Geen punten, balkjes of aantallen per onderdeel. De vier geurkleuren kunnen de vloeistof in de fles zijn. Het mag licht bewegen. Op mobiel een verticale versie van dezelfde tekening, geen lijst met kaartjes.
   Eén link "Meer over hoe we kiezen" mag. **"Hoe wij rekenen en verdienen" gaat van Home af** en staat alleen in de voet en op `/hoe-het-werkt/`.
3. **Cadeau-ideeën voor nu.** Lijstjes met echte productfoto's, passend bij het seizoen (nu: feestdagen en winter).
4. **Eén uitgelicht artikel, groot, met foto**, en drie of vier andere met eigen foto.
5. **Bekende geuren** voor haar en voor hem, met productfoto en prijs.
6. **Wie zit hierachter.** Kort stukje in Toms eigen woorden. Geen verzonnen mensen of reviews. Zonder tekst van Tom blijft dit blok weg.

Wissel het ritme af: beeld over de volle breedte, dan tekst, dan een rij, dan weer beeld. Niet elk blok een rij witte kaartjes.

### De vragen
- Zelfde zes vragen, zelfde vak, zelfde hoogte.
- Het paneel "Waar we op wegen" met punten en "341 parfums doen mee" gaat weg. Daarvoor in de plaats een **zin die meegroeit**: "Voor hem. Hij draagt Dior Homme Intense. Gedurfd en klassiek." Dat voelt als een gesprek en bewijst dat we luisteren.
- Beeld bij keuzes waar dat helpt: geurrichting, moment en seizoen.

### Het rekenmoment
- Tom wilde dit eerder bewust hebben, dus het blijft, kort (twee tot drie seconden, korter bij herhaling, over te slaan).
- Van dashboard naar verhaal: één fles die zich vult, met twee of drie zinnen in gewone taal over wat er echt gebeurt ("We zoeken geuren die op Dior Homme Intense lijken", "We kijken wat er binnen € 80 te koop is"). Hooguit één getal. Geen top vijf met balken en punten, want die verklapt de uitslag en oogt als een spreadsheet.

### De uitslag, het belangrijkste scherm
Gevoel: "Oh fijn, dit is hem." Volgorde:

1. "Onze eerste keuze voor hem", grote foto, naam, merk.
2. **Zo ruikt hij:** twee of drie zinnen waar je de geur bij voor je ziet.
3. **Waarom deze bij hem past:** twee of drie korte redenen in gewone taal, die echt uit zijn antwoorden volgen.
4. Prijs per maat, knop, levertijd, één korte regel over de vergoeding.
5. Eventueel één zin "Goed om te weten".
6. Noten in top, hart en basis, rustig vormgegeven. Wie meer wil weten gaat naar de parfumpagina.
7. **Andere mooie keuzes,** twee of drie, elk met een eigen reden: "Iets frisser", "Iets zachter", "Voordeliger". Dat label moet echt volgen uit familie, sterkte of prijs, vergeleken met de eerste keuze.
8. Onderaan klein: antwoorden aanpassen, link kopiëren.

Niet meer op dit scherm: percentage, punten, gekleurde balk met vakken, chips met "5 pt", mintekens, "Minder sterke matches", trechter, "scoren hoger maar geen prijs", "Bekijk de weging".

- Parfums zonder prijs: hooguit een rustige link onderaan, "Ook mooi, maar nu niet te koop bij onze winkel".
- **Iets boven het budget:** als er net daarboven iets veel dichter bij de bekende geur ligt, dan mag dat één keer als vriendelijke tip. Toms geval: "Mag het iets meer zijn? Prada L'Homme Intense lijkt het meest op wat hij al draagt." Alleen bij een duidelijk verschil, nooit als eerste keuze. Voorleggen aan Tom in fase 1.
- Alles op "Weet ik niet": geen foutmelding, maar een paar bekende geuren en de vraag om één ding te vertellen.

Voorbeeld van de toon, met alleen feiten uit onze gegevens (leer, hout, kruiden en bloemig; opvallend; herfst en winter):

> **Onze eerste keuze voor hem: Fahrenheit van Dior**
> Een warme, kruidige geur met leer en hout, en iets bloemigs dat je niet verwacht. Een klassieker uit de jaren tachtig waar je hem aan herkent als hij binnenkomt.
> Je zocht iets gedurfds dat opvalt. Dat is deze. En hij is op zijn best als het buiten koud is.

### Parfumpagina
Zelfde verhaal als de uitslag, met meer ruimte: grote foto, hoe hij ruikt, voor wie en wanneer, noten, prijs en knop, vergelijkbare geuren met foto. De losse feitentabel (merk, jaar, concentratie) wordt klein.

### Voor haar, Voor hem (nieuw)
Rustige overzichten, te koop eerst, met filter op geurkleur en prijs. Geen zoekmachine bouwen, gewoon kunnen rondkijken.

### Lijstjes en artikelen
- Elk lijstje krijgt een foto, een korte inleiding en per parfum één zin waarom het erin staat. Productfoto's groot genoeg om te verleiden.
- Elk artikel krijgt een kopfoto en minstens één foto in de tekst, duidelijke tussenkoppen, parfums die genoemd worden als klein kaartje met foto en prijs, en onderaan twee andere artikelen. De tekst is goed genoeg als begin, maar kan warmer en korter.

### Zo werkt het, Over ons, FAQ, Privacy
- `/hoe-het-werkt/`: eerst het gewone verhaal, daaronder pas de berekening en hoe we verdienen, voor wie het wil weten. Hier mogen de punten blijven staan.
- Over ons: Toms verhaal. Vraag hem om tien regels of een spraakbericht. Niets verzinnen.
- Het woord "onafhankelijk" vervangen (advies van ronde 2, Tom heeft er nog niet op gereageerd).

---

## 6. Foto's

Tom geeft toestemming om rechtenvrije foto's van Unsplash, Pexels en dergelijke te downloaden en te gebruiken. Later vervangt hij ze misschien door eigen fotografie, dus maak dat makkelijk.

**Regels** (nagekeken op 16 december; lees bij gebruik de licentiepagina's nog eens: unsplash.com/license en pexels.com/license):
- De voorwaarden van Unsplash geven geen recht op herkenbare personen, merken en logo's in beeld. Pexels is ook streng over merken bij commercieel gebruik.
- Dus: **geen herkenbare gezichten en geen flessen met een merk of herkenbare vorm.** Wel handen, een pols, een rug, iemand onscherp, bloemen, citrus, vanille, hout, kruiden, zijde, inpakpapier, licht door glas, flessen zonder etiket.
- Geen Unsplash+ of andere betaalde foto's.
- Nooit een sfeerfoto naast een parfum zetten alsof het dat product is.
- Geen AI-beelden, tenzij Tom daarom vraagt.

**Techniek:** op onze eigen site (`src/assets/foto/`), in avif en webp met jpg als terugval, in drie breedtes, met vaste afmetingen. Bron, maker, licentie en datum per foto in `data/fotos.json`. Vervangen is dan één bestand en één regel. Home bij binnenkomst hooguit 600 KB, de hero-foto hooguit 120 KB op mobiel. Nu is Home ongeveer 200 KB.

**Lijst, ongeveer 20 foto's:** hero (2, ook om te kunnen wisselen per seizoen), geurrichtingen (4), moment en seizoen (4), artikelen (5 koppen en 3 tot 5 in de tekst), lijstjes (4), Over ons (1). Kies ze als één serie: zelfde licht, warme tinten, weinig kleuren, beetje korrel of schaduw, geen typische stockfoto's met lachende modellen. Nabewerken met één vaste kleurbehandeling.

**Productfoto's** komen van de winkel en laden niet in testbrowsers. Omzeil die beveiliging niet. Bekijk schermen met productfoto's in de ingebouwde browser van de app en laat Reviewers alleen díe beelden zien.

---

## 7. Teksten: het menselijke sausje

1. **Schrijf eerst een stemblad** van één kant (`docs/stem.md`): wie praat er, vijf voorbeelden van goed en fout, verboden woorden. Laat Tom dat lezen. Zijn eigen manier van praten in de chat is een goede bron: direct, gewoon, enthousiast.
2. **Nieuwe geurverhalen voor de 209 parfums die te koop zijn**, in `data/verhalen.jsonl`: `id`, `zo_ruikt_het` (2 of 3 zinnen), `past_bij` (1 zin), `goed_om_te_weten` (mag leeg). Daarna pas de overige 543.
   - Alleen noten en eigenschappen uit ons record. Praktijkkennis uit de skills `parfumkennis-youtube` en `parfumkennis-community` mag, zonder verzonnen citaten.
   - Verboden: "veilige keuze", "versie van" als enige uitleg, "populairste ter wereld", "iconisch", "tijdloos", losse streepjes, en zinnen die op elk parfum passen.
   - In porties van ongeveer 35 door subagents, elk met het stemblad en tien goedgekeurde voorbeelden. Een script controleert lengte, verboden woorden en of genoemde noten kloppen. De dirigent leest een steekproef van één op de vijf.
3. **Redenen in de uitslag** komen uit de engine, maar in spreektaal. Niet "Sterk verwant aan Sauvage: deelt aromatisch, kruidig en citrus" maar "Hij draagt Sauvage, en deze heeft datzelfde frisse en kruidige." Maak per criterium meerdere zinsvormen, afhankelijk van hoe goed het past. Past iets niet, dan zwijgt de reden of wordt het "Goed om te weten".
4. Lees elke schermtekst hardop. Klinkt het als een handleiding, dan opnieuw.

---

## 8. De engine

Als we de score niet meer tonen, moet de keuze zelf des te beter zijn.

- **Keur met mensenogen.** Vijftien tot twintig zoekopdrachten, ook Toms voorbeeld, beoordeeld door iemand met parfumkennis (Opus met de twee skills, en Tom zelf op vijf ervan): zou jij deze aanraden? Verwerk wat er systematisch misgaat.
- Verdachten: gelijkenis is heel streng, zodat de overige antwoorden winnen van een geur die er echt op lijkt. En sommige gegevens zijn mager (Dior Homme Intense heeft maar vier noten).
- `explain()` blijft de enige bron. Voeg toe wat de uitslag nodig heeft: gekozen redenen, "goed om te weten", het label per alternatief en de tip boven budget. Niet in de interface verzinnen.
- Alternatieven moeten echt iets anders bieden. Nu kunnen ze alle drie op elkaar lijken.
- Commissie blijft volledig buiten de engine.

---

## 9. Aanpak

### Team
- **Dirigent:** de nieuwe chat. Bewaakt het geheel en kijkt zelf naar elk scherm.
- **Art director en ontwerper:** een **nieuwe** Opus-agent, niet de ontwerper van ronde 2. Die zit vast in de oude stijl. Krijgt hoofdstuk 1, 3, 5 en 6 en de schermbeelden, niet de oude `DESIGN.md`.
- **Schrijver:** Opus voor stemblad en voorbeelden, goedkoper model voor de porties.
- **Bouwer:** pas na Toms keuze.
- **Reviewer:** nieuw per ronde, ziet alleen beelden en de vragen hieronder. Geen `PRODUCT.md`, geen uitleg over de engine.

### Fases

| Fase | Wat | Klaar als |
|---|---|---|
| 0 | **Kompas om.** `PRODUCT.md` herschrijven volgens hoofdstuk 3, `DESIGN.md` markeren als oud, stemblad maken. Kijk met de browser naar zes tot acht echte sites (parfumhuizen, cadeausites, een goed magazine) en noteer per site één ding dat wij overnemen. Niets kopiëren. | Kompas en stemblad staan er |
| 1 | **Twee complete ontwerpen.** Elk: Home en uitslag, desktop en mobiel, met echte foto's, echte productfoto's en definitieve teksten, in `prototypes/ronde3-a/` en `-b/`. Echt verschillend van karakter, niet twee keer hetzelfde met een andere kleur. Suggestie: A als een warm magazine, met veel fotografie en een letter met karakter; B als een mooie parfumwinkel, licht en helder, met de fles in de hoofdrol. | **Tom kiest.** Er wordt niets gebouwd voor zijn keuze |
| 2 | **Fundament.** Foto's op eigen site, `verhalen.jsonl`, engine-uitbreiding met keuring, nieuwe `DESIGN.md` uit het gekozen ontwerp. | Tests groen, steekproef teksten goed |
| 3 | **Home en wizard bouwen**, met uitslag. | Tom ziet het werkend, desktop en mobiel |
| 4 | **De rest:** parfumpagina's, Voor haar en Voor hem, lijstjes, artikelen, Zo werkt het, Over ons. | Hele site één geheel |
| 5 | **Controle en live.** Zie hoofdstuk 11. | Toms akkoord |

Fase 1 is de belangrijkste. Beter één dag langer daaraan dan drie poetsrondes erna. Laat Tom eerst het geheel zien en pas daarna details.

### Vragen voor de Reviewer
1. Kijk vijf seconden naar Home. Wat is dit, en voor wie?
2. Is dit een bestaande site of een prototype? Waaraan zie je dat?
3. Krijg je zin om verder te klikken? Waar?
4. Uitslag: zou je dit parfum nu durven kopen voor iemand? Wat houdt je tegen?
5. Welke tekst klinkt niet als een mens?
6. Wat zou je weghalen?

Antwoord bij 2 "prototype", dan is de fase niet klaar, ongeacht de rest.

---

## 10. Wat blijft en wat gaat

| Onderdeel | Besluit |
|---|---|
| `build.py`, `data/`, feedscript, koppelingen | Blijft |
| `engine.js` met `explain()`, tests | Blijft, uitbreiden. Percentage en punten blijven intern bestaan |
| `wizard.js`: stappen, adres, terugknop, toetsenbord, vaste hoogte | Blijft, nieuwe vorm |
| `wizard-weging.js` (rekenmoment) | Opnieuw |
| `wizard-uitkomst.js` | Opnieuw |
| `wizard-zeef.js`, `prototypes/stijl-*`, oude rekenproeven | Weg na fase 3 |
| `style.css`, `wizard.css` | Opnieuw opzetten na keuze, niet verder stapelen |
| `uitleg.py` en `data/uitleg.json` | Alleen nog voor `/hoe-het-werkt/` |
| `artikelen.py`, `lijstjes.py` | Blijft, teksten aanscherpen, foto's erbij |
| Ongebruikte functies in `build.py` (`explainer_html`, `trust_row_html`, `MARKETING_PHOTOS`) | Weg |
| `tools/audit/wizard-check.js` | Blijft, aanpassen: eist nu punten en percentage op de uitslag |
| `tools/audit/livecheck.js`, `uitslagverdeling.js` | Nieuw bewaard, bruikbaar |

---

## 11. Voor livegang

Uit ronde 2, nog open:
- Tom probeert een paar koopknoppen en test of `hallo@parfumpicker.nl` aankomt.
- Verse feed. Prijzen zijn van 9 december. Kijken of er in AWIN een productselectie aanstaat, want Chanel ontbreekt.
- Domein koppelen: parfumpicker.nl toonde op 16 december nog de standaardpagina van de hostingpartij. De site staat op GitHub Pages. Let op dat de mail blijft werken (de MX-records laten staan).
- Privacypagina opnieuw nalopen zodra foto's en eventuele statistieken vaststaan.
- Test met een schermlezer en een echte telefoon.

---

## 12. Vragen voor Tom

Stel ze in fase 1, samen met de ontwerpen. Tot hij antwoordt geldt het voorstel.

1. **Percentage helemaal weg uit de uitslag, ook als het hoog is?** Voorstel: ja. Anders valt het op als het ontbreekt.
2. **Tip iets boven het budget?** Voorstel: ja, één keer, alleen als die echt veel beter past.
3. **Iets over jou op Over ons en Home?** Voorstel: ja, in je eigen woorden, foto mag later.

---

## 13. Eerste bericht voor de nieuwe chat

> Lees `C:\ParfumIdee\parfumpicker-nl\docs\plan-v3.md` helemaal en bekijk de beelden in `C:\ParfumIdee\feedback\2026-12-16`. Jij bent de dirigent van ronde 3. Voer fase 0 en fase 1 uit en stop dan, zodat ik uit twee complete ontwerpen kan kiezen. Bouw nog niets in de echte site.
