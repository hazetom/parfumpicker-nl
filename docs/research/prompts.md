# Onderzoeksprompts ronde 2

Vier prompts voor Gemini Deep Research en ChatGPT. Elke prompt is los te kopiëren. Tip: draai A en B in beide tools en leg de antwoorden naast elkaar; C en D zijn in één tool genoeg.

Zet de resultaten terug in `docs/research/` als `A-gemini.md`, `A-chatgpt.md`, enzovoort. Ze worden eerst kritisch beoordeeld voordat we er iets mee doen.

---

## A. Psychologie van een cadeau kiezen

```
Ik bouw ParfumPicker.nl: een gratis Nederlandse website die via een korte wizard (nu 6 vragen, ongeveer een minuut) een parfum aanbeveelt uit een database van 752 parfums. De meeste bezoekers kopen een cadeau. Ze weten niet hoe iets ruikt en kennen de smaak van de ontvanger maar half. De site verdient aan affiliate-links. Ik wil de wizard zo ontwerpen dat mensen de uitkomst terecht vertrouwen, zonder trucs.

DOEL
Een onderbouwde set ontwerpregels voor de wizard en de resultaatpagina, gebaseerd op gedragswetenschappelijk en HCI-onderzoek.

VRAGEN
1. Onzekerheid bij de gever: wat is bekend over hoe gevers kiezen (veilig versus persoonlijk, de kloof tussen wat gevers denken en wat ontvangers waarderen)? Welke vragen in een keuzehulp verlagen die onzekerheid het meest?
2. Keuzestress: hoeveel aanbevelingen toon je idealiter? Eén winnaar, een top 3, of meer? Wat zegt het onderzoek na de replicatiediscussie rond choice overload (onder meer de meta-analyses van Scheibehenne en van Chernev)?
3. Labor illusion en operational transparency (Buell en Norton en vervolgonderzoek): onder welke voorwaarden verhoogt zichtbaar "rekenen" de waardering en het vertrouwen, en wanneer slaat het om in irritatie? Welke wachtduur werkt, en wat gebeurt er bij herhaling? Zijn er replicaties of mislukte replicaties?
4. Uitlegbare aanbevelingen: welke vormen van uitleg (kenmerken, "omdat jij X koos", vergelijking met een bekend product, een score) verhogen vertrouwen en doorklik? Wanneer schaadt een percentage of score juist het vertrouwen?
5. Voortgang in quizzes en wizards: voortgangsbalk, aantal vragen, verplicht versus overslaan, één vraag per scherm, het effect van tussentijdse feedback zoals een live teller.
6. Zijn er studies specifiek over het online kiezen van geur, of van andere producten die je niet vooraf kunt ervaren (wijn, matrassen, cosmetica)?

GEWENSTE VORM
- Per vraag: 3 tot 6 bevindingen, elk met bron (auteurs, jaar, tijdschrift, link) en een zin over de sterkte van het bewijs (meta-analyse, gerepliceerd, enkele studie, alleen praktijkblog).
- Markeer expliciet waar onderzoekers het oneens zijn of waar replicaties mislukten.
- Sluit af met maximaal 12 concrete ontwerpregels voor deze wizard, elk met een verwijzing naar de bevinding waarop hij rust. Geef aan welke regels stevig onderbouwd zijn en welke een gok zijn.
- Geen algemene UX-tips zonder bron. Geen verzonnen bronnen: als je iets niet kunt staven, zeg dat.
- Antwoord in het Nederlands.
```

---

## B. Doorklikken, kopen en de Nederlandse affiliate-markt

