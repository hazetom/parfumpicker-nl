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
  function kaart(t, i) {
    const p = PP.parfum(t.id);
    const pad = 'top.' + i;
    const eerste = i === 0;
    const kop = el('div', 'kaart-kop');
    const links = el('div');
    if (t.gelijkMetVorige) links.append(el('p', 'kaart-label kaart-label--gelijk', 'Gelijke score'));
    else if (eerste) links.append(el('p', 'kaart-label', 'Hoogste score'));
    links.append(eng('parfums.' + t.id + '.naam', 'tekst', '', 'h3'), el('p', 'merk', p.merk + (p.concentratie ? ', ' + p.concentratie : '')));
    const score = el('div', 'score', eng(pad + '.percentage', 'pct', 'pct'),
      el('span', 'pnt', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten'));
    kop.append(links, score);

    const maxGewicht = Math.max(...t.criteria.map(c => c.gewicht));
    const ul = el('ul', 'waarom');
    t.criteria.forEach((c, j) => {
      const cp = pad + '.criteria.' + j;
      const spoor = el('div', 'w-spoor');
      spoor.style.width = (c.gewicht / maxGewicht) * 100 + '%';
      const fill = el('i');
      fill.style.transform = 'scaleX(' + c.score + ')';
      spoor.append(fill);
      ul.append(el('li', '',
        el('div', 'w-rij', eng(cp + '.tekst', 'tekst', 'w-tekst'),
          el('span', 'w-pnt', el('b', '', eng(cp + '.punten', 'punten')), ' / ', eng(cp + '.gewicht', 'int'))),
        spoor));
    });
    const waarom = el('div', 'waarom-blok', el('h4', 'waarom-kop', 'Waarom deze'), ul);

    const k = t.koop;
    const koop = el('div', 'koop');
    if (k) {
      koop.append(
        el('p', 'prijs', 'vanaf', el('b', '', eng(pad + '.koop.vanaf', 'euro'))),
        el('p', 'koop-detail', eng(pad + '.koop.maat.ml', 'ml'), ' voor ', eng(pad + '.koop.maat.prijs', 'euro'), ', prijs van ', eng(pad + '.koop.bijgewerkt', 'datum')),
        el('p', 'koop-detail', eng(pad + '.koop.winkel', 'tekst'), ', levertijd ', eng(pad + '.koop.levertijd', 'tekst')));
      const a = el('a', 'knop', 'Bekijk bij ' + k.winkel);
      a.href = k.maat.url;
      a.target = '_blank';
      a.rel = 'sponsored nofollow noopener';
      koop.append(a);
    }
    const body = el('div', 'kaart-body', kop);
    if (t.percentage != null && t.percentage < 50) body.append(el('p', 'deels', 'Haalt minder dan de helft van de punten.'));
    body.append(waarom, koop);
    const art = el('article', 'kaart ' + (eerste ? 'kaart--eerste' : 'kaart--rest'), el('div', 'kaart-foto', foto(t.id)), body);
    art.dataset.id = t.id;
    return art;
  }

  function compacteRij(t, pad, extraSub) {
    const p = PP.parfum(t.id);
    const sub = el('span', 'rij-sub', p.merk + (p.concentratie ? ', ' + p.concentratie : ''));
    if (t.prijsklasse) { sub.append(', prijsklasse '); sub.append(eng(pad + '.prijsklasse', 'tekst')); }
    if (extraSub) sub.append(extraSub);
    const pct = el('span', 'rij-pct', eng(pad + '.percentage', 'pct'));
    if (t.gelijkMetVorige) pct.append(el('small', '', 'gelijk'));
    return el('li', 'rij', eng('parfums.' + t.id + '.naam', 'tekst', 'rij-naam'), sub, pct);
  }

  function renderResultaat(root) {
    const u = PP.data.uitvoer;
    const kop = el('header', 'res-kop', el('p', 'eyebrow', 'Je uitkomst'));
    const tk = u.trechter.teKoop;
    kop.append(el('p', 'res-samen', 'We wogen ', eng('trechter.totaal', 'int', 'mono'), ' parfums. ',
      eng('trechter.teKoop', 'int', 'mono'), tk === 1 ? ' daarvan is ' : ' daarvan zijn ', PP.voorWie(), ', passen in je budget en zijn direct te koop.'));
    if (u.weinigInfo) {
      kop.append(el('p', 'melding', 'We hadden nog weinig om op te wegen (', eng('maximum', 'int'),
        ' punten in totaal), dus de keuze is nog breed. Een geur die ' + (PP.data.scenario.antwoorden.voorWie === 'heren' ? 'hij' : 'ze') + ' al kent of een karakter maakt de uitkomst scherper.'));
    }

    const h2 = el('h2', 'groep-kop', 'Beste matches die je direct kunt kopen');
    h2.id = 'kop-top';
    h2.tabIndex = -1;
    const kaarten = el('div', 'kaarten');
    u.top.slice(0, 3).forEach((t, i) => kaarten.append(kaart(t, i)));
    const secTop = el('section', '', h2, kaarten);
    secTop.setAttribute('aria-labelledby', 'kop-top');
    root.append(el('div', 'wrap', kop, secTop));
    const wrap = root.firstChild;

    if (u.zonderPrijs.length) {
      const ul = el('ul', 'rijen');
      u.zonderPrijs.forEach((t, i) => ul.append(compacteRij(t, 'zonderPrijs.' + i)));
      wrap.append(el('section', 'groep',
        el('h2', 'groep-kop groep-kop--klein', 'Geen prijs gevonden'),
        el('p', 'groep-noot', 'Op dezelfde manier gescoord, maar voor deze vonden we geen winkel met een prijs.' +
          (u.top[0] && u.zonderPrijs.some(t => t.percentage > u.top[0].percentage) ? ' Sommige scoren hoger dan de kaarten hierboven.' : '') +
          ' Je kunt ze zelf zoeken.'),
        ul));
    }

    const extra = el('div', 'extra');
    if (u.tips.length) {
      const ul = el('ul', 'rijen');
      u.tips.forEach((t, i) => ul.append(compacteRij(t, 'tips.' + i)));
      const ref = u.referenties.find(r => r.id === u.tips[0].alternatiefVoor) || u.referenties[0];
      extra.append(el('section', '', el('h3', '', 'Voordelig alternatief'),
        el('p', 'groep-noot', 'Lijken op ' + (ref ? ref.naam : 'de bekende geur') + ' en kosten minder. Als cadeau zetten we ze niet bovenaan.'), ul));
    }
    if (u.zelfdeGeur.length) {
      const ul = el('ul', 'rijen');
      const budget = PP.data.scenario.antwoorden.budgetMax;
      u.zelfdeGeur.forEach((z, i) => {
        const pad = 'zelfdeGeur.' + i;
        const sub = el('span', 'rij-sub', z.merk + ', ' + z.concentratie);
        const rechts = el('span', 'rij-pct');
        if (z.koop) {
          sub.append(', vanaf ', eng(pad + '.koop.vanaf', 'euro'));
          if (budget != null && z.koop.vanaf > budget) sub.append(el('span', 'tag', 'boven je budget'));
          const a = el('a', 'tekstlink', 'Bekijk');
          a.href = z.koop.maat.url; a.target = '_blank'; a.rel = 'sponsored nofollow noopener';
          a.setAttribute('aria-label', 'Bekijk ' + z.naam + ' bij ' + z.koop.winkel);
          rechts.append(a);
        } else sub.append(', geen prijs gevonden');
        ul.append(el('li', 'rij', eng(pad + '.naam', 'tekst', 'rij-naam'), sub, rechts));
      });
      extra.append(el('section', '', el('h3', '', 'Dezelfde geur, andere concentratie'),
        el('p', 'groep-noot', 'Het parfum dat ' + (PP.data.scenario.antwoorden.voorWie === 'heren' ? 'hij' : 'ze') + ' al kent, in een andere sterkte.'), ul));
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
  let beginEl, rekenEl, resEl, bgEl, balkEl, podiumEl, meldEl, overslaanEl;
  let raf = 0, timer = 0, bezig = false, startT = 0, duur = 0, snelheid = 1, isHerhaling = false;
  PP.metingen = [];

  function meld(tekst) { meldEl.textContent = ''; setTimeout(() => { meldEl.textContent = tekst; }, 30); }

  function samenvatting() {
    const u = PP.data.uitvoer;
    const t = u.top[0];
    if (!t) return 'Klaar. We vonden niets dat direct te koop is.';
    const p = PP.parfum(t.id);
    let s = 'Klaar. Beste match die je direct kunt kopen: ' + p.naam + ' van ' + p.merk + ', ' + t.percentage + ' procent van de punten.';
    if (u.weinigInfo) s += ' We hadden nog weinig informatie, dus de keuze is breed.';
    return s;
  }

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
    PP.reken.opbouw(podiumEl, isHerhaling);
    overslaanEl.focus({ preventScroll: true });

    duur = PP.reken.duur();
    if (PP.reduced()) {
      PP.reken.statisch();
      timer = setTimeout(klaar, 2600);
      return;
    }
    snelheid = isHerhaling ? duur / 820 : 1;
    if (PP.framesModus) { PP.duur = duur; teken(0); return; }
    const t0 = performance.now();
    const loop = now => {
      const t = (now - t0) * snelheid;
      if (t >= duur) { klaar(); return; }
      teken(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function teken(t) {
    PP.reken.render(t);
    const os = PP.reken.overgangStart();
    const p = PP.clamp((t - os) / (duur - os));
    // Eerst ruimt het rekenmoment op, daarna komt het resultaat; nooit twee lagen tekst tegelijk.
    const e = PP.ease(PP.clamp((p - 0.4) / 0.6));
    resEl.style.opacity = String(e);
    resEl.style.transform = 'translateY(' + ((1 - e) * 16).toFixed(2) + 'px)';
    bgEl.style.opacity = String(1 - PP.clamp((p - 0.3) / 0.5));
    balkEl.style.opacity = String(1 - PP.clamp(p * 3));
  }
  PP.seek = t => teken(t);

  function klaar() {
    if (!bezig) return;
    bezig = false;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    if (PP.reken.opruimen) PP.reken.opruimen();
    rekenEl.hidden = true;
    document.body.classList.remove('rekent');
    resEl.style.opacity = '';
    resEl.style.transform = '';
    resEl.removeAttribute('aria-hidden');
    PP.metingen.push({ herhaling: isHerhaling, reduced: PP.reduced(), ms: Math.round(performance.now() - startT) });
    document.body.dataset.klaar = '1';
    document.getElementById('kop-top').focus({ preventScroll: true });
    window.scrollTo(0, 0);
    meld(samenvatting());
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
    rekenEl.append(bgEl, el('div', 'reken-inhoud', balkEl, podiumEl));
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
