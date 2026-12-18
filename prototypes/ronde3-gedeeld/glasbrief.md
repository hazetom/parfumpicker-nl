# Brief: de wizard als glazen widget in ontwerp A

## Waarom
Tom (eigenaar van ParfumPicker.nl) koos ontwerp A, "warm magazine", in `prototypes/ronde3-a/`. Letter, fotografie en magazinestijl blijven.

Drie eerdere schetsen voor het vak op Home (`schets-1` tot en met `3`) vond hij niets. Zijn woorden: "het lijkt haast alsof het gewoon een formuliertje is waar je je e-mailadres achterlaat". Het moet "echt veel meer ogen als een interactief element, een soort widget", waarin "er echt iets voor je berekend wordt".

Dat had de vorige versie van de site wel: een glasachtige, Apple-achtige wizard. "Dat gaf meteen aan: hé, hier draait een soort magische app." Die moet terug, met "een klein sausje" zodat hij in de magazinestijl past. Niet groter, wel duidelijk een app.

## Kijk eerst
De beelden in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\glas-referentie\`:
- `glas-1` tot en met `glas-6` laten de oude glaswizard zien, op desktop en mobiel;
- `a-nu-*` laat het huidige vak in A zien.

Neem de **vorm** van de glaswizard over, niet alleen het idee. Dit maakte hem een app:
1. Eén afgebakend, zwevend paneel met grote ronde hoeken en een zachte schaduw. Het voelt als een appvenster, niet als een stuk pagina.
2. De vraag zelf is de kop: "Voor wie zoek je een parfum?"
3. Een pil met een gloeiend stipje: "Gratis keuzehulp, zonder account".
4. Tastbare, bolle tegels met een glanzend icoontje in een afgerond vierkant en een rond pijlknopje. Gekozen tegels krijgen een tint en een vinkje.
5. App-bediening: "Vraag 2 van 6" met een dun balkje, een ronde terugknop, een sluitknop en een grote pilvormige hoofdknop.
6. Een statusregel met een levend stipje en vette getallen.
7. Op desktop een paneel dat bij elk antwoord meebeweegt.

De oude CSS mag je lezen voor de techniek, zoals schaduwen, glans en tegels: `src/assets/css/wizard.css`.

## Het sausje van A
- **Echt glas op de foto.** Het paneel ligt op A's grote foto, met `backdrop-filter` (blur en wat verzadiging), een warme papiertint die half doorlaat en een dunne lichte rand. Zo zie je de foto er wazig doorheen. Zonder `backdrop-filter` wordt het gewoon papier. Geen gekleurde wazige vlekken: Tom keurde een kleurwaas eerder af.
- **Twee lagen letter.** De vraag staat in Libre Caslon Display, met een cursief teal accent waar dat mooi is. Alles wat bediening is, staat in Albert Sans en is strak: knoppen, pil, voortgang, tegeltekst en status. Caslon is het tijdschrift, Albert Sans is de app.
- **Warme materialen.** Tegels in een licht papierwit in plaats van koud wit. Icoontjes in de vier geurkleuren of in teal. Teal `#025F61` voor de hoofdknop, op desktop niet te zwaar.

## Het rekent echt
Het moet zichtbaar meedenken, met echte uitkomsten. Laad de echte rekenmachine:
- `<script src="/dist/assets/data/bronnen.js"></script>` geeft `window.PP_BRONNEN` (600 KB, laad het na de eerste weergave of na de eerste klik);
- `<script src="/src/assets/js/engine.js"></script>` geeft `window.ParfumEngine.explain(PP_BRONNEN, antwoorden)`;
- de antwoordsleutels staan in `docs/engine-contract.md`.

Wat je mag laten zien:
- **Een zin die meegroeit**, bijvoorbeeld: "Voor hem. Hij draagt Dior Homme Intense. Gedurfd en klassiek."
- **Hooguit één levend getal**, uit `explain().trechter`. Bijvoorbeeld hoeveel parfums direct te koop zijn: alles 209, voor hem 99, voor haar 110, na Dior Homme Intense 98, met een budget van € 80 nog 48. Laat het zacht aftellen.
- **De richting die verschuift**: de verhouding van de vier geurkleuren in `explain().top`, via `familie_hoofd` van elk parfum. Voor hem is dat eerst vooral Fris. Na Dior Homme Intense wordt het vooral Houtachtig, met wat Amber. Dat kan de vloeistof in een getekend flesje zijn, of een fijne kleurstrook. Amber is de kleur "Warm".