```
Ik bouw ParfumPicker.nl: een gratis Nederlandse website die via een korte wizard een parfum aanbeveelt, vooral aan mensen die een cadeau zoeken. De site verdient aan affiliate-links. Nu is er één koppeling: ICI Paris XL via AWIN. Minder dan de helft van de aanbevolen parfums heeft op dit moment een koopknop, en de pagina toont geen prijs. De ranking mag nooit van commissie afhangen.

DOEL
Weten wat ik op de resultaatpagina moet tonen om eerlijk meer doorklik en aankoop te krijgen, welke affiliate-programma's in Nederland zinvol zijn voor parfum, en aan welke regels ik moet voldoen.

VRAGEN, DEEL 1: DOORKLIK EN AANKOOP
1. Welke elementen verhogen bewezen de doorklik na een productaanbeveling: prijs tonen, meerdere winkels naast elkaar, levertijd ("morgen in huis"), ruilen en retour, cadeauverpakking, sample of kleine verpakking, beschikbaarheid? Zoek naar A/B-tests, casestudy's en onderzoek, liefst uit Europa.
2. Wat werkt specifiek bij cadeaus en bij producten die je niet kunt ruiken of testen (retourangst, "past het wel")?
3. Hoe presenteer je prijs eerlijk als prijzen per winkel en per flesinhoud verschillen en de data een dag oud kan zijn?

VRAGEN, DEEL 2: NEDERLANDSE AFFILIATE-MARKT VOOR PARFUM
4. Welke winkels die in Nederland parfum verkopen hebben een affiliate-programma, en via welk netwerk (AWIN, Daisycon, TradeTracker, Partnerize, Adtraction, Amazon Partnernet, bol Partnerprogramma, eigen programma)? Denk aan ICI Paris XL, Douglas, Parfumerie.nl, Notino, Deloox, bol, Amazon.nl, Flaconi, Sephora, De Bijenkorf, Kruidvat, Etos, Parfumado, niche-winkels.
5. Per programma: commissie, cookieduur, of er een productfeed is (met prijs, voorraad, EAN, afbeelding), of deeplinks mogen, en opvallende voorwaarden (geen merknaam-bieden, regels voor prijsvergelijking, gebruik van productafbeeldingen, hotlinken of zelf hosten).
6. Mag ik productfoto's uit een affiliate-feed op mijn eigen site tonen, en onder welke voorwaarden?

VRAGEN, DEEL 3: NEDERLANDSE REGELS
7. Affiliate-melding: wat eisen de Reclamecode (inclusief de regels voor sociale media en influencer marketing voor zover ze op websites van toepassing zijn), de ACM-leidraad over bescherming van de online consument en de Wet oneerlijke handelspraktijken? Waar en hoe moet de melding staan, en welke formulering is voldoende?
8. Mag een site zich "onafhankelijk" noemen als hij affiliate-inkomsten heeft? Wat zegt de ACM over ranking en betaalde invloed?
9. Cookies en tracking: wat vereisen de Telecommunicatiewet en de AVG voor affiliate-links zonder eigen tracking-cookies, voor cookieloze analytics, en voor afbeeldingen die vanaf een winkeldomein laden? Wat is het actuele standpunt van de Autoriteit Persoonsgegevens over cookiebanners?
10. Advertenties (bijvoorbeeld Google AdSense) op zo'n site: welke toestemming is nodig?

GEWENSTE VORM
- Deel 1: bevindingen met bron en bewijskracht, daarna een geprioriteerde lijst van wat ik op de resultaatkaart zet.
- Deel 2: één tabel (winkel, netwerk, commissie, cookieduur, feed ja of nee, bijzonderheden, bronlink, datum waarop de info is gecontroleerd). Schrijf "onbekend" waar je het niet kunt vinden; schat niet.
- Deel 3: per vraag het antwoord, de wettelijke of zelfregulerende grondslag met link naar de officiële bron (ACM, AP, Stichting Reclame Code, wetten.overheid.nl), en een kant-en-klare Nederlandse voorbeeldtekst voor de melding.
- Markeer wat sinds 2024 is veranderd en wat onzeker of in beweging is.
- Dit is geen juridisch advies; zeg waar ik een jurist moet raadplegen.
- Antwoord in het Nederlands.
```

---

## C. Voorbeelden van een rekenbeleving en Apple-achtige motion

