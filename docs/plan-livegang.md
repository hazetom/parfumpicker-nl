# Plan livegang ParfumPicker

18 december 2026. Scan en advies, geschreven voor Tom en voor de chat die dit gaat uitvoeren. Dit vult `plan-v3.md` en `ronde3-voortgang.md` aan. Waar dit plan smaller is dan plan-v3, geldt dit plan: Tom wil zo snel mogelijk live en daarna verder werken.

## 1. Waar we staan

Er bestaan drie versies naast elkaar.

| Versie | Waar | Stand |
|---|---|---|
| Juli 2026 | `main`, openbaar op hazetom.github.io/parfumpicker-nl | Oud. Staat nog online, niemand kent het adres |
| Ronde 2 | branch `ronde-2-wow`, 43 commits, niet gepusht | Werkt helemaal, alle controles groen. Door Tom afgekeurd als prototype |
| Ronde 3 | branch `ronde-3-website`, **niets gecommit** | Ontwerp gekozen (A, schets 6). Bestaat alleen als proefpagina's |

Wat er vandaag is nagekeken:

- De site bouwt: 752 parfumpagina's, 5 artikelen, 4 lijstjes. Alle controles en 35 tests zijn groen.
- De wizard van ronde 2 werkt van begin tot eind, maar toont in de uitslag nog precies wat Tom afkeurde: "44%", "Haalt minder dan de helft van de punten", "Minder sterke matches".
- Schets 6 werkt als proef: zes vragen, de zin die meegroeit, het flesje, het aftellende getal. Op telefoon en desktop.
- De nieuwe uitslag (`prototypes/ronde3-a/uitslag.html`) is mooi, maar het is één uitgeschreven voorbeeld. De teksten zijn met de hand gemaakt voor Fahrenheit. Voor de andere 208 parfums bestaat die tekst nog niet.
- parfumpicker.nl toont nog de standaardpagina van de hosting. De mail loopt via die hosting.

**Het grootste risico nu:** al het werk van ronde 2 en 3 staat alleen op Toms schijf. Stap 0 is dus opslaan en naar GitHub zetten (als werkbranch, niet naar `main`).

## 2. Mijn advies: smal live

Ronde 2 live zetten kan morgen, maar dat is de versie die Tom afkeurde. Heel plan-v3 afmaken duurt te lang. Het advies zit ertussen:

**Bouw alleen het pad dat een bezoeker loopt helemaal af in het nieuwe ontwerp: Home, de zes vragen, de uitslag en de parfumpagina. De rest krijgt de nieuwe kop, letters en kleuren en is daarmee goed genoeg voor dag één.**

Wat bewust later komt, via Iris: filters op Voor haar en Voor hem, foto's in de lopende tekst van artikelen, geurverhalen voor de 543 parfums zonder koopknop, beeld bij de keuzes in de wizard.

## 3. Wat er nog ontbreekt

### De wizard (belangrijkste)

1. **Schets 6 is nog geen echte wizard.** De proef heeft eigen losse code. De echte wizard (`wizard.js`) heeft de dingen die je niet ziet maar wel nodig hebt: terugknop van de browser, deelbare link, toetsenbord, schermlezer. Die twee moeten samen: het uiterlijk van schets 6 op de techniek van de echte wizard.
2. **De uitslag moet echt worden.** Nu krijgt elke bezoeker in de proef Fahrenheit. De echte uitslag heeft per parfum een verhaal nodig en per antwoord een reden in gewone taal. Dat is punt 4 en 5 hieronder.
3. **Budgetvraag klopt niet met het aanbod.** "Tot € 40" levert 3 parfums voor hem en 6 voor haar op. "Tot € 150" is hetzelfde als "Maakt niet uit", want alles kost minder dan € 150. Voorstel: tot € 60, tot € 80, tot € 100, maakt niet uit (voor hem 12, 48 en 87 parfums; voor haar 24, 71 en 90).
4. **Telefoon, vraag 3.** Twaalf karakters passen niet op één scherm. De knop Volgende en de meegroeiende zin vallen onder de rand. Oplossing: knop en strook vast onderin op telefoon.
5. **Menu breekt af** op een gewoon laptopscherm: "Voor haar", "Zo werkt het" en de knop staan op twee regels.
6. **Twee getallen door elkaar.** De kop zegt "Wij zoeken in 752 parfums", het venster begint bij 209. Kies één verhaal: we kennen er 752, je kunt er 209 direct kopen.
7. **Het rekenmoment** oogt als een laadscherm. Stond al open.
8. **Alles op "Weet ik niet"** moet een vriendelijk scherm geven met een paar bekende geuren, geen lege of rare uitslag.
9. Opruimen: het proefpaneel, de wissel tussen koppen en letters, de oude paginatitel ("welk parfum maakt diegene blij?").

