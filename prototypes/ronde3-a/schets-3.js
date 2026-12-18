// Schets 3: de fles die meedenkt. Alleen het startvak van schets-3.html; komt na site.js.
// Vraag 1 en 2 werken in het vak. Elk antwoord giet een laag in de fles en maakt de zin langer.
(() => {
  const vak = document.querySelector('.vak-start.s3');
  if (!vak) return;
  const $ = (s, el = vak) => el.querySelector(s);
  const $$ = (s, el = vak) => [...el.querySelectorAll(s)];
  const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  const blad = $('.s3-blad'), intro = $('.s3-intro'), v1 = $('.s3-v1'), v2 = $('.s3-v2');
  const fles = $('.s3-fles'), lagen = $('.s3-lagen'), etiket = $('.s3-etiket-tekst');
  const zin = $('.s3-zin'), nog = $('.s3-nog'), nr = $('.s3-nr'), stappen = $$('.s3-stappen li');
  const zoek = $('#s3-zoek'), lijst = $('#s3-namen');
  const tip = $('.s3-tip'), sug = $('.s3-suggestie'), richting = $('#s3-richting'), weet = $('.s3-weet-knop');
  const chips = $$('.s3-chip'), volgende = $('.s3-volgende'), hint = $('.s3-hint');

  const FOTO = {
    dhi: 'https://www.iciparisxl.nl/medias/prd-front-369352-954x1192.jpg?context=bWFzdGVyfHByZC1pbWFnZXN8OTUzMDd8aW1hZ2UvanBlZ3xhRFZpTDJnNU15OHhNVFV3TXpjMU5URXpNamsxT0M5d2NtUXRabkp2Ym5RdE16WTVNelV5WHprMU5IZ3hNVGt5TG1wd1p3fDM2NDNiODZiM2EwZTczMTg2Yzc2MjNlNTI5NWE4OTEwZDFmNDNiOTEzYjVhYzVlMzg0YTU0OThiYTVmOGEwM2U',
    opium: 'https://www.iciparisxl.nl/medias/prd-front-703098-954x1192.jpg?context=bWFzdGVyfHByZC1pbWFnZXN8MzgwMTEwfGltYWdlL2pwZWd8YURNM0wyZzFaaTh4TWpFME16RTNNemMyTXpFd01pOXdjbVF0Wm5KdmJuUXROekF6TURrNFh6azFOSGd4TVRreUxtcHdad3wwYjViMmI5ZDJiYmRiMTYxYTFlY2RhZDk5OWNiYmQxYWMzMzI5ZmNkZGY5Nzg1ZDIzMDcxMDY1YjkxNTM0MjI0',
    ckone: 'https://www.iciparisxl.nl/medias/prd-front-13801-954x1192.jpg?context=bWFzdGVyfHByZC1pbWFnZXN8NjAwMTl8aW1hZ2UvanBlZ3xhRE0wTDJoak5DOHhNVFl4TWpZMk1qYzFPVFExTkM5d2NtUXRabkp2Ym5RdE1UTTRNREZmT1RVMGVERXhPVEl1YW5CbnwxZGYyMTQzN2NjZWRkNWU1YjM3YzkwNGMwNzk2ZDI1MzQ2NDBiMDNmMjBiODZkZTc4ZTNhM2VhYWZjNzRhM2Zl',
  };

  // Per antwoord op vraag 1: de kleur van het lint (en dus van de eerste laag), de woorden en een voorbeeld voor vraag 2.
  const VOOR = {
    haar: { kleur: 'bloemig', zin: 'Voor haar.', etiket: 'voor haar', kort: 'Voor haar', vraag: 'Draagt zij een parfum dat je kent?', wie: 'Zij draagt',
      tip: { naam: 'Black Opium', toon: 'Black Opium van Yves Saint Laurent', familie: 'amber', regel: 'Yves Saint Laurent, met koffie, jasmijn en vanille', foto: FOTO.opium } },
    hem: { kleur: 'fris', zin: 'Voor hem.', etiket: 'voor hem', kort: 'Voor hem', vraag: 'Draagt hij een parfum dat je kent?', wie: 'Hij draagt',
      tip: { naam: 'Dior Homme Intense', toon: 'Dior Homme Intense', familie: 'hout', regel: 'Dior, met lavendel, iris en amber', foto: FOTO.dhi } },
    mezelf: { kleur: 'amber', zin: 'Voor jezelf.', etiket: 'voor jou', kort: 'Voor jezelf', vraag: 'Welk parfum draag je nu?', wie: 'Je draagt nu',
      tip: { naam: 'CK One', toon: 'CK One van Calvin Klein', familie: 'fris', regel: 'Calvin Klein, met bergamot, citroen en muskus', foto: FOTO.ckone } },
  };
  const RICHTING = { fris: 'Liefst iets fris.', bloemig: 'Liefst iets bloemigs.', amber: 'Liefst iets warms.', hout: 'Liefst iets houtigs.' };
  const NOG = ['', 'Nog vijf vragen, dan zie je welk parfum wij zouden nemen.', 'Nog vier vragen, dan zie je welk parfum wij zouden nemen.'];
  const BELOFTE = 'Hier verschijnt het parfum dat wij zouden nemen, met de reden erbij.';

  // Alle 752 parfums uit data/parfums.jsonl: naam zoals we hem tonen, en de geurfamilie (f, b, a, h).
  const NAMEN = "Sauvage van Dior|f~Sauvage Elixir van Dior|a~Bleu de Chanel|h~Bleu de Chanel Parfum|h~Allure Homme Sport van Chanel|f~Égoïste van Chanel|h~Allure Homme Édition Blanche van Chanel|f~Antaeus van Chanel|h~Eros van Versace|f~Eros Parfum van Versace|a~Pour Homme Dylan Blue van Versace|f~Man Eau Fraîche van Versace|f~1 Million van Paco Rabanne|a~Invictus van Paco Rabanne|f~Phantom van Paco Rabanne|f~Pour Homme van Paco Rabanne|h~Acqua di Giò van Giorgio Armani|f~Acqua di Giò Profumo van Giorgio Armani|a~Acqua di Giò Absolu van Giorgio Armani|h~Code van Giorgio Armani|a~Code Absolu van Giorgio Armani|a~Stronger With You van Giorgio Armani|a~Boss Bottled van Hugo Boss|a~Boss Bottled Elixir van Hugo Boss|a~Boss Bottled Night van Hugo Boss|h~The Scent van Hugo Boss|a~The Scent Elixir van Hugo Boss|a~La Nuit de L'Homme van Yves Saint Laurent|a~Y Eau de Parfum van Yves Saint Laurent|h~Y Le Parfum van Yves Saint Laurent|h~Kouros van Yves Saint Laurent|a~Le Male van Jean Paul Gaultier|a~Le Male Elixir van Jean Paul Gaultier|a~Ultra Male van Jean Paul Gaultier|a~Le Beau van Jean Paul Gaultier|h~Eternity for Men van Calvin Klein|f~Euphoria Men van Calvin Klein|h~Legend van Montblanc|h~Legend Night van Montblanc|a~Explorer van Montblanc|h~Wanted van Azzaro|f~Chrome van Azzaro|f~Hero van Burberry|h~Brit for Men van Burberry|a~212 VIP Men van Carolina Herrera|a~Bad Boy van Carolina Herrera|a~Luna Rossa Carbon van Prada|f~Luna Rossa Ocean van Prada|f~L'Eau d'Issey Pour Homme|f~Habit Rouge van Guerlain|a~L'Homme Idéal van Guerlain|a~Vetiver van Guerlain|h~L.12.12 Blanc van Lacoste|f~Essential van Lacoste|f~Polo Blue van Ralph Lauren|f~Polo Red van Ralph Lauren|a~Polo Red Intense van Ralph Lauren|a~Homme van Joop!|a~Light Blue Pour Homme van Dolce & Gabbana|f~The One for Men van Dolce & Gabbana|a~Guilty Pour Homme van Gucci|a~Uomo Born in Roma van Valentino|a~Wood van Dsquared2|h~Cool Water van Davidoff|f~Champion van Davidoff|f~Voyage van Nautica|f~Man in Black van Bvlgari|a~Aqva Pour Homme van Bvlgari|f~A*Men van Thierry Mugler|a~Noir van Tom Ford|a~Oud Wood van Tom Ford|h~Tobacco Vanille van Tom Ford|a~Aventus van Creed|f~Green Irish Tweed van Creed|f~Silver Mountain Water van Creed|f~Layton van Parfums de Marly|a~Herod van Parfums de Marly|a~Grand Soir van Maison Francis Kurkdjian|a~Interlude Man van Amouage|a~Reflection Man van Amouage|f~Naxos van Xerjoff|a~Hacivat van Nishane|f~Oud for Greatness van Initio Parfums|h~Black Aoud van Montale|h~Only the Brave van Diesel|f~Spirit of the Brave van Diesel|a~Terre d'Hermès|h~H24 van Hermès|h~Gentleman van Givenchy|a~Pi van Givenchy|a~Homme van Kenzo|h~Solo Loewe|f~Hawas For Him van Rasasi|f~Club de Nuit Intense Man van Armaf|f~Team Force van Adidas|f~Vibrant Leather van Zara|h~To Be van Police|a~Stronger With You Intensely van Emporio Armani|a~L'Homme van Yves Saint Laurent|h~Dreamer van Versace|a~Allure Homme van Chanel|f~Allure Homme Sport Eau Extrême van Chanel|f~Allure Homme Sport Cologne van Chanel|f~Platinum Égoïste van Chanel|h~Pour Monsieur van Chanel|f~Eau Sauvage van Dior|f~Fahrenheit van Dior|h~Dior Homme|h~Dior Homme Intense|h~Dior Homme Cologne|f~Sauvage Parfum van Dior|a~Dior Homme Sport|f~Y Eau de Toilette van Yves Saint Laurent|f~La Nuit de L'Homme Bleu Électrique van Yves Saint Laurent|f~MYSLF van Yves Saint Laurent|f~Y Eau de Parfum Intense van Yves Saint Laurent|h~L'Homme Ultime van Yves Saint Laurent|a~La Nuit de L'Homme L'Intense van Yves Saint Laurent|h~M7 van Yves Saint Laurent|h~Rive Gauche Pour Homme van Yves Saint Laurent|f~Acqua di Giò Essenza van Giorgio Armani|a~Acqua di Giò Profondo van Giorgio Armani|f~Code Profumo van Giorgio Armani|h~Diamonds for Men van Emporio Armani|f~Stronger With You Absolutely van Emporio Armani|a~Pour Homme van Emporio Armani|f~Stronger With You Only van Emporio Armani|h~Code Sport van Giorgio Armani|f~Pour Homme van Versace|f~Eros Flame van Versace|a~Man van Versace|h~Pour Homme Signature van Versace|a~Blue Jeans van Versace|f~Pour Homme Oud Noir van Versace|h~Hugo Man|f~Boss Orange Man van Hugo Boss|f~Boss In Motion van Hugo Boss|a~Boss Bottled Unlimited van Hugo Boss|f~Boss Bottled Tonic van Hugo Boss|f~Boss Bottled Infinite van Hugo Boss|f~Black XS van Paco Rabanne|a~Pure XS van Paco Rabanne|a~Invictus Victory van Paco Rabanne|f~1 Million Parfum van Paco Rabanne|a~XS van Paco Rabanne|a~Invictus Aqua van Paco Rabanne|f~Obsession for Men van Calvin Klein|a~Eternity for Men Intense van Calvin Klein|a~One van Calvin Klein|f~Man van Calvin Klein|h~Free van Calvin Klein|f~In2U for Him van Calvin Klein|f~212 Men van Carolina Herrera|f~212 Sexy Men van Carolina Herrera|a~Bad Boy Extreme van Carolina Herrera|a~CH Men van Carolina Herrera|h~Herrera for Men van Carolina Herrera|a~No 5 Eau de Parfum van Chanel|b~No 5 Eau de Toilette van Chanel|b~No 5 Parfum van Chanel|b~No 5 L'Eau van Chanel|b~Coco Mademoiselle Eau de Parfum van Chanel|a~Coco Mademoiselle Eau de Toilette van Chanel|a~Coco van Chanel|a~Coco Noir van Chanel|a~Chance Eau de Parfum van Chanel|b~Chance Eau Fraîche van Chanel|f~Chance Eau Tendre van Chanel|b~Chance Eau Vive van Chanel|f~Gabrielle Chanel|b~No 19 van Chanel|b~Allure Eau de Parfum van Chanel|b~Allure Sensuelle van Chanel|a~Cristalle van Chanel|f~J'adore Eau de Parfum van Dior|b~J'adore Eau de Toilette van Dior|b~J'adore L'Or van Dior|b~Miss Dior|b~Miss Dior Blooming Bouquet|b~Miss Dior Absolutely Blooming|b~Miss Dior Chérie|b~Poison van Dior|a~Hypnotic Poison van Dior|a~Pure Poison van Dior|b~Midnight Poison van Dior|a~Dior Addict|b~Diorissimo|b~Diorella|f~Dolce Vita van Dior|b~Black Opium van Yves Saint Laurent|a~Black Opium Nuit Blanche van Yves Saint Laurent|a~Black Opium Neon van Yves Saint Laurent|a~Libre Eau de Parfum van Yves Saint Laurent|b~Libre Intense van Yves Saint Laurent|b~Mon Paris Eau de Parfum van Yves Saint Laurent|b~Mon Paris Intensément van Yves Saint Laurent|b~Opium van Yves Saint Laurent|a~Paris van Yves Saint Laurent|b~Cinéma van Yves Saint Laurent|b~Parisienne van Yves Saint Laurent|b~Elle van Yves Saint Laurent|b~Yvresse van Yves Saint Laurent|f~Chloé|b~Nomade van Chloé|h~Love Story van Chloé|b~Roses de Chloé|b~L'Eau de Parfum Intense van Chloé|b~Boucheron pour Femme|b~Jaïpur Bracelet van Boucheron|a~Place Vendôme van Boucheron|b~Trouble van Boucheron|b~First van Van Cleef & Arpels|b~Van Cleef|b~Féerie van Van Cleef & Arpels|a~Casmir van Chopard|a~Wish van Chopard|b~Happy Spirit van Chopard|b~Enchanted van Chopard|b~Anaïs Anaïs van Cacharel|b~LouLou van Cacharel|a~Noa van Cacharel|f~Eden van Cacharel|b~Amor Amor van Cacharel|b~Couture van Azzaro|b~Wanted Girl van Azzaro|a~Pour Elle van Azzaro|b~Toy 2 van Moschino|b~Fresh Couture van Moschino|f~Cheap and Chic van Moschino|b~Funny! van Moschino|f~Couture! van Moschino|b~Gold Fresh Couture van Moschino|a~Juicy Couture|b~Viva La Juicy|a~Viva La Juicy Noir|a~Viva La Juicy Gold Couture|a~Couture Couture van Juicy Couture|b~Si van Giorgio Armani|h~Si Intense van Giorgio Armani|h~Si Passione van Giorgio Armani|b~Si Passione Intense van Giorgio Armani|b~Acqua di Gioia van Giorgio Armani|f~Code Femme van Giorgio Armani|b~My Way van Giorgio Armani|b~My Way Intense van Giorgio Armani|b~Diamonds van Emporio Armani|b~Because It's You van Emporio Armani|b~In Love With You van Emporio Armani|b~Bloom van Gucci|b~Bloom Nettare di Fiori van Gucci|b~Bloom Acqua di Fiori van Gucci|b~Flora by Gucci|b~Flora Gorgeous Gardenia van Gucci|b~Flora Gorgeous Magnolia van Gucci|b~Guilty Pour Femme van Gucci|b~Guilty Absolute Pour Femme van Gucci|h~Bamboo van Gucci|b~Candy van Prada|a~Candy Night van Prada|a~Candy Florale van Prada|b~Paradoxe van Prada|a~Paradoxe Intense van Prada|a~La Femme van Prada|b~Infusion d'Iris van Prada|h~Prada|a~Donna van Valentino|b~Donna Born In Roma van Valentino|b~Born In Roma Yellow Dream van Valentino|b~Voce Viva van Valentino|b~Voce Viva Intensa van Valentino|a~Bright Crystal van Versace|f~Bright Crystal Absolu van Versace|a~Eros Pour Femme van Versace|b~Eros Pour Femme Intense van Versace|b~Crystal Noir van Versace|b~Yellow Diamond van Versace|f~Dylan Blue Pour Femme van Versace|f~Trésor van Lancôme|b~La Vie Est Belle van Lancôme|b~Poême van Lancôme|b~Hypnôse van Lancôme|b~Miracle van Lancôme|f~Idôle van Lancôme|b~Ô de Lancôme|f~Shalimar van Guerlain|a~Mitsouko van Guerlain|h~Samsara van Guerlain|h~Mon Guerlain|a~L'Instant de Guerlain|b~La Petite Robe Noire van Guerlain|b~Insolence van Guerlain|b~Idylle van Guerlain|b~Calèche van Hermès|b~24 Faubourg van Hermès|b~Amazone van Hermès|f~Eau des Merveilles van Hermès|h~Twilly d'Hermès|b~Rouge Hermès|a~Elixir des Merveilles van Hermès|a~L'Air du Temps van Nina Ricci|b~Nina|b~Ricci Ricci van Nina Ricci|b~Premier Jour van Nina Ricci|b~Luna van Nina Ricci|f~L'Extase van Nina Ricci|b~Femme van Rochas|b~Eau de Rochas|f~Mystère van Rochas|b~Byzance van Rochas|b~Tocade van Rochas|a~Madame Rochas|b~Deci Delà van Nina Ricci|f~CK One van Calvin Klein|f~Eternity van Calvin Klein|b~Obsession van Calvin Klein|a~Euphoria van Calvin Klein|b~Escape van Calvin Klein|f~Euphoria Blossom van Calvin Klein|b~Contradiction van Calvin Klein|b~Boss Femme van Hugo Boss|b~Boss Orange for Women van Hugo Boss|f~Boss Jour Pour Femme van Hugo Boss|b~Boss Nuit Pour Femme van Hugo Boss|a~Boss Ma Vie Pour Femme van Hugo Boss|b~Boss The Scent For Her van Hugo Boss|a~Cool Water Woman van Davidoff|f~Lacoste Pour Femme|b~Touch of Pink van Lacoste|b~Eau de Lacoste L.12.12 Pour Elle Elegant|b~Eau de Lacoste L.12.12 Pour Elle Sparkling|f~Eau de Lacoste L.12.12 Pour Elle Natural|f~Romance van Ralph Lauren|b~Ralph|f~Notorious van Ralph Lauren|a~Safari van Ralph Lauren|b~Lauren van Ralph Lauren|b~Ralph Lauren Woman|b~Big Pony Woman 2 Pink van Ralph Lauren|f~Good Girl van Carolina Herrera|a~CH van Carolina Herrera|a~212 van Carolina Herrera|f~212 VIP van Carolina Herrera|b~212 Sexy van Carolina Herrera|a~Carolina Herrera|b~Good Girl Légère van Carolina Herrera|b~Olympea van Paco Rabanne|a~Lady Million van Paco Rabanne|b~Pure XS For Her van Paco Rabanne|a~Black XS for Her van Paco Rabanne|a~Olympea Intense van Paco Rabanne|a~Lady Million Lucky van Paco Rabanne|b~Calandre van Paco Rabanne|b~Her van Burberry|b~My Burberry|b~My Burberry Blush|b~Brit for Her van Burberry|a~Weekend for Women van Burberry|f~Body van Burberry|b~Touch for Women van Burberry|b~Omnia van Bvlgari|a~Omnia Crystalline van Bvlgari|f~Omnia Amethyste van Bvlgari|f~Omnia Coral van Bvlgari|b~Jasmin Noir van Bvlgari|b~Bvlgari pour Femme|b~Goldea van Bvlgari|b~L'Interdit van Givenchy|b~L'Interdit Eau de Parfum Intense van Givenchy|b~Very Irresistible van Givenchy|b~Dahlia Noir van Givenchy|b~Live Irrésistible van Givenchy|b~Ange ou Démon van Givenchy|b~Organza van Givenchy|b~Light Blue van Dolce & Gabbana|f~Light Blue Eau Intense van Dolce & Gabbana|f~The One van Dolce & Gabbana|a~The Only One van Dolce & Gabbana|a~Dolce|b~3 L'Imperatrice van Dolce & Gabbana|f~Le Parfum van Elie Saab|b~Le Parfum Intense van Elie Saab|b~Le Parfum Rose Couture van Elie Saab|b~Girl of Now van Elie Saab|b~Girl of Now Forever van Elie Saab|b~For Her van Narciso Rodriguez|b~For Her Eau de Toilette van Narciso Rodriguez|b~For Her Musc Noir van Narciso Rodriguez|a~Narciso|a~Narciso Poudrée|a~Lady Emblem van Montblanc|b~Signature van Montblanc|b~Individuelle van Montblanc|f~Classique van Jean Paul Gaultier|b~Classique Eau de Parfum van Jean Paul Gaultier|b~Scandal van Jean Paul Gaultier|a~Scandal Absolu van Jean Paul Gaultier|a~Scandal By Night van Jean Paul Gaultier|a~Divine van Jean Paul Gaultier|b~Flowerbomb van Viktor & Rolf|b~Flowerbomb Extreme van Viktor & Rolf|b~Flowerbomb Nectar van Viktor & Rolf|a~Bonbon van Viktor & Rolf|a~Bonbon Eau de Parfum Intense van Viktor & Rolf|a~Good Fortune van Viktor & Rolf|b~Daisy van Marc Jacobs|b~Daisy Eau So Fresh van Marc Jacobs|f~Daisy Dream van Marc Jacobs|b~Perfect van Marc Jacobs|b~Perfect Intense van Marc Jacobs|b~Decadence van Marc Jacobs|a~Angel van Thierry Mugler|a~Alien van Thierry Mugler|h~Alien Goddess van Thierry Mugler|b~Womanity van Thierry Mugler|f~Aura van Thierry Mugler|b~Angel Nova van Thierry Mugler|a~Flower by Kenzo|b~Flower by Kenzo L'Absolue|b~Jungle L'Elephant van Kenzo|a~Kenzo World|b~Kenzo Amour|b~L'Eau par Kenzo pour Femme|f~L'Eau d'Issey|f~L'Eau d'Issey Florale|b~L'Eau d'Issey Pure|f~A Scent van Issey Miyake|f~A Scent Florale van Issey Miyake|b~Peony & Blush Suede Cologne van Jo Malone|b~English Pear & Freesia Cologne van Jo Malone|f~Red Roses Cologne van Jo Malone|b~Blackberry & Bay Cologne van Jo Malone|f~Nectarine Blossom & Honey Cologne van Jo Malone|b~Do Son van Diptyque|b~Eau Rose van Diptyque|b~L'Ombre dans l'Eau van Diptyque|b~Philosykos van Diptyque|h~Volutes van Diptyque|a~Gypsy Water van Byredo|h~Bal d'Afrique van Byredo|h~Mojave Ghost van Byredo|b~Rose of No Man's Land van Byredo|b~Blanche van Byredo|b~Santal 33 van Le Labo|h~Rose 31 van Le Labo|h~Thé Noir 29 van Le Labo|a~Baie Rose 26 van Le Labo|f~Another 13 van Le Labo|a~Replica Flower Market van Maison Margiela|b~Replica Beach Walk van Maison Margiela|f~Replica Lazy Sunday Morning van Maison Margiela|b~Replica By the Fireplace van Maison Margiela|h~Replica Jazz Club van Maison Margiela|h~Black Orchid van Tom Ford|a~Velvet Orchid van Tom Ford|b~Café Rose van Tom Ford|a~Soleil Blanc van Tom Ford|b~Jasmin Rouge van Tom Ford|b~Lost Cherry van Tom Ford|a~Interlude Woman van Amouage|a~Jubilation 25 Woman van Amouage|a~Gold Woman van Amouage|b~Lilac Love van Amouage|b~Reflection Woman van Amouage|b~Vanilla | 28 van Kayali|a~Yum | Pistachio Gelato 29 van Kayali|a~Yum | Pomegranate Vanilla 28 van Kayali|a~Fleur de Cactus | Rose 33 van Kayali|b~Citrus Vanille | 33 van Kayali|f~Utopia | Vanilla Yuzu 21 van Kayali|f~Cloud van Ariana Grande|b~Cloud Pink van Ariana Grande|b~Thank U, Next van Ariana Grande|b~Sweet Like Candy van Ariana Grande|b~Ari van Ariana Grande|b~R.E.M. van Ariana Grande|b~God Is A Woman van Ariana Grande|b~Mod Vanilla van Ariana Grande|a~Cloud Intense van Ariana Grande|b~Bombshell van Victoria's Secret|b~Tease van Victoria's Secret|a~Bombshell Seduction van Victoria's Secret|b~Tease Rebel van Victoria's Secret|a~Love Spell van Victoria's Secret|b~Pure Seduction van Victoria's Secret|b~Wicked van Victoria's Secret|a~Bombshell Magic van Victoria's Secret|b~Very Sexy van Victoria's Secret|b~Cheirosa '62 van Sol de Janeiro|b~Cheirosa '40 van Sol de Janeiro|b~Cheirosa '68 van Sol de Janeiro|a~Cheirosa '71 van Sol de Janeiro|f~Cheirosa '59 van Sol de Janeiro|b~Hawas for Her van Rasasi|b~Hawas Gold for Her van Rasasi|b~La Yuqawam for Her van Rasasi|a~Rare Gold van Rasasi|b~Illusion for Her van Rasasi|a~Al Reef Rose van Rasasi|b~Club de Nuit Woman Intense van Armaf|h~Tres Nuit Femme van Armaf|f~Ladies Night Gold van Armaf|b~Ladies Night Ruby van Armaf|b~Ladies Night Silver van Armaf|f~Odyssey Mademoiselle van Armaf|b~Women's Only van Armaf|b~Niche Rose Amor van Armaf|b~Yara van Lattafa|b~Yara Candy van Lattafa|b~Yara Moi van Lattafa|b~Fakhar Women van Lattafa|b~Fakhar Rose van Lattafa|b~Eclaire van Lattafa|b~Ana Abiyedh van Lattafa|b~Ana Abiyedh Sapphire van Lattafa|b~Hayaati Gold Edition van Lattafa|b~Velvet Musk van Lattafa|b~Sahara van Ajmal|a~Wisal Dhahab for Her van Ajmal|b~Evoke for Her van Ajmal|b~Purple Rose van Ajmal|b~Sunshine van Ajmal|f~Aurum van Ajmal|a~9pm for Her van Afnan|a~Supremacy in White van Afnan|f~Supremacy Pink van Afnan|b~Highness Purple van Afnan|b~Highness Silver van Afnan|f~Sauvage Eau de Parfum van Dior|a~Eau Sauvage Parfum van Dior|f~Eau Sauvage Cologne van Dior|f~Dior Homme Parfum|h~Higher van Dior|f~Higher Energy van Dior|f~Eau Sauvage Extrême van Dior|f~Bleu de Chanel Eau de Parfum|h~Pour Monsieur Concentrée van Chanel|a~Allure Homme Sport Superleggera van Chanel|h~Armani Eau Pour Homme van Giorgio Armani|f~Armani Mania van Giorgio Armani|h~Code Colonia van Giorgio Armani|f~Acqua di Giò Parfum van Giorgio Armani|f~Code Eau de Parfum van Giorgio Armani|a~Acqua di Giò Eau de Parfum van Giorgio Armani|f~Emporio Armani He|h~Stronger With You Freeze van Emporio Armani|f~Stronger With You Tobacco van Emporio Armani|a~Stronger With You Parfum van Emporio Armani|a~Diamonds Black Carat for Him van Emporio Armani|h~L'Homme Le Parfum van Yves Saint Laurent|h~L'Homme Eau de Parfum van Yves Saint Laurent|h~L'Homme Cologne Bleue van Yves Saint Laurent|f~L'Homme Sport van Yves Saint Laurent|f~La Nuit de L'Homme Le Parfum van Yves Saint Laurent|a~La Nuit de L'Homme Eau de Parfum van Yves Saint Laurent|h~Body Kouros van Yves Saint Laurent|a~Kouros Silver van Yves Saint Laurent|f~Opium Pour Homme van Yves Saint Laurent|a~MYSLF Le Parfum van Yves Saint Laurent|b~Kouros Eau de Toilette Tonique van Yves Saint Laurent|h~K van Dolce & Gabbana|f~Pour Homme van Dolce & Gabbana|f~Pour Homme Intenso van Dolce & Gabbana|h~Guilty Absolute Pour Homme van Gucci|h~Guilty Black Pour Homme van Gucci|f~Made to Measure van Gucci|a~Luna Rossa van Prada|f~Luna Rossa Sport van Prada|f~Luna Rossa Black van Prada|a~L'Homme van Prada|f~L'Homme Intense van Prada|h~Amber Pour Homme van Prada|a~Weekend for Men van Burberry|f~Touch for Men van Burberry|h~Mr. Burberry|f~Brit Rhythm for Men van Burberry|h~Aqva Pour Homme Marine van Bvlgari|f~Aqva Pour Homme Atlantiqve van Bvlgari|f~Man Wood Essence van Bvlgari|h~Man Extreme van Bvlgari|h~Man Glacial Essence van Bvlgari|h~Uomo van Valentino|a~Uomo Intense van Valentino|a~Uomo Noir Absolu van Valentino|h~Gentleman Intense van Givenchy|f~Gentleman Boisée van Givenchy|h~Blue Label van Givenchy|f~Pi Neo van Givenchy|a~The Scent Absolute van Hugo Boss|a~The Scent Le Parfum van Hugo Boss|a~Boss Bottled Parfum van Hugo Boss|h~Hugo Extreme|f~Eternity Aqua for Men van Calvin Klein|f~Eternity Air for Men van Calvin Klein|f~Obsession Night for Men van Calvin Klein|h~Encounter for Him van Calvin Klein|f~L.12.12 Bleu van Lacoste|f~L.12.12 Rouge van Lacoste|f~L.12.12 Noir van Lacoste|h~Match Point van Lacoste|h~Cool Water Deep van Davidoff|f~Cool Water Intense van Davidoff|h~Champion Energy van Davidoff|f~Adventure van Davidoff|h~Wanted by Night van Azzaro|a~The Most Wanted van Azzaro|a~The Most Wanted Parfum van Azzaro|a~Chrome Legend van Azzaro|f~Homme Wild van Joop!|h~Homme Sport van Joop!|f~Homme Le Parfum van Joop!|a~Legend Intense van Montblanc|h~Legend Spirit van Montblanc|f~Explorer Ultra Blue van Montblanc|h~Starwalker van Montblanc|h~Polo van Ralph Lauren|h~Polo Blue Parfum van Ralph Lauren|f~Polo Red Extreme van Ralph Lauren|h~Polo Black van Ralph Lauren|h~Bad van Diesel|h~Bad Intense van Diesel|a~Only the Brave Tattoo van Diesel|f~He Wood Silver Wind Wood van Dsquared2|h~1 Million Elixir van Paco Rabanne|a~1 Million Lucky van Paco Rabanne|f~Invictus Legend van Paco Rabanne|h~Invictus Platinum van Paco Rabanne|f~Phantom Legion van Paco Rabanne|f~Black XS L'Exces van Paco Rabanne|a~Invictus Victory Elixir van Paco Rabanne|a~Le Male Le Parfum van Jean Paul Gaultier|a~Le Beau Le Parfum van Jean Paul Gaultier|h~Le Male In The Navy van Jean Paul Gaultier|f~Ultra Male Le Parfum van Jean Paul Gaultier|a~Bad Boy Parfum van Carolina Herrera|a~212 NYC Men van Carolina Herrera|f~212 Heroes for Him van Carolina Herrera|f~Alien Man van Thierry Mugler|h~Aura Homme van Thierry Mugler|a~A*Men Ultra Zest van Thierry Mugler|f~L'Eau Par Kenzo Pour Homme|f~Homme Boisée van Kenzo|h~L'Eau d'Issey Pour Homme Intense|f~Nuit d'Issey|h~Fusion d'Issey|f~Solo Cedro van Loewe|f~Solo Mercurio van Loewe|a~Contrast Man van Police|h~To Be or Not to Be van Police|f~Ice Dive van Adidas|f~Victory League van Adidas|f~Dynamic Pulse van Adidas|f~Fresh Impact van Adidas|f~Tuscany Leather van Zara|h~Blue van Nautica|f~Voyage Sport van Nautica|f~Voyage N-83 van Nautica|f~Classic van Nautica|f~Tuscan Leather van Tom Ford|h~Neroli Portofino van Tom Ford|f~Ombré Leather van Tom Ford|h~Grey Vetiver van Tom Ford|h~Viking van Creed|f~Millesime Imperial van Creed|f~Original Santal van Creed|h~Royal Oud van Creed|h~Pegasus van Parfums de Marly|a~Percival van Parfums de Marly|f~Greenley van Parfums de Marly|f~Baccarat Rouge 540 van Maison Francis Kurkdjian|a~Oud Satin Mood van Maison Francis Kurkdjian|h~Gentleman Only van Maison Francis Kurkdjian|f~Gentleman Boisée van Maison Francis Kurkdjian|a~Jubilation XXV Man van Amouage|a~Epic Man van Amouage|a~Portrayal Man van Amouage|h~Erba Pura van Xerjoff|a~Alexandria II van Xerjoff|a~More Than Words van Xerjoff|b~Ani van Nishane|h~Hundred Silent Ways van Nishane|b~Ege van Nishane|f~Side Effect van Initio Parfums|a~Musk Therapy van Initio Parfums|b~Rehab van Initio Parfums|h~Intense Cafe van Montale|a~Aoud Lime van Montale|h~Blue Amber van Montale|a~Habit Rouge Dress Code van Guerlain|a~L'Homme Idéal Extreme van Guerlain|a~Homme van Guerlain|h~Vetiver Extreme van Guerlain|h~Bel Ami van Hermès|h~Equipage van Hermès|h~Rocabar van Hermès|a~Profumo van Acqua di Parma|h~Endymion van Penhaligon's|h~Sartorial van Penhaligon's|h~Blenheim Bouquet van Penhaligon's|f~Juniper Sling van Penhaligon's|f~Uomo van Trussardi|h~Riflesso van Trussardi|f~Pour un Homme van Caron|a~Yatagan van Caron|h~Third Man van Caron|h~Man van Rochas|h~Moustache van Rochas|a~Pour Homme van Van Cleef & Arpels|h~Homme van Chopard|a~1000 Miglia van Chopard|f~Pour Homme van Boucheron|h~Jaipur Homme van Boucheron|a~Hawas Extreme van Rasasi|a~Rijaal van Rasasi|h~Blu pour Homme van Rasasi|f~Green Tea van Rasasi|f~Al Wisam Evening van Rasasi|a~Club de Nuit Untold van Armaf|h~Club de Nuit Intense Man Parfum van Armaf|f~Tres Nuit van Armaf|a~Club de Nuit Urban Elixir van Armaf|a~Derby van Armaf|f~Club de Nuit Sillage van Armaf|h~Khamrah van Lattafa|a~Raghba van Lattafa|a~Asad van Lattafa|a~Fakhar van Lattafa|f~Bade'e Al Oud Sport van Lattafa|f~Qaed Al Fursan Unlimited van Lattafa|h~Amber Oud Gold Edition van Al Haramain|a~L'Aventure van Al Haramain|f~Junoon van Al Haramain|a~Amir Silver van Al Haramain|f~Amber Oud Black Edition van Al Haramain|a~Wisal Dhahab van Ajmal|a~Amber Wood van Ajmal|h~Evoke van Ajmal|f~Dahn Al Oudh Mukhallat van Ajmal|h~9pm van Afnan|a~Supremacy Silver van Afnan|f~Turathi Blue van Afnan|f~Supremacy Not Only Intense van Afnan|a~Shaghaf Oud van Swiss Arabian|h~Layali Al Reef van Swiss Arabian|a~Wafi Layali van Swiss Arabian|a~Shaghaf van Swiss Arabian|h";
  const FAM = { f: 'fris', b: 'bloemig', a: 'amber', h: 'hout' };
  let register = null;
  const kaart = () => {
    if (register) return register;
    register = new Map();
    const frag = document.createDocumentFragment();
    NAMEN.split('~').forEach(r => {
      const [toon, f] = r.split('|');
      register.set(toon.toLowerCase(), { toon, familie: FAM[f] });
      const o = document.createElement('option'); o.value = toon; frag.append(o);
    });
    lijst.append(frag);
    return register;
  };

  let voor = null, geur = null, wacht = null;

  // ---- de fles ----
  const GOLF = ' q30 -3.5 60 0' + ' t60 0'.repeat(7);
  function laag(i, familie, direct) {
    const oud = lagen.querySelector(`[data-i="${i}"]`);
    if (oud && oud.dataset.familie === familie) return;
    if (oud) oud.remove();
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 's3-laag');
    g.dataset.i = i; g.dataset.familie = familie;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', 's3-golf');
    p.setAttribute('d', `M360 ${552 - 42 * (i + 1)}${GOLF} V560 H360 Z`);
    g.append(p);
    // Hogere lagen liggen achter de lagere, zo lijkt een nieuwe laag er bovenop te vloeien.
    const onder = [...lagen.children].find(c => Number(c.dataset.i) < i);
    lagen.insertBefore(g, onder || null);
    if (direct || stil()) return;
    g.classList.add('s3-onder');
    g.getBoundingClientRect();
    requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove('s3-onder')));
  }
  const weg = i => { const l = lagen.querySelector(`[data-i="${i}"]`); if (l) l.remove(); };
  const beschrijf = t => { etiket.textContent = t || ''; fles.classList.toggle('beschreven', !!t); };

  // ---- de zin en de stapjes ----
  function schrijf(direct) {
    zin.textContent = '';
    const v = VOOR[voor];
    if (!v) { const s = document.createElement('span'); s.className = 's3-belofte'; s.textContent = BELOFTE; zin.append(s); nog.hidden = true; return; }
    const delen = [v.zin];
    if (geur) delen.push(geur.bron === 'richting' ? RICHTING[geur.familie] : `${v.wie} ${geur.toon}.`);
    delen.forEach((t, i) => {
      if (i) zin.append(' ');
      const s = document.createElement('span'); s.textContent = t;
      if (i === delen.length - 1 && !direct) s.className = 'nieuw';
      zin.append(s);
    });
    nog.textContent = NOG[delen.length]; nog.hidden = false;
  }
  function stapjes(huidig) {
    const af = [voor && VOOR[voor].kleur, geur && geur.familie];
    stappen.forEach((li, i) => {
      li.className = af[i] ? 'af' : (i === huidig - 1 ? 'nu' : '');
      if (af[i]) li.dataset.familie = af[i]; else delete li.dataset.familie;
    });
    nr.textContent = huidig;
  }

  // ---- vraag 1 ----
  $$('.s3-keuze').forEach(k => k.addEventListener('click', e => { e.preventDefault(); kiesVoor(k.value, k); }));
  v1.addEventListener('submit', e => e.preventDefault());

  function kiesVoor(waarde, knop, direct) {
    const v = VOOR[waarde]; if (!v) return;
    if (voor !== waarde) { geur = null; weg(1); }
    voor = waarde;
    $$('.s3-keuze').forEach(k => k.classList.toggle('gekozen', k === knop));
    laag(0, v.kleur, direct);
    beschrijf(v.etiket);
    schrijf(direct);
    stapjes(2);
    bereid(v);
    clearTimeout(wacht);
    wacht = setTimeout(() => naarVraag2(direct), direct || stil() ? 0 : 750);
  }

  function naarVraag2(direct) {
    intro.hidden = true; v1.hidden = true; v2.hidden = false; blad.dataset.stap = '2';
    if (!direct && !stil()) { v2.classList.remove('s3-in'); void v2.offsetWidth; v2.classList.add('s3-in'); }
    if (direct) return;
    $('#s3-v2-kop').focus({ preventScroll: true });
    const kop = document.querySelector('.kop');
    const boven = blad.getBoundingClientRect().top - (kop ? kop.offsetHeight : 0);
    if (boven < 0) scrollBy({ top: boven - 8, behavior: stil() ? 'auto' : 'smooth' });
  }

  $('.s3-terug').addEventListener('click', () => {
    v2.hidden = true; intro.hidden = false; v1.hidden = false; blad.dataset.stap = '1';
    stapjes(1);
    ($('.s3-keuze.gekozen') || $('.s3-keuze')).focus();
  });

  // ---- vraag 2 ----
  const pakje = $('.pack', sug), plaatje = $('img', sug);
  plaatje.addEventListener('error', () => pakje.classList.add('geen-foto'));
  plaatje.addEventListener('load', () => pakje.classList.remove('geen-foto'));

  function bereid(v) {
    $('#s3-v2-kop').textContent = v.vraag;
    $('b', sug).textContent = v.tip.naam;
    $('small', sug).textContent = v.tip.regel;
    if (plaatje.getAttribute('src') !== v.tip.foto) { pakje.classList.remove('geen-foto'); plaatje.src = v.tip.foto; }
    toon();
  }

  function toon() {
    sug.setAttribute('aria-pressed', String(!!geur && geur.bron === 'tip'));
    chips.forEach(c => c.setAttribute('aria-pressed', String(!!geur && geur.bron === 'richting' && c.dataset.familie === geur.familie)));
    if (geur) { volgende.removeAttribute('aria-disabled'); hint.textContent = ''; }
    else volgende.setAttribute('aria-disabled', 'true');
  }

  function kiesGeur(g, direct) {
    geur = g;
    laag(1, g.familie, direct);
    schrijf(direct);
    stapjes(2);
    toon();
  }
  function wisGeur() {
    if (!geur) return;
    geur = null; weg(1); schrijf(true); stapjes(2); toon();
  }

  sug.addEventListener('click', () => {
    if (geur && geur.bron === 'tip') { wisGeur(); return; }
    const t = VOOR[voor].tip;
    zoek.value = '';
    kiesGeur({ toon: t.toon, familie: t.familie, bron: 'tip' });
  });

  zoek.addEventListener('focus', kaart, { once: true });
  const opZoek = () => {
    const w = zoek.value.trim().toLowerCase();
    const hit = w && kaart().get(w);
    if (hit) {
      const isTip = hit.toon === VOOR[voor].tip.toon;
      if (!geur || geur.toon !== hit.toon) kiesGeur({ ...hit, bron: isTip ? 'tip' : 'zoek' });
    } else if (geur && geur.bron === 'zoek') wisGeur();
  };
  zoek.addEventListener('input', opZoek);
  zoek.addEventListener('change', opZoek);

  weet.addEventListener('click', () => {
    const open = weet.getAttribute('aria-expanded') !== 'true';
    weet.setAttribute('aria-expanded', String(open));
    richting.hidden = !open; tip.hidden = open;
    weet.textContent = open ? 'Toch een naam zoeken' : 'Weet ik niet';
    $('#s3-tip-label').textContent = open ? 'Kies dan een richting' : 'Bijvoorbeeld';
    if (open) chips[0].focus(); else sug.focus();
  });
  chips.forEach(c => c.addEventListener('click', () => {
    if (geur && geur.bron === 'richting' && geur.familie === c.dataset.familie) { wisGeur(); return; }
    zoek.value = '';
    kiesGeur({ familie: c.dataset.familie, bron: 'richting' });
  }));

  v2.addEventListener('submit', e => {
    e.preventDefault();
    if (!geur) {
      hint.textContent = zoek.value.trim()
        ? 'Die naam kennen we nog niet. Kies er een uit de lijst, of tik op Weet ik niet.'
        : 'Kies eerst een parfum, of tik op Weet ik niet.';
      zoek.focus();
      return;
    }
    location.href = 'vraag.html';
  });

  // Om de tussenstanden te bekijken: schets-3.html?s3=hem of ?s3=hem-dhi
  const start = new URLSearchParams(location.search).get('s3');
  if (start && start.startsWith('hem')) {
    kiesVoor('hem', $('.s3-keuze[value="hem"]'), true);
    if (start === 'hem-dhi') kiesGeur({ toon: 'Dior Homme Intense', familie: 'hout', bron: 'tip' }, true);
  }
})();
