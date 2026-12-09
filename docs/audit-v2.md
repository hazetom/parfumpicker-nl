# Audit ParfumPicker, december 2026

Basis voor ronde 2 (wow-factor en vertrouwen). Stand: branch `main`, commit `fea104f0`.

**Hoe gemeten.** Wizard doorlopen met Playwright op 1440×900 en 390×844, met frames tijdens uitklappen, teller en scan. Matching-logica 1-op-1 nagebouwd en getest met negen cadeau-scenario's en 800 willekeurige profielen. Scripts staan in `tools/audit/`.

## Wat werkt goed

- Technisch fundament: statisch, snel, geen console-fouten, geen horizontale overflow op mobiel, `prefers-reduced-motion` overal gerespecteerd.
- Typografie, kleur en rust van de homepage. De hero is sterk.
- De sillage-slider: direct, tastbaar, visueel. Het prettigste onderdeel van de wizard.
- Autocomplete met flesfoto's bij "bekende geur".
- De groene redenen onder elk resultaat zijn echt: ze komen uit dezelfde criteria als de score.
- Affiliate-links hebben `rel="sponsored nofollow"` en spelen geen rol in de ranking.
- Deelbare resultaat-URL, WhatsApp, mail, PDF.

## Wat is basic

- **De berekening.** 1,8 seconde, een ring en drie algemene vinkjes ("Profiel samengesteld"). De teller gaat 752 → N → 6, waarbij 6 gewoon het aantal kaarten per pagina is. Je ziet geen enkele kandidaat, geen weging, geen reden.
- **De onthulling.** Kaarten faden in. Geen overgang van rekenen naar uitkomst.
- **De resultaatkaart.** Geen prijs, één winkel, geen levertijd of ruilinfo, niets over cadeau.
- **De vragen.** Niet op cadeau gericht: geen gelegenheid, geen relatie, geen leeftijd, geen "hoe goed ken je haar smaak".
- **Mobiel.** De live teller, het signature-element, staat onder de vraag en is tijdens het tikken niet in beeld.

## Wat is kapot of niet eerlijk

Gerangschikt op ernst. De eerste vier raken direct de belofte uit PRODUCT.md dat elk getal herleidbaar is.

1. **"100% match" is geen meting.** Het percentage is de score gedeeld door de score van nummer 1. Nummer 1 is dus altijd 100%. Er zit een ondergrens van 45% op, en als niemand punten heeft krijgt iedereen 60%.
2. **Bij gelijke score beslist de volgorde van het databestand.** Zonder bekende geur heeft nummer 1 in 75% van de profielen exact dezelfde score als nummer 2. Plek 3 en 4 zijn in 90% gelijk. "Onze aanrader" is dan toeval.
3. **Teller en ranking gebruiken verschillende logica.** De teller filtert hard, de ranking telt punten over de hele pool. Gevolg: maar 47 tot 66% van de top-3-plekken zit in de verzameling die de teller telt. Daarbovenop zit een kunstmatige ondergrens van 6.
4. **De schakelaars "liever uniek" en "liever bekend" doen niets.** Ze worden nergens in de code gebruikt.
5. **Bekende geur zoeken faalt zonder accenten.** `hermes`, `lancome` en `tresor` geven nul resultaten. Wie alleen "Chanel" typt krijgt de melding "niet gevonden", terwijl de engine stil de eerste Chanel (No 5) als referentie pakt.
6. **Claims op de homepage kloppen niet.** "Wij wegen top-, hart- en basisnoten" (noten worden niet gebruikt), "100+ geuren" (het zijn er 752). "Wekelijks bijgewerkt" bij de top 10 klopt alleen als de lijst echt wekelijks wordt nagelopen.
7. **Geen affiliate-melding bij de koopknoppen**, terwijl de site zich "onafhankelijk" noemt. Alleen de FAQ noemt het, terloops.
8. **55% van de parfums heeft geen kooplink en geen foto.** Gemiddeld heeft minder dan de helft van de top-3-plekken een koopknop. In de klasse tot €40 heeft 13% een link. De feed is van juli; van de fotolinks is inmiddels ongeveer 8% dood (onder meer Chanel No 5 en YSL Libre).
9. **Lege advertentievakken** ("Advertentie 160×600" en "728×90") staan zichtbaar in de wizard en in de uitslag.
10. **De wizard breekt de eigen DESIGN.md.** Het stippelraster in het paneel en de radar-puls rond de teller zijn letterlijk de anti-referenties.
11. **Scroll en focus.** De wizard opent onder de hero, "Volgende" valt onder de vouw. Na de scan land je midden in kaart 1 en is de titel weg. Tijdens het uitklappen staan de oude kaart en de wizard 0,4 seconde door elkaar heen.
12. **Gewicht.** Home en wizard dragen elk de hele dataset inline: 750 KB HTML (130 KB gzip). Flesfoto's worden als 954×1192 geladen voor kleine vakjes.
13. **De teller stuitert.** De easing schiet door, waardoor even 353 in beeld staat op weg naar 370. Een getal dat nooit bestond.

## De engine: zou een kenner de top 3 logisch vinden?

