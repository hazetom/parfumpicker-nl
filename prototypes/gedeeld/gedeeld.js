/* Gedeeld voor beide prototypes: data laden, getallen met herkomst, beginscherm,
   resultaatscherm en de regie van het rekenmoment (spelen, overslaan, herhalen,
   reduced motion).

   Herkomst van getallen: elk getal staat in een element met data-engine="<pad>" en
   data-fmt="<opmaak>". Het pad is relatief aan `uitvoer`, behalve paden die met
   `scenario.`, `parfums.` of `families.` beginnen: die zijn relatief aan het hele
   voorbeeldbestand. capture.js controleert elk zo'n element tegen het JSON-bestand. */
(function () {
  'use strict';
  const PP = (window.PP = {});
  const params = new URLSearchParams(location.search);
  const sNr = /^\d{1,2}$/.test(params.get('s') || '') ? params.get('s') : '3';
  PP.scenarioNr = sNr;
  PP.framesModus = params.get('frames') === '1';
  const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  PP.reduced = () => rmQuery.matches;

  /* ---------- Opmaak ---------- */
  const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const F = {
    int: v => String(v),
    pct: v => v + '%',
    euro: v => '€ ' + Number(v).toFixed(2).replace('.', ','),
    euro0: v => '€ ' + String(v),
    punten: v => String(Math.round(v * 10) / 10).replace('.', ','),
    ml: v => v + ' ml',
    datum: v => { const [, m, d] = String(v).split('-').map(Number); return d + ' ' + MAANDEN[m - 1]; },
    tekst: v => String(v)
  };
  PP.fmt = F;

  PP.waarde = function (pad) {
    const delen = pad.split('.');
    let o = ['scenario', 'parfums', 'families'].includes(delen[0]) ? PP.data : PP.data.uitvoer;
    for (const d of delen) o = o == null ? undefined : o[d];
    return o;
  };

  /* ---------- DOM-hulpjes ---------- */
  function el(tag, cls, ...kids) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    for (const k of kids) if (k != null && k !== false) n.append(k);
    return n;
  }
  PP.el = el;
  /* Een getal of tekst uit de engine, met herkomst. */
  function eng(pad, fmt = 'int', cls, tag = 'span') {
    const n = el(tag, cls);
    n.dataset.engine = pad;
    n.dataset.fmt = fmt;
    n.textContent = F[fmt](PP.waarde(pad));
    return n;
  }
  PP.eng = eng;
  PP.clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  PP.ease = t => 1 - Math.pow(1 - t, 3);
  PP.easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  PP.lerp = (a, b, t) => a + (b - a) * t;

  const WOORDEN = ['geen', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'];
  PP.woord = n => WOORDEN[n] || String(n);
  PP.voorWie = () => ({ dames: 'voor haar', heren: 'voor hem' }[PP.data.scenario.antwoorden.voorWie] || 'voor iedereen');
  PP.parfum = id => PP.data.parfums[id] || { naam: id, merk: '', concentratie: '' };
  PP.fallback = () => '../../src/assets/img/' + (PP.data.scenario.antwoorden.voorWie === 'heren' ? 'fallback-heren.jpg' : 'fallback-dames.jpg');
  /* De vier tellers van de trechter, op elke plek dezelfde reeks. Zonder budget vervalt die stap. */
  PP.trechterReeks = function () {
    const r = [['trechter.totaal', 'alle parfums'], ['trechter.kandidaten', 'om te wegen']];
    if (PP.data.scenario.antwoorden.budgetMax != null) r.push(['trechter.binnenBudget', 'binnen budget']);
    r.push(['trechter.teKoop', 'direct te koop']);
    return r;
  };
  PP.criteriumNaam = function (c) {
    if (c.sleutel === 'gelijkenis') {
      const r = PP.data.uitvoer.referenties.find(x => x.id === c.met) || PP.data.uitvoer.referenties[0];
      return 'Lijkt op ' + (r ? r.naam : 'de bekende geur');
    }
    return { richting: 'Geurrichting', karakter: 'Karakter', sterkte: 'Sterkte', moment: 'Moment', seizoen: 'Seizoen' }[c.sleutel] || c.sleutel;
  };

  function foto(id) {
    const img = el('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onerror = function () { if (!this.dataset.fb) { this.dataset.fb = '1'; this.src = PP.fallback(); } };
    img.src = PP.parfum(id).foto || PP.fallback();
    return img;
  }

  /* ---------- Beginscherm ---------- */
  function lijst(arr) {
    const a = arr.map(x => String(x).replace(/_/g, ' en '));
    return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];
  }
  function renderBegin(root) {
    const a = PP.data.scenario.antwoorden;
    const u = PP.data.uitvoer;
    const rij = (lbl, val) => {
      const leeg = val == null;
      return el('li', '', el('span', 'lbl', lbl), el('span', 'val' + (leeg ? ' leeg' : ''), leeg ? 'niet gekozen' : val));
    };
    const ul = el('ul', 'antwoorden');
    const zij = a.voorWie === 'heren' ? 'Hij' : 'Ze';
    ul.append(rij(zij + ' draagt graag', u.referenties.length ? lijst(u.referenties.map(r => r.naam + ' van ' + r.merk)) : null));
    if (!u.referenties.length && a.richting) ul.append(rij('Geurrichting', a.richting));
    ul.append(rij('Karakter', a.karakter.length ? lijst(a.karakter) : null));
    ul.append(rij('Sterkte', a.sterkte || null));
    ul.append(rij('Moment', a.moment.length ? lijst(a.moment) : null));
    ul.append(rij('Seizoen', a.seizoen.length ? lijst(a.seizoen) : null));
    let budget = null;
    if (a.budgetMax != null) { budget = el('span', '', 'tot '); budget.append(eng('scenario.antwoorden.budgetMax', 'euro0')); }
    ul.append(rij('Budget', budget || 'geen grens'));

    const knop = el('button', 'knop', 'Bereken de beste match');
    knop.type = 'button';
    knop.id = 'bereken';
    knop.addEventListener('click', () => bereken(PP.metingen.length > 0));
    const noot = el('p', 'begin-noot', 'We wegen alle ', eng('trechter.totaal', 'int', 'mono'), ' parfums uit onze database.');

    const h1 = el('h1', '', a.cadeau ? 'Een cadeau ' + PP.voorWie() : 'Iets ' + PP.voorWie());
    h1.tabIndex = -1;
    root.append(el('div', 'wrap',
      el('div', 'merkje', el('i'), 'ParfumPicker'),
      el('p', 'eyebrow', 'Dit weten we'),
      h1, ul,
      el('div', 'begin-actie', knop, noot)));
  }

  /* ---------- Resultaat ---------- */
  const hijZij = () => (PP.data.scenario.antwoorden.voorWie === 'heren' ? 'hij' : 'ze');
  const merkConc = p => p.merk + (p.concentratie ? ', ' + p.concentratie : '');

  /* De gesegmenteerde balk: één vak per criterium, breedte = gewicht, vulling = score.
     Dezelfde balk als in het rekenmoment van B. */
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
  PP.segBalk = segBalk;

  /* Score: het percentage staat nooit los van "x van y punten". Bij weinig informatie geen
     groot percentage, maar in gewone tekst hoeveel van de punten het parfum haalt. */
  function scoreBlok(t, pad, groot) {
    const pnt = [eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten'];
    if (PP.data.uitvoer.weinigInfo) {
      const zin = t.percentage === 100 ? 'Past bij alles wat we weten' : t.percentage > 0 ? 'Past bij een deel van wat we weten' : 'Past niet bij wat we weten';
      return el('p', 'score-zin', zin + ' (', ...pnt, ')');
    }
    return el('div', 'score' + (groot ? ' score--groot' : ''), eng(pad + '.percentage', 'pct', 'pct'), el('span', 'pnt', ...pnt));
  }
  function kortScore(t, pad) {
    if (PP.data.uitvoer.weinigInfo) return el('span', 'rij-pct rij-pct--pnt', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten');
    return el('span', 'rij-pct', eng(pad + '.percentage', 'pct'),
      el('small', '', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten'));
  }

  /* Gelijke stand: het label staat alleen op het parfum dat gelijk staat met zijn voorganger
     (gelijkMetVorige) en noemt die voorganger. */
  function gelijkMet(lijst, i, groot) {
    const t = lijst[i];
    if (!t || !t.gelijkMetVorige || i === 0) return null;
    return el(groot ? 'p' : 'span', groot ? 'kaart-label kaart-label--gelijk' : 'tag tag--gelijk',
      groot ? 'Zelfde score als ' : 'zelfde score als ', eng('parfums.' + lijst[i - 1].id + '.naam', 'tekst'));
  }

  /* Prijzen: elke prijs met zijn maat, uit koop.maten. Maten boven het budget samen op één rustige regel. */
  function maten(k, pad) {
    const budget = PP.data.scenario.antwoorden.budgetMax;
    const lijstje = k.maten.map((m, i) => ({ m, i })).sort((a, b) => a.m.ml - b.m.ml);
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
    if (lijstje.some((a, n) => lijstje.slice(n + 1).some(b => b.m.prijs < a.m.prijs))) {
      box.append(el('p', 'maten-noot', 'Klopt: de grotere fles is nu goedkoper.'));
    }
    return box;
  }
  function koopMeta(pad) {
    return el('p', 'koop-detail', eng(pad + '.koop.winkel', 'tekst'), ', levertijd ', eng(pad + '.koop.levertijd', 'tekst'),
      ', prijs van ', eng(pad + '.koop.bijgewerkt', 'datum'));
  }
  function koopLink(k, cls, tekst) {
    const a = el('a', cls, tekst || 'Bekijk bij ' + k.winkel);
    a.href = k.maat.url;
    a.target = '_blank';
    a.rel = 'sponsored nofollow noopener';
    return a;
  }

  /* Waarom deze (hoofdkaart): hooguit drie redenen en één voorbehoud, alleen met de tekst uit de engine.
     Redenen: de criteria met de meeste punten. Voorbehoud: het criterium met het grootste verlies
     (gewicht min punten), alleen als er verlies is. */
  function redenen(t, pad) {
    const crit = t.criteria.map((c, j) => ({ c, j }));
    let vb = null;
    crit.forEach(o => { const v = o.c.gewicht - o.c.punten; if (v > 1e-9 && (!vb || v > vb.c.gewicht - vb.c.punten)) vb = o; });
    // Een criterium dat maar deels past leest in de engine-tekst als bezwaar ("iets minder sterk");
    // als reden tellen alleen criteria die grotendeels passen (score vanaf 0,75). De rest staat in de weging.
    const vol = o => o.c.score >= 0.75;
    const opPunten = (a, b) => b.c.punten - a.c.punten || a.j - b.j;
    let top = crit.filter(o => o !== vb && o.c.punten > 0 && vol(o)).sort(opPunten).slice(0, 3);
    if (!top.length) top = crit.filter(o => o !== vb && o.c.punten > 0).sort(opPunten).slice(0, 1);
    const ul = el('ul', 'redenen');
    top.forEach(o => ul.append(el('li', 'reden' + (vol(o) ? '' : ' reden--voorbehoud'), eng(pad + '.criteria.' + o.j + '.tekst', 'tekst'))));
    if (vb) ul.append(el('li', 'reden reden--voorbehoud', eng(pad + '.criteria.' + vb.j + '.tekst', 'tekst')));
    return ul;
  }
  /* Kaart 2 en 3: de gelijkenisregel en alleen de criteria waar de punten afwijken van nummer 1. */
  function verschillen(t, pad) {
    const eerste = PP.data.uitvoer.top[0];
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
        el('div', 'wl-kop', el('span', 'wl-naam', PP.criteriumNaam(c)), el('span', 'w-pnt', el('b', '', eng(cp + '.punten', 'punten')), ' / ', eng(cp + '.gewicht', 'int'))),
        spoor, eng(cp + '.tekst', 'tekst', 'wl-tekst')));
    });
    d.append(el('summary', '', el('span', '', 'Zo is dit gewogen'), el('span', 'sum-pijl')), ul);
    return d;
  }

  function kaart(t, i) {
    const p = PP.parfum(t.id);
    const pad = 'top.' + i;
    const eerste = i === 0;
    const naamBlok = el('div', 'kaart-naam');
    const gl = gelijkMet(PP.data.uitvoer.top, i, true);
    if (gl) naamBlok.append(gl);
    naamBlok.append(eng('parfums.' + t.id + '.naam', 'tekst', '', 'h3'), el('p', 'merk', merkConc(p)));
    const kop = el('div', 'kaart-kop', el('div', 'kaart-foto', foto(t.id)), naamBlok, scoreBlok(t, pad, eerste));

    const waarom = el('div', 'waarom-blok', eerste ? el('h4', 'waarom-kop', 'Waarom deze') : el('h4', 'waarom-kop', 'Anders dan ', eng('parfums.' + PP.data.uitvoer.top[0].id + '.naam', 'tekst')),
      segBalk(t, 'seg--kaart'), eerste ? redenen(t, pad) : verschillen(t, pad), weging(t, pad));
    const geur = p.beschrijving ? el('p', 'geur', el('span', 'geur-lbl', 'Hoe het ruikt. '), eng('parfums.' + t.id + '.beschrijving', 'tekst')) : null;

    const koop = el('div', 'koop');
    if (t.koop) koop.append(maten(t.koop, pad), koopMeta(pad), koopLink(t.koop, 'knop'));

    // Het label van kaart 1 staat boven de kop over de volle breedte, zodat het nooit tegen de score botst.
    if (eerste && !gl) kop.prepend(el('p', 'kaart-label kaart-label--boven', 'Hoogste score, direct te koop'));
    const art = el('article', 'kaart ' + (eerste ? 'kaart--eerste' : 'kaart--rest'), kop);
    if (t.percentage != null && t.percentage < 50 && !PP.data.uitvoer.weinigInfo) art.append(el('p', 'deels', 'Haalt minder dan de helft van de punten.'));
    art.append(waarom, koop);
    if (geur) art.append(geur);
    art.dataset.id = t.id;
    return art;
  }

  /* Minder sterke matches: te koop, maar onder de helft van de punten. Compact, geen zware knop. */
  function zwakkeRij(t, i) {
    const p = PP.parfum(t.id);
    const pad = 'top.' + i;
    const li = el('li', 'zwak');
    li.append(
      el('div', 'zwak-kop',
        el('div', '', eng('parfums.' + t.id + '.naam', 'tekst', 'rij-naam'), el('span', 'rij-sub', merkConc(p)), gelijkMet(PP.data.uitvoer.top, i)),
        kortScore(t, pad)),
      segBalk(t, 'seg--klein'),
      verschillen(t, pad));
    if (t.koop) li.append(el('div', 'zwak-koop', maten(t.koop, pad), koopLink(t.koop, 'tekstlink')));
    return li;
  }

  function compacteRij(t, pad, lijst, i) {
    const p = PP.parfum(t.id);
    const sub = el('span', 'rij-sub', merkConc(p));
    if (t.prijsklasse) { sub.append(', prijsklasse '); sub.append(eng(pad + '.prijsklasse', 'tekst')); }
    const g = lijst ? gelijkMet(lijst, i) : null;
    if (g) sub.append(g);
    return el('li', 'rij', eng('parfums.' + t.id + '.naam', 'tekst', 'rij-naam'), sub, kortScore(t, pad));
  }

  /* Een tip toont de gelijkenis in woorden en geen percentage: een hoger getal dan de hoofdkaart
     leest als "de goedkope past beter", terwijl we klonen bij een cadeau bewust niet bovenaan zetten. */
  function tipRij(t, pad) {
    const p = PP.parfum(t.id);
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
    const b = PP.data.scenario.antwoorden.budgetMax;
    return !!(z.koop && z.koop.maten.some(m => b == null || m.prijs <= b));
  }
  function zelfdeKaart(z, i) {
    const pad = 'zelfdeGeur.' + i;
    return el('article', 'kaart kaart--zelfde',
      el('div', 'zelfde-tekst',
        el('p', 'kaart-label kaart-label--stil', 'Dezelfde geur, andere concentratie'),
        eng(pad + '.naam', 'tekst', '', 'h3'),
        el('p', 'merk', z.merk + ', ' + z.concentratie),
        el('p', 'zelfde-zin', 'De geur die ' + hijZij() + ' al kent, in een andere concentratie. Deze staat buiten de score.')),
      el('div', 'koop', maten(z.koop, pad), koopMeta(pad), koopLink(z.koop, 'knop knop--stil')));
  }

  function renderResultaat(root) {
    const u = PP.data.uitvoer;
    const tr = u.trechter;
    const wrap = el('div', 'wrap');
    root.append(wrap);

    // Kop met de trechter in één zin; de aantallen tellen op (voor wie, kandidaten, budget, te koop).
    const kop = el('header', 'res-kop', el('p', 'eyebrow', 'Je uitkomst'));
    // Dezelfde vier aantallen als in het rekenmoment: totaal, om te wegen, binnen budget, direct te koop.
    const samen = el('p', 'res-samen', 'Van de ', eng('trechter.totaal', 'int', 'mono'), ' parfums wegen we er ', eng('trechter.kandidaten', 'int', 'mono'), ' ', PP.voorWie());
    const apart = [];
    if (u.referenties.length) apart.push([(u.referenties.length > 1 ? 'de geuren die ' : 'de geur die ') + hijZij() + ' al kent']);
    if (tr.apartGezet.zelfdeGeur) apart.push([eng('trechter.apartGezet.zelfdeGeur', 'int', 'mono'), tr.apartGezet.zelfdeGeur === 1 ? ' andere concentratie daarvan' : ' andere concentraties daarvan']);
    if (tr.apartGezet.alternatieven) apart.push([eng('trechter.apartGezet.alternatieven', 'int', 'mono'), ' voordelige alternatieven']);
    if (apart.length) {
      samen.append(', zonder ');
      apart.forEach((x, i) => { if (i) samen.append(i === apart.length - 1 ? ' en ' : ', '); samen.append(...x); });
    }
    samen.append('. ');
    if (PP.data.scenario.antwoorden.budgetMax != null) {
      samen.append(eng('trechter.binnenBudget', 'int', 'mono'), tr.binnenBudget === 1 ? ' past in je budget en ' : ' passen in je budget en ', eng('trechter.teKoop', 'int', 'mono'),
        tr.teKoop === 1 ? ' is direct te koop.' : ' zijn direct te koop.');
    } else {
      samen.append(eng('trechter.teKoop', 'int', 'mono'), tr.teKoop === 1 ? ' daarvan is direct te koop.' : ' daarvan zijn direct te koop.');
    }
    kop.append(samen);
    if (u.weinigInfo) {
      kop.append(el('p', 'melding', 'We hadden nog weinig om op te wegen (', eng('maximum', 'int'),
        ' punten in totaal), dus de keuze is nog breed. Een geur die ' + hijZij() + ' al kent of een karakter maakt de uitkomst scherper.'));
    }
    wrap.append(kop);

    // Kaarten: alleen matches vanaf de helft van de punten; de rest van de top drie compact.
    const top3 = u.top.slice(0, 3);
    let sterk = top3.filter(t => t.percentage >= 50 || u.weinigInfo).length;
    if (sterk === 0 && top3.length) sterk = 1;
    // een gelijke stand niet over twee vormen verdelen
    while (sterk < top3.length && top3[sterk].gelijkeStand && top3[sterk - 1].gelijkeStand && top3[sterk].percentage === top3[sterk - 1].percentage) sterk++;
    const h2 = el('h2', 'groep-kop', sterk === 1 ? 'Beste match die je direct kunt kopen' : 'Beste matches die je direct kunt kopen');
    h2.id = 'kop-top';
    h2.tabIndex = -1;
    const kaarten = el('div', 'kaarten');
    top3.slice(0, sterk).forEach((t, i) => {
      kaarten.append(kaart(t, i));
      if (i === 0) u.zelfdeGeur.forEach((z, j) => { if (zelfdeAlsKaart(z)) kaarten.append(zelfdeKaart(z, j)); });
    });
    const secTop = el('section', 'top', h2, kaarten);
    secTop.setAttribute('aria-labelledby', 'kop-top');
    if (sterk < top3.length) {
      const ul = el('ul', 'zwakken');
      top3.slice(sterk).forEach((t, k) => ul.append(zwakkeRij(t, sterk + k)));
      secTop.append(el('div', 'zwak-groep', el('h3', 'sub-kop', 'Minder sterke matches'),
        el('p', 'groep-noot', 'Ook direct te koop, maar ze halen minder dan de helft van de punten.'), ul));
    }
    // Eén rustige regel over de weging.
    if (u.top[0]) {
      const w = el('p', 'weging-noot', 'Zo wegen wij, en dat is onze keuze: ');
      u.top[0].criteria.forEach((c, j) => {
        if (j) w.append(', ');
        const n = PP.criteriumNaam(c);
        w.append(n.charAt(0).toLowerCase() + n.slice(1) + ' ', eng('top.0.criteria.' + j + '.gewicht'));
      });
      if (u.weinigInfo) w.append('. Samen ', eng('maximum'), ' punten.');
      else w.append('. Het percentage is het deel van de ', eng('maximum'), ' punten.');
      secTop.append(w);
    }
    wrap.append(secTop);
    // Voorstel voor Tom: één keer, onder de kop en voor de eerste koopknop, alleen als er een kooplink staat.
    if (secTop.querySelector('a[rel~="sponsored"]')) {
      const link = el('a', 'tekstlink', 'Hoe wij rekenen en verdienen');
      link.href = '#';
      secTop.insertBefore(el('p', 'verdien-noot', 'Via een koopknop krijgen wij een kleine commissie van de winkel. ' +
        'Jij betaalt niets extra, en de commissie telt niet mee in de volgorde. ', link), kaarten);
    }

    // Geen prijs gevonden: ingeklapt, met het aantal in de kop.
    if (u.zonderPrijs.length) {
      const sec = el('section', 'groep');
      const hoger = u.top[0] ? u.zonderPrijs.map((t, i) => ({ t, i })).filter(x => x.t.percentage > u.top[0].percentage) : [];
      if (hoger.length) {
        const eerste = hoger[0];
        sec.append(el('p', 'hoger-zin', eng('parfums.' + eerste.t.id + '.naam', 'tekst', 'nadruk'),
          hoger.length > 1 ? ' en enkele andere scoren' : ' scoort',
          ' hoger dan de bovenste kaart, maar we vonden er geen winkel met een prijs voor. Daarom ' + (hoger.length > 1 ? 'staan ze' : 'staat hij') + ' niet bovenaan.'));
      }
      const ul = el('ul', 'rijen');
      u.zonderPrijs.forEach((t, i) => ul.append(compacteRij(t, 'zonderPrijs.' + i, u.zonderPrijs, i)));
      const det = el('details', 'inklap');
      det.append(el('summary', '', el('span', 'sum-tekst', 'Geen prijs gevonden (', eng('zonderPrijs.length'), ')'), el('span', 'sum-pijl')),
        el('p', 'groep-noot', 'Op dezelfde manier gescoord, maar zonder winkel met een prijs. Je kunt ze zelf zoeken.'), ul);
      sec.append(det);
      wrap.append(sec);
    }

    const extra = el('div', 'extra');
    if (u.tips.length) {
      const ul = el('ul', 'rijen');
      u.tips.forEach((t, i) => ul.append(tipRij(t, 'tips.' + i)));
      const ri = Math.max(0, u.referenties.findIndex(r => r.id === u.tips[0].alternatiefVoor));
      extra.append(el('section', '', el('h3', '', 'Voordelig alternatief'),
        el('p', 'groep-noot', 'Als cadeau zetten we voordelige alternatieven niet bovenaan, ook als ze hoog scoren. Deze lijken het meest op ',
          eng('referenties.' + ri + '.naam', 'tekst'), '.'), ul));
    }
    // Staat er al een kaart met dezelfde geur binnen budget, dan herhalen we de duurdere varianten niet.
    const kaartGetoond = top3.length > 0 && u.zelfdeGeur.some(zelfdeAlsKaart);
    const overigeZelfde = kaartGetoond ? [] : u.zelfdeGeur.map((z, i) => ({ z, i }));
    if (overigeZelfde.length) {
      const ul = el('ul', 'rijen');
      overigeZelfde.forEach(({ z, i }) => {
        const pad = 'zelfdeGeur.' + i;
        const li = el('li', 'rij rij--zelfde', eng(pad + '.naam', 'tekst', 'rij-naam'),
          el('span', 'rij-sub', z.merk + ', ' + z.concentratie + (z.koop ? '' : ', geen prijs gevonden')));
        if (z.koop) li.append(el('div', 'rij-maten', maten(z.koop, pad), koopLink(z.koop, 'tekstlink')));
        ul.append(li);
      });
      extra.append(el('section', '', el('h3', '', 'Dezelfde geur, andere concentratie'),
        el('p', 'groep-noot', 'De geur die ' + hijZij() + ' al kent, in een andere concentratie.'), ul));
    }
    if (extra.childNodes.length) wrap.append(extra);

    const opnieuw = el('button', 'knop knop--klein', 'Opnieuw berekenen');
    opnieuw.type = 'button';
    opnieuw.addEventListener('click', () => bereken(true));
    const terug = el('button', 'knop knop--stil knop--klein', 'Antwoorden bekijken');
    terug.type = 'button';
    terug.addEventListener('click', naarBegin);
    wrap.append(el('div', 'acties', opnieuw, terug));

    const voet = el('nav', 'proto-voet');
    voet.dataset.proto = '1';
    voet.setAttribute('aria-label', 'Prototype: ander voorbeeld');
    voet.append('Prototype, voorbeeld: ');
    for (const n of ['1', '2', '3', '4']) {
      const a = el('a', '', 'scenario ' + n);
      a.href = '?s=' + n;
      if (n === sNr) a.setAttribute('aria-current', 'page');
      voet.append(a);
    }
    wrap.append(voet);
  }

  /* ---------- Regie ---------- */
  let beginEl, rekenEl, resEl, bgEl, balkEl, inhoudEl, podiumEl, meldEl, overslaanEl;
  let raf = 0, timer = 0, bezig = false, startT = 0, duur = 0, isHerhaling = false, soort = 'vol';
  const KORT = 900;
  PP.metingen = [];

  function meld(tekst) { meldEl.textContent = ''; setTimeout(() => { meldEl.textContent = tekst; }, 30); }

  function samenvatting() {
    const u = PP.data.uitvoer;
    const t = u.top[0];
    if (!t) return 'Klaar. We vonden niets dat direct te koop is.';
    const p = PP.parfum(t.id);
    const pnt = PP.fmt.punten(t.punten) + ' van ' + u.maximum + ' punten';
    let s = 'Klaar. Beste match die je direct kunt kopen: ' + p.naam + ' van ' + p.merk + ', ' +
      (u.weinigInfo ? pnt : t.percentage + ' procent, ' + pnt) + '.';
    if (u.weinigInfo) s += ' We hadden nog weinig informatie, dus de keuze is breed.';
    return s;
  }

  /* Bij een zwakke uitkomst geen opbouw en geen winnaar die omhoog schuift: dan de korte versie. */
  PP.zwak = () => { const u = PP.data.uitvoer; return !!(u.weinigInfo || !u.top[0] || u.top[0].percentage < 50); };

  function bereken(herhaling) {
    if (bezig) return;
    bezig = true;
    isHerhaling = !!herhaling;
    startT = performance.now();
    beginEl.hidden = true;
    resEl.hidden = false;
    resEl.setAttribute('aria-hidden', 'true');
    resEl.style.opacity = '0';
    resEl.style.transform = 'translateY(16px)';
    window.scrollTo(0, 0);
    rekenEl.hidden = false;
    document.body.classList.add('rekent');
    document.body.removeAttribute('data-klaar');
    bgEl.style.opacity = '1';
    balkEl.style.opacity = '1';
    inhoudEl.style.opacity = '1';
    PP.reken.opbouw(podiumEl, isHerhaling);
    overslaanEl.focus({ preventScroll: true });

    if (PP.reduced()) {
      soort = 'reduced';
      PP.reken.statisch();
      timer = setTimeout(klaar, 2600);
      return;
    }
    soort = isHerhaling || PP.zwak() ? 'kort' : 'vol';
    if (soort === 'kort') {
      // korte versie: het eindbeeld van het rekenmoment, even in beeld, dan het resultaat
      PP.reken.statisch();
      duur = KORT;
      PP.duur = duur;
      if (PP.framesModus) { tekenKort(0); PP.seek = tekenKort; return; }
      speel(tekenKort, null);
      return;
    }
    duur = PP.reken.duur();
    PP.duur = duur;
    PP.seek = teken;
    if (PP.framesModus) { teken(0); return; }
    const metVT = typeof document.startViewTransition === 'function' && typeof PP.reken.voorVT === 'function';
    speel(teken, metVT ? PP.reken.overgangStart() : null);
  }

  function speel(tekenFn, vtVanaf) {
    const t0 = performance.now();
    const loop = now => {
      const t = now - t0;
      if (vtVanaf != null && t >= vtVanaf) { viaViewTransition(); return; }
      if (t >= duur) { klaar(); return; }
      tekenFn(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  /* De winnende rij wordt de hoofdkaart: de browser morpht de ene naar de andere. */
  function viaViewTransition() {
    cancelAnimationFrame(raf);
    PP.reken.voorVT();
    let kaartEl = null;
    const vt = document.startViewTransition(() => {
      klaar(true);
      kaartEl = document.querySelector('#resultaat .kaart--eerste .kaart-kop');
      if (kaartEl) kaartEl.style.viewTransitionName = 'winnaar';
    });
    vt.finished.finally(() => {
      if (kaartEl) kaartEl.style.viewTransitionName = '';
      afronden(true);
    });
  }

  function teken(t) {
    PP.reken.render(t);
    const os = PP.reken.overgangStart();
    const p = PP.clamp((t - os) / (duur - os));
    // Eerst ruimt het rekenmoment op, daarna komt het resultaat; nooit twee lagen tekst tegelijk.
    const m = PP.reken.menging || { res: 0.4, bg: 0.3 };
    const e = PP.ease(PP.clamp((p - m.res) / (1 - m.res)));
    resEl.style.opacity = String(e);
    resEl.style.transform = 'translateY(' + ((1 - e) * 16).toFixed(2) + 'px)';
    bgEl.style.opacity = String(1 - PP.clamp((p - m.bg) / 0.5));
    balkEl.style.opacity = String(1 - PP.clamp(p * 3));
  }
  function tekenKort(t) {
    const a = Math.min(PP.ease(PP.clamp(t / 200)), 1 - PP.clamp((t - 470) / 200));
    inhoudEl.style.opacity = String(a);
    const e = PP.ease(PP.clamp((t - 520) / 360));
    resEl.style.opacity = String(e);
    resEl.style.transform = 'translateY(' + ((1 - e) * 12).toFixed(2) + 'px)';
    bgEl.style.opacity = String(1 - PP.clamp((t - 470) / 300));
  }
  PP.seek = teken;

  function klaar(viaVT) {
    if (!bezig) return;
    bezig = false;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    if (PP.reken.opruimen) PP.reken.opruimen();
    rekenEl.hidden = true;
    inhoudEl.style.opacity = '';
    document.body.classList.remove('rekent');
    resEl.style.opacity = '';
    resEl.style.transform = '';
    resEl.removeAttribute('aria-hidden');
    document.getElementById('kop-top').focus({ preventScroll: true });
    window.scrollTo(0, 0);
    meld(samenvatting());
    if (viaVT !== true) afronden(false);
  }
  function afronden(vt) {
    PP.metingen.push({ soort, herhaling: isHerhaling, viewTransition: vt, ms: Math.round(performance.now() - startT) });
    document.body.dataset.klaar = '1';
  }
  PP.klaar = klaar;

  function naarBegin() {
    resEl.hidden = true;
    beginEl.hidden = false;
    window.scrollTo(0, 0);
    beginEl.querySelector('h1').focus({ preventScroll: true });
  }

  PP.start = async function (maakReken) {
    const app = document.getElementById('app');
    try {
      const r = await fetch('../voorbeeld/scenario-' + sNr + '.json');
      if (!r.ok) throw new Error('status ' + r.status);
      PP.data = await r.json();
    } catch (e) {
      app.append(el('div', 'fout', el('p', '', 'Dit voorbeeld kon niet laden. Controleer of scenario ' + sNr + ' bestaat en of de map via een lokale server draait.')));
      return;
    }
    beginEl = el('section', 'begin');
    beginEl.id = 'begin';
    renderBegin(beginEl);

    rekenEl = el('section', 'reken');
    rekenEl.id = 'reken';
    rekenEl.hidden = true;
    rekenEl.setAttribute('aria-label', 'We rekenen');
    bgEl = el('div', 'reken-bg');
    overslaanEl = el('button', 'overslaan', 'Sla over');
    overslaanEl.type = 'button';
    balkEl = el('div', 'reken-balk', el('p', 'eyebrow', PP.reken_titel || 'We rekenen'), overslaanEl);
    podiumEl = el('div', 'reken-podium');
    inhoudEl = el('div', 'reken-inhoud', balkEl, podiumEl);
    rekenEl.append(bgEl, inhoudEl);
    rekenEl.addEventListener('click', () => { if (!PP.framesModus) klaar(); });

    resEl = el('section', 'resultaat');
    resEl.id = 'resultaat';
    resEl.hidden = true;
    renderResultaat(resEl);

    meldEl = el('div', 'sr-only');
    meldEl.setAttribute('aria-live', 'polite');
    meldEl.id = 'meld';
    app.append(beginEl, resEl, rekenEl, meldEl);

    document.addEventListener('keydown', e => { if (bezig && e.key === 'Escape' && !PP.framesModus) klaar(); });
    PP.reken = maakReken(PP);
    balkEl.firstChild.textContent = PP.reken.titel || 'We rekenen';
    window.addEventListener('resize', () => { if (bezig && PP.reken.layout) PP.reken.layout(); });
    document.body.dataset.geladen = '1';
  };
})();
