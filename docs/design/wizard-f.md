# Opdracht: wizard en huisstijl ParfumPicker naar ontwerp F ("inkt en goud")

## Doel
De keuzehulp (wizard) krijgt een nieuw, beter leesbaar ontwerp: ontwerp F. Daarna breng je de rest van de site in dezelfde huisstijl, zodat wizard en site één geheel zijn. Dit is een visuele redesign: vragen, antwoordopties, matching, data, affiliate-links en tracking blijven precies zo werken als nu.

Als ik screenshots van ontwerp F meestuur, gebruik die als visuele referentie. Bij twijfel gaan de maten en kleuren in deze tekst voor.

## Werkwijze
1. Sla deze opdracht eerst op als `docs/design/wizard-f.md`.
2. Maak een branch `design/wizard-f` en commit per stap hieronder. Niet pushen of mergen zonder mijn akkoord.
3. Begin met een korte inventaris van maximaal 10 regels: waar de wizard-componenten zitten, waar kleuren en fonts nu staan, welke icon-library er is en waar de oude stijl (teal, frosted glass) voorkomt. Ga daarna direct door. Alleen als iets de matching-logica of de affiliate-links raakt, vraag je het eerst.
4. Volgorde: tokens, dan wizard, dan de rest van de site, dan controle.

## 1. Huisstijl-tokens (centraal vastleggen)
Zet deze als CSS-variabelen of in de Tailwind-config, afhankelijk van wat het project gebruikt. Daarna staan er nergens meer losse hexcodes.

Kleuren
- ink `#1B2340`: hoofdkleur voor koppen, tekst, primaire knoppen, geselecteerde keuzes en voortgang.
- ink-muted `#565B70`: secundaire tekst.
- gold `#A06B1C`: accentwoord in koppen en iconen op een lichte achtergrond. Alleen voor tekst vanaf 20px, of 18px vet (contrast 4,3:1). Kleine tekst is ink of ink-muted.
- gold-dark `#74500F`: kleine gouden tekst, zoals het teller-label.
- gold-light `#EBCB8B`: goud op een donkere achtergrond (cursief "één minuut" in de hero). Nooit op licht.
- cream `#FCFAF6`: kaarten en paginaachtergrond.
- sand `#F4ECDC`: banden, labels en de flesjesbalk.
- line `#ECE5D8`: randen en scheidingslijnen.
- white `#FFFFFF`: optierijen, keuzepillen en invoervelden.
- disabled: achtergrond `#E9E5DD`, tekst `#625E56`.
- Icoontegels bij stap 1: roze `#F9E3E3` met icoon `#AE4350`, zand `#F6ECD8` met `#8E6019`, leisteen `#E5E8F3` met `#363F6B`.
- Glans in de kaarthoek: champagne `rgba(232,196,125,.55)` en `rgba(246,226,184,.6)`.

Typografie (Google Fonts)
- Instrument Serif (normaal en cursief): alleen voor display, zoals de hero-kop en grote paginatitels.
- Plus Jakarta Sans 400 tot 800: al het andere. Koppen in de wizard zijn 800 met letter-spacing -0.02em.

Vorm
- Radius: kaart 32px, optierij 20px, icoontegel 16px. Keuzepillen en knoppen zijn volledig rond.
- Schaduwen: kaart `0 30px 80px rgba(10,14,30,.36)`, optierij `0 2px 12px rgba(20,24,50,.06)`, keuzepil `0 2px 8px rgba(20,24,50,.05)`, geselecteerde pil `0 4px 14px rgba(20,24,50,.18)`, primaire knop `0 8px 20px rgba(20,24,50,.18)`.
- Focus: `outline: 3px solid` ink met `outline-offset: 2px` op alles wat klikbaar is.

## 2. Wizard

