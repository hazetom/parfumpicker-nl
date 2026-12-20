# Ochtendrapport, nacht van 19 op 20 december 2026

Alles staat op twee branches in GitHub. Niets is naar main gegaan. De schermbeelden staan in `C:\ParfumIdee\nacht-2026-12-20\`: `voor\` (main nu), `na-basis\` en `na-voorstellen\`, steeds op 390 en 1280 breed. Elke keuze zonder jou staat in `docs/nacht/besluiten.md` en de `besluiten-*.md` ernaast.

## 1. Klaar voor main: branch nacht-basis

- **A1 en A2, vindbaarheid.** Gestructureerde gegevens op elke pagina: Product met prijs, EAN en voorraad (geen sterren), Article, ItemList, BreadcrumbList, Organization en WebSite. Lastmod staat in de sitemap. Parfumtitels hebben het merk vooraan en zijn korter dan 60 tekens ("Dior Sauvage EDT: geur, noten en prijs").
- **A3.** Vaste spatie tussen € en het bedrag, en in 's avonds.
- **A4, tellingen.** Umami telt de keuzehulp per vraag, de kliks, de video en het kopiëren van de link. Elke winkellink krijgt een AWIN-clickref per plek. De privacypagina is bijgewerkt en klopt nu ook over de foto's en Umami. Uitleg per event in `docs/metingen.md`.
- **A5 en A6, opruimen.** Oude code is weg en PRODUCT.md en DESIGN.md volgen de huisstijl. CK One stond dubbel; het is nu één parfum en het oude adres stuurt door.
- **A7.** Conceptartikelen, contentstrategie en de twee parfumkennis-skills staan in `docs/grondstof/`.
- **B, woordenlijst.** `docs/woordenlijst.md` op basis van 20 echte bronnen, met vijf kernregels in het stemblad. check_stem waarschuwt voor vakjargon.
- **C, taal.** Alle 230 geurverhalen zijn in twee rondes herschreven. Verder: gidsen, lijstjes, FAQ, alle schermteksten, de redenen in de uitslag, titels en voorleesteksten. Eén naam per ding: "de keuzehulp", "gidsen". Twintig voorbeelden van voor en na staan in `docs/nacht/taal-voor-na.md`.
- **D, indelingsplan.** `docs/plan-indeling.md`: per pagina de blokken, de teksten, lege toestanden en metingen.

Controles op een lokale build: validate, check_html, check_links, check_verhalen en check_stem allemaal 0 fouten. npm test 41 van 41, wizard-check 20 van 20, livecheck in orde.

**Advies:** zet nacht-basis naar main.

## 2. Om uit te kiezen: branch nacht-voorstellen

Hierin zit nacht-basis plus alles hieronder. De controles zijn ook hier allemaal groen: npm test 81 van 81, wizard-check 20 van 20, livecheck in orde. Kijk per onderdeel naar de beelden in `na-voorstellen\` naast `voor\`.

| Onderdeel | Wat je ziet | Beeld | Advies |
| --- | --- | --- | --- |
| E1 Voor haar en Voor hem | Belofte en knop die de keuzehulp start bij vraag 2. Ingangen per situatie en per geurrichting, bekende namen, lijstjes en gidsen, alle geuren met zoeken, filters en sorteren zonder herladen, en vragen onderaan | `voor-haar-*`, `voor-hem-*` | Nemen. De pagina is lang (ongeveer 10.000 px); kijk of je een blok kwijt wilt |
| E2 Zoeken | Zoekveld in de kop van elke pagina, op naam of merk, ook met tikfouten ("chanle" geeft Chanel) | `na\zoek-*` | Nemen |
| E3 Parfumpagina | Prijs en knop in het eerste scherm op de telefoon, "Deze geur als cadeau", levertijd, vergelijkbare geuren met knop, koopbalk onderin | `parfum-met-prijs-*`, `parfum-zonder-prijs-*` | Nemen |
| E3 Uitslag | Prijs en knop direct onder de naam, een winkelknop bij de andere keuzes, Meer ideeën | `uitslag-*` | Nemen |
| E3 Home, lijstjes en gidsen | Nieuwe volgorde op Home; de videoknop valt niet meer over de titel. Lijstjes met kaartjes en knop. Gidsen verhuisd naar `/gidsen/`, oude adressen sturen door | `home-*`, `lijstje*-*`, `gids*-*` | Nemen |
| E4 Seizoen | Gemeten op 4000 zoekopdrachten. Eerste keuze buiten het gekozen seizoen: 17,2% naar 0%. "Goed om te weten" tegen een antwoord in: 33% naar 0%. Prijs daarvoor: de gelijkenis met de bekende geur zakt van 0,71 naar 0,63 | `docs/nacht/seizoen-meting.md` | Nemen |
| E5 Unisex | 59 parfums zijn unisex, met bronnen. Ze tellen mee voor haar en voor hem. Weinig effect, want alleen CK One is te koop | `docs/nacht/unisex.md` | Nemen |
| E6 Maat en delen | Een grotere fles staat alleen vooraf klaar als hij niet duurder is dan de gewone maat. Anders zie je een zin als "De 100 ml kost nu bijna hetzelfde". Stuur door via het deelmenu, WhatsApp of mail | `uitslag-*` | Nemen |
| E7 Alles "Weet ik niet" | Per budget een vaste lijst bekende geuren, en de uitslag zegt eerlijk waarom | `docs/nacht/standaardkeuzes.md` | Nemen |

Een frisse lezer die niets van de nacht wist, gaf de schermen een 7 en de teksten een 8. Zijn terechte punten zijn verwerkt (`beoordeling.md` in de map met schermbeelden, en `docs/nacht/besluiten-lezer.md`). Wat open bleef, is een ontwerpkeuze: de uitslag op de laptop, lege ruimte bij een gids en het rekenblok op Zo werkt het.

**Advies:** zet nacht-voorstellen in zijn geheel naar main, na nacht-basis. De onderdelen hangen in de code aan elkaar. Wil je er één niet, zeg het, dan haal ik het eruit.

## 3. Wat jij zelf moet doen

1. **Kijken en dan akkoord geven** voor main: eerst nacht-basis, daarna nacht-voorstellen.
2. **AWIN:** kijk na een paar dagen of de nieuwe clickrefs in je rapport verschijnen (onder andere `uitslag-1`, `parfum`, `voor-haar`, `lijstje`). AWIN beschrijft niet zwart op wit dat `clickref` op deze links werkt.
3. **Prijzen:** in de repo zijn ze van 9 december. Kijk in GitHub of het geheim `AWIN_FEED_URL` is ingevuld; zonder dat geheim haalt de maandagrun geen nieuwe prijzen op.
4. **Data:** dertien parfums bestaan waarschijnlijk niet zoals ze in de data staan, bijvoorbeeld een "Gentleman Only" van Maison Francis Kurkdjian. Een paar bodymists van Sol de Janeiro staan erin als eau de parfum. De lijst staat onderaan `docs/nacht/unisex.md`. Weghalen raakt adressen, dus dat is jouw beslissing.
5. **Video:** de voice-over is niet veranderd. Bij een nieuwe opname zou ik zeggen: "Een parfum kiezen voor iemand anders is lastig. Met de keuzehulp van ParfumPicker gaat het makkelijker. Je beantwoordt zes korte vragen, en wij zoeken de geur die past. Binnen een minuut zie je welke geur wij zouden nemen, en waarom. Gratis en zonder account. Probeer het maar." Dus geen "tool", "database", "match" of "perfecte parfum". Verander je dat, kijk dan of de kop van Home mee moet.
6. **Namen:** wie er achter de site zit, voor Over ons, en een verantwoordelijke (naam of bedrijf) voor de privacypagina.
7. **Voor Iris:** een lijstje voor Valentijnsdag (anders toont Home na 31 december "Lijstjes om uit te kiezen") en per lijstje eventueel een eigen "Onze keuze".

## 4. Wat niet lukte, en waarom

- **Chanel** staat niet in de feed van ICI Paris XL. Daarom kon het niet in de vaste lijsten van E7, en heeft het nergens een koopknop.
- **Kleine dingen uit het plan met prioriteit 3** zijn niet gebouwd: "In deze gids" (een inhoudsopgave bovenaan een gids), filters op het gidsenoverzicht en een melding bij een oude gedeelde link.
- **Drie soorten kaartjes:** Voor haar en hem, vergelijkbare geuren en lijstjes gebruiken twee functies met elk een eigen stijl. Ze werken goed, maar trek ze later gelijk.
- **Bekende namen bij vraag 2** komen nu uit `inhoud/bekende-namen.md`. Daardoor staat Acqua di Giò daar niet meer en de Profumo wel. Wil je dat anders, verschuif dan de volgorde in dat bestand.
- **Productfoto's in tests:** de winkel weigert foto's aan een robotbrowser. De schermbeelden zijn daarom met een gewone browser gemaakt. Een enkel vak bleef leeg omdat de foto nog niet geladen was; op de site zelf laden ze wel.
- **Hulpsessies zaten elkaar soms in de weg** in een gedeelde werkmap. Alles is daarna nagelopen en hersteld. Er zijn extra werkmappen blijven staan (`C:\ParfumIdee\pp-*`); die ruim ik op als je akkoord geeft.
