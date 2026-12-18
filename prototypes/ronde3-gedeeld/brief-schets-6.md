# Brief: schets 6, de volgende versie van schets 5

Tom koos schets 5 ("Omslag met app") als basis: "zit redelijk in de buurt". Zijn beelden staan in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\tom-schets5\`. Bekijk ze eerst. Zijn scherm is ongeveer 2000 pixels breed.

Maak `prototypes/ronde3-a/schets-6.html`, `schets-6.css` en `schets-6.js` als kopie van schets 5, en werk daarin. Schets 5 blijft staan zoals hij is. Verander geen andere bestanden.

## Wat Tom wil

**1. Een directere kop, die je kunt lezen.**
"Welk parfum maakt diegene blij?" is te zacht en te indirect, want de site heet ParfumPicker. Het moet to the point zijn, in de geest van "binnen 1 minuut het perfecte parfum gevonden". De witte tekst op het lichte pakpapier was ook slecht leesbaar.
- Maak vier kopvoorstellen, te wisselen met `?kop=1` tot en met `4`. Standaard staat 1.
  1. "Het perfecte parfum, in één minuut gevonden."
  2. "Vind in één minuut het perfecte parfum."
  3. "Zes vragen. Eén minuut. Het perfecte parfum."
  4. "In één minuut weet je welk parfum je geeft."
- Gebruik bij elke kop een korte, feitelijke onderregel. Bijvoorbeeld: "Voor een cadeau of voor jezelf. Wij zoeken in 752 parfums en zeggen welk we zouden nemen, en waarom."
- Het accent mag cursief zijn, zoals bij "blij" nu.
- Maak de tekst overal goed leesbaar, ook op 1280, 1440, 1920 en 2000 breed en op mobiel. Gebruik een donkerder verloop aan de tekstkant, een andere uitsnede van de foto, of allebei. Controleer het contrast echt op het beeld. De foto moet wel mooi blijven.

**2. Een beter leesbare letter in de wizard.**
Caslon Display is in het appvenster niet goed genoeg leesbaar. De omslagkop buiten het venster blijft wel Caslon. Maak drie letters te wisselen met `?letter=`, voor de vraagkop en de meegroeiende zin in het venster:
- `albert`, de standaard: Albert Sans halfvet, al geladen.
- `geist`: de letter van de vorige glaswizard, die als app overkwam. Laad hem uit `/src/assets/fonts/` (Geist-Regular, Geist-SemiBold), op dezelfde manier als `src/assets/css/style.css` regel 8 tot en met 10.
- `newsreader`: een goed leesbare krantenschreef van Google Fonts, voor wie het tijdschriftgevoel in het venster wil houden.

Kies maten die op glas goed leesbaar zijn.

**3. De hele wizard in het venster.**
Tom merkte dat je na een paar vragen naar een andere pagina gaat. Alle zes vragen moeten in het venster gebeuren, met de teksten uit `prototypes/ronde3-gedeeld/teksten.md` (vraag 2 tot en met 6):
- Bij "Weet ik niet" in vraag 2 komen de vier richtingen: Fris, Bloemig, Warm en Houtachtig, elk met een kleurstip.
- Na vraag 6 volgt het rekenmoment in het venster. Drie zinnen komen na elkaar ("We zoeken geuren die op Dior Homme Intense lijken." / "We kijken wat er binnen € 80 te koop is." / "Gevonden. Dit zouden wij nemen."), het flesje vult zich, en er is een knop "Overslaan".
- Daarna ga je naar `uitslag.html`.
- Het levende getal telt mee met het budget. Voor Toms voorbeeld is dat 98 en met € 80 nog 48. Reken het uit met `explain()`; het mag niet vast in de code staan.

**4. Meer en logischere suggesties bij "Draagt hij nu al een parfum dat je kent?"**
Drie is te weinig. Toon direct (dus niet uitklappen) een rij bekende keuzes, passend bij voor wie het is:
- **Voor hem:** `dior-sauvage-edt`, `chanel-bleu-de-chanel-eau-de-parfum`, `armani-acqua-di-gio`, `dior-homme-intense`, `paco-invictus`, `versace-eros-edt`, `armani-stronger-with-you`, `jpg-le-male`, `paco-1million`, `boss-bottled`.
- **Voor haar:** `chanel-coco-mademoiselle-edp`, `lancome-la-vie-est-belle`, `ysl-black-opium`, `carolina-herrera-good-girl`, `dior-jadore-edp`, `ysl-libre-edp`, `dior-miss-dior-edp`, `giorgio-armani-si`, `vr-flowerbomb`, `mugler-alien`.
- **Voor mezelf:** de eerste vijf van elk.

Haal namen en merken uit de gegevens, niet uit je hoofd. Een klik op een suggestie kiest hem, net als een keuze in het zoekveld. Het zoekveld blijft bovenaan.

**5. Alle karakters direct in beeld.**
Er stonden er maar drie. Laat alle twaalf meteen zien: zelfverzekerd, elegant, fris, warm, modern, gedurfd, verfijnd, speels, klassiek, mysterieus, sportief en stoer. Dus niet uitklappen. Hooguit drie zijn kiesbaar, plus "Weet ik niet". Het venster mag hiervoor rustig uitschuiven: de hoogte beweegt zacht mee, en op desktop mag het venster ook iets breder worden. Doe hetzelfde bij andere vragen die meer ruimte nodig hebben.

**6. Het flesje.**
Tom vindt het getekende flesje te cartoony. Een illustrator maakt tegelijk een nieuwe, elegante versie in `prototypes/ronde3-a/fles-6.js`. Die heeft dit vaste aanspreekpunt:
- `window.PPFles.svg({ mix: {fris, bloemig, warm, hout}, vulling, titel })` geeft een SVG-tekst terug.
- `mix` bevat aandelen die samen 1 zijn; zonder mix toont het flesje alle vier gelijk.
- `vulling` loopt van 0 tot 1.
- Wil je soepele overgangen, roep dan `window.PPFles.zet(svgElement, { mix, vulling })` aan op een bestaande SVG.

Laad `fles-6.js` vóór `schets-6.js`. Gebruik `PPFles` als het bestaat. Zo niet, teken dan tijdelijk een eenvoudig rechthoekig flesje met dunne lijnen. Teken zelf geen nieuwe fles. Raak de sectie "Waar we op letten" in `schets-6.html` niet aan; die bouw ik later in.

## Wat blijft
- Schets 5 is de basis: de omslag links, het glazen appvenster rechts, en op mobiel het venster half over de foto. Verder blijven de pil, de bolle tegels, voortgang, terug, sluiten, de pilknop, de zin die meegroeit en één levend getal.
- Behoud alle regels uit `prototypes/ronde3-gedeeld/glasbrief.md`: geen punten, percentages of scores; alleen echte getallen; mobiel eerst; `prefers-reduced-motion`; toegankelijk; geen em-dashes.
- Laat de toestanden `?toestand=hem`, `hem-dhi` en `hem-dhi-gk` werken, en voeg `?toestand=rekenen` toe.
- Zet de keuzes voor kop en letter in een klein, duidelijk gemarkeerd proefpaneeltje linksonder ("Alleen in het prototype"), zodat Tom kan wisselen zonder de URL te typen. Het mag niets anders afdekken.

## Controleren en leveren
- Maak schermbeelden op 2000x1250, 1440x900 en 390x844, voor de begintoestand, `hem-dhi` en vraag 3, en voor alle vier koppen op desktop.
- Kijk zelf of de kop leesbaar is en of de twaalf karakters prettig staan.
- Zet de beelden in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\schets-6\`.
- Lever een rapport van hoogstens 150 woorden. Commit niets.
