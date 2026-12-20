# Besluiten na de lezer, 20 december 2026

Een onafhankelijke lezer beoordeelde de site (`C:\ParfumIdee\nacht-2026-12-20\beoordeling.md`). Hier staat wat we ermee deden en waarom.

## Stap 1: nacht-basis (pagina's die nu al live staan)

**De geur is "het".** Overal in `inhoud/`, `build.py`, `uitleg.py` en `src/assets/js/` nagelopen. Aangepast:
- Veelgestelde vragen: "waarom hij erbij past" werd "waarom het erbij past".
- Gidsen: "zo laat je hem langer hangen", "ruik je hem alleen nog", "hoe lang hij blijft", "ruikt hij ronder", "je ruikt hem minder", "Hij begint met" (Shalimar, Terre d'Hermès), "Hij is zacht" (Miss Dior Blooming Bouquet), "probeer hem eerst", en in de gids over een cadeau dat je niet lekker vindt elke "hem" die de geur bedoelt.
- Waar "hem" de fles bedoelt, staat nu "de fles" ("Wil je de fles misschien ruilen"), zodat er geen twijfel is.
- Blijft staan: "hij" en "hem" voor de drager ("Draagt hij nu een parfum", "alleen wie naast hem staat"), en in commentaar in de code.
- De zinnen die de lezer noemde bij de uitslag ("dan komt hij beter uit") en Zo werkt het ("Je ruikt hem minder") staan niet op deze branch; die horen bij stap 2.
- 404: "Misschien is hij verhuisd" (de pagina) werd "Misschien is de pagina verhuisd".

**"Iets fris of zacht".** Die zin staat alleen op nacht-voorstellen (het blok In het kort); daar is hij aangepast. Op deze branch is alles met "iets" nagelopen: de keuzehulp maakt al "iets bloemigs", "iets warms" en "iets houtigs". Let op: de lezer schreef dat "iets fris" fout is en "iets frisses" moet zijn. Dat klopt niet: een bijvoeglijk naamwoord op -s krijgt na "iets" geen extra s (iets fris, iets vers, zie Taaladvies). Het echte foutje in "iets fris of zacht" is "zacht", dat "zachts" had moeten zijn.

**Dezelfde formule in de gids** over een cadeau voor iemand die je niet goed kent. De eerste tegenstelling ("Sommige mensen zijn er gek op, anderen ...") blijft. De tweede werd "Wie niet van zoet houdt, wordt er al snel misselijk van", de derde "Geuren met rook, leer of natte aarde. Die zijn vooral iets voor wie al veel parfums kent." De inleiding "Deze laat je beter liggen" werd "Deze geuren laat je beter liggen".

**Privacy en de foto's.** Zo zit het echt: onze eigen foto's, de video en de lettertypes staan op onze eigen site (`src/assets/`, `foto_html()` in build.py). De foto's van de parfumflessen komen uit de feed (`data/aanbod.json`, veld `foto`) en laadt de browser rechtstreeks van iciparisxl.nl (`pack_html()`). Daarnaast laadt het telscript van Umami van cloud.umami.is (`data/teller.json`), en dat stond er nog niet. De tekst zegt nu: eigen foto's, video en lettertypes van onze site; de flesfoto's "wel van buiten"; en bij de teller dat het script van de server van Umami komt, die daarbij je IP-adres ziet.

**Keuzehulp vraag 2, het voorbeeld in het zoekveld.** Het hangt nu af van voor wie je zoekt: "Bijvoorbeeld Daisy" bij haar, "Bijvoorbeeld Legend" bij hem, "Bijvoorbeeld CK One" (voor vrouwen en mannen) bij mezelf. Korte namen die niet al als knop onder het veld staan, zodat je ziet dat je ook iets anders kunt zoeken. Gemeten in Chrome: het past op 375, 390 en 1280 px (bij 375 is er 177 px ruimte; "Fahrenheit" paste daar net niet, daarom Legend). Zonder JavaScript staat er "Bijvoorbeeld CK One".

**Andere taalpunten van de lezer, op bestaande pagina's:**
- Home, het vak bij de video: "Twintig seconden: zes korte vragen" werd "Zes korte vragen, en je ziet welke geur we zouden nemen. De video duurt twintig seconden." De kop "Vind in één minuut het perfecte parfum" blijft: dat is de keuze van Tom.
- Veelgestelde vragen, "Waarom zie ik soms een parfum dat ik niet ken?": de folderzin ("precies wat je zoekt") is weg. Nu: "We kijken naar wat past bij je antwoorden, niet naar wat bekend is of veel verkocht wordt. Daardoor staat er soms een minder bekende geur bovenaan. Bij elke keuze lees je waarom het past."
- Gids over een cadeau dat je niet lekker vindt: "De feestdagen zijn voorbij" werd "Na de feestdagen of je verjaardag", want de gids staat er al vóór de feestdagen.
- Lijstje Warme wintergeuren voor hem: de vlakke middelste zin en het staartje "zoeter en kruidiger" zijn weg, en de slotzin is anders dan bij het lijstje voor haar.
- Vier geurverhalen die de lezer las: Flowerbomb ("Eén keer spuiten is genoeg, anders ruikt de hele kamer mee"), Sì Passione Intense ("Voor de zomer is het te sterk en te zwaar"), Stronger With You Parfum (de twee losse dingen in één zin zijn nu één gedachte), Eau des Merveilles ("buiten op een terras" werd "op een terras"). Goed om te weten mag één zin zijn (check_verhalen), daarom geen twee zinnen.
- Parfumpagina zonder prijs: "de winkel waar wij mee werken" werd "de winkel waarmee wij werken".
- "Cadeau-ideeën voor de feestdagen" werd "Cadeautips voor de feestdagen", op Home en in het menu. In de schreefletter van de kop staat het streepje met zoveel lucht dat het op een los streepje lijkt; "cadeautips" is één woord en zegt hetzelfde.

**Bewust gelaten op deze branch:**
- De kop "het perfecte parfum" en de voice-over van de video ("perfecte match"): keuze van Tom, en de tekst moet gelijk blijven aan het geluid.
- Over ons zonder naam en Privacy zonder verantwoordelijke: Tom koos op 19 december voor een tekst zonder namen. Een naam of bedrijf (en bij Privacy liefst ook een KvK-nummer of adres) kan alleen Tom geven.
- Prijzen van 9 december in de repo: de live site haalt bij elke build een verse feed op; `data/aanbod.json` in git blijft bewust oud (zie CLAUDE.md). De schermbeelden zijn van een lokale build.
- "Na een tijdje" in 50 van de 230 verhalen: nog geen probleem, zegt de lezer zelf. Om op te letten bij nieuwe verhalen.
- Lay-outpunten (lege ruimte op Home, de rij van vier gidsen, de lege rechterhelft bij een gids op de laptop): geen tekst, en die pagina's zijn op nacht-voorstellen opnieuw gebouwd. Zie stap 2.

## Stap 2: nacht-voorstellen (de nieuwe pagina's)

Eerst `git merge nacht-basis`. Zes botsingen in build.py en één in de FAQ. Steeds de nieuwe versie van nacht-voorstellen gehouden (menu met het seizoen, Home met het seizoensblok, koopblok van E3, de lange privacytekst, de 404 met zoekveld, de datums) en daarin de wijzigingen van nacht-basis opnieuw gezet: "de pagina" op de 404, de zin over het telscript van Umami, "waarmee wij werken", de nieuwe FAQ-zin (de vraag staat hier hoger in de lijst) en "Cadeautips" (hier in `inhoud/seizoen.md`).

**1. Voor haar en Voor hem herhalen zich niet meer.**
- *Voorbeelden bij situaties en richtingen.* `build_voor()` bepaalt de rij Bekende namen nu als eerste en telt die tien als "al getoond". `kies_voorbeelden()` laat bij te weinig keus eerst de andere familie_sub los, dan het ene merk per blok, en pas als laatste de herhaling. Zo komt een bekende naam alleen terug als een situatie of richting anders niet vol raakt. Gemeten: op Voor haar staat geen van de 24 voorbeelden in de rij, op Voor hem geen van de 21. De voorbeelden passen nog steeds bij de regels van de situatie (`_situatie_regels`); er is niets aan die regels veranderd.
- *Alle geuren begint anders.* Gekozen: de standaardvolgorde is nu "Naam, A tot Z". "Bekende namen eerst" blijft een keuze bij Volgorde, en de link bij de rij Bekende namen ("Alle geuren, bekende namen eerst") zet die keuze aan. Waarom zo: de lijst blijft compleet en het getal "Alle 110 geuren" klopt met wat je ziet (de geuren uit de rij weglaten maakt het getal raar, of je moet uitleggen waarom er tien missen); op naam is een neutrale volgorde zonder oordeel; en de bekende namen zie je al vlak erboven. Zonder JavaScript staat de lijst ook op naam. De vraag "Hoe bepalen jullie de volgorde?" zegt het nu zo.
- *Uitleg over verdienen één keer*, bij Alle geuren (daar staan de meeste knoppen, en wie via "Naar alle 110 geuren" springt, ziet hem ook). Bij Bekende namen is hij weg.
- *Eén knoptekst.* Elk kaartje heeft nu "Naar de winkel" (Voor haar en hem, lijstjes, gidsen, vergelijkbare geuren), net als de andere keuzes in de uitslag. De grote knop bij één parfum (parfumpagina, uitslag, Onze keuze in een lijstje, de koopbalk) blijft "Bekijk bij ICI Paris XL". Zo is het verschil logisch: klein kaartje tussen veel andere, of de knop bij het parfum waar je naar kijkt. Voor een schermlezer staat de winkel er wel bij ("Naar de winkel: Sauvage van Dior bij ICI Paris XL").
- *Kleine dingen op die pagina's:* de tabs met situaties breken op de telefoon af naar een tweede regel (Tot € 50 viel rechts buiten beeld); de lijst toont altijd hele rijen (24 kaartjes op vijf kolommen gaf een gat, nu 25); het voorbeeld in het zoekveld is kort genoeg voor een telefoon ("Bijvoorbeeld Libre", "Bijvoorbeeld Sauvage"); "iets fris of houtig" werd "een frisse of houtige geur".
- *Fout gevonden en gemaakt:* op Voor haar en Voor hem gaf `zoekveld.js` een consolefout, omdat de kaartjes ook een `data-zoek` hebben en het script die voor zoekvakken hield. Het script zoekt nu alleen `.zoek[data-zoek]`.

**2. Keuzehulp vraag 2 op de telefoon.** "Weet ik niet" staat nu direct onder het zoekveld, boven "Of kies een bekende naam". De bekende namen staan in een eigen blok dat net als het zoekveld verdwijnt als je "Weet ik niet" kiest of twee geuren hebt. Gemeten op 375 bij 667: de knop eindigt op 443 px, Terug en Volgende beginnen op 481 px.

**3. Parfumpagina en uitslag op de telefoon.**
- *Prijs en knop één keer.* Bovenaan staan de prijsregel en de knop, zoals E3 ze bouwde. Het koopblok daaronder toont op de telefoon geen tweede prijs en knop meer: alleen de maten, levering en de kleine regels. Kies je een maat, dan volgen de prijs en de knop bovenaan (dat deed maat.js al). Op de parfumpagina staat het koopblok nu direct onder de knop, dus kiezen en kopen liggen naast elkaar. In de uitslag staan de maten verder naar onder; daar is de koopbalk onderin de knop bij het kiezen. Daarom telt voor de koopbalk nu de rij met prijs en knop in het koopblok als zone, niet het hele blok. Op de laptop is er niets veranderd. Gemeten op 375 bij 667 (Sauvage, Boss Bottled en de uitslag): één prijs en één knop in beeld, helemaal zichtbaar.
- *Herod en andere parfums zonder verhaal.* Het blok "De geur in het kort" valt weg als de korte geurregel bovenaan er al staat (die zei hetzelfde). Het label met de geurrichting valt weg als de korte geurregel dat woord al noemt ("Warm, met honing"). Zo staat "warm" en "honing" er nog één keer.
- *Labels.* Sterkte heet nu "Ruik je van dichtbij", "Duidelijk aanwezig" of "Valt op" (was Subtiel, Gemiddeld, Opvallend), en "Uitgaan" werd "Om uit te gaan". De filters op Voor haar en Voor hem houden de korte woorden, want daar staan ze onder de kop Sterkte.
- *Afbreken in plaats van schuiven.* De labels breken af naar een volgende regel. Een rij om opzij te vegen liet niet zien dat er meer was.
- Zonder prijs: de tweede link heet nu "Of laat de keuzehulp verder zoeken vanaf Herod", zodat duidelijk is wat hij doet. Op de laptop is het lege vak met het flesje kleiner (hooguit 260 px breed).

**4. Home.** "Twintig seconden" is al op nacht-basis aangepast (de video duurt twintig seconden, de keuzehulp heeft zes vragen). De kop blijft. Het lege vak van La Vie Est Belle op `home-390.png` was een foto die nog niet geladen was, geen fout: met een gewone browser laden alle foto's van de rij (gecontroleerd, alle 954 px breed). In de nieuwe schermbeelden is La Vie Est Belle er, en is toevallig het tweede vak nog leeg; de foto's komen van de server van de winkel en de schermopname wacht twee seconden.

**5. Zo werkt het.** "Past ook goed" en "Ook het bekijken waard" staan nu als twee regels. In hetzelfde lijstje heet de geur niet meer "hij" ("Je ruikt het minder", "Deze geur kost duidelijk minder").

**6. Andere punten van de lezer.**
- De geur is "het" ook in de uitslag: "dan komt het beter uit" en "dan ruik je het beter" (engine.js; de gouden tests veranderen niet).
- In het kort van de gids: "Kies een frisse of zachte geur, niet te zoet en niet te zwaar." Twee keer "iets frisses" in `data/cadeau.jsonl` werd "iets fris" (zie stap 1: zo is het goed).
- Lijstje: "In dit lijstje: damesgeuren uit de familie warm, voor de winter, die je nu kunt bestellen." werd "Hier staan warme damesgeuren voor de winter, die je nu kunt bestellen." De regel blijft, want hij zegt eerlijk hoe het lijstje gemaakt is. `inhoud/LEESMIJ.md` noemt de nieuwe vorm.
- `data/weten-tegen.json` bijgewerkt voor de drie geurverhalen die in stap 1 veranderden (de test eist dat).

**Bewust gelaten:**
- Voor haar en Voor hem blijven lang (op de laptop ongeveer 10.000 px). De opdracht was de rij Bekende namen en de sortering te houden; nu staat er niets meer dubbel, maar korter maken vraagt een keuze over welke blokken weg mogen. Dat is voor Tom.
- Cacharel staat op Voor haar in drie situaties (één per vak). Binnen een vak is er één per merk; over de hele pagina hebben we dat niet geregeld.
- Uitslag op de laptop (twee andere keuzes op de linkerhelft), de lege rechterhelft bij een gids, het rekenblok op Zo werkt het, twee foto's onder elkaar op Gidsen (telefoon), lege ruimte op Home en "Meer lijstjes" met één lijstje: lay-out en inhoud waar eerst een ontwerpkeuze voor nodig is, of meer lijstjes van Iris.
- De donkere rand om Flowerbomb bij vraag 2 is de muis (hover) in de schermopname: het script klikt op "Voor haar" en de muis blijft op die plek staan.
- Een naam op Over ons en een verantwoordelijke op Privacy: alleen Tom kan die geven.