### Teksten

10. **Geurverhalen voor de 209 parfums die te koop zijn.** De huidige omschrijvingen zijn 14 woorden lang en schenden het stemblad: 46 keer een los streepje, 25 keer "versie van", 7 keer "iconisch", 5 keer "tijdloos".
11. **Redenen in spreektaal** uit de engine, plus het label per alternatief ("Iets zachter", "Meer voor je geld") en de tip net boven het budget.
12. Over ons en FAQ zijn verouderd. De FAQ zegt dat we "op termijn" verdienen via advertenties. Het woord "onafhankelijk" staat er nog vier keer.

### Beeld

13. **Er is geen tekort aan foto's.** Er zijn 62 gekeurde rechtenvrije foto's, de proef gebruikt er 9. Wat ontbreekt is alleen het werk: downloaden naar onze eigen site, verkleinen, bron en maker vastleggen. De oude site laadt nu nog foto's rechtstreeks van Unsplash; dat moet weg voor de privacypagina klopt.
14. Dun bezet: herfst, overdag en kantoor hebben elk maar één foto. Genoeg voor nu, aanvullen kan later.
15. Productfoto's komen van de winkel en zijn er voor alle 209.
16. Er is geen deelafbeelding. Wie de site deelt in WhatsApp ziet nu een kale link.

### Aanbod

17. **Prijzen zijn van 9 december.** Bij livegang hoort een verse feed.
18. **Chanel zit niet in de feed** (0 van de 2.685 regels). Dat ligt niet aan ons. Chanel blijft wel bruikbaar als "dit draagt hij al", maar komt niet in de uitslag. De 31 Chanel-pagina's hebben geen foto en geen prijs.
19. **543 parfumpagina's zonder prijs, foto of verhaal.** Voor Google zijn dat dunne pagina's. Voorstel: bij livegang alleen de 209 vindbaar maken en de rest pas vrijgeven als er een verhaal bij staat.

### Techniek voor live

20. Domein koppelen aan GitHub Pages, met behoud van de mail.
21. Geen bezoekersteller. Iris kan zonder cijfers niet sturen. Nodig: één teller zonder cookies (dan is er geen cookiemelding nodig), die ook telt hoeveel mensen de wizard afmaken en op een koopknop klikken.
22. Aanmelden bij Google Search Console.
23. Privacypagina bijwerken zodra foto's en teller vaststaan.
24. De controle van de wizard (`tools/audit/wizard-check.js`) eist nu nog punten en een percentage. Aanpassen aan de nieuwe uitslag.

## 4. De slagen, in volgorde

Geen van deze slagen hoeft op Fable. Dirigent op Opus, het bouw- en schrijfwerk op Sonnet. De dirigent kijkt zelf naar elk scherm.

