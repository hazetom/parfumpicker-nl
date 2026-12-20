# Marketingskills

**Eerst dit:** onze eigen documenten gaan voor (`docs/vaste-teksten.md`, `docs/stem.md`, `docs/woordenlijst.md`, `docs/marketingbril.md` en Iris' werkwijze). De skills zijn Amerikaans en op SaaS gericht: gebruik de kaders, niet de voorbeelden. De context over ons staat in `.agents/product-marketing.md`; die lezen de skills zelf.

## Wat er staat

18 skills in `.claude/skills/`: ab-testing, ai-seo, analytics, competitors, content-strategy, copy-editing, copywriting, cro, customer-research, marketing-loops, marketing-psychology, offers, product-marketing, programmatic-seo, schema, seo-audit, site-architecture en social.

Ze komen uit github.com/coreyhaines31/marketingskills (MIT, zie `.claude/skills/LICENSE-marketingskills`), commit `90606af73c0848bc7d86e011a2e305c83961e0b3` van 17 december 2026. Alleen `SKILL.md` en `references/*.md` zijn meegenomen, zonder evals en scripts. Weggelaten: references die iets installeren, iets aanroepen met npx of curl, of iets versturen. Er staan daardoor een paar kapotte links in de skills, en ze noemen skills die we niet hebben (bijvoorbeeld pricing, emails, launch). Dat is zo bedoeld.

## Werkregels bij de skills

- Niets versturen, posten of publiceren buiten de site. Niets installeren. Geen accounts of sleutels.
- Alles wat cookies plaatst of persoonsgegevens meet (Facebook Pixel, remarketing, Google Signals): eerst aan Tom vragen. Wij meten met Umami, zonder cookies.
- Geen verzonnen citaten, cijfers of reviews. Geen lokvragen.
- `marketing-loops` beschrijft eigen ritmes en agents die zelf PR's maken. Iris' eigen ritme en werkwijze gaan voor.

Uitgebreider staat dit onder "Werkregels bij de skills" in `.agents/product-marketing.md`.

## Bijwerken

Met de hand: kloon de repo, vergelijk per skill met `git diff 90606af..HEAD -- skills/<naam>`, lees elk nieuw of gewijzigd bestand helemaal, kopieer alleen markdown zonder scripts, installaties of externe aanroepen, en zet hier de nieuwe commit. Nooit `npx skills add`.
