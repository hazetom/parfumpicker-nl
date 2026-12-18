# Brief: schetsen voor de wizard op Home (ontwerp A)

## Waarom
Tom (eigenaar van ParfumPicker.nl) koos ontwerp A, "warm magazine", in `prototypes/ronde3-a/`. Over de letter, de fotografie en de magazinestijl is hij tevreden. Die blijven.

Zijn bezwaar gaat over het vak op Home. Aan de wizard zie je haast niet dat het een slim hulpmiddel is dat iets voor je doet. Je kijkt er zomaar overheen, terwijl we de bezoeker juist daar zo snel mogelijk heen willen hebben.

Hij wil het vak niet groter. Hij wil dat het qua uitleg en vormgeving beter voor het voetlicht komt. Misschien zit er iets in de vorige wizard dat we kunnen gebruiken.

Nu leest het vak als een inhoudsopgave met drie links. Er is geen invoer, geen voortgang en geen teken dat er iets gaat gebeuren.

## Wat de vorige wizard deed
Zie `C:\ParfumIdee\feedback\2026-12-16\6.webp` en `...\stand\desktop-vraag4.png`. Daar zat in:
- een label "Gratis keuzehulp, zonder account";
- tastbare keuzekaarten met een klein icoon;
- een statusregel met een stipje: "752 parfums in de weging, 209 direct te koop bij ICI Paris XL";
- een voortgangsbalk;
- een paneel dat meeveranderde tijdens het antwoorden.

Neem de ideeën over, niet de vorm. Ronde apps-kaarten en een grijze schreefloze letter zijn afgekeurd. Punten en scores ook.

## Lees
- `prototypes/ronde3-a/index.html`, `stijl.css`, `site.js` en `vraag.html`: het huidige vak, de klassen en de stijl.
- `docs/stem.md`: zo praten we.
- `prototypes/ronde3-gedeeld/teksten.md`: de vaste teksten.
- `prototypes/ronde3-gedeeld/gegevens.json`: het voorbeeld van Tom, zie hieronder.
- `prototypes/ronde3-gedeeld/fotos.json`: alleen als je een andere foto nodig hebt.

Het voorbeeld van Tom: een cadeau voor hem. Hij draagt Dior Homme Intense, is gedurfd en klassiek, mag opvallen, draagt het 's avonds en op kantoor, in herfst en winter, en het budget is tot € 80.

Lees niet: `DESIGN.md`, `docs/plan-v2.md`, `.claude/agents/`, `prototypes/ronde3-b/`. Gebruik niet de impeccable-skill. De frontend-design-skill mag wel.

## Lever
- `prototypes/ronde3-a/schets-N.html`: een kopie van `index.html`. Daarin ontwerp je alleen het startvak (`section.vak-start`) opnieuw. Alles daaronder blijft precies hetzelfde.
- Een eigen `schets-N.css`, gekoppeld na `stijl.css`. Een eigen `schets-N.js` mag, na `site.js`.
- Verander **geen** bestaande bestanden. Twee andere ontwerpers werken tegelijk in dezelfde map.
- Het vak blijft ongeveer even groot als nu, op desktop en mobiel. Iets breder op desktop mag, hoger niet. De foto blijft groot aanwezig.

## Werking
- De eerste vraag werkt op Home.
- Een antwoord toont de volgende vraag in hetzelfde vak, minstens vraag 2: wat draagt diegene al? Toms voorbeeld mag het aanbevolen of eerste antwoord zijn.
- Vanaf daar gaat een duidelijke knop naar `vraag.html`, de bestaande vraag 4.
- Het pad van Toms voorbeeld volgen is genoeg. Maak geen doodlopende einden.

## Regels
- A's stijl blijft: Libre Caslon Display en Text, Albert Sans, papier, teal `#025F61` en de vier geurkleuren.
- Mobiel eerst. Het moet er op 390 en op 1440 breed allebei af uitzien.
- Altijd een variant voor `prefers-reduced-motion`.
- Toegankelijk: echte knoppen en invoervelden, zichtbare focus en labels.
- Nederlandse teksten, rustig en vriendelijk, volgens `stem.md`. Geen em-dashes.
- Geen percentages, punten of scores.
- Gebruik alleen getallen die echt kloppen: 752 parfums (`data/parfums.jsonl`) en 209 te koop (`data/aanbod.json`).
- Geen AI-beelden. Foto's komen alleen uit `fotos.json`.
- Gebruik je productfoto's van de winkel, zet er dan `referrerpolicy="no-referrer"` bij en de bestaande `.pack`-terugval. Ze laden niet in headless Chrome.

## Controleren
De server draait op poort 4180. Maak schermbeelden met:

`node prototypes/ronde3-gedeeld/schermbeeld.js http://127.0.0.1:4180/prototypes/ronde3-a/schets-N.html <uit.png> 1440 900 0`

Doe dat ook op 390 breed, en bekijk de beelden. Zet ze in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\schets-N\`, niet in de repo.

## Klaar is
Iemand kijkt vijf seconden naar de bovenkant van Home en ziet: dit is een hulpmiddel dat iets slims voor mij doet, en hier begin ik.

Lever een rapport van hoogstens 150 woorden: het idee, wat het als hulpmiddel laat zien, de bestanden en je twijfels. Commit niets.