| Slag | Wat | Wie | Klaar als |
|---|---|---|---|
| 0 | **Veiligstellen.** Ronde 3 committen, branch naar GitHub | Dirigent | Werk staat niet meer alleen op de schijf |
| 1 | **Foto's.** Script dat de gekozen foto's downloadt, in drie breedtes zet en bron en maker vastlegt in `data/fotos.json`. Eén vaste kleurbehandeling. Ook de deelafbeelding | Sonnet | Geen enkele foto komt nog van buiten, behalve productfoto's |
| 2 | **Geurverhalen.** Eerst tien voorbeelden op Opus. Dan zes porties van 35 op Sonnet, elk met stemblad en voorbeelden. Een script keurt lengte, verboden woorden en of de noten kloppen. Opus leest één op de vijf | Opus en Sonnet | 209 verhalen door de controle |
| 3 | **Engine.** Redenen in spreektaal, labels voor alternatieven, tip boven budget, alternatieven die echt verschillen, nieuwe budgetstappen. Daarna keuring: 15 zoekopdrachten nagelopen met de twee parfumvaardigheden | Opus ontwerpt, Sonnet bouwt | Tests groen, keuring zonder rare uitslagen |
| 4 | **Home en wizard.** Schets 6 in de echte site, met de punten 3 tot en met 9 hierboven | Sonnet, dirigent kijkt mee | Werkt op telefoon en desktop, terugknop en link werken |
| 5 | **Uitslag en parfumpagina.** Echt gevuld uit de engine en de verhalen | Sonnet | Tien verschillende zoekopdrachten geven tien kloppende uitslagen |
| 6 | **De rest in het nieuwe jasje.** Lijstjes, artikelen met kopfoto, Zo werkt het, Over ons, FAQ, privacy, eenvoudige pagina's Voor haar en Voor hem. Artikelen meteen als losse tekstbestanden (zie hoofdstuk 6) | Sonnet | Hele site één stijl, geen pagina meer in het oude ontwerp |
| 7 | **Menselijke slag.** Elke schermtekst langs het stemblad | Opus | Geen zin meer die klinkt als een handleiding |
| 8 | **Frisse blik.** Een nieuwe Reviewer die alleen schermbeelden ziet en de zes vragen uit plan-v3 beantwoordt. Zegt hij "prototype", dan terug | Opus, nieuw | Antwoord is "bestaande site" |
| 9 | **Live-techniek.** Teller, deelafbeelding, vindbaarheid, verse feed, domeinbestand, privacypagina, controles bijgewerkt | Sonnet | Alle controles groen |
| 10 | **Tom kijkt** (tien minuten, zie hoofdstuk 5) en zegt ja. Dan naar `main` | Tom | Live |

Slag 1, 2 en 3 raken elkaars bestanden niet en kunnen tegelijk. Slag 4 en 5 wachten op 3.

## 5. Wat Tom moet doen

Zo weinig mogelijk, en gebundeld in drie momenten.

**Besloten op 18 december 2026.** Tom: "Akkoord op alles". Dit staat vast:
- percentage helemaal weg uit de uitslag, ook als het hoog is;
- één keer een tip net boven het budget als die veel beter past;
- de uitslag van ontwerp A zoals hij er nu ligt;
- nieuwe budgetstappen: tot € 60, € 80, € 100, maakt niet uit;
- alleen de 209 koopbare parfums vindbaar in Google bij de start. De overige 543 krijgen noindex en staan niet in de sitemap tot er een verhaal bij staat.

**Ergens voor live (5 minuten).** Tien regels of een spraakbericht over wie je bent en waarom je dit maakt. Komt het niet, dan blijft dat blok gewoon weg.

**Op de dag van live (ongeveer 30 minuten, de bouwer zet alles klaar in Kladblok).**
1. Inloggen bij de hosting van het domein en vier regels aanpassen zodat parfumpicker.nl naar de site wijst. De mailregels blijven staan. In dezelfde sessie één regel voor Google Search Console.
2. Een account maken bij de bezoekersteller.
3. In AWIN de vaste link naar de feed kopiëren, zodat prijzen daarna elke week vanzelf verversen.
4. Een toegangssleutel maken waarmee Iris bij de site-repo kan.
5. Twee koopknoppen proberen, een mail sturen naar hallo@parfumpicker.nl, en de site één keer op je telefoon doorlopen.

## 6. Hoe Iris hiermee gaat werken

