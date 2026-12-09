/* ParfumPicker, stijlproef "Glas en licht".
   Eén pagina, vier toestanden: hero (vraag 1), vraag (3 van 6), rekenen, uitkomst.
   Alle getallen komen uit /prototypes/voorbeeld/scenario-3.json; elk getal staat in een
   element met data-engine="<pad>" (pad relatief aan uitvoer, of aan het bestand bij
   scenario./parfums./families.). Direct tonen: ?toon=hero|vraag|rekenen|uitkomst
   (&vast=1 houdt het rekenmoment stil in de eindstand). */
(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stil = () => rm.matches;
  const FALLBACK = '/src/assets/img/fallback-dames.jpg';

  /* Kleur van de geur: per familie een vloeistof. Onbekende families krijgen glas-teal. */
  const FAMILIES = ['Bloemig', 'Amber', 'Fris', 'Houtachtig'];
  const famKlasse = f => 'fam-' + (FAMILIES.includes(f) ? f.toLowerCase() : 'overig');

  const KARAKTER = ['warm', 'elegant', 'fris', 'zelfverzekerd', 'speels', 'klassiek', 'mysterieus', 'modern'];
  const VOOR = {
    haar: { chip: 'Een cadeau voor haar', vraag: 'Hoe zou je haar omschrijven?', eyebrow: 'Beste match voor haar' },
    hem: { chip: 'Een cadeau voor hem', vraag: 'Hoe zou je hem omschrijven?', eyebrow: 'Beste match voor hem' },
    mezelf: { chip: 'Voor mezelf', vraag: 'Hoe zou je jezelf omschrijven?', eyebrow: 'Jouw beste match' }
  };
  const CONC = { EDP: 'Eau de Parfum', EDT: 'Eau de Toilette', EDC: 'Eau de Cologne' };
  const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

  const F = {
    int: v => String(v),
    pct: v => v + '%',
    euro: v => '€ ' + Number(v).toFixed(2).replace('.', ','),
    punten: v => String(Math.round(v * 10) / 10).replace('.', ','),
    ml: v => v + ' ml',
    datum: v => { const [, m, d] = String(v).split('-').map(Number); return d + ' ' + MAANDEN[m - 1]; },
    tekst: v => String(v)
  };

  let D = null;
  const $ = s => document.querySelector(s);

  function waarde(pad) {
    const delen = pad.split('.');
    let o = ['scenario', 'parfums', 'families'].includes(delen[0]) ? D : D.uitvoer;
    for (const d of delen) o = o == null ? undefined : o[d];
    return o;
  }
  function el(tag, cls, ...kids) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    for (const k of kids) if (k != null && k !== false) n.append(k);
    return n;
  }
  function eng(pad, fmt = 'int', cls, tag = 'span') {
    const n = el(tag, cls);
    n.dataset.engine = pad;
    n.dataset.fmt = fmt;
    n.textContent = F[fmt](waarde(pad));
    return n;
  }
  function svg(pad, vb = '0 0 20 20') {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', vb);
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', pad);
    s.append(p);
    return s;
  }
  function foto(id, cls) {
    const p = D.parfums[id] || {};
    const img = el('img', cls);
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onerror = function () { if (!this.dataset.fb) { this.dataset.fb = '1'; this.src = FALLBACK; } };
    img.src = p.foto || FALLBACK;
    return img;
  }
  const parfum = id => D.parfums[id] || { naam: id, merk: '', concentratie: '', familie_hoofd: '' };
  const conc = c => CONC[c] || c || '';

  function criteriumNaam(c) {
    if (c.sleutel === 'gelijkenis') {
      const r = (D.uitvoer.referenties || []).find(x => x.id === c.met) || (D.uitvoer.referenties || [])[0];
      return 'Lijkt op ' + (r ? r.naam : 'de bekende geur');
    }
    return { richting: 'Geurrichting', karakter: 'Karakter', sterkte: 'Sterkte', moment: 'Moment', seizoen: 'Seizoen' }[c.sleutel] || c.sleutel;
  }

  /* Glazen buisje: één vak per criterium, breedte = gewicht, vulling = score. */
  function buis(t, cls) {
    const b = el('div', 'buis ' + famKlasse(parfum(t.id).familie_hoofd) + (cls ? ' ' + cls : ''));
    b.setAttribute('aria-hidden', 'true');
    b.style.gridTemplateColumns = t.criteria.map(c => c.gewicht + 'fr').join(' ');
    t.criteria.forEach((c, i) => {
      const v = el('span', 'buis-vak');
      const sap = el('i');
      sap.style.setProperty('--s', c.score);
      sap.style.setProperty('--k', i);
      v.append(sap);
      b.append(v);
    });
    return b;
  }
  function score(pad, cls) {
    return el('p', 'score' + (cls ? ' ' + cls : ''),
      eng(pad + '.percentage', 'pct', 'score-pct num'),
      el('span', 'score-pnt num', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' punten'));
  }

  /* De belangrijkste reden: het criterium met de meeste punten dat grotendeels past.
     Het voorbehoud: het criterium dat het minst past (alleen als het niet volledig past). */
  function redenEnVoorbehoud(t) {
    const idx = t.criteria.map((c, j) => ({ c, j }));
    const reden = idx.filter(o => o.c.score >= 0.75).sort((a, b) => b.c.punten - a.c.punten)[0] || idx.slice().sort((a, b) => b.c.punten - a.c.punten)[0];
    const vb = idx.filter(o => o.c.score < 1 && o !== reden).sort((a, b) => a.c.score - b.c.score || b.c.gewicht - a.c.gewicht)[0];
    return { reden, vb };
  }

  /* ---------- Vraag ---------- */
  let voorWie = 'haar';
  function bouwPillen() {
    const box = $('#pillen');
    const gekozen = (D.scenario.antwoorden.karakter || []);
    KARAKTER.forEach(k => {
      const inp = el('input');
      inp.type = 'checkbox';
      inp.name = 'karakter';
      inp.value = k;
      inp.checked = gekozen.includes(k);
      const lab = el('label', 'pil', inp, el('span', 'pil-vink', svg('m5 10.5 3.2 3L15 6.5')), el('span', 'pil-tekst', k.charAt(0).toUpperCase() + k.slice(1)));
      box.append(lab);
    });
    box.addEventListener('change', telPillen);
    telPillen();
  }
  function telPillen() {
    const alle = [...document.querySelectorAll('#pillen input')];
    const n = alle.filter(i => i.checked).length;
    alle.forEach(i => { i.disabled = !i.checked && n >= 3; i.closest('.pil').classList.toggle('pil--vol', i.disabled); });
    $('#teller').textContent = n === 0 ? '' : n + ' van 3 gekozen';
  }
  function zetVoorWie(w) {
    voorWie = VOOR[w] ? w : 'haar';
    $('#gekozen-tekst').textContent = VOOR[voorWie].chip;
    $('#h-karakter').textContent = VOOR[voorWie].vraag;
    $('#uitkomst-eyebrow').textContent = VOOR[voorWie].eyebrow;
  }

  /* ---------- Rekenmoment ---------- */
  function trechterReeks() {
    const r = [['trechter.totaal', 'alle parfums'], ['trechter.kandidaten', 'om te wegen']];
    if (D.scenario.antwoorden.budgetMax != null) r.push(['trechter.binnenBudget', 'binnen budget']);
    r.push(['trechter.teKoop', 'direct te koop']);
    return r;
  }
  function bouwRekenen() {
    $('#reken-aantal').append(eng('trechter.kandidaten', 'int', 'num'));
    const tr = $('#trechter');
    trechterReeks().forEach(([pad, lbl], i) => {
      const li = el('li', 'trechter-stap', eng(pad, 'int', 'trechter-getal'), el('span', 'trechter-lbl', lbl));
      li.style.setProperty('--i', i);
      tr.append(li);
    });
    const top = D.uitvoer.top.slice(0, 5);
    const ol = $('#kandidaten');
    top.forEach((t, i) => {
      const p = parfum(t.id);
      const pad = 'top.' + i;
      const stage = el('span', 'mini-stage ' + famKlasse(p.familie_hoofd), foto(t.id));
      const naam = el('span', 'kand-naam', eng('parfums.' + t.id + '.naam', 'tekst'));
      const merk = el('span', 'kand-merk', eng('parfums.' + t.id + '.merk', 'tekst'));
      const b = buis(t, 'buis--rij');
      const sc = el('span', 'kand-score', eng(pad + '.percentage', 'pct', 'num kand-pct'), el('small', 'num', eng(pad + '.punten', 'punten'), ' van ', eng('maximum', 'int'), ' pt'));
      const li = el('li', 'kand' + (i === 0 ? ' kand--eerste' : ''), el('span', 'kand-rang num', String(i + 1)), stage, el('span', 'kand-tekst', naam, merk), sc, b);
      li.style.setProperty('--r', i);
      if (i === 0) { stage.classList.add('vt-foto'); naam.classList.add('vt-naam'); b.classList.add('vt-buis'); sc.classList.add('vt-score'); }
      ol.append(li);
    });
    const sl = $('#sleutel');
    top[0].criteria.forEach((c, i) => {
      const li = el('li', '', el('span', 'sleutel-naam', criteriumNaam(c)), el('span', 'sleutel-gew num', eng('top.0.criteria.' + i + '.gewicht', 'int'), ' pt'));
      li.style.setProperty('--k', i);
      sl.append(li);
    });
  }

  const T = { start: 650, stap: 400, vul: 560 };
  let timers = [];
  function wis() { timers.forEach(clearTimeout); timers = []; }
  function speelRekenen(vast) {
    wis();
    const p = $('.paneel-rekenen');
    const crit = D.uitvoer.top[0].criteria;
    const nu = $('#nu');
    const sleutels = [...document.querySelectorAll('#sleutel li')];
    p.classList.remove('vult', 'klaar', 'speelt');
    $('#podium').classList.remove('gloeit');
    sleutels.forEach(s => s.classList.remove('actief', 'gedaan'));
    nu.textContent = '';
    void p.offsetWidth;
    if (vast || stil()) {
      p.classList.add('vult', 'klaar');
      sleutels.forEach(s => s.classList.add('gedaan'));
      nu.textContent = 'Klaar: alle criteria gewogen';
      $('#podium').classList.add('gloeit');
      if (!vast) timers.push(setTimeout(() => gaNaar('uitkomst'), 1800));
      return;
    }
    p.classList.add('speelt');
    requestAnimationFrame(() => p.classList.add('vult'));
    crit.forEach((c, i) => {
      timers.push(setTimeout(() => {
        sleutels.forEach((s, j) => { s.classList.toggle('actief', j === i); s.classList.toggle('gedaan', j < i); });
        nu.textContent = 'Nu: ' + criteriumNaam(c).toLowerCase();
      }, T.start + i * T.stap));
    });
    const eind = T.start + (crit.length - 1) * T.stap + T.vul;
    timers.push(setTimeout(() => {
      p.classList.add('klaar');
      sleutels.forEach(s => { s.classList.remove('actief'); s.classList.add('gedaan'); });
      nu.textContent = 'Klaar: alle criteria gewogen';
      $('#podium').classList.add('gloeit');
    }, eind));
    timers.push(setTimeout(() => gaNaar('uitkomst'), eind + 650));
  }

  /* ---------- Uitkomst ---------- */
  function bouwUitkomst() {
    const t = D.uitvoer.top[0];
    const p = parfum(t.id);
    const k = t.koop;
    const fam = famKlasse(p.familie_hoofd);
    $('#podium').classList.add(fam);
    const kaart = $('#hoofdkaart');
    kaart.classList.add(fam);

    const stage = el('div', 'foto-podium vt-foto ' + fam, el('span', 'foto-gloed'), foto(t.id, 'foto'), el('span', 'foto-vloer'));
    const famLabel = el('p', 'fam-label', el('i', 'fam-druppel ' + fam), eng('parfums.' + t.id + '.familie_hoofd', 'tekst'));
    const fotoVak = el('div', 'hk-foto', stage, famLabel);

    const label = el('p', 'label-goud', svg('M10 2.8l2.1 4.6 5 .5-3.8 3.4 1.1 4.9L10 13.7l-4.4 2.5 1.1-4.9L2.9 7.9l5-.5z'), 'Hoogste score, direct te koop');
    const h = el('h2', 'naam vt-naam', eng('parfums.' + t.id + '.naam', 'tekst'));
    h.id = 'h-winnaar';
    h.tabIndex = -1;
    const merk = el('p', 'merk-regel', eng('parfums.' + t.id + '.merk', 'tekst'), el('span', 'punt', '·'), el('span', '', conc(p.concentratie)));
    merk.lastChild.dataset.engine = 'parfums.' + t.id + '.concentratie';
    const geur = eng('parfums.' + t.id + '.beschrijving', 'tekst', 'geur', 'p');

    const sc = el('div', 'score-blok vt-score', score('top.0', 'score--groot'));
    const b = buis(t, 'buis--groot vt-buis');
    const sleutel = el('p', 'buis-sleutel', 'Per vak: ' + t.criteria.map(c => criteriumNaam(c).toLowerCase()).join(', '));

    const { reden, vb } = redenEnVoorbehoud(t);
    const ul = el('ul', 'redenen');
    if (reden) ul.append(el('li', 'reden reden--plus', el('span', 'reden-ico', svg('m5 10.5 3.2 3L15 6.5')), eng('top.0.criteria.' + reden.j + '.tekst', 'tekst')));
    if (vb) ul.append(el('li', 'reden reden--min', el('span', 'reden-ico', svg('M6 10h8')), eng('top.0.criteria.' + vb.j + '.tekst', 'tekst')));

    const prijs = el('p', 'prijs', eng('top.0.koop.maat.prijs', 'euro', 'prijs-bedrag num'),
      el('span', 'prijs-maat', eng('top.0.koop.maat.ml', 'ml', 'num'), ' fles bij ', eng('top.0.koop.winkel', 'tekst')));
    const a = el('a', 'knop knop-primair knop-koop', el('span', '', 'Bekijk bij ', eng('top.0.koop.winkel', 'tekst')), svg('M6 14 14 6M7.5 6H14v6.5'));
    a.href = k.maat.url;
    a.target = '_blank';
    a.rel = 'sponsored noopener';
    const commissie = el('p', 'commissie', 'Via deze knop krijgen wij een kleine commissie van de winkel. Jij betaalt niets extra, en de commissie telt niet mee in de volgorde.');
    const meta = el('p', 'koop-meta', 'Prijs van ', eng('top.0.koop.bijgewerkt', 'datum'), el('span', 'punt', '·'), 'levertijd ', eng('top.0.koop.levertijd', 'tekst'));
    const koop = el('div', 'koop', el('div', 'koop-rij', prijs, a), commissie, meta);

    const kop = el('div', 'hk-kop', h, merk, sc);
    const tekst = el('div', 'hk-tekst', geur, el('div', 'hk-weging', b, sleutel), ul, koop);
    kaart.append(label, fotoVak, kop, tekst);

    /* Nummer 2 en 3 */
    const bij = $('#bijkaarten');
    D.uitvoer.top.slice(1, 3).forEach((t2, n) => {
      const i = n + 1;
      const pad = 'top.' + i;
      const p2 = parfum(t2.id);
      const f2 = famKlasse(p2.familie_hoofd);
      const a2 = el('a', 'knop knop-glas knop-klein', el('span', '', 'Bekijk bij ', eng(pad + '.koop.winkel', 'tekst')), svg('M6 14 14 6M7.5 6H14v6.5'));
      a2.href = t2.koop.maat.url;
      a2.target = '_blank';
      a2.rel = 'sponsored noopener';
      const kaart2 = el('article', 'bijkaart ' + f2,
        el('div', 'bij-stage foto-podium ' + f2, el('span', 'foto-gloed'), foto(t2.id, 'foto'), el('span', 'foto-vloer')),
        el('div', 'bij-tekst',
          el('p', 'bij-rang', el('span', 'num', String(i + 1)), el('i', 'fam-druppel ' + f2), eng('parfums.' + t2.id + '.familie_hoofd', 'tekst')),
          el('h4', 'bij-naam', eng('parfums.' + t2.id + '.naam', 'tekst')),
          el('p', 'bij-merk', eng('parfums.' + t2.id + '.merk', 'tekst'), el('span', 'punt', '·'), conc(p2.concentratie)),
          score(pad, 'score--klein'),
          buis(t2, 'buis--klein')),
        el('div', 'bij-koop',
          el('p', 'prijs prijs--klein', eng(pad + '.koop.maat.prijs', 'euro', 'prijs-bedrag num'), el('span', 'prijs-maat', eng(pad + '.koop.maat.ml', 'ml', 'num'))),
          a2));
      bij.append(kaart2);
    });

    const mini = $('#trechter-mini');
    trechterReeks().forEach(([pad, lbl], i) => {
      if (i) mini.append(el('span', 'pijl', svg('M7.5 4.5 13 10l-5.5 5.5')));
      mini.append(el('span', 'tm-stap', eng(pad, 'int', 'num'), ' ', lbl));
    });
  }

  /* ---------- Geurfamilies (rest van de homepage) ---------- */
  function bouwFlesjes() {
    const tel = {};
    Object.values(D.families).forEach(f => { tel[f] = (tel[f] || 0) + 1; });
    const max = Math.max(...Object.values(tel));
    const ul = $('#flesjes');
    const OMSCHR = { Bloemig: 'rozé', Amber: 'amber', Fris: 'zeegroen', Houtachtig: 'cognac' };
    FAMILIES.filter(f => tel[f]).forEach(f => {
      const vial = el('span', 'flesje ' + famKlasse(f), el('span', 'flesje-sap'), el('span', 'flesje-glans'));
      vial.style.setProperty('--h', (tel[f] / max * 0.86).toFixed(3));
      const li = el('li', 'flesje-item', vial,
        el('span', 'flesje-naam', f),
        el('span', 'flesje-aantal', el('b', 'num', String(tel[f])), ' parfums'),
        el('span', 'flesje-kleur', OMSCHR[f]));
      li.querySelector('b').dataset.engine = 'families (geteld: ' + f + ')';
      ul.append(li);
    });
  }

  /* ---------- Toestanden ---------- */
  const TOESTANDEN = ['hero', 'vraag', 'rekenen', 'uitkomst'];
  let huidig = 'hero';
  function zet(t) {
    huidig = t;
    document.body.dataset.toestand = t;
    document.querySelectorAll('.paneel').forEach(p => { p.hidden = p.dataset.paneel !== t; });
    if (t !== 'rekenen') $('#podium').classList.toggle('gloeit', t === 'uitkomst');
    window.scrollTo(0, 0);
  }
  function focusNa(t) {
    const doel = { hero: '#h-voorwie', vraag: '#pillen input', rekenen: '#h-rekenen', uitkomst: '#h-winnaar' }[t];
    const n = $(doel);
    if (n) { if (t === 'hero') n.tabIndex = -1; n.focus({ preventScroll: true }); }
  }
  function gaNaar(t, opt = {}) {
    if (!TOESTANDEN.includes(t)) t = 'hero';
    if (t !== 'rekenen') wis();
    const klaar = () => { if (!opt.direct) focusNa(t); if (t === 'rekenen') speelRekenen(opt.vast); };
    if (opt.direct) { zet(t); klaar(); return; }
    if (stil()) {
      // Zonder beweging: alleen een korte overvloeier van het podium.
      const pod = $('#podium');
      pod.classList.add('wissel');
      setTimeout(() => { zet(t); pod.classList.remove('wissel'); klaar(); }, 160);
      return;
    }
    document.documentElement.dataset.van = huidig;
    document.documentElement.dataset.naar = t;
    if (document.startViewTransition) {
      const vt = document.startViewTransition(() => zet(t));
      vt.finished.finally(() => { delete document.documentElement.dataset.van; delete document.documentElement.dataset.naar; });
      vt.updateCallbackDone.then(klaar);
    } else {
      const pod = $('#podium');
      pod.classList.add('wissel');
      setTimeout(() => { zet(t); pod.classList.remove('wissel'); klaar(); }, 220);
    }
  }

  function koppel() {
    document.querySelectorAll('.keuze').forEach(b => b.addEventListener('click', () => {
      zetVoorWie(b.dataset.voorwie);
      b.classList.add('vt-keuze');
      gaNaar('vraag');
      setTimeout(() => b.classList.remove('vt-keuze'), 900);
    }));
    $('#terug').addEventListener('click', () => gaNaar('hero'));
    $('#bereken').addEventListener('click', () => gaNaar('rekenen'));
    $('#overslaan').addEventListener('click', () => gaNaar('uitkomst'));
    $('#opnieuw').addEventListener('click', () => gaNaar('hero'));
  }

  async function start() {
    try {
      const r = await fetch('/prototypes/voorbeeld/scenario-3.json');
      D = await r.json();
    } catch (e) {
      document.body.classList.add('fout');
      return;
    }
    const totaal = document.querySelector('.feit [data-engine="trechter.totaal"]');
    totaal.dataset.fmt = 'int';
    totaal.textContent = F.int(waarde('trechter.totaal'));
    bouwPillen();
    bouwRekenen();
    bouwUitkomst();
    bouwFlesjes();
    koppel();
    const w = params.get('voor');
    zetVoorWie(VOOR[w] ? w : 'haar');
    const toon = params.get('toon');
    gaNaar(TOESTANDEN.includes(toon) ? toon : 'hero', { direct: true, vast: params.get('vast') === '1' });
    document.body.classList.add('geladen');
  }
  start();
})();
