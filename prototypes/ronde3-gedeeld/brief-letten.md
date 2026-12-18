# Brief: vier manieren om "Waar we op letten" te laten zien

## Waarom
Op de homepage van ParfumPicker.nl (ontwerp A, `prototypes/ronde3-a/schets-6.html`) staat onder de wizard de sectie "Waar we op letten". Daar staat nu een getekend parfumflesje, met lijntjes naar zes dingen waar we op letten.

Tom, de eigenaar, wil alternatieven. Zijn woorden: "Ik zou zelfs het hele parfumflesje eventueel los willen laten. Misschien kunnen we iets anders elegant, minimalistisch doen, wat gewoon visueel uitlegt of vertelt dat we op verschillende dingen letten." Hij wil drie of vier opties die hier goed passen.

Er komen vier opties, elk van een andere maker. Jij maakt er één (zie je opdracht).

## De inhoud ligt vast
De kop en de onderregel van de sectie blijven:
- **Kop (h2):** "Waar we op letten"
- **Onderregel:** "Een goede verkoper vraagt eerst voor wie het is. Wij ook. Dit nemen we mee als we zoeken."

Daaronder staan zes onderdelen, met precies deze teksten. Je mag de volgorde kiezen.
1. **Het karakter.** Stoer, speels, elegant. Jouw woorden voor diegene.
2. **De geur die diegene al draagt.** Ken je die, dan zoeken we iets wat daarop lijkt.
3. **Top, hart en basis.** Wat je meteen ruikt, wat na een uur blijft, en wat er 's avonds nog is.
4. **Hoe aanwezig hij is.** Dicht op de huid of merkbaar in de kamer.
5. **Het moment.** Elke dag, op kantoor of voor een avond uit.
6. **Het seizoen.** Een warme geur voor de winter, iets frisser voor de zomer.

Verzin geen extra beweringen, getallen, percentages of scores.

## Wat Tom mooi vindt
- Een rijke, menselijke magazinestijl met echte foto's. Die moet blijven.
- Elegante, minimalistische tekeningen, zoals in een parfumhuis of een modeblad. Niet cartoony: geen dikke, overal even dikke omtrekken, geen speelgoedverhoudingen, geen verzadigde strepen.
- Teksten die je goed kunt lezen.
- Geen kleurwaas.

## Huisstijl
Laad dezelfde letters en `stijl.css` als `schets-6.html` (zie de `<head>`, regels 10 tot en met 15).
- **Letters:** Libre Caslon Display of Text voor koppen, Albert Sans voor kleine tekst.
- **Kleuren:** de variabelen uit `stijl.css`: `--papier`, `--linnen`, `--inkt`, `--inkt-2` en `--teal`, plus de vier geurkleuren `--fris`, `--bloemig`, `--amber` (dat is "warm") en `--hout`, elk met `-l`- en `-d`-varianten.
- **Geurkleuren:** gebruik ze spaarzaam, als accent. Geef een kleur geen betekenis die niet klopt.
- **Lijnwerk:** haarlijnen van 0,75 tot 1,25 pixel in warm donker (`--inkt` of `--inkt-2`), nooit zuiver zwart. Veel lucht.

Kijk eerst hoe de pagina er nu uitziet. Maak een schermbeeld van de hele `schets-6.html` en bekijk de sectie. Het huidige flesje staat ook in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\fles\proef2-1440.png`. Jouw optie moet een echt alternatief zijn, geen flesje met een ander jasje.

## Regels
- **Mobiel eerst.** Op 360 tot 430 pixel breed moet alles leesbaar zijn, zonder te klein te worden. Op desktop is de sectie 1120 pixel breed (de klasse `.breed`).
- **Teksten in HTML.** De zes kopjes en teksten staan als echte HTML-tekst in een lijst, niet als tekst in een SVG.
- **Toegankelijk.** Puur decoratieve SVG krijgt `aria-hidden="true"`.
- **Beweging** mag, maar ingetogen: bijvoorbeeld lijnen die zich tekenen als de sectie in beeld komt. Zorg voor een variant voor `prefers-reduced-motion`. Zonder JavaScript moet het eindbeeld zichtbaar zijn.
- **Geen afhankelijkheden.** Gebruik geen bibliotheek en geen framework.
- **Taal:** Nederlands, zonder em-dashes.
- **Foto's** komen alleen uit `prototypes/ronde3-gedeeld/fotos.json`. Lees de uitleg bovenaan. Gebruik de foto's als hotlink, zoals daar staat, en zet nooit een sfeerfoto neer alsof het een bepaald product is.
- **Skills:** lees en gebruik de skill `tekenen-en-animeren:tekenen-en-animeren`. De frontend-design-skill mag ook. Gebruik de impeccable-skill niet.
- **Lees niet:** `DESIGN.md`, `PRODUCT.md`, `docs/plan-v2.md`, `.claude/agents/` en `prototypes/ronde3-b/`.
- **Verander geen bestaande bestanden.** Anderen werken tegelijk in dezelfde map.

## Lever
Gebruik `<naam>` uit je opdracht.
1. **`prototypes/ronde3-a/letten-<naam>.html`:** een proefpagina die de letters, `stijl.css` en je eigen bestanden laadt. Daarop staat de hele sectie, dus `<section class="letten">` met de kop, de onderregel en je beeld. Zet die tussen `<!-- letten begin -->` en `<!-- letten eind -->`, zodat ik hem zo kan overnemen. Gebruik op desktop en mobiel dezelfde HTML, met CSS die per breedte aanpast. Twee aparte platen mag ook.
2. **`prototypes/ronde3-a/letten-<naam>.css`:** gebruik alleen klassen die beginnen met `l-<naam>-`, zodat niets botst met de andere opties op één vergelijkpagina.
3. **`prototypes/ronde3-a/letten-<naam>.js`:** alleen als het nodig is. Werk binnen je eigen sectie, met `[data-letten="<naam>"]`, en gebruik unieke id's.

## Controleren
De server draait op poort 4180. Maak schermbeelden met:

`node prototypes/ronde3-gedeeld/schermbeeld.js http://127.0.0.1:4180/prototypes/ronde3-a/letten-<naam>.html <uit.png> 1440 900 1`

Maak er ook een op 390 breed. Zet ze in `C:\Users\Tom\AppData\Local\Temp\claude\s\003229026694\scratchpad\letten\<naam>\`. Wees streng:
- Is het elegant en rustig?
- Begrijp je in twee seconden dat we op zes dingen letten?
- Past het bij een warm parfummagazine?
- Is alles leesbaar op mobiel?

Verbeter tot het klopt.

## Rapport
Hoogstens 60 woorden: wat je maakte, waarom het past, en de paden van twee schermbeelden. Commit niets.
