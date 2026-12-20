# Besluiten bouwer E3b (nacht 19 op 20 december 2026)

Wat ik bouwde volgens `docs/plan-indeling.md`, de keuzes die Tom misschien anders had gemaakt, en wat niet lukte. Branch `nacht-e3b`.

## Wat er staat

1. **Home** (commit d2b814db): de volgorde uit het plan (keuzehulp, Zelf rondkijken, video, het seizoen, bekende namen, gidsen). De knop "Bekijk de video" staat nu linksonder in de video en niet meer over de titel (ook op 1280 en 1440). Video, voice-over en de kop "Vind in één minuut het perfecte parfum" zijn niet veranderd.
2. **Lijstjes** (1ce44001): elk lijstje heeft het parfumkaartje met knop (`parfum_kaart_html()`, clickref `lijstje`), de zin waarom hij erin staat, Goedkoopste eerst of Bekende namen eerst, de eerste twaalf in beeld en "Toon er nog ...". Optioneel Onze keuze uit dit lijstje (`eerste_keuze`, `eerste_reden`, clickref `lijstje-keuze`). Het overzicht heeft het blok Nu uit `inhoud/seizoen.md`.
3. **Gidsen** (0034ef28): alles staat onder `/gidsen/`. Het oude overzicht en de vijf gidsen onder `/cadeau-inspiratie/` sturen door. Nieuw: In het kort, `[[parfum:id]]` als kaartje in de tekst, `[[keuzehulp]]` als vlak, Genoemd in deze gids met knop, Lees ook met twee gidsen en een lijstje.
4. **Zo werkt het, Over ons, Veelgestelde vragen, 404, Privacy** (b5215446).

Alle checks zijn groen (zie onderaan).

## Keuzes die Tom misschien anders wil

### Home
- **Het blok van het seizoen komt uit `inhoud/seizoen.md`.** Nu Feestdagen tot en met 31 december. Na die dag verbergt de browser het blok en toont "Lijstjes om uit te kiezen" met de nieuwste drie, ook als niemand de site opnieuw bouwt. Valentijnsdag staat klaar, maar telt pas mee als er een lijstje voor is (er is er nu geen). Hetzelfde blok staat in het menu op de telefoon.
- **Tegel Budget gaat naar het lijstje Parfum tot € 50**, niet naar een filter op Voor haar of Voor hem: voor een budget weet je vaak nog niet voor wie.
- **Bij Bekende namen** is het laatste kaartje "Alle {n} geuren voor haar/hem". De tabs haar en hem staan er alleen als beide minstens vier geuren hebben.

### Lijstjes
- **Een lijstje toont alle passende geuren**, niet meer hooguit twaalf. De eerste twaalf staan in beeld, de rest achter "Toon er nog ...". Zonder JavaScript staan ze er allemaal.
- **Volgorde:** standaard Goedkoopste eerst (zoals altijd). Bekende namen eerst volgt de lijst in `inhoud/bekende-namen.md`. De knoppen verschijnen alleen als er minstens twee bekende namen in het lijstje staan en meer dan drie geuren.
- **Kort lijstje (drie tot vijf):** onder de geuren een vlak met "Een kort lijstje" en een link naar Voor haar of Voor hem met dezelfde filters (familie, budget). Een lijstje met minder dan drie verschijnt niet; de bouw meldt welk bestand.
- **Groepen op het overzicht** (Voor haar, Voor hem, Per budget, Per moment en seizoen) komen pas als een groep er twee heeft. Nu staan de lijstjes die niet in Nu staan onder "Meer lijstjes".
- **Het slot van een lijstje** start de keuzehulp met voor wie al ingevuld (en budget als het lijstje een prijsgrens heeft), van=lijstje.
- Ik heb **geen `eerste_keuze` ingevuld** bij de bestaande lijstjes: dat is een redactiekeuze voor Iris. Getest met een tijdelijk lijstje en weer weggehaald.

### Gidsen
- **Het keuzehulpvlak zonder `[[keuzehulp]]`:** het plan zegt "na de tweede tussenkop". Ik zet het aan het eind van het stuk onder de tweede tussenkop, vlak vóór de derde. Zo valt het niet midden tussen een kop en zijn eerste alinea. Heeft een gids minder dan drie tussenkoppen, dan staat het aan het eind van de tekst.
- **`soort`, `voor` en `samenvatting` heb ik zelf ingevuld bij de vijf gidsen.** Soort: cadeau (1), uitleg (3), na-het-kopen (1). Voor: overal iedereen. De samenvattingen zijn drie korte punten uit de tekst zelf, zonder nieuwe feiten. Tom of Iris mag ze herschrijven.
- **Groepen op `/gidsen/`** komen pas als elke soort er twee heeft. Nu: uitgelicht, dan "Meer gidsen" in één rij, nieuwste eerst. Op telefoon met de foto links, op desktop drie kolommen.
- **In deze gids** (inhoudsopgave) en `leesdiepte` heb ik niet gebouwd: prioriteit 3 in het plan. Elke tussenkop heeft wel al een id, dus het kan later zonder de teksten aan te raken.
- **Genoemd in deze gids** toont alleen geuren die nu te koop zijn (zoals het was). Een gids zonder zulke geuren heeft het blok niet. Een kaartje in de tekst (`[[parfum:id]]`) van een geur die niet te koop is, staat er wel, zonder knop en met "Nu niet te koop".
- **Doorverwijzingen:** ik heb het overzicht en de vijf bestaande gidsen in `data/doorverwijzingen.json` gezet. Een nieuwe gids hoeft daar niet bij. Wordt een oude gids ooit weggehaald, dan moet zijn regel er ook uit, anders stopt de bouw.

