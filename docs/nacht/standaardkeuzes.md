# Standaardkeuzes: wat we kiezen als iemand (bijna) niets invult

20 december 2026 (E7, branch `nacht-voorstellen`). Data: `data/standaardkeuzes.json`. Niet voor op de site: dit is het waarom per keuze.

## Wat de engine nu doet

**Voorheen.** Wie overal "Weet ik niet" kiest, houdt geen criterium over (`maximum` 0). De uitslag toonde dan "Vertel ons nog één ding" met vier tot zes geuren uit `data/top10.json` (`bekend`). Met een strak budget vielen de meeste daarvan af en vulde de engine aan met de bovenste van een ranking waarin alles gelijk stond, dus op alfabet (Azzaro, Burberry, Cacharel). Wie alleen een seizoen of moment invulde, kreeg wel een eerste keuze, maar ook die kwam uit zo'n alfabetische lijst.

**Nu.** Is er geen bekende geur, richting, karakter en sterkte, dan kiest de engine uit een vaste lijst per voor wie en budgetstap:

- Lijst: `haar` bij dames, `hem` bij heren, `mezelf` bij "voor jezelf" zonder voorkeur (wie voor zichzelf dames- of herengeuren kiest, krijgt de lijst van haar of hem).
- Stap: 60, 80, 100 of `geen` (maakt niet uit), via `budgetNaarStap`.
- Eerste keuze: de eerste uit de lijst die te koop is, binnen het budget valt en in de pool zit. Valt er een weg, dan schuift de lijst door; daarna de lijsten van de andere stappen voor dezelfde voor wie. Blijft er niets over, dan het oude gedrag.
- Is er wel een seizoen of moment ingevuld, dan eerst op die punten (de lijstvolgorde beslist bij gelijke stand), en nooit een eerste keuze die buiten het gekozen seizoen valt als het anders kan. Elke lijst heeft voor beide seizoenen minstens één geur die er helemaal bij past.
- Andere keuzes: uit dezelfde lijst, met de gewone labels (Iets frisser, Iets warmer, Voordeliger).
- Uitleg in de uitslag (`standaard.tekst`, in een kader onder de eerste keuze, met een link om één ding te vertellen): "Je liet de vragen open. Daarom kozen we uit geuren die bij heel veel mensen goed vallen: bekende namen, niet te zwaar en niet te zoet." Bij een seizoen of moment: "Je vertelde nog weinig. Daarom kozen we uit geuren die bij heel veel mensen goed vallen, en daaruit wat het best past bij wat je wel vertelde." De redenen bij de geur zeggen per geurfamilie waarom hij breed valt, en bij een cadeau dat het een bekende naam is.

## Hoe gekozen

Bij bijna iedereen goed als cadeau, niet te zwaar, niet te zoet, bekende namen, verschillende richtingen. Bronnen: de cadeau- en blind-buy-draden in `parfumkennis-community` (batch 1, 2, 4, 7) en de expertoordelen in `parfumkennis-youtube`. Bewust niet: La Vie Est Belle, Flowerbomb, Good Girl, 1 Million, Stronger With You en Le Male. Veel gekocht en veel geprezen, maar zoet en sterk, en dat is bij een onbekende smaak het grootste risico (community batch 1: "zware orientals en heavy gourmand zijn het meest riskant"). Chanel (Coco Mademoiselle, Bleu de Chanel: de community-favorieten) stond niet in `data/aanbod.json` van 9 december en kon dus niet; zodra de feed hem levert, is hij een kandidaat voor bovenaan.

## Voor haar

**Tot € 60**
1. Versace Bright Crystal: fris-bloemig met granaatappel, een van de meest gegeven damesgeuren in deze prijsklasse; licht genoeg voor iedereen.
2. Narciso Rodriguez For Her (eau de toilette): zachte muskus, schoon en volwassen; valt zelden verkeerd.
3. Cacharel Noa: in de community "people-friendly" en een van de veiligste blind buys voor vrouwen; licht en poederig.
4. Kenzo Flower by Kenzo: poederige bloem, herkenbare fles, rustig; past ook in de herfst.
5. Marc Jacobs Daisy Eau So Fresh: fruitig en luchtig, "easy and fun to wear" (community); jonger publiek.
6. Elie Saab Le Parfum: warmer bloemig met honing, voor wie iets elegants wil; past ook in de winter.
7. Versace Crystal Noir: de warme tegenhanger van Bright Crystal, voor de koude maanden, zonder zwaar te worden.
8. Nina Ricci Nina: appel en karamel, speels; de zoetste van de lijst, daarom achteraan.

**Tot € 80**
1. Dior Miss Dior Blooming Bouquet: licht bloemig met pioenroos, een cadeauklassieker die bijna niemand afwijst.
2. Dior J'adore (eau de parfum): de bekendste bloemige geur van Dior, rond en vrouwelijk.
3. Dolce & Gabbana Light Blue: de "eeuwige zomerklassieker" (community), fris met groene appel.
4. Narciso Rodriguez For Her (eau de parfum): muskus en roos, de vollere versie; goed in herfst en winter.
5. Lancôme Idôle: schone roos, modern en licht.
6. Giorgio Armani Sì: fruitig met een warme basis, elegant, voor de koude maanden.
7. Marc Jacobs Daisy: het origineel, licht en vrolijk; "veilig lente-essentieel" (community).