| # | Scenario | Top 3 | Oordeel |
|---|---|---|---|
| 1 | Zoon voor moeder (60), draagt Coco Mademoiselle, €40 tot €80 | Trésor, Idylle, Van Cleef | Verdedigbaar, niet scherp. Klassiek bloemig in plaats van het patchoeli-karakter van Coco. Idylle en Van Cleef zijn amper nog te koop. |
| 2 | Vriendin voor vriend (25), sportief, draagt Sauvage | Burberry Hero, Lattafa Fakhar, Rasasi Hawas | Matig. Bleu de Chanel staat op 8, Luna Rossa Carbon op 20, YSL Y op 65. Twee van de drie zonder kooplink. |
| 3 | Man voor vrouw, Valentijn, draagt La Vie Est Belle, tot €150 | Armaf Odyssey Mademoiselle, Lattafa Hayaati Gold, Mon Paris Intensément | Slecht. Twee goedkope klonen van wat ze al heeft op plek 1 en 2. Geen enkele kooplink. |
| 4 | Collega, afscheid, ken haar amper, tot €40 | Noa, Fresh Couture, Ô de Lancôme | Redelijk, maar toeval: 15 parfums delen "100%". |
| 5 | Vaderdag, vader (55), draagt Terre d'Hermès | Bleu de Chanel, Kenzo Homme Boisée, Platinum Égoïste | Verdedigbaar. Het vetiver-karakter van Terre speelt geen rol. |
| 6 | Nichtje (16), speels, tot €40 | Amor Amor, Cheap and Chic (1996), Cloud Pink | Half goed. Tien parfums delen "100%", leeftijd telt niet mee. |
| 7 | Alleen "Chanel" getypt | Rochas Mystère (1978), Madame Rochas (1960), Pure Poison | Slecht. |
| 8 | Alles overgeslagen | Sauvage, Sauvage Elixir, Bleu de Chanel, elk "60% match" | Verzonnen getal. |
| 9 | Oma (78), draagt Chanel No 5 | Calèche, Lacoste Pour Elle Elegant, Burberry Touch | Matig. "N°5" wordt niet herkend, vier delen "100%", geen kooplink in de top 4. |

Twee goed verdedigbaar, vier matig, drie slecht. De oorzaken herhalen zich:

- **Gelijkenis telt losse woorden.** Alleen accords worden vergeleken, en de woordenlijst is niet opgeschoond: `houtig`, `houtachtig` en `hout` (187, 103 en 70 keer) gelden als drie verschillende dingen. Noten en geurfamilie doen niet mee.
- **De `lijkt_op`-bonus (+4) overstemt de rest** en werkt maar één kant op. Daardoor winnen klonen, ook bij een cadeau van €150.
- **Budget is alleen een plafond** op prijsklasse. Er zijn geen echte prijzen.
- **Er is geen cadeau-context.** Het veld `cadeau_gelegenheid` is onbruikbaar: 94% heeft "verjaardag".

## Welke vragen sturen de uitkomst

Gemeten: hoeveel van de top 3 verandert als je één antwoord weglaat.

| Vraag | Met bekende geur | Zonder |
|---|---|---|
| Bekende geur | 70% | n.v.t. |
| Persoonlijkheid | 54% | 76% |
| Sillage | 40% | 53% |
| Budget | 42% | 46% |
| Moment | 21% | 27% |
| Seizoen | 18% | 23% |
| Uniek of bekend | 0% | 0% |

Let op: dit meet invloed, niet of de vraag smaak voorspelt. De bekende geur is het enige antwoord met echte smaakinformatie. Persoonlijkheid stuurt veel, maar rust op drie subjectieve labels per parfum.

## Wat de engine slimmer maakt zonder ondoorzichtig te worden

1. **Eén model voor teller en ranking.** Hard filteren op wat echt hard is (voor wie, budget), de rest in punten. Geen ondergrenzen.
2. **Een eerlijk percentage:** behaalde punten gedeeld door het maximum dat met deze antwoorden haalbaar is. Nummer 1 mag dus 78% zijn.
3. **Gelijke stand zichtbaar maken en uitlegbaar beslechten** (eerst nabijheid tot de bekende geur, dan een vaste, benoemde regel). Nooit de bestandsvolgorde.
4. **Accords opschonen** naar een vaste woordenlijst en gelijkenis berekenen als overlap over accords, noten en familie.
5. **`lijkt_op` tweezijdig maken en begrenzen.** Klonen krijgen een zichtbaar label en winnen niet vanzelf.
6. **Bekende geur beter vragen:** accentloos en fuzzy zoeken, merk herkennen als merk, de bekende geur zelf niet teruggeven.
7. **Cadeau-context toevoegen** en de twee zwakste vragen (moment, seizoen) samenvoegen of schrappen.
8. **Echte prijzen uit de feed** waar ze er zijn, met datum.

## Waar zit de grootste winst

1. **Vertrouwen: engine v2 met eerlijke getallen.** Zonder dit is elk mooi rekenmoment een nette verpakking om een verzonnen percentage.
2. **Wow: een signature-moment dat de echte weging laat zien** en overloopt in de uitleg per parfum.
3. **Doorklik: prijs, beschikbaarheid, meer dan één winkel, een eerlijke affiliate-melding.**
4. **Mobiel: teller in beeld, focus en scroll op orde.**