Algemeen
- De kaart is effen cream, zonder frosted glass of backdrop-filter. Rechtsboven in de kaart komt een zachte champagne-glans: twee radial-gradients, aria-hidden en pointer-events none.
- Op het startscherm blijft de hero naast de kaart staan: de achtergrondfoto met scrim `linear-gradient(90deg, rgba(18,22,16,.66) 0%, rgba(18,22,16,.38) 46%, rgba(18,22,16,.14) 100%)`.
- De hero-kop is "Vind in / één minuut / het perfecte / parfum." in Instrument Serif 92px, regelhoogte .98, kleur `#FFFDF8`. "één minuut" staat cursief in gold-light.
- De ondertitel van de hero is Plus Jakarta Sans 19px/500, wit op 94%.
- Vanaf vraag 2 staat de kaart zonder hero-tekst midden op de foto, met een scrim van `rgba(18,22,16,.42)`.

Kop van de kaart
- Stap 1: een witte pil met schaduw. Daarin het logo (sinds 19 december 2026, in plaats van het sparkles-icoon), "ParfumPicker" (15px/800), een gouden stip van 4px en "Vraag 1 van 6" (14,5px/500, muted).
- Stap 2 tot 6: dezelfde merknaam, stip en "Vraag X van 6", met het cijfer vet in ink.
- Daarnaast staat een voortgangsbalk van 6 segmenten: 5px hoog, 4px tussenruimte. Klaar is ink, nog niet gedaan is `rgba(20,24,50,.14)`.
- Rechts staat een ronde witte sluitknop van 44px met schaduw en aria-label "Sluiten".

Stap 1 (voor wie)
- Titel 31px/800 in ink: "Voor wie zoek je een parfum?", met "parfum?" in gold.
- Drie optierijen: wit, rand line, radius 20, schaduw, padding 14px 18px 14px 14px en 12px ruimte ertussen.
- Elke rij heeft een icoontegel van 56px (cadeau op roze, cadeau op zand, persoon op leisteen), een titel van 19px/700 in ink, een subregel van 15px/500 in muted en rechts een chevron in ink.
- Hover: de rand wordt ink en de rij komt 1px omhoog.
- De teksten blijven zoals nu:
  - "Een cadeau voor haar / Ook als je haar smaak maar half kent"
  - "Een cadeau voor hem / Ook als je zijn smaak maar half kent"
  - "Voor mezelf / Je eigen smaak, of juist iets nieuws"
- Onderin loopt een sand-band over de hele kaartbreedte, met een rand bovenaan in line en padding 16px 30px. Daarin:
  - het flesje;
  - "228" in 27px/800 ink (het getal komt uit de data);
  - "parfums, direct te koop bij ICI Paris XL" in 15px/600;
  - "Bij elk antwoord kleurt dit flesje mee." in 14px muted.

Meerkeuzevragen (zoals "Hoe zou je haar omschrijven?")
- Titel 31px/800, met het laatste woord in gold.
- Daaronder staat links "Kies er hooguit drie." (16px muted). Rechts staat een teller-label op sand, met tekst in gold-dark van 13,5px/700: "Nog niets gekozen", "2 van 3 gekozen" of "Wij kiezen voor je".
- De keuzes staan in een grid van 3 kolommen met 10px ruimte ertussen.
- Elke keuze is een witte pil van 52px hoog, met rand line, schaduw, een line-icoon van 20px in gold en een label van 15px/700 in ink.
- Een geselecteerde keuze krijgt achtergrond ink en witte tekst, en het icoon wordt een wit vinkje. Zet `aria-pressed` goed.
- Is het maximum bereikt, dan worden de niet-gekozen pillen gedimd (tekst `#625E56`, icoon grijs). Ze zijn niet meer te kiezen tot je een andere keuze uitzet.
- Daaronder staat een rij met een grid van 2fr en 1fr:
  - links een invoerveld "Anders, namelijk…" met een potlood-icoon;
  - rechts een pil "Weet ik niet" met een vraagteken-icoon. "Weet ik niet" wist de keuzes en telt als antwoord.
- Iconen (lucide-namen, of het equivalent in de bestaande library):
  - Zelfverzekerd: star
  - Elegant: heart
  - Fris: leaf
  - Warm: sun
  - Modern: layout-grid
  - Gedurfd: zap
  - Verfijnd: gem
  - Speels: smile
  - Klassiek: crown
  - Mysterieus: moon
  - Sportief: dumbbell
  - Stoer: mountain
  - Andere woorden krijgen een passend line-icoon.