**Tot € 100 en maakt niet uit**
1. Dior J'adore (eau de parfum): zie boven.
2. Prada Paradoxe: modern en elegant (community: "voor iets volwassener"), amber met bloemen, niet zoet.
3. Dior Miss Dior (eau de parfum): "breed gecomplimenteerd" (community), roos met patchouli.
4. Narciso Rodriguez For Her (eau de parfum): zie boven.
5. Dolce & Gabbana Light Blue: zie boven.
6. Giorgio Armani Sì: zie boven.
7. Tot € 100 Gucci Bloom (bloemig, "inoffensief" en vaak gecomplimenteerd volgens de community); bij maakt niet uit Guerlain Idylle (roos en lelietje-van-dalen, licht en luxer).

## Voor hem

**Tot € 60**
1. Montblanc Legend: in de community het veiligste budgetcadeau voor mannen; fris, lavendel, hout.
2. Hugo Boss Bottled: de bekendste herenklassieker met appel en kaneel; warm maar niet zwaar.
3. Davidoff Cool Water: fris en zilt, een klassieker die iedereen kent.
4. Paco Rabanne Invictus: fris en sportief, populair bij jongere mannen.
5. Montblanc Explorer: houtig en leerachtig, de herfstkeuze.
6. CK One: unisex, licht citrus; voor wie het fris en eenvoudig wil.

**Tot € 80**
1. Dior Sauvage (eau de toilette): de bestverkochte herengeur, fris en kruidig; experts noemen de brede fanbase "bewijs van kwaliteit" (youtube).
2. Armani Acqua di Giò (eau de toilette): fris en zilt, in de community een van de drie veiligste cadeaus voor mannen. Experts vinden de eau de parfum beter, maar die valt boven € 80.
3. Hermès Terre d'Hermès: houtig met sinaasappel, in de community de nummer 1 voor oudere mannen en voor op kantoor.
4. Hugo Boss Bottled: zie boven.
5. Montblanc Legend: zie boven.
6. Dolce & Gabbana Light Blue Pour Homme: licht en fris voor de zomer.
7. Montblanc Explorer: zie boven.

**Tot € 100**
1. Dior Sauvage (eau de toilette): zie boven.
2. Yves Saint Laurent Y (eau de parfum): fris en houtig, een van de meest gegeven herengeuren van dit moment.
3. Hermès Terre d'Hermès: zie boven.
4. Armani Acqua di Giò (eau de parfum): de betere versie volgens experts.
5. Yves Saint Laurent L'Homme: zacht houtig en kruidig, elegant zonder op te vallen.
6. Dolce & Gabbana The One for Men: warm met tabak, de winterkeuze, niet zoet.
7. Prada Luna Rossa Carbon: fris en schoon, modern.

**Maakt niet uit**: Sauvage, Y, Terre d'Hermès, Prada L'Homme Intense (iris en amber, verfijnd, voor de winter), Acqua di Giò (eau de parfum), The One for Men en Guerlain Vetiver ("clean, crisp", community, voor de klassieke man). Bewust niet de duurste: het gaat om wat breed valt.

## Voor mezelf (zonder voorkeur dames of heren)

Bovenaan steeds CK One: de enige unisexgeur die te koop is, licht en fris, en daardoor voor iedereen. Daarna afwisselend een damesgeur en een herengeur uit de lijsten hierboven, in verschillende richtingen:

- **Tot € 60:** CK One, Bright Crystal, Montblanc Legend, Narciso For Her (eau de toilette), Cool Water, Flower by Kenzo, Boss Bottled.
- **Tot € 80:** CK One, Miss Dior Blooming Bouquet, Acqua di Giò, Light Blue, Terre d'Hermès, Narciso For Her (eau de parfum), Sauvage.
- **Tot € 100 en maakt niet uit:** CK One, J'adore, Y (eau de parfum), Paradoxe, Terre d'Hermès, Narciso For Her (eau de parfum), Acqua di Giò (eau de parfum).

## Onderhoud

- Na een nieuwe feed: `npm test` controleert dat elke lijst 5 tot 8 parfums heeft die te koop zijn, binnen budget vallen en bij voor wie horen, en dat elk seizoen er een heeft. Faalt dat, kies dan een vervanger in dezelfde richting.
- Komt Chanel in de feed (Coco Mademoiselle, Chance Eau Tendre, Bleu de Chanel), overweeg die bovenaan bij 100 en maakt niet uit.

## Gemeten

In de vaste steekproef van `tools/audit/seizoen.js` (4000 zoekopdrachten) komt de lijst 27 keer in actie (0,7 procent). Wie echt overal "Weet ik niet" kiest, ziet nu bij elke combinatie van voor wie en budget een eerste keuze uit deze lijst; voorheen was dat de pagina "Vertel ons nog één ding". Bekeken in de browser op telefoon en desktop: het uitlegkader staat onder "Zo ruikt hij", zonder overloop of fouten in de console.
