# Wijzigingen

Wat er live ging, nieuwste bovenaan. Eén regel per wijziging: datum, wat, waarom, commit. Iris schrijft hier na elke portie die live gaat. Het werkplek-tabblad Wijzigingen leest dit bestand.

## 20 december 2026

- Budget tot € 40 en tot € 50 in de keuzehulp (vraag 6) en de budgetfilters van Voor haar en Voor hem; oude adressen met budget=40 of 50 gaan nu naar die stap. Waarom: onder € 60 viel er niets te kiezen, terwijl er wel geuren zijn.
- Alle geuren op Voor haar en Voor hem staat standaard op Bekende namen eerst, niet meer op A tot Z. Waarom: bovenaan stonden onbekende namen.
- Keuzehulp: vanaf vraag 2 een rustige link "Laat nu al de uitslag zien" (Umami `wizard-nu-uitslag`). Waarom: wie geen zin heeft in zes vragen, kan eerder stoppen.
- Uitslag: zinnen uit de geurteksten die tegen een antwoord ingaan, gaan eruit (tegenspraak.js), en de richtingzin zegt eerlijk als een geur maar half in de gezochte richting zit. Waarom: "licht genoeg voor overdag" bij 's avonds en "Als ze La Vie Est Belle draagt" bij Weet ik niet.
- Uitslag: op de laptop staan prijs en knop direct onder naam en merk, in het eerste scherm; de sfeerfoto is lager. Onder de knop één regel levering (ICI Paris XL Nederland), ook op de parfumpagina op de telefoon. Waarom: de knop stond pas na een paar keer scrollen.
- Uitslag: een gedeelde link krijgt bovenaan "Iemand stuurde je deze uitslag" met Begin opnieuw; een oude link zegt kort wat er veranderd is (budget, een geur die er niet meer is, een andere eerste keuze), en weinig aanbod onder het budget staat er in één zin. Waarom: eerlijk zijn over wat je ziet.
- Uitslag: blok "Hielp dit je kiezen?" met Ja en Niet echt (Umami `hielp-dit`, geen cookies). Waarom: weten of de uitslag helpt.
- **A/B-mechanisme (alles uit).** `data/tests.json` met een uitgeschakeld voorbeeld, een klein script in de kop dat alleen bij een test met `aan: true` in de pagina's komt (`src/ab/kop.js`, vóór de CSS), de variant op `<html data-ab-<naam>>`, en de variant als eigenschap `ab-<naam>` bij elk Umami-event plus `ab-weergave`. Uitleg, regels voor Iris en uitlezen in `docs/tests.md`. Met alles uit verandert er niets aan de pagina's.
- **Zoeken op woorden.** Het zoekveld (kop, menuscherm, 404) kent nu ook woorden: smaken (zoet, vanille, fris), personen (moeder, vader, collega), gelegenheden (valentijn, kerst, kantoor, winter, zomer), België en budget (goedkoop, tot 50). Bovenaan staat een regel met een link naar de richting, het lijstje, de gids, de situatie of de vraag. De lijst staat in `data/zoekwoorden.json`; `build.py` controleert dat elke bestemming bestaat. Daaronder staan geuren die je kunt bestellen en waar het woord een noot of kenmerk van is ("Geuren met vanille"). "Bedoel je" komt alleen nog bij een tikfout in een merk. We tellen met Umami dat een zoekopdracht niets opleverde (`zoek-geen-resultaat`), zonder het woord; het woord meetellen is een vraag aan Tom. Een link naar `/voor-haar/#sit-moeder` kiest nu de situatie.
- **Vraag over België.** In `inhoud/faq.md` staat de vraag "Woon je in België?", eerlijk: advies werkt overal, de knoppen gaan naar ICI Paris XL Nederland, of de winkel naar België bezorgt weten we niet. De vraag heeft een eigen adres (`/faq/#belgie`, opent vanzelf). De volgende vragen op `/faq/` schuiven één nummer op in `faq-open` (zie `docs/metingen.md`).
- **Telzin op parfumpagina's.** "Alle vier nu te bestellen" komt uit de gegevens (`te_bestellen_zin()` in `build.py`): alle, "Drie van de vier" of geen zin. Daarvoor klopte het niet bij parfums waarvan een vergelijkbare geur niet meer te koop was.
- **Foto's.** Flowerbomb kreeg de goede foto (de grote fles in plaats van het reisflesje). Acqua di Giò EDP krijgt de goede foto zodra de winkel de nieuwe listing in de feed zet (`data/koppelingen.json`, `foto`). Acqua di Giò EDP heeft een eigen koppeling op EAN voor het nieuwe aanbod van de winkel; of de winkel dat aanbod al heeft, blijkt bij de volgende feedrun.
- **Noten bij naam.** Topnoten, middennoten en basisnoten op parfumpagina en uitslag, in alle 230 geurverhalen en in zes gidsen. Keuze van Tom; beschermd in `docs/vaste-teksten.md`. (97daf96d, da420713)
- **Eerste scherm met knop op elke pagina.** Lijstjes beginnen met "Onze keuze" met prijs en knop; gidsen met "In deze gids" (de genoemde geuren met prijs) en een knop naar de keuzehulp; info-pagina's met een link naar de keuzehulp; op de telefoon een knop "Keuzehulp" in de kop. Waarom: de bril-eis "knop in het eerste scherm" (check_paden eis 1). (b0203c3c)
- **Filter op lijstjes.** Allebei / Voor haar / Voor hem op gemengde lijstjes, een prijsfilter op lijstjes voor alleen haar of hem, en een label op elk kaartje. Waarom: haar en hem stonden door elkaar (check_paden eis 3). (b0203c3c)
- **Eén soort parfumkaartje** in lijstjes, gidsen, overzichten en op Home. (b0203c3c)
- **Parfumpagina eindigt met een volgende stap**; het feitenblok staat hoger. (b0203c3c)
- **check_paden.py in de build.** Een fout op de harde eisen uit de marketingbril betekent: niet live. (85e986a6)
- **Valentijn.** Gids "Parfum geven met Valentijn", lijstjes voor haar en voor hem, en het seizoensblok Valentijn vanaf 1 januari. "Onze keuze" in alle lijstjes. (6cf9b293)
- **Keuzehulp na review.** Op de telefoon schuift de pagina bij vraag 2 rustig mee, twee keuzes blijven op één regel, uitleg bij een derde naam, en een laadfout ligt niet meer over "Weet ik niet". (6f4d65fb)
- **Dertien parfums die niet bestaan weg**, met doorverwijzing naar de juiste of een verwante geur. (01dab04c)
- **De marketingbril in de repo**, en Iris zet zelf live na controles en een frisse reviewer. (271df7f4)
- **Teksten van Tom** op Home en bij de video. De commissiezin alleen nog klein in de footer, met een link naar "Hoe wij rekenen en verdienen". (941309ee)
- **Keuzehulp rustig.** De kaart groeit alleen naar beneden in 360 ms, niets verspringt, kiezen en dan zelf Volgende (alleen vraag 1 gaat vanzelf door), gemarkeerde keuze, minder beweging respecteert de instelling. (57aa79c4)
- **Nacht-voorstellen live** (ochtendrapport van de nacht van 19 op 20 december). (63048c3c)
