# Lezer geurverhalen

Gelezen op 20 december 2026: alle verhalen in `data/verhalen.jsonl` (230 regels; tijdens het lezen is CK One samengevoegd, de rest bleef gelijk), naast `docs/stem.md`, `docs/woordenlijst.md` en de noten en het geslacht in `data/parfums.jsonl`. Niets veranderd.

**Kort oordeel.** De losse zinnen zijn meestal goed: concreet, kort, met beelden die je echt hoort (anijsmelk, gevulde koek, glühwein op de kerstmarkt, een toffeeappel op de kermis, de sjaal die hij droeg). Wat het verraadt, is het patroon. Bijna elk verhaal loopt als *Eerst X. Daarna komt Y. Later Z, en dat ruik je tot laat op de avond.* Lees je er drie achter elkaar, dan hoor je een sjabloon. Daarnaast wisselt de geur in de herenverhalen tussen "het" en "hij", terwijl "hij" ook de man is. Dat geeft een paar zinnen die echt verkeerd lopen.

Volgorde: van ernstig naar klein. Voorstellen houden de feiten gelijk en gebruiken alleen noten die bij dat id staan.

---

## 1. Fout Nederlands en foute verwijzingen

### 1a. "Hij" is de man én de geur in één zin

In herenverhalen is "hij" de man. Als de geur in dezelfde zin ook "hij" of "hem" heet, lees je dat je de man ruikt, of dat de geur een trui heeft. Regel die alles oplost: **in herenverhalen heet de geur altijd "het"**.

| id | veld | zin nu | wat is mis | voorstel |
|---|---|---|---|---|
| paco-1million | zo_ruikt_het | Zoet en kruidig, en je ruikt hem al als hij binnenkomt. | hem = geur, hij = man, in één bijzin. Je leest: je ruikt hém. | Zoet en kruidig, en je ruikt het al als hij binnenkomt. |
| givenchy-gentleman-boisee | zo_ruikt_het | Hij blijft heel lang hangen, ook in zijn trui. | "zijn trui" hoort nu bij de geur. Eerder in het verhaal heet de geur "het". | Het blijft heel lang hangen, ook in zijn trui. |
| prada-luna-rossa-black | goed_om_te_weten | Hij is sterk: wie naast hem aan tafel zit, ruikt hem de hele avond. | Drie keer hij/hem voor twee dingen. | Het is een sterke geur: wie naast hem aan tafel zit, ruikt het de hele avond. |
| dior-sauvage-edt | zo_ruikt_het | Eerst peper, en dat prikt. Dan komt lavendel, en later droog cederhout met wat amber. Anderen ruiken hem als je binnenkomt, en aan het eind van de dag is hij er nog. | "als je binnenkomt": de lezer koopt een cadeau, hij draagt het niet. Geur wisselt van het naar hem/hij. Amber staat niet bij de noten (en mag niet, zie 4a). | Eerst peper, en dat prikt. Dan komt lavendel, en later droog cederhout. Anderen ruiken het als hij binnenkomt, en aan het eind van de dag is het er nog. |
| ysl-y-edp-intense | zo_ruikt_het | Je ruikt hem duidelijker en langer dan de meeste frisse geuren, zonder dat het te veel wordt. | hem en het voor hetzelfde ding, in één zin. | Je ruikt het duidelijker en langer dan de meeste frisse geuren, zonder dat het te veel wordt. |
| dior-homme-sport | zo_ruikt_het | Later wordt het wat warmer, met amber en muskus, maar hij blijft de hele tijd licht. | het en hij in één zin (amber: zie 4a). | Later wordt het wat warmer, met muskus, maar het blijft de hele tijd licht. |
| dior-eau-sauvage | zo_ruikt_het | Je ruikt hem alleen van dichtbij, en hij is fijn als het buiten heet is. | Eerst "het wordt droog", dan hem/hij. | Je ruikt het alleen van dichtbij, en het is fijn als het buiten heet is. |
| dior-sauvage-eau-de-parfum | zo_ruikt_het | Hij is goed te ruiken, ook als je wat verder weg staat. | Wisseling het/hij; "als je verder weg staat" zet de lezer naast de drager. | Ook wie wat verder weg staat, ruikt het goed. |
| paco-1million-parfum | zo_ruikt_het | Hij blijft de hele avond hangen, en anderen ruiken hem ook. | Wisseling het/hij. | Het blijft de hele avond hangen, en anderen ruiken het ook. |
| versace-eros-flame | zo_ruikt_het | Je ruikt hem goed, de hele avond lang. | Wisseling het/hem. | Je ruikt het goed, de hele avond lang. |
| boss-bottled-elixir | zo_ruikt_het | Je ruikt hem de hele avond. | Idem. | Je ruikt het de hele avond. |
| burberry-hero-parfum | zo_ruikt_het | Je ruikt hem de hele avond. | Idem. | Je ruikt het de hele avond. |
| paco-rabanne-invictus-victory-elixir | zo_ruikt_het | Anderen ruiken hem al van een paar meter, de hele avond lang. | Idem. | Anderen ruiken het al van een paar meter, de hele avond lang. |
| versace-man-eau-fraiche | goed_om_te_weten | Anderen ruiken hem pas als ze vlakbij staan. | "hem" kan hier net zo goed de man zijn. | Anderen ruiken het pas als ze vlakbij staan. |
| givenchy-organza | zo_ruikt_het | ...en die blijft tot je naar bed gaat. | "je" is de gever, niet de draagster. | ...en die blijft tot ze naar bed gaat. |

