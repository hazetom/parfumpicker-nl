# Brief: een elegant, minimalistisch parfumflesje

## Waarom
Tom (eigenaar van ParfumPicker.nl) vindt het getekende flesje "net iets te cartoony". Het moet "veel eleganter, minimalistischer". Het idee vindt hij wel goed: een parfumfles waarin je de vier geurkleuren ziet, met lijntjes naar waar we op letten.

Het flesje staat op twee plekken in ontwerp A (`prototypes/ronde3-a/`):
- **Groot**, in de sectie "Waar we op letten" op Home: `index.html` regel 85 tot en met 175. Er zijn twee platen:
  - `figure.plaat-breed` voor desktop, met viewBox `80 40 960 620`;
  - `figure.plaat-smal` voor mobiel, met viewBox `0 0 360 780`.
  De labels staan als HTML eromheen, geplaatst met `--x` en `--y` in viewBox-coördinaten. De stijl staat in `stijl.css` rond regel 203 tot en met 222.
- **Klein**, onderin het glazen appvenster van de wizard (`schets-5.js`, rond regel 44 en 111). Het is ongeveer 50 bij 80 pixels en kleurt mee met de antwoorden.

Bekijk Toms beelden in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\tom-schets5\`: `tom-1`, `tom-3` en `tom-4`.

## Waarom het nu cartoony is
- Dikke, overal even dikke donkere omtrekken.
- Speelgoedachtige, gedrongen verhoudingen.
- Een grove geribbelde hals en een blokkige dop.
- Een etiket als rechthoekig kader.
- Golvende, verzadigde strepen, met een witte glansstreep als bij speelgoed.

## Waar we naartoe willen
Denk aan de tekening van een parfumhuis of een modeblad: ingetogen, met veel lucht.
- Haarlijnen, rond 0,75 tot 1,25 pixel op het scherm. Inkt in warm donker (`--inkt` of `--inkt-2`), niet zuiver zwart. Eventueel deels transparant.
- Verfijnde verhoudingen. Een klassiek flacon met een dikke glazen bodem, aangegeven met een tweede lijn. Een slanke hals, een strakke dop of een strakke verstuiver.
- Glas zie je aan hooguit een of twee dunne lichtlijnen of een zacht verloop.
- De vloeistof is doorschijnend en zacht van kleur. Gebruik de geurkleuren `--fris`, `--bloemig`, `--amber` (voor "Warm") en `--hout`, eventueel de `-l`-varianten, met zachte overgangen tussen de lagen. Geen cartoongolven. Een vlakke laag met een heel lichte meniscus mag.
- Geen etiketkader, of hooguit een heel subtiel etiket.
- Een nevel mag, maar dan fijn en spaarzaam.
- Het takje voor het seizoen en de schaduw voor het moment mogen blijven, maar dan net zo verfijnd. Of vind een elegantere manier.

Lees en gebruik de skill `tekenen-en-animeren:tekenen-en-animeren`, over silhouet, verhoudingen en vormtaal. De frontend-design-skill mag ook. Gebruik de impeccable-skill niet.

Lees niet: `DESIGN.md`, `docs/plan-v2.md`, `.claude/agents/` en `prototypes/ronde3-b/`.

## Lever
Verander geen bestaande bestanden. Een ontwerper werkt tegelijk aan `schets-6.*`.

1. **`prototypes/ronde3-a/fles-6.js`.** Hier staat het kleine flesje, met dit vaste aanspreekpunt:
   - `window.PPFles.svg({ mix: {fris, bloemig, warm, hout}, vulling, titel })` geeft een SVG-tekst terug.
   - `mix` bevat aandelen die samen 1 zijn. Zonder mix toont het flesje alle vier gelijk. Een aandeel van 0 laat die laag weg.
   - `vulling` loopt van 0 tot 1 (standaard 0,8).
   - `titel` is optioneel; dan wordt het een `<title>` en `role="img"`, anders `aria-hidden`.
   - `window.PPFles.zet(svgElement, { mix, vulling })` past een bestaande SVG aan met een zachte overgang van hooguit 600 ms. Bij `prefers-reduced-motion` gebeurt dat zonder overgang.
   - Gebruik unieke id's per SVG, voor clipPaths en verlopen. Er kunnen er meer op één pagina staan.
   - Het flesje moet er ook klein goed uitzien, op 40 tot 60 pixel breed, op een lichte glazen achtergrond.
   - Het mag geen afhankelijkheden hebben en geen andere CSS nodig hebben, behalve de kleurvariabelen uit `stijl.css`.
2. **`prototypes/ronde3-a/fles-6.css`.** Hier staat de stijl voor de grote platen. Gebruik alleen eigen klassen met het voorvoegsel `f6-`, zodat niets botst met `stijl.css`.
3. **`prototypes/ronde3-a/fles-proef.html`.** Een proefpagina die `stijl.css`, `fles-6.css` en `fles-6.js` laadt. Daarop staan:
   - het kleine flesje in vijf toestanden: leeg, gelijk verdeeld, vooral fris, vooral houtachtig met wat warm, en vooral bloemig;
   - de twee vernieuwde grote platen. Elke plaat staat tussen `<!-- plaat-breed begin -->` en `<!-- plaat-breed eind -->`, en `<!-- plaat-smal begin -->` en `<!-- plaat-smal eind -->`. Zo kan ik ze rechtstreeks in de homepage plakken. Behoud de zes labels met dezelfde teksten. Verschuif ze waar dat mooier is.
   - onderaan, klein, de silhouetten die je verkende en niet koos, zodat Tom ze kan zien.

## Controleren
De server draait op poort 4180. Maak schermbeelden met:

`node prototypes/ronde3-gedeeld/schermbeeld.js http://127.0.0.1:4180/prototypes/ronde3-a/fles-proef.html <uit.png> 1440 900 1`

Maak er ook een op 390 breed. Vergelijk ze met `tom-4` en wees streng: lijkt het op de tekening van een parfumhuis, of nog op clip-art? Zet de beelden in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\fles\`.

Lever een rapport van hoogstens 120 woorden: wat je koos en waarom, en je twijfels. Commit niets. Geen em-dashes in teksten.
