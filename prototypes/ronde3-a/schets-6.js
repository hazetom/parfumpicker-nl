// Schets 6, de volgende versie van "Omslag met app": de hele keuzehulp in het glazen venster op de foto.
// Rekent met de echte engine: ParfumEngine.explain(PP_BRONNEN, antwoorden). Het flesje komt uit fles-6.js (window.PPFles).
// Proef: ?kop=1..4 (standaard 3) en ?letter=albert|geist|newsreader.
// Toestanden: ?toestand=hem, hem-dhi, hem-dhi-gk (ook haar, zelf, -weet), vraag4, vraag5, vraag6, rekenen.
(() => {
  const vak = document.querySelector('.s6-vak');
  const app = document.querySelector('[data-s6]');
  if (!vak || !app) return;
  const $ = (s, el = app) => el.querySelector(s);
  const $$ = (s, el = app) => [...el.querySelectorAll(s)];
  const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const breed = () => matchMedia('(min-width: 1000px)').matches;
  const UIT = 'cubic-bezier(.22, 1, .36, 1)';
  const WEET = 'weet-niet';
  const zoekParams = new URLSearchParams(location.search);

  /* ---------- proef: vier koppen en drie letters ---------- */
  const KOPPEN = {
    1: ['Het perfecte parfum, in\u00a0<em>één minuut</em> gevonden.', 'Voor een cadeau of voor jezelf. Wij zoeken in <span data-s6-totaal>752</span> parfums en zeggen welk we zouden nemen, en waarom.'],
    2: ['Vind in <em>één minuut</em> het perfecte parfum.', 'Zes korte vragen, voor een cadeau of voor jezelf. Wij zoeken in <span data-s6-totaal>752</span> parfums en zeggen welk we zouden nemen.'],
    3: ['<span>Zes vragen.</span> <span>Eén minuut.</span> <span><em>Het perfecte parfum.</em></span>', 'Voor een cadeau of voor jezelf. Wij zoeken in <span data-s6-totaal>752</span> parfums en zeggen welk we zouden nemen, en waarom.'],
    4: ['In één minuut weet je welk parfum je <em>geeft.</em>', 'Ook als je zijn of haar smaak maar half kent. Wij zoeken in <span data-s6-totaal>752</span> parfums en zeggen welk we zouden nemen, en waarom.']
  };
  const LETTERS = ['albert', 'geist', 'newsreader'];
  const kopEl = document.querySelector('[data-s6-kop]'), ledeEl = document.querySelector('[data-s6-lede]');
  let totaal = null;
  function zetKop(n) {
    if (!KOPPEN[n]) n = '3';
    kopEl.innerHTML = KOPPEN[n][0]; ledeEl.innerHTML = KOPPEN[n][1];
    kopEl.dataset.kop = n;
    if (totaal) $$('[data-s6-totaal]', ledeEl).forEach(s => { s.textContent = totaal; });
    $$('[data-proef-kop]', vak).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.proefKop === String(n))));
  }
  function zetLetter(l) {
    if (!LETTERS.includes(l)) l = 'albert';
    vak.dataset.letter = l;
    $$('[data-proef-letter]', vak).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.proefLetter === l)));
  }
  function bewaarProef(sleutel, waarde, standaard) {
    const p = new URLSearchParams(location.search);
    if (waarde === standaard) p.delete(sleutel); else p.set(sleutel, waarde);
    const q = p.toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
  }
  // Op mobiel staat de kop op de foto: de foto groeit mee als kop en onderregel meer ruimte vragen.
  const omslag = document.querySelector('.s6-omslag');
  const meetOmslag = () => {
    const r = omslag.getBoundingClientRect(), v = vak.getBoundingClientRect();
    vak.style.setProperty('--s6-omslag-mid', Math.round(r.top - v.top + r.height / 2) + 'px');
    vak.style.setProperty('--s6-omslag-h', Math.ceil(omslag.offsetHeight) + 'px');
    vak.style.setProperty('--s6-foto-min', Math.ceil(omslag.offsetHeight + 150) + 'px');
  };
  if (window.ResizeObserver) { const ro = new ResizeObserver(meetOmslag); ro.observe(omslag); ro.observe(vak); }
  zetKop(zoekParams.get('kop') || '2');
  zetLetter(zoekParams.get('letter') || 'albert');
  vak.addEventListener('click', e => {
    const k = e.target.closest('[data-proef-kop]'), l = e.target.closest('[data-proef-letter]');
    if (k) { zetKop(k.dataset.proefKop); bewaarProef('kop', k.dataset.proefKop, '2'); }
    if (l) { zetLetter(l.dataset.proefLetter); bewaarProef('letter', l.dataset.proefLetter, 'albert'); }
  });

  /* ---------- het flesje: fles-6.js, of zolang dat er niet is een eenvoudig rechthoekig flesje ---------- */
  const Fles = window.PPFles || (() => {
    const KL = { hout: 'var(--hout)', warm: 'var(--amber)', bloemig: 'var(--bloemig)', fris: 'var(--fris)' };
    const lagen = (mix, v) => {
      const som = Object.values(mix || {}).reduce((a, b) => a + b, 0) || 0;
      let y = 76; const h = 56 * (v == null ? .8 : v);
      return ['hout', 'warm', 'bloemig', 'fris'].map(k => {
        const d = som ? (mix[k] || 0) / som * h : h / 4; y -= d;
        return `<rect x="9" y="${y.toFixed(2)}" width="30" height="${d.toFixed(2)}" fill="${KL[k]}" opacity=".6"/>`;
      }).join('');
    };
    const svg = o => `<svg class="s6-eigenfles" viewBox="0 0 48 80" aria-hidden="true" focusable="false"><g data-lagen>${lagen(o.mix, o.vulling)}</g><rect class="lijn" x="8" y="18" width="32" height="59" rx="3"/><rect class="lijn" x="19" y="8" width="10" height="10" rx="1.5"/></svg>`;
    return { svg, zet: (el, o) => { el.querySelector('[data-lagen]').innerHTML = lagen(o.mix, o.vulling); } };
  })();

  const flesVak = $('[data-s6-fles]');
  flesVak.innerHTML = Fles.svg({ vulling: .55 });
  const fles = () => flesVak.querySelector('svg');

  /* ---------- per ontvanger: de teksten van de vragen en van de zin die meegroeit ---------- */
  const VOOR = {
    haar: {
      wie: 'dames', cadeau: true, zin: 'Voor haar.',
      v2: 'Draagt zij een parfum dat je <em>kent?</em>', v3: 'Hoe zou je haar <em>omschrijven?</em>', v5: 'Wanneer draagt zij het <em>vooral?</em>',
      richting: 'Welke kant gaat haar smaak op?', subtiel: 'Dichtbij, alleen wie naast haar staat ruikt het', opvallend: 'Blijft even hangen als zij voorbijloopt',
      geur: n => `Zij draagt ${n}.`, weet: 'Wat zij draagt, weet je niet.', houdt: w => `Zij houdt van iets ${w}.`,
      bekend: ['chanel-coco-mademoiselle-edp', 'lancome-la-vie-est-belle', 'ysl-black-opium', 'carolina-herrera-good-girl', 'dior-jadore-edp', 'ysl-libre-edp', 'dior-miss-dior-edp', 'giorgio-armani-si', 'vr-flowerbomb', 'mugler-alien']
    },
    hem: {
      wie: 'heren', cadeau: true, zin: 'Voor hem.',
      v2: 'Draagt hij een parfum dat je <em>kent?</em>', v3: 'Hoe zou je hem <em>omschrijven?</em>', v5: 'Wanneer draagt hij het <em>vooral?</em>',
      richting: 'Welke kant gaat zijn smaak op?', subtiel: 'Dichtbij, alleen wie naast hem staat ruikt het', opvallend: 'Blijft even hangen als hij voorbijloopt',
      geur: n => `Hij draagt ${n}.`, weet: 'Wat hij draagt, weet je niet.', houdt: w => `Hij houdt van iets ${w}.`,
      bekend: ['dior-sauvage-edt', 'chanel-bleu-de-chanel-eau-de-parfum', 'armani-acqua-di-gio', 'dior-homme-intense', 'paco-invictus', 'versace-eros-edt', 'armani-stronger-with-you', 'jpg-le-male', 'paco-1million', 'boss-bottled']
    },
    zelf: {
      wie: 'alle', cadeau: false, zin: 'Voor jezelf.',
      v2: 'Draag je nu een parfum dat je <em>mooi vindt?</em>', v3: 'Hoe zou je jezelf <em>omschrijven?</em>', v5: 'Wanneer draag je het <em>vooral?</em>',
      richting: 'Welke kant wil je op?', subtiel: 'Dichtbij, alleen wie naast je staat ruikt het', opvallend: 'Blijft even hangen als je voorbijloopt',
      geur: n => `Je draagt nu ${n}.`, weet: 'Je begint zonder voorbeeld.', houdt: w => `Je zoekt iets ${w}.`,
      bekend: null
    }
  };
  VOOR.zelf.bekend = [...VOOR.hem.bekend.slice(0, 5), ...VOOR.haar.bekend.slice(0, 5)];
  const CONC = { EDT: 'eau de toilette', EDP: 'eau de parfum', Parfum: 'parfum', 'Parfum Intense': 'parfum intense', 'Extrait de Parfum': 'extrait de parfum' };
  const WOORD = { Fris: 'fris', Bloemig: 'bloemig', Amber: 'warm', Houtachtig: 'houtachtig' };
  const IETS = { fris: 'fris', bloemig: 'bloemigs', warm: 'warms', houtig: 'houtachtigs' };
  const RICHTING_ZIN = { fris: 'fris', bloemig: 'bloemig', warm: 'warm', houtig: 'houtachtig' };
  const STERKTE = { subtiel: 'subtiel', gemiddeld: 'gemiddeld sterk', opvallend: 'opvallend' };
  const MOMENT = { dagelijks: 'elke dag', kantoor: 'op kantoor', avond: "'s\u00a0avonds", uitgaan: 'om uit te gaan' };
  const euro = n => '€ ' + n;
  const groot = s => /^'s\s/.test(s) ? s.slice(0, 3) + s.charAt(3).toUpperCase() + s.slice(4) : s.charAt(0).toUpperCase() + s.slice(1);
  const opsomming = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];

  const S = { stap: 1, voor: null, geur: null, geurNaam: '', richting: null, karakter: [], sterkte: null, moment: [], seizoen: [], budget: null, laatst: null };
  const leeg = () => Object.assign(S, { voor: null, geur: null, geurNaam: '', richting: null, karakter: [], sterkte: null, moment: [], seizoen: [], budget: null, laatst: null });

  /* ---------- de rekenmachine: pas laden na de eerste weergave ---------- */
  let bronnen = null, laden = null, famVan = null;
  const laadScript = src => new Promise((ok, mis) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mis; document.head.append(s);
  });
  const laadRekenaar = () => laden || (laden = laadScript('/src/assets/js/engine.js')
    .then(() => laadScript('/dist/assets/data/bronnen.js'))
    .then(() => {
      bronnen = window.PP_BRONNEN;
      famVan = new Map(bronnen.parfums.map(p => [p.id, p.familie_hoofd]));
      totaal = bronnen.parfums.length;
      $$('[data-s6-totaal]', ledeEl).forEach(s => { s.textContent = totaal; });
      zoekVeld.disabled = false; zoekVeld.placeholder = 'Bijvoorbeeld Dior Homme Intense';
      if (S.voor) tekenBekend();
      return bronnen;
    }));

  const budgetMax = () => typeof S.budget === 'number' ? S.budget : null;
  function antwoorden() {
    const v = VOOR[S.voor];
    return {
      voorWie: v ? v.wie : 'alle',
      bekendeGeurIds: S.geur && S.geur !== WEET ? [S.geur] : [],
      richting: S.geur === WEET ? S.richting : null,
      karakter: Array.isArray(S.karakter) ? S.karakter.slice() : [],
      sterkte: S.sterkte && S.sterkte !== WEET ? S.sterkte : null,
      moment: S.moment.slice(), seizoen: S.seizoen.slice(),
      budgetMax: budgetMax(),
      cadeau: v ? v.cadeau : true
    };
  }

  // Het getal komt uit de trechter (direct te koop, binnen het budget). De richting komt uit de top van explain();
  // zolang er nog niets te wegen valt, staat de top op alfabet en tellen we de hele pool die te koop is.
  function reken() {
    const a = antwoorden();
    const r = window.ParfumEngine.explain(bronnen, a, { leden: true });
    const gewogen = a.bekendeGeurIds.length || a.richting || a.karakter.length || a.sterkte || a.moment.length || a.seizoen.length;
    const ids = gewogen ? r.top.map(t => t.id) : r.trechterLeden.teKoop;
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
    if (deel(0) >= .6) return 'Vooral ' + w(0) + (deel(1) >= .1 ? ', met wat ' + w(1) : '');
    if (deel(0) + deel(1) >= .8) return groot(w(0)) + ' en ' + w(1);
    if (r.length === 4 && deel(3) >= .12) return 'Nog alle kanten op';
    return groot(w(0)) + ', ' + w(1) + ' en ' + w(2);
  }

  /* ---------- het levende deel ---------- */
  const zinEl = $('[data-s6-zin]'), richtingEl = $('[data-s6-richting]'), getalEl = $('[data-s6-getal]'), meld = $('[data-s6-meld]');
  const budgetEl = $('[data-s6-budget]');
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
  function beantwoord() {
    return [S.voor, S.geur, S.karakter.length || S.karakter === WEET, S.sterkte, S.moment.length || S.seizoen.length, S.budget].filter(Boolean).length;
  }

  // De zin bestaat uit stukjes, zodat we het nieuwste stukje kunnen laten oplichten.
  function zinStukjes() {
    const v = VOOR[S.voor];
    if (!v) return [];
    const uit = [{ k: 'voor', t: v.zin }];
    if (S.geur === WEET) uit.push({ k: S.richting ? 'richting' : 'geur', t: S.richting ? v.houdt(IETS[S.richting]) : v.weet });
    else if (S.geur) uit.push({ k: 'geur', t: v.geur(S.geurNaam) });
    const midden = [];
    if (Array.isArray(S.karakter) && S.karakter.length) midden.push({ k: 'karakter', t: opsomming(S.karakter) });
    if (S.sterkte && S.sterkte !== WEET) midden.push({ k: 'sterkte', t: STERKTE[S.sterkte] });
    if (S.moment.length) midden.push({ k: 'moment', t: opsomming(S.moment.map(m => MOMENT[m])) });
    if (S.seizoen.length) midden.push({ k: 'seizoen', t: S.seizoen.length === 2 ? 'het hele jaar' : S.seizoen[0] === 'lente_zomer' ? 'in lente en zomer' : 'in herfst en winter' });
    midden.forEach((m, i) => uit.push({ k: m.k, t: i ? m.t : groot(m.t), voeg: i ? ', ' : ' ', slot: i === midden.length - 1 ? '.' : '' }));
    if (S.budget) uit.push({ k: 'budget', t: S.budget === 'geen' ? 'Budget maakt niet uit.' : 'Tot ' + euro(S.budget) + '.' });
    return uit;
  }
  function toonZin() {
    const d = zinStukjes();
    zinEl.textContent = '';
    if (!d.length) { zinEl.classList.add('s6-leeg'); zinEl.textContent = 'Bij elk antwoord kleurt dit flesje mee.'; return; }
    zinEl.classList.remove('s6-leeg');
    d.forEach((s, i) => {
      if (i) zinEl.append(s.voeg || ' ');
      if (s.k === S.laatst) { const n = document.createElement('span'); n.className = 's6-nieuw'; n.textContent = s.t; zinEl.append(n); }
      else zinEl.append(s.t);
      if (s.slot) zinEl.append(s.slot);
    });
  }
  const zinTekst = () => zinEl.classList.contains('s6-leeg') ? '' : zinEl.textContent;

  let rekenVolgnr = 0, laatsteUitkomst = null;
  function werkBij({ melden = true } = {}) {
    toonZin();
    const mijn = ++rekenVolgnr;
    return laadRekenaar().then(() => {
      if (mijn !== rekenVolgnr) return;
      const u = reken();
      laatsteUitkomst = u;
      telNaar(u.teKoop);
      if (fles()) Fles.zet(fles(), { mix: mixVan(u.fam), vulling: Math.min(.9, .55 + beantwoord() * .06) });
      richtingEl.textContent = richtingTekst(u.fam);
      budgetEl.textContent = budgetMax() ? ` tot ${euro(budgetMax())}` : '';
      const zin = zinTekst();
      // Pas melden na een antwoord, niet bij het laden van de pagina.
      if (melden && (zin || meld.textContent)) meld.textContent = (zin ? zin + ' ' : '') + `Nog ${u.teKoop} parfums direct te koop. ${richtingEl.textContent}.`;
      return u;
    }).catch(() => { richtingEl.textContent = ''; });
  }

  /* ---------- het venster: zacht mee laten groeien ---------- */
  const podium = $('.s6-podium'), stappen = $$('.s6-stap');
  const pil = $('.s6-pil'), pilTekst = $('[data-s6-pil]'), bediening = $('.s6-bediening'), nr = $('[data-s6-nr]'), balk = $('.s6-balk i');
  const dok = $('.s6-dok'), terug = $('.s6-terug'), verder = $('[data-s6-verder]');
  let groei = null;
  // Voer een verandering uit en laat de maat van het venster er zacht naartoe bewegen.
  function glad(verander, duur = 420) {
    if (stil() || !app.animate) { verander(); return Promise.resolve(); }
    if (groei) groei.cancel();
    const r0 = app.getBoundingClientRect();
    verander();
    const r1 = app.getBoundingClientRect();
    if (Math.abs(r0.height - r1.height) < 2 && Math.abs(r0.width - r1.width) < 2) return Promise.resolve();
    app.style.overflow = 'hidden';
    groei = app.animate([{ width: r0.width + 'px', height: r0.height + 'px' }, { width: r1.width + 'px', height: r1.height + 'px' }], { duration: duur, easing: UIT });
    const g = groei;
    return g.finished.catch(() => {}).then(() => { if (groei === g) { app.style.overflow = ''; groei = null; } });
  }

  /* ---------- schakelen tussen vragen, binnen hetzelfde venster ---------- */
  let bezig = false;
  function zetBediening(n) {
    app.dataset.stap = n;
    pil.hidden = n > 1 && n < 7; bediening.hidden = n === 1 || n === 7; dok.hidden = n === 1 || n === 7;
    pilTekst.textContent = n === 7 ? 'Bijna klaar' : 'Gratis keuzehulp, zonder account';
    nr.textContent = Math.min(n, 6); balk.style.setProperty('--deel', (Math.min(n, 6) / 6).toFixed(4));
    verder.textContent = n === 6 ? 'Zoek het parfum' : 'Volgende';
    zetVerder();
  }
  function zetVerder() {
    const n = S.stap;
    const klaar = n === 2 ? !!S.geur : n === 3 ? (S.karakter === WEET || S.karakter.length > 0) : n === 4 ? !!S.sterkte : n === 6 ? !!S.budget : true;
    verder.setAttribute('aria-disabled', String(!klaar));
  }
  function inBeeld(meteen) {
    if (breed()) return;
    const kopH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kop-h')) || 60;
    const r = app.getBoundingClientRect();
    const zoveel = Math.min(r.top - kopH - 10, r.bottom - innerHeight + 12);
    if (zoveel > 4) scrollBy({ top: zoveel, behavior: meteen || stil() ? 'auto' : 'smooth' });
  }
  async function gaNaar(n, { focus = true, direct = false } = {}) {
    if (bezig) return;
    const oud = stappen.find(s => !s.hidden), nieuw = stappen[n - 1];
    const vooruit = n > S.stap;
    S.stap = n;
    if (oud === nieuw) { zetBediening(n); return; }
    const beweeg = !direct && !stil() && app.animate;
    bezig = true;
    try {
      if (beweeg && oud) await oud.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${vooruit ? -22 : 22}px)` }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished;
      const wissel = () => {
        if (oud) { oud.hidden = true; oud.getAnimations().forEach(a => a.cancel()); }
        nieuw.hidden = false;
        zetBediening(n);
      };
      if (beweeg) {
        const groeien = glad(wissel, 480);
        nieuw.animate([{ opacity: 0, transform: `translateX(${vooruit ? 26 : -26}px)` }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 40, easing: UIT, fill: 'backwards' });
        $$('.s6-app-kop > :not([hidden]), .s6-dok:not([hidden])').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' }));
        await groeien;
      } else wissel();
    } finally { bezig = false; }
    if (focus) {
      const kop = nieuw.querySelector('.s6-vraag, #s6-reken-kop');
      if (kop) kop.focus({ preventScroll: true });
      if (n > 1) inBeeld();
    }
  }

  /* ---------- teksten per ontvanger ---------- */
  function vulVraagTeksten() {
    const v = VOOR[S.voor] || VOOR.hem;
    $$('[data-s6-tekst]').forEach(el => {
      const t = v[el.dataset.s6Tekst];
      if (t) el.innerHTML = t;
    });
    tekenBekend();
  }
  const naamKort = p => p.naam.replace(/ Eau de (Parfum|Toilette)$/, '');
  function tekenBekend() {
    const v = VOOR[S.voor] || VOOR.hem;
    const ul = $('[data-s6-bekend]');
    ul.textContent = '';
    v.bekend.forEach(id => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 's6-chip';
      const p = bronnen && bronnen.parfums.find(x => x.id === id);
      if (p) {
        b.dataset.id = id;
        const naam = naamKort(p);
        b.textContent = naam;
        b.title = p.merk;
        b.setAttribute('aria-label', naam + ' van ' + p.merk);
      } else { b.classList.add('s6-chip-leeg'); b.disabled = true; b.textContent = 'Laden'; }
      li.append(b); ul.append(li);
    });
  }

  /* ---------- vraag 1 ---------- */
  const tegels = $$('.s6-tegel[data-voor]');
  tegels.forEach(t => t.addEventListener('click', () => {
    if (bezig) return;
    laadRekenaar();
    tegels.forEach(x => x.setAttribute('aria-pressed', String(x === t)));
    if (S.voor !== t.dataset.voor) { const voor = t.dataset.voor; leeg(); S.voor = voor; tekenAlles(); }
    S.laatst = 'voor';
    vulVraagTeksten();
    werkBij();
    setTimeout(() => gaNaar(2), stil() ? 0 : 420);
  }));

  /* ---------- vraag 2: zoeken in de echte lijst, of een bekende kiezen ---------- */
  const zoekVeld = $('#s6-zoekveld'), lijst = $('#s6-lijst'), zoekStatus = $('.s6-zoek-status');
  const zoekBlok = $('.s6-zoek-blok'), gekozen = $('.s6-gekozen'), weetGeur = $('[data-s6-weet="geur"]'), richtingen = $('.s6-richtingen');
  let treffers = [], actief = -1, zoekIndex = null;
  zoekVeld.disabled = true; zoekVeld.placeholder = 'Even laden';

  function zoekParfums(q, max) {
    const N = window.ParfumEngine.normalize, n = N(q);
    if (!n) return [];
    if (!zoekIndex) zoekIndex = bronnen.parfums.map((p, i) => {
      const naam = N(p.naam), vol = N(p.merk + ' ' + p.naam);
      return { p, i, naam, vol, naamZ: naam.replace(/ /g, ''), volZ: vol.replace(/ /g, '') };
    });
    const nz = n.replace(/ /g, ''), uit = [];
    for (const z of zoekIndex) {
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
  const subVan = p => p.merk + ', ' + (CONC[p.concentratie] || p.concentratie.toLowerCase());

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
      li.className = 's6-optie'; li.id = 's6-optie-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      const b = document.createElement('b'); b.textContent = p.naam;
      const s = document.createElement('small'); s.textContent = subVan(p);
      li.append(b, s);
      li.addEventListener('mousedown', e => { e.preventDefault(); kiesGeur(p.id); });
      lijst.append(li);
    });
    lijst.hidden = !treffers.length;
    zoekVeld.setAttribute('aria-expanded', String(treffers.length > 0));
    actief = -1;
    zoekStatus.textContent = treffers.length ? '' : 'Niets gevonden. Probeer alleen de naam, of kies Weet ik niet.';
  }
  zoekVeld.addEventListener('input', zoek);
  zoekVeld.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' && treffers.length) { e.preventDefault(); zetActief(Math.min(treffers.length - 1, actief + 1)); }
    else if (e.key === 'ArrowUp' && treffers.length) { e.preventDefault(); zetActief(Math.max(0, actief - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (treffers.length && !lijst.hidden) kiesGeur(treffers[Math.max(0, actief)].id); }
    else if (e.key === 'Escape' && !lijst.hidden) { e.preventDefault(); sluitLijst(); }
  });
  zoekVeld.addEventListener('blur', () => setTimeout(sluitLijst, 120));
  zoekVeld.addEventListener('focus', () => laadRekenaar());

  async function kiesGeur(id, { focus = true } = {}) {
    await laadRekenaar();
    const p = bronnen.parfums.find(x => x.id === id);
    if (!p) return;
    S.geur = id; S.geurNaam = p.naam; S.richting = null; S.laatst = 'geur';
    zoekVeld.value = ''; sluitLijst(); zoekStatus.textContent = '';
    glad(tekenGeur); werkBij(); zetVerder();
    if (focus) $('.s6-gekozen-weg').focus({ preventScroll: true });
  }
  function tekenGeur() {
    const heeft = S.geur && S.geur !== WEET;
    gekozen.hidden = !heeft;
    zoekBlok.hidden = !!S.geur;
    richtingen.hidden = S.geur !== WEET;
    weetGeur.setAttribute('aria-pressed', String(S.geur === WEET));
    $$('.s6-richting').forEach(b => b.setAttribute('aria-pressed', String(S.geur === WEET && b.dataset.richting === S.richting)));
    if (heeft && bronnen) {
      const p = bronnen.parfums.find(x => x.id === S.geur);
      $('[data-s6-gekozen-naam]').textContent = p.naam;
      $('[data-s6-gekozen-sub]').textContent = subVan(p);
      $('.s6-gekozen-weg').setAttribute('aria-label', p.naam + ' weghalen');
    }
  }
  $('[data-s6-bekend]').addEventListener('click', e => { const b = e.target.closest('.s6-chip[data-id]'); if (b) kiesGeur(b.dataset.id); });
  $('.s6-gekozen-weg').addEventListener('click', () => {
    S.geur = null; S.geurNaam = ''; S.laatst = null;
    glad(tekenGeur); werkBij(); zetVerder();
    zoekVeld.focus({ preventScroll: true });
  });
  weetGeur.addEventListener('click', () => {
    S.geur = S.geur === WEET ? null : WEET; S.geurNaam = ''; S.richting = null; S.laatst = S.geur ? 'geur' : null;
    glad(tekenGeur); werkBij(); zetVerder();
  });
  $$('.s6-richting').forEach(b => b.addEventListener('click', () => {
    S.richting = S.richting === b.dataset.richting ? null : b.dataset.richting;
    S.laatst = S.richting ? 'richting' : 'geur';
    tekenGeur(); werkBij();
  }));

  /* ---------- vraag 3: alle twaalf karakters, hooguit drie ---------- */
  const karakters = $$('[data-karakter]'), weetKar = $('[data-s6-weet="karakter"]'), noot = $('.s6-noot');
  function tekenKarakter() {
    const lijstje = Array.isArray(S.karakter) ? S.karakter : [];
    karakters.forEach(b => {
      const aan = lijstje.includes(b.dataset.karakter);
      b.setAttribute('aria-pressed', String(aan));
      if (!aan && lijstje.length >= 3) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    });
    weetKar.setAttribute('aria-pressed', String(S.karakter === WEET));
  }
  karakters.forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.karakter;
    const lijstje = Array.isArray(S.karakter) ? S.karakter : [];
    if (!lijstje.includes(k) && lijstje.length >= 3) { noot.textContent = 'Je kunt er drie kiezen. Haal er eerst een weg.'; return; }
    noot.textContent = '';
    S.karakter = lijstje.includes(k) ? lijstje.filter(x => x !== k) : [...lijstje, k];
    S.laatst = 'karakter';
    tekenKarakter(); werkBij(); zetVerder();
  }));
  weetKar.addEventListener('click', () => {
    S.karakter = S.karakter === WEET ? [] : WEET; S.laatst = null; noot.textContent = '';
    tekenKarakter(); werkBij(); zetVerder();
  });

  /* ---------- vraag 4: sterkte ---------- */
  const sterktes = $$('[data-sterkte]'), weetSterkte = $('[data-s6-weet="sterkte"]');
  function tekenSterkte() {
    sterktes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sterkte === S.sterkte)));
    weetSterkte.setAttribute('aria-pressed', String(S.sterkte === WEET));
  }
  function kiesSterkte(w) {
    if (bezig) return;
    S.sterkte = w; S.laatst = w === WEET ? null : 'sterkte';
    tekenSterkte(); werkBij(); zetVerder();
    setTimeout(() => { if (S.stap === 4) gaNaar(5); }, stil() ? 0 : 420);
  }
  sterktes.forEach(b => b.addEventListener('click', () => kiesSterkte(b.dataset.sterkte)));
  weetSterkte.addEventListener('click', () => kiesSterkte(WEET));

  /* ---------- vraag 5: moment en seizoen ---------- */
  const momenten = $$('[data-moment]'), seizoenen = $$('[data-seizoen]');
  function tekenMoment() {
    momenten.forEach(b => b.setAttribute('aria-pressed', String(S.moment.includes(b.dataset.moment))));
    seizoenen.forEach(b => b.setAttribute('aria-pressed', String(S.seizoen.includes(b.dataset.seizoen))));
  }
  const wissel = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];
  momenten.forEach(b => b.addEventListener('click', () => { S.moment = wissel(S.moment, b.dataset.moment); S.laatst = 'moment'; tekenMoment(); werkBij(); }));
  seizoenen.forEach(b => b.addEventListener('click', () => { S.seizoen = wissel(S.seizoen, b.dataset.seizoen); S.laatst = 'seizoen'; tekenMoment(); werkBij(); }));

  /* ---------- vraag 6: budget ---------- */
  const budgetten = $$('[data-budget]');
  function tekenBudget() { budgetten.forEach(b => b.setAttribute('aria-pressed', String(String(S.budget) === b.dataset.budget))); }
  budgetten.forEach(b => b.addEventListener('click', () => {
    const w = b.dataset.budget === 'geen' ? 'geen' : Number(b.dataset.budget);
    S.budget = S.budget === w ? null : w; S.laatst = S.budget ? 'budget' : null;
    tekenBudget(); werkBij(); zetVerder();
  }));

  function tekenAlles() { tekenGeur(); tekenKarakter(); tekenSterkte(); tekenMoment(); tekenBudget(); }

  /* ---------- het rekenmoment: drie echte stappen, het flesje vult zich ---------- */
  const rekenFles = $('[data-s6-rekenfles]'), regels = $('[data-s6-regels]');
  let rekenKlok = [];
  const wacht = ms => new Promise(ok => rekenKlok.push(setTimeout(ok, ms)));
  function stopRekenen() { rekenKlok.forEach(clearTimeout); rekenKlok = []; }
  async function rekenen({ blijf = false } = {}) {
    stopRekenen();
    const u = await werkBij({ melden: false });
    if (!u) return;
    const mix = mixVan(u.fam);
    rekenFles.innerHTML = Fles.svg({ mix, vulling: .04 });
    const f = rekenFles.querySelector('svg');
    regels.textContent = '';
    const p = S.geur && S.geur !== WEET ? S.geurNaam : null;
    const zinnen = [
      p ? `We zoeken geuren die op ${p} lijken.` : S.geur === WEET && S.richting ? `We zoeken geuren die ${RICHTING_ZIN[S.richting]} zijn.` : `We zoeken geuren die ${S.voor === 'zelf' ? 'bij je' : S.voor === 'haar' ? 'bij haar' : 'bij hem'} passen.`,
      budgetMax() ? `We kijken wat er binnen ${euro(budgetMax())} te koop is.` : 'We kijken wat er nu te koop is.',
      'Gevonden. Dit zouden wij nemen.'
    ];
    const vaker = sessionStorage.getItem('s6-gerekend') === '1';
    const tik = stil() ? 700 : vaker ? 600 : 1150;
    const vullen = [.38, .66, .9];
    await wacht(stil() ? 0 : 260);
    for (let i = 0; i < zinnen.length; i++) {
      const li = document.createElement('li'); li.textContent = zinnen[i]; regels.append(li);
      if (f) Fles.zet(f, { mix, vulling: vullen[i] });
      await wacht(tik);
    }
    sessionStorage.setItem('s6-gerekend', '1');
    if (!blijf) { await wacht(stil() ? 400 : 500); location.href = 'uitslag.html'; }
  }
  $('.s6-overslaan').addEventListener('click', () => { stopRekenen(); location.href = 'uitslag.html'; });

  /* ---------- bediening ---------- */
  verder.addEventListener('click', () => {
    if (verder.getAttribute('aria-disabled') === 'true' || bezig) return;
    if (S.stap === 6) { gaNaar(7).then(() => rekenen()); return; }
    gaNaar(S.stap + 1);
  });
  terug.addEventListener('click', () => gaNaar(Math.max(1, S.stap - 1)));
  $('.s6-sluit').addEventListener('click', () => {
    leeg();
    tegels.forEach(x => x.setAttribute('aria-pressed', 'false'));
    tekenAlles(); werkBij();
    gaNaar(1);
  });
  app.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.stap > 1 && S.stap < 7 && lijst.hidden && e.target !== zoekVeld) gaNaar(S.stap - 1);
  });

  /* ---------- begin: eventueel een toestand uit de adresbalk ---------- */
  const toestand = zoekParams.get('toestand');
  const VOORBEELD = ['vraag4', 'vraag5', 'vraag6', 'rekenen'];
  if (toestand && VOORBEELD.includes(toestand)) {
    // Toms voorbeeld: voor hem, Dior Homme Intense, gedurfd en klassiek, opvallend, 's avonds en op kantoor, herfst en winter, tot 80 euro.
    const tot = VOORBEELD.indexOf(toestand);
    S.voor = 'hem';
    tegels.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.voor === 'hem')));
    laadRekenaar().then(() => {
      S.geur = 'dior-homme-intense'; S.geurNaam = bronnen.parfums.find(x => x.id === S.geur).naam;
      S.karakter = ['gedurfd', 'klassiek']; S.laatst = 'karakter';
      if (tot >= 1) { S.sterkte = 'opvallend'; S.laatst = 'sterkte'; }
      if (tot >= 2) { S.moment = ['avond', 'kantoor']; S.seizoen = ['herfst_winter']; S.laatst = 'seizoen'; }
      if (tot >= 3) { S.budget = 80; S.laatst = 'budget'; }
      vulVraagTeksten(); tekenAlles();
      if (tot === 3) { gaNaar(7, { focus: false, direct: true }); rekenen({ blijf: true }); }
      else { werkBij({ melden: false }); gaNaar(4 + tot, { focus: false, direct: true }); }
      requestAnimationFrame(() => inBeeld(true));
    });
  } else if (toestand) {
    const [voor, geur, kar] = toestand.split('-');
    if (VOOR[voor]) {
      S.voor = voor; S.laatst = 'voor';
      tegels.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.voor === voor)));
      vulVraagTeksten();
      if (geur === 'dhi' || geur === 'weet') {
        laadRekenaar().then(() => {
          if (geur === 'dhi') { S.geur = 'dior-homme-intense'; S.geurNaam = bronnen.parfums.find(x => x.id === S.geur).naam; }
          else S.geur = WEET;
          S.laatst = 'geur';
          if (kar === 'gk') { S.karakter = ['gedurfd', 'klassiek']; S.laatst = 'karakter'; }
          tekenAlles(); werkBij({ melden: false });
          gaNaar(kar ? 3 : 2, { focus: false, direct: true });
          requestAnimationFrame(() => inBeeld(true));
        });
      } else { werkBij({ melden: false }); gaNaar(2, { focus: false, direct: true }); requestAnimationFrame(() => inBeeld(true)); }
    }
  }
  // Zonder toestand: de rekenmachine laden zodra de pagina rustig is, en het begingetal uit de engine halen.
  const later = window.requestIdleCallback || (f => setTimeout(f, 300));
  if (!toestand) {
    if (document.readyState === 'complete') later(() => werkBij());
    else addEventListener('load', () => later(() => werkBij()));
  }
})();