### 1b. Spelling en grammatica

| id | veld | zin nu | wat is mis | voorstel |
|---|---|---|---|---|
| valentino-uomo-born-in-roma | zo_ruikt_het | Later komt vetiver, dat naar droog gras ruikt, en die blijft de hele dag hangen. | "dat" en "die" voor hetzelfde woord. Het is *de* vetiver, dus "die". | Later komt vetiver, die naar droog gras ruikt en de hele dag blijft hangen. |
| dior-sauvage-edt | goed_om_te_weten | Dit is de frisste Sauvage, en de Eau de Parfum en de Parfum ruiken warmer en voller. | Overtreffende trap van fris is *frist* (na een s komt er alleen een t bij), dus "de friste". Dat leest als tikfout, dus herschrijven. | Geen Sauvage ruikt zo fris als deze. De Eau de Parfum en de Parfum ruiken warmer en voller. |
| chloe-nomade | zo_ruikt_het | Eerst mirabelle, een klein geel pruimpje, ... | Groene Boekje: *mirabel* (mirabellen). Mirabelle is Frans. | Eerst mirabel, een klein geel pruimpje, met wat freesia erbij. |
| prada-la-femme | zo_ruikt_het | ...romig en bloemig door tuberoos, een witte bloem. | Tuberoos is de Groene Boekje-vorm, maar tien andere verhalen schrijven *tubereuze* (dior-jadore-lor, givenchy-linterdit, jpg-divine, givenchy-organza, hermes-twilly-d-hermes, carolina-herrera-good-girl, giorgio-armani-my-way, dior-poison, gucci-bloom, chanel-gabrielle). | Overal *tuberoos*. In de tien andere: tubereuze → tuberoos. |
| boss-the-scent-elixir | zo_ruikt_het | Het begint pittig, met gember. Na de lavendel komen leer en tonkaboon, die het warm en zoet maken. | "Na de lavendel" verwijst naar lavendel die nog niet genoemd is. | Het begint pittig, met gember. Daarna lavendel, en later leer en tonkaboon, die het warm en zoet maken. |
| guerlain-samsara | zo_ruikt_het | Het ruikt naar veel romig sandelhout, met flink wat jasmijn erdoorheen. | "ruikt naar veel" loopt niet. | Het ruikt vooral naar romig sandelhout, met flink wat jasmijn erdoor. |
| ysl-lhomme-le-parfum | zo_ruikt_het | Het heeft hetzelfde nette als de gewone L'Homme, maar is voller en blijft langer. | "hetzelfde nette" is geen Nederlands dat je zegt, en "net" kun je niet ruiken. | Het ruikt net zo schoon als de gewone L'Homme, maar voller, en het blijft langer. |
| hermes-h24 | zo_ruikt_het | Daarna wordt het zachter door ambretteolie, uit het zaadje van een plant, en komt er wat hout bij. | Ingeschoven uitleg breekt de zin; vakwoord. | Daarna komt ambretteolie, een olie uit plantenzaadjes, en dat maakt het zachter. Later ruik je wat hout. |