### Zo werkt het
- **De zin over prijzen.** Het plan zegt "Prijzen halen we elke week opnieuw op". De workflow doet dat elke maandag, maar alleen als het secret `AWIN_FEED_URL` gevuld is, en de prijzen zijn nu van 9 december. Daarom staat er: "Waar we een prijs tonen, staat de datum erbij. Die van nu zijn van 9 december." Dat klopt altijd. Staat de wekelijkse update aan, dan kan de zin van het plan terug.
- **De woorden in je uitslag** zijn nagelopen in `engine.js`. Erbij gekomen: "Lijkt meer op ..." en "Past ook goed, Ook het bekijken waard", want die geeft de engine ook. "Voordeliger" staat er als "kost duidelijk minder", want de engine geeft het pas bij minstens 15 procent minder.
- **Aantallen** komen uit de data: 751 parfums, 208 te koop (het plan noemde 752 en 209).

### Veelgestelde vragen
- **"Kan ik de keuzehulp gebruiken als ik bijna niets weet?"** Het plan zegt "Bij elke vraag kun je ‘Weet ik niet’ kiezen". Dat klopt niet helemaal: bij voor wie is het niet zo, en bij het budget heet het "Maakt niet uit". Nu: "Bij de meeste vragen kun je ‘Weet ik niet’ kiezen, en bij het budget ‘Maakt niet uit’."
- **"Waar komen de prijzen vandaan?"**: zonder "elke week" (zie hierboven).
- **"Waarom alleen ICI Paris XL?"**: zonder "voorraad", want of we voorraad krijgen weet ik niet zeker. Nu: "Omdat we daar nu prijzen en foto's van krijgen."
- **"Wie maakt ParfumPicker?"**: alleen een verwijzing naar Over ons, zonder iets over wie of hoeveel mensen. Dat staat nergens vast.
- De onderwerpen staan op desktop rechts als vaste lijst (prioriteit 3 in het plan, maar het was klein).

### 404
- Hoofdknop Start de keuzehulp (van=404), twee knoppen met een rand voor Voor haar en Voor hem, daaronder de link naar de lijstjes. Op telefoon is de foto weg. Het zoekveld met de woorden uit het adres bestond al.
- `pagina-niet-gevonden` is nieuw (in `main.js`). De teller laadt later dan de pagina, dus het script probeert het een paar keer.

### Privacy
- Wat we tellen staat nu in vier groepen (De keuzehulp, Zoeken en rondkijken, Kaartjes en knoppen, Een kapotte link), in gewone woorden, zonder namen van events. Met de zin "Wat je in het zoekveld tikt, slaan we nooit op."

### Overig
- Nieuwe css-bestanden: `gids.css`, `lijst.css`, `home.css`, `paginas.css`. `style.css` heb ik niet aangeraakt. Omdat `overzicht.css` en `parfum.css` later komen en ook regels voor het parfumkaartje hebben, staat er in mijn regels steeds een klasse van de pagina voor.
- `docs/metingen.md` is bijgewerkt: plekken `lijstje`, `lijstje-keuze`, `gids`; events `kaart-home`, `pagina-niet-gevonden`, en de nieuwe plekken van `naar-lijstje`, `naar-gids`, `ingang` (tegel), `sorteren`, `faq-open`, `kaart-lijstje`, `kaart-gids` en `wizard-gestart` (van).
- `inhoud/LEESMIJ.md` beschrijft de nieuwe velden voor gidsen en lijstjes, `[[parfum:id]]`, `[[keuzehulp]]` en `seizoen.md`.

## Wat niet lukte of open blijft

- In deze gids en `leesdiepte` (prioriteit 3), en filterknoppen op `/gidsen/` (pas bij meer dan twaalf gidsen).
- Geen `eerste_keuze` bij de bestaande lijstjes (redactie).
- Een lijstje voor Valentijnsdag ontbreekt nog; zonder dat blijft het seizoen na 31 december "Lijstjes om uit te kiezen".

## Controles (na de laatste bouw)

| Controle | Uitkomst |
| --- | --- |
| `python build.py` | goed, 7 doorverwijzingen, 248 adressen in de sitemap |
| `validate_parfums.py` | 751 parfums, geen fouten |
| `check_html.py` | 778 bestanden, 0 problemen |
| `check_links.py` | 32.582 links, geen gebroken |
| `check_verhalen.py` | 230 verhalen, 0 fouten |
| `check_stem.py` | 0 meldingen, 0 waarschuwingen (drie waarschuwingen in mijn eigen teksten herschreven) |
| `npm test` | 81 goed, 0 fout |
| `wizard-check.js` | 20 controles, 0 fouten. Uitvoer in `C:\ParfumIdee\nacht-2026-12-20\wizard-check-e3b` |
| Chrome op 375, 390, 1280 en 1440 | Home, overzicht en alle vier lijstjes, overzicht en alle vijf gidsen, Zo werkt het, Over ons, FAQ, 404, Privacy en een oud gidsadres: geen consolefouten, geen horizontale overloop. Het oude adres komt uit op `/gidsen/...`. In `dist/` linkt niets meer naar `/cadeau-inspiratie/` behalve de doorverwijspagina's zelf |
| Randgevallen | Getest met tijdelijke bestanden, daarna weggehaald: lijstje met 1 en 0 geuren (verschijnt niet, melding met bestandsnaam), kort lijstje met 4 geuren en een lange titel, Onze keuze, gids met een kaartje van een geur die niet te koop is, gids zonder genoemde geuren, onbekend id in `[[parfum:...]]` (bouw stopt met bestandsnaam) |

Schermbeelden: `C:\ParfumIdee\nacht-2026-12-20\na\` (390 en 1280, hele pagina).