```
Ik bouw ParfumPicker.nl: een statische website (gegenereerde HTML, losse CSS en vanilla JavaScript, geen framework, gehost op GitHub Pages). Een wizard beveelt een parfum aan uit 752 parfums. Ik wil één signature-moment: de bezoeker ziet dat er echt gerekend wordt (echte stappen, echte aantallen uit de matching-engine) en de uitkomst wordt rustig en precies onthuld. Stijl: Apple en Linear, kalm, veel wit, precieze typografie, één accentkleur. Geen nepgetallen, geen radar-effecten, geen confetti. Mobiel eerst, en prefers-reduced-motion moet een volwaardige variant krijgen.

DOEL
Een lijst sterke voorbeelden om van te leren, en een technisch advies dat past bij een statische site zonder framework.

VRAGEN
1. Geef 12 tot 15 live voorbeelden (met URL) van websites of apps waar een berekening, analyse of matching zichtbaar wordt gemaakt op een manier die vertrouwen wekt. Denk aan quizzen met uitkomst (huidverzorging, matrassen, wijn, brillen, hypotheek, verzekering), vergelijkers, AI-tools met een "denk"-fase, en fintech-onboarding. Per voorbeeld: wat zie je precies, hoe lang duurt het, wat maakt het geloofwaardig of juist goedkoop.
2. Geef 8 tot 10 voorbeelden van Apple-achtige motion op het web: productpagina's, onthullingen, getallen die tellen, elementen die van lijst naar detail overgaan. Benoem per voorbeeld het principe (timing, easing, hoeveel dingen tegelijk bewegen, hoe tekst en beeld samenwerken).
3. Welke motion-principes maken iets "premium" en welke maken het goedkoop? Geef concrete waarden waar bronnen die noemen: duur per type overgang, easing-curves, spring-parameters, stagger.
4. Technieken zonder framework, stand eind 2026: CSS-transities en keyframes, scroll-driven animations, @starting-style, de Web Animations API, de View Transitions API (binnen één document en tussen pagina's), FLIP, canvas versus SVG versus DOM voor honderden bewegende punten. Per techniek: browserondersteuning nu (Chrome, Safari, Firefox, mobiel), valkuilen en een fallback.
5. Lichte libraries: Motion (motion.dev), GSAP, anime.js, en alternatieven. Per library: grootte in gzip, licentie nu, of hij zonder bundler via een scripttag werkt, en wanneer hij de moeite waard is boven puur CSS en WAAPI.
6. Tellers en getallen: hoe animeer je een getal eerlijk en leesbaar (geen doorschieten, tabular figures, schermlezers en aria-live)?
7. Performance op middenklasse Android: wat mag je animeren, hoe meet je het, welke budgetten houd je aan.
8. Toegankelijkheid: wat is een goede reduced-motion-variant van een rekenmoment, en wat zegt WCAG 2.2 over animatie, tijdslimieten en pauzeren?

GEWENSTE VORM
- Voorbeelden in een tabel: naam, URL, wat je ziet, duur, wat ik ervan kan leren. Alleen voorbeelden die je echt hebt kunnen openen of waarvan je een betrouwbare beschrijving of video hebt; zeg het erbij als je het niet zelf hebt gezien.
- Technieken in een tabel met browserondersteuning en bron (MDN, caniuse, web.dev, webkit.org), met datum.
- Sluit af met een aanbevolen technische aanpak voor mijn situatie in maximaal tien punten, met een minimaal codevoorbeeld per kerntechniek.
- Antwoord in het Nederlands; codevoorbeelden mogen Engelstalige comments hebben.
```

---

## D. Skills, plugins en tools voor Claude Code

```
Ik werk met Claude Code (desktop-app op Windows 11, met subagents, skills, plugins en MCP-servers) aan een statische website: Python-buildscript, vanilla JavaScript, CSS. In de komende weken herontwerp ik een wizard met veel aandacht voor motion en visuele kwaliteit. Ik gebruik al: Playwright voor screenshots, de skills frontend-design en impeccable, GSAP-skills, superpowers (onder meer subagent-driven development en code review).

DOEL
Een actueel overzicht (stand december 2026) van skills, plugins, MCP-servers en losse tools die Claude Code helpen bij UI/UX-review, motion design en visuele tests, zodat ik kan kiezen wat ik toevoeg.

VRAGEN
1. UI/UX-review: welke skills, plugins of subagent-definities bestaan er om een interface kritisch te laten beoordelen op basis van screenshots (heuristieken, toegankelijkheid, visuele hiërarchie)? Wat doen ze precies en hoe goed werken ze volgens gebruikers?
2. Motion design: welke hulpmiddelen helpen een AI-agent animaties te ontwerpen en te beoordelen (frames vastleggen, video opnemen, timing en easing inspecteren, animaties vertragen of pauzeren via Chrome DevTools Protocol)?
3. Visuele tests: opties voor visuele regressie die lokaal en in GitHub Actions werken zonder betaalde dienst (Playwright snapshots, BackstopJS, Lost Pixel, reg-suit, Argos en vergelijkbaar). Welke werkt het best op Windows en met lettertypen die per platform anders renderen?
4. Toegankelijkheid en performance: axe-core, Lighthouse CI, pa11y en vergelijkbaar, en hoe je ze aan Claude Code koppelt.
5. Browserbesturing: verschillen tussen de Playwright MCP-server, Chrome DevTools MCP, Claude in Chrome en vergelijkbare opties, specifiek voor het beoordelen van animaties.
6. Design-naar-code en referentie: Figma MCP, tools voor design tokens, en bibliotheken met motion-voorbeelden die een agent kan raadplegen.
7. Officiële en community-marktplaatsen voor Claude Code plugins en skills: waar vind ik ze, en hoe beoordeel ik of een plugin veilig en onderhouden is?

GEWENSTE VORM
- Een tabel: naam, type (skill, plugin, MCP-server, CLI), wat het doet, maker, link naar repository of documentatie, laatste update, licentie en kosten, werkt op Windows ja of nee, mijn inschatting van volwassenheid.
- Alleen dingen die aantoonbaar bestaan, met werkende link. Geen verzonnen namen. Als iets verouderd of verlaten is, zeg dat.
- Per categorie een aanbeveling: wat zou jij als eerste installeren en waarom, en wat is overbodig naast wat ik al heb.
- Een korte paragraaf over veiligheid: plugins en MCP-servers draaien code op mijn machine; waar let ik op.
- Antwoord in het Nederlands.
```
