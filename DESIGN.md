---
# Bijgewerkt 20 december 2026, huisstijl F.
version: F
name: ParfumPicker
description: Inkt en goud. Een warme Nederlandse parfumsite, met echte foto's en flessen, die klinkt als een vriend met verstand van parfum.
colors:
  ink: "#1B2340"            # koppen, tekst, primaire knoppen, gekozen keuzes, voortgang
  ink-muted: "#565B70"      # secundaire tekst
  gold: "#A06B1C"           # accentwoord en iconen op licht; tekst alleen vanaf 20px of 18px vet
  gold-dark: "#74500F"      # kleine gouden tekst
  gold-light: "#EBCB8B"     # goud op donker, nooit op licht
  cream: "#FCFAF6"          # pagina en kaarten
  sand: "#F4ECDC"           # banden, labels, de flesjesbalk, linnen vlak onder productfoto's
  line: "#ECE5D8"           # randen en scheidingslijnen
  line-strong: "rgba(27,35,64,.28)"
  white: "#FFFFFF"          # optierijen, keuzepillen, invoervelden
  disabled-bg: "#E9E5DD"
  disabled-ink: "#625E56"
  hero-ink: "#FFFDF8"       # tekst op een foto
  track: "rgba(20,24,50,.14)"
  tegels: { roze: "#F9E3E3 op #AE4350", zand: "#F6ECD8 op #8E6019", lei: "#E5E8F3 op #363F6B" }
  glans: ["rgba(232,196,125,.55)", "rgba(246,226,184,.6)"]
  scrim-start: "linear-gradient(90deg, rgba(18,22,16,.66) 0%, rgba(18,22,16,.38) 46%, rgba(18,22,16,.14) 100%)"
  scrim-vraag: "rgba(18,22,16,.42)"
  families:                 # data, geen huisstijl: alleen flesje en kleurstippen (licht, midden, donker)
    bloemig: ["#FAD6E0", "#EC9AB3", "#C5567C"]
    amber: ["#FCE0A6", "#ECA846", "#B56E17"]
    fris: ["#CDF1E8", "#72CBB7", "#24907E"]
    hout: ["#EDC7A4", "#BD7D4E", "#7A4322"]
typography:
  display:
    fontFamily: "Instrument Serif"
    fontWeight: 400
    styles: "normaal en cursief"
    usage: "hero, paginatitels, sectiekoppen, de parfumnaam in de uitslag, stapnummers"
  body:
    fontFamily: "Plus Jakarta Sans"
    fontWeight: "400 tot 800"
    base: "17px/1.55"
  bron: "eigen woff2 in src/assets/fonts (OFL), font-display swap"
rounded:
  kaart: "32px"
  rij: "20px"
  tegel: "16px"
  pil: "999px"
shadows:
  kaart: "0 30px 80px rgba(10,14,30,.36)"
  rij: "0 2px 12px rgba(20,24,50,.06)"
  pil: "0 2px 8px rgba(20,24,50,.05)"
  pil-aan: "0 4px 14px rgba(20,24,50,.18)"
  knop: "0 8px 20px rgba(20,24,50,.18)"
spacing:
  breed: "1240px"
  rand: "20px, 40px vanaf 768"
  kop-h: "60px, 76px vanaf 768"
  sectie-y: "72px, 96px vanaf 768, 120px vanaf 900"
  kaart-pad: "20px, 30px vanaf 640"
motion:
  snel: "150ms"
  uit: "cubic-bezier(.22,1,.36,1)"
---

Bijgewerkt 20 december 2026, huisstijl F.

Dit bestand beschrijft de stijl zoals hij gebouwd is. De waarheid staat in de tokens bovenaan `src/assets/css/style.css`; de oorspronkelijke opdracht staat in `docs/design/wizard-f.md`. Wijkt een document af van de CSS, dan volg je de CSS. Wie en waarom: `PRODUCT.md`. Taal: `docs/stem.md`.

## Overzicht

ParfumPicker is een vriend met verstand van parfum. De stijl hoort daarbij: warm papier, diep inktblauw, een vleug goud, echte foto's en flessen die je wilt vasthouden. Het ritme wisselt: een foto over de volle breedte, dan tekst, dan een rij flessen, dan een zandkleurige of inktblauwe band. Nooit een scherm vol gelijke kaartjes.

## Kleuren

Crème is het papier van de hele site. Wit is voor wat je aanraakt: optierijen, keuzepillen, invoervelden, secundaire knoppen. Zand is voor banden en secties (de flesjesbalk in de keuzehulp, "slot" onderaan een pagina, de rij genoemde parfums) en voor het vlak onder een productfoto. Inkt is tekst, koppen, primaire knoppen, gekozen keuzes en voortgang. Donkere secties (de voet, Cadeau-ideeën) zijn inkt met accenten in gold-light.

Goud is een accent, geen vlak. Contrastregels:

- `gold` op licht haalt 4,3:1. Gebruik het voor iconen, bolletjes, pijlen en voor tekst vanaf 20px of 18px vet, zoals het cursieve accentwoord in een kop.
- Kleine gouden tekst (rubriek boven een titel, het teller-label, het label boven de andere keuzes in de uitslag) is altijd `gold-dark`.
- `gold-light` alleen op inkt of op een foto met scrim. Nooit op crème, wit of zand.
- Gewone lopende tekst is `ink`, tweede tekst `ink-muted`. Geen lichtere grijzen.

De vier geurkleuren (bloemig, amber, fris, houtachtig) zijn data, geen huisstijl. Ze verschijnen alleen in het flesje dat meekleurt en in de kleurstippen bij "Weet ik niet". Teal bestaat niet meer. Voeg geen nieuwe kleuren toe en zet nergens een losse hexcode buiten `:root`.

## Letters

Instrument Serif (normaal 400, cursief voor één accentwoord) draagt de grote momenten: de hero ("Vind in *één minuut* het perfecte parfum.", 56px op de telefoon, 72px vanaf 640, tot 92px op breed), paginatitels (40px, 64px vanaf 900), sectiekoppen op Home (40, 60, 68px), de naam van het gekozen parfum (56px tot 112px, kleiner bij lange namen), de menulinks op de telefoon en de stapnummers op Zo werkt het. Het accentwoord staat cursief in `gold`, of `gold-light` op donker.

Plus Jakarta Sans doet de rest. Koppen in de keuzehulp zijn 800 met letter-spacing -0.02em (27px op de telefoon, 31px vanaf 640), met het laatste woord in goud. Tussenkoppen 700 tot 800, lopende tekst 400 op 17px (leestekst 17,5 tot 18px, regelhoogte 1,7), lede 18 tot 20px in `ink-muted`. Getallen in de flesjesbalk zijn 800 met tabular-nums. Koppen hebben `text-wrap: balance`, alinea's `pretty`. De letters staan op onze eigen server, nooit van Google.

## Vorm en schaduw

Kaarten 32px, optierijen, foto's en productvlakken 20px, icoontegels en kleine foto's 16px. Knoppen, keuzepillen, invoervelden en labels zijn volledig rond. Schaduwen zijn zacht en koel, altijd op basis van inkt, nooit gekleurd: `kaart` alleen voor de grote kaart op een foto (keuzehulp, uitslag vanaf 768px), `rij` voor witte rijen en losse bladen, `pil` voor pillen, `pil-aan` voor wat gekozen of uitgeklapt is, `knop` voor primaire knoppen. Geen matglas, geen backdrop-filter.

## Onderdelen

**Knoppen.** Primair (`.knop`): inkt pil, witte tekst 16px/700, minstens 48px hoog, schaduw `knop`, bij hover 1px omhoog. Ook elke koopknop ("Bekijk bij ICI Paris XL") is primair. Groot (`.knop-groot`, "Volgende"): 58px, 17 tot 18px. Secundair (`.knop-stil`, acties onder de uitslag): witte pil, rand `line`, tekst inkt, hover rand inkt. Uitgeschakeld: `disabled-bg` met `disabled-ink`, zonder schaduw. Tekstlinks (`.lees-link`): inkt, vet, gouden pijl die bij hover 3px opschuift.

**Keuzehulp-kaart.** Effen crème, radius 32, schaduw `kaart`, met rechtsboven de glans: twee radial-gradients in champagne, aria-hidden en zonder pointer-events. Bovenin: logo, "ParfumPicker" 15px/800, gouden stip van 4px en "Vraag 2 van 6" (cijfer vet). Bij vraag 1 en het rekenmoment staat dat in een witte pil. Ernaast een voortgangsbalk van zes delen (5px hoog, 4px ertussen, klaar is inkt, de rest `track`) en een ronde witte sluitknop van 44px. Onderaan een zandband over de volle breedte met het flesje dat meekleurt, het aantal passende parfums (27px/800) en een profielregel. Alle getallen komen uit de engine. Navigatie: ronde witte terugknop van 58px en een brede inktknop.

**Optierijen** (vraag 1 en 4): wit, rand `line`, radius 20, icoontegel van 56px (roze, zand of lei), titel 19px/700, subregel 15px muted, chevron rechts. Hover: rand inkt en 1px omhoog. Gekozen: een dubbele inktrand.

**Keuzepillen** (vraag 2, 3, 5, 6): witte pil van 52px met een Lucide-icoon van 20px in goud en een label 15px/700. Gekozen: inkt vlak, witte tekst, het icoon wordt een vinkje, `aria-pressed="true"`. Bij het maximum worden de andere pillen gedimd en `aria-disabled`. Daaronder "Anders, namelijk..." (invoerveld met potlood) en "Weet ik niet". Het teller-label is zand met tekst in `gold-dark` 13,5px/700.

