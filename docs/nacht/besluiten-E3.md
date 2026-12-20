# Besluiten E3 en E6: parfumpagina, uitslag, maat en delen

20 december 2026, nacht. Branch `nacht-e3`. Bouwtekening: `docs/plan-indeling.md` (Gedeelde onderdelen, Parfumpagina, Uitslag).

## Wat er staat

**Parfumpagina** (`build_perfume_page()` in build.py, stijl in `src/assets/css/parfum.css`)
- Eerste scherm op de telefoon (375 bij 667): terug naar Voor haar of Voor hem, naam, merk, een rij met de foto (40 procent, hooguit 220 px) en de korte geurregel met de prijs, dan de knop over de hele breedte. Daarna de kenmerken (één rij om opzij te vegen) en het koopblok.
- Desktop: foto links, rechts naam, merk, geurregel, kenmerken en het hele koopblok. Alles in het eerste scherm op 1280 bij 800.
- Koopblok: maten als echte radio's, maattip (aria-live), prijs, knop, "Levertijd 1 tot 2 werkdagen. Gratis verzonden." (uit de feed, `levertijd` en `verzendkosten`), "Prijs van {datum}." en de bestaande zin over de commissie.
- Zo ruikt het, Past bij, Deze geur als cadeau (`als_cadeau` uit `data/cadeau.jsonl`, valt weg als het leeg is), Handig om te weten, Noten.
- Geuren die op {naam} lijken (`#lijkt-op`): het nieuwe parfumkaartje met foto, merk, naam, geurregel, prijs en een knop naar de winkel (clickref `vergelijkbaar`), met "Alle vier nu te bestellen." en de regel over de vergoeding. Labels "Voordeliger" of "Iets frisser" en zo alleen als het klopt (prioriteit 3, klein werk, dus meegenomen).
- Zoek verder vanaf {naam}: een inktblauwe band met de knop "Start de keuzehulp met {naam}" naar `/?voor=hem&geur={id}&stap=3&van=parfum#vak`. Vervangt de kleine link en het slot onderaan.
- Staat ook in: lijstjes en gidsen waarin het parfum staat (prioriteit 3, meegenomen).
- Niet te koop (543 pagina's): in het eerste scherm de zin uit het plan, de knop "Bekijk geuren die erop lijken" en de link naar de keuzehulp. Zonder vergelijkbare geuren wordt de keuzehulp de knop.
- Eén maat: geen keuzerondjes en geen tip. Op de telefoon staan prijs en knop dan alleen bovenaan; in het koopblok blijven levering en de kleine regels over.
- build.py meldt hoeveel parfums te koop zijn zonder geurverhaal (nu nul).
- Koopbalk op de telefoon (`koopbalk.js`): komt pas als je voorbij de knop bovenaan en het koopblok bent, gaat weg als een van die twee in beeld komt of als het toetsenbord open is. Verborgen is hij `inert` en `aria-hidden`.

**Uitslag** (`uitslag.js`)
- Op de telefoon direct onder naam en merk de prijsregel en de knop (clickref `uitslag-1-boven`), de foto hooguit 38 procent van de schermhoogte. Desktop zoals het was.
- Deze geur als cadeau na Waarom deze bij hem past, alleen bij voor haar of hem.
- Koopblok met maattip, levering en daaronder "Wat je doet als het parfum toch niet bevalt" (de gids).
- Andere keuzes: "Naar de winkel" (clickref `uitslag-alt`) naast "Meer over deze geur", met de regel over de vergoeding boven de rij.
- Meer ideeën in deze richting: hooguit twee lijstjes en één gids, met de regel uit het plan.
- Stuur door naast Link kopiëren: het deelmenu van de telefoon als dat er is, anders Via WhatsApp en Per mail. Event `link-gedeeld` met `via`.
- Koopbalk zoals op de parfumpagina.
- Engine en redenen zijn niet aangeraakt.

**Keuzehulp** (`wizard.js`): `&van=` wordt gelezen, meegegeven aan `wizard-gestart` en uit het adres gehaald. Een adres met `van` telt meteen als start.

## Keuzes waar Tom misschien anders over denkt

1. **Welke maat vooraf klaarstaat.** Zoals gevraagd: kost een grotere fles even veel of minder dan een kleinere, dan staat de grootste zo'n fles klaar. Dat gebeurt nu bij 7 parfums, en soms is het een flinke stap boven de kleinste fles: Chloé Intense 150 ml (€ 137,60) in plaats van 30 ml (€ 69,60), Burberry Hero 200 ml (€ 155,20) in plaats van 50 ml (€ 93,60), Eros 200 ml (€ 83,99) in plaats van 30 ml (€ 52,00). Daarom staat er bij de prijs bovenaan ook "De 30 ml kost € 69,60.", zodat de kleinste prijs zichtbaar blijft. In de uitslag nooit boven het budget en nooit kleiner dan wat de engine koos. Wil Tom het voorzichtiger, dan is de makkelijkste regel: alleen een grotere fles klaarzetten als die niet meer kost dan de goedkoopste. Dat is één regel in `maat_voorkeur()` (build.py) en `voorkeur()` (maat.js).
2. **De maattip praat over de gekozen maat.** Kies je de 30 ml van Boss Bottled, dan staat er "De 100 ml kost nu bijna hetzelfde als de 30 ml."; staat de 100 ml klaar, dan "De 100 ml is nu goedkoper dan de 50 ml." Valt er voor de gekozen maat niets te zeggen, dan blijft de opvallendste vergelijking staan. Python en JavaScript geven voor alle 208 parfums en alle maten dezelfde zin (gecontroleerd).
3. **Eigen plekken voor elke knop.** De knop bovenaan op de telefoon heet `parfum-boven` en `uitslag-1-boven`, niet `parfum` en `uitslag-1`. Zo zie je of de knop in het eerste scherm werkt. De koopbalk heeft `koopbalk-parfum` en `koopbalk-uitslag`, zoals het plan zegt.
4. **Het event heet `link-gedeeld`** (zoals de opdracht zei), niet `gedeeld` (het plan).
5. **Stuur door overal waar het deelmenu bestaat**, ook op een laptop met Chrome of Edge. Zonder deelmenu twee links: WhatsApp en mail. De tekst: "Wat vind jij van deze? {naam} van {merk}, gevonden met de keuzehulp van ParfumPicker."
6. **Unisex.** De terugregel wordt "Alle geuren voor haar of hem" met twee links. Zoek verder zegt "Ken je iemand die {naam} draagt? ... die diegene nog niet heeft." en start de keuzehulp bij vraag 1, met de geur al ingevuld.
7. **Op desktop staat Deze geur als cadeau in de uitslag na het koopblok**, niet erboven. Anders zakt de koopknop onder het eerste scherm. Op de telefoon staat het waar het plan zegt; daar staat de knop al bovenaan.
8. **Gratis verzonden** komt uit de feed (`verzendkosten` 0 bij alle 208). Gaat de winkel kosten rekenen, dan staat er vanzelf "Verzendkosten € x.".
9. **Het parfumkaartje** staat nu alleen bij vergelijkbare geuren (`parfum_kaart_html()` in build.py, klassen `pk-*`). Voor haar, Voor hem en lijstjes gebruiken het nog niet; dat is werk van een andere sessie, die deze functie kan hergebruiken. Smal kaartje (onder 180 px, container query): "Naar de winkel".
10. **Kenmerken** komen uit de data: richting uit `familie_hoofd`, sterkte uit `sillage` (zelfde klassen als de engine), seizoen ("Het hele jaar" bij drie of vier), en elk moment als eigen label. `sport` heet "Na het sporten".
11. **Gidsen staan nog onder `/cadeau-inspiratie/`.** `GIDS_PAD` en `gids_href()` in build.py wijzen daarheen; bij de verhuizing naar `/gidsen/` moeten die twee mee.

## Kleine dingen

- `lijstjes.py` geeft nu ook `geslacht`, `familie` en `max_prijs` mee, voor Meer ideeën in de uitslag.
- `verhalen.json` krijgt het veld `c` (als cadeau) erbij.
- Vijf nieuwe iconen in de sprite van build.py (Lucide: vrachtwagen, cadeau, delen, bericht, mail).
- Gevonden en gemaakt: een onzichtbaar label (`.vh`) in een rij die opzij scrolt maakte de pagina op de telefoon breder. De labels staan nu in een element met `position: relative`.
- style.css is niet aangeraakt.
- Niet gedaan: de privacypagina noemt de nieuwe tellingen nog niet (het plan vraagt één zin erbij), de melding bij een oude gedeelde link (`&gezien=`, prioriteit 3), en de nieuwe tekst van de lege uitslag stond er al.

## Bijgesteld door de dirigent

- **Vooraf gekozen maat, strenger.** Een grotere fles staat alleen klaar als hij even veel of minder kost dan de standaardmaat zelf. Bij Chloé Intense stond eerst 150 ml voor 137,60 euro klaar in plaats van 30 ml voor 69,60 euro, omdat de 150 ml goedkoper was dan de 100 ml. Dat voelt voor een cadeaukoper als een duurdere fles die je niet vroeg. De maattip blijft het wel zeggen.
- **Samenvoegen met E1.** Beide sessies maakten een `parfum_kaart_html()`. Die van E1 (Voor haar en Voor hem) houdt de naam; die van E3 heet nu `vergelijk_kaart_html()` en gebruikt ook `kaart_naam()` voor dubbele namen. Twee kaartjes met eigen stijl (`ov-*` en `pk-*`) is een punt om later gelijk te trekken.
