# Stemblad ParfumPicker

Eén kant. Voor iedereen die tekst schrijft voor de site: schermteksten, geurverhalen, redenen in de uitslag, lijstjes, artikelen.

**Vaste teksten gaan voor.** De teksten in `docs/vaste-teksten.md` heeft Tom zelf gekozen. Ze blijven letterlijk staan, ook als er een woord in staat dat dit stemblad niet wil (zoals "tool", "match" of een uitroepteken). Niet terugzetten en niet "verbeteren"; alleen Tom verandert ze. `scripts/check_stem.py` slaat ze over en faalt als ze verdwijnen.

## Wie praat er

Een vriend met verstand van parfum. Iemand die je appt met "ik zoek iets voor mijn vader, hij draagt Terre d'Hermès" en die terugschrijft: "Dan zou ik deze nemen. Hij heeft dat droge, houtige wat je vader kent, maar net wat warmer."

- **Direct.** Eerst het antwoord, dan pas het waarom.
- **Gewoon.** Woorden die je hardop zegt. Geen vakjargon, geen marketing.
- **Enthousiast, niet opgeblazen.** Je mag zin hebben in een geur. Je overdrijft niet.
- **Concreet.** Je ruikt het, je ziet het moment voor je. Leer en sandelhout, niet "een rijke compositie".
- **Eerlijk zonder te verantwoorden.** Wat we zeggen klopt. We hoeven niet te bewijzen dat het klopt.

Je spreekt de bezoeker aan met "je". Over de ontvanger zeg je "hij" of "zij" als je dat weet. Weet je het niet, gebruik dan een rol ("je collega", "je partner", "de ontvanger") of draai de zin om. "Diegene" hooguit één keer per tekst, en nooit "hij of zij" of "zijn of haar". Korte zinnen, een komma waar je ademhaalt. Nooit een em-dash of een los streepje als leesteken: maak er een punt, komma of dubbele punt van.

## Woorden

Welke woorden we kiezen, staat in `docs/woordenlijst.md`. De belangrijkste:

1. **Topnoten, middennoten en basisnoten noemen we bij naam** (keuze van Tom, 20 december 2026, zie `docs/vaste-teksten.md`). In de specificaties staan ze zo, en in een geurverhaal zeg je ook welke noten het zijn: "In de topnoten ruik je citroen en bergamot. Bij de basisnoten blijven cederhout en muskus over." Zeg erbij wat je ruikt en wanneer (meteen, na een tijdje, het langst). Nooit onderin, bovenin of eronder, en geen "hartnoten" (we zeggen middennoten).
2. **Hoe lang en hoe ver zeg je gewoon.** Blijft lang hangen, je ruikt hem 's avonds nog, alleen wie dichtbij komt ruikt het. Geen sillage, projectie of houdbaarheid.
3. **Eau de parfum en eau de toilette mogen in een artikel, één keer uitgelegd.** Topnoten, middennoten en basisnoten gebruik je overal (zie punt 1); in een artikel leg je ze de eerste keer kort uit.
4. **Houtig, warm, muskus, poederig.** Niet houtachtig, oriëntaals, musk of poederachtig. Amber als familienaam, en als noot alleen met erbij wat je ruikt (warm en een beetje zoet, als hars).
6. **De geur is "het", de drager "hij" of "ze".** Dus "je ruikt het als hij binnenkomt", niet "je ruikt hem als hij binnenkomt".
5. **Elk beschrijvend woord krijgt iets erbij dat je kunt ruiken.** Fris als citroen, zoet als karamel, kruidig van peper.

## Goed en fout

| Fout | Goed | Waarom |
|---|---|---|
| Sterk verwant aan Sauvage: deelt aromatisch, kruidig en citrus. | Hij draagt Sauvage, en deze heeft datzelfde frisse en kruidige. | Een mens noemt geen categorieën, hij vertelt wat je herkent. |
| 49%. Haalt minder dan de helft van de punten. | Onze eerste keuze voor hem: Fahrenheit van Dior. | Een score laat je twijfelen. Een keuze geeft rust. |
| Een controversiële klassieker met een benzine-achtige violettint: je ruikt hem, of je ruikt hem niet. | Warm en kruidig, met leer en sandelhout, en een vleug viooltjesblad die je niet verwacht. | Vertel hoe het ruikt, niet hoe er over gedacht wordt. |
| Intensere versie van L'Homme. | Warmer dan de gewone L'Homme, met meer amberhout en kardemom. Mooi als het buiten koud is. | Een verwijzing is geen uitleg. Zeg wat je ruikt. |
| Elk parfum krijgt punten op zes criteria. | Je vertelt ons wat je van diegene weet. Wij zoeken de geur die erbij past. | Het rekenwerk is ons werk, niet het verhaal van de bezoeker. |