**Fleskaart** (`.fles`, Home, Voor haar, Voor hem): de productfoto op zand (verhouding 954 bij 1192, radius 20, de foto met `mix-blend-mode: multiply` zodat het wit van de winkel wegvalt), daaronder het merk in kapitalen 12px muted, de naam 17px/700 en "vanaf € .. voor .. ml". Niet te koop: "Nu niet te koop" in muted. Hover: het vlak wordt `line`. Laadt een productfoto niet, dan toont `main.js` een getekend flesje met naam en merk (`.geen-foto`). Productfoto's laden met `referrerpolicy="no-referrer"`.

**Andere kaartjes.** Lijstjes en artikelen: foto 5:4 of 4:3 met radius 20, titel 20px/700, bij hover onderstreept en de foto heel licht ingezoomd. Op inkt staat de prijs in `gold-light`, op papier in inkt. In een lijstje (`.lk`) staat de productfoto groot met één zin waarom hij erin staat.

**Kop en voet.** De kop is sticky en crème met een lijn onderaan, 60px hoog (76px vanaf 768): logo (inktblauw blok met PP en gouden golfjes) met "ParfumPicker" 20px/800. Vanaf 1000px het menu met een gouden streep onder de huidige pagina en de knop "Vind een parfum"; daaronder een knop "Menu" die een volledig scherm opent met grote serif-links. De voet is inkt met crème tekst, kolomkoppen in `gold-light` en de donkere variant van het logo.

**Uitslag en parfumpagina.** Het blad ligt als crème kaart (radius 32, glans rechtsboven) half over een foto. Eerst de naam in serif, dan hoe hij ruikt, waarom hij past (gouden bolletjes), maten als witte tegels met radius 16, de prijs 34px/800 en de koopknop. Een zandvlak voor "Goed om te weten". Geen percentages, punten of balkjes.

**Foto's met scrim.** Eigen foto's komen uit `data/fotos.json` via `foto_html`: avif, webp en jpg in 480, 960 en 1600 breed, met srcset, width, height en de beschrijving als alttekst. Alleen de bovenste foto laadt meteen. Tekst op een foto krijgt altijd een scrim en een zachte text-shadow: bij vraag 1 op breed `scrim-start` van links, op de telefoon een verloop van boven naar beneden, vanaf vraag 2 overal `scrim-vraag`.

## Indeling

Mobiel eerst. Onder 640px staat de hero boven de kaart, die over de volle breedte loopt met 16px marge en 20px binnenruimte; de keuzes staan in twee kolommen en Volgende plakt onderin beeld. Vanaf 640 drie kolommen (vier bij vier keuzes) en "Anders" naast "Weet ik niet". Vanaf 1000px staat bij vraag 1 de hero links en de kaart (520px) rechts; vanaf vraag 2 staat alleen de kaart in het midden. De keuzehulp blijft altijd in het vak op Home, met kop, menu en de rest van de site eromheen.

## Beweging

Hover en kleurwissels duren 150ms. Vragen schuiven binnen de kaart (uit in 170ms, in in 460ms) en de kaart groeit zacht mee naar de nieuwe maat, met `cubic-bezier(.22,1,.36,1)`. Geen stuiter, alleen transform, opacity en maat. Het rekenmoment duurt bewust wat langer en is over te slaan. Bij `prefers-reduced-motion: reduce` staat alles stil: overgangen en animaties gaan naar 0, de keuzehulp wisselt direct en slaat het rekenmoment over. Zelfde inhoud, geen beweging.

## Toegankelijkheid

Alles wat klikbaar is krijgt `outline: 3px solid` inkt met 2px afstand; op donker (voet, Cadeau-ideeën, de hero) is de rand `gold-light`. Echte buttons, labels en fieldsets, `aria-pressed` op keuzes, een overslaanlink naar de inhoud. Tikdoelen minstens 44px, keuzes 52px. Tekstcontrast minstens 4,5:1, vandaar de goudregels hierboven. WCAG AA is de basis.

## Wat we niet doen

- Geen rekentool of dashboard in de uitslag: geen percentages, punten, balkjes of trechters met aantallen. Uitleg daarover alleen op `/hoe-het-werkt/`.
- Geen prototype-uitstraling: niet overal dezelfde witte afgeronde kaartjes op beige, geen kleine grijze tekst, niet alles even zwaar.
- Geen site zonder beeld. Wel echte foto's, bloemen en flacons; geen stockfoto's met lachende modellen.
- Niet kaal en zwart-wit, en ook geen kleurwaas over het hele scherm.
- Geen teal, geen matglas, geen gekleurde schaduwen, geen nieuwe kleuren, geen goud in kleine tekst, geen `gold-light` op licht.
- Geen Google Fonts of andere letters van buiten. Geen em-dashes in de tekst.