- "Anders, namelijk…": als de matching geen vrije tekst gebruikt, bewaar je de waarde in de wizard-state en laat je de berekening ongemoeid. Zet in je eindrapport wat je hebt gedaan.

Navigatie
- Links staat een ronde witte terugknop van 58px met schaduw en aria-label "Vorige vraag".
- Rechts staat een brede primaire knop "Volgende": 58px hoog, ink, witte tekst van 18px/700, met een chevron rechts.
- Zolang er niets gekozen is, is de knop uitgeschakeld: disabled-kleuren en geen schaduw.
- Bij enkelvoudige keuzes (zoals stap 1) klik je, net als nu, direct door.

Live-balk onderin (stap 2 tot 6)
- Een sand-band over de volle breedte met:
  - het flesje (dop in gold, omlijning in ink, vult en kleurt mee zoals nu);
  - de regel "Voor haar · zij draagt La Vie Est Belle" (het vette deel in ink, de rest in muted), gevuld uit de antwoorden;
  - een groot getal in 27px/800 met "parfums passen nog";
  - de profielregel ("Vooral bloemig, met wat houtig") in muted.
- Alle waarden komen uit de bestaande logica. Niets hardcoden.

Beweging
- Hover-overgangen duren 150ms.
- Bestaande animaties en de bewust wat langere "berekening" laat je zoals ze zijn.
- Bij `prefers-reduced-motion` staat alle beweging uit.

Mobiel (onder 640px)
- De hero staat boven de kaart, met een kop van 56px.
- De kaart loopt over de volle breedte met 16px marge en 20px padding.
- De keuzes staan in 2 kolommen, en "Anders" en "Weet ik niet" komen onder elkaar.
- Tikdoelen zijn minimaal 44px.

## 3. Rest van de site in dezelfde stijl
- Vervang de oude teal-accenten en het frosted-glass-effect overal door de tokens hierboven. Zoek actief naar losse hexcodes en oude kleurvariabelen.
- Knoppen:
  - Primair is een ink pil met witte tekst. Dat geldt ook voor "Bekijk bij ICI Paris XL" en andere affiliate-knoppen.
  - Secundair is een witte pil met rand line en tekst in ink.
- Links zijn ink en worden onderstreept bij hover.
- Paginatitels zijn grote titels in Instrument Serif, eventueel met één cursief woord in gold (of gold-light op een donkere achtergrond). Tussenkoppen zijn Plus Jakarta Sans 700 tot 800.
- Achtergronden:
  - cream is de basis;
  - wit is voor kaarten;
  - sand is voor banden en secties;
  - donkere secties (als die er zijn) worden ink met accenten in gold-light.
- De resultaatpagina krijgt dezelfde kaartstijl als de wizard: cream, radius 32 en de glans rechtsboven. De titel heeft een gouden accentwoord en het flesje staat in zijn eindkleur.
- Neem ook de header, footer, blog en overige pagina's, formulieren en badges mee.
- Zijn het logo of de favicon teal? Ontwerp die niet zelf opnieuw, maar meld het wel.
- Voeg geen nieuwe kleuren toe. Is er echt een nodig (bijvoorbeeld voor een foutmelding), kies dan iets ingetogens en noem het in je rapport.

## 4. Controle
- Build en lint moeten slagen.
- Kun je de site lokaal draaien en bekijken? Loop dan de hele wizard door: alle 6 vragen en het resultaat. Bekijk ook de homepage en een andere pagina, op 1280px en op 390px breed. Let op afgesneden tekst, overlap en contrast.
- Toegankelijkheid: echte buttons en labels, aria-pressed op keuzes, zichtbare focus en een tekstcontrast van minimaal 4,5:1. Goud gebruik je dus alleen in grote tekst.
- Controleer dat de matching, de affiliate-links en de tracking nog precies hetzelfde doen.

## Eindrapport (kort)
- Wat je per onderdeel hebt veranderd, en in welke bestanden.
- Wat je niet hebt kunnen doen, of bewust anders hebt gedaan.
- Wat ik zelf nog moet bekijken.