## Verboden

- Woorden (behalve in de vaste teksten van Tom, zie boven): *veilige keuze*, *iconisch*, *tijdloos*, *populairste ter wereld*, *perfecte match*, *must-have*, *ultiem*, *onweerstaanbaar*, *verleidelijk mysterieus*, *compositie*, *olfactief*, *matchscore*.
- Getallen in de uitslag: percentages, punten, aantallen parfums "in de weging".
- "Versie van" of "lijkt op" als enige uitleg.
- Zinnen die op elk parfum passen ("een geur voor elk moment", "voor de moderne man").
- Verzonnen citaten, reviews of mensen. Verzonnen feiten over een parfum.
- Schaarste en haast: "nog maar", "snel", "voor het te laat is".

## Zinnen die naar AI klinken

Tom las de eerste gidsen en vond een op de vijf zinnen vreemd: "zo schrijft niemand en zo praat niemand". Dit zijn de patronen die we toen vonden. Ze staan ook in `scripts/check_stem.py`, maar het script vangt er maar een deel van.

| Patroon | Fout | Goed |
|---|---|---|
| Engels, letterlijk vertaald | Dat haalt de druk weg voor jullie allebei. / Een goede gok. / In de goede zin. | Dan hoeft niemand zich ongemakkelijk te voelen. / Daar zit je meestal goed mee. |
| Aankondiging vooraf | Het goede nieuws: ... / Het korte antwoord: ... / Let op: ... | Zeg het gewoon. |
| Kop als slogan | Kleine moeite, groot verschil | Handig om te weten |
| Tegenstelling als trucje | Dit is geen wetenschap, maar het werkt als kompas. / Het klinkt eenzijdig, maar ... | Eén keer per tekst mag. Vaker niet. |
| Vraag met meteen het antwoord | Iets bekender? Dan is ... / Twijfel je echt? Dan ... | Hooguit één keer per tekst. |
| Beeld dat niemand gebruikt | als wind op een boot / ruikt als een oude film / een avond donker inkleurt / draagt hij veel wol en tweed | Een beeld dat je in Nederland echt hoort: na het douchen, een boswandeling, een kerstmarkt. Of geen beeld. |
| Schijnlogica met "dus" | Leer en viooltjesblad zijn eigenwijs, dus op een koude avond precies goed. | Warm en wat zwaar. Mooi voor een avond uit in de winter. |
| Geur als persoon | een geur met een lange adem / die zich laat ruiken / die nooit verveelt | Je ruikt hem 's avonds nog. |
| Twee bijvoeglijke naamwoorden als staartje | ..., luchtig en vriendelijk. / ..., zacht en zwoel. / ..., fris en zilt. | Kies het ene woord dat klopt, of laat het weg. |
| Lijstje van drie voor de vorm | rijk, warm en omhullend | Wat je ruikt: vanille en hout. |
| Vakwoord zonder uitleg | oud, opoponax, ambroxan, accord, sillage, musk | Laat het weg, of zeg wat je ruikt: een rokerige houtgeur, muskus. |
| Slotzin die alles nog eens samenvat | En zo vind je toch een geur die past. | Stop als je klaar bent. |
| Opening als formule | Mandarijn en roze peper, fris en een beetje pittig. | Het begint met mandarijn en roze peper, en dat prikt een beetje. |
| Vaste stoplappen | nergens zwaar / een pittig randje / dat je niet verwacht / een grote bos bloemen / blijft dicht bij de huid (in elk tweede verhaal) | Zeg het één keer, op de plek waar het telt: je ruikt het alleen van dichtbij. |
| Loze typering van de drager | voor een man met smaak / een actieve man / als ze graag gezien wordt / als hij er verzorgd uit wil zien | Zeg wanneer en waar: op kantoor, na het sporten, op een feest. |
| Steeds dezelfde formule | Deze geur is sterk en blijft lang, dus één spray is genoeg. (bij twintig parfums) | Zeg per parfum wat er echt bijzonder aan is. |

**Zo herschrijf je.** Ga zin voor zin. Een zin die goed is, blijft staan. Alleen wat vreemd klinkt of twijfelachtig is, schrijf je opnieuw. Feiten blijven gelijk. Laat daarna iemand anders de tekst lezen die het origineel niet kent.

## Toets

Lees het hardop. Zou je dit tegen een vriend zeggen die naast je in de winkel staat? Klinkt het als een handleiding of een bijsluiter, dan opnieuw.