### 1c. past_bij klopt niet als losse regel

past_bij staat ook los onder een parfum in een lijstje. Deze regels leunen op een "hem" of "het" zonder iets ervoor, of beweren dat hij of zij de geur al draagt.

| id | zin nu | voorstel |
|---|---|---|
| dior-sauvage-eau-de-parfum | Hij kan hem overdag en 's avonds dragen, van de lente tot diep in de herfst. | Overdag en 's avonds, van de lente tot diep in de herfst. |
| chanel-bleu-de-chanel-eau-de-parfum | Hij kan hem op het werk dragen en ook op een avond uit, van de lente tot diep in de winter. | Op het werk en op een avond uit, van de lente tot diep in de winter. |
| dior-sauvage-edt | Hij draagt hem naar kantoor en gaat er 's avonds zo mee door, van de lente tot in de herfst. | Naar kantoor en 's avonds gewoon door, van de lente tot in de herfst. |
| chanel-chance-edp | Ze draagt het overdag naar haar werk en kan er 's avonds zo mee de stad in, vooral in de lente en zomer. | Overdag naar haar werk en 's avonds zo de stad in, vooral in de lente en zomer. |

---

## 2. Formules die te vaak terugkomen

Geteld over 230 verhalen. De vijf ergste:

1. **Het skelet van zo_ruikt_het: Eerst / Daarna / Later.** 101 verhalen beginnen met "Eerst" (72) of "Het begint" (29). "Daarna" staat in 190 van de 230, 161 keer vooraan in de zin, 108 keer als "Daarna komt". Dan volgt "Later" (39), "Wat blijft" (14), "Na een uurtje" (13), "Uiteindelijk" (11) of "Na een tijdje" (10). Met "Daarna wordt het zachter/warmer" erbij ("zacht(er)" 91 keer, "warm(er)" 92 keer) is het verhaal vaak al geschreven voordat de geur iets zegt.
   *Wat beter werkt staat er al:* Angel ("Het ruikt naar chocolade en karamel"), Opium, Stronger With You Parfum, Candy. Begin met wat opvalt, en laat "Daarna" in de helft van de verhalen weg. Twee stappen is vaak genoeg.

2. **De slotzin over hoe lang je het ruikt.** 156 van de 230 verhalen (68%) eindigen met hoe lang of hoe ver je het ruikt: "blijft (lang) hangen" 31 keer, "en dat ruik je ..." 26 keer, "de hele avond" 24 keer, "tot laat op de avond/in de nacht" 10 keer. Vaak zegt goed_om_te_weten het daarna nog een keer.
   *Hou het waar het iets zegt:* Alien (op een trui een dag later), Le Male Elixir (de sjaal die hij droeg), Bleu de Chanel Parfum (overhemd, volgende ochtend). Bij de rest schrappen.

3. **"Een beetje".** Staat in 100 van de 230 zo_ruikt_het (43%), vaak twee keer per verhaal, met "wat" ernaast als tweede verzachter. Eén keer per verhaal is genoeg.

