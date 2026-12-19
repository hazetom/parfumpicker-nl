# Eindredactie inhoud/ (nacht, sessie C)

Gelezen tegen `docs/stem.md` en `docs/woordenlijst.md`. Zinnen die goed waren, zijn blijven staan. Feiten zijn niet veranderd, `parfum:`-links en de velden in de kop (behalve titel en kort) ook niet. Na afloop: build, check_html, check_links groen; check_stem 0 meldingen en 0 waarschuwingen in inhoud/ (waren er 8).

## Per bestand

**artikelen/parfum-cadeau-kiezen-zonder-kennis.md**
Boss Bottled zonder bovenin/eronder, "ceder" wordt cederhout, "bijna niet weten" wordt "eigenlijk niet weten". De tweede vraag-met-antwoord ("Bestel je online ...? Kies dan") omgezet naar een gewone zin; de eerste ("Weet je het echt niet?") blijft.

**artikelen/parfum-gekregen-niet-lekker.md**
Twee koppen die een los woord of vreemd waren: "Verkopen" en "Het eerlijk zeggen". Een stroeve zin over ruilen in de goede volgorde gezet. Zin over op stof spuiten liep niet (geen werkwoord vooraan, komma ontbrak).

**artikelen/geurfamilies-uitgelegd.md**
De vier koppen waren losse woorden (Bloemig, Amber, Fris, Houtig); nu zeggen ze wat je ruikt. Onderin, bovenin, eronder en "op een basis van" vervangen door hoe het in de tijd verloopt. "Een warme basis" en "de zoete basis" ook. "een of meer" wordt "één of meer".

**artikelen/hoe-lang-blijft-parfum-ruiken.md**
"Een zware, zoete basis" in de tijd gezet, "blijft heel lang" aangevuld met hangen, komma na de onderwerpszin ("Hoe vet of droog je huid is, speelt mee") en die lange zin in tweeën.

**artikelen/wat-betekent-edt-edp-parfum.md**
EDT en EDP alleen nog in de titel en het etiketlijstje, in lopende tekst voluit. Twee keer onderin en een keer "in de basis" weg. "De amber onderin" weg (amber alleen als familienaam). "Een of twee keer" wordt "Eén of twee keer".

**over-ons.md**
"Welke noten erin zitten" en "we weten de noten" (onuitgelegd vakwoord) worden "waar het naar ruikt" en "wat erin zit". Kop "Hoe we verdienen" wordt "Hoe we geld verdienen".

**faq.md**
"Zo werkt het" is nu een link, zoals op Over ons. De rare slotzin "We laten je ook niet alleen bestsellers zien" vervangen.

**lijstjes/** (alleen titel, kort en inleiding)
- parfum-tot-50-euro: inleiding herhaalde de kort en de regel eronder ("de goedkoopste bovenaan" staat al in de noot boven de lijst).
- warme-wintergeuren-voor-haar: kort zei "Amber" als geur; nu vanille, hars en kruiden. "een of twee" met accent.
- warme-wintergeuren-voor-hem: kort krijgt iets wat je ruikt (vaak vanille, klopt voor 8 van de 12 getoonde). De slotzin is niet meer gelijk aan die van het dameslijstje.
- zachte-geuren-voor-kantoor: "dicht bij de huid" stond in kort en inleiding allebei; nu één keer, in gewone woorden.

## Vijf voorbeelden, voor en na

1. geurfamilies-uitgelegd.md
   - Voor: `[Chloé Nomade](parfum:chloe-nomade) is een houtige geur voor vrouwen, met sappige mirabelle bovenin en eikenmos en sandelhout eronder.`
   - Na: `[Chloé Nomade](parfum:chloe-nomade) is een houtige geur voor vrouwen. Die begint met sappige mirabelle, en daarna ruik je eikenmos en sandelhout.`

2. parfum-cadeau-kiezen-zonder-kennis.md
   - Voor: `Geef je het cadeau in de winter, dan past [Boss Bottled](parfum:boss-bottled) goed: appel en kaneel bovenin, sandelhout en vanille eronder.`
   - Na: `Geef je het cadeau in de winter, dan past [Boss Bottled](parfum:boss-bottled) goed. Die begint met appel en kaneel, en daarna ruik je sandelhout en vanille.`

3. wat-betekent-edt-edp-parfum.md
   - Voor: `Het hout, de muskus, de vanille of de amber onderin ruik je beter en langer.`
   - Na: `Wat aan het eind overblijft, zoals hout, muskus of vanille, ruik je beter en langer.`

4. parfum-gekregen-niet-lekker.md
   - Voor: `Veel parfumerieën nemen een fles die nog dicht is terug binnen een bepaalde tijd, als je een bon of ruilbon hebt.`
   - Na: `Veel parfumerieën nemen een dichte fles binnen een bepaalde tijd terug, als je een kassabon of ruilbon hebt.`

5. geurfamilies-uitgelegd.md (koppen)
   - Voor: `## Bloemig` / `## Amber` / `## Fris` / `## Houtig`
   - Na: `## Bloemig: roos, jasmijn en andere bloemen` / `## Amber: vanille, hars en kruiden` / `## Fris: citrus, groen en de zee` / `## Houtig: cederhout, sandelhout en vetiver`

## Niet in inhoud/, wel gezien (voor wie build.py en verhalen.jsonl doet)

De zin per parfum in een lijstje komt niet uit een formule in de Python, maar uit het veld `past_bij` in `data/verhalen.jsonl` (`past_bij_zin()` in build.py, met `beschrijving` uit parfums.jsonl als terugval). 128 van de 231 eindigen op "als hij/ze ...". Voorstellen staan in het eindantwoord aan de dirigent.
