# De marketingbril van ParfumPicker

Met deze bril kijken we naar elke pagina, elk blok en elke zin. Hij geldt voor iedereen die aan de site werkt: Iris, haar team en Claude Code. Een check die alleen kijkt of iets werkt, is niet genoeg. De vraag is of het een bezoeker helpt kiezen en klikken.

## 1. De vraag achter alles

Een bezoeker wil een geur vinden die goed valt, en durven kopen. Alles op de site helpt daarbij, of het gaat weg. Een lijst die alleen opsomt, helpt niemand. Een pagina zonder volgende stap is een lek.

De trechter waar we op sturen:

1. bezoeker komt binnen (Google, menu, gedeelde link);
2. bezoeker start de keuzehulp, of vindt zelf een geur;
3. bezoeker ziet een geur met prijs en een reden;
4. bezoeker klikt naar de winkel.

Elke pagina duwt iemand één stap verder in deze trechter.

## 2. Tien vragen per pagina

1. **Wie komt hier binnen?** Via welke weg (menu, Google, gedeelde link, uitslag) en met welke vraag in het hoofd?
2. **Wat is de ene klik die we willen?** Staat die op een telefoon van 390 pixels breed in het eerste scherm?
3. **Wat is de beste tweede klik** voor wie de eerste niet wil?
4. **Helpt elk blok kiezen,** of vult het ruimte? Wat niet helpt, gaat weg of naar beneden.
5. **Staat er ergens een kale lijst?** Een lijst heeft altijd hulp erbij: zoeken, filters, een slimme volgorde, ingangen per situatie of uitleg in gewone woorden.
6. **Kan elke genoemde geur verder?** Elke geur die we noemen heeft een kaartje of link met prijs en een weg naar de winkel.
7. **Waarom zou een bezoeker ons geloven?** Prijs van deze week, levertijd, geen nepcijfers, geen "populair" zonder echte cijfers. Over de commissie zijn we open, maar niet opdringerig: één regel in kleine letters onderaan, en de volledige uitleg bij "Hoe wij rekenen en verdienen". Niet bij elke knop.
8. **Hoe eindigt de pagina?** Altijd met een volgende stap, nooit doodlopend.
9. **Wat als het tegenzit?** Niets gevonden, nergens te koop, geen prijs, een oude of gedeelde link, geen JavaScript.
10. **Tellen we het?** Elke klik die ertoe doet heeft een Umami-event, elke winkellink een clickref.

Daarnaast altijd: rustig in beeld (niets verspringt, wat beweegt doet dat zacht, en met verminderde beweging helemaal niet); tekst volgens `docs/stem.md`, `docs/woordenlijst.md` en `docs/vaste-teksten.md`; vindbaar (titel, kop en de woorden waarop mensen echt zoeken); actueel (geen blok van een seizoen dat voorbij is).

## 3. Harde eisen, automatisch gecontroleerd

Deze eisen staan in `scripts/check_paden.py` en draaien bij elke build. Faalt er één, dan gaat de build niet live.

- Elke vindbare pagina heeft op 390 pixels in het eerste scherm een knop naar de keuzehulp of naar de winkel.
- Vanaf elke pagina is een winkellink hooguit twee klikken weg.
- Geen lijst van meer dan twaalf geuren zonder zoeken of filters.
- Elke parfumnaam in een gids of lijstje linkt naar de parfumpagina, en een geur die te koop is heeft daar een prijs en een knop.
- Geen pagina eindigt zonder volgende stap onderaan.
- Elke winkellink heeft `rel="sponsored nofollow"`, een clickref en een Umami-event.
- Geen seizoensblok waarvan de datum voorbij is.

## 4. Proef met echte bezoekers

Een frisse reviewer die de code niet kent, speelt deze bezoekers na in een echte browser, de meeste op 390 pixels en een paar op 1280. Per taak noteert hij hoeveel tikken het kostte tot de winkel of de uitslag, waar hij twijfelde, wat ontbrak, en een cijfer van 1 tot 10.

1. Cadeau voor mijn schoonmoeder, hooguit 40 euro, ik weet niks van parfum.
2. Mijn vriend draagt Sauvage, ik zoek iets wat erop lijkt maar net anders is.
3. Ik googelde "zoet parfum dames" en kom binnen op Voor haar.
4. Ik kom via Google op de pagina van La Vie Est Belle en wil weten wat hij kost.
5. Iets voor mezelf, fris, voor de zomer, onder de 60 euro.
6. De uitslag stuurt me naar een geur die nergens te koop is.
7. Ik heb op de laptop de gids over EDT en EDP gelezen. Wat nu?
8. Valentijn, last minute: het moet er overmorgen zijn.
9. Ik twijfel en wil het eerst aan mijn zus laten zien.
10. Ik woon in Gent.

## 5. Wanneer het goed is

- Alle tien bezoekers komen bij de winkel of de uitslag in hooguit drie tikken, zonder vast te lopen.
- De frisse reviewer geeft gemiddeld minstens een 8, voor de schermen en voor de teksten.
- Alle controles zijn groen, ook `check_paden.py`.

Haal je dat niet, dan is het werk niet af. Oplossen en de proef opnieuw doen.
