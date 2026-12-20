# Besluiten E (engine en data), nacht 20 december 2026

Keuzes die ik zonder Tom maakte, met één regel waarom. Branch `nacht-voorstellen`.

## E4: seizoen

- **Buiten het seizoen = geen enkel seizoen uit de gekozen groep**, plus een strengere maat (meer seizoenen uit de andere groep): de eerste is wat de engine al als 0 telde, de tweede vangt "herfst, lente en winter" bij een zomervraag.
- **Seizoen 3 en glijdend:** bij 2 bleef de eerste keuze in 10 procent buiten het seizoen; 3 bracht het samen met de keuzeregel op 0. Glijdend, omdat een herfst-en-lentegeur geen volle zomergeur is.
- **Gelijkenis 6:** houdt het aandeel van de bekende geur in het maximum bijna gelijk (40 tegen 42 procent); 7 gaf meer andere keuzes buiten het seizoen.
- **Wat "tegen een antwoord" is:** zwaar = seizoen past niet, sterkte twee stappen ernaast, of het geurverhaal zegt het zelf. Zo'n parfum is nooit de eerste keuze, ook als de hoogste zonder botsing ver lager staat: Tom vroeg om "nooit", en de bekende geur blijft zichtbaar via "Lijkt meer op" en de tip boven budget.
- **Een stap naast de sterkte is geen tegenspraak** (telt half, zo staat het op "Hoe het werkt"): de eerste keuze houdt dan zijn plek en krijgt een spuittip in plaats van "steviger dan je vroeg". Ruilen tot 1 punt lager kostte gelijkenis zonder dat de bezoeker er iets aan had.
- **De verhaalzinnen met de hand gelabeld** in `data/weten-tegen.json` in plaats van met zoekwoorden: zinnen als "Voor overdag is de Eau de Toilette lichter" zijn met regels niet goed te vangen. Een test houdt het bestand in de pas met de verhalen.
- **Labels per verhaal:** een verwijzing naar een zwaardere of lichtere variant ("voor de winter is er ook ...") telt als tegen dat seizoen; alleen "blijft lang hangen" of "is zoet" telt nergens tegen (daar is geen vraag over).
- **Teksten in engine.js:** bestaande zinnen niet aangeraakt (een andere sessie herschrijft ze). Nieuw zijn alleen de vier spuittips. `wetenSoort` zegt los van de tekst waar een zin over gaat, zodat de regel blijft werken als de zinnen veranderen.
- **`prototypes/voorbeeld/` niet opnieuw gemaakt:** prototypes, en het samenvoegen met `nacht-basis` zou er alleen botsingen in geven.

## E5: unisex

- **Maatstaf Fragrantica "for women and men" bij onze concentratie:** dat zegt hoe mensen de geur dragen, niet alleen hoe het merk hem verkoopt. Daarom blijven drie Jo Malone-geuren dames, al noemt het merk alles unisex.
- **Bron via zoekresultaten:** Fragrantica blokkeert ophalen; de paginatitel in de zoekresultaten noemt het geslacht letterlijk. Kayali Vanilla 28 zelf nagekeken.
- **Twee foute geslachten rechtgezet** (Jazz Club naar heren, Acqua di Parma Profumo naar dames): klein, met bron, en anders kreeg een man een damesgeur.
- **Parfums die niet lijken te bestaan niet weggehaald:** dat raakt adressen en doorverwijzingen; lijst staat in `docs/nacht/unisex.md` voor Tom.
- **Label "Voor haar en hem" op elk kaartje van een unisexgeur,** niet alleen op Voor haar en Voor hem: zo leest het overal hetzelfde. Eén regel in `build.py` en één in de css.
- **`lijstjes.py` niet aangepast:** unisex in een lijstje voor haar of hem verandert Iris' lijstjes; dat beslist Tom.

## E7: standaardkeuzes

- **"Bijna niets" = geen bekende geur, richting, karakter en sterkte.** Moment en seizoen zeggen te weinig om een ranking op te bouwen (dan staat bijna alles gelijk en beslist het alfabet), maar wel genoeg om uit de vaste lijst te kiezen. Daarom tellen ze daarbinnen mee.
- **Drie lijsten:** haar, hem en mezelf (bij "voor jezelf" zonder voorkeur). Wie voor zichzelf dames- of herengeuren kiest, krijgt de lijst van haar of hem: die past beter dan een gemengde lijst.
- **De uitslag toont nu een eerste keuze** in plaats van "Vertel ons nog één ding": de opdracht vraagt een eerste keuze uit de lijst. De vraag om één ding te vertellen blijft als link in het uitlegkader.
- **Niet te zoet en niet te sterk boven bekend:** La Vie Est Belle, Flowerbomb, 1 Million en Stronger With You bleven eruit, al zijn ze populair; bij een onbekende smaak is zoet en sterk het grootste risico (community).
- **CK One bovenaan bij mezelf:** de enige unisexgeur die te koop is.
- **Aanvullen uit de andere stappen van dezelfde lijst** als er te veel wegvalt, en pas als alles weg is het oude gedrag: zo blijft de keuze met de hand gemaakt zolang dat kan.
- **De uitleg zegt eerlijk wat er gebeurde** ("Je liet de vragen open. Daarom kozen we uit geuren die bij heel veel mensen goed vallen"), zonder "veilige keuze" (staat op de verboden lijst).
