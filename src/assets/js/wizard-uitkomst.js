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
  function foto(id, groot) {
    const p = parfum(id);
    const fb = (W.cfg.img || '../assets/img/') + (p.geslacht === 'heren' ? 'fallback-heren.jpg' : 'fallback-dames.jpg');
    const box = el('div', 'kaart-foto' + (groot ? ' kaart-foto--groot' : ''));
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
     Dezelfde balk als in het rekenmoment. */
  function segBalk(t, cls) {
    const s = el('div', 'seg' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    t.criteria.forEach(c => {
      const v = el('span', 'seg-vak');
      v.style.setProperty('--g', c.gewicht);
      const i = el('i');
      i.style.transform = 'scaleX(' + c.score + ')';
      v.append(i);
      s.append(v);
    });
    return s;
  }
  W.segBalk = segBalk;

  /* Score: het percentage staat nooit los van "x van y punten". Bij weinig informatie geen
     groot percentage, maar in gewone tekst hoeveel van de punten het parfum haalt. */
  function scoreBlok(t, pad, groot) {
    const pnt = [eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten'];
    if (u().weinigInfo) {
      const zin = t.percentage === 100 ? 'Past bij alles wat we weten' : t.percentage > 0 ? 'Past bij een deel van wat we weten' : 'Past niet bij wat we weten';
      return el('p', 'score-zin', zin + ' (', ...pnt, ')');
    }
    return el('div', 'score' + (groot ? ' score--groot' : ''), eng(pad + '.percentage', 'pct', 'pct'), el('span', 'pnt', ...pnt));
  }
  function kortScore(pad) {
    if (u().weinigInfo) return el('span', 'rij-pct rij-pct--pnt', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten');
    return el('span', 'rij-pct', eng(pad + '.percentage', 'pct'),
      el('small', '', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten'));
  }

  /* Gelijke stand: het label staat alleen op het parfum dat gelijk staat met zijn voorganger. */
  function gelijkMet(lijst, i, groot) {
    const t = lijst[i];
    if (!t || !t.gelijkMetVorige || i === 0) return null;
    return el(groot ? 'p' : 'span', groot ? 'kaart-label kaart-label--gelijk' : 'tag tag--gelijk',
      groot ? 'Zelfde score als ' : 'zelfde score als ', eng('parfums.' + lijst[i - 1].id + '.naam', 'tekst'));
  }

  /* Prijzen: elke prijs met zijn maat. Maten boven het budget samen op één rustige regel. */
  function maten(k, pad) {
    const budget = a().budgetMax;
    const lijstje = k.maten.map((m, i) => ({ m, i })).sort((x, y) => x.m.ml - y.m.ml);
    const binnen = lijstje.filter(o => budget == null || o.m.prijs <= budget);
    const boven = lijstje.filter(o => budget != null && o.m.prijs > budget);
    const maat = o => { const mp = pad + '.koop.maten.' + o.i; return [eng(mp + '.ml', 'ml', 'maat-ml'), ' ', eng(mp + '.prijs', 'euro', 'maat-prijs')]; };
    const box = el('div', 'prijzen');
    if (binnen.length) {
      const ul = el('ul', 'maten');
      binnen.forEach(o => ul.append(el('li', '', ...maat(o))));
      box.append(ul);
    }
    if (boven.length) {
      const p = el('p', 'maten-boven', 'Boven je budget: ');
      boven.forEach((o, n) => { if (n) p.append(' · '); p.append(el('span', 'nowrap', ...maat(o))); });
      box.append(p);
    }
    // Een grotere fles die minder kost dan een kleinere leest als een fout; zeg dat het klopt.
    if (lijstje.some((x, n) => lijstje.slice(n + 1).some(y => y.m.prijs < x.m.prijs))) {
      box.append(el('p', 'maten-noot', 'Klopt: de grotere fles is nu goedkoper.'));
    }
    return box;
  }
  function koopMeta(pad) {
    return el('p', 'koop-detail', eng(pad + '.koop.winkel', 'tekst'), ', levertijd ', eng(pad + '.koop.levertijd', 'tekst'),
      ', prijs van ', eng(pad + '.koop.bijgewerkt', 'datum'));
  }
  function koopLink(k, cls, tekst) {
    const l = el('a', cls, tekst || 'Bekijk bij ' + k.winkel);
    l.href = k.maat.url;
    l.target = '_blank';
    l.rel = 'sponsored nofollow noopener';
    return l;
  }

  /* Waarom deze (hoofdkaart): hooguit drie redenen en één voorbehoud, met de tekst uit de engine.
     Redenen: de criteria met de meeste punten die grotendeels passen (score vanaf 0,75).
     Voorbehoud: het criterium met het grootste verlies, alleen als er verlies is. */
  function redenen(t, pad) {
    const crit = t.criteria.map((c, j) => ({ c, j }));
    let vb = null;
    crit.forEach(o => { const v = o.c.gewicht - o.c.punten; if (v > 1e-9 && (!vb || v > vb.c.gewicht - vb.c.punten)) vb = o; });
    const vol = o => o.c.score >= 0.75;
    const opPunten = (x, y) => y.c.punten - x.c.punten || x.j - y.j;
    let top = crit.filter(o => o !== vb && o.c.punten > 0 && vol(o)).sort(opPunten).slice(0, 3);
    if (!top.length) top = crit.filter(o => o !== vb && o.c.punten > 0).sort(opPunten).slice(0, 1);
    const ul = el('ul', 'redenen');
    top.forEach(o => ul.append(el('li', 'reden' + (vol(o) ? '' : ' reden--voorbehoud'), eng(pad + '.criteria.' + o.j + '.tekst', 'tekst'))));
    if (vb) ul.append(el('li', 'reden reden--voorbehoud', eng(pad + '.criteria.' + vb.j + '.tekst', 'tekst')));
    return ul;
  }
  /* Kaart 2 en 3: alleen de criteria waar de punten afwijken van nummer 1. */
  function verschillen(t, pad) {
    const eerste = u().top[0];
    const ul = el('ul', 'redenen');
    t.criteria.forEach((c, j) => {
      const r = eerste.criteria.findIndex(x => x.sleutel === c.sleutel);
      const ref = eerste.criteria[r];
      if (ref && Math.abs(ref.punten - c.punten) < 1e-9) return;
      const cp = pad + '.criteria.' + j;
      const minder = ref && c.punten < ref.punten;
      const pnt = el('span', 'reden-pnt', eng(cp + '.punten', 'punten'), ' van ', eng(cp + '.gewicht', 'int'), ' punten');
      if (ref) pnt.append(', ', eng('parfums.' + eerste.id + '.naam', 'tekst'), ' ', eng('top.0.criteria.' + r + '.punten', 'punten'));
      ul.append(el('li', 'reden' + (minder ? ' reden--voorbehoud' : ''), eng(cp + '.tekst', 'tekst'), ' ', pnt));
    });
    if (!ul.children.length) ul.append(el('li', 'reden', 'Op elk criterium dezelfde punten.'));
    return ul;
  }
  /* De volledige weging, uitklapbaar. */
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
        el('div', 'wl-kop', el('span', 'wl-naam', W.criteriumNaam(c)), el('span', 'w-pnt', el('b', '', eng(cp + '.punten', 'punten')), ' / ', eng(cp + '.gewicht', 'int'))),
        spoor, eng(cp + '.tekst', 'tekst', 'wl-tekst')));
    });
    d.append(el('summary', '', el('span', '', 'Zo is dit gewogen'), el('span', 'sum-pijl')), ul);
    return d;
  }

  function kaart(t, i) {
    const p = parfum(t.id);
    const pad = 'top.' + i;
    const eerste = i === 0;
    const art = el('article', 'kaart ' + (eerste ? 'kaart--eerste' : 'kaart--rest'));
    art.dataset.id = t.id;
    const gl = gelijkMet(u().top, i, true);
    // Het label van kaart 1 staat boven de kop over de volle breedte, zodat het nooit tegen de score botst.
    if (eerste && !gl) art.append(el('p', 'kaart-label kaart-label--boven', 'Hoogste score, direct te koop'));
    const kern = el('div', 'kaart-kern');
    if (gl) kern.append(gl);
    kern.append(eng('parfums.' + t.id + '.naam', 'tekst', 'kaart-naam', 'h2'), el('p', 'merk', merkConc(p)), scoreBlok(t, pad, eerste));
    art.append(el('div', 'kaart-kop', foto(t.id, eerste), kern));
    if (t.percentage != null && t.percentage < 50 && !u().weinigInfo) art.append(el('p', 'deels', 'Haalt minder dan de helft van de punten.'));
    const waaromKop = eerste ? el('h3', 'waarom-kop', 'Waarom deze') : el('h3', 'waarom-kop', 'Anders dan ', eng('parfums.' + u().top[0].id + '.naam', 'tekst'));
    art.append(el('div', 'waarom-blok', waaromKop, segBalk(t, 'seg--kaart'), eerste ? redenen(t, pad) : verschillen(t, pad), weging(t, pad)));
    if (t.koop) art.append(el('div', 'koop', maten(t.koop, pad), koopMeta(pad), koopLink(t.koop, eerste ? 'knop koop-knop' : 'knop knop--stil koop-knop')));
    if (p.beschrijving) art.append(el('p', 'geur', el('span', 'geur-lbl', 'Hoe het ruikt. '), eng('parfums.' + t.id + '.beschrijving', 'tekst')));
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
      segBalk(t, 'seg--klein'),
      verschillen(t, pad));
    if (t.koop) li.append(el('div', 'zwak-koop', maten(t.koop, pad), koopLink(t.koop, 'tekstlink')));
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
    return el('article', 'kaart kaart--zelfde',
      el('div', 'zelfde-tekst',
        el('p', 'kaart-label kaart-label--stil', 'Dezelfde geur, andere concentratie'),
        eng(pad + '.naam', 'tekst', 'kaart-naam', 'h2'),
        el('p', 'merk', z.merk + ', ' + z.concentratie),
        el('p', 'zelfde-zin', 'De geur die ' + hijZij() + ' al kent, in een andere concentratie. Deze staat buiten de score.')),
      el('div', 'koop', maten(z.koop, pad), koopMeta(pad), koopLink(z.koop, 'knop knop--stil koop-knop')));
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
    knop.addEventListener('click', () => {
      const open = lijst.hidden;
      lijst.hidden = !open;
      knop.setAttribute('aria-expanded', String(open));
      knop.textContent = open ? 'Klaar' : 'Wijzig';
      if (open && lijst.animate && !W.reduced()) lijst.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
    return el('div', 'uk-antwoorden', el('div', 'uk-regel-rij', regel, knop), lijst);
  }

  function render() {
    const uu = u();
    const tr = uu.trechter;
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
    const h1 = el('h1', 'uk-titel', !top3.length ? 'We vonden niets dat direct te koop is' : sterk === 1 ? 'Beste match die je direct kunt kopen' : 'Beste matches die je direct kunt kopen');
    h1.id = 'kop-top';
    h1.tabIndex = -1;

    // De trechter in één zin; dezelfde vier aantallen als in het rekenmoment.
    const samen = el('p', 'res-samen', 'Van de ', eng('trechter.totaal', 'int', 'mono'), ' parfums wegen we er ', eng('trechter.kandidaten', 'int', 'mono'), ' ', W.voorWie());
    const apart = [];
    if (uu.referenties.length) apart.push([(uu.referenties.length > 1 ? 'de geuren die ' : 'de geur die ') + hijZij() + ' al kent']);
    if (tr.apartGezet.zelfdeGeur) apart.push([eng('trechter.apartGezet.zelfdeGeur', 'int', 'mono'), tr.apartGezet.zelfdeGeur === 1 ? ' andere concentratie daarvan' : ' andere concentraties daarvan']);
    if (tr.apartGezet.alternatieven) apart.push([eng('trechter.apartGezet.alternatieven', 'int', 'mono'), ' voordelige alternatieven']);
    if (apart.length) {
      samen.append(', zonder ');
      apart.forEach((x, i) => { if (i) samen.append(i === apart.length - 1 ? ' en ' : ', '); samen.append(...x); });
    }
    samen.append('. ');
    if (a().budgetMax != null) {
      samen.append(eng('trechter.binnenBudget', 'int', 'mono'), tr.binnenBudget === 1 ? ' past in je budget en ' : ' passen in je budget en ', eng('trechter.teKoop', 'int', 'mono'),
        tr.teKoop === 1 ? ' is direct te koop.' : ' zijn direct te koop.');
    } else {
      samen.append(eng('trechter.teKoop', 'int', 'mono'), tr.teKoop === 1 ? ' daarvan is direct te koop.' : ' daarvan zijn direct te koop.');
    }
    const kop = el('header', 'uk-kop', h1, samen);
    if (uu.weinigInfo) {
      kop.append(el('p', 'melding', 'We hadden nog weinig om op te wegen (', eng('maximum', 'int'),
        ' punten in totaal), dus de keuze is nog breed. Een geur die ' + hijZij() + ' al kent of een karakter maakt de uitkomst scherper.'));
    }
    if (!top3.length) kop.append(el('p', 'melding', 'Binnen deze antwoorden is niets direct te koop. Een ruimer budget of een andere keuze bij voor wie helpt meestal.'));
    wrap.append(kop);

    const kaarten = el('div', 'kaarten');
    top3.slice(0, sterk).forEach((t, i) => {
      kaarten.append(kaart(t, i));
      if (i === 0) uu.zelfdeGeur.forEach((z, j) => { if (zelfdeAlsKaart(z)) kaarten.append(zelfdeKaart(z, j)); });
    });
    const secTop = el('section', 'top', kaarten);
    secTop.setAttribute('aria-labelledby', 'kop-top');
    // De regel over commissie: één keer, voor de eerste koopknop, alleen als er een kooplink staat.
    if (kaarten.querySelector('a[rel~="sponsored"]')) {
      const link = el('a', 'tekstlink', 'Hoe wij rekenen en verdienen');
      link.href = W.cfg.hoeHetWerkt || '../hoe-het-werkt/index.html';
      secTop.insertBefore(el('p', 'verdien-noot', 'Via een koopknop krijgen wij een kleine commissie van de winkel. ' +
        'Jij betaalt niets extra, en de commissie telt niet mee in de volgorde. ', link), kaarten);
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
      else w.append('. Het percentage is het deel van de ', eng('maximum'), ' punten.');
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
          ' hoger dan de bovenste kaart, maar we vonden er geen winkel met een prijs voor. Daarom ' + (hoger.length > 1 ? 'staan ze' : 'staat hij') + ' niet bovenaan.'));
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
        if (z.koop) li.append(el('div', 'rij-maten', maten(z.koop, pad), koopLink(z.koop, 'tekstlink')));
        ul.append(li);
      });
      extra.append(el('section', '', el('h2', 'sub-kop', 'Dezelfde geur, andere concentratie'),
        el('p', 'groep-noot', 'De geur die ' + hijZij() + ' al kent, in een andere concentratie.'), ul));
    }
    if (extra.childNodes.length) wrap.append(extra);

    const opnieuw = el('button', 'knop knop--stil', 'Opnieuw beginnen');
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
