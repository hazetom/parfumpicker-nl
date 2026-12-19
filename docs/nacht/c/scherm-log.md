# Schermteksten: wat er veranderde (nacht van 20 december 2026)

Eindredactie van alle tekst die build.py, uitleg.py, artikelen.py, lijstjes.py en src/assets/js/*.js op het scherm zetten, plus de redenen uit de engine. Niet aangeraakt: `inhoud/`, `data/verhalen.jsonl`, adressen (URL's), de keuze-logica en de volgorde van de keuzes.

## Eén naam per ding

- **De keuzehulp** heet overal zo. Weg: "Vind een parfum", "de gratis tool", "wizard" en "quiz" in zichtbare tekst. De knop rechtsboven heet nu **Start de keuzehulp** (ook in het telefoonmenu, het voetmenu, de 404, de parfumpagina's en alle afsluitblokken). Gemeten: op 1000 px staat het menu op één regel (knop eindigt op 945 px), op 1280 px ook, en op de telefoon staat de knop volle breedte in het menu.
- **Gidsen** in plaats van artikelen: menu, voet, kop van het overzicht, broodkruimels, "← Alle gidsen", "Genoemd in deze gids". Het adres `/cadeau-inspiratie/` blijft.
- **De geur is "het"**, de drager "hij" of "ze" (nieuwe regel uit stem.md): "Zo ruikt het", "Je ruikt het nog even als hij voorbijloopt", "Op een warme zomerdag is het wat zwaar". Voor haar staat er nu "ze" in plaats van "zij" (vragen, samenvatting, engine).

## Koppen

| Was | Is | Waarom |
| --- | --- | --- |
| Lezen voor je kiest (Home) | Gidsen over parfum kiezen en geven | zegt wat eronder staat |
| Bekende geuren (Home) | Bekende namen, met wat ze nu kosten | idem, en dat er prijzen bij staan |
| Liever dat wij kiezen? | Liever een geur op maat? | de vraag zelf was vaag |
| Twijfel je nog? | Laat de keuzehulp meedenken | zegt wat de knop doet |
| Goed om te weten | Handig om te weten | het voorbeeld uit stem.md; "goed" klonk als een oordeel |
| Andere mooie keuzes | Andere keuzes, elk net anders | elke kaart heeft een eigen label (Voordeliger, Iets frisser) |
| Ook mooi, maar nu nergens te koop | Passen ook, maar zijn nu niet te koop | "mooi" zei niets |
| Lijstjes (h1) | Lijstjes met parfums om uit te kiezen | idem |
| Ontdekken (voet) | Een parfum vinden | idem |
| Zo werkt ParfumPicker (h1 Zo werkt het) | Zo vinden we een parfum dat past | idem |
| Zo ruikt hij | Zo ruikt het | regel: de geur is "het" |
| Top / Hart / Basis (noten) | Eerst / Daarna / Aan het eind | woordenlijst: zeg wat je ruikt, niet het vakwoord |
| Geurfamilie (kenmerken) | Geurrichting, met Fris, Bloemig, Warm of Houtig | dezelfde vier woorden als in de keuzehulp; de subfamilie (chypre, fougère, gourmand) staat er niet meer bij |

## Knoppen en links

"Vind een parfum" werd "Start de keuzehulp" (overal). "Artikelen" werd "Gidsen". "Meer over X" onder de noten werd "Alles over X". Op de parfumpagina: "Start de keuzehulp met Sauvage" (adres gelijk). Op de 404: "Start de keuzehulp", "Parfum voor haar", "Parfum voor hem", "Kijk bij de lijstjes". De "Bekijk"-knoppen op de uitslag hebben nu een eigen voorleesnaam ("Bekijk Fahrenheit").

## Redenen in de uitslag (engine.js)

Alle zinsfamilies opnieuw, in de toon van een vriend die zegt welke hij zou nemen, en waarom. Geen "gezien worden", geen "hij" voor de geur, geen kreet in de stijl van "dat zocht je, en dat krijg je hier".

- Gelijkenis: "Wie Sauvage kent, herkent hier meteen het frisse en kruidige." / "Ken je Sauvage, dan herken je hier het frisse. De rest is anders."
- Karakter: "Je omschreef haar als elegant en klassiek, en zo is deze geur ook." / "Je ruikt er het gedurfde in, waar je om vroeg."
- Sterkte: "Mensen ruiken het nog even als hij voorbijloopt." / "Je ruikt het alleen van dichtbij, zoals je wilde."
- Richting: "Je vroeg om iets bloemigs" (was fout: "iets bloemig").
- Moment en seizoen: "Draag het op een avond, als het buiten koud is." / "Mooi in elk seizoen."
- Handig om te weten: "Deze is op zijn best in de kou. Op een warme zomerdag is het wat zwaar."
- De zin "Wil je zo dicht mogelijk bij X blijven, kijk dan hieronder" staat nu **als laatste** reden, na twee gewone redenen. Eerst wat er goed is aan deze geur, dan pas de verwijzing naar de rest.
- Labels voor aanvullers: "Ook mooi" en "Ook een goede optie" werden "Past ook goed" en "Ook het bekijken waard".
- Fout hersteld: bij "voor mezelf" stond "Houdt je van ...". Nu "Houd je van ...".
- Niet veranderd, met opzet: de tiptekst ("Mag het iets meer zijn? ... lijkt het meest op wat hij al draagt.", vaste test), het label "Lijkt meer op X" (de code herkent het daaraan) en `criteria[].tekst` (niet zichtbaar, wel getest). Geen test hoefde aangepast.
- docs/engine-contract.md: voorbeelden bijgewerkt, ook voor "ze", de nieuwe labels en de plek van de waarom-eerste-zin.

## Labels in de keuzehulp

- Vraag 2: "Draagt hij nu een parfum dat je kent?" met "Zoek op naam of merk, dan zoeken we geuren die erop lijken. Je mag er twee kiezen." Rijtje: "Of kies een bekende naam".
- Sterkte opvallend: "Je ruikt het nog even als hij voorbijloopt" (was "Blijft even hangen als hij voorbijloopt": "hij" was daar de geur).
- Anders-veld: "Anders, namelijk: typ zelf een woord". Teller: "Eigen woorden" of "Overgeslagen".
- Rekenmoment: "We zoeken je parfum", "We kijken wat er tot € 80 te koop is." Zonder uitkomst: "Daar is nu niets voor te koop. Op de volgende pagina zie je wat je kunt aanpassen."
- Noten in gewone woorden, op parfumpagina en uitslag uit één lijst (`NOOT_WOORD` in build.py, via PP_CONFIG naar de uitslag): musk wordt muskus, tonka tonkaboon, ambroxan ambergrijs, opoponax zoete hars, aquatische noten zeelucht, "... accord" het ding zelf (madeliefje, zout, kaviaar). Amber blijft amber (nieuwe regel), want het verhaal ernaast zegt wat je ruikt.

## Voorleesteksten, alt en title

Logo: "ParfumPicker, naar de homepage". Menu: "Menu openen" en "Menu sluiten". Kruisje in de keuzehulp: "Wis je antwoorden en begin opnieuw". Overslaan: "Overslaan en meteen naar de uitslag". Aanpassen in de uitslag: "Antwoorden aanpassen". Video: "Uitlegvideo van twintig seconden: zo werkt de keuzehulp". Tabbladen op Home: "Bekende namen voor haar of voor hem". Paginatitel tijdens de keuzehulp: "Vraag 2 van 6 van de keuzehulp | ParfumPicker.nl".

## Titels en omschrijvingen

Home-titel bleef (keuze van Tom); de omschrijving zegt nu wat de keuzehulp doet. Voor haar/hem: "Parfum voor haar: 110 geuren met prijs". Lijstjes en gidsen kregen een titel die zegt wat erop staat. Parfumpagina zonder verhaal: "noten, geurrichting en geuren die erop lijken". Uitslag: "Het parfum dat we zouden nemen, waarom het past en wat het kost."

## Lege toestanden en foutmeldingen

- Bijna niets ingevuld: rubriek "Nog te weinig om te kiezen", kop "Vertel ons nog één ding", tekst "Eén ding is genoeg: een geur die je al kent, of een paar woorden die erbij passen. Dan kunnen we echt kiezen. Tot die tijd: een paar bekende namen, die je in bijna elke parfumerie ziet." De laatste zin staat er alleen als er ook kaarten zijn.
- Niets te koop: rubriek "Geen geur gevonden", kop "Daar is nu niets voor te koop", tekst "Met deze antwoorden vinden we geen geur die je nu kunt bestellen. Vaak helpt een ruimer budget."
- Zoeken zonder uitkomst: "Niets gevonden met ‘xyz’. Probeer alleen de naam of alleen het merk, of kies ‘Weet ik niet’."
- Laden mislukt: "De lijst met parfums kon niet laden. Ververs de pagina en probeer het opnieuw." en "De uitslag kon niet laden. Kijk of je internet hebt en ververs de pagina."
- Parfum niet te koop: "Nu niet te koop bij ICI Paris XL, de winkel waar wij mee werken. Hieronder staan geuren die erop lijken en die je wel kunt bestellen." (tweede zin alleen als die geuren er zijn).
- Lijstjes: "De 12 goedkoopste van de 13 geuren die hierbij passen, van laag naar hoog in prijs."

## 404

Rubriek "Pagina niet gevonden", kop "Deze pagina bestaat niet", tekst "Misschien is hij verhuisd, of zat er een foutje in de link. Begin bij de keuzehulp, of kijk zelf rond bij de geuren voor haar of voor hem." Vier duidelijke uitgangen.

## Privacy

De tekst zelf was al goed en bleef. Alleen het afsluitblok: "Op zoek naar een parfum?" met "Zes korte vragen, daarna weet je welke geur past."

## De tien duidelijkste voor en na

1. "Vind een parfum" → "Start de keuzehulp"
2. "Zo ruikt hij" → "Zo ruikt het"
3. "Zelfverzekerd en modern: dat zocht je, en dat krijg je hier." → "Je omschreef hem als zelfverzekerd en modern, en zo is deze geur ook."
4. "Deze valt op, en dat zocht je." → "Mensen ruiken het nog even als hij voorbijloopt."
5. "Hij mag gezien worden, en deze valt op." → "Je wilde dat het opvalt, en dat doet deze: je ruikt het als hij binnenkomt."
6. Eerste reden "Wil je zo dicht mogelijk bij Dior Homme Intense blijven, kijk dan bij de andere keuzes." → nu de laatste reden, na "Mensen ruiken het nog even als hij voorbijloopt." en "Je ruikt er het gedurfde in, waar je om vroeg."
7. "Lezen voor je kiest" → "Gidsen over parfum kiezen en geven"
8. "Basis: musk, tonka" → "Aan het eind: muskus, tonkaboon"
9. "Ook mooi, maar nu nergens te koop" → "Passen ook, maar zijn nu niet te koop"
10. "de 12 voordeligste ..., de goedkoopste eerst" → "De 12 goedkoopste van de 13 geuren die hierbij passen, van laag naar hoog in prijs."

## Controle (scripts/check_stem.py)

Nieuw: het script leest nu ook de zichtbare tekst van elke pagina in `dist/` (ook alt, title, aria-label, placeholder, meta description en og-teksten) en alle teksten tussen aanhalingstekens in `src/assets/js/*.js`, en waarschuwt bij dezelfde verboden en te vermijden woorden, plus "wizard", "quiz", "vind een parfum" en "de gratis tool". Een waarschuwing laat de build niet falen (wel met `--streng`). `--geen-scherm` slaat het over. Uitkomst: **0 waarschuwingen**. Bewust blijven staan, en zo gemeld: het script van de voice-over (1x) en parfumnamen met een gewaarschuwd woord erin, zoals Velvet Musk en Club de Nuit Sillage (18x).

## Advies voor de volgende versie van de video

De voice-over (UITLEG_TEKST in build.py) is niet veranderd, want hij moet gelijk blijven aan het geluid. Bij een nieuwe opname, zin voor zin:

1. "Een parfum kiezen voor iemand anders..." → **"Een parfum kiezen voor iemand anders is lastig."** Geen puntjes; de vraag "Lastig?" kan dan weg.
2. "Lastig? Niet met de gratis tool ParfumPicker." → **"Met de keuzehulp van ParfumPicker gaat het makkelijker."** "De gratis tool" is een tweede naam voor de keuzehulp; "gratis" komt aan het eind al.
3. "Zes korte vragen en onze database berekent welk parfum een goede match is." → **"Je beantwoordt zes korte vragen, en wij zoeken de geur die past."** "Database", "berekent" en "match" zijn computertaal.
4. "Zo vind je binnen één minuut het perfecte parfum." → **"Binnen een minuut zie je welke geur wij zouden nemen, en waarom."** "Het perfecte parfum" belooft te veel; de belofte van de site is een eerlijke keuze met de reden erbij.
5. "Gratis en zonder account." → blijft.
6. "Probeer het nu." → **"Probeer het maar."** Minder reclame, meer een vriend.

Let op: de kop van Home ("Vind in één minuut het perfecte parfum") is Toms keuze en bleef staan. Verander je zin 4, kijk dan of die kop mee moet.

## Buiten mijn opdracht, wel gezien

- In `data/verhalen.jsonl` heette de geur nog vaak "hij". De tweede verhalenronde (commit debde0b1) heeft dat al rechtgezet; na die commit geven check_stem en check_verhalen nog steeds 0.
- docs/plan-indeling.md: "zo ruikt hij" in de titelvoorbeelden aangepast naar "zo ruikt het".