4. **Het staartje in past_bij: "als hij/ze van ... houdt" of "als hij/ze iets ... wil".** 37 + 31 = 68 regels (30%). Daarvoor bijna altijd hetzelfde moment: "avond uit" 48 keer, "in de herfst en/of winter" 41 keer, "kantoor" 75 keer. Dertien regels zijn onderling inwisselbaar en passen op elk zwaar parfum (stemblad: "zinnen die op elk parfum passen"):
   giorgio-armani-si-passione-intense, paco-invictus-victory, versace-eros-edt, versace-eros-flame, dior-dior-homme-parfum, ysl-nuit-homme, givenchy-gentleman-edp, ysl-la-nuit-de-lhomme-eau-de-parfum, vr-flowerbomb, dior-sauvage-elixir, givenchy-pi, giorgio-armani-si-passione, dolce-gabbana-the-one-for-men-edp.
   Twee voorbeelden met wat er in het eigen verhaal staat:
   - givenchy-gentleman-edp: "Op een etentje of een avond uit in de herfst en winter." → "Bij een etentje in de herfst of winter, als hij van leer houdt."
   - ysl-nuit-homme en ysl-la-nuit-de-lhomme-eau-de-parfum staan straks onder elkaar met bijna dezelfde regel ("Op een date of een avond uit in de lente of herfst" / "...in de herfst en winter"). Maak het verschil zichtbaar: de eerste "Op een date in de lente of herfst, als hij iets wil dat niet hard opvalt", de tweede "Op een date als het koud is: warmer, met leer".

5. **goed_om_te_weten: "de gewone X" en spuitadvies.** Van de 116 gevulde regels gaan er 30 over "de gewone ..." (lichter, zwaarder, frisser), 18 geven een spuitadvies ("één keer spuiten is genoeg", "twee keer spuiten is genoeg", "één of twee keer"), 5 zeggen "wees zuinig (met spuiten)", en 10 beginnen met "Hij/Het is (heel/erg) sterk". Dat is precies het voorbeeld uit het stemblad: "Deze geur is sterk en blijft lang, dus één spray is genoeg (bij twintig parfums)".

Kleinere tics, elk op zich niet erg, samen wel:

| formule | aantal | opmerking |
|---|---|---|
| donker / donkerder | 33 | Kun je niet ruiken. Staat meestal na patchouli. Zie 4c. |
| sappig(e) | 34 | Bijna elk fruit is sappig. |
| een (romige/zware) witte bloem | 12 | Elke tuberoos, gardenia en zelfs jasmijn krijgt deze uitleg. Bij jasmijn (dior-addict-edp) is hij overbodig. |
| alleen van dichtbij / pas als ze vlakbij staan | 20 | Stemblad noemt "blijft dicht bij de huid in elk tweede verhaal" als stoplap; dit is dezelfde zin in andere woorden. |
| maar niet zwaar / nooit te zoet / nooit te veel | ongeveer 24 | De tegenstelling als trucje. |
| "niemand op kantoor heeft er last van" | 3 | carolina-herrera-212, montblanc-legend, dolce-gabbana-pour-homme. |
| bloemig "bij een herengeur" | 3 | dior-fahrenheit, dior-homme-intense, ysl-myslf-le-parfum: drie keer dezelfde verbazing. |
| zoals bij de kapper | 4 | Goed beeld, maar vier keer. |
| net gedoucht / onder de douche vandaan | 4 | |
| overhemd (gestreken, uit de was) | 4 | |
| Ze kan het ... dragen / Hij kan hem ... | 10 past_bij | Zie ook 1c. |

---

## 3. Zinnen die niet klinken als een mens