Wat niet mag: punten, percentages, scores, balkjes per onderdeel of een top met namen. Dat verklapt de uitslag en oogt als een spreadsheet.

## Lever
Twee ontwerpers werken tegelijk, elk aan een eigen variant:
- **Schets 4, "Glazen app op de foto".** Zoals de oude versie: de vraag is de kop, in het glazen paneel. Het paneel ligt op de volle foto. Op desktop krijgt het paneel rechts een smalle levende kolom ("Jouw zoektocht", of iets beters) met de zin, het flesje of de strook en het getal. Op mobiel staat het levende deel compact boven of onder de vraag.
- **Schets 5, "Omslag met app".** Een tijdschriftomslag met daarop een app. Links of boven staat op de foto een grote kop in Caslon, zoals de koptekst op een omslag. Rechts zweeft het glazen appvenster met de wizard, als een widget. Juist het verschil tussen omslag en app laat zien dat dit een hulpmiddel is. Op mobiel staat de kop op de foto en schuift de app half over de onderrand van de foto.

Voor allebei:
- `prototypes/ronde3-a/schets-N.html` is een kopie van `index.html`. Alleen `section.vak-start` ontwerp je opnieuw. Alles daaronder blijft precies hetzelfde.
- Een eigen `schets-N.css` na `stijl.css`, en een eigen `schets-N.js` na `site.js`.
- Verander geen bestaande bestanden.
- Het bovenste deel past op desktop (1440 x 900) in het eerste scherm en is niet hoger dan het huidige vak. Op mobiel staat de eerste vraag met de keuzes binnen het eerste scherm (390 x 844).

## Werking
- Vraag 1 werkt op Home: voor haar, voor hem, voor mezelf.
- Het antwoord schuift binnen hetzelfde paneel door naar vraag 2: "Draagt hij nu al een parfum dat je kent?" Gebruik een zoekveld op de echte lijst, met Dior Homme Intense als eerste voorbeeld en "Weet ik niet" als volwaardige keuze. Laat vanaf daar de bediening verschijnen: "Vraag 2 van 6", het balkje, terug en sluiten.
- Een derde vraag in het paneel mag: karakter, hooguit drie keuzes.
- Daarna gaat "Volgende" naar `vraag.html`. De knoptekst belooft niet meer dan wat er gebeurt.
- Bij elk antwoord beweegt het levende deel zichtbaar mee.
- Toms voorbeeld volgen is genoeg: voor hem, Dior Homme Intense, gedurfd en klassiek. Maak geen doodlopende einden.
- Maak een paar toestanden direct bereikbaar voor schermbeelden: `?toestand=hem` en `?toestand=hem-dhi`.

## Regels
- Lees ook `prototypes/ronde3-a/index.html`, `stijl.css`, `site.js`, `docs/stem.md` en `prototypes/ronde3-gedeeld/teksten.md`.
- Lees niet: `DESIGN.md`, `docs/plan-v2.md`, `.claude/agents/`, `prototypes/ronde3-b/` en de briefs of verslagen van eerdere schetsen. Gebruik de impeccable-skill niet. De frontend-design-skill mag wel.
- Mobiel eerst. Altijd een variant voor `prefers-reduced-motion`.
- Toegankelijk: echte knoppen en invoervelden, zichtbare focus, labels en `aria-live` voor het levende deel.
- Nederlands, rustig en vriendelijk, volgens `stem.md`. Geen em-dashes.
- Geen AI-beelden. Foto's komen alleen uit `prototypes/ronde3-gedeeld/fotos.json`.
- Productfoto's van de winkel krijgen `referrerpolicy="no-referrer"` en de bestaande `.pack`-terugval. Ze laden niet in headless Chrome. Dat is geen fout.

## Controleren
De server draait op poort 4180. Maak schermbeelden met:

`node prototypes/ronde3-gedeeld/schermbeeld.js http://127.0.0.1:4180/prototypes/ronde3-a/schets-N.html?toestand=... <uit.png> 1440 900 0`

Maak ze op 1440 en op 390 breed, voor de begintoestand en `hem-dhi`, en bekijk ze. Leg ze naast `glas-1` en `glas-5`. Zet ze in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\schets-N\`, niet in de repo.

## Klaar is
Iemand kijkt vijf seconden naar de bovenkant van Home en denkt: hier draait een app die iets voor mij uitrekent, en hier begin ik. Tegelijk voelt het als dezelfde warme tijdschriftsite.

Lever een rapport van hoogstens 150 woorden: het idee, wat er echt rekent, de bestanden en je twijfels. Commit niets.
