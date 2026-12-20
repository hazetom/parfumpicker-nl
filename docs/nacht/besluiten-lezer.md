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
