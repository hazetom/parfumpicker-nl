# Live zetten: de stappen

De techniek staat klaar. Dit zijn de dingen die alleen jij kunt doen, in deze volgorde. De site staat pas op het internet als `main` gepusht is; dat doe je pas na akkoord.

## 1. Domein aan GitHub Pages koppelen

GitHub Pages met Actions negeert een `CNAME`-bestand in de site. Het domein wordt daarom in de instellingen van de repo gezet, niet in de code.

1. Ga in GitHub naar de repo, dan Settings > Pages.
2. Bij "Source" staat "GitHub Actions".
3. Vul bij "Custom domain" `parfumpicker.nl` in en klik op Save.
4. Zet "Enforce HTTPS" aan zodra dat kan. Het vinkje wordt pas klikbaar nadat de DNS-regels hieronder werken en GitHub het certificaat heeft gemaakt. Dat kan een uur duren.

## 2. DNS-regels bij je domeinregistrar

Zet deze regels voor `parfumpicker.nl`. Bestaande MX- en mailregels laat je staan.

| Soort | Naam | Waarde |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | hazetom.github.io |

Staan er al andere A-, AAAA- of CNAME-regels voor `@` of `www` (bijvoorbeeld van een parkeerpagina), haal die dan weg. Het duurt meestal een paar minuten tot een paar uur voordat de nieuwe regels overal gelden.

## 3. Google Search Console

1. Ga naar search.google.com/search-console en kies "Domein" (niet "URL-voorvoegsel").
2. Vul `parfumpicker.nl` in. Google geeft een TXT-regel.
3. Zet die TXT-regel bij je DNS (naam `@`, naast de andere regels) en klik op Verifiëren.
4. Dien daarna `https://parfumpicker.nl/sitemap.xml` in bij "Sitemaps".

## 4. Bezoekersteller (Umami)

1. Maak een gratis account op cloud.umami.is (Hobby-plan) en voeg een website toe met domein `parfumpicker.nl`.
2. Kopieer het website-ID.
3. Zet het in `data/teller.json` bij `website_id`. Laat de rest staan. Zolang dit veld leeg is, komt er niets op de pagina's en zegt de privacypagina dat we niet tellen.
4. Bouw opnieuw (`python build.py`) of laat de workflow het doen. De privacypagina past zichzelf aan.

Er worden drie dingen geteld: paginabezoeken, een getoonde uitslag (alleen "voor wie" en budget) en klikken op koopknoppen (met de plek: eerste keuze of parfumpagina).

## 5. Wekelijkse verse prijzen (AWIN)

De workflow draait elke maandag om 05:00 UTC en kan ook met de hand gestart worden (Actions > "Build en deploy naar GitHub Pages" > Run workflow).

1. Haal in AWIN de feed-URL van ICI Paris XL op (CSV, gzip).
2. Ga in GitHub naar Settings > Secrets and variables > Actions > New repository secret.
3. Naam: `AWIN_FEED_URL`. Waarde: de feed-URL.

Zonder dit secret gebruikt de workflow gewoon `data/aanbod.json` uit de repo. Met secret wordt de feed gedownload en bijgewerkt, met de datum van die dag; die datum staat op de site bij de prijzen. Komen er daarna minder dan 150 parfums te koop uit, of mislukt de update, dan wordt het oude bestand teruggezet en wordt de site toch gebouwd (met een waarschuwing in het logboek). De workflow commit niets terug naar de repo.

## 6. Daarna

- Open `https://parfumpicker.nl`, doe één zoekopdracht en kijk of de uitslag laadt.
- Korte controle van het live adres: `node tools/audit/livecheck.js https://parfumpicker.nl`.
- Deel een link in WhatsApp of op een sociaal netwerk om te zien of de deelafbeelding verschijnt.
