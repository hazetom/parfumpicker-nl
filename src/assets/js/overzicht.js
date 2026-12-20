/* Voor haar en Voor hem: zoeken, filteren en sorteren in "Alle geuren", zonder herladen, en de situaties als tabs op de telefoon.
   Alle kaartjes staan al in de HTML (build.py, build_voor), met data-velden voor richting, prijs, seizoen, moment, sterkte, merk,
   bekend, naam en zoekwoorden. Zonder JavaScript zie je alles, met de bekende namen eerst.
   - Standaard "Bekende namen eerst" (sinds 20 december 2026; was A tot Z, en dan begon de lijst met dure, onbekende flessen).
     Op naam is een keuze (sort=naam). build.py zet de kaartjes al in deze volgorde, zodat er bij het laden niets verspringt.
   - De keuzes staan in het adres (replaceState): ?richting=fris,warm&budget=60&seizoen=..&moment=..&sterkte=..&merk=dior&sort=prijs&zoek=..
     Zo werken delen, de terugknop en de links vanuit de situaties en richtingen. Onbekende waarden negeren we.
   - Per keuze staat tussen haakjes hoeveel geuren die keuze heeft bij de andere filters. Een keuze die niets oplevert, valt weg.
   - Telefoon: Filters opent een paneel van onderen (dialoog, focus blijft erin, Esc sluit). Desktop: elke groep klapt uit onder zijn knop.
   - Zoekwoorden (data/zoekwoorden.json, via ov-gegevens): typ je "zoet" of "vanille", dan staat er boven de lijst een regel "Zoete en warme geuren: 28"
     die met één tik het filter zet. Staat er niets op naam, dan is die regel het antwoord in plaats van "Geen geur gevonden".
   - De kop boven de lijst gaat mee met de richting die je kiest ("28 zoete en warme geuren voor haar"); de rest van de filters staat in de knopjes eronder.
   - Meten (docs/metingen.md): filter-gebruikt, filter-leeg, sorteren, zoeken (plek overzicht), ingang (ook de zoekwoordregel; alleen de naam van de groep), faq-open.
     Nooit de zoekterm zelf. */
