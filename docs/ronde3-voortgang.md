# Ronde 3: voortgang

> **Historisch document.** Stand op 17 december 2026, voor de livegang. Sindsdien is er veel veranderd: de site staat live sinds 18 december, en sinds 19 december geldt huisstijl F, "inkt en goud" (`docs/design/wizard-f.md`): inktblauw `#1B2340` met goud, Instrument Serif voor grote koppen en Plus Jakarta Sans voor de rest. De letters en kleuren van ontwerp A hieronder (Libre Caslon, Albert Sans, teal) gelden niet meer. Op Home staat sinds 19 december de uitlegvideo in plaats van de ring. Wat er daarna gebeurde staat in `docs/nacht/ochtendrapport.md` en in de git-geschiedenis.

Stand op 17 december 2026. Dit vult `docs/plan-v3.md` aan: het plan blijft leidend, dit bestand zegt wat er al gedaan en besloten is.

## Kort

- Fase 0 en fase 1 zijn uitgevoerd.
- Tom koos **ontwerp A, "warm magazine"**. Daarna is het vak op Home in zes schetsen uitgewerkt tot **schets 6**.
- **Niets gecommit.** Alles staat als nieuwe of gewijzigde bestanden op branch `ronde-3-website`.
- **De echte site is niet aangeraakt:** `src/` en `build.py` zijn ongewijzigd.
- **Fase 2 is nog niet begonnen.** Wacht op Toms akkoord.

## Fase 0: gedaan

- `PRODUCT.md` herschreven volgens hoofdstuk 3 van het plan. `DESIGN.md` gemarkeerd als oud.
- `docs/stem.md`: het stemblad voor alle teksten.
- `docs/referenties-v3.md`: zes echte sites, met per site één ding dat we overnemen.

## Fase 1: Toms keuzes

1. **Ontwerp A** (`prototypes/ronde3-a/`) boven B (`prototypes/ronde3-b/`, lichte parfumwinkel). Wat blijft:
   - de magazinestijl;
   - de letters (Libre Caslon voor koppen, Albert Sans);
   - het warme papier;
   - echte foto's.
2. **Het vak op Home moet ogen als een slimme app**, zoals de glazen wizard van ronde 2 maar met een magazinesausje. Dat heeft vijf rondes nodig gehad:
   - **Schets 1 tot en met 3** (vragenkaart, zoekveld, fles die meedenkt) wees Tom af: "het lijkt haast alsof het gewoon een formuliertje is".
   - **Schets 4** (glazen app op de foto) en **schets 5** (omslag met app) kwamen daarna. Schets 5 was "redelijk in de buurt".
   - **Schets 6** is schets 5 met al zijn punten erin. Tom vindt hem "voor nu prima".
3. **Kop:** kop 2, "Vind in *één minuut* het perfecte parfum." De oude kop "Welk parfum maakt diegene blij?" was te zacht en te indirect.
4. **Letter in de wizard:** Albert Sans. Caslon is in de wizard te slecht leesbaar.
5. **"Waar we op letten":** de ring (`letten-ring.*`), gekozen uit vier opties: geurstrips, draden, ring en zes foto's. De grote getekende fles is daar weg. Het kleine flesje onderin de wizard blijft.

## Schets 6: wat erin zit

Bestanden: `prototypes/ronde3-a/schets-6.html`, `.css` en `.js`, plus `letten-ring.*` en `fles-6.js`.

- **Omslag:** de kop links op de foto, met de foto alleen donkerder achter de tekst. Daarnaast een zwevend glazen appvenster.
- **Alle zes vragen en het rekenmoment** staan in het venster. Pas daarna ga je naar `uitslag.html`.
- **Vraag 2:** tien bekende parfums per geslacht om aan te klikken, zoals Sauvage, Bleu de Chanel, Coco Mademoiselle en La Vie est Belle. Zoeken op naam of merk kan ook.
- **Vraag 3:** alle twaalf karakters staan direct in beeld. Het venster schuift daarvoor iets breder uit. Bij meerkeuze staan vierkantjes, bij één keuze rondjes.
- **Onderin een levende strook:**
  - een groeiende zin, bijvoorbeeld "Voor hem. Hij draagt Dior Homme Intense. Gedurfd en klassiek...";
  - een groot getal dat aftelt: 209, dan 99, dan 98, en bij een budget tot € 80 nog 48;
  - een klein flesje dat meekleurt.
  De getallen komen echt uit `explain()`.
