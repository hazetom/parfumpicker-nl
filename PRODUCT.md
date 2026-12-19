# Product

Herschreven op 16 december 2026 (ronde 3, fase 0), bijgewerkt op 20 december 2026 naar huisstijl F (inkt en goud). Volgt `docs/plan-v3.md` en `docs/plan-livegang.md`. De vorige versie stuurde op "het rekenwerk is de boodschap"; Tom keurde dat af.

## Register

brand

## Platform

web, mobiel eerst

## Users

Mensen die een parfum zoeken, meestal als cadeau, soms voor zichzelf. Ze weten weinig van geuren, kennen de ontvanger soms maar half, en willen geen dure fles kopen die verkeerd valt. Ze komen binnen met een vraag ("wat geef ik mijn vader?") en willen weggaan met één naam waar ze een goed gevoel bij hebben. Op de telefoon, vaak in de weken voor een verjaardag, Sinterklaas, kerst, Valentijn of Moederdag.

## Product Purpose

ParfumPicker.nl is een vriend met verstand van parfum. Je vertelt voor wie je zoekt, in zes korte vragen, en je krijgt één parfum dat we zouden nemen, met in gewone taal hoe het ruikt en waarom het bij die persoon past. Daaronder twee of drie andere mooie keuzes, zodat je kunt kiezen. Daarnaast is het een website om rond te kijken: lijstjes, artikelen en overzichten voor haar en voor hem.

Geslaagd is een bezoek als iemand denkt: "Oh fijn, dit is hem", en de fles koopt of met een goed gevoel verder kijkt.

## Positioning

Gratis Nederlands parfumadvies dat klinkt als een mens. Geen account, geen score, geen verkooppraatje. Het rekenwerk zit eronder, zoals bij een goede verkoper de ervaring.

## Brand Personality

Warm, direct, met smaak. Enthousiast zonder te overdrijven. Praat zoals je tegen een vriend praat die om advies vraagt: "Dan zou ik deze nemen, en dit is waarom." Nooit een handleiding, nooit een verantwoording.

## Anti-references

- Een rekentool of dashboard: percentages, punten, balkjes, trechters met aantallen.
- Een prototype: overal dezelfde witte afgeronde kaartjes op beige, kleine grijze tekst, alles even zwaar.
- Een site zonder beeld: geen foto, geen mens, geen bloem, geen flacon.
- Kaal en zwart-wit, of juist een kleurwaas over het hele scherm.
- Typische stockfoto's met lachende modellen.

## Design Principles

1. **Helpt het iemand kiezen?** Elk onderdeel moet de keuze makkelijker maken. Zo niet, dan gaat het weg, ook als het klopt.
2. **Krijg je er zin in?** Echte foto's, ruimte, ritme, een fles die je wilt vasthouden. Beeld over de volle breedte, dan tekst, dan een rij, dan weer beeld.
3. **Zou een mens het zo zeggen?** Lees elke tekst hardop. Klinkt het als een handleiding, dan opnieuw. Zie `docs/stem.md`.
4. **Klopt het?** Wat we tonen is waar en komt uit de engine of uit onze gegevens. We tonen alleen veel minder.

Eerlijk is niet hetzelfde als alles laten zien. Iets weglaten is niet oneerlijk. Een verkoper die goed adviseert noemt ook geen score.

## Vaste afspraken

- Geen percentages en punten in de uitslag. Die bestaan intern en mogen alleen op `/hoe-het-werkt/` uitgelegd worden.
- Geen nepgetallen, verzonnen reviews, valse schaarste of "perfecte match".
- Commissie heeft geen invloed op de volgorde. Eén korte regel bij de koopknop zegt dat.
- De wizard staat in het vak op Home, met de site eromheen.
- Blijvend: het logo (inktblauw blok met PP en gouden golfjes), de vier geurkleuren (bloemig, amber, fris, houtachtig) voor het flesje en de kleurstippen.
- Taal: het stemblad `docs/stem.md` en de woordenlijst `docs/woordenlijst.md`. De keuzehulp heet overal "de keuzehulp", de artikelen heten "gidsen".

## Huisstijl

Sinds 19 december 2026 geldt huisstijl F, "inkt en goud" (opdracht in `docs/design/wizard-f.md`, tokens bovenin `src/assets/css/style.css`).

- Kleur: inktblauw `#1B2340` voor koppen, tekst en knoppen; goud `#A06B1C` als accent (alleen grote tekst en iconen), `#74500F` voor kleine gouden tekst, `#EBCB8B` voor goud op donker. Crème `#FCFAF6` als papier, zand `#F4ECDC` voor banden.
- Letters: Instrument Serif alleen voor de grote koppen (de kop op Home, paginatitels), Plus Jakarta Sans voor al het andere. Eigen woff2-bestanden, geen Google Fonts van buiten.
- Vorm: ronde knoppen en keuzepillen, kaarten met ruime hoeken, Lucide-iconen.
- Beeld: eigen foto's (`data/fotos.json`) en productfoto's van de winkel. Geen stockfoto's met lachende modellen.
- Teal (de oude merkkleur van ronde 1 en 2) is weg. Libre Caslon en Albert Sans (ontwerp A) ook.
- Rustig, vriendelijk Nederlands. Nooit em-dashes.

## Accessibility & Inclusion

WCAG AA als werkbasis. Mobiel eerst, snel laden. Elke beweging heeft een `prefers-reduced-motion`-variant.