| id | veld | zin nu | wat is mis | voorstel |
|---|---|---|---|---|
| carolina-herrera-good-girl | goed_om_te_weten | Het is heel sterk, en de fles heeft de vorm van een naaldhak: leuk om cadeau te doen. | Twee losse feiten aan elkaar; door de dubbele punt lijkt "heel sterk" een reden om het cadeau te doen. | De fles heeft de vorm van een naaldhak, en dat maakt het een leuk cadeau. Het is wel heel sterk, dus ze hoeft er weinig van op te doen. |
| dior-addict-edp | past_bij | Voor een etentje of feest in de herfst en winter, als ze zich mooi aankleedt. | Loze typering van de draagster (stemblad: "als ze er verzorgd uit wil zien"). | Voor een etentje of feest in de herfst en winter. |
| guerlain-la-petite-robe-noire | past_bij | Leuk voor gewone dagen en voor een avond uit, als ze zich mooi heeft aangekleed. | Idem, en dezelfde wending als hierboven. | Leuk voor gewone dagen en voor een avond in de stad. |
| jpg-le-male-le-parfum | zo_ruikt_het | Dat schone van de lavendel blijft erdoorheen te ruiken, tot laat op de avond. | Stijf, schrijftaal. | De schone lavendel blijf je erdoorheen ruiken, tot laat op de avond. |
| hermes-24-faubourg | zo_ruikt_het | Het ruikt chic maar niet zwaar, en het blijft lang hangen. | "Chic" kun je niet ruiken; "maar niet zwaar" is de vaste tegenstelling. | Zwaar wordt het niet, en je ruikt het lang. |
| marc-jacobs-daisy-eau-so-fresh | goed_om_te_weten | Lichter en fruitiger dan de gewone Daisy: fijn als ze die te zwaar vindt. | De gewone Daisy heet in zijn eigen verhaal "een lichte geur". Wie vindt die te zwaar? | Nog lichter en fruitiger dan de gewone Daisy. |
| giorgio-armani-si | zo_ruikt_het | Ze kan het de hele dag dragen zonder dat het te veel wordt. | past_bij eronder begint ook met "Ze kan dit ... dragen": twee keer dezelfde zin onder elkaar. | Het wordt de hele dag niet te veel. |
| dior-jadore-edp | past_bij | Ze kan het net zo goed naar kantoor dragen als naar een etentje: vol, maar niet zwaar. | Staartje "vol, maar niet zwaar" klinkt los in een lijstje als slogan. | Ze kan het net zo goed naar kantoor dragen als naar een etentje. |
| dior-fahrenheit | zo_ruikt_het | ...en daar loopt viooltjesblad doorheen, iets bloemigs dat je bij een herengeur niet vaak ruikt. | Viooltjesblad is blad: het ruikt groen, niet bloemig. Ook de herengeur-formule. | ...en daar loopt viooltjesblad doorheen, iets groens dat je niet vaak ruikt. |
| gucci-guilty-pour-femme | zo_ruikt_het | Daarna komt een zachte voorjaarsbloem, met wat roos. | Vaag: welke bloem? De noot is lila, dat is sering. | Daarna komt sering, met wat roos. |
| dior-addict-edp | zo_ruikt_het | Daarna komt jasmijn, een witte bloem die het voller maakt. | Iedereen kent jasmijn; de uitleg is de vaste formule. | Daarna komt jasmijn, en dat maakt het voller. |
| dior-homme-cologne | goed_om_te_weten | Niet te verwarren met Dior Homme zelf, want dat is een heel andere geur. | Bijsluitertaal. | Dior Homme zonder "Cologne" erachter is een heel andere geur. |
| montblanc-legend | past_bij | Voor elke werkdag, als hij lekker wil ruiken zonder dat het opvalt. | "Lekker ruiken" zegt niets. | Voor elke werkdag, ook in een kantoortuin. |
| dg-light-blue-homme | past_bij | ...als hij iets lichts wil dat lekker ruikt maar niet opvalt. | Idem. | ...als hij iets lichts wil dat niet opvalt. |
| mugler-alien-goddess | zo_ruikt_het | Zonnig vanaf het begin, met bergamot en daarna jasmijn. | "Zonnig" is een stemming, geen geur. | Eerst bergamot, daarna jasmijn. |

---

## 4. Woorden die de woordenlijst vermijdt

### 4a. Amber als noot (27 keer)

Stemblad, punt 4: "Amber alleen als familienaam." Toch staat amber of amberhout als iets wat je ruikt in 27 verhalen, steeds in zo_ruikt_het. Bijna altijd staat er al vanille, sandelhout of hout naast, dus amber kan eruit zonder dat er iets wegvalt. Dit botst wel met "noten gelijk houden": amber staat bij deze parfums in de data. Kies één keer welke regel wint; ik zou het stemblad volgen.

