/* De uitkomst: inhoud en regels zoals het prototype na ronde 3b (prototypes/gedeeld/gedeeld.js).
   Alles komt uit window.__pp: { antwoorden, uitvoer, parfums }. Elk getal staat in een
   data-engine-element; tekst eromheen is geschreven, nooit berekend. */
(function () {
  'use strict';
  const W = window.PPW;
  const { el, eng } = W;
  const u = () => W.pp.uitvoer;
  const a = () => W.pp.antwoorden;
  const parfum = id => W.pp.parfums[id] || { naam: id, merk: '', concentratie: '' };
  const merkConc = p => p.merk + (p.concentratie ? ', ' + p.concentratie : '');
  const hijZij = () => W.hijZij();

  W.criteriumNaam = function (c) {
    if (c.sleutel === 'gelijkenis') {
      const r = u().referenties.find(x => x.id === c.met) || u().referenties[0];
      return 'Lijkt op ' + (r ? r.naam : 'de bekende geur');
    }
    return { richting: 'Geurrichting', karakter: 'Karakter', sterkte: 'Sterkte', moment: 'Moment', seizoen: 'Seizoen' }[c.sleutel] || c.sleutel;
  };
  /* De vier tellers van de trechter, op elke plek dezelfde reeks. Zonder budget vervalt die stap. */
  W.trechterReeks = function () {
    const r = [['trechter.totaal', 'alle parfums'], ['trechter.kandidaten', 'om te wegen']];
    if (a().budgetMax != null) r.push(['trechter.binnenBudget', 'binnen budget']);
    r.push(['trechter.teKoop', 'direct te koop']);
    return r;
  };

  /* Productfoto: vaste verhouding (4:5, zoals de foto's van de winkel), lazy behalve de eerste.
     Laadt hij niet, dan de bestaande algemene fles, met erbij dat het niet dit product is. */
  const fam = id => W.famKlasse(parfum(id).familie_hoofd);
  /* De fles op een podium van licht: een tint van de geurfamilie, een gloed eronder en een
     zachte schaduw op de tafel. Vaste radiale verlopen, geen filters. */
  function foto(id, groot) {
    const p = parfum(id);
    const fb = (W.cfg.img || '../assets/img/') + (p.geslacht === 'heren' ? 'fallback-heren.jpg' : 'fallback-dames.jpg');
    const box = el('div', 'kaart-foto foto-podium ' + fam(id) + (groot ? ' kaart-foto--groot' : ''), el('span', 'foto-gloed'), el('span', 'foto-vloer'));
    const img = el('img');
    img.alt = '';
    img.width = 400; img.height = 500;
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    if (!groot) img.loading = 'lazy';
    const valTerug = () => {
      if (img.dataset.fb) return;
      img.dataset.fb = '1';
      img.src = fb;
      box.classList.add('kaart-foto--algemeen');
      box.append(el('span', 'foto-noot', el('span', 'kort', 'Geen foto'), el('span', 'lang', 'Geen productfoto gevonden')));
    };
    img.addEventListener('error', valTerug);
    if (p.foto) img.src = p.foto; else valTerug();
    box.append(img);
    return box;
  }
  W.foto = foto;

  /* Het glazen buisje: één vak per criterium, breedte = gewicht, vulling = score, in de kleur van de familie.
     Dikker glas met een glanslijn en een lichtrand; de vloeistof heeft per vak een zachte bovenrand. */
  function buis(t, cls) {
    const s = el('div', 'buis ' + fam(t.id) + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    s.style.gridTemplateColumns = t.criteria.map(c => c.gewicht + 'fr').join(' ');
    t.criteria.forEach(c => {
      const v = el('span', 'buis-vak');
      const i = el('i');
      i.style.transform = 'scaleX(' + c.score + ')';
      v.append(i);
      s.append(v);
    });
    return s;
  }
  W.buis = buis;
  W.segBalk = buis;
  /* De legenda onder het buisje: in dezelfde volgorde als de vakken, klein, met het gewicht in punten
     (zoals de chips in het rekenmoment). */
  function legenda(t, pad) {
    const ul = el('ul', 'buis-legenda');
    ul.setAttribute('aria-label', 'Het buisje, van links naar rechts');
    t.criteria.forEach((c, j) => ul.append(el('li', '', el('span', 'bl-naam', W.criteriumNaam(c)), ' ', el('span', 'bl-gew', eng(pad + '.criteria.' + j + '.gewicht', 'int'), ' pt'))));
    return ul;
  }

  /* Score: het percentage staat nooit los van "x van y punten". Bij weinig informatie geen
     groot percentage, maar in gewone tekst hoeveel van de punten het parfum haalt. */
  function pntSpan(pad) {
    return el('span', 'pnt', eng(pad + '.puntenTonen', 'punten'), ' van ', eng('maximum', 'int'), ' punten');
  }
  function weinigZin(t) {
    return t.percentage === 100 ? 'Past bij alles wat we weten' : t.percentage > 0 ? 'Past bij een deel van wat we weten' : 'Past niet bij wat we weten';
  }
  function scoreBlok(t, pad, groot) {
    if (u().weinigInfo) return el('p', 'score-zin', weinigZin(t) + ' (', pntSpan(pad), ')');
    return el('div', 'score' + (groot ? ' score--groot' : ''), eng(pad + '.percentage', 'pct', 'pct'), pntSpan(pad));
  }
  function kortScore(pad) {
    if (u().weinigInfo) return el('span', 'rij-pct rij-pct--pnt', pntSpan(pad));
    return el('span', 'rij-pct', eng(pad + '.percentage', 'pct'), pntSpan(pad));
  }

  /* Gelijke stand: het label staat alleen op het parfum dat gelijk staat met zijn voorganger. */
  function gelijkMet(lijst, i, groot) {
    const t = lijst[i];
    if (!t || !t.gelijkMetVorige || i === 0) return null;
    return el(groot ? 'p' : 'span', groot ? 'kaart-label kaart-label--gelijk' : 'tag tag--gelijk',
      groot ? 'Zelfde score als ' : 'zelfde score als ', eng('parfums.' + lijst[i - 1].id + '.naam', 'tekst'));
  }

  /* Prijzen: elke prijs met zijn maat, en alleen maten die je kunt kiezen. Met een budget de maten
     binnen het budget; zonder budget de goedkoopste en hooguit één andere (de volgende in prijs). */
  function getoondeMaten(k) {
    const budget = a().budgetMax;
    const alle = k.maten.map((m, i) => ({ m, i }));
    let keuze;
    if (budget != null) keuze = alle.filter(o => o.m.prijs <= budget);
    else keuze = alle.slice().sort((x, y) => x.m.prijs - y.m.prijs || x.m.ml - y.m.ml).slice(0, 2);
    return keuze.sort((x, y) => x.m.ml - y.m.ml);
  }
  const maatDelen = (pad, o) => { const mp = pad + '.koop.maten.' + o.i; return [eng(mp + '.ml', 'ml', 'maat-ml'), ' ', eng(mp + '.prijs', 'euro', 'maat-prijs')]; };
  function prijsLijst(k, pad) {
    const maten = getoondeMaten(k);
    if (!maten.length) return null;
    const ul = el('ul', 'maten');
    maten.forEach(o => ul.append(el('li', '', ...maatDelen(pad, o))));
    return ul;
  }
  // Een grotere fles die minder kost dan een kleinere leest als een fout; zeg dat het zo is.
  function prijsNoot(k) {
    const m = getoondeMaten(k);
    return m.some((x, n) => m.slice(n + 1).some(y => y.m.prijs < x.m.prijs)) ? 'De grotere fles is nu goedkoper. ' : '';
  }
  function koopLink(k, cls, tekst) {
    const l = el('a', cls, tekst || 'Bekijk bij ' + k.winkel);
    l.href = k.maat.url;
    l.target = '_blank';
    l.rel = 'sponsored nofollow noopener';
    return l;
  }
  /* Onder de eerste koopknop: levertijd en prijsdatum op één regel, en de commissie in twee korte zinnen. */
  function koopMeta(k, pad) {
    return el('p', 'koop-detail', prijsNoot(k), 'Levertijd ', eng(pad + '.koop.levertijd', 'tekst'), ', prijs van ', eng(pad + '.koop.bijgewerkt', 'datum'));
  }
  function verdienNoot() {
    const link = el('a', 'tekstlink', 'kleine commissie');
    link.href = W.cfg.hoeHetWerkt || '../hoe-het-werkt/index.html';
    return el('p', 'verdien-noot', 'Via deze knop krijgen wij een ', link, '. Jij betaalt niets extra en het telt niet mee in de volgorde.');
  }
  function koopBlok(k, pad, eerste) {
    const box = el('div', 'koop' + (eerste ? '' : ' koop--compact'));
    const lijst = prijsLijst(k, pad);
    if (lijst) box.append(lijst);
    // Alleen de winnaar heeft de volle teal knop; de andere kaarten een zachte variant.
    box.append(koopLink(k, eerste ? 'btn btn-primary koop-knop' : 'btn btn-zacht koop-knop koop-knop--klein'));
    if (eerste) box.append(el('div', 'koop-onder', koopMeta(k, pad), verdienNoot()));
    return box;
  }

  /* Waarom deze (hoofdkaart): hooguit drie redenen en één voorbehoud, met de tekst uit de engine.
     Redenen: de criteria met de meeste punten die grotendeels passen (score vanaf 0,75).
     Voorbehoud: het criterium met het grootste verlies, alleen als er verlies is.
     De belangrijkste reden en het voorbehoud staan bovenaan de kaart, de rest onder de knop. */
  function grootsteVerlies(t) {
    let vb = null;
    t.criteria.forEach((c, j) => { const v = c.gewicht - c.punten; if (v > 1e-9 && (!vb || v > vb.c.gewicht - vb.c.punten)) vb = { c, j }; });
    return vb;
  }
  function redenLijsten(t, pad) {
    const crit = t.criteria.map((c, j) => ({ c, j }));
    const verlies = grootsteVerlies(t);
    const vb = verlies ? crit[verlies.j] : null;
    const vol = o => o.c.score >= 0.75;
    const opPunten = (x, y) => y.c.punten - x.c.punten || x.j - y.j;
    let top = crit.filter(o => o !== vb && o.c.punten > 0 && vol(o)).sort(opPunten).slice(0, 3);
    if (!top.length) top = crit.filter(o => o !== vb && o.c.punten > 0).sort(opPunten).slice(0, 1);
    const li = o => el('li', 'reden' + (vol(o) && o !== vb ? '' : ' reden--voorbehoud'), eng(pad + '.criteria.' + o.j + '.tekst', 'tekst'));
    const hoofd = el('ul', 'redenen redenen--hoofd');
    if (top[0]) hoofd.append(li(top[0]));
    if (vb) hoofd.append(li(vb));
    const rest = el('ul', 'redenen');
    top.slice(1).forEach(o => rest.append(li(o)));
    return { hoofd, rest: rest.children.length ? rest : null, beste: top[0] || null };
  }
  /* Achter "Bekijk de weging" op kaart 2 en 3: de criteria waar de punten afwijken van nummer 1, in woorden.
     Of het meer of minder is volgt uit de punten van de engine; de cijfers staan eronder. */
  function verschillen(t, pad) {
    const eerste = u().top[0];
    const ul = el('ul', 'vgl-lijst');
    t.criteria.forEach((c, j) => {
      const ref = eerste.criteria.find(x => x.sleutel === c.sleutel);
      if (ref && Math.abs(ref.punten - c.punten) < 1e-9) return;
      const minder = ref && c.punten < ref.punten;
      const li = el('li', 'vgl' + (minder ? ' vgl--minder' : ''), eng(pad + '.criteria.' + j + '.tekst', 'tekst'));
      if (ref) li.append(el('span', 'reden-vgl', (minder ? 'Minder' : 'Meer') + ' punten dan ', eng('parfums.' + eerste.id + '.naam', 'tekst')));
      ul.append(li);
    });
    if (!ul.children.length) ul.append(el('li', 'vgl', 'Op elk criterium dezelfde punten.'));
    return el('div', 'vgl-blok', el('p', 'vgl-kop', 'Vergeleken met ', eng('parfums.' + eerste.id + '.naam', 'tekst')), ul);
  }
  /* De volledige weging, achter één tekstlink: elk criterium een eigen regel met zijn punten. */
  function weging(t, pad, voor, metKeuze) {
    const d = el('details', 'weging-uit');
    const ul = el('ul', 'weging-lijst');
    t.criteria.forEach((c, j) => {
      const cp = pad + '.criteria.' + j;
      const spoor = el('span', 'seg-vak seg-vak--los');
      const i = el('i');
      i.style.transform = 'scaleX(' + c.score + ')';
      spoor.append(i);
      ul.append(el('li', '',
        el('div', 'wl-kop', el('span', 'wl-naam', W.criteriumNaam(c)), el('span', 'w-pnt', el('b', '', eng(cp + '.punten', 'punten')), ' van ', eng(cp + '.gewicht', 'int'))),
        spoor, eng(cp + '.tekst', 'tekst', 'wl-tekst')));
    });
    d.append(el('summary', '', el('span', 'sum-tekst', 'Bekijk de weging'), el('span', 'sum-pijl')));
    const binnen = el('div', 'weging-binnen');
    if (voor) binnen.append(voor);
    if (metKeuze) binnen.append(el('p', 'wl-noot', 'Zo wegen wij, en dat is onze keuze: hoe meer punten een vraag weegt, hoe breder zijn vak in het buisje.'));
    binnen.append(ul);
    if (!u().weinigInfo) binnen.append(el('p', 'wl-noot', 'Het percentage is het deel van de ', eng('maximum', 'int'), ' punten, naar beneden afgerond.'));
    d.append(binnen);
    return d;
  }

  /* De hoofdkaart (groot). Op mobiel van boven naar beneden: foto, naam (de kop van de pagina), merk,
     score, het buisje met legenda, de belangrijkste reden met het voorbehoud, prijs, knop, commissie;
     daarna hoe het ruikt, wat ook past en de weging. Op desktop staat de foto links en de rest rechts. */
  function hoofdKaart(t) {
    const p = parfum(t.id);
    const pad = 'top.0';
    const art = el('article', 'kaart kaart--eerste');
    art.dataset.id = t.id;
    const h1 = eng('parfums.' + t.id + '.naam', 'tekst', 'kaart-naam', 'h1');
    h1.id = 'kop-top';
    h1.tabIndex = -1;
    art.classList.add(fam(t.id));
    const label = el('p', 'label-goud', W.svg(STER, 14), 'Hoogste score, direct te koop');
    const kern = el('div', 'kaart-kern', h1, el('p', 'merk', merkConc(p)), scoreBlok(t, pad, true));
    // Een kleine, neutrale regel bij de score in plaats van een melding bovenaan.
    if (!u().weinigInfo && t.percentage < 70) kern.append(el('p', 'score-noot', 'Geen van de parfums past op alles. Deze komt het dichtst bij.'));
    const r = redenLijsten(t, pad);
    const inhoud = el('div', 'kaart-inhoud');
    if (t.percentage != null && t.percentage < 50 && !u().weinigInfo) inhoud.append(el('p', 'deels', 'Haalt minder dan de helft van de punten.'));
    inhoud.append(el('div', 'kaart-buis', buis(t, 'buis--groot'), legenda(t, pad)));
    inhoud.append(r.hoofd);
    if (t.koop) inhoud.append(koopBlok(t.koop, pad, true));
    if (p.beschrijving) inhoud.append(el('div', 'geur-blok', el('h2', 'waarom-kop', 'Zo ruikt het'), eng('parfums.' + t.id + '.beschrijving', 'tekst', 'geur-zin', 'p')));
    const waarom = el('div', 'waarom-blok');
    if (r.rest) waarom.append(el('h2', 'waarom-kop', 'Wat ook past'), r.rest);
    waarom.append(weging(t, pad, null, true));
    inhoud.append(waarom);
    art.append(label, el('div', 'kaart-beeld', foto(t.id, true), famLabel(t.id)), kern, inhoud);
    return art;
  }
  const STER = '<path d="M12 3.4l2.5 5.5 6 .6-4.5 4.1 1.3 5.9L12 16.4l-5.3 3.1 1.3-5.9L3.5 9.5l6-.6z" fill="currentColor"/>';
  /* Familie als druppel in de kleur, met de naam uit de gegevens. */
  function famLabel(id) {
    return el('p', 'fam-label', el('i', 'fam-druppel ' + fam(id)), eng('parfums.' + id + '.familie_hoofd', 'tekst'));
  }

  /* De compacte kaart: voor alles behalve de winnaar. Foto, naam, merk, score met punten, één regel,
     prijs en een teal knop; de vergelijking en de weging achter "Bekijk de weging".
     o = { id, pad, rang, gelijk, score (bool), regel (node), sub (extra bij merk), koop, koopPad, details, geenKoop (tekst) } */
  function compacteKaart(o) {
    const p = parfum(o.id);
    const art = el('article', 'kaart kaart--compact ' + fam(o.id));
    art.dataset.id = o.id;
    const kop = el('p', 'kaart-rang');
    if (o.rang) { const r = el('span', 'rang', String(o.rang)); r.dataset.vast = 'rang'; kop.append(r); }
    if (p.familie_hoofd) kop.append(el('i', 'fam-druppel ' + fam(o.id)), eng('parfums.' + o.id + '.familie_hoofd', 'tekst'));
    const merk = el('p', 'merk', merkConc(p));
    if (o.sub) merk.append(...o.sub);
    const kern = el('div', 'kaart-kern', kop, eng('parfums.' + o.id + '.naam', 'tekst', 'kaart-naam', 'h3'), merk);
    if (o.gelijk) kern.append(o.gelijk);
    if (o.score) kern.append(kortScore(o.pad));
    // Altijd dezelfde vier rijen (kop, regel, kopen, weging), zodat prijs en knop in kaarten naast
    // elkaar op dezelfde hoogte staan; een lege rij is een leeg blokje.
    art.append(el('div', 'kaart-kop', foto(o.id, false), kern));
    art.append(o.regel ? el('p', 'kaart-regel', o.regel) : el('span', 'kaart-leeg'));
    if (o.koop) art.append(koopBlok(o.koop, o.koopPad || o.pad, false));
    else art.append(o.geenKoop ? el('p', 'kaart-geenkoop', o.geenKoop) : el('span', 'kaart-leeg'));
    art.append(o.details || el('span', 'kaart-leeg'));
    return art;
  }
  /* Nummer 2 en 3: de sterkste reden als regel; achter de link wat er anders is dan nummer 1. */
  function kaart(t, i) {
    const pad = 'top.' + i;
    const r = redenLijsten(t, pad);
    return compacteKaart({ id: t.id, pad, rang: i + 1, gelijk: gelijkMet(u().top, i, true), score: true,
      regel: r.beste ? eng(pad + '.criteria.' + r.beste.j + '.tekst', 'tekst') : null,
      koop: t.koop, details: weging(t, pad, verschillen(t, pad)) });
  }
  /* Minder sterke matches: geen vinkjes en geen vergelijking, alleen de score en het grootste verlies. */
  function zwakkeKaart(t, i) {
    const pad = 'top.' + i;
    const vb = grootsteVerlies(t);
    return compacteKaart({ id: t.id, pad, rang: i + 1, gelijk: gelijkMet(u().top, i, true), score: true,
      regel: vb ? eng(pad + '.criteria.' + vb.j + '.tekst', 'tekst') : null,
      koop: t.koop, details: weging(t, pad) });
  }
  function compacteRij(t, pad, lijst, i) {
    const p = parfum(t.id);
    const sub = el('span', 'rij-sub', merkConc(p));
    if (t.prijsklasse) { sub.append(', prijsklasse '); sub.append(eng(pad + '.prijsklasse', 'tekst')); }
    const g = lijst ? gelijkMet(lijst, i) : null;
    if (g) sub.append(g);
    return el('li', 'rij', eng('parfums.' + t.id + '.naam', 'tekst', 'rij-naam'), sub, kortScore(pad));
  }
  /* Een tip toont de gelijkenis in woorden en geen percentage: een hoger getal dan de hoofdkaart
     leest als "de goedkope past beter", terwijl we klonen bij een cadeau bewust niet bovenaan zetten. */
  function tipKaart(t, i) {
    const pad = 'tips.' + i;
    const j = t.criteria.findIndex(c => c.sleutel === 'gelijkenis');
    const sub = t.prijsklasse ? [', prijsklasse ', eng(pad + '.prijsklasse', 'tekst')] : [];
    if (!t.koop) sub.push(', geen prijs gevonden');
    return compacteKaart({ id: t.id, pad, sub, score: false,
      regel: j > -1 ? eng(pad + '.criteria.' + j + '.tekst', 'tekst') : null, koop: t.koop });
  }
  /* Dezelfde geur in een andere concentratie: buiten de score, dus zonder percentage,
     en niet opvallender dan nummer 2. Alleen met een maat die je kunt kiezen een knop. */
  function zelfdeKaart(z, i) {
    const pad = 'zelfdeGeur.' + i;
    const kiesbaar = z.koop && getoondeMaten(z.koop).length > 0;
    const art = el('article', 'kaart kaart--compact kaart--zelfde ' + fam(z.id));
    const kern = el('div', 'kaart-kern', el('p', 'kaart-rang', 'Buiten de score'), eng(pad + '.naam', 'tekst', 'kaart-naam', 'h3'), el('p', 'merk', z.merk + ', ' + z.concentratie));
    art.append(el('div', 'kaart-kop', foto(z.id, false), kern), el('span', 'kaart-leeg'));
    if (kiesbaar) art.append(koopBlok(z.koop, pad, false));
    else art.append(el('p', 'kaart-geenkoop', z.koop ? 'Geen maat binnen je budget' : 'Geen prijs gevonden'));
    art.append(el('span', 'kaart-leeg'));
    return art;
  }

  /* ---------- De antwoorden, bovenaan, met Wijzig ---------- */
  function antwoordDelen() {
    const an = a(), uu = u();
    const momentNaam = m => (W.MOMENTEN.find(x => x[0] === m) || [m, m])[1].toLowerCase();
    const seizoenNaam = s => (W.SEIZOENEN.find(x => x[0] === s) || [s, s])[1].toLowerCase();
    const richtingNaam = r => (W.RICHTINGEN.find(x => x[0] === r) || [r, r])[1].toLowerCase();
    const voor = an.cadeau ? ({ dames: 'Een cadeau voor haar', heren: 'Een cadeau voor hem' }[an.voorWie] || 'Een cadeau')
      : 'Voor jezelf' + ({ dames: ', damesgeuren', heren: ', herengeuren' }[an.voorWie] || ', alle geuren');
    let geur;
    if (uu.referenties.length) {
      geur = [hijZij() === 'je' ? 'Je draagt ' : (hijZij() === 'hij' ? 'Hij' : 'Ze') + ' draagt '];
      uu.referenties.forEach((r, i) => { if (i) geur.push(' en '); geur.push(eng('referenties.' + i + '.naam', 'tekst')); });
    } else geur = [an.richting ? 'Geen bekende geur, richting ' + richtingNaam(an.richting) : 'Geen bekende geur, richting open'];
    const tijd = an.moment.map(momentNaam);
    const seizoen = an.seizoen.map(seizoenNaam);
    const budget = an.budgetMax != null ? ['Tot ', eng('antwoorden.budgetMax', 'euro0')] : ['Geen budgetgrens'];
    return [
      [1, 'Voor wie', [voor]],
      [2, 'Bekende geur', geur],
      [3, 'Karakter', [an.karakter.length ? W.lijst(an.karakter) : 'Weet ik niet']],
      [4, 'Sterkte', [an.sterkte || 'Weet ik niet']],
      [5, 'Moment en seizoen', [tijd.length || seizoen.length ? [W.lijst(tijd), W.lijst(seizoen)].filter(Boolean).join(' · ') : 'Weet ik niet']],
      [6, 'Budget', budget]
    ];
  }
  function antwoordBlok() {
    const delen = antwoordDelen();
    const regel = el('p', 'uk-regel');
    // In de korte regel alleen wat echt gekozen is; "Weet ik niet" staat in de lijst onder Wijzig.
    // Het puntje hangt met een harde spatie aan het vorige deel, zodat geen regel met een puntje begint.
    delen.filter(([, , d]) => d[0] !== 'Weet ik niet').forEach(([, , d], i) => {
      if (i) regel.append(el('span', 'uk-punt', ' ·'), ' ');
      // in de korte regel alles in kleine letters, behalve namen
      const kopie = d.map(x => (typeof x === 'string' ? x : x.cloneNode(true)));
      if (typeof kopie[0] === 'string' && i) kopie[0] = kopie[0].charAt(0).toLowerCase() + kopie[0].slice(1);
      regel.append(el('span', 'uk-deel', ...kopie));
    });
    const knop = el('button', 'stil uk-wijzig', 'Wijzig');
    knop.type = 'button';
    knop.setAttribute('aria-expanded', 'false');
    knop.setAttribute('aria-controls', 'uk-lijst');
    const lijst = el('ul', 'uk-lijst');
    lijst.id = 'uk-lijst';
    lijst.hidden = true;
    delen.forEach(([n, lbl, d]) => {
      const b = el('button', 'stil uk-rij-knop', 'Wijzig');
      b.type = 'button';
      b.setAttribute('aria-label', 'Wijzig: ' + lbl.toLowerCase());
      b.addEventListener('click', () => W.wijzig(n));
      lijst.append(el('li', 'uk-rij', el('span', 'uk-rij-lbl', lbl), el('span', 'uk-rij-waarde', ...d), b));
    });
    W.openWijzig = () => {
      if (lijst.hidden) knop.click();
      const eerste = lijst.querySelector('.uk-rij-knop');
      if (eerste) eerste.focus();
    };
    knop.addEventListener('click', () => {
      const open = lijst.hidden;
      lijst.hidden = !open;
      knop.setAttribute('aria-expanded', String(open));
      knop.textContent = open ? 'Klaar' : 'Wijzig';
      if (open && lijst.animate && !W.reduced()) lijst.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
    return el('div', 'uk-antwoorden', el('div', 'uk-regel-rij', regel, knop), lijst);
  }

  /* De trechter onder de hoofdkaart: dezelfde rij als in het rekenmoment, met één zin over wat apart staat. */
  function trechterBlok() {
    const uu = u(), tr = uu.trechter;
    const ol = el('ol', 'trechter-mini');
    ol.setAttribute('aria-label', 'Van alle parfums naar wat direct te koop is');
    W.trechterReeks().forEach(([pad, lbl], i) => {
      ol.append(el('li', 'tm-stap', i ? W.svg('<path d="M9 5.5 15.5 12 9 18.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 14) : null,
        eng(pad, 'int', 'tr-getal'), ' ', el('span', 'tr-label', lbl)));
    });
    void tr;
    const box = el('div', 'uk-trechter', ol);
    // Binnen budget telt ook parfums zonder winkelprijs mee; die schatten we op de prijsklasse.
    if (a().budgetMax != null) box.append(el('p', 'trechter-zin', 'Zonder winkelprijs schatten we het budget op de prijsklasse.'));
    const apart = [];
    if (uu.referenties.length) apart.push([(uu.referenties.length > 1 ? 'de geuren die ' : 'de geur die ') + hijZij() + ' al kent']);
    if (tr.apartGezet.zelfdeGeur) apart.push([eng('trechter.apartGezet.zelfdeGeur', 'int'), tr.apartGezet.zelfdeGeur === 1 ? ' andere concentratie daarvan' : ' andere concentraties daarvan']);
    if (tr.apartGezet.alternatieven) apart.push([eng('trechter.apartGezet.alternatieven', 'int'), tr.apartGezet.alternatieven === 1 ? ' voordelig alternatief' : ' voordelige alternatieven']);
    if (apart.length) {
      const zin = el('p', 'trechter-zin', 'Apart gezet: ');
      apart.forEach((x, i) => { if (i) zin.append(i === apart.length - 1 ? ' en ' : ', '); zin.append(...x); });
      zin.append('.');
      box.append(zin);
    }
    return box;
  }

  /* Niets om op te wegen: elke smaakvraag overgeslagen, dus het maximum is 0. Dan geen winnaar,
     geen percentage en geen buisje, maar eerlijk zeggen dat we nog niet kunnen kiezen. */
  function leegBlok() {
    const uu = u(), hz = hijZij();
    const sec = el('section', 'top leeg');
    sec.setAttribute('aria-labelledby', 'kop-top');
    const h1 = el('h1', 'uk-titel', 'Nog niets om op te wegen');
    h1.id = 'kop-top';
    h1.tabIndex = -1;
    const zin = hz === 'je'
      ? 'Je hebt bij elke smaakvraag "Weet ik niet" gekozen. Dan krijgt elk parfum nul punten en kunnen we niet eerlijk kiezen. Ken je een parfum dat je mooi vindt, of kun je je smaak omschrijven? Dan wel.'
      : 'Je hebt bij elke smaakvraag "Weet ik niet" gekozen. Dan krijgt elk parfum nul punten en kunnen we niet eerlijk kiezen. Weet je een parfum dat ' + hz + ' draagt, of kun je ' + (hz === 'hij' ? 'hem' : 'haar') + ' omschrijven? Dan wel.';
    const geur = el('button', 'btn btn-primary', 'Naar de vraag over een bekende geur');
    geur.type = 'button';
    geur.addEventListener('click', () => W.wijzig(2));
    const karakter = el('button', 'btn btn-zacht', 'Naar de vraag over karakter');
    karakter.type = 'button';
    karakter.addEventListener('click', () => W.wijzig(3));
    const n = uu.trechter.teKoop;
    const voor = W.voorWie();
    const telling = el('p', 'leeg-telling', voor.charAt(0).toUpperCase() + voor.slice(1) + ' ' + (n === 1 ? 'is er ' : 'zijn er '),
      eng('trechter.teKoop', 'int'), n === 1 ? ' parfum' : ' parfums', ' direct te koop. Zonder punten zetten we die niet in een volgorde.');
    sec.append(el('div', 'leeg-kaart', h1, el('p', 'leeg-zin', zin), el('div', 'leeg-knoppen', geur, karakter), telling));
    return sec;
  }

  function render() {
    const uu = u();
    const res = el('section', 'uitkomst');
    res.id = 'resultaat';
    const wrap = el('div', 'uk-wrap');
    res.append(wrap);

    if (!uu.maximum) {
      wrap.append(leegBlok(), antwoordBlok(), acties());
      return res;
    }

    const top3 = uu.top.slice(0, 3);
    let sterk = top3.filter(t => t.percentage >= 50 || uu.weinigInfo).length;
    if (sterk === 0 && top3.length) sterk = 1;
    // een gelijke stand niet over twee vormen verdelen
    while (sterk < top3.length && top3[sterk].gelijkeStand && top3[sterk - 1].gelijkeStand && top3[sterk].percentage === top3[sterk - 1].percentage) sterk++;

    // Zwakke gevallen: de uitleg staat vóór de kaart.
    if (uu.weinigInfo) {
      const vulAan = el('button', 'tekstlink tekstlink--knop', 'vul meer in');
      vulAan.type = 'button';
      vulAan.addEventListener('click', () => W.openWijzig());
      wrap.append(el('p', 'melding melding--boven', 'We hadden nog weinig om op te wegen (', eng('maximum', 'int'),
        ' punten in totaal), dus de keuze is nog breed. Een geur die ' + hijZij() + ' al kent of een karakter maakt de uitkomst scherper: ', vulAan, '.'));
    }
    // De winnaar eerst, daaronder nummer 2 en 3; de rest staat ingeklapt.
    const secTop = el('section', 'top');
    secTop.setAttribute('aria-labelledby', 'kop-top');
    if (!top3.length) {
      const h1 = el('h1', 'uk-titel', 'We vonden niets dat direct te koop is');
      h1.id = 'kop-top';
      h1.tabIndex = -1;
      secTop.append(h1, el('p', 'melding', 'Binnen deze antwoorden is niets direct te koop. Een ruimer budget of een andere keuze bij voor wie helpt meestal.'));
    } else {
      secTop.append(hoofdKaart(top3[0]));
    }
    if (sterk > 1) {
      const kaarten = el('div', 'kaarten');
      top3.slice(1, sterk).forEach((t, k) => kaarten.append(kaart(t, k + 1)));
      secTop.append(el('div', 'ook', el('h2', 'sub-kop', 'Ook direct te koop'), kaarten));
    }
    if (sterk < top3.length) {
      const kaarten = el('div', 'kaarten');
      top3.slice(sterk).forEach((t, k) => kaarten.append(zwakkeKaart(t, sterk + k)));
      secTop.append(el('div', 'ook zwak-groep', el('h2', 'sub-kop', 'Minder sterke matches'),
        el('p', 'groep-noot', 'Ook te koop, maar onder de helft van de punten.'), kaarten));
    }
    wrap.append(secTop, antwoordBlok(), trechterBlok());

    // Ingeklapt: dezelfde geur in een andere concentratie, voordelige alternatieven, en wat geen prijs heeft.
    const meer = [];
    if (uu.zelfdeGeur.length) {
      const kaarten = el('div', 'kaarten');
      uu.zelfdeGeur.forEach((z, j) => kaarten.append(zelfdeKaart(z, j)));
      meer.push([uu.zelfdeGeur.length, uu.zelfdeGeur.length === 1 ? 'Dezelfde geur, andere concentratie' : 'Dezelfde geur, andere concentraties',
        el('section', 'ook', el('p', 'groep-noot', 'De geur die ' + hijZij() + ' al kent, in een andere concentratie. Buiten de score.'), kaarten), 'zelfdeGeur.length']);
    }
    if (uu.tips.length) {
      const kaarten = el('div', 'kaarten');
      uu.tips.forEach((t, i) => kaarten.append(tipKaart(t, i)));
      const ri = Math.max(0, uu.referenties.findIndex(r => r.id === uu.tips[0].alternatiefVoor));
      meer.push([uu.tips.length, uu.tips.length === 1 ? 'Voordelig alternatief' : 'Voordelige alternatieven',
        el('section', 'ook', el('p', 'groep-noot', 'Bij een cadeau niet bovenaan, ook als ze hoog scoren. Ze lijken het meest op ',
          eng('referenties.' + ri + '.naam', 'tekst'), '.'), kaarten), 'tips.length']);
    }
    meer.forEach(([, titel, inhoud, pad]) => {
      const det = el('details', 'inklap');
      det.append(el('summary', '', el('span', 'sum-tekst', titel + ' (', eng(pad, 'int'), ')'), el('span', 'sum-pijl')), el('div', 'inklap-binnen', inhoud));
      wrap.append(det);
    });
    if (uu.zonderPrijs.length) {
      const sec = el('section', 'groep');
      const hoger = uu.top[0] ? uu.zonderPrijs.map((t, i) => ({ t, i })).filter(x => x.t.percentage > uu.top[0].percentage) : [];
      if (hoger.length) {
        sec.append(el('p', 'hoger-zin', eng('parfums.' + hoger[0].t.id + '.naam', 'tekst', 'nadruk'),
          hoger.length > 1 ? ' en enkele andere scoren' : ' scoort',
          ' hoger, maar we vonden er geen winkel met een prijs voor. Daarom ' + (hoger.length > 1 ? 'staan ze' : 'staat hij') + ' niet bovenaan.'));
      }
      const ul = el('ul', 'rijen');
      uu.zonderPrijs.forEach((t, i) => ul.append(compacteRij(t, 'zonderPrijs.' + i, uu.zonderPrijs, i)));
      const det = el('details', 'inklap');
      det.append(el('summary', '', el('span', 'sum-tekst', 'Geen prijs gevonden (', eng('zonderPrijs.length'), ')'), el('span', 'sum-pijl')),
        el('p', 'groep-noot', 'Op dezelfde manier gescoord, maar zonder winkel met een prijs. Je kunt ze zelf zoeken.'), ul);
      sec.append(det);
      wrap.append(sec);
    }
    wrap.append(acties());
    return res;
  }
  function acties() {
    const opnieuw = el('button', 'btn btn-glas', 'Opnieuw beginnen');
    opnieuw.type = 'button';
    opnieuw.addEventListener('click', () => W.opnieuwBeginnen());
    const deel = el('button', 'stil deel-knop', 'Kopieer de link naar deze uitkomst');
    deel.type = 'button';
    deel.addEventListener('click', () => {
      const klaar = () => { deel.textContent = 'Link gekopieerd'; setTimeout(() => { deel.textContent = 'Kopieer de link naar deze uitkomst'; }, 2400); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(klaar, () => {});
    });
    return el('div', 'acties', opnieuw, deel);
  }

  W.uitkomst = { render };
})();