**Iris bouwt de livegang niet.** Dat blijft een bouwsessie met Tom erbij, omdat Tom naar schermen moet kijken. Iris neemt over zodra de site live staat. Dat klopt al met haar `team.md`.

Wat er voor Iris nog niet klopt, en wat ik zou regelen:

1. **Ze kan niet bij de site.** Haar runs draaien in GitHub bij de datarepo. Daar is een sleutel voor `hazetom/parfumpicker-nl` nodig (punt 4 hierboven).
2. **Haar parfumkennis ontbreekt.** `team.md` zegt dat ze de vaardigheden `parfumkennis-youtube` en `parfumkennis-community` gebruikt. Die staan niet in de datarepo, alleen op Toms computer. In haar runs laden ze dus niet. Ze moeten mee de repo in.
3. **Haar grondstof ligt buiten bereik.** In `C:\ParfumIdee` staan 52 conceptartikelen, de SEO-contentstrategie en het stuk over cadeaudilemma's. Iris ziet die map niet. Zet ze in de site-repo, dan hoeft ze haar eerste tien gidsen niet uit het niets te bedenken.
4. **Een gids schrijven moet een bestand toevoegen zijn.** Nu staan alle artikelen in één stuk Python (`artikelen.py`). Daar laat je een schrijver niet in werken. Daarom in slag 6: elk artikel een eigen tekstbestand, en lijstjes ook.
5. **Haar opdracht is verouderd op één punt.** Er staat "een quiz die voelt als een echte berekening". Het nieuwe kompas is juist: een vriend met verstand van parfum, geen rekenmachine. Haar team moet het stemblad (`docs/stem.md`) en `PRODUCT.md` uit de site-repo volgen.
6. **De vangrail bestaat al.** Elke wijziging naar `main` gaat eerst door de controles (gegevens, pagina's, links, tests). Gaat er iets stuk, dan komt het niet live.

**Wie mag wat** (bijgewerkt 20 december 2026: Iris werkt nu volgens `teams/iris/werkwijze.md` in de datarepo; de regels hieronder zijn daarop aangepast, het ritme staat daar ook):

| Wat | Wie beslist |
|---|---|
| Gidsen, lijstjes, het seizoensblok op Home | Iris, zelf (sinds 20 december 2026: na haar controles en een frisse reviewer) |
| Prijzen verversen, twijfelgevallen in de feed | Iris, elke week, het script doet het zware werk |
| Geurverhalen voor de overige 543 parfums, in porties | Iris, met Redacteur. Daarmee komen die pagina's één voor één vrij voor Google |
| Verbeteringen aan pagina's | Iris, zelf, na de controles en een frisse reviewer |
| De keuzehulp, de uitslag, de engine, indeling binnen de huisstijl | Iris, zelf. Alleen merk, geld, accounts, vaste teksten, juridisch en onomkeerbare stappen vraagt ze eerst aan Tom |

**Ritme, drie runs per week:**
- **Maandag:** cijfers lezen, feedrapport, weekplan. Eén keer per maand bijsturen.
- **Woensdag:** Schrijver maakt de gids, Redacteur controleert.
- **Vrijdag:** eindredactie, gids klaarzetten of publiceren, klein onderhoud aan de site.

**Eerste weken na live:** (vervallen op 20 december 2026: Tom keurt de eerste tien gidsen niet meer; zie werkwijze.md) Daar komt bij: het seizoensblok op Home zegt nu "Cadeau-ideeën voor de feestdagen". Dat is na december verouderd, dus dat wordt haar eerste kleine klus. Moederdag blijft het eerste echte seizoen.

## 7. Eerste bericht voor de uitvoerende chat

> Lees `docs/plan-livegang.md`, daarna `docs/plan-v3.md` en `docs/ronde3-voortgang.md`. Jij bent de dirigent op Opus. Voer de slagen 0 tot en met 9 uit, bouwwerk en schrijfwerk op Sonnet. Stop voor slag 10 en laat mij kijken. Verzamel wat ik zelf moet doen in één lijst aan het eind.