| id | nu | voorstel |
|---|---|---|
| mugler-alien | Later komt er droog amberhout bij. | Later komt er droog hout bij. |
| giorgio-armani-si-passione-intense | ...warm en zacht, met vanille en amber, ... | ...warm en zacht, met vanille, ... |
| guerlain-linstant-de-guerlain | Wat later is het vooral vanille en amber, ... | Wat later is het vooral vanille en sandelhout, ... |
| hermes-eau-des-merveilles | ...warmer, met droog hout en amber, maar het blijft licht. | ...warmer, met droog ceder- en eikenhout, maar het blijft licht. |
| jpg-classique | Aan het eind blijven vanille en amber over, ... | Aan het eind blijven vanille en zacht sandelhout over, ... |
| versace-crystal-noir | ...vooral sandelhout en amber, warm en een beetje zoet, ... | ...vooral sandelhout, warm en een beetje zoet, ... |
| azzaro-the-most-wanted-parfum | Het droge amberhout dat later komt, ... | Het droge hout dat later komt, ... |
| dior-homme-intense | Na een uurtje komen vetiver en amber erbij, ... | Na een uurtje komt vetiver erbij, ... |
| prada-luna-rossa-black | Later komen leer en amber, ... | Later komt leer, ... (amber staat hier ook niet bij de noten) |
| gucci-guilty-absolute-pour-femme | Sandelhout en amber maken het uiteindelijk warm, ... | Sandelhout maakt het uiteindelijk warm, ... |
| narciso-rodriguez-narciso-poudree | Later komen amber en vanille erbij, een beetje zoet, ... | Later komt er vanille bij, een beetje zoet, ... |
| dior-homme-sport | ...met amber en muskus, ... | ...met muskus, ... (zie ook 1a) |
| dg-the-one-men | Wat blijft is zachte amber, en die ruik je 's avonds nog. | Wat blijft is warm en zacht, met cederhout, en dat ruik je 's avonds nog. |
| gucci-guilty-pour-homme-edp | Leer en amber maken het warm, ... | Het leer maakt het warm, ... |
| prada-paradoxe-intense | ...en dan maken amber en vanille het warm en vol. | ...en dan maakt vanille het warm en vol. |
| dolce-gabbana-the-one | ...later maken vanille en amber het warm. | ...later maakt vanille het warm. |
| gucci-bamboo | ...met sandelhout en amber, ... | ...met sandelhout, ... |
| guerlain-samsara | Later komen vanille en amber, ... | Later komt vanille, ... |
| dior-sauvage-edt | ...droog cederhout met wat amber. | ...droog cederhout. (zie 1a) |
| valentino-voce-viva | Wat blijft is warm en een beetje zoet, van amber, ... | Wat blijft is warm en een beetje zoet, ... |
| moschino-gold-fresh-couture | ...zachte muskus en amber. | ...zachte muskus en sandelhout. |
| jpg-le-male-elixir | Dan komen vanille en amber, en wordt het zwaar en zoet. | Dan komt vanille, en dan wordt het zwaar en zoet. |
| paco-1million-parfum | Daarna komen leer en amber, en dan wordt het zoet en donker. | Daarna komen leer en tonkaboon, en dan wordt het zoet en warm. |
| chloe-eau-de-parfum-intense | Later komen patchouli en amber, ... | Later komt patchouli, ... |
| versace-bright-crystal-absolu | ...later amber en sandelhout, die het warmer maken. | ...later sandelhout, dat het warmer maakt. |
| dolce-gabbana-the-one-for-men-edp | ...door amber en tonkaboon. | ...door tonkaboon. |
| chanel-bleu-parfum | ...met wat amber en nootmuskaat. | ...met wat nootmuskaat. |

### 4b. Losse woorden

| id | veld | zin nu | wat is mis | voorstel |
|---|---|---|---|---|
| carolina-herrera-212 | goed_om_te_weten | Het blijft dicht bij de huid, dus niemand op kantoor heeft er last van. | "Blijft dicht bij de huid" staat in het stemblad als stoplap. | Alleen wie vlak naast haar zit, ruikt het. Op kantoor heeft niemand er last van. |
| guerlain-idylle | zo_ruikt_het | ...op je huid wordt het witte muskus, die naar schone was ruikt. | Woordenlijst: muskus, niet "witte musk". "Wit" voegt niets toe. | ...op je huid wordt het muskus, die naar schone was ruikt. |
| kenzo-flower-by-kenzo | zo_ruikt_het | ...met witte muskus en vanille. | Idem. | ...met muskus en vanille. |
| hermes-h24 | zo_ruikt_het | ambretteolie | Vakwoord; zie voorstel in 1b. | |