(() => {
  'use strict';
  const sectie = document.querySelector('[data-overzicht]');
  const gegevensEl = document.getElementById('ov-gegevens');
  if (!sectie || !gegevensEl) return;
  const CFG = JSON.parse(gegevensEl.textContent);
  const M = window.PPMeet || { event() {}, eenmaal() {} };
  const $ = (s, el = sectie) => el.querySelector(s);
  const $$ = (s, el = sectie) => Array.from(el.querySelectorAll(s));
  const breed = matchMedia('(min-width: 900px)');
  const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WIE = CFG.wie;

  /* ---------- tekst ---------- */
  const LABEL = {
    richting: { fris: 'Fris', bloemig: 'Bloemig', warm: 'Zoet en warm', houtig: 'Houtig' },
    seizoen: { lente_zomer: 'Lente en zomer', herfst_winter: 'Herfst en winter' },
    moment: { dagelijks: 'Elke dag', kantoor: 'Op kantoor', avond: '\u2019s\u00a0Avonds', uitgaan: 'Uitgaan' },
    sterkte: { subtiel: 'Subtiel', gemiddeld: 'Gemiddeld', opvallend: 'Opvallend' }
  };
  const GROEP_NAAM = { richting: 'Geurrichting', budget: 'Budget', seizoen: 'Seizoen', moment: 'Wanneer', sterkte: 'Sterkte', merk: 'Merk' };
  const geuren = n => n === 1 ? '1 geur' : `${n} geuren`;
  const euro = b => `Tot €\u00a0${b}`;

  /* ---------- zoeken: zelfde schoonmaak als zoek_woorden() in build.py ---------- */
  const schoon = t => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // Losse letters ('d&g', 'y s l') worden één woord (dg, ysl): build.py zet de beginletters van een merk in de zoekwoorden.
  const termWoorden = t => {
    const w = schoon(t).replace(/['\u2019`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
    return w.length > 1 && w.every(x => x.length === 1) ? [w.join('')] : w;
  };
  // Elk woord van de zoekterm is het begin van een woord in de naam of het merk. Eén letter moet een heel woord zijn (K van D&G).
  const pastBijTerm = (woorden, index) => woorden.every(w => index.some(z => w.length === 1 ? z === w : z.startsWith(w)));

  /* ---------- de kaartjes ---------- */
  const raster = $('[data-ov-raster]');
  const kaarten = $$('.pk-li', raster).map((el, i) => ({
    el, i,
    richting: el.dataset.richting,
    prijs: parseFloat(el.dataset.prijs) || 0,
    seizoen: (el.dataset.seizoen || '').split(' ').filter(Boolean),
    moment: (el.dataset.moment || '').split(' ').filter(Boolean),
    sterkte: el.dataset.sterkte,
    merk: el.dataset.merk,
    merknaam: el.dataset.merknaam || '',
    bekend: el.dataset.bekend === '' || el.dataset.bekend == null ? Infinity : Number(el.dataset.bekend),
    naam: el.dataset.naam || '',
    zoek: (el.dataset.zoek || '').split(' ').filter(Boolean)
  }));
  const merken = {};
  kaarten.forEach(k => { if (k.merk) merken[k.merk] = k.merknaam; });

  /* ---------- toestand ---------- */
  const MULTI = ['richting', 'seizoen', 'moment', 'sterkte'];
  const SORTS = ['bekend', 'prijs', 'prijs-af', 'naam'];
  const leeg = () => ({ richting: [], seizoen: [], moment: [], sterkte: [], budget: null, merk: null, zoek: '', sort: 'bekend' });
  let S = leeg();
  let zichtbaar = CFG.zichtbaar || 24;

  function uitQuery(zoek) {
    const q = new URLSearchParams(zoek);
    const s = leeg();
    MULTI.forEach(g => {
      const v = (q.get(g) || '').split(',').filter(x => LABEL[g][x]);
      s[g] = v.filter((x, i) => v.indexOf(x) === i);
    });
    const b = Number(q.get('budget'));
    if (CFG.budget.includes(b)) s.budget = b;
    const m = q.get('merk');
    if (m && merken[m]) s.merk = m;
    const so = q.get('sort');
    if (SORTS.includes(so)) s.sort = so;
    s.zoek = (q.get('zoek') || '').slice(0, 60);
    return s;
  }
  function naarQuery(s) {
    const q = new URLSearchParams();
    MULTI.forEach(g => { if (s[g].length) q.set(g, s[g].join(',')); });
    if (s.budget) q.set('budget', String(s.budget));
    if (s.merk) q.set('merk', s.merk);
    if (s.zoek.trim()) q.set('zoek', s.zoek.trim());
    if (s.sort !== 'bekend') q.set('sort', s.sort);
    return q.toString().replace(/%2C/g, ',');
  }
  function zetAdres() {
    const q = naarQuery(S);
    const u = location.pathname + (q ? '?' + q : '') + location.hash;
    if (u !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', u);
  }

  /* ---------- filteren ---------- */
  const PAST = {
    richting: (k, v) => (k.richting || '').split(' ').some(r => v.includes(r)),   // een zoete bloemengeur is 'bloemig warm'
    seizoen: (k, v) => v.some(x => k.seizoen.includes(x)),
    moment: (k, v) => v.some(x => k.moment.includes(x)),
    sterkte: (k, v) => v.includes(k.sterkte),
    budget: (k, v) => k.prijs <= v,
    merk: (k, v) => k.merk === v,
    zoek: (k, v) => pastBijTerm(termWoorden(v), k.zoek)
  };
  const actief = (s, g) => MULTI.includes(g) ? s[g].length > 0 : g === 'zoek' ? termWoorden(s.zoek).length > 0 : s[g] != null;
  function past(k, s, behalve) {
    for (const g in PAST) if (g !== behalve && actief(s, g) && !PAST[g](k, s[g])) return false;
    return true;
  }
  const tel = s => kaarten.reduce((n, k) => n + (past(k, s) ? 1 : 0), 0);
  const zonder = (s, g) => { const t = Object.assign({}, s, { [g]: MULTI.includes(g) ? [] : g === 'zoek' ? '' : null }); MULTI.forEach(x => { if (x !== g) t[x] = s[x].slice(); }); return t; };

  /* ---------- sorteren ---------- */
  const VERGELIJK = {
    bekend: (a, b) => (a.bekend - b.bekend) || a.naam.localeCompare(b.naam, 'nl') || a.i - b.i,
    prijs: (a, b) => (a.prijs - b.prijs) || a.naam.localeCompare(b.naam, 'nl'),
    'prijs-af': (a, b) => (b.prijs - a.prijs) || a.naam.localeCompare(b.naam, 'nl'),
    naam: (a, b) => a.naam.localeCompare(b.naam, 'nl') || a.i - b.i
  };

  /* ---------- de bediening ---------- */
  const balk = $('[data-ov-balk]'), stand = $('[data-ov-stand]');
  const zoekForm = $('[data-ov-zoekform]'), zoekVeld = $('#ov-zoekveld'), zoekWis = $('[data-ov-zoek-wis]');
  const filterKnop = $('[data-ov-filterknop]'), filterN = $('[data-ov-filter-n]');
  const paneel = $('[data-ov-paneel]'), scherm = $('[data-ov-scherm]'), dicht = $('[data-ov-dicht]'), toon = $('[data-ov-toon]');
  const volgorde = $('[data-ov-volgorde]');
  const telling = $('[data-ov-telling]'), chips = $('[data-ov-chips]');
  const wisKnoppen = $$('[data-ov-wis]');
  const leegVak = $('[data-ov-leeg]'), meer = $('[data-ov-meer]');
  const vergoeding = $('.ov-vergoeding');
  const groepen = $$('.ov-groep');
  balk.hidden = false; stand.hidden = false;
  meer.hidden = true;

  function zetInvoer() {
    $$('input[type=checkbox]', paneel).forEach(i => { i.checked = S[i.name].includes(i.value); });
    $$('input[type=radio][name=budget]', paneel).forEach(i => { i.checked = String(S.budget || '') === i.value; });
    if (document.activeElement !== zoekVeld) zoekVeld.value = S.zoek;
    zoekWis.hidden = !zoekVeld.value;
    volgorde.value = S.sort;
  }

  // Aantallen per keuze: hoeveel geuren die keuze heeft bij alle andere filters. Nul en niet gekozen: de keuze valt weg.
  function zetAantallen() {
    groepen.forEach(gr => {
      const g = gr.dataset.groep;
      const basis = zonder(S, g);
      $$('.ov-optie', gr).forEach(li => {
        const inp = li.querySelector('input');
        const v = g === 'budget' ? (inp.value ? Number(inp.value) : null) : inp.value;
        let n;
        if (g === 'budget') n = v == null ? tel(basis) : tel(Object.assign({}, basis, { budget: v }));
        else n = tel(Object.assign({}, basis, { [g]: [v] }));
        li.querySelector('.ov-n').textContent = `(${n})`;
        li.hidden = n === 0 && !inp.checked;
      });
      const zichtbareOpties = $$('.ov-optie:not([hidden])', gr).length;
      gr.classList.toggle('ov-groep--leeg', zichtbareOpties === 0);
      // De tekst op de knop (desktop): wat er gekozen is.
      const tekst = gr.querySelector('[data-groep-tekst]');
      let t = GROEP_NAAM[g];
      if (g === 'budget' && S.budget) t = euro(S.budget);
      else if (MULTI.includes(g) && S[g].length === 1) t = LABEL[g][S[g][0]];
      else if (MULTI.includes(g) && S[g].length > 1) t = `${GROEP_NAAM[g]} (${S[g].length})`;
      tekst.textContent = t;
      gr.classList.toggle('ov-groep--aan', g === 'budget' ? !!S.budget : S[g].length > 0);
    });
  }

  // De gekozen filters als knopjes met een kruisje, plus het merk en de zoekterm.
  function gekozen() {
    const uit = [];
    MULTI.forEach(g => S[g].forEach(v => uit.push({ g, v, label: LABEL[g][v] })));
    if (S.budget) uit.push({ g: 'budget', v: S.budget, label: euro(S.budget) });
    if (S.merk) uit.push({ g: 'merk', v: S.merk, label: merken[S.merk] });
    return uit;
  }
  function haalWeg(g, v) {
    if (MULTI.includes(g)) S[g] = S[g].filter(x => x !== v);
    else S[g] = g === 'zoek' ? '' : null;
  }
  function zetChips() {
    chips.textContent = '';
    const lijst = gekozen();
    if (termWoorden(S.zoek).length) lijst.push({ g: 'zoek', v: '', label: `‘${S.zoek.trim()}’` });
    lijst.forEach(c => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ov-chip';
      b.setAttribute('aria-label', `Haal ${c.label} weg`);
      b.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
      b.firstChild.textContent = c.label;
      b.addEventListener('click', () => {
        const volgende = li.nextElementSibling || li.previousElementSibling;
        haalWeg(c.g, c.v); veranderd();
        const doel = volgende && chips.contains(volgende) ? volgende.querySelector('button') : null;
        (doel || zoekVeld).focus({ preventScroll: true });
      });
      li.appendChild(b); chips.appendChild(li);
    });
    const aantal = gekozen().length;
    wisKnoppen.forEach(w => { w.hidden = !(aantal || termWoorden(S.zoek).length); });
    filterN.hidden = !aantal;
    filterN.textContent = aantal ? ` (${aantal})` : '';
    filterKnop.classList.toggle('ov-filterknop--aan', aantal > 0);
  }

  /* ---------- tekenen ---------- */
  let telTimer = null, vorigAantal = kaarten.length, eerste = true, laatsteLeeg = '';
  function teken({ meldMeteen = false } = {}) {
    const lijst = kaarten.filter(k => past(k, S)).sort(VERGELIJK[S.sort]);
    const aan = new Set(lijst);
    // De volgorde in de pagina gelijk aan de lijst; wat niet past, blijft er verborgen onder staan.
    const volg = lijst.concat(kaarten.filter(k => !aan.has(k)));
    const nu = Array.from(raster.children);
    if (volg.some((k, i) => nu[i] !== k.el)) volg.forEach(k => raster.appendChild(k.el));
    // Altijd hele rijen: 24 kaartjes op vijf kolommen gaf een rij met een gat. Rond af naar boven op het aantal kolommen.
    const kolommen = Math.max(1, getComputedStyle(raster).gridTemplateColumns.split(' ').filter(Boolean).length);
    const tonen = zichtbaar === Infinity ? Infinity : Math.ceil(zichtbaar / kolommen) * kolommen;
    lijst.forEach((k, i) => { k.el.hidden = i >= tonen; });
    kaarten.forEach(k => { if (!aan.has(k)) k.el.hidden = true; });
    const rest = lijst.length - Math.min(tonen, lijst.length);
    meer.hidden = rest <= 0;
    if (rest > 0) meer.textContent = `Toon er nog ${rest}`;
    toon.textContent = lijst.length ? `Toon ${geuren(lijst.length)}` : 'Geen geuren, haal een filter weg';
    raster.hidden = lijst.length === 0;
    if (vergoeding) vergoeding.hidden = lijst.length === 0;
    zetInvoer(); zetAantallen(); zetChips(); zetKop(lijst.length); zetTips(lijst.length);
    // Het aantal voor een schermlezer: bij typen pas als het even stil is.
    const tekst = lijst.length ? geuren(lijst.length) : 'Geen geuren';
    clearTimeout(telTimer);
    if (meldMeteen || eerste) telling.textContent = tekst;
    else telTimer = setTimeout(() => { telling.textContent = tekst; }, 700);
    tekenLeeg(lijst.length);
    vorigAantal = lijst.length;
    eerste = false;
    return lijst;
  }

  const el = (tag, klasse, tekst) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst != null) e.textContent = tekst; return e; };

  /* ---------- de kop boven de lijst ---------- */
  // "Alle 110 geuren voor haar", en na een richting "28 zoete en warme geuren voor haar". Alleen de richting (en bij niets "Zachte") staat in de kop,
  // de rest van de keuzes staat in de knopjes eronder. Op de telefoon staat "geuren voor haar" op een eigen regel (CSS, .ov-kop-b): de kop is dan
  // altijd twee regels hoog, hoeveel woorden de richting ook heeft, en de lijst eronder verspringt niet.
  const kopEl = $('#ov-alle-kop');
  const RICHTING_ADJ = { fris: 'frisse', bloemig: 'bloemige', warm: 'zoete en warme', houtig: 'houtige' };
  const STERKTE_ADJ = { subtiel: 'zachte', opvallend: 'opvallende' };
  function zetKop(aantal) {
    if (!kopEl) return;
    // Geeft alleen de zoekterm niets, dan beschrijft de kop de pagina zonder die term: het antwoord op de term staat in het vak eronder.
    let st = S, n = aantal;
    if (aantal === 0 && termWoorden(S.zoek).length) { st = zonder(S, 'zoek'); n = tel(st); }
    const metFilter = MULTI.some(g => st[g].length) || st.budget || st.merk || termWoorden(st.zoek).length;
    const adj = st.richting.length && st.richting.length <= 2
      ? st.richting.map(r => RICHTING_ADJ[r]).join(' of ')
      : (!st.richting.length && st.sterkte.length === 1 ? STERKTE_ADJ[st.sterkte[0]] || '' : '');
    const geurWoord = n === 1 ? 'geur' : 'geuren';
    const voor = !metFilter ? `Alle ${n}` : n === 0 ? 'Geen' : `${n}${adj ? ' ' + adj : ''}`;
    const tekst = `${voor} ${geurWoord}`;
    if (kopEl.dataset.tekst === tekst) return;
    kopEl.dataset.tekst = tekst;
    const b = document.createElement('span');
    b.className = 'ov-kop-b';
    const em = document.createElement('em');
    em.textContent = WIE;
    kopEl.textContent = voor + ' ';
    b.append(`${geurWoord} voor `, em);
    kopEl.appendChild(b);
  }

  /* ---------- zoekwoorden: "zoet" wijst naar Zoete en warme geuren ---------- */
  const GROEPEN = CFG.woorden || [];
  const SLEUTEL = Object.create(null);
  GROEPEN.forEach((g, i) => g.w.forEach(w => { if (!(w in SLEUTEL)) SLEUTEL[w] = i; }));
  // Woordjes die een zoekterm niet anders maken: "zoet parfum dames" zoekt op "zoet".
  const STOP = new Set('de het een voor mijn jouw je jij van euro eur naar bij met en of parfum parfums geur geuren dames heren haar hem'.split(' '));
  const zoekDelen = t => schoon(t).replace(/['\u2019`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  const filterState = f => uitQuery('?' + f);
  const filterActief = f => {
    const t = filterState(f);
    return MULTI.every(g => t[g].every(v => S[g].includes(v))) && (t.budget == null || S.budget === t.budget)
      && (MULTI.some(g => t[g].length) || t.budget != null);
  };
  // Welke groepen hoort deze term bij? Eerst de hele term; alleen als er niets op naam past (losse) ook elk woord los.
  function zoekwoordTips(term, losse) {
    if (!GROEPEN.length) return [];
    const delen = zoekDelen(term);
    const vol = delen.join(' '), kern = delen.filter(w => !STOP.has(w)).join(' ');
    let nrs = [];
    if (vol in SLEUTEL) nrs = [SLEUTEL[vol]];
    else if (kern in SLEUTEL) nrs = [SLEUTEL[kern]];
    else if (losse) kern.split(' ').forEach(w => { if (w in SLEUTEL && !nrs.includes(SLEUTEL[w])) nrs.push(SLEUTEL[w]); });
    return nrs.sort((a, b) => a - b).slice(0, 2).map(i => GROEPEN[i])
      .map(g => ({ g, n: tel(filterState(g.f)) })).filter(x => x.n > 0 && !filterActief(x.g.f));
  }
  function tipKnop(x, groot) {
    const b = el('button', 'ov-tip' + (groot ? ' ov-tip--groot' : ''));
    b.type = 'button';
    b.append(el('span', 'ov-tip-tekst', `${x.g.t}: ${x.n}`), el('span', 'ov-tip-actie', 'Toon ze'));
    b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>');
    b.addEventListener('click', () => {
      M.event('ingang', { soort: 'zoekwoord', naam: x.g.n });
      S = filterState(x.g.f);
      veranderd({ meldMeteen: true });
      kopEl.focus({ preventScroll: true });
    });
    return b;
  }
  const tipsEl = el('div', 'ov-tips');
  tipsEl.hidden = true;
  stand.after(tipsEl);
  function zetTips(aantal) {
    const tips = aantal > 0 && termWoorden(S.zoek).length ? zoekwoordTips(S.zoek, false) : [];
    const sleutel = tips.map(x => x.g.n + x.n).join();
    if (tipsEl.dataset.sleutel === sleutel) return;
    tipsEl.dataset.sleutel = sleutel;
    tipsEl.textContent = '';
    tips.forEach(x => tipsEl.appendChild(tipKnop(x, false)));
    tipsEl.hidden = !tips.length;
  }

  /* ---------- lege toestand ---------- */
  function keuzehulpLink(van) {
    const q = new URLSearchParams();
    q.set('voor', WIE);
    if (S.moment.length) q.set('moment', S.moment.join(','));
    if (S.seizoen.length) q.set('seizoen', S.seizoen.join(','));
    if (S.budget) q.set('budget', String(S.budget));
    q.set('stap', '2'); q.set('van', van);
    const a = el('a', 'knop', 'Laat de keuzehulp zoeken');
    a.href = CFG.keuzehulp + '?' + q.toString().replace(/%2C/g, ',') + '#vak';
    return a;
  }
  function tekenLeeg(aantal) {
    if (aantal > 0) { leegVak.hidden = true; leegVak.textContent = ''; laatsteLeeg = ''; return; }
    const metZoek = termWoorden(S.zoek).length > 0;
    const zoekAlleen = metZoek ? tel(Object.assign(leeg(), { zoek: S.zoek })) : 1;
    const sleutel = naarQuery(S);
    if (sleutel === laatsteLeeg) return;
    laatsteLeeg = sleutel;
    leegVak.textContent = '';
    leegVak.hidden = false;
    if (metZoek && zoekAlleen === 0) {
      // Het zoekwoord zelf geeft niets voor deze pagina. Is het een woord als "zoet" of "vanille", dan wijzen we de richting aan.
      const tips = zoekwoordTips(S.zoek, true);
      if (!eerste) M.event('zoeken', { plek: 'overzicht', soort: tips.length ? 'woord' : 'niets' });
      const wis = el('button', 'knop knop-stil', 'Wis de zoekterm');
      wis.type = 'button';
      wis.addEventListener('click', () => { S.zoek = ''; veranderd(); zoekVeld.focus(); });
      const knoppen = el('div', 'ov-leeg-knoppen');
      if (tips.length) {
        leegVak.appendChild(el('h3', 'ov-leeg-kop', `Geuren voor ${WIE} bij ‘${S.zoek.trim()}’`));
        const rij = el('div', 'ov-tips ov-tips--leeg');
        tips.forEach(x => rij.appendChild(tipKnop(x, true)));
        leegVak.appendChild(rij);
        knoppen.append(wis);
        leegVak.appendChild(knoppen);
        const hint = el('div', 'ov-leeg-hint');
        leegVak.appendChild(hint);
        zoekElders(S.zoek, hint, true);
        return;
      }
      leegVak.appendChild(el('h3', 'ov-leeg-kop', `Geen geur voor ${WIE} gevonden met ‘${S.zoek.trim()}’`));
      const hint = el('div', 'ov-leeg-hint');
      hint.appendChild(el('p', null, 'We kijken even verder…'));
      leegVak.appendChild(hint);
      knoppen.append(wis, keuzehulpLink(`voor-${WIE}-leeg`));
      leegVak.appendChild(knoppen);
      zoekElders(S.zoek, hint);
      return;
    }
    if (!eerste) M.event('filter-leeg');
    // Filters (en eventueel de zoekterm) samen geven niets: noem ze, en laat je er één weghalen.
    const delen = [];
    MULTI.forEach(g => { if (S[g].length) delen.push({ g, label: S[g].map(v => LABEL[g][v]).join(' of ') }); });
    if (S.budget) delen.push({ g: 'budget', label: euro(S.budget) });
    if (S.merk) delen.push({ g: 'merk', label: merken[S.merk] });
    if (metZoek) delen.push({ g: 'zoek', label: `‘${S.zoek.trim()}’` });
    leegVak.appendChild(el('h3', 'ov-leeg-kop', 'Niets dat bij al deze keuzes past'));
    const zin = el('p', 'ov-leeg-zin');
    zin.append('Met ');
    delen.forEach((d, i) => {
      if (i) zin.append(i === delen.length - 1 ? ' en ' : ', ');
      zin.appendChild(el('strong', null, d.label));
    });
    zin.append(`${delen.length > 1 ? ' samen' : ''} vinden we geen geur voor ${WIE}. Haal er één weg:`);
    leegVak.appendChild(zin);
    const rij = el('ul', 'ov-leeg-weg');
    rij.setAttribute('role', 'list');
    delen.forEach(d => {
      const n = tel(zonder(S, d.g));
      if (!n) return;
      const li = el('li');
      const b = el('button', 'ov-chip ov-chip--weg', `Zonder ${d.label} (${n})`);
      b.type = 'button';
      b.addEventListener('click', () => {
        S = zonder(S, d.g); veranderd({ meldMeteen: true });
        $('#ov-alle-kop').focus({ preventScroll: true });
      });
      li.appendChild(b); rij.appendChild(li);
    });
    leegVak.appendChild(rij);
    const knoppen = el('div', 'ov-leeg-knoppen');
    const wis = el('button', 'knop knop-stil', 'Alles wissen');
    wis.type = 'button';
    wis.addEventListener('click', () => { wisAlles(); $('#ov-alle-kop').focus({ preventScroll: true }); });
    knoppen.append(keuzehulpLink(`voor-${WIE}-leeg`), wis);
    leegVak.appendChild(knoppen);
  }

  // Zoekterm zonder uitkomst: staat de geur bij de ander, of kennen we hem maar is hij nu niet te koop? (assets/data/namen.json)
  let namen = null;
  function laadNamen() {
    if (!namen) namen = fetch(CFG.namen).then(r => r.ok ? r.json() : []).catch(() => []);
    return namen;
  }
  function zoekElders(term, hint, alleenTreffers) {
    const woorden = termWoorden(term);
    laadNamen().then(rijen => {
      if (!hint.isConnected || S.zoek !== term) return;
      const letters = m => { const w = schoon(m).split(/[^a-z0-9]+/).filter(Boolean); return w.length > 1 ? [w.map(x => x[0]).join('')] : []; };
      const index = r => { const t = r[1] + ' ' + r[2]; return schoon(t).replace(/['\u2019`-]/g, '').split(/[^a-z0-9]+/).concat(schoon(t).split(/[^a-z0-9]+/), letters(r[2])).filter(Boolean); };
      const treffers = rijen.filter(r => pastBijTerm(woorden, index(r)));
      const bijAnder = treffers.filter(r => r[4] && r[3] === CFG.ander).slice(0, 2);
      const nietTeKoop = treffers.filter(r => !r[4]).slice(0, 2);
      hint.textContent = '';
      bijAnder.forEach(r => {
        const p = el('p');
        p.append(`Bij Voor ${CFG.ander} staat wel `);
        const a = el('a', null, `${r[1]} van ${r[2]}`);
        a.href = CFG.anderPad + '?zoek=' + encodeURIComponent(term.trim()) + '#alle';
        p.append(a, '.');
        hint.appendChild(p);
      });
      nietTeKoop.forEach(r => {
        const p = el('p');
        p.append(`We kennen ${r[1]} van ${r[2]}, maar die is nu niet te koop. `);
        const a = el('a', null, r[5] ? 'Bekijk geuren die erop lijken' : 'Bekijk de geur');
        a.href = CFG.base + 'parfums/' + r[0] + '/index.html' + (r[5] ? '#vergelijk-kop' : '');
        p.append(a, '.');
        hint.appendChild(p);
      });
      if (!bijAnder.length && !nietTeKoop.length && !alleenTreffers) hint.appendChild(el('p', null, 'Kijk of het anders gespeld wordt, of zoek alleen op het merk.'));
    });
  }

  /* ---------- veranderingen ---------- */
  function veranderd(opties = {}) {
    zichtbaar = CFG.zichtbaar || 24;
    teken(opties);
    zetAdres();
  }
  function wisAlles() {
    const sort = S.sort;
    S = leeg(); S.sort = sort;
    veranderd({ meldMeteen: true });
  }
  wisKnoppen.forEach(w => w.addEventListener('click', () => {
    const inPaneel = paneel.contains(w);
    wisAlles();
    if (!inPaneel) zoekVeld.focus({ preventScroll: true });
  }));

  paneel.addEventListener('change', e => {
    const i = e.target;
    if (!i.name) return;
    if (i.type === 'checkbox') {
      S[i.name] = i.checked ? S[i.name].concat(i.value) : S[i.name].filter(x => x !== i.value);
      if (i.checked) M.event('filter-gebruikt', { filter: i.name, waarde: i.value });
    } else if (i.type === 'radio') {
      S.budget = i.value ? Number(i.value) : null;
      if (S.budget) M.event('filter-gebruikt', { filter: 'budget', waarde: i.value });
    }
    veranderd({ meldMeteen: true });
    // Eén keuze (budget) op desktop: de uitklaplijst gaat dicht, de focus terug op zijn knop.
    if (i.type === 'radio' && breed.matches) { const gr = i.closest('.ov-groep'); if (gr && gr.classList.contains('open')) sluitGroepen(null, true); }
  });

  let zoekTimer = null;
  // Het getypte woord tellen (besluit Tom, 20-12-2026, staat in de privacyverklaring): schoongemaakt, als het even stil is,
  // één keer per woord per pagina, met het aantal geuren dat overblijft. Zelfde event als het zoekveld bovenin (zoekveld.js).
  let woordTimer = null; const woordGemeld = {};
  const meetWoord = () => {
    const w = String(zoekVeld.value || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 40);
    clearTimeout(woordTimer);
    if (!w || /@/.test(w) || w.replace(/\D/g, '').length >= 6 || woordGemeld[w]) return;
    woordGemeld[w] = 1;
    try { M.event('zoekwoord', { zoekwoord: w, resultaten: tel(Object.assign({}, S, { zoek: zoekVeld.value.slice(0, 60) })), plek: 'overzicht' }); } catch (e) { /* meten mag nooit iets stukmaken */ }
  };
  zoekVeld.addEventListener('input', () => {
    zoekWis.hidden = !zoekVeld.value;
    clearTimeout(zoekTimer);
    zoekTimer = setTimeout(() => { S.zoek = zoekVeld.value.slice(0, 60); veranderd(); }, 140);
    clearTimeout(woordTimer);
    woordTimer = setTimeout(meetWoord, 1500);
  });
  // Wie typt en meteen klikt of weggaat, telt ook
  addEventListener('pagehide', () => { if (zoekVeld.value) meetWoord(); });
  document.addEventListener('click', e => { if (e.target.closest('a[href]') && zoekVeld.value) meetWoord(); }, true);
  zoekForm.addEventListener('submit', e => {
    e.preventDefault();
    clearTimeout(zoekTimer);
    S.zoek = zoekVeld.value.slice(0, 60);
    veranderd({ meldMeteen: true });
    if (!breed.matches) zoekVeld.blur();   // het toetsenbord dicht, de lijst in beeld
  });
  zoekVeld.addEventListener('keydown', e => {
    if (e.key === 'Escape' && zoekVeld.value) { e.preventDefault(); zoekVeld.value = ''; S.zoek = ''; veranderd({ meldMeteen: true }); zoekWis.hidden = true; }
  });
  zoekWis.addEventListener('click', () => { zoekVeld.value = ''; S.zoek = ''; veranderd({ meldMeteen: true }); zoekVeld.focus(); });

  volgorde.addEventListener('change', () => {
    S.sort = SORTS.includes(volgorde.value) ? volgorde.value : 'bekend';
    M.event('sorteren', { op: S.sort });
    veranderd({ meldMeteen: true });
  });

  meer.addEventListener('click', () => {
    const lijst = kaarten.filter(k => !k.el.hidden).length;
    zichtbaar = Infinity;
    teken({ meldMeteen: true });
    // De focus naar het eerste kaartje dat er nu bij kwam.
    const nieuw = kaarten.filter(k => past(k, S)).sort(VERGELIJK[S.sort])[lijst];
    if (nieuw) nieuw.el.querySelector('.pk-naam a').focus();
  });

  // Een klik op een kaartje terwijl er een zoekterm staat: iemand koos een zoekresultaat (zonder de term zelf te sturen).
  raster.addEventListener('click', e => {
    if (termWoorden(S.zoek).length && e.target.closest('.pk-naam a, .pk-foto, .pk-knop')) M.eenmaal('zoeken', { plek: 'overzicht', soort: 'parfum' });
  });

  /* ---------- het paneel van onderen (telefoon) ---------- */
  let paneelOpen = false;
  const focusbaar = () => $$('button, input, select, a[href]', paneel).filter(x => !x.disabled && x.offsetParent !== null);
  function zetPaneel(open, { stilletjes = false } = {}) {
    paneelOpen = open;
    filterKnop.setAttribute('aria-expanded', String(open));
    paneel.classList.toggle('ov-paneel--open', open);
    scherm.hidden = !open;
    document.documentElement.classList.toggle('ov-paneel-open', open);
    if (open) {
      paneel.setAttribute('role', 'dialog'); paneel.setAttribute('aria-modal', 'true');
      if (!stil() && paneel.animate) paneel.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
      requestAnimationFrame(() => dicht.focus());
    } else {
      paneel.removeAttribute('role'); paneel.removeAttribute('aria-modal');
      if (!stilletjes) filterKnop.focus();
    }
  }
  filterKnop.addEventListener('click', () => zetPaneel(!paneelOpen));
  dicht.addEventListener('click', () => zetPaneel(false));
  scherm.addEventListener('click', () => zetPaneel(false));
  toon.addEventListener('click', () => {
    zetPaneel(false, { stilletjes: true });
    const kop = $('#ov-alle-kop');
    kop.scrollIntoView({ behavior: stil() ? 'auto' : 'smooth', block: 'start' });
    kop.focus({ preventScroll: true });
  });
  paneel.addEventListener('keydown', e => {
    if (!paneelOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); zetPaneel(false); return; }
    if (e.key !== 'Tab') return;
    const f = focusbaar();
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  /* ---------- uitklaplijsten per groep (desktop) ---------- */
  function sluitGroepen(behalve, terugFocus) {
    groepen.forEach(gr => {
      if (gr === behalve || !gr.classList.contains('open')) return;
      gr.classList.remove('open');
      const k = gr.querySelector('.ov-groep-knop');
      k.setAttribute('aria-expanded', 'false');
      if (terugFocus) k.focus();
    });
  }
  groepen.forEach(gr => {
    const knop = gr.querySelector('.ov-groep-knop');
    knop.addEventListener('click', () => {
      const open = !gr.classList.contains('open');
      sluitGroepen(gr);
      gr.classList.toggle('open', open);
      knop.setAttribute('aria-expanded', String(open));
      if (open) { const eerste = gr.querySelector('.ov-optie:not([hidden]) input'); if (eerste) eerste.focus(); }
    });
    gr.addEventListener('keydown', e => {
      if (e.key === 'Escape' && gr.classList.contains('open')) { e.preventDefault(); gr.classList.remove('open'); knop.setAttribute('aria-expanded', 'false'); knop.focus(); }
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.ov-groep')) sluitGroepen(null); });
  document.addEventListener('focusin', e => { if (breed.matches && !e.target.closest('.ov-groep')) sluitGroepen(null); });
  const wissel = () => {
    if (breed.matches && paneelOpen) zetPaneel(false, { stilletjes: true });
    if (!breed.matches) sluitGroepen(null);
  };
  breed.addEventListener ? breed.addEventListener('change', wissel) : breed.addListener(wissel);

  /* ---------- links vanuit situaties, richtingen en bekende namen ---------- */
  document.querySelectorAll('a[data-ov-filter]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    S = uitQuery(new URL(a.href, location.href).search);
    veranderd({ meldMeteen: true });
    const kop = $('#ov-alle-kop');
    if (location.hash !== '#alle') history.replaceState(history.state, '', location.pathname + location.search + '#alle');
    kop.scrollIntoView({ behavior: stil() ? 'auto' : 'smooth', block: 'start' });
    kop.focus({ preventScroll: true });
  }));

  /* ---------- situaties: tabs op de telefoon, vier vakken op desktop ---------- */
  const sitKnoppenRij = document.querySelector('.ov-sit-knoppen');
  const sitKnoppen = sitKnoppenRij ? Array.from(sitKnoppenRij.querySelectorAll('[data-sit-knop]')) : [];
  const sitPanelen = Array.from(document.querySelectorAll('.ov-sit'));
  let sitGekozen = sitKnoppen.length ? sitKnoppen[0].dataset.sitKnop : null;
  function zetSituaties() {
    if (!sitKnoppen.length) return;
    const tabs = !breed.matches;
    sitKnoppenRij.hidden = !tabs;
    sitKnoppen.forEach(k => {
      const aan = k.dataset.sitKnop === sitGekozen;
      k.setAttribute('role', 'tab'); k.id = 'sit-knop-' + k.dataset.sitKnop;
      k.setAttribute('aria-selected', String(aan)); k.tabIndex = aan ? 0 : -1;
    });
    sitPanelen.forEach(p => {
      const aan = p.dataset.sit === sitGekozen;
      if (tabs) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'sit-knop-' + p.dataset.sit); p.hidden = !aan; }
      else { p.removeAttribute('role'); p.setAttribute('aria-labelledby', 'sit-' + p.dataset.sit + '-kop'); p.hidden = false; }
    });
  }
  sitKnoppen.forEach((k, i) => {
    k.addEventListener('click', () => { sitGekozen = k.dataset.sitKnop; zetSituaties(); });
    k.addEventListener('keydown', e => {
      const stap = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!stap && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      const n = e.key === 'Home' ? sitKnoppen[0] : e.key === 'End' ? sitKnoppen[sitKnoppen.length - 1] : sitKnoppen[(i + stap + sitKnoppen.length) % sitKnoppen.length];
      sitGekozen = n.dataset.sitKnop; zetSituaties(); n.focus();
      n.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  });
  breed.addEventListener ? breed.addEventListener('change', zetSituaties) : breed.addListener(zetSituaties);
  zetSituaties();
  // Een link als /voor-haar/#sit-moeder (bijvoorbeeld uit het zoeken) kiest die situatie en brengt hem in beeld, ook als het een tab is.
  function situatieUitAdres() {
    const m = /^#sit-([a-z0-9-]+)$/.exec(location.hash);
    if (!m || !sitKnoppen.some(k => k.dataset.sitKnop === m[1])) return;
    sitGekozen = m[1]; zetSituaties();
    const kop = document.getElementById('sit-' + m[1]);
    const stil = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (kop) requestAnimationFrame(() => kop.scrollIntoView({ block: 'start', behavior: stil ? 'auto' : 'smooth' }));
  }
  situatieUitAdres();
  addEventListener('hashchange', situatieUitAdres);

  /* ---------- vragen ---------- */
  document.querySelectorAll('.ov-faq details[data-faq]').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) M.event('faq-open', { nr: Number(d.dataset.faq) });
  }));

  /* ---------- beginnen ---------- */
  S = uitQuery(location.search);
  teken({ meldMeteen: true });
  zetAdres();
  // Terug naar deze pagina uit de cache van de browser: de toestand uit het adres opnieuw tekenen.
  addEventListener('pageshow', e => { if (e.persisted) { S = uitQuery(location.search); zichtbaar = CFG.zichtbaar || 24; teken({ meldMeteen: true }); } });
})();
