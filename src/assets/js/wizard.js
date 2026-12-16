/* ParfumPicker wizard (engine v2).
   Zes vragen, één per scherm, daarna het rekenmoment en de uitkomst. De wizard roept alleen
   ParfumEngine.explain aan; alle getallen in beeld komen uit die uitvoer.

   Bestanden: wizard.js (dit: toestand, adres, vragen, regie van het rekenmoment),
   wizard-uitkomst.js (de uitkomst), wizard-weging.js (rekenmoment B, standaard) en
   wizard-zeef.js (rekenmoment A, alleen met ?rekenmoment=zeef).

   Herkomst van getallen: elk getal staat in een element met data-engine="<pad>" en
   data-fmt="<opmaak>". Het pad is relatief aan de uitvoer van explain(), behalve paden die met
   `antwoorden.` of `parfums.` beginnen. Zodra er gerekend is staat alles in window.__pp. */
(function () {
  'use strict';
  const W = (window.PPW = {});
  const CFG = window.PP_CONFIG || {};
  W.cfg = CFG;
  const params0 = new URLSearchParams(location.search);
  W.rekenmoment = params0.get('rekenmoment') === 'zeef' ? 'zeef' : 'weging';
  W.framesModus = params0.get('frames') === '1';
  const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  W.reduced = () => rmQuery.matches;

  /* ---------- Opmaak en herkomst ---------- */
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
  W.fmt = F;
  W.waarde = function (pad) {
    const delen = pad.split('.');
    const pp = W.pp || {};
    let o = delen[0] === 'antwoorden' || delen[0] === 'parfums' ? pp : pp.uitvoer;
    for (const d of delen) o = o == null ? undefined : o[d];
    return o;
  };
  function el(tag, cls, ...kids) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    for (const k of kids) if (k != null && k !== false) n.append(k);
    return n;
  }
  W.el = el;
  function eng(pad, fmt = 'int', cls, tag = 'span') {
    const n = el(tag, cls);
    n.dataset.engine = pad;
    n.dataset.fmt = fmt;
    n.textContent = F[fmt](W.waarde(pad));
    return n;
  }
  W.eng = eng;
  W.clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  W.ease = t => 1 - Math.pow(1 - t, 3);
  W.easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  W.lerp = (a, b, t) => a + (b - a) * t;
  const WOORDEN = ['geen', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'];
  W.woord = n => WOORDEN[n] || String(n);
  W.lijst = function (arr) {
    return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' en ' + arr[arr.length - 1];
  };
  const SVG = (pad, w = 20) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', w); s.setAttribute('height', w);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = pad;
    return s;
  };
  W.svg = SVG;
  const PIJL_TERUG = '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  const VINK = '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
  W.VINK = VINK;

  /* ---------- Gegevens ---------- */
  const E = () => window.ParfumEngine;
  let bronnenBelofte = null;
  W.bronnen = null;
  W.wachtOpBronnen = function () {
    if (bronnenBelofte) return bronnenBelofte;
    bronnenBelofte = new Promise((klaar, fout) => {
      const kijk = () => {
        if (window.PP_BRONNEN && window.ParfumEngine) {
          W.bronnen = window.PP_BRONNEN;
          W.perId = {};
          W.bronnen.parfums.forEach((p, i) => { W.perId[p.id] = p; p._i = i; });
          klaar(W.bronnen);
          return true;
        }
        return false;
      };
      if (kijk()) return;
      // De homepage laadt het gegevensbestand pas na de code (main.js); die meldt wanneer het binnen is.
      window.addEventListener('pp-bronnen', () => { if (!kijk()) fout(new Error('geen gegevens')); });
      window.addEventListener('pp-bronnen-fout', () => fout(new Error('geen gegevens')));
    });
    return bronnenBelofte;
  };

  /* ---------- Toestand en adres ---------- */
  // Een antwoord dat nog niet gegeven is, is undefined. "Weet ik niet" is een echt antwoord.
  const KARAKTERS = ['zelfverzekerd', 'elegant', 'fris', 'warm', 'modern', 'gedurfd', 'verfijnd', 'speels', 'klassiek', 'mysterieus', 'sportief', 'stoer'];
  const RICHTINGEN = [['fris', 'Fris en schoon'], ['bloemig', 'Bloemig en zacht'], ['warm', 'Warm en zoet'], ['houtig', 'Houtig en rustig']];
  const STERKTES = ['subtiel', 'gemiddeld', 'opvallend'];
  const MOMENTEN = [['dagelijks', 'Dagelijks'], ['kantoor', 'Op kantoor'], ['avond', '’s Avonds'], ['uitgaan', 'Uitgaan']];
  const SEIZOENEN = [['lente_zomer', 'Lente en zomer'], ['herfst_winter', 'Herfst en winter']];
  const BUDGETTEN = [40, 80, 150];
  const AANTAL = 6;
  W.RICHTINGEN = RICHTINGEN; W.MOMENTEN = MOMENTEN; W.SEIZOENEN = SEIZOENEN;

  let S = leeg();
  let stap = 1;                // 1 t/m 6, of 'uitkomst'
  let wijzigModus = false;     // via "Wijzig" op de uitkomst naar een vraag gesprongen
  W.metingen = [];
  W.gerekend = 0;

  function leeg() {
    return { voor: undefined, wie: undefined, geuren: [], geurWeetNiet: false, richting: undefined,
      karakter: undefined, sterkte: undefined, moment: undefined, seizoen: [], budget: undefined };
  }
  const lijstUit = (v, toegestaan) => (v ? v.split(',').filter(x => toegestaan.includes(x)) : []);
  function uitAdres(zoek) {
    const q = new URLSearchParams(zoek);
    const s = leeg();
    if (['haar', 'hem', 'zelf'].includes(q.get('voor'))) s.voor = q.get('voor');
    if (s.voor === 'zelf' && ['dames', 'heren', 'alle'].includes(q.get('wie'))) s.wie = q.get('wie');
    const g = q.get('geur');
    if (g === 'weetniet') s.geurWeetNiet = true;
    else if (g) s.geuren = g.split(',').filter(x => /^[a-z0-9-]+$/.test(x)).slice(0, 2);
    const r = q.get('richting');
    if (s.geurWeetNiet && (r === 'weetniet' || RICHTINGEN.some(x => x[0] === r))) s.richting = r;
    const k = q.get('karakter');
    if (k === 'weetniet') s.karakter = [];
    else if (k) s.karakter = lijstUit(k, KARAKTERS).slice(0, 3);
    const st = q.get('sterkte');
    if (st === 'weetniet' || STERKTES.includes(st)) s.sterkte = st;
    const m = q.get('moment');
    if (m === 'weetniet') s.moment = [];
    else if (m) s.moment = lijstUit(m, MOMENTEN.map(x => x[0]));
    s.seizoen = lijstUit(q.get('seizoen'), SEIZOENEN.map(x => x[0]));
    const b = q.get('budget');
    if (b === 'geen') s.budget = null;
    else if (BUDGETTEN.includes(Number(b))) s.budget = Number(b);
    let st2 = q.get('stap');
    st2 = st2 === 'uitkomst' ? 'uitkomst' : Math.min(AANTAL, Math.max(1, parseInt(st2, 10) || 1));
    return { s, stap: st2 };
  }
  function naarAdres(s, st) {
    const q = new URLSearchParams();
    if (s.voor) q.set('voor', s.voor);
    if (s.voor === 'zelf' && s.wie) q.set('wie', s.wie);
    if (s.geuren.length) q.set('geur', s.geuren.join(','));
    else if (s.geurWeetNiet) q.set('geur', 'weetniet');
    if (s.geurWeetNiet && s.richting) q.set('richting', s.richting);
    if (s.karakter) q.set('karakter', s.karakter.length ? s.karakter.join(',') : 'weetniet');
    if (s.sterkte) q.set('sterkte', s.sterkte);
    if (s.moment) q.set('moment', s.moment.length ? s.moment.join(',') : 'weetniet');
    if (s.seizoen.length) q.set('seizoen', s.seizoen.join(','));
    if (s.budget !== undefined) q.set('budget', s.budget === null ? 'geen' : String(s.budget));
    if (W.rekenmoment === 'zeef') q.set('rekenmoment', 'zeef');
    q.set('stap', String(st));
    return location.pathname + '?' + q.toString().replace(/%2C/g, ',');
  }
  /* De antwoorden in de vorm van het engine-contract. */
  function naarAntwoorden(s) {
    return {
      voorWie: s.voor === 'haar' ? 'dames' : s.voor === 'hem' ? 'heren' : s.wie || 'alle',
      bekendeGeurIds: s.geuren.slice(0, 2),
      richting: !s.geuren.length && s.geurWeetNiet && RICHTINGEN.some(x => x[0] === s.richting) ? s.richting : null,
      karakter: (s.karakter || []).slice(0, 3),
      sterkte: STERKTES.includes(s.sterkte) ? s.sterkte : null,
      moment: (s.moment || []).slice(),
      seizoen: s.seizoen.slice(),
      budgetMax: s.budget == null ? null : s.budget,
      cadeau: s.voor !== 'zelf'
    };
  }
  W.naarAntwoorden = naarAntwoorden;
  const geldig = {
    1: s => !!s.voor && (s.voor !== 'zelf' || !!s.wie),
    2: s => s.geuren.length > 0 || s.geurWeetNiet,
    3: s => !!s.karakter,
    4: s => !!s.sterkte,
    5: s => !!s.moment || s.seizoen.length > 0,
    6: s => s.budget !== undefined
  };
  // Beantwoord: een keuze, of bewust "Weet ik niet" (dat telt als antwoord).
  const beantwoord = geldig;
  const eersteOpen = s => { for (let i = 1; i <= AANTAL; i++) if (!beantwoord[i](s)) return i; return null; };

  /* Voornaamwoorden: vanuit de ontvanger. */
  function vnw() {
    if (S.voor === 'hem') return { zij: 'hij', obj: 'hem', draagt: 'Draagt hij', wanneer: 'Wanneer draagt hij het vooral?', omschrijf: 'Hoe zou je hem omschrijven?' };
    if (S.voor === 'zelf') return { zij: 'je', obj: 'jou', draagt: 'Draag je', wanneer: 'Wanneer draag je het vooral?', omschrijf: 'Hoe zou je jezelf omschrijven?' };
    return { zij: 'ze', obj: 'haar', draagt: 'Draagt ze', wanneer: 'Wanneer draagt ze het vooral?', omschrijf: 'Hoe zou je haar omschrijven?' };
  }
  W.hijZij = () => (W.pp && W.pp.antwoorden && !W.pp.antwoorden.cadeau ? 'je' : W.pp && W.pp.antwoorden.voorWie === 'heren' ? 'hij' : 'ze');
  W.voorWie = function () {
    const a = W.pp.antwoorden;
    if (!a.cadeau) return 'voor jou';
    return { dames: 'voor haar', heren: 'voor hem' }[a.voorWie] || 'voor iedereen';
  };

  /* ---------- Bouwstenen van de vragen ---------- */
  let uid = 0;
  /* Het vinkje in een glazen bolletje: vult zich teal als de keuze aan staat. */
  const vink = () => el('span', 'vink', SVG(VINK, 16));
  /* Een keuze als glazen kaart: echte radioknop, de hele kaart is het tikdoel.
     `voor` is een optioneel element vóór de tekst (een lens, een druppel, golven). */
  function radioRij(naam, waarde, tekst, sub, gekozen, opKies, voor) {
    const id = 'k' + (++uid);
    const inp = el('input');
    inp.type = 'radio'; inp.name = naam; inp.value = waarde; inp.id = id; inp.checked = !!gekozen;
    inp.addEventListener('change', () => { if (inp.checked) opKies(waarde); });
    const lbl = el('label', 'keuze', inp, voor || null,
      el('span', 'keuze-tekst', el('span', 'keuze-naam', tekst), sub ? el('span', 'keuze-sub', sub) : null),
      vink());
    lbl.htmlFor = id;
    lbl.dataset.waarde = waarde;
    return lbl;
  }
  function radioGroep(kopId, naam, opties, huidig, opKies, cls, voorFn) {
    const fs = el('fieldset', 'keuzes' + (cls ? ' ' + cls : ''));
    fs.setAttribute('aria-labelledby', kopId);
    opties.forEach(([w, t, sub]) => fs.append(radioRij(naam, w, t, sub, huidig === w, opKies, voorFn ? voorFn(w) : null)));
    return fs;
  }
  /* Een pil: echte checkbox, met het glazen vinkje ervoor. */
  function chip(naam, waarde, tekst, aan, opWissel) {
    const id = 'k' + (++uid);
    const inp = el('input');
    inp.type = 'checkbox'; inp.name = naam; inp.value = waarde; inp.id = id; inp.checked = !!aan;
    inp.addEventListener('change', () => opWissel(waarde, inp.checked, inp));
    const lbl = el('label', 'pil', inp, vink(), el('span', 'pil-tekst', tekst));
    lbl.htmlFor = id;
    return lbl;
  }
  /* Lenzen en tekens bij de keuzes (alleen decoratie). */
  const LENS = {
    gift: '<path d="M6 13.5h20v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M4.5 9.5h23v4h-23z"/><path d="M16 9.5v19"/><path d="M16 9.5c-1.6-3.8-6.6-5.6-7.4-2.6-.6 2.3 3.8 2.6 7.4 2.6zM16 9.5c1.6-3.8 6.6-5.6 7.4-2.6.6 2.3-3.8 2.6-7.4 2.6z"/>',
    flacon: '<path d="M12.5 4.5h7v4h-7z"/><path d="M14 8.5v3M18 8.5v3"/><path d="M9.5 11.5h13a2 2 0 0 1 2 2v12a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-12a2 2 0 0 1 2-2z"/><path d="M11 19.5c3-1.6 7-1.6 10 0"/>'
  };
  function lens(naam) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 32 32'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = LENS[naam];
    return el('span', 'lens', s);
  }
  // Richting en geurfamilie: dezelfde kleur als straks in de uitkomst.
  const RICHTING_FAM = { fris: 'fris', bloemig: 'bloemig', warm: 'amber', houtig: 'houtachtig' };
  const druppel = w => el('span', 'druppel fam-' + RICHTING_FAM[w]);
  // Sterkte: één, twee of drie golven.
  function golven(w) {
    const n = { subtiel: 1, gemiddeld: 2, opvallend: 3 }[w] || 1;
    const b = el('span', 'golven golven--' + n);
    b.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) b.append(el('i'));
    return b;
  }
  function kop(tekst, hint) {
    const h = el('h1', 'wz-kop', tekst);
    h.id = 'wz-kop';
    h.tabIndex = -1;
    const kopBlok = el('div', 'wz-koptekst', h);
    if (hint) kopBlok.append(el('p', 'wz-hint', hint));
    return kopBlok;
  }
  /* "Weet ik niet": op elke smaakvraag dezelfde vorm en plek, direct onder de keuzes.
     Een schakelaar (aria-pressed): aan wist de keuzes, een keuze zet hem weer uit.
     Hij gaat niet zelf door; de knop onderaan doet dat, zoals op elk scherm. */
  function weetNietKnop(aan, opWissel) {
    const b = el('button', 'weetniet', vink(), el('span', 'weetniet-tekst', 'Weet ik niet'));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(!!aan));
    b.addEventListener('click', () => {
      const nu = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(nu));
      opWissel(nu);
    });
    b.zet = v => b.setAttribute('aria-pressed', String(!!v));
    return el('div', 'wz-uitweg', b);
  }
  const zetUit = sc => sc.querySelectorAll('input:checked').forEach(i => { i.checked = false; });

  /* ---------- De zes vragen ---------- */
  const VRAAG = {};

  VRAAG[1] = function () {
    const sc = el('div', 'wz-vraag');
    sc.append(kop('Voor wie zoek je een parfum?'));
    sc.append(radioGroep('wz-kop', 'voor', [
      ['haar', 'Een cadeau voor haar', 'Ook als je haar smaak half kent'],
      ['hem', 'Een cadeau voor hem', 'Ook als je zijn smaak half kent'],
      ['zelf', 'Voor mezelf', 'Je eigen smaak, of iets nieuws']], S.voor, w => {
      S.voor = w;
      if (w !== 'zelf') S.wie = undefined;
      bewaar();
      toonZelf();
    }, 'keuzes--voor', w => lens(w === 'zelf' ? 'flacon' : 'gift')));
    const zelf = el('div', 'wz-erbij');
    const h2 = el('h2', 'wz-subkop', 'Welke geuren wil je zien?');
    h2.id = 'wz-sub-wie';
    zelf.append(h2, radioGroep('wz-sub-wie', 'wie', [['dames', 'Damesgeuren'], ['heren', 'Herengeuren'], ['alle', 'Maakt niet uit']], S.wie, w => { S.wie = w; bewaar(); }, 'keuzes--rij'));
    sc.append(zelf);
    function toonZelf() { zelf.hidden = S.voor !== 'zelf'; }
    toonZelf();
    return sc;
  };

  VRAAG[2] = function () {
    const v = vnw();
    const sc = el('div', 'wz-vraag');
    const HINT_ZOEK = 'Zoek op naam of merk. We zoeken naar geuren die erop lijken. Hooguit twee.';
    const HINT_WEETNIET = 'Geen punt. Dan wegen we op de rest van je antwoorden.';
    const kopBlok = kop(S.voor === 'zelf' ? 'Draag je nu al een parfum dat je mooi vindt?' : v.draagt + ' nu al een parfum dat je kent?', HINT_ZOEK);
    const hintEl = kopBlok.querySelector('.wz-hint');
    sc.append(kopBlok);

    const gekozen = el('ul', 'gekozen');
    gekozen.setAttribute('aria-label', 'Gekozen parfums');
    const zoekBlok = el('div', 'zoek');
    const inp = el('input', 'zoek-veld');
    inp.type = 'search';
    inp.id = 'wz-zoek';
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    inp.setAttribute('autocapitalize', 'off');
    inp.setAttribute('enterkeyhint', 'search');
    inp.setAttribute('role', 'combobox');
    inp.setAttribute('aria-autocomplete', 'list');
    inp.setAttribute('aria-expanded', 'false');
    inp.setAttribute('aria-controls', 'wz-opties');
    inp.setAttribute('aria-labelledby', 'wz-kop');
    inp.placeholder = 'Bijvoorbeeld Sauvage of Chanel';
    const lijst = el('ul', 'zoek-lijst');
    lijst.id = 'wz-opties';
    lijst.setAttribute('role', 'listbox');
    lijst.setAttribute('aria-label', 'Gevonden parfums');
    lijst.hidden = true;
    const status = el('p', 'zoek-status');
    status.setAttribute('aria-live', 'polite');
    const gemeld = el('p', 'sr-only');
    gemeld.setAttribute('aria-live', 'polite');
    zoekBlok.append(el('span', 'zoek-icoon', SVG('<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M20 20l-4.6-4.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 20)), inp, lijst);
    const max = el('p', 'zoek-max', 'Twee is genoeg om op te vergelijken. Haal er een weg om te wisselen.');

    // Zonder bekende geur verdwijnt het zoekveld en komt de richting ervoor in de plaats; de focus
    // blijft op de schakelaar, zodat de kop op zijn plek blijft.
    const uitweg = weetNietKnop(S.geurWeetNiet, aan => {
      S.geurWeetNiet = aan; S.geuren = [];
      if (!aan) S.richting = undefined;
      inp.value = ''; sluitLijst(); status.textContent = '';
      bewaar(); teken();
    });
    const weetNiet = uitweg.firstChild;

    const richting = el('div', 'wz-erbij');
    const h2 = el('h2', 'wz-subkop', 'Welke kant mag het op?');
    h2.id = 'wz-sub-richting';
    richting.append(el('div', 'wz-subkop-rij', h2, el('span', 'wz-optioneel', 'Hoeft niet')),
      radioGroep('wz-sub-richting', 'richting', RICHTINGEN.map(r => [r[0], r[1]]), S.richting, w => { S.richting = w; bewaar(); }, 'keuzes--twee', druppel));

    sc.append(gekozen, zoekBlok, status, gemeld, max, uitweg, richting);

    let treffers = [], actief = -1;
    function teken() {
      gekozen.textContent = '';
      S.geuren.forEach(id => {
        const p = W.perId && W.perId[id];
        const naam = p ? p.naam : id;
        const weg = el('button', 'gekozen-weg', SVG('<path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 16));
        weg.type = 'button';
        weg.setAttribute('aria-label', 'Haal ' + naam + ' weg');
        weg.addEventListener('click', () => {
          S.geuren = S.geuren.filter(x => x !== id);
          bewaar(); teken(); inp.focus();
        });
        gekozen.append(el('li', 'gekozen-rij',
          el('span', 'gekozen-teken', SVG(VINK, 14)),
          el('span', 'gekozen-tekst', el('span', 'gekozen-naam', naam), p ? el('span', 'gekozen-sub', p.merk + ', ' + p.concentratie) : null),
          weg));
      });
      gekozen.hidden = !S.geuren.length;
      const vol = S.geuren.length >= 2;
      zoekBlok.hidden = vol || S.geurWeetNiet;
      hintEl.textContent = S.geurWeetNiet && !S.geuren.length ? HINT_WEETNIET : HINT_ZOEK;
      max.hidden = !vol;
      uitweg.hidden = S.geuren.length > 0;
      weetNiet.zet(S.geurWeetNiet);
      richting.hidden = !(S.geurWeetNiet && !S.geuren.length);
      if (vol) sluitLijst();
    }
    function sluitLijst() {
      lijst.hidden = true; lijst.textContent = ''; treffers = []; actief = -1;
      inp.setAttribute('aria-expanded', 'false');
      inp.removeAttribute('aria-activedescendant');
    }
    function zetActief(i) {
      actief = i;
      [...lijst.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
      if (i > -1 && lijst.children[i]) {
        inp.setAttribute('aria-activedescendant', lijst.children[i].id);
        lijst.children[i].scrollIntoView({ block: 'nearest' });
      } else inp.removeAttribute('aria-activedescendant');
    }
    function kies(p) {
      if (S.geuren.includes(p.id) || S.geuren.length >= 2) return;
      S.geuren.push(p.id);
      S.geurWeetNiet = false; S.richting = undefined;
      inp.value = '';
      sluitLijst();
      status.textContent = '';
      gemeld.textContent = p.naam + ' gekozen.';
      bewaar(); teken();
      if (S.geuren.length < 2) inp.focus();
      else { const b = gekozen.querySelector('.gekozen-weg'); if (b) b.focus(); }
    }
    function zoek() {
      const q = inp.value;
      if (!W.bronnen) { status.textContent = 'Even geduld, de lijst laadt nog.'; return; }
      treffers = zoekParfums(q, 6);
      lijst.textContent = '';
      if (!q.trim()) { sluitLijst(); status.textContent = ''; return; }
      treffers.forEach((p, i) => {
        const li = el('li', 'zoek-optie', el('span', 'zoek-naam', p.naam), el('span', 'zoek-sub', p.merk + ', ' + p.concentratie));
        li.id = 'wz-optie-' + i;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        // mousedown: kiezen voordat het veld de focus verliest
        li.addEventListener('mousedown', e => { e.preventDefault(); kies(p); });
        lijst.append(li);
      });
      lijst.hidden = !treffers.length;
      inp.setAttribute('aria-expanded', String(treffers.length > 0));
      actief = -1;
      status.textContent = treffers.length ? '' : 'Niets gevonden. Probeer alleen de naam, of kies Weet ik niet hieronder.';
    }
    inp.addEventListener('input', zoek);
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && treffers.length) { e.preventDefault(); zetActief(Math.min(treffers.length - 1, actief + 1)); }
      else if (e.key === 'ArrowUp' && treffers.length) { e.preventDefault(); zetActief(Math.max(0, actief - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (treffers.length) kies(treffers[actief > -1 ? actief : 0]); }
      else if (e.key === 'Escape') { if (!lijst.hidden) { e.preventDefault(); sluitLijst(); } }
    });
    if (!W.bronnen) {
      inp.disabled = true;
      inp.placeholder = 'Even laden';
      W.wachtOpBronnen().then(() => { inp.disabled = false; inp.placeholder = 'Bijvoorbeeld Sauvage of Chanel'; teken(); }).catch(() => {});
    }
    teken();
    return sc;
  };

  /* Zoeken in alle parfums, zonder accenten (de engine normaliseert). Eerst namen die met de
     zoekterm beginnen, dan merk plus naam, dan een woord in de naam, dan de rest. */
  let zoekIndex = null;
  function zoekParfums(q, max) {
    const N = E().normalize;
    const n = N(q);
    if (!n) return [];
    if (!zoekIndex) zoekIndex = W.bronnen.parfums.map(p => { const naam = N(p.naam), vol = N(p.merk + ' ' + p.naam); return { p, naam, vol, naamZ: naam.replace(/ /g, ''), volZ: vol.replace(/ /g, '') }; });
    const nz = n.replace(/ /g, '');
    const uit = [];
    for (const z of zoekIndex) {
      if (S.geuren.includes(z.p.id)) continue;
      let r = -1;
      if (z.naam.startsWith(n)) r = 0;
      else if (z.vol.startsWith(n)) r = 1;
      else if (z.naam.includes(' ' + n) || z.vol.includes(' ' + n)) r = 2;
      else if (z.naam.includes(n) || z.vol.includes(n)) r = 3;
      else if (z.naamZ.includes(nz) || z.volZ.includes(nz)) r = 4;
      if (r > -1) uit.push([r, z.p._i, z.p]);
    }
    uit.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return uit.slice(0, max).map(x => x[2]);
  }

  VRAAG[3] = function () {
    const v = vnw();
    const sc = el('div', 'wz-vraag');
    sc.append(kop(v.omschrijf, 'Kies er hooguit drie.'));
    const fs = el('fieldset', 'chips pillen');
    fs.setAttribute('aria-labelledby', 'wz-kop');
    const noot = el('p', 'chips-noot', 'Dat zijn er drie. Haal er een weg om te wisselen.');
    noot.setAttribute('aria-live', 'polite');
    const sel = new Set(S.karakter || []);
    const uitweg = weetNietKnop(!!S.karakter && !S.karakter.length, aan => {
      sel.clear(); zetUit(fs);
      S.karakter = aan ? [] : undefined;
      bewaar(); grens();
    });
    KARAKTERS.forEach(k => fs.append(chip('karakter', k, k.charAt(0).toUpperCase() + k.slice(1), sel.has(k), (w, aan) => {
      if (aan) sel.add(w); else sel.delete(w);
      S.karakter = sel.size ? [...sel] : undefined;   // in de volgorde waarin ze gekozen zijn
      uitweg.firstChild.zet(false);
      bewaar(); grens();
    })));
    function grens() {
      const vol = sel.size >= 3;
      fs.querySelectorAll('input').forEach(i => { i.disabled = vol && !i.checked; i.closest('.pil').classList.toggle('pil--vol', i.disabled); });
      noot.hidden = !vol;
    }
    grens();
    sc.append(fs, noot, uitweg);
    return sc;
  };

  VRAAG[4] = function () {
    const v = vnw();
    const sc = el('div', 'wz-vraag');
    sc.append(kop('Hoe aanwezig mag de geur zijn?'));
    const zelf = S.voor === 'zelf';
    sc.append(radioGroep('wz-kop', 'sterkte', [
      ['subtiel', 'Subtiel', zelf ? 'Dichtbij, alleen wie naast je staat ruikt het' : 'Dichtbij, alleen wie naast ' + v.obj + ' staat ruikt het'],
      ['gemiddeld', 'Gemiddeld', 'Merkbaar in een kamer, zonder te overheersen'],
      ['opvallend', 'Opvallend', zelf ? 'Blijft even hangen als je voorbijloopt' : 'Blijft even hangen als ' + v.zij + ' voorbijloopt']
    ], S.sterkte, w => { S.sterkte = w; uitweg.firstChild.zet(false); bewaar(); }, 'keuzes--sterkte', golven));
    const uitweg = weetNietKnop(S.sterkte === 'weetniet', aan => {
      zetUit(sc);
      S.sterkte = aan ? 'weetniet' : undefined;
      bewaar();
    });
    sc.append(uitweg);
    return sc;
  };

  VRAAG[5] = function () {
    const v = vnw();
    const sc = el('div', 'wz-vraag');
    sc.append(kop(v.wanneer, 'Meer dan één mag.'));
    const fs = el('fieldset', 'chips pillen');
    fs.setAttribute('aria-labelledby', 'wz-kop');
    const mSel = new Set(S.moment || []);
    const uitweg = weetNietKnop(!!S.moment && !S.moment.length && !S.seizoen.length, aan => {
      mSel.clear(); zSel.clear(); zetUit(sc);
      S.moment = aan ? [] : undefined;
      S.seizoen = [];
      bewaar();
    });
    MOMENTEN.forEach(([w, t]) => fs.append(chip('moment', w, t, mSel.has(w), (x, aan) => {
      if (aan) mSel.add(x); else mSel.delete(x);
      S.moment = mSel.size ? [...mSel] : undefined;
      uitweg.firstChild.zet(false);
      bewaar();
    })));
    const h2 = el('h2', 'wz-subkop wz-subkop--klein', 'Seizoen');
    h2.id = 'wz-sub-seizoen';
    const fs2 = el('fieldset', 'chips pillen pillen--klein');
    fs2.setAttribute('aria-labelledby', 'wz-sub-seizoen');
    const zSel = new Set(S.seizoen);
    SEIZOENEN.forEach(([w, t]) => fs2.append(chip('seizoen', w, t, zSel.has(w), (x, aan) => {
      if (aan) zSel.add(x); else zSel.delete(x);
      S.seizoen = [...zSel];
      if (S.moment && !S.moment.length) S.moment = undefined;
      uitweg.firstChild.zet(false);
      bewaar();
    })));
    // "Weet ik niet" hoort bij de hoofdvraag: direct onder de momenten, vóór het blokje Seizoen.
    sc.append(fs, uitweg, el('div', 'wz-seizoen', el('div', 'wz-subkop-rij', h2, el('span', 'wz-optioneel', 'Hoeft niet')), fs2));
    return sc;
  };

  VRAAG[6] = function () {
    const sc = el('div', 'wz-vraag');
    sc.append(kop('Hoeveel wil je uitgeven?', 'We kijken naar de prijs van een fles bij de winkel.'));
    const opties = BUDGETTEN.map(b => [String(b), 'Tot € ' + b]).concat([['geen', 'Maakt niet uit']]);
    const fs = radioGroep('wz-kop', 'budget', opties, S.budget === undefined ? undefined : S.budget === null ? 'geen' : String(S.budget), w => {
      S.budget = w === 'geen' ? null : Number(w);
      bewaar();
    }, 'keuzes--twee keuzes--budget');
    // Bedragen in de keuzes zijn vaste invoerwaarden, geen uitkomst van de engine.
    fs.querySelectorAll('.keuze-naam').forEach(n => { n.dataset.vast = 'budget'; });
    // Tweede regel per tegel: hoeveel parfums met deze grens direct te koop zijn. Dezelfde telling
    // (trechter.teKoop) als straks in het rekenmoment; de ruimte staat er al, zodat niets verspringt.
    const regels = [...fs.querySelectorAll('.keuze')].map(k => {
      const r = el('span', 'keuze-sub keuze-telling', ' ');
      k.querySelector('.keuze-tekst').append(r);
      return [k.dataset.waarde, r];
    });
    const tel = () => {
      const aantal = {};
      regels.forEach(([w]) => {
        const ant = naarAntwoorden(Object.assign({}, S, { budget: w === 'geen' ? null : Number(w) }));
        ant.bekendeGeurIds = ant.bekendeGeurIds.filter(id => W.perId[id]);
        try { aantal[w] = E().explain(W.bronnen, ant).trechter.teKoop; } catch (e) { /* */ }
      });
      const hoogste = String(BUDGETTEN[BUDGETTEN.length - 1]);
      regels.forEach(([w, r]) => {
        const n = aantal[w];
        if (n == null) return;
        r.textContent = '';
        // Is er boven de hoogste grens niets te koop, dan zou hier hetzelfde getal staan als bij die grens.
        // Dat leest als een rekenfout; zeg dan liever wat het betekent.
        if (w === 'geen' && aantal[hoogste] === n) {
          const zin = el('span', '', 'niets boven € ' + hoogste + ' te koop');
          zin.dataset.telling = w;
          zin.dataset.gelijk = hoogste;
          r.append(zin);
          return;
        }
        const getal = el('span', '', String(n));
        getal.dataset.telling = w;
        r.append(getal, n === 1 ? ' parfum te koop' : ' parfums te koop');
      });
    };
    if (W.bronnen && E()) tel(); else W.wachtOpBronnen().then(tel, () => {});
    sc.append(fs);
    return sc;
  };

  /* ---------- Schermen, dok en voortgang ---------- */
  let main, dok, dokTerug, dokVerder, stapEl, lijnEl, meldEl;
  let huidigScherm = null, schermAnim = null;

  function maakDok() {
    dokTerug = el('button', 'dok-terug', SVG(PIJL_TERUG, 22));
    dokTerug.type = 'button';
    dokTerug.setAttribute('aria-label', 'Vorige vraag');
    dokTerug.addEventListener('click', () => { if (typeof stap === 'number' && stap > 1) ga(stap - 1, { richting: -1 }); });
    dokVerder = el('button', 'btn btn-primary dok-verder', el('span', 'dok-label', 'Volgende'));
    dokVerder.type = 'button';
    dokVerder.addEventListener('click', verder);
    // Het dok staat in het podium, direct onder de vraag; op mobiel plakt het onderaan het scherm.
    dok = el('div', 'dok', el('div', 'dok-in', dokTerug, dokVerder));
    dok.hidden = true;
    main.after(dok);
  }
  function werkDokBij() {
    if (stap === 'uitkomst' || !actief) { dok.hidden = true; return; }
    dok.hidden = false;
    dokTerug.hidden = stap === 1;
    const ok = geldig[stap](S);
    dokVerder.disabled = !ok;
    let label = 'Volgende';
    if (wijzigModus) label = 'Bereken opnieuw';
    else if (stap === AANTAL) label = 'Bereken de beste match';
    dokVerder.firstChild.textContent = label;
  }
  function werkVoortgangBij() {
    if (stap === 'uitkomst') {
      stapEl.textContent = 'Je uitkomst';
      lijnEl.style.transform = 'scaleX(1)';
    } else {
      stapEl.textContent = '';
      stapEl.append('Vraag ', el('b', '', String(stap)), ' van ' + AANTAL);
      lijnEl.style.transform = 'scaleX(' + (stap / AANTAL) + ')';
    }
    stapEl.dataset.vast = 'voortgang';
    gloed(stap === 'uitkomst' && W.pp && W.pp.uitvoer.top[0] ? (W.pp.parfums[W.pp.uitvoer.top[0].id] || {}).familie_hoofd : null);
  }
  /* Het licht in het podium neemt bij de uitkomst de kleur van de geur aan. */
  const FAMS = ['bloemig', 'amber', 'fris', 'houtachtig'];
  function gloed(fam) {
    const f = fam ? String(fam).toLowerCase() : null;
    FAMS.forEach(x => podium.classList.toggle('fam-' + x, x === f));
    podium.classList.toggle('gloeit', !!f && FAMS.includes(f));
  }
  W.famKlasse = fam => 'fam-' + (fam && FAMS.includes(String(fam).toLowerCase()) ? String(fam).toLowerCase() : 'overig');
  /* Elke wijziging komt in het adres, zodat herladen of delen hetzelfde laat zien. */
  /* ---------- Paneel naast de vraag (alleen desktop): waar we op wegen ----------
     Het glazen buisje met een vak per gegeven antwoord (breedte = gewicht), de namen met hun punten
     en hoeveel parfums meedoen. Alles uit explain() met de antwoorden tot nu toe; geen scores,
     geen winnaar. Op mobiel staat het paneel er niet (display:none). */
  let paneelEl = null;
  const KRIT_NAAM = { richting: 'Geurrichting', karakter: 'Karakter', sterkte: 'Sterkte', moment: 'Moment', seizoen: 'Seizoen' };
  function maakPaneel() {
    paneelEl = el('aside', 'wz-paneel');
    paneelEl.setAttribute('aria-label', 'Waar we op wegen');
    werkPaneelBij();
    return paneelEl;
  }
  function werkPaneelBij() {
    if (!paneelEl) return;
    const p = paneelEl;
    const kop = el('p', 'wz-paneel-kop', 'Waar we op wegen');
    if (!W.bronnen || !E()) {
      p.replaceChildren(kop, el('p', 'wz-paneel-zin', 'Even laden.'));
      W.wachtOpBronnen().then(werkPaneelBij, () => {});
      return;
    }
    const ant = naarAntwoorden(S);
    ant.bekendeGeurIds = ant.bekendeGeurIds.filter(id => W.perId[id]);
    let u;
    try { u = E().explain(W.bronnen, ant); } catch (e) { return; }
    const item = u.top[0] || u.zonderPrijs[0] || u.tips[0];
    const crit = item ? item.criteria.map(c => ({ sleutel: c.sleutel, gewicht: c.gewicht, met: c.met })) : [];
    W.paneel = { antwoorden: ant, criteria: crit.map(c => [c.sleutel, c.gewicht]), kandidaten: u.trechter.kandidaten, binnenBudget: ant.budgetMax != null ? u.trechter.binnenBudget : null, maximum: u.maximum };
    const naam = c => {
      if (c.sleutel !== 'gelijkenis') return KRIT_NAAM[c.sleutel] || c.sleutel;
      const r = u.referenties.find(x => x.id === c.met) || u.referenties[0];
      return 'Lijkt op ' + (r ? r.naam : 'de bekende geur');
    };
    const getal = (pad, v) => { const b = el('b', '', String(v)); b.dataset.paneel = pad; return b; };
    const delen = [kop];
    if (crit.length) {
      const buis = el('div', 'buis buis--paneel');
      buis.setAttribute('aria-hidden', 'true');
      buis.style.gridTemplateColumns = crit.map(c => c.gewicht + 'fr').join(' ');
      crit.forEach(() => buis.append(el('span', 'buis-vak', el('i'))));
      const ul = el('ul', 'wz-paneel-lijst');
      crit.forEach((c, j) => ul.append(el('li', '', el('span', 'wz-paneel-naam', naam(c)), el('span', 'wz-paneel-gew', getal('criteria.' + j, c.gewicht), c.gewicht === 1 ? ' punt' : ' punten'))));
      delen.push(buis, ul, el('p', 'wz-paneel-zin', 'Elk antwoord krijgt een vak in het buisje. Hoe breder het vak, hoe zwaarder het weegt.'));
    } else {
      delen.push(el('div', 'buis buis--paneel buis--leeg'), el('p', 'wz-paneel-zin', 'Nog niets om op te wegen. Elk antwoord op een smaakvraag krijgt straks een vak in dit buisje.'));
    }
    const tal = el('div', 'wz-paneel-tal', el('p', '', getal('kandidaten', u.trechter.kandidaten), u.trechter.kandidaten === 1 ? ' parfum doet mee' : ' parfums doen mee'));
    if (ant.budgetMax != null) tal.append(el('p', '', getal('binnenBudget', u.trechter.binnenBudget), ' binnen je budget'));
    delen.push(tal);
    p.replaceChildren(...delen);
  }

  function bewaar() {
    history.replaceState(Object.assign({}, history.state, { wz: 1, wijzig: wijzigModus }), '', naarAdres(S, stap));
    werkDokBij();
    werkPaneelBij();
  }

  /* Schermwissel: korte fade met 10 px in de looprichting. Onderbreekbaar: een nieuwe wissel
     stopt de vorige meteen. Bij reduced motion alleen een zachte crossfade. */
  function toonScherm(node, richting) {
    if (schermAnim) { schermAnim.cancel(); schermAnim = null; }
    const oud = huidigScherm;
    huidigScherm = node;
    if (oud) oud.remove();
    main.querySelectorAll(':scope > .wz-scherm, :scope > .uitkomst').forEach(n => { if (n !== node) n.remove(); });
    main.append(node);
    if (richting && node.animate) {
      const dx = W.reduced() ? 0 : 10 * richting;
      schermAnim = node.animate(
        [{ opacity: 0, transform: 'translate3d(' + dx + 'px,0,0)' }, { opacity: 1, transform: 'none' }],
        { duration: W.reduced() ? 150 : 250, easing: 'cubic-bezier(.22,1,.36,1)' });
      schermAnim.onfinish = () => { schermAnim = null; };
    }
  }

  function tekenVraag(richting) {
    zetVast();
    const sc = el('section', 'wz-scherm');
    sc.dataset.stap = String(stap);
    sc.append(VRAAG[stap]());
    // Vanaf vraag 2 staat er op desktop een paneel naast: waar we tot nu toe op wegen.
    if (stap >= 2) { sc.classList.add('wz-scherm--paneel'); sc.append(maakPaneel()); } else paneelEl = null;
    toonScherm(sc, richting);
    werkVoortgangBij();
    werkDokBij();
    naarBoven();
    const h = sc.querySelector('#wz-kop');
    if (h && richting !== 0) h.focus({ preventScroll: true });
    document.title = sc.querySelector('#wz-kop').textContent + ' | ParfumPicker.nl';
  }

  function ga(n, opties) {
    const o = opties || {};
    if (stap === 'uitkomst' || n === 'uitkomst') wijzigModus = !!o.wijzig;
    const r = o.richting != null ? o.richting : (typeof stap === 'number' && typeof n === 'number' && n < stap ? -1 : 1);
    stap = n;
    history.pushState({ wz: 1, wijzig: wijzigModus }, '', naarAdres(S, stap));
    tekenVraag(r);
  }
  W.wijzig = function (n) { wijzigModus = true; stap = n; history.pushState({ wz: 1, wijzig: true }, '', naarAdres(S, n)); tekenVraag(1); };
  W.opnieuwBeginnen = function () { S = leeg(); wijzigModus = false; stap = 1; history.pushState({ wz: 1 }, '', naarAdres(S, 1)); tekenVraag(-1); };

  function verder() {
    if (typeof stap !== 'number') return;
    if (wijzigModus) {
      const open = eersteOpen(S);
      if (open && open !== stap) { ga(open, { wijzig: true, richting: 1 }); return; }
      bereken();
      return;
    }
    if (!beantwoord[stap](S)) return;
    if (stap < AANTAL) ga(stap + 1, { richting: 1 });
    else bereken();
  }

  /* ---------- Rekenmoment (regie) ---------- */
  let rekenEl, bgEl, balkEl, inhoudEl, podiumEl, overslaanEl, resEl, reken = null;
  let raf = 0, timer = 0, bezig = false, startT = 0, duur = 0, isHerhaling = false, soort = 'vol';
  const KORT = 900;

  function meld(tekst) { meldEl.textContent = ''; setTimeout(() => { meldEl.textContent = tekst; }, 30); }

  function samenvatting() {
    const u = W.pp.uitvoer;
    const t = u.top[0];
    if (!u.maximum) return 'Er is nog niets om op te wegen. Met een geur die je kent of een karakter kunnen we wel kiezen.';
    if (!t) return 'Klaar. We vonden niets dat direct te koop is.';
    const p = W.pp.parfums[t.id];
    const pnt = F.punten(t.puntenTonen) + ' van ' + u.maximum + ' punten';
    let s = 'Klaar. Beste match die je direct kunt kopen: ' + p.naam + ' van ' + p.merk + ', ' +
      (u.weinigInfo ? pnt : t.percentage + ' procent, ' + pnt) + '.';
    if (u.weinigInfo) s += ' We hadden nog weinig informatie, dus de keuze is breed.';
    return s;
  }
  W.zwak = () => { const u = W.pp.uitvoer; return !!(u.weinigInfo || !u.top[0] || u.top[0].percentage < 50); };

  /* De parfums die de uitkomst noemt, met de gegevens die de interface erbij nodig heeft. */
  function parfumInfo(u) {
    const ids = new Set(u.referenties.map(r => r.id));
    for (const l of [u.top, u.zonderPrijs, u.tips, u.zelfdeGeur]) for (const x of l) ids.add(x.id);
    const info = {};
    const aanbod = (W.bronnen.aanbod && W.bronnen.aanbod.parfums) || {};
    ids.forEach(id => {
      const p = W.perId[id];
      if (!p) return;
      info[id] = { naam: p.naam, merk: p.merk, concentratie: p.concentratie, beschrijving: p.beschrijving, geslacht: p.geslacht,
        familie_hoofd: p.familie_hoofd || null,
        foto: (aanbod[id] && aanbod[id].foto) || null };
    });
    return info;
  }

  function reken_() {
    const antwoorden = naarAntwoorden(S);
    // De geuren uit het adres alleen houden als ze echt bestaan.
    antwoorden.bekendeGeurIds = antwoorden.bekendeGeurIds.filter(id => W.perId[id]);
    const opties = W.rekenmoment === 'zeef' ? { leden: true } : undefined;
    const uitvoer = E().explain(W.bronnen, antwoorden, opties);
    W.pp = window.__pp = { antwoorden, opties: opties || null, uitvoer, parfums: parfumInfo(uitvoer), metingen: W.metingen };
    if (W.rekenmoment === 'zeef') {
      W.pp.families = {};
      W.bronnen.parfums.forEach(p => { W.pp.families[p.id] = p.familie_hoofd; });
    }
  }

  function zorgVoorReken() {
    if (reken) return Promise.resolve(reken);
    const maak = W.rekenmoment === 'zeef' ? W.maakZeef : W.maakWeging;
    if (maak) { reken = maak(W); return Promise.resolve(reken); }
    // A (de zeef) laden we alleen als erom gevraagd wordt.
    return new Promise((klaar, fout) => {
      const s = document.createElement('script');
      s.src = CFG.zeef;
      s.onload = () => { if (W.maakZeef) { reken = W.maakZeef(W); klaar(reken); } else fout(new Error('zeef ontbreekt')); };
      s.onerror = () => { W.rekenmoment = 'weging'; reken = W.maakWeging(W); klaar(reken); };
      document.head.append(s);
    });
  }

  function maakOverlay() {
    rekenEl = el('section', 'reken');
    rekenEl.id = 'reken';
    rekenEl.hidden = true;
    rekenEl.setAttribute('aria-label', 'We rekenen');
    rekenEl.tabIndex = -1;
    bgEl = el('div', 'reken-bg');
    overslaanEl = el('button', 'overslaan', 'Sla over');
    overslaanEl.type = 'button';
    balkEl = el('div', 'reken-balk', el('p', 'reken-titel', 'We wegen'), overslaanEl);
    podiumEl = el('div', 'reken-podium');
    inhoudEl = el('div', 'reken-inhoud', balkEl, podiumEl);
    rekenEl.append(bgEl, inhoudEl);
    rekenEl.addEventListener('click', () => { if (!W.framesModus) klaar(); });
    // Het rekenmoment speelt binnen het vak, over de vraag heen; de rest van de pagina blijft staan.
    podium.append(rekenEl);
    document.addEventListener('keydown', e => { if (bezig && e.key === 'Escape' && !W.framesModus) klaar(); });
    window.addEventListener('resize', () => { if (bezig && reken && reken.layout) reken.layout(); });
  }

  async function bereken() {
    if (bezig) return;
    dokVerder.disabled = true;
    dokVerder.classList.add('bezig');
    try { await W.wachtOpBronnen(); await zorgVoorReken(); }
    catch (e) { toonFout(); return; }
    finally { dokVerder.classList.remove('bezig'); }
    bezig = true;
    isHerhaling = W.gerekend > 0;
    W.gerekend++;
    startT = performance.now();
    reken_();
    // Het resultaat staat al klaar onder het rekenmoment, onzichtbaar, zodat de overgang een doel heeft.
    const vervang = stap === 'uitkomst';
    wijzigModus = false;
    stap = 'uitkomst';
    history[vervang ? 'replaceState' : 'pushState']({ wz: 1 }, '', naarAdres(S, 'uitkomst'));
    resEl = W.uitkomst.render();
    toonScherm(resEl, 0);
    werkVoortgangBij(); werkDokBij();
    document.title = 'Je uitkomst | ParfumPicker.nl';
    // Niets om te wegen (alles overgeslagen): geen rekenmoment, meteen de eerlijke uitkomst.
    if (!W.pp.uitvoer.maximum) {
      bezig = false;
      laatGroeien(true);
      naarBoven();
      const h0 = document.getElementById('kop-top');
      if (h0) h0.focus({ preventScroll: true });
      meld(samenvatting());
      afronden(false);
      return;
    }
    resEl.setAttribute('aria-hidden', 'true');
    resEl.style.opacity = '0';
    resEl.style.transform = 'translateY(16px)';
    naarBoven();
    rekenEl.hidden = false;
    document.body.classList.add('rekent');
    delete document.body.dataset.klaar;
    bgEl.style.opacity = '1'; balkEl.style.opacity = '1'; inhoudEl.style.opacity = '1';
    balkEl.firstChild.textContent = reken.titel || 'We wegen';
    reken.opbouw(podiumEl, isHerhaling);
    rekenEl.focus({ preventScroll: true });
    meld(reken.titel === 'We zeven' ? 'We zeven de parfums.' : 'We wegen de parfums.');

    soort = isHerhaling || W.zwak() ? 'kort' : 'vol';
    if (W.reduced()) {
      // Zelfde inhoud, zonder beweging: het eindbeeld van het rekenmoment, daarna het resultaat.
      soort = soort === 'kort' ? 'reduced-kort' : 'reduced';
      reken.statisch();
      W.duur = soort === 'reduced' ? 2600 : KORT;
      if (W.framesModus) return;
      timer = setTimeout(klaar, W.duur);
      return;
    }
    if (soort === 'kort') {
      reken.statisch();
      duur = KORT;
      W.duur = duur;
      W.seek = tekenKort;
      if (W.framesModus) { tekenKort(0); return; }
      speel(tekenKort, null);
      return;
    }
    duur = reken.duur();
    W.duur = duur;
    W.seek = teken;
    if (W.framesModus) { teken(0); return; }
    const metVT = typeof document.startViewTransition === 'function' && typeof reken.voorVT === 'function';
    speel(teken, metVT ? reken.overgangStart() : null);
  }
  W.bereken = bereken;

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

  /* De winnende rij vloeit in de hoofdkaart: foto, naam en buisje morphen elk naar hun plek. */
  const VT_DOELEN = [['winnaar', '.uitkomst .kaart--eerste .kaart-kern'], ['win-foto', '.uitkomst .kaart--eerste .kaart-foto'], ['win-buis', '.uitkomst .kaart--eerste .kaart-buis .buis']];
  function viaViewTransition() {
    cancelAnimationFrame(raf);
    reken.voorVT();
    const doelen = [];
    document.documentElement.classList.add('vt-reken');
    const vt = document.startViewTransition(() => {
      klaar(true);
      VT_DOELEN.forEach(([naam, sel]) => { const d = document.querySelector(sel); if (d) { d.style.viewTransitionName = naam; doelen.push(d); } });
    });
    vt.finished.finally(() => {
      doelen.forEach(d => { d.style.viewTransitionName = ''; });
      document.documentElement.classList.remove('vt-reken');
      afronden(true);
    });
  }

  function teken(t) {
    reken.render(t);
    const os = reken.overgangStart();
    const p = W.clamp((t - os) / (duur - os));
    // Eerst ruimt het rekenmoment op, daarna komt het resultaat; nooit twee lagen tekst tegelijk.
    const m = reken.menging || { res: 0.4, bg: 0.3 };
    const e = W.ease(W.clamp((p - m.res) / (1 - m.res)));
    resEl.style.opacity = String(e);
    resEl.style.transform = 'translateY(' + ((1 - e) * 16).toFixed(2) + 'px)';
    bgEl.style.opacity = String(1 - W.clamp((p - m.bg) / 0.5));
    balkEl.style.opacity = String(1 - W.clamp(p * 3));
  }
  function tekenKort(t) {
    const a = Math.min(W.ease(W.clamp(t / 200)), 1 - W.clamp((t - 470) / 200));
    inhoudEl.style.opacity = String(a);
    const e = W.ease(W.clamp((t - 520) / 360));
    resEl.style.opacity = String(e);
    resEl.style.transform = 'translateY(' + ((1 - e) * 12).toFixed(2) + 'px)';
    bgEl.style.opacity = String(1 - W.clamp((t - 470) / 300));
  }

  function klaar(viaVT) {
    if (!bezig) return;
    bezig = false;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    if (reken.opruimen) reken.opruimen();
    rekenEl.hidden = true;
    inhoudEl.style.opacity = '';
    document.body.classList.remove('rekent');
    laatGroeien(viaVT !== true);
    resEl.style.opacity = '';
    resEl.style.transform = '';
    resEl.removeAttribute('aria-hidden');
    // Bij reduced motion een zachte crossfade van het rekenmoment naar de uitkomst.
    if (W.reduced() && resEl.animate && !W.framesModus) resEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    const h = document.getElementById('kop-top');
    if (h) h.focus({ preventScroll: true });
    naarBoven();
    meld(samenvatting());
    if (viaVT !== true) afronden(false);
  }
  W.klaar = klaar;
  function afronden(vt) {
    W.metingen.push({ soort, herhaling: isHerhaling, viewTransition: vt, ms: Math.round(performance.now() - startT) });
    document.body.dataset.klaar = '1';
  }

  /* Uitkomst zonder rekenmoment: na terug of vooruit in de browser. */
  async function toonUitkomstDirect() {
    try { await W.wachtOpBronnen(); } catch (e) { toonFout(); return; }
    reken_();
    resEl = W.uitkomst.render();
    toonScherm(resEl, 0);
    podium.classList.remove('vak-vast');
    werkVoortgangBij(); werkDokBij();
    document.title = 'Je uitkomst | ParfumPicker.nl';
    naarBoven();
    const h = document.getElementById('kop-top');
    if (h) h.focus({ preventScroll: true });
    document.body.dataset.klaar = '1';
  }

  function toonFout() {
    bezig = false;
    const sc = el('section', 'wz-scherm');
    sc.append(kop('Dat lukte niet', 'De gegevens konden niet laden. Controleer je verbinding en probeer het opnieuw.'));
    const b = el('button', 'btn btn-primary', 'Probeer opnieuw');
    b.type = 'button';
    b.addEventListener('click', () => location.reload());
    sc.append(b);
    toonScherm(sc, 0);
    dok.hidden = true;
  }

  /* ---------- Start ---------- */
  function vanAdres(richting) {
    const r = uitAdres(location.search);
    S = r.s;
    wijzigModus = !!(history.state && history.state.wijzig);
    let doel = r.stap;
    // Niet verder springen dan de eerste open vraag.
    const open = eersteOpen(S);
    if (doel === 'uitkomst' && open) doel = open;
    if (typeof doel === 'number' && open && doel > open) doel = open;
    return doel;
  }

  /* ---------- De wizard op de homepage: openen en sluiten ---------- */
  // De hero is vraag 1. Na een keuze groeit hij uit tot het podium; de rest van de homepage is dan
  // verborgen (hidden, dus ook onbereikbaar voor toetsenbord en schermlezer).
  let actief = false, podium, heroEl, restEl, balkEl2, sluitEl, kopbalk, titel0;
  const metToestand = () => /[?&](stap|voor)=/.test(location.search);
  /* Geen ongevraagd scrollen. Alleen als de bovenkant van het vak uit beeld is (onder de sitekop of
     ver naar beneden), schuift de pagina rustig terug naar die bovenkant. */
  function naarBoven() {
    const kop = kopbalk ? Math.max(0, kopbalk.getBoundingClientRect().bottom) : 0;
    const r = podium.getBoundingClientRect();
    if (r.top >= kop - 1 && r.top < window.innerHeight * 0.4) return;
    const doel = Math.max(0, window.scrollY + r.top - kop - 8);
    window.scrollTo({ top: doel, behavior: W.reduced() ? 'auto' : 'smooth' });
  }
  /* Het vak heeft tijdens de vragen en het rekenmoment een vaste hoogte (.vak-vast). Bij de uitkomst
     laat het die los en groeit het vloeiend naar beneden. */
  function zetVast() { podium.classList.add('vak-vast'); }
  function laatGroeien(metAnimatie) {
    if (!podium.classList.contains('vak-vast')) return;
    const van = podium.getBoundingClientRect().height;
    podium.classList.remove('vak-vast');
    if (!metAnimatie || W.reduced() || !podium.animate || W.framesModus) return;
    const naar = podium.getBoundingClientRect().height;
    if (naar <= van + 1) return;
    podium.animate([{ height: van + 'px' }, { height: naar + 'px' }], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  function aan() {
    zetVast();
    if (actief) return;
    actief = true;
    document.documentElement.classList.add('wz-aan');
    document.documentElement.classList.remove('wz-laadt');
    heroEl.hidden = true;
    balkEl2.hidden = false; main.hidden = false;
  }
  function sluit() {
    if (bezig) klaar();
    actief = false;
    document.documentElement.classList.remove('wz-aan', 'wz-laadt');
    main.textContent = ''; main.hidden = true; huidigScherm = null;
    balkEl2.hidden = true; dok.hidden = true;
    podium.classList.remove('vak-vast');
    heroEl.hidden = false;
    gloed(null);
    S = leeg(); stap = 1; wijzigModus = false;
    document.title = titel0;
    naarBoven();
    const h = document.getElementById('hero-kop');
    if (h) h.focus({ preventScroll: true });
  }
  W.sluit = sluit;

  /* Start vanuit de hero (keuze = haar, hem of zelf) of vanuit het adres (keuze leeg). */
  W.start = function (keuze) {
    aan();
    if (keuze) {
      S = leeg(); S.voor = keuze; wijzigModus = false;
      stap = 1;
      history.pushState({ wz: 1 }, '', naarAdres(S, 1));
      // Voor haar of hem is vraag 1 met de keuze in de hero beantwoord; voor jezelf volgt nog welke geuren.
      if (keuze !== 'zelf') { stap = 2; history.pushState({ wz: 1 }, '', naarAdres(S, 2)); }
      tekenVraag(1);
      return;
    }
    const doel = vanAdres();
    if (doel === 'uitkomst') {
      // Een gedeelde link: meteen rekenen, met het volledige rekenmoment.
      stap = 'uitkomst';
      history.replaceState({ wz: 1 }, '', naarAdres(S, 'uitkomst'));
      werkVoortgangBij(); werkDokBij();
      bereken();
    } else {
      stap = doel;
      history.replaceState({ wz: 1, wijzig: wijzigModus }, '', naarAdres(S, stap));
      tekenVraag(0);
    }
  };

  W.init = function () {
    main = document.getElementById('wz');
    stapEl = document.getElementById('wz-stap');
    lijnEl = document.getElementById('wz-lijn');
    meldEl = document.getElementById('wz-meld');
    podium = document.getElementById('wizard');
    heroEl = document.getElementById('hero');
    restEl = document.getElementById('home-rest');
    balkEl2 = document.getElementById('wz-balk');
    sluitEl = document.getElementById('wz-sluit');
    kopbalk = document.querySelector('.site-header');
    titel0 = document.title;
    maakDok();
    maakOverlay();
    sluitEl.addEventListener('click', e => {
      e.preventDefault();
      history.pushState(null, '', location.pathname);
      sluit();
    });
    W.wachtOpBronnen().then(() => {
      // Bekende geuren uit een gedeelde link die niet (meer) bestaan, vallen weg.
      const voor = S.geuren.length;
      S.geuren = S.geuren.filter(id => W.perId[id]);
      if (actief && S.geuren.length !== voor && stap !== 'uitkomst') bewaar();
    }).catch(() => {});
    window.addEventListener('popstate', () => {
      if (bezig) klaar();
      // Terug tot voor de eerste vraag: de hero komt terug.
      if (!metToestand()) { if (actief) sluit(); return; }
      aan();
      const oud = stap;
      const doel2 = vanAdres();
      if (doel2 === 'uitkomst') { stap = 'uitkomst'; toonUitkomstDirect(); return; }
      stap = doel2;
      tekenVraag(oud === 'uitkomst' || (typeof oud === 'number' && doel2 < oud) ? -1 : 1);
    });
    document.body.dataset.geladen = '1';
    W.klaarVoorStart = true;
  };
})();