- **Rekenmoment:** drie zinnen, terwijl het flesje zich vult.
- **Proefpaneel linksonder** ("Alleen in het prototype"): wisselt tussen vier koppen en drie letters. Dat paneel gaat er bij het bouwen uit.
- **Testen:** met `?toestand=` open je een tussenstap direct, bijvoorbeeld `hem`, `hem-dhi-gk`, `vraag6` of `rekenen`.

## Nog open

- **Het rekenmoment** oogt nog wat als een laadscherm. Dat zei de laatste frisse blik. Ik heb Tom gezegd dat ik dat graag aanpak, en hij heeft er nog niet op gereageerd.
- **De uitslag van ontwerp A** (`ronde3-a/uitslag.html`) is na Toms keuze niet meer apart besproken. Laat hem die zien voordat fase 2 begint.
- **De drie vragen uit hoofdstuk 12 van het plan** hebben nog geen antwoord: percentage weg, tip boven budget en iets over Tom. Het voorstel geldt.
- **Opruimen bij het bouwen:**
  - het proefpaneel;
  - de wissel tussen koppen en letters in `schets-6.js`;
  - de Newsreader-link in `schets-6.html`.

## Waar alles staat

- **Overzichtspagina:** `prototypes/ronde3.html`. Open hem met `bekijk-prototypes.bat`, of start de server op poort 4180 in de repo-root en ga naar `/prototypes/ronde3.html`.
- **Ontwerp A:** `prototypes/ronde3-a/`.
  - Home en de rest van A: `index.html`, `vraag.html`, `rekenen.html`, `uitslag.html`, `stijl.css`, `site.js`.
  - Schetsen: `schets-1` tot en met `schets-6`.
  - Flesje: `fles-6.*` en de proefpagina `fles-proef.html`.
  - De vier opties voor "Waar we op letten" naast elkaar: `letten-opties.html`.
- **Ontwerp B:** `prototypes/ronde3-b/`.
- **Gedeeld:** `prototypes/ronde3-gedeeld/`.
  - Briefs: `schetsbrief.md`, `glasbrief.md`, `brief-schets-6.md`, `brief-fles.md`, `brief-letten.md`.
  - `fotos.json`: de gekeurde Unsplash-foto's. Lees de uitleg bovenin.
  - `teksten.md` en `gegevens.json`.
  - Hulpmiddelen:
    - `schermbeeld.js`: `node prototypes/ronde3-gedeeld/schermbeeld.js <url> <uit.png> [breedte] [hoogte] [vol]`
    - `doorklik-schets6.js`: klikt schets 6 door tot de uitslag, met fouten en de levende zin.
- **Toms schermbeelden:** `C:\ParfumIdee\feedback\2026-12-16\`. Zijn opmerkingen bij schets 5 staan in de submap `schets5/`.

## Werkafspraken uit deze ronde

- **Waar Tom op let:**
  - directe koppen;
  - goed leesbare tekst, ook op foto's;
  - in de wizard gaat leesbaarheid voor sfeer;
  - alle keuzes direct in beeld, met bekende voorbeelden;
  - tekeningen elegant en minimalistisch, nooit cartoony;
  - geen scores, punten of percentages.
- **Een ontwerper of Reviewer krijgt nooit** `DESIGN.md`, `docs/plan-v2.md`, het oude `PRODUCT.md` of `.claude/agents/`.
- **De ontwerphook** meldt Albert Sans en het crèmekleurige papier als afwijking van `DESIGN.md`. Dat is vals alarm: `DESIGN.md` is verouderd, en die letter en dat papier horen bij ontwerp A.
- **Productfoto's van iciparisxl.nl** laden niet in een headless browser. Omzeil die beveiliging niet; bekijk ze in de gewone browser.
- **De ingebouwde browser van de app** zet timers stil als het venster verborgen is. Het rekenmoment blijft daar dan hangen. Controleer zulke stappen met de headless scripts hierboven.

## Eerste bericht voor de nieuwe chat

> Lees `C:\ParfumIdee\parfumpicker-nl\docs\plan-v3.md` en daarna `docs\ronde3-voortgang.md`. Jij bent de dirigent van ronde 3. Fase 0 en 1 zijn klaar en ontwerp A met schets 6 is gekozen. Begin met wat ik je nu vraag; start fase 2 pas als ik dat zeg.