### 4c. Patchouli, tonkaboon en vetiver zonder te zeggen wat je ruikt

De woordenlijst zet ze op niveau 2: in een geurverhaal mag het alleen als je zegt wat je ruikt. Patchouli staat 22 keer in zo_ruikt_het en wordt maar 3 keer uitgelegd (aards). Meestal "maakt patchouli het donkerder", en donker kun je niet ruiken. Vetiver: 17 keer, 5 keer met gras of aarde erbij. Tonkaboon: 23 keer, 13 keer met zoet of vanille erbij (dat is goed). Voorbeelden:

| id | nu | voorstel |
|---|---|---|
| ysl-cinema | Later komen patchouli en vanille, en dan wordt het warmer en wat donkerder. | Later komen vanille en patchouli, die wat aards ruikt, en dan wordt het warmer. |
| gucci-guilty-pour-femme | Na een tijdje maakt patchouli het donkerder, en dan is het een stuk minder lief. | Na een tijdje komt patchouli, die wat aards ruikt, en dan is het een stuk minder lief. |
| jpg-scandal | Dan maakt patchouli het donkerder, en je ruikt het in de hele kamer. | Dan komt patchouli, wat aards, en je ruikt het in de hele kamer. |
| vr-flowerbomb-extreme | Later komt patchouli, en dat maakt het nog wat donkerder. | Later komt patchouli, en dat ruikt wat aards. |

---

## 5. Hij of ze tegen het geslacht in de data

Geen fouten. In de damesverhalen is het overal "ze" of "haar", in de herenverhalen "hij" of "zijn". CK One staat nu als unisex en het verhaal is neutraal geschreven. De verwarring zit niet in het geslacht, maar in "hij" voor de geur in herenverhalen (zie 1a).

---

## 6. Klein

| id | veld | wat | voorstel |
|---|---|---|---|
| giorgio-armani-acqua-di-gio-eau-de-parfum, issey-leau-dissey, guerlain-lhomme-ideal-extreme, jpg-le-male-elixir | zo_ruikt_het | "..., en wordt het ...": inversie na "en" met komma. Klopt net, maar is schrijftaal. | "..., en dan wordt het ..." |
| chanel-coco-mademoiselle-edt | zo_ruikt_het | "litchi", terwijl vier andere verhalen "lychee" schrijven. | lychee |
| dolce-gabbana-3-limperatrice / chanel-allure-sport | zo_ruikt_het | "versgeperst" en "vers geperst" door elkaar. | Kies één vorm. |
| calvin-klein-ck-one | goed_om_te_weten | "want hij is licht": nu unisex, dus "hij" voor de geur valt minder op, maar het blijft de enige "hij" in het verhaal. | want het is licht |

---

## Buiten de opdracht: gezien in de data

- Vier namen staan dubbel in `parfums.jsonl`, met dezelfde merk en naam: Burberry *Hero* (burberry-hero en burberry-hero-parfum), Dolce & Gabbana *The One for Men* (EDT en EDP), *K* (EDT en EDP), Gucci *Guilty Pour Homme* (EDT en EDP). In een lijstje zie je dan twee keer dezelfde naam, en bij burberry-hero-parfum zegt goed_om_te_weten "dan de gewone Hero" onder een parfum dat zelf ook Hero heet.
- guerlain-lhomme-ideal-extreme heet in de data "L'Homme Idéal Extreme", het verhaal van guerlain-lhomme-ideal schrijft "Extrême" (zo heet hij echt).
- De opdracht noemde 231 verhalen; het bestand heeft er nu 230 (CK One dames en heren zijn tijdens het lezen samengevoegd).
