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

  /* De gesegmenteerde balk: één vak per criterium, breedte = gewicht, vulling = score.
     Dezelfde balk als in het rekenmoment, met dezelfde regel eronder die zegt welk vak wat is. */
  /* Het glazen buisje: één vak per criterium, breedte = gewicht, vulling = score, in de kleur van de familie. */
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
  /* "De balk, van links naar rechts: lijkt op Sauvage, karakter, sterkte en moment." */
  W.balkLegenda = function (criteria) {
    const p = el('p', 'seg-legenda', 'Het buisje, van links naar rechts: ');
    criteria.forEach((c, i) => {
      if (i) p.append(i === criteria.length - 1 ? ' en ' : ', ');
      if (c.sleutel === 'gelijkenis') {
        const ri = Math.max(0, u().referenties.findIndex(x => x.id === c.met));
        p.append('lijkt op ', u().referenties[ri] ? eng('referenties.' + ri + '.naam', 'tekst') : 'de bekende geur');
      } else {
        const n = W.criteriumNaam(c);
        p.append(n.charAt(0).toLowerCase() + n.slice(1));
      }
    });
    p.append('.');
    return p;
  };

  /* Score: het percentage staat nooit los van "x van y punten". Bij weinig informatie geen
     groot percentage, maar in gewone tekst hoeveel van de punten het parfum haalt. */
  function pntSpan(pad) {
    return el('span', 'pnt', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten');
  }
  function scoreBlok(t, pad, groot) {
    if (u().weinigInfo) {
      const zin = t.percentage === 100 ? 'Past bij alles wat we weten' : t.percentage > 0 ? 'Past bij een deel van wat we weten' : 'Past niet bij wat we weten';
      return el('p', 'score-zin', zin + ' ', pntSpan(pad));
    }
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

  /* Prijzen: elke prijs met zijn maat. Wat binnen het budget valt staat groot boven de knop;
     maten boven het budget komen op één rustige regel onder de knop (prijsNoot). */
  function verdeelMaten(k) {
    const budget = a().budgetMax;
    const lijstje = k.maten.map((m, i) => ({ m, i })).sort((x, y) => x.m.ml - y.m.ml);
    return {
      lijstje,
      binnen: lijstje.filter(o => budget == null || o.m.prijs <= budget),
      boven: lijstje.filter(o => budget != null && o.m.prijs > budget)
    };
  }
  const maatDelen = (pad, o) => { const mp = pad + '.koop.maten.' + o.i; return [eng(mp + '.ml', 'ml', 'maat-ml'), ' ', eng(mp + '.prijs', 'euro', 'maat-prijs')]; };
  function prijsLijst(k, pad) {
    const { binnen } = verdeelMaten(k);
    if (!binnen.length) return null;
    const ul = el('ul', 'maten');
    binnen.forEach(o => ul.append(el('li', '', ...maatDelen(pad, o))));
    return ul;
  }
  function prijsNoten(k, pad) {
    const { lijstje, boven } = verdeelMaten(k);
    const uit = [];
    if (boven.length) {
      const p = el('p', 'maten-boven', 'Boven je budget: ');
      boven.forEach((o, n) => { if (n) p.append(' · '); p.append(el('span', 'nowrap', ...maatDelen(pad, o))); });
      uit.push(p);
    }
    // Een grotere fles die minder kost dan een kleinere leest als een fout; zeg dat het zo is.
    if (lijstje.some((x, n) => lijstje.slice(n + 1).some(y => y.m.prijs < x.m.prijs))) {
      uit.push(el('p', 'maten-noot', 'De grotere fles is op dit moment goedkoper.'));
    }
    return uit;
  }
  function koopMeta(pad) {
    return el('p', 'koop-detail', eng(pad + '.koop.winkel', 'tekst'), ', levertijd ', eng(pad + '.koop.levertijd', 'tekst'),
      ', prijs van ', eng(pad + '.koop.bijgewerkt', 'datum'), '.');
  }
  function koopLink(k, cls, tekst) {
    const l = el('a', cls, tekst || 'Bekijk bij ' + k.winkel);
    l.href = k.maat.url;
    l.target = '_blank';
    l.rel = 'sponsored nofollow noopener';
    return l;
  }
  /* De regel over commissie: één keer, direct onder de eerste koopknop. */
  function verdienNoot() {
    const link = el('a', 'tekstlink', 'Hoe wij rekenen en verdienen');
    link.href = W.cfg.hoeHetWerkt || '../hoe-het-werkt/index.html';
    return el('p', 'verdien-noot', 'Via deze knop krijgen wij een kleine commissie van de winkel. ' +
      'Jij betaalt niets extra, en de commissie telt niet mee in de volgorde. ', link);
  }
  function koopBlok(k, pad, eerste) {
    const box = el('div', 'koop');
    const lijst = prijsLijst(k, pad);
    if (lijst) box.append(lijst);
    box.append(koopLink(k, eerste ? 'btn btn-primary koop-knop' : 'btn btn-primary koop-knop koop-knop--klein'));
    const onder = el('div', 'koop-onder', ...prijsNoten(k, pad), koopMeta(pad));
    if (eerste) onder.append(verdienNoot());
    box.append(onder);
    return box;
  }

  /* Waarom deze (hoofdkaart): hooguit drie redenen en één voorbehoud, met de tekst uit de engine.
     Redenen: de criteria met de meeste punten die grotendeels passen (score vanaf 0,75).
     Voorbehoud: het criterium met het grootste verlies, alleen als er verlies is.
     De belangrijkste reden en het voorbehoud staan bovenaan de kaart, de rest onder de knop. */
  function redenLijsten(t, pad) {
    const crit = t.criteria.map((c, j) => ({ c, j }));
    let vb = null;
    crit.forEach(o => { const v = o.c.gewicht - o.c.punten; if (v > 1e-9 && (!vb || v > vb.c.gewicht - vb.c.punten)) vb = o; });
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
    return { hoofd, rest: rest.children.length ? rest : null };
  }
  /* Kaart 2 en 3: alleen de criteria waar de punten afwijken van nummer 1, in woorden.
     Of het meer of minder is volgt uit de punten van de engine; de cijfers staan in "Zo is dit gewogen". */
  function verschillen(t, pad) {
    const eerste = u().top[0];
    const ul = el('ul', 'redenen');
    t.criteria.forEach((c, j) => {
      const ref = eerste.criteria.find(x => x.sleutel === c.sleutel);
      if (ref && Math.abs(ref.punten - c.punten) < 1e-9) return;
      const minder = ref && c.punten < ref.punten;
      const li = el('li', 'reden' + (minder ? ' reden--voorbehoud' : ''), eng(pad + '.criteria.' + j + '.tekst', 'tekst'));
      if (ref) li.append(el('span', 'reden-vgl', (minder ? 'Minder' : 'Meer') + ' punten dan ', eng('parfums.' + eerste.id + '.naam', 'tekst')));
      ul.append(li);
    });
    if (!ul.children.length) ul.append(el('li', 'reden', 'Op elk criterium dezelfde punten.'));
    return ul;
  }
  /* De volledige weging, uitklapbaar: elk criterium een eigen regel met zijn punten. */
  function weging(t, pad) {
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
    d.append(el('summary', '', el('span', '', 'Zo is dit gewogen'), el('span', 'sum-pijl')), ul);
    if (!u().weinigInfo) d.append(el('p', 'wl-noot', 'Het percentage is het deel van de ', eng('maximum', 'int'), ' punten, naar beneden afgerond.'));
    return d;
  }

  /* De hoofdkaart. Op mobiel van boven naar beneden: foto, naam (de kop van de pagina), merk,
     hoe het ruikt, score, de belangrijkste reden met het voorbehoud, prijs, knop, commissie;
     daarna de overige redenen en de weging. Op desktop staat de foto links en de rest rechts. */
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
    const r = redenLijsten(t, pad);
    const inhoud = el('div', 'kaart-inhoud');
    if (t.percentage != null && t.percentage < 50 && !u().weinigInfo) inhoud.append(el('p', 'deels', 'Haalt minder dan de helft van de punten.'));
    inhoud.append(el('div', 'kaart-buis', buis(t, 'buis--groot'), W.balkLegenda(t.criteria)));
    inhoud.append(r.hoofd);
    if (t.koop) inhoud.append(koopBlok(t.koop, pad, true));
    if (p.beschrijving) inhoud.append(el('div', 'geur-blok', el('h2', 'waarom-kop', 'Zo ruikt het'), eng('parfums.' + t.id + '.beschrijving', 'tekst', 'geur-zin', 'p')));
    const waarom = el('div', 'waarom-blok');
    if (r.rest) waarom.append(el('h2', 'waarom-kop', 'Wat ook past'), r.rest);
    waarom.append(weging(t, pad));
    inhoud.append(waarom);
    art.append(label, el('div', 'kaart-beeld', foto(t.id, true), famLabel(t.id)), kern, inhoud);
    return art;
  }
  const STER = '<path d="M12 3.4l2.5 5.5 6 .6-4.5 4.1 1.3 5.9L12 16.4l-5.3 3.1 1.3-5.9L3.5 9.5l6-.6z" fill="currentColor"/>';
  /* Familie als druppel in de kleur, met de naam uit de gegevens. */
  function famLabel(id) {
    return el('p', 'fam-label', el('i', 'fam-druppel ' + fam(id)), eng('parfums.' + id + '.familie_hoofd', 'tekst'));
  }
  /* Kaart 2 en 3: kleiner, met wat er anders is dan nummer 1. */
  function kaart(t, i) {
    const p = parfum(t.id);
    const pad = 'top.' + i;
    const art = el('article', 'kaart kaart--rest ' + fam(t.id));
    art.dataset.id = t.id;
    const kern = el('div', 'kaart-kern');
    const gl = gelijkMet(u().top, i, true);
    if (gl) kern.append(gl);
    const rang = el('span', 'rang', String(i + 1));
    rang.dataset.vast = 'rang';
    kern.append(el('p', 'kaart-rang', rang, el('i', 'fam-druppel ' + fam(t.id)), eng('parfums.' + t.id + '.familie_hoofd', 'tekst')),
      eng('parfums.' + t.id + '.naam', 'tekst', 'kaart-naam', 'h3'), el('p', 'merk', merkConc(p)), scoreBlok(t, pad, false), buis(t, 'buis--klein'));
    art.append(el('div', 'kaart-kop', foto(t.id, false), kern));
    if (p.beschrijving) art.append(eng('parfums.' + t.id + '.beschrijving', 'tekst', 'geur-zin', 'p'));
    if (t.percentage != null && t.percentage < 50 && !u().weinigInfo) art.append(el('p', 'deels', 'Haalt minder dan de helft van de punten.'));
    art.append(el('div', 'waarom-blok', el('p', 'waarom-kop', 'Vergeleken met ', eng('parfums.' + u().top[0].id + '.naam', 'tekst')), verschillen(t, pad), weging(t, pad)));
    if (t.koop) art.append(koopBlok(t.koop, pad, false));
    return art;
  }

  /* Minder sterke matches: te koop, maar onder de helft van de punten. Compact, geen zware knop. */
  function zwakkeRij(t, i) {
    const p = parfum(t.id);
    const pad = 'top.' + i;
    const li = el('li', 'zwak');
    li.append(
      el('div', 'zwak-kop',
        el('div', '', eng('parfums.' + t.id + '.naam', 'tekst', 'rij-naam'), el('span', 'rij-sub', merkConc(p)), gelijkMet(u().top, i)),
        kortScore(pad)),
      verschillen(t, pad));
    if (t.koop) li.append(el('div', 'zwak-koop', prijsLijst(t.koop, pad) || '', koopLink(t.koop, 'btn btn-primary koop-knop koop-knop--klein')));
    return li;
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
  function tipRij(t, pad) {
    const p = parfum(t.id);
    const sub = el('span', 'rij-sub', merkConc(p));
    if (t.prijsklasse) { sub.append(', prijsklasse '); sub.append(eng(pad + '.prijsklasse', 'tekst')); }
    const li = el('li', 'rij', eng('parfums.' + t.id + '.naam', 'tekst', 'rij-naam'), sub);
    const j = t.criteria.findIndex(c => c.sleutel === 'gelijkenis');
    if (j > -1) li.append(eng(pad + '.criteria.' + j + '.tekst', 'tekst', 'rij-sub rij-sub--reden'));
    return li;
  }
  /* Dezelfde geur in een andere concentratie: als kaart direct onder de hoofdkaart wanneer er een
     maat binnen het budget te koop is; anders klein onderaan. */
  function zelfdeAlsKaart(z) {
    const b = a().budgetMax;
    return !!(z.koop && z.koop.maten.some(m => b == null || m.prijs <= b));
  }
  function zelfdeKaart(z, i) {
    const pad = 'zelfdeGeur.' + i;
    return el('article', 'kaart kaart--zelfde ' + fam(u().referenties[0] ? u().referenties[0].id : ''),
      el('div', 'zelfde-tekst',
        el('p', 'kaart-label kaart-label--stil', 'Dezelfde geur, andere concentratie'),
        eng(pad + '.naam', 'tekst', 'kaart-naam', 'h3'),
        el('p', 'merk', z.merk + ', ' + z.concentratie),
        el('p', 'zelfde-zin', 'De geur die ' + hijZij() + ' al kent, in een andere concentratie. Deze staat buiten de score.')),
      koopBlok(z.koop, pad, false));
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
    delen.filter(([, , d]) => d[0] !== 'Weet ik niet').forEach(([, , d], i) => {
      if (i) regel.append(el('span', 'uk-punt', ' · '));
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

  function render() {
    const uu = u();
    const res = el('section', 'uitkomst');
    res.id = 'resultaat';
    const wrap = el('div', 'uk-wrap');
    res.append(wrap);
    wrap.append(antwoordBlok());

    const top3 = uu.top.slice(0, 3);
    let sterk = top3.filter(t => t.percentage >= 50 || uu.weinigInfo).length;
    if (sterk === 0 && top3.length) sterk = 1;
    // een gelijke stand niet over twee vormen verdelen
    while (sterk < top3.length && top3[sterk].gelijkeStand && top3[sterk - 1].gelijkeStand && top3[sterk].percentage === top3[sterk - 1].percentage) sterk++;

    // Zwakke gevallen: de uitleg staat vóór de kaart, direct onder de antwoordregel.
    if (uu.weinigInfo) {
      const vulAan = el('button', 'tekstlink tekstlink--knop', 'vul meer in');
      vulAan.type = 'button';
      vulAan.addEventListener('click', () => W.openWijzig());
      wrap.append(el('p', 'melding melding--boven', 'We hadden nog weinig om op te wegen (', eng('maximum', 'int'),
        ' punten in totaal), dus de keuze is nog breed. Een geur die ' + hijZij() + ' al kent of een karakter maakt de uitkomst scherper: ', vulAan, '.'));
    } else if (top3[0] && top3[0].percentage < 70) {
      wrap.append(el('p', 'melding melding--boven', 'Geen van de parfums past op alles. Deze komt het dichtst bij.'));
    }
    const secTop = el('section', 'top');
    secTop.setAttribute('aria-labelledby', 'kop-top');
    if (!top3.length) {
      const h1 = el('h1', 'uk-titel', 'We vonden niets dat direct te koop is');
      h1.id = 'kop-top';
      h1.tabIndex = -1;
      secTop.append(h1, el('p', 'melding', 'Binnen deze antwoorden is niets direct te koop. Een ruimer budget of een andere keuze bij voor wie helpt meestal.'));
    } else {
      secTop.append(hoofdKaart(top3[0]));
      uu.zelfdeGeur.forEach((z, j) => { if (zelfdeAlsKaart(z)) secTop.append(zelfdeKaart(z, j)); });
    }
    secTop.append(trechterBlok());

    if (sterk > 1) {
      const kaarten = el('div', 'kaarten');
      top3.slice(1, sterk).forEach((t, k) => kaarten.append(kaart(t, k + 1)));
      secTop.append(el('div', 'ook', el('h2', 'sub-kop', 'Ook direct te koop'), kaarten));
    }
    if (sterk < top3.length) {
      const ul = el('ul', 'zwakken');
      top3.slice(sterk).forEach((t, k) => ul.append(zwakkeRij(t, sterk + k)));
      secTop.append(el('div', 'zwak-groep', el('h2', 'sub-kop', 'Minder sterke matches'),
        el('p', 'groep-noot', 'Ook direct te koop, maar ze halen minder dan de helft van de punten.'), ul));
    }
    // Eén rustige regel over de weging.
    if (uu.top[0]) {
      const w = el('p', 'weging-noot', 'Zo wegen wij, en dat is onze keuze: ');
      uu.top[0].criteria.forEach((c, j) => {
        if (j) w.append(', ');
        const n = W.criteriumNaam(c);
        w.append(n.charAt(0).toLowerCase() + n.slice(1) + ' ', eng('top.0.criteria.' + j + '.gewicht'));
      });
      if (uu.weinigInfo) w.append('. Samen ', eng('maximum'), ' punten.');
      else w.append('. Het percentage is het deel van de ', eng('maximum'), ' punten, naar beneden afgerond.');
      secTop.append(w);
    }
    wrap.append(secTop);

    // Geen prijs gevonden: ingeklapt, met het aantal in de kop.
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

    const extra = el('div', 'extra');
    if (uu.tips.length) {
      const ul = el('ul', 'rijen');
      uu.tips.forEach((t, i) => ul.append(tipRij(t, 'tips.' + i)));
      const ri = Math.max(0, uu.referenties.findIndex(r => r.id === uu.tips[0].alternatiefVoor));
      extra.append(el('section', '', el('h2', 'sub-kop', 'Voordelig alternatief'),
        el('p', 'groep-noot', 'Als cadeau zetten we voordelige alternatieven niet bovenaan, ook als ze hoog scoren. Deze lijken het meest op ',
          eng('referenties.' + ri + '.naam', 'tekst'), '.'), ul));
    }
    // Staat er al een kaart met dezelfde geur binnen budget, dan herhalen we de duurdere varianten niet.
    const kaartGetoond = top3.length > 0 && uu.zelfdeGeur.some(zelfdeAlsKaart);
    const overigeZelfde = kaartGetoond ? [] : uu.zelfdeGeur.map((z, i) => ({ z, i }));
    if (overigeZelfde.length) {
      const ul = el('ul', 'rijen');
      overigeZelfde.forEach(({ z, i }) => {
        const pad = 'zelfdeGeur.' + i;
        const li = el('li', 'rij rij--zelfde', eng(pad + '.naam', 'tekst', 'rij-naam'),
          el('span', 'rij-sub', z.merk + ', ' + z.concentratie + (z.koop ? '' : ', geen prijs gevonden')));
        if (z.koop) li.append(el('div', 'rij-maten', prijsLijst(z.koop, pad) || el('div', '', ...prijsNoten(z.koop, pad)), koopLink(z.koop, 'btn btn-primary koop-knop koop-knop--klein')));
        ul.append(li);
      });
      extra.append(el('section', '', el('h2', 'sub-kop', 'Dezelfde geur, andere concentratie'),
        el('p', 'groep-noot', 'De geur die ' + hijZij() + ' al kent, in een andere concentratie.'), ul));
    }
    if (extra.childNodes.length) wrap.append(extra);

    const opnieuw = el('button', 'btn btn-glas', 'Opnieuw beginnen');
    opnieuw.type = 'button';
    opnieuw.addEventListener('click', () => W.opnieuwBeginnen());
    const deel = el('button', 'stil deel-knop', 'Kopieer de link naar deze uitkomst');
    deel.type = 'button';
    deel.addEventListener('click', () => {
      const klaar = () => { deel.textContent = 'Link gekopieerd'; setTimeout(() => { deel.textContent = 'Kopieer de link naar deze uitkomst'; }, 2400); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(klaar, () => {});
    });
    wrap.append(el('div', 'acties', opnieuw, deel));
    return res;
  }

  W.uitkomst = { render };
})();
