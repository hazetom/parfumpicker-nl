/* De keuzehulp op de Home: zes vragen, het rekenmoment en dan door naar /uitslag/.
   Het venster (alle vragen) staat al in de HTML, gemaakt door build.py. Dit bestand doet de rest:
   - de toestand in het adres (adres.js), met een nieuwe regel in de geschiedenis per vraag, zodat de terugknop
     van de browser een vraag teruggaat en een gedeelde link op dezelfde vraag uitkomt;
   - de rekenmachine (engine.js en bronnen.js) pas laden als dat nodig is;
   - de meegroeiende zin, het aftellende getal en het flesje onderin, met getallen uit ParfumEngine.explain();
   - toetsenbord en schermlezer: de focus gaat naar de vraagkop, de zin staat in een aria-live-gebied. */
(() => {
  const vak = document.querySelector('.wz-vak');
  const app = document.querySelector('[data-wz]');
  if (!vak || !app) return;
  const A = window.PPAdres;
  const CFG = window.PP_CONFIG || {};
  const Fles = window.PPFles;
  const M = window.PPMeet;   // meet.js: anonieme tellingen (Umami), zie docs/metingen.md
  // wizard-gestart: één keer per paginabezoek, bij het eerste antwoord. wizard-verder: een vraag is beantwoord en we gaan door
  // (vraag = het nummer van die vraag, 1 tot 6). Alleen als de bezoeker zelf doorgaat, niet bij terug of een gedeelde link.
  // van: waar de bezoeker de keuzehulp startte (&van=parfum in het adres, zie docs/metingen.md). We lezen het één keer en halen het
  // meteen uit het adres, zodat het niet in een gedeelde link of in de uitslag terechtkomt. Zonder van: home.
  const VAN = (() => {
    const q = new URLSearchParams(location.search);
    if (!q.has('van')) return '';
    const v = (q.get('van') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
    q.delete('van');
    const rest = q.toString().replace(/%2C/g, ',');
    history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    return v;
  })();
  const gestart = () => M.eenmaal('wizard-gestart', { van: VAN || 'home' });
  const meetVerder = vraag => { gestart(); M.event('wizard-verder', { vraag }); };
  const $ = (s, el = app) => el.querySelector(s);
  const $$ = (s, el = app) => [...el.querySelectorAll(s)];
  const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const breed = () => matchMedia('(min-width: 1000px)').matches;
  const UIT = 'cubic-bezier(.22, 1, .36, 1)';
  const RUSTIG = 'cubic-bezier(.4, 0, .2, 1)';   // het venster groeit en krimpt rustig, zonder schok aan begin of eind
  const titel0 = document.title;
  const html = document.documentElement;

  /* ---------- teksten per ontvanger ---------- */
  const VOOR = {
    haar: {
      wie: 'dames', zin: 'Voor haar', bij: 'bij haar',
      v2: 'Draagt ze nu een parfum dat je <em>kent?</em>', v3: 'Hoe zou je haar <em>omschrijven?</em>', v5: 'Wanneer draagt ze het <em>vooral?</em>',
      richting: 'Welke kant gaat haar smaak op?', subtiel: 'Dichtbij, alleen wie naast haar staat ruikt het', opvallend: 'Je ruikt het nog even als ze voorbijloopt',
      geur: n => `ze draagt ${n}`, weet: 'je weet niet wat ze draagt', houdt: w => `ze houdt van iets ${w}`,
      voorbeeld: 'Bijvoorbeeld Daisy'
    },
    hem: {
      wie: 'heren', zin: 'Voor hem', bij: 'bij hem',
      v2: 'Draagt hij nu een parfum dat je <em>kent?</em>', v3: 'Hoe zou je hem <em>omschrijven?</em>', v5: 'Wanneer draagt hij het <em>vooral?</em>',
      richting: 'Welke kant gaat zijn smaak op?', subtiel: 'Dichtbij, alleen wie naast hem staat ruikt het', opvallend: 'Je ruikt het nog even als hij voorbijloopt',
      geur: n => `hij draagt ${n}`, weet: 'je weet niet wat hij draagt', houdt: w => `hij houdt van iets ${w}`,
      voorbeeld: 'Bijvoorbeeld Legend'
    },
    zelf: {
      wie: 'alle', zin: 'Voor jezelf', bij: 'bij je',
      v2: 'Draag je nu een parfum dat je <em>mooi vindt?</em>', v3: 'Hoe zou je jezelf <em>omschrijven?</em>', v5: 'Wanneer draag je het <em>vooral?</em>',
      richting: 'Welke kant wil je op?', subtiel: 'Dichtbij, alleen wie naast je staat ruikt het', opvallend: 'Je ruikt het nog even als je voorbijloopt',
      geur: n => `je draagt nu ${n}`, weet: 'je begint zonder voorbeeld', houdt: w => `je zoekt iets ${w}`,
      voorbeeld: 'Bijvoorbeeld CK One'
    }
  };
  const WOORD = { Fris: 'fris', Bloemig: 'bloemig', Amber: 'warm', Houtachtig: 'houtig' };
  const IETS = { fris: 'fris', bloemig: 'bloemigs', warm: 'warms', houtig: 'houtigs' };
  const RICHTING_ZIN = { fris: 'fris', bloemig: 'bloemig', warm: 'warm', houtig: 'houtig' };
  const STERKTE = { subtiel: 'subtiel', gemiddeld: 'gemiddeld sterk', opvallend: 'opvallend' };
  const MOMENT = { dagelijks: 'elke dag', kantoor: 'op kantoor', avond: "'s avonds", uitgaan: 'om uit te gaan' };
  const euro = n => '€\u00a0' + n;   // vaste spatie, zoals tekst.js
  const groot = s => /^'s\s/.test(s) ? s.slice(0, 3) + s.charAt(3).toUpperCase() + s.slice(4) : s.charAt(0).toUpperCase() + s.slice(1);
  const opsomming = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];
  const CONC = { EDT: 'eau de toilette', EDP: 'eau de parfum', Parfum: 'parfum', 'Parfum Intense': 'parfum intense', 'Extrait de Parfum': 'extrait de parfum' };
  const subVan = p => p.merk + ', ' + (CONC[p.concentratie] || p.concentratie.toLowerCase());

  /* ---------- toestand ---------- */
  const S = A.leeg();
  let huidig = 1;          // 1 t/m 6, 7 is het rekenmoment
  const zetLeeg = () => { Object.assign(S, A.leeg()); delete S.anders; andersLeeg = false; laatst = null; };
  let andersLeeg = false;  // true als alleen de eigen woorden bij vraag 3 de vraag beantwoordden
  let laatst = null;       // welk stukje van de zin als laatste is veranderd (licht even op)
  const heeftAntwoord = () => A.naarQuery(S) !== '';

  /* ---------- de rekenmachine: pas laden als het nodig is ---------- */
  let bronnen = null, laden = null, perId = null, famVan = null, basis = null;
  const laadScript = src => new Promise((ok, mis) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mis; document.head.append(s);
  });
  const laadRekenaar = () => laden || (laden = (window.ParfumEngine ? Promise.resolve() : laadScript(CFG.engine))
    .then(() => window.PP_BRONNEN ? null : laadScript(CFG.data))
    .then(() => {
      bronnen = window.PP_BRONNEN;
      perId = new Map(bronnen.parfums.map(p => [p.id, p]));
      famVan = new Map(bronnen.parfums.map(p => [p.id, p.familie_hoofd]));
      // De getallen van het begin: alles wat we kennen, en wat daarvan te koop is.
      try {
        basis = window.ParfumEngine.explain(bronnen, A.naarAntwoorden(A.leeg()));
        $$('[data-wz-totaal]', vak).forEach(s => { s.textContent = basis.trechter.totaal; });
        $$('[data-wz-koopbaar]', vak).forEach(s => { s.textContent = basis.trechter.teKoop; });
      } catch (e) { /* de getallen uit de HTML blijven staan */ }
      zoekVeld.disabled = S.geuren.length >= 2; zoekVeld.placeholder = placeholder();
      return bronnen;
    }).catch(e => { laden = null; zoekStatus.classList.add('wz-vast'); zoekStatus.textContent = 'De lijst met parfums kon niet laden. Ververs de pagina, of kies \u2018Weet ik niet\u2019.'; throw e; }));
  const laadRustig = () => {
    if (navigator.connection && navigator.connection.saveData) return;
    (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => laadRekenaar().catch(() => {}));
  };

  const budgetMax = () => typeof S.budget === 'number' ? S.budget : null;
  const antwoorden = () => A.naarAntwoorden(S, perId);

  // Het getal komt uit de trechter (direct te koop, binnen het budget). De richting komt uit de top van explain();
  // zolang er nog niets te wegen valt, staat de top op alfabet en tellen we de hele pool die te koop is.
  function reken() {
    const a = antwoorden();
    const r = window.ParfumEngine.explain(bronnen, a, { leden: true });
    const gewogen = a.bekendeGeurIds.length || a.richting || a.karakter.length || a.sterkte || a.moment.length || a.seizoen.length;
    const ids = gewogen || !r.trechterLeden ? r.top.map(t => t.id) : r.trechterLeden.teKoop;
    const fam = { Fris: 0, Bloemig: 0, Amber: 0, Houtachtig: 0 };
    ids.forEach(id => { const f = famVan.get(id); if (f in fam) fam[f]++; });
    return { teKoop: r.trechter.teKoop, fam, top: r.top };
  }
  const mixVan = fam => ({ fris: fam.Fris, bloemig: fam.Bloemig, warm: fam.Amber, hout: fam.Houtachtig });
  function richtingTekst(fam) {
    const tot = Object.values(fam).reduce((x, y) => x + y, 0);
    if (!tot) return '';
    const r = Object.entries(fam).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
    const deel = i => r[i] ? r[i][1] / tot : 0, w = i => WOORD[r[i][0]];
    if (deel(0) >= .6) return 'Vooral ' + w(0) + (deel(1) >= .1 ? ', met iets ' + IETS[w(1)] : '');
    if (deel(0) + deel(1) >= .8) return groot(w(0)) + ' en ' + w(1);
    if (r.length === 4 && deel(3) >= .12) return 'Nog alle kanten op';
    return groot(w(0)) + ', ' + w(1) + ' en ' + w(2);
  }

  /* ---------- het flesje en de meegroeiende zin ---------- */
  const flesVak = $('[data-wz-fles]');
  flesVak.innerHTML = Fles.svg({ vulling: .55 });
  const fles = () => flesVak.querySelector('svg');
  const zinEl = $('[data-wz-zin]'), richtingEl = $('[data-wz-richting]'), getalEl = $('[data-wz-getal]'), meld = $('[data-wz-meld]');
  const aantalTekstEl = $('[data-wz-tekst-aantal]'), talEl = aantalTekstEl.parentElement;
  const VOLGORDE_ZIN = 'Dit bepaalt de volgorde';
  let getal = Number(getalEl.textContent) || 0, getalAnim = 0;
  function telNaar(doel) {
    cancelAnimationFrame(getalAnim);
    const van = getal, t0 = performance.now(), duur = stil() || van === doel ? 0 : 900;
    const stap = t => {
      const p = duur ? Math.min(1, (t - t0) / duur) : 1;
      getal = Math.round(van + (doel - van) * (1 - Math.pow(1 - p, 3)));
      getalEl.textContent = getal;
      if (p < 1) getalAnim = requestAnimationFrame(stap);
    };
    getalAnim = requestAnimationFrame(stap);
  }
  // Hoe ver het flesje gevuld is, volgt het aantal beantwoorde vragen; de kleuren volgen de uitkomst.
  const aantalBeantwoord = () => [1, 2, 3, 4, 5, 6].filter(n => A.beantwoord[n](S)).length;
  const geurNamen = () => S.geuren.map(id => (perId && perId.get(id) ? perId.get(id).naam : '')).filter(Boolean);

  // De regel bestaat uit groepjes, gescheiden door een middenpunt; het eerste groepje staat vet.
  // Elk stukje heeft een sleutel, zodat we het nieuwste stukje kunnen laten oplichten.
  function zinStukjes() {
    const v = VOOR[S.voor];
    if (!v) return [];
    const groepen = [[{ k: 'voor', t: v.zin }]];
    if (S.geurWeetNiet) groepen.push([{ k: S.richting ? 'richting' : 'geur', t: S.richting ? v.houdt(IETS[S.richting]) : v.weet }]);
    else if (S.geuren.length && geurNamen().length) groepen.push([{ k: 'geur', t: v.geur(opsomming(geurNamen())) }]);
    const midden = [];
    if (S.karakter && S.karakter.length) midden.push({ k: 'karakter', t: opsomming(S.karakter) });
    if (S.sterkte && S.sterkte !== 'weetniet') midden.push({ k: 'sterkte', t: STERKTE[S.sterkte] });
    if (S.moment && S.moment.length) midden.push({ k: 'moment', t: opsomming(S.moment.map(m => MOMENT[m])) });
    if (S.seizoen.length) midden.push({ k: 'seizoen', t: S.seizoen.length === 2 ? 'het hele jaar' : S.seizoen[0] === 'lente_zomer' ? 'in lente en zomer' : 'in herfst en winter' });
    if (midden.length) groepen.push(midden);
    if (S.budget !== undefined) groepen.push([{ k: 'budget', t: S.budget === null ? 'budget maakt niet uit' : 'tot ' + euro(S.budget) }]);
    return groepen;
  }
  function toonZin() {
    const groepen = zinStukjes();
    zinEl.textContent = '';
    zinEl.classList.toggle('wz-leeg', !groepen.length);
    groepen.forEach((g, gi) => {
      const doos = document.createElement(gi ? 'span' : 'b');
      if (gi) zinEl.append(' · ');
      g.forEach((s, i) => {
        if (i) doos.append(', ');
        if (s.k === laatst) { const n = document.createElement('span'); n.className = 'wz-nieuw'; n.textContent = s.t; doos.append(n); }
        else doos.append(s.t);
      });
      zinEl.append(doos);
    });
    toonLive();
  }
  const zinTekst = () => zinEl.classList.contains('wz-leeg') ? '' : zinEl.textContent;

  // De band onderin: bij vraag 1 het aanbod, daarna wat er nog past en in welke richting het gaat.
  let laatsteTeKoop = null, laatsteRichting = '';
  function toonLive() {
    const start = huidig === 1;
    zinEl.hidden = start || zinEl.classList.contains('wz-leeg');
    // Vraag 3 tot en met 5 veranderen de volgorde van de uitslag, niet het aantal dat past. Een getal dat dan stil blijft staan, lijkt
    // alsof het antwoord niets doet: daar zeggen we wat het antwoord wel doet. De regel is even hoog als het getal (CSS), dus niets verspringt.
    const volgorde = huidig >= 3 && huidig <= 5;
    talEl.classList.toggle('wz-tal--volgorde', volgorde);
    aantalTekstEl.textContent = start ? aantalTekstEl.dataset.start : volgorde ? VOLGORDE_ZIN : (laatsteTeKoop === 1 ? 'parfum past nog' : 'parfums passen nog');
    richtingEl.textContent = start ? 'Bij elk antwoord kleurt dit flesje mee.' : (laatsteRichting || 'Nog alle kanten op');
  }

  let rekenVolgnr = 0;
  function werkBij({ melden = true } = {}) {
    toonZin();
    const mijn = ++rekenVolgnr;
    return laadRekenaar().then(() => {
      if (mijn !== rekenVolgnr) return null;
      const u = reken();
      telNaar(u.teKoop);
      if (fles()) Fles.zet(fles(), { mix: mixVan(u.fam), vulling: Math.min(.9, .55 + aantalBeantwoord() * .06) });
      laatsteTeKoop = u.teKoop; laatsteRichting = richtingTekst(u.fam);
      toonLive();
      const zin = zinTekst();
      // Pas melden na een antwoord, niet bij het laden van de pagina.
      if (melden && (zin || meld.textContent)) meld.textContent = (zin ? zin + '. ' : '') + (huidig >= 3 && huidig <= 5 ? VOLGORDE_ZIN + '. ' : `Nog ${u.teKoop} ${u.teKoop === 1 ? 'parfum past' : 'parfums passen'}. `) + `${laatsteRichting}.`;
      return u;
    }).catch(() => { laatsteRichting = ''; toonLive(); return null; });
  }

  /* ---------- het adres ---------- */
  const adresVoor = n => {
    const q = n === 1 && !heeftAntwoord() ? '' : A.naarQuery(S, n === 7 ? 'rekenen' : n);
    return location.pathname + (q ? '?' + q : '');
  };
  function zetAdres(push) {
    const u = adresVoor(huidig);
    if (u === location.pathname + location.search) return;
    history[push ? 'pushState' : 'replaceState'](null, '', u);
  }
  const uitslagUrl = () => {
    const q = A.naarQuery(S);
    return (location.protocol === 'file:' ? CFG.uitslagIndex : CFG.uitslag) + (q ? '?' + q : '');
  };

  /* ---------- het venster: zacht mee laten groeien ---------- */
  const stappen = $$('.wz-stap');
  const telling = $('[data-wz-telling]'), bediening = $('.wz-bediening'), balkDelen = $$('.wz-balk i');
  const dok = $('.wz-dok'), terug = $('.wz-terug'), verder = $('[data-wz-verder]'), verderTekst = $('[data-wz-verder-tekst]');
  let groei = null;
  // Voer een verandering uit en laat de hoogte van het venster er zacht naartoe bewegen. De bovenkant blijft staan:
  // het venster groeit of krimpt alleen aan de onderkant. overflow: clip (geen scrollvak) houdt Volgende op een telefoon
  // onderin vast tijdens het groeien; oudere browsers vallen terug op hidden.
  const KNIP = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('overflow', 'clip') ? 'clip' : 'hidden';
  function glad(verander, duur = 360) {
    if (stil() || !app.animate) { verander(); return Promise.resolve(); }
    if (groei) groei.cancel();
    const r0 = app.getBoundingClientRect();
    verander();
    const r1 = app.getBoundingClientRect();
    if (Math.abs(r0.height - r1.height) < 2) return Promise.resolve();
    app.style.overflow = KNIP;
    groei = app.animate([{ height: r0.height + 'px' }, { height: r1.height + 'px' }], { duration: duur, easing: RUSTIG });
    const g = groei;
    return g.finished.catch(() => {}).then(() => { if (groei === g) { app.style.overflow = ''; groei = null; } });
  }

  /* ---------- schakelen tussen vragen, binnen hetzelfde venster ---------- */
  function zetBediening(n) {
    app.dataset.stap = n; vak.dataset.stap = n;
    bediening.hidden = n === 1 || n === 7; dok.hidden = n === 1 || n === 7;
    if (n === 7) telling.textContent = 'Bijna klaar';
    else { telling.textContent = 'Vraag '; const b = document.createElement('b'); b.textContent = n; telling.append(b, ' van 6'); }
    balkDelen.forEach((d, i) => d.classList.toggle('aan', i < Math.min(n, 6)));
    verderTekst.textContent = n === 6 ? 'Zoek het parfum' : 'Volgende';
    zetVerder(); toonLive();
    document.title = n === 1 ? titel0 : n === 7 ? 'We zoeken je parfum | ParfumPicker.nl' : `Vraag ${n} van 6 van de keuzehulp | ParfumPicker.nl`;
  }
  function zetVerder() {
    verder.setAttribute('aria-disabled', String(huidig > 6 || !A.beantwoord[huidig](S)));
  }
  function inBeeld(meteen) {
    const kopH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kop-h')) || 60;
    const r = app.getBoundingClientRect();
    const hoe = meteen || stil() ? 'auto' : 'smooth';
    // Alleen terugschuiven als de bovenkant van de kaart uit beeld is geraakt (wie ver naar beneden scrolde en op Volgende
    // tikt, ziet de nieuwe vraag dan vanaf het begin). Verder blijft de pagina staan: geen sprong bij het openen.
    if (r.top < kopH) { scrollBy({ top: r.top - kopH - 12, behavior: hoe }); return; }
    // Op een telefoon staat de grote kop boven de kaart. Vanaf vraag 2 schuift de pagina een keer rustig mee tot de kaart net
    // onder de kop van de site staat, anders vallen de antwoorden achter de band met Volgende.
    if (smal.matches && r.top > kopH + 40) scrollBy({ top: r.top - kopH - 12, behavior: hoe });
  }
  const smal = matchMedia('(max-width: 999px)');
  let volgnr = 0;
  async function gaNaar(n, { push = true, direct = false, focus = true } = {}) {
    const mijn = ++volgnr;
    const vorig = huidig;
    stappen.forEach(s => s.getAnimations().forEach(a => a.cancel()));
    if (groei) { groei.cancel(); groei = null; app.style.overflow = ''; }
    const oud = stappen.find(s => !s.hidden), nieuw = stappen[n - 1];
    const vooruit = n > vorig;
    huidig = n;
    if (n < 7) stopRekenen();
    zetAdres(push);
    if (oud === nieuw) { zetBediening(n); return; }
    const beweeg = !direct && !stil() && app.animate;
    const wissel = () => {
      if (oud) { oud.hidden = true; oud.getAnimations().forEach(a => a.cancel()); }
      nieuw.hidden = false;
      zetBediening(n);
    };
    if (beweeg) {
      // Eerst de oude vraag kort uitfaden, dan groeit of krimpt het venster in 360 ms en komt de nieuwe vraag rustig op.
      if (oud) await oud.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${vooruit ? -12 : 12}px)` }], { duration: 140, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      if (mijn !== volgnr) return;
      const nieuwDok = dok.hidden && n > 1 && n < 7;
      const groeien = glad(wissel, 360);
      // Het meeschuiven op de telefoon loopt gelijk op met het groeien, niet erna.
      if (focus && n > 1 && smal.matches) inBeeld();
      nieuw.animate([{ opacity: 0, transform: `translateX(${vooruit ? 14 : -14}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 40, easing: UIT, fill: 'backwards' });
      if (nieuwDok) $$('.wz-bediening:not([hidden]), .wz-dok:not([hidden])').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }));
      await groeien;
    } else wissel();
    if (mijn !== volgnr) return;
    if (focus) {
      const kop = nieuw.querySelector('.wz-vraag, #wz-reken-kop');
      if (kop) kop.focus({ preventScroll: true });
      if (n > 1) inBeeld();
    }
  }

  /* ---------- teksten per ontvanger ---------- */
  function vulVraagTeksten() {
    const v = VOOR[S.voor] || VOOR.hem;
    $$('[data-wz-tekst]').forEach(el => { const t = v[el.dataset.wzTekst]; if (t) el.innerHTML = t; });
    if (bronnen) zoekVeld.placeholder = placeholder();
    tekenBekend();
  }
  function tekenBekend() {
    $$('[data-wz-bekend]').forEach(ul => {
      ul.hidden = ul.dataset.wzBekend !== (S.voor || 'hem');
      const vol = S.geuren.length >= 2;
      $$('.wz-chip', ul).forEach(b => {
        const aan = S.geuren.includes(b.dataset.id);
        b.setAttribute('aria-pressed', String(aan));
        if (vol && !aan) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      });
    });
  }

  /* ---------- vraag 1 ---------- */
  const tegels = $$('.wz-rij[data-voor]');
  function tekenVoor() { tegels.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.voor === S.voor))); }
  tegels.forEach(t => t.addEventListener('click', () => {
    laadRekenaar().catch(() => {});
    gestart();
    const voor = t.dataset.voor;
    if (S.voor && S.voor !== voor) { zetLeeg(); }
    S.voor = voor;
    if (voor === 'zelf') S.wie = undefined;
    laatst = 'voor';
    tekenAlles(); vulVraagTeksten();
    werkBij();
    zetAdres(false);
    // De eerste keuze opent de keuzehulp: dat is de enige vraag die vanzelf doorgaat. Even wachten, zodat je ziet wat je koos.
    setTimeout(() => { if (huidig === 1 && S.voor === voor) { meetVerder(1); gaNaar(2); } }, stil() ? 0 : 260);
  }));

  /* ---------- vraag 2: zoeken in de echte lijst, of een bekende kiezen ---------- */
  const zoekVeld = $('#wz-zoekveld'), lijst = $('#wz-lijst'), zoekStatus = $('.wz-zoek-status'), hint2 = $('#wz-hint2');
  const bekendBlok = $('[data-wz-bekend-blok]');
  const zoekBlok = $('.wz-zoek-blok'), gekozenLijst = $('[data-wz-gekozen]'), weetGeur = $('[data-wz-weet="geur"]'), richtingen = $('.wz-richtingen');
  let treffers = [], actief = -1, zoekIndex = null;
  // Het voorbeeld past bij voor wie je zoekt (een damesgeur bij haar, een herengeur bij hem) en past op een telefoon.
  const placeholder = () => S.geuren.length >= 2 ? 'Je hebt er twee gekozen' : S.geuren.length ? 'Nog een geur erbij? Hoeft niet.' : (VOOR[S.voor] || VOOR.zelf).voorbeeld;
  if (!window.ParfumEngine) { zoekVeld.disabled = true; zoekVeld.placeholder = 'Even laden…'; }

  function zoekParfums(q, max) {
    const N = window.ParfumEngine.normalize, n = N(q);
    if (!n) return [];
    if (!zoekIndex) zoekIndex = bronnen.parfums.map((p, i) => {
      const naam = N(p.naam), vol = N(p.merk + ' ' + p.naam);
      return { p, i, naam, vol, naamZ: naam.replace(/ /g, ''), volZ: vol.replace(/ /g, '') };
    });
    const nz = n.replace(/ /g, ''), uit = [];
    for (const z of zoekIndex) {
      if (S.geuren.includes(z.p.id)) continue;
      let r = -1;
      if (z.naam.startsWith(n)) r = 0;
      else if (z.vol.startsWith(n)) r = 1;
      else if (z.naam.includes(' ' + n) || z.vol.includes(' ' + n)) r = 2;
      else if (z.naam.includes(n) || z.vol.includes(n)) r = 3;
      else if (z.naamZ.includes(nz) || z.volZ.includes(nz)) r = 4;
      if (r > -1) uit.push([r, z.i, z.p]);
    }
    uit.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return uit.slice(0, max).map(x => x[2]);
  }
  function sluitLijst() { lijst.hidden = true; zoekVeld.setAttribute('aria-expanded', 'false'); zoekVeld.removeAttribute('aria-activedescendant'); actief = -1; }
  function zetActief(i) {
    actief = i;
    [...lijst.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i > -1 && lijst.children[i]) { zoekVeld.setAttribute('aria-activedescendant', lijst.children[i].id); lijst.children[i].scrollIntoView({ block: 'nearest' }); }
  }
  function zoek() {
    if (!bronnen) { zoekStatus.textContent = 'Even geduld, de lijst laadt nog.'; return; }
    const q = zoekVeld.value;
    treffers = zoekParfums(q, 5);
    lijst.textContent = '';
    if (!q.trim()) { sluitLijst(); zoekStatus.textContent = ''; return; }
    treffers.forEach((p, i) => {
      const li = document.createElement('li');
      li.className = 'wz-optie'; li.id = 'wz-optie-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      const b = document.createElement('b'); b.textContent = p.naam;
      const s = document.createElement('small'); s.textContent = subVan(p);
      li.append(b, s);
      li.addEventListener('mousedown', e => { e.preventDefault(); kiesGeur(p.id, { van: li }); });
      lijst.append(li);
    });
    lijst.hidden = !treffers.length;
    zoekVeld.setAttribute('aria-expanded', String(treffers.length > 0));
    actief = -1;
    zoekStatus.textContent = treffers.length ? '' : `Niets gevonden met ‘${q.trim()}’. Probeer alleen de naam of alleen het merk, of kies ‘Weet ik niet’.`;
  }
  zoekVeld.addEventListener('input', zoek);
  zoekVeld.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' && treffers.length) { e.preventDefault(); zetActief(Math.min(treffers.length - 1, actief + 1)); }
    else if (e.key === 'ArrowUp' && treffers.length) { e.preventDefault(); zetActief(Math.max(0, actief - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (treffers.length && !lijst.hidden) kiesGeur(treffers[Math.max(0, actief)].id, { van: zoekVeld }); }
    else if (e.key === 'Escape' && !lijst.hidden) { e.preventDefault(); e.stopPropagation(); sluitLijst(); }
  });
  zoekVeld.addEventListener('blur', () => setTimeout(() => { sluitLijst(); if (bronnen) zoekStatus.textContent = ''; }, 120));
  zoekVeld.addEventListener('focus', () => { laadRekenaar().catch(() => {}); });

  // van: het element waar de keuze vandaan kwam (een bekende naam of het zoekveld). De gekozen geur beweegt daarvandaan
  // zacht naar zijn plek onder de vraag; de bekende naam blijft gevuld op zijn plek staan, zodat de rest niet verschuift.
  async function kiesGeur(id, { focus = true, van = null } = {}) {
    try { await laadRekenaar(); } catch (e) { return; }
    const p = perId.get(id);
    if (!p || S.geuren.includes(id) || S.geuren.length >= 2) return;
    const r0 = van && !stil() ? van.getBoundingClientRect() : null;
    S.geuren.push(id); S.geurWeetNiet = false; S.richting = undefined; laatst = 'geur';
    zoekVeld.value = ''; sluitLijst(); zoekStatus.textContent = '';
    glad(tekenGeur); werkBij(); zetVerder(); zetAdres(false);
    const nieuw = gekozenLijst.querySelector('.wz-gekozen:last-child');
    if (r0 && nieuw && nieuw.animate) {
      const r1 = nieuw.getBoundingClientRect();
      nieuw.animate([{ transform: `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)`, opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: RUSTIG });
    }
    if (focus) { const w = nieuw && nieuw.querySelector('.wz-gekozen-weg'); if (w) w.focus({ preventScroll: true }); }
  }
  function haalGeurWeg(id) {
    S.geuren = S.geuren.filter(x => x !== id); laatst = null;
    glad(tekenGeur); werkBij(); zetVerder(); zetAdres(false);
  }
  function tekenGeur() {
    gekozenLijst.textContent = '';
    S.geuren.forEach(id => {
      const p = perId && perId.get(id);
      const li = document.createElement('li');
      li.className = 'wz-gekozen';
      const vink = document.createElement('span'); vink.className = 'wz-gekozen-vink'; vink.setAttribute('aria-hidden', 'true');
      vink.innerHTML = '<svg><use href="#i-check"/></svg>';
      const tekst = document.createElement('span'); tekst.className = 'wz-gekozen-tekst';
      const b = document.createElement('b'); b.textContent = p ? p.naam : id;
      tekst.append(b);
      if (p) tekst.title = p.naam + ', ' + subVan(p);
      const weg = document.createElement('button'); weg.type = 'button'; weg.className = 'wz-gekozen-weg';
      weg.setAttribute('aria-label', (p ? p.naam + ' van ' + p.merk : id) + ' weghalen');
      weg.innerHTML = '<svg aria-hidden="true"><use href="#i-x"/></svg>';
      weg.addEventListener('click', () => {
        haalGeurWeg(id);
        zoekVeld.focus({ preventScroll: true });
      });
      li.append(vink, tekst, weg);
      gekozenLijst.append(li);
    });
    gekozenLijst.hidden = !S.geuren.length;
    hint2.classList.toggle('wz-weg', S.geuren.length > 0);
    zoekBlok.hidden = bekendBlok.hidden = S.geurWeetNiet;
    // Twee gekozen: zoeken en de bekende namen blijven staan (dan schuift er niets), maar je kunt er niet meer bij kiezen.
    const vol = S.geuren.length >= 2;
    if (bronnen) zoekVeld.disabled = vol;
    zoekVeld.placeholder = placeholder();
    richtingen.hidden = !S.geurWeetNiet;
    weetGeur.setAttribute('aria-pressed', String(S.geurWeetNiet));
    hint2.textContent = S.geurWeetNiet ? 'Geen probleem. Kies een richting als je die weet, anders kijken we naar de rest van je antwoorden.' : 'Zoek op naam of merk, dan zoeken we geuren die erop lijken. Je mag er twee kiezen.';
    $$('.wz-richting').forEach(b => b.setAttribute('aria-pressed', String(S.geurWeetNiet && b.dataset.richting === S.richting)));
    tekenBekend();
  }
  // Wie na twee keuzes nog een naam aantikt, krijgt uitleg in het vak onder de vraag (daar schuift niets door).
  let volTimer;
  function toonVol() {
    zoekStatus.classList.remove('wz-vast');
    zoekStatus.textContent = 'Je kunt er hooguit twee kiezen. Haal er eerst een weg met het kruisje.';
    clearTimeout(volTimer); volTimer = setTimeout(() => { if (bronnen) zoekStatus.textContent = ''; }, 3200);
  }
  // Een bekende naam: tik om te kiezen, nog een tik om weg te halen.
  $$('[data-wz-bekend]').forEach(ul => ul.addEventListener('click', e => {
    const b = e.target.closest('.wz-chip[data-id]');
    if (!b) return;
    if (b.getAttribute('aria-disabled') === 'true') { toonVol(); return; }
    if (S.geuren.includes(b.dataset.id)) haalGeurWeg(b.dataset.id); else kiesGeur(b.dataset.id, { focus: false, van: b });
  }));
  weetGeur.addEventListener('click', () => {
    S.geurWeetNiet = !S.geurWeetNiet; S.geuren = []; S.richting = undefined; laatst = S.geurWeetNiet ? 'geur' : null;
    glad(tekenGeur); werkBij(); zetVerder(); zetAdres(false);
  });
  $$('.wz-richting').forEach(b => b.addEventListener('click', () => {
    S.richting = S.richting === b.dataset.richting ? undefined : b.dataset.richting;
    laatst = S.richting ? 'richting' : 'geur';
    tekenGeur(); werkBij(); zetAdres(false);
  }));

  /* ---------- vraag 3: alle twaalf karakters, hooguit drie, of eigen woorden ---------- */
  const karakters = $$('[data-karakter]'), weetKar = $('[data-wz-weet="karakter"]'), noot = $('.wz-noot');
  const teller = $('[data-wz-teller]'), andersVeld = $('[data-wz-anders]');
  function tekenKarakter() {
    const l = S.karakter || [];
    karakters.forEach(b => {
      const aan = l.includes(b.dataset.karakter);
      b.setAttribute('aria-pressed', String(aan));
      if (!aan && l.length >= 3) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    });
    const weetAan = !!S.karakter && !S.karakter.length;
    weetKar.setAttribute('aria-pressed', String(weetAan && !S.anders));
    teller.textContent = l.length ? `${l.length} van 3 gekozen` : weetAan ? (S.anders ? 'Eigen woorden' : 'Overgeslagen') : 'Nog niets gekozen';
    if (document.activeElement !== andersVeld) andersVeld.value = S.anders || '';
  }
  karakters.forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.karakter, l = S.karakter || [];
    if (!l.includes(k) && l.length >= 3) { noot.textContent = 'Je kunt er hooguit drie kiezen. Haal er eerst een weg.'; return; }
    noot.textContent = '';
    const nieuw = l.includes(k) ? l.filter(x => x !== k) : [...l, k];
    S.karakter = nieuw.length ? nieuw : (S.anders ? [] : undefined); andersLeeg = !nieuw.length && !!S.anders; laatst = 'karakter';
    tekenKarakter(); werkBij(); zetVerder(); zetAdres(false);
  }));
  weetKar.addEventListener('click', () => {
    const aan = !!S.karakter && !S.karakter.length && !S.anders;
    S.karakter = aan ? undefined : []; S.anders = undefined; andersVeld.value = ''; andersLeeg = false; laatst = null; noot.textContent = '';
    tekenKarakter(); werkBij(); zetVerder(); zetAdres(false);
  });
  // Eigen woorden bewaren we in de toestand, maar de berekening gebruikt ze niet (de engine kent alleen de twaalf woorden).
  // Wie alleen eigen woorden typt, heeft de vraag wel beantwoord: dan rekenen we zoals bij Weet ik niet.
  andersVeld.addEventListener('input', () => {
    const w = andersVeld.value.trim();
    S.anders = w || undefined;
    const voor = JSON.stringify(S.karakter);
    if (w && S.karakter === undefined) { S.karakter = []; andersLeeg = true; }
    else if (!w && andersLeeg && S.karakter && !S.karakter.length) { S.karakter = undefined; andersLeeg = false; }
    tekenKarakter(); zetVerder();
    if (JSON.stringify(S.karakter) !== voor) { werkBij(); zetAdres(false); }
  });
  andersVeld.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); if (verder.getAttribute('aria-disabled') !== 'true') verder.click(); }
  });

  /* ---------- vraag 4: sterkte ---------- */
  const sterktes = $$('[data-sterkte]'), weetSterkte = $('[data-wz-weet="sterkte"]');
  function tekenSterkte() {
    sterktes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sterkte === S.sterkte)));
    weetSterkte.setAttribute('aria-pressed', String(S.sterkte === 'weetniet'));
  }
  // Kiezen, dan zelf op Volgende: je kunt nog van gedachten veranderen. Alleen vraag 1 gaat vanzelf door.
  function kiesSterkte(w) {
    S.sterkte = w; laatst = w === 'weetniet' ? null : 'sterkte';
    tekenSterkte(); werkBij(); zetVerder(); zetAdres(false);
  }
  sterktes.forEach(b => b.addEventListener('click', () => kiesSterkte(b.dataset.sterkte)));
  weetSterkte.addEventListener('click', () => kiesSterkte('weetniet'));

  /* ---------- vraag 5: moment en seizoen ---------- */
  const momenten = $$('[data-moment]'), seizoenen = $$('button.wz-keuze[data-seizoen]'), weetMoment = $('[data-wz-weet="moment"]');
  function tekenMoment() {
    momenten.forEach(b => b.setAttribute('aria-pressed', String((S.moment || []).includes(b.dataset.moment))));
    seizoenen.forEach(b => b.setAttribute('aria-pressed', String(S.seizoen.includes(b.dataset.seizoen))));
    weetMoment.setAttribute('aria-pressed', String(!!S.moment && !S.moment.length && !S.seizoen.length));
  }
  const wissel = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];
  momenten.forEach(b => b.addEventListener('click', () => {
    const nieuw = wissel(S.moment || [], b.dataset.moment);
    S.moment = nieuw.length ? nieuw : undefined; laatst = 'moment';
    tekenMoment(); werkBij(); zetVerder(); zetAdres(false);
  }));
  seizoenen.forEach(b => b.addEventListener('click', () => {
    S.seizoen = wissel(S.seizoen, b.dataset.seizoen); laatst = 'seizoen';
    if (S.moment && !S.moment.length) S.moment = undefined;
    tekenMoment(); werkBij(); zetVerder(); zetAdres(false);
  }));
  weetMoment.addEventListener('click', () => {
    const aan = !!S.moment && !S.moment.length && !S.seizoen.length;
    S.moment = aan ? undefined : []; S.seizoen = []; laatst = null;
    tekenMoment(); werkBij(); zetVerder(); zetAdres(false);
  });

  /* ---------- vraag 6: budget ---------- */
  const budgetten = $$('[data-budget]');
  const budgetWaarde = b => b.dataset.budget === 'geen' ? null : Number(b.dataset.budget);
  function tekenBudget() { budgetten.forEach(b => b.setAttribute('aria-pressed', String(S.budget !== undefined && budgetWaarde(b) === S.budget))); }
  budgetten.forEach(b => b.addEventListener('click', () => {
    const w = budgetWaarde(b);
    S.budget = S.budget === w ? undefined : w; laatst = S.budget !== undefined ? 'budget' : null;
    tekenBudget(); werkBij(); zetVerder(); zetAdres(false);
  }));

  function tekenAlles() { tekenVoor(); tekenGeur(); tekenKarakter(); tekenSterkte(); tekenMoment(); tekenBudget(); }

  /* ---------- het rekenmoment: twee of drie echte zinnen, het flesje vult zich ---------- */
  const rekenFles = $('[data-wz-rekenfles]'), regels = $('[data-wz-regels]');
  let rekenKlok = [];
  const wacht = ms => new Promise(ok => rekenKlok.push(setTimeout(ok, ms)));
  function stopRekenen() { rekenKlok.forEach(clearTimeout); rekenKlok = []; rekenVolgorde++; }
  let rekenVolgorde = 0;
  function naarUitslag() {
    stopRekenen();
    try { sessionStorage.setItem('pp-gerekend', '1'); } catch (e) { /* stil */ }
    location.href = uitslagUrl();
  }
  async function rekenen() {
    stopRekenen();
    const mijn = rekenVolgorde;
    const u = await werkBij({ melden: false });
    if (!u || mijn !== rekenVolgorde) { if (!u) naarUitslag(); return; }
    const mix = mixVan(u.fam);
    rekenFles.innerHTML = Fles.svg({ mix, vulling: .04 });
    const f = rekenFles.querySelector('svg');
    regels.textContent = '';
    const v = VOOR[S.voor] || VOOR.hem;
    const namen = geurNamen();
    const zinnen = [
      namen.length ? `We zoeken geuren die op ${opsomming(namen)} lijken.` : S.geurWeetNiet && S.richting ? `We zoeken geuren die ${RICHTING_ZIN[S.richting]} zijn.` : `We zoeken geuren die ${v.bij} passen.`,
      (budgetMax() ? `We kijken wat er tot ${euro(budgetMax())} te koop is.` : 'We kijken wat er nu te koop is.') + (u.teKoop ? ` Dat zijn er ${u.teKoop}.` : ''),
      u.teKoop ? 'Gevonden. Dit zouden wij nemen.' : 'Daar is nu niets voor te koop. Op de volgende pagina zie je wat je kunt aanpassen.'
    ];
    let herhaald = false;
    try { herhaald = sessionStorage.getItem('pp-gerekend') === '1'; } catch (e) { /* stil */ }
    const tik = herhaald ? 380 : 700;
    const vullen = [.38, .66, .9];
    await wacht(200);
    for (let i = 0; i < zinnen.length; i++) {
      if (mijn !== rekenVolgorde) return;
      const li = document.createElement('li'); li.textContent = zinnen[i]; regels.append(li);
      if (f) Fles.zet(f, { mix, vulling: vullen[i] });
      await wacht(tik);
    }
    await wacht(herhaald ? 150 : 350);
    if (mijn === rekenVolgorde) naarUitslag();
  }
  $('.wz-overslaan').addEventListener('click', naarUitslag);

  /* ---------- de uitweg: vanaf vraag 2 meteen de uitslag, met de antwoorden tot nu toe ----------
     Wat nog open staat, telt als Weet ik niet (het budget blijft open: kies je op de uitslag). Het rekenmoment slaan we over: wie dit kiest, wil snel.
     De toestand in de wizard zelf blijft zoals hij was, zodat de terugknop van de browser hier weer uitkomt. */
  const nuKnop = $('[data-wz-nu]');
  nuKnop.addEventListener('click', () => {
    if (huidig < 2 || huidig > 5) return;
    const T = Object.assign({}, S, { geuren: S.geuren.slice(), seizoen: S.seizoen.slice() });
    if (!A.beantwoord[2](T)) { T.geurWeetNiet = true; T.richting = undefined; }
    if (!A.beantwoord[3](T)) T.karakter = [];
    if (!A.beantwoord[4](T)) T.sterkte = 'weetniet';
    if (!A.beantwoord[5](T)) T.moment = [];
    // Het budget blijft open als de bezoeker het nog niet gaf: de uitslag zegt dat eerlijk en laat het daar kiezen.
    gestart();
    M.event('wizard-nu-uitslag', { vraag: huidig });
    stopRekenen();
    try { sessionStorage.setItem('pp-gerekend', '1'); } catch (e) { /* stil */ }
    const q = A.naarQuery(T);
    const doel = (location.protocol === 'file:' ? CFG.uitslagIndex : CFG.uitslag) + (q ? '?' + q : '');
    // Heel even wachten, zodat de teller zijn tik kan versturen voordat de pagina wisselt.
    setTimeout(() => { location.href = doel; }, 120);
  });
  async function startRekenen() {
    if (stil()) { naarUitslag(); return; }   // met beperkte beweging meteen door
    await gaNaar(7);
    rekenen();
  }

  /* ---------- bediening ---------- */
  verder.addEventListener('click', () => {
    if (verder.getAttribute('aria-disabled') === 'true') return;
    meetVerder(huidig);
    if (huidig === 6) { startRekenen(); return; }
    gaNaar(huidig + 1);
  });
  terug.addEventListener('click', () => gaNaar(Math.max(1, huidig - 1)));
  $('.wz-sluit').addEventListener('click', () => {
    zetLeeg(); andersVeld.value = '';
    tekenAlles(); vulVraagTeksten(); werkBij();
    gaNaar(1);
  });
  app.addEventListener('keydown', e => {
    if (e.key === 'Escape' && huidig > 1 && huidig < 7 && lijst.hidden && e.target !== zoekVeld) gaNaar(huidig - 1);
  });

  /* ---------- begin en terugknop: de toestand uit het adres ---------- */
  function uitAdres() {
    const r = A.uitAdres(location.search);
    return r;
  }
  // Zet de toestand en de vraag uit het adres. Geeft false als er niets te zetten viel.
  function pasAdresToe({ eerste = false } = {}) {
    const r = uitAdres();
    if (r.stap === 'uitkomst') {   // oude gedeelde links: de uitkomst staat nu op een eigen pagina
      Object.assign(S, r.s);
      location.replace(uitslagUrl());
      return;
    }
    zetLeeg();
    Object.assign(S, r.s);
    A.normaliseer(S, window.ParfumEngine);
    const open = A.eersteOpen(S);
    let doel = r.stap === null ? (open || 6) : r.stap === 'rekenen' ? 6 : r.stap;
    if (open && doel > open) doel = open;
    tekenAlles(); vulVraagTeksten();
    huidig = doel;
    werkBij({ melden: false });
    gaNaar(doel, { push: false, direct: true, focus: !eerste });
    if (eerste) zetAdres(false);   // maakt een oud adres (budget 40) meteen netjes
    if (eerste) requestAnimationFrame(() => { html.classList.remove('wz-laadt'); if (doel > 1) inBeeld(true); });
  }

  const adres0 = uitAdres();
  const metToestand = adres0.stap !== null || !!adres0.s.voor || adres0.s.geuren.length > 0;
  // Een adres met van is een start (een knop "Start de keuzehulp" op een parfumpagina, Voor haar of Voor hem), ook al staan er antwoorden in.
  if (VAN) gestart();
  if (metToestand) {
    // Een gedeelde link of een terug in de browser: eerst de rekenmachine, dan de vraag.
    laadRekenaar().then(() => pasAdresToe({ eerste: true })).catch(() => html.classList.remove('wz-laadt'));
  } else {
    html.classList.remove('wz-laadt');
    if (document.readyState === 'complete') laadRustig(); else addEventListener('load', laadRustig);
  }
  // De terugknop en de vooruitknop van de browser. Terug tot voor de eerste vraag laat het begin zien.
  addEventListener('popstate', () => {
    stopRekenen();
    if (!window.ParfumEngine) { location.reload(); return; }
    pasAdresToe();
  });
  // Terug vanaf de uitslag (bfcache): het rekenmoment is voorbij, we staan weer bij de laatste vraag.
  addEventListener('pageshow', e => {
    if (e.persisted && huidig === 7) { stopRekenen(); gaNaar(6, { push: false, direct: true, focus: false }); }
  });
  addEventListener('pagehide', stopRekenen);
})();
