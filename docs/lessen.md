# Lessen

Wat we leerden en niet opnieuw willen uitzoeken. Kort, met datum. Iris vult dit aan na elke week.

## 20 december 2026

- **Vanzelf doorgaan in de keuzehulp voelt snel, maar Tom wil het niet.** Bezoekers moeten zelf Volgende kiezen, behalve bij vraag 1. Wie snel wil, krijgt een uitweg ("Laat nu al de uitslag zien"), geen automatische stap. Reviewers stellen het steeds weer voor: niet doen.
- **"Niets verspringt" meet je, niet op het oog.** `tools/audit/rust-check.js` meet per beeld of de kaart, de vraag, het zoekveld en Volgende springen. Meet in paginacoördinaten, anders telt het scrollen van Playwright als sprong. Test ook de lastige toestand (twee keuzes met lange namen), niet alleen de eerste.
- **Op een echte telefoon is er minder ruimte dan 390 x 844.** Met de balken van Safari is het 390 x 664. Kijk daar ook: de band met Volgende neemt onderin veel ruimte in.
- **Wat over iets anders heen valt, vangt tikken op.** Een melding die als paneel over "Weet ik niet" ligt, maakt de enige uitweg onbruikbaar. Zulke panelen krijgen `pointer-events: none`, en foutmeldingen staan gewoon in de tekst.
- **Een frisse reviewer vindt wat de bouwer mist.** De eerste review van de rustige keuzehulp vond drie echte fouten die alle controles misten. Altijd een reviewer die niet meebouwde.
- **Een sfeerfoto bovenaan kost de eerste klik.** Op lijstjes en gidsen vulde de foto het eerste scherm en stond er geen knop. De bril-eis "knop in het eerste scherm" wordt nu gecontroleerd door `scripts/check_paden.py`.
- **Een geur die niet bestaat, schaadt vertrouwen.** Dertien parfums in de data bestonden niet zoals beschreven. Ze zijn weg met doorverwijzing. Nieuwe parfums alleen met een bron.
- **Productfoto's van ICI Paris XL weigeren scripts** (403) zonder gewone userAgent. Dat is geen kapotte foto.
- **Gratis en zonder account trekt; de commissiezin niet.** Eén kleine regel in de footer met een link naar de uitleg is genoeg; bij elke knop leidt het af.
- **De noten heten Topnoten, Middennoten en Basisnoten.** Niet "eerst, daarna, aan het eind" en niet "hartnoten" (besluit Tom). Dat geldt voor de notenblokken, de verhalen, de korte kaartregels en de cadeauteksten. `check_stem.py` meldt hartnoten.
- **Een bezoeker met een vast bedrag wil dat meteen kwijt.** Het budget pas bij vraag 6 kostte de schoonmoeder-koper twaalf tikken. Nu staan budgetknoppen op de uitslag zelf; zonder gekozen budget bovenaan, met budget onder de koopknop (anders valt de knop op 390 x 664 uit beeld).
- **Bezoekers zoeken op smaak, de data denkt in families.** "Zoet" was geen familie, dus La Vie Est Belle en Flowerbomb (Bloemig) vielen buiten "warm". Zoete bloemengeuren tellen nu ook bij Zoet en warm. Denk bij een filter vanuit het woord dat de bezoeker typt.
- **Een link naar een parfum is ook een link weg van de antwoorden.** Wie vanaf een uitslag naar een parfumpagina ging en "verder zoeken" koos, begon opnieuw. Parfumlinks op de uitslag dragen de antwoorden nu mee.
- **ParfumPicker is voor Nederlandse bezoekers.** Geen werk aan België (besluit Tom, 20 december).
- **De prijzen komen alleen vers binnen met de sleutel AWIN_FEED_URL.** Zonder die sleutel bouwt de site met de prijzen uit de repo (nu van 9 december). Kijk bij twijfel naar "bijgewerkt" in data/aanbod.json.
- **Bouwers in een eigen kloon, niet in een worktree.** Een worktree geeft Tom een venster om op te klikken. `git clone` naar een scratchmap en `git fetch <map> <branch>` werkt net zo goed.
