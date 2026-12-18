// Schets 5, "Omslag met app": de keuzehulp als glazen appvenster op de foto.
// Rekent met de echte engine: ParfumEngine.explain(PP_BRONNEN, antwoorden).
// Toestanden voor schermbeelden: ?toestand=hem, ?toestand=hem-dhi, ?toestand=hem-dhi-gk (ook haar, zelf).
(() => {
  const app = document.querySelector('[data-s5]');
  if (!app) return;
  const $ = (s, el = app) => el.querySelector(s);
  const $$ = (s, el = app) => [...el.querySelectorAll(s)];
  const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const UIT = 'cubic-bezier(.22, 1, .36, 1)';
  const WEET = 'weet-niet';

  const podium = $('.s5-podium');
  const stappen = $$('.s5-stap');
  const pil = $('.s5-pil'), bediening = $('.s5-bediening'), nr = $('[data-s5-nr]'), balk = $('.s5-balk i');
  const dok = $('.s5-dok'), terug = $('.s5-terug'), verder = $('[data-s5-verder]'), naarVraag = $('[data-s5-naar]');
  const zinEl = $('[data-s5-zin]'), richtingEl = $('[data-s5-richting]'), getalEl = $('[data-s5-getal]'), meld = $('[data-s5-meld]');
  const fles = $('.s5-fles');
  const lagen = Object.fromEntries($$('.s5-laag').map(r => [r.dataset.fam, r]));

  // Per ontvanger: de teksten van vraag 2 en 3 en de zin die meegroeit.
  const VOOR = {
    haar: {
      wie: 'dames', cadeau: true, zin: 'Voor haar.',
      draagt: 'Draagt zij nu al een parfum dat je <em>kent?</em>', omschrijf: 'Hoe zou je haar <em>omschrijven?</em>', past: 'Kies wat bij haar past.',
      geur: n => `Zij draagt ${n}.`, weet: 'Wat zij draagt, weet je niet.',
      voorbeelden: [['lancome-la-vie-est-belle', 'La Vie Est Belle'], ['chanel-coco-mademoiselle-edp', 'Coco Mademoiselle'], ['carolina-herrera-good-girl', 'Good Girl']]
    },
    hem: {
      wie: 'heren', cadeau: true, zin: 'Voor hem.',
      draagt: 'Draagt hij nu al een parfum dat je <em>kent?</em>', omschrijf: 'Hoe zou je hem <em>omschrijven?</em>', past: 'Kies wat bij hem past.',
      geur: n => `Hij draagt ${n}.`, weet: 'Wat hij draagt, weet je niet.',
      voorbeelden: [['dior-homme-intense', 'Dior Homme Intense'], ['dior-sauvage-edt', 'Sauvage'], ['chanel-bleu-edt', 'Bleu de Chanel']]
    },
    zelf: {
      wie: 'alle', cadeau: false, zin: 'Voor jezelf.',
      draagt: 'Draag je nu al een parfum dat je <em>mooi vindt?</em>', omschrijf: 'Hoe zou je jezelf <em>omschrijven?</em>', past: 'Kies wat bij je past.',
      geur: n => `Je draagt nu ${n}.`, weet: 'Je begint zonder voorbeeld.',
      voorbeelden: [['dior-homme-intense', 'Dior Homme Intense'], ['lancome-la-vie-est-belle', 'La Vie Est Belle']]
    }
  };
  const CONC = { EDT: 'eau de toilette', EDP: 'eau de parfum', Parfum: 'parfum', 'Parfum Intense': 'parfum intense', 'Extrait de Parfum': 'extrait de parfum' };
  const WOORD = { Fris: 'fris', Bloemig: 'bloemig', Amber: 'warm', Houtachtig: 'houtachtig' };
  const VOLGORDE = ['Houtachtig', 'Amber', 'Bloemig', 'Fris'];   // van onder naar boven in het flesje
  const groot = s => s.charAt(0).toUpperCase() + s.slice(1);
  const opsomming = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];

  const S = { stap: 1, voor: null, geur: null, geurNaam: '', karakter: [] };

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
      zoekVeld.disabled = false; zoekVeld.placeholder = 'Bijvoorbeeld Dior Homme Intense';
      return bronnen;
    }));

  function antwoorden() {
    const v = VOOR[S.voor];
    return {
      voorWie: v ? v.wie : 'alle',
      bekendeGeurIds: S.geur && S.geur !== WEET ? [S.geur] : [],
      richting: null, karakter: S.karakter.slice(), sterkte: null, moment: [], seizoen: [], budgetMax: null,
      cadeau: v ? v.cadeau : true
    };
  }

  // Het getal komt uit de trechter (direct te koop). De richting komt uit de top van explain();
  // zolang er nog niets te wegen valt (alleen "voor wie"), staat de top op alfabet en tellen we de hele pool die te koop is.
  function reken() {
    const a = antwoorden();
    const r = window.ParfumEngine.explain(bronnen, a, { leden: true });
    const gewogen = a.bekendeGeurIds.length > 0 || a.karakter.length > 0;
    const ids = gewogen ? r.top.map(t => t.id) : r.trechterLeden.teKoop;
    const fam = { Fris: 0, Bloemig: 0, Amber: 0, Houtachtig: 0 };
    ids.forEach(id => { const f = famVan.get(id); if (f in fam) fam[f]++; });
    return { teKoop: r.trechter.teKoop, fam };
  }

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

  // Lagen in het flesje: binnenkant van y 87 (bodem) tot y 36 (vulhoogte).
  const BODEM = 87, HOOG = 51;
  let vulling = Object.fromEntries(VOLGORDE.map(f => [f, { y: Number(lagen[f].getAttribute('y')), h: Number(lagen[f].getAttribute('height')) }]));
  let flesAnim = 0;
  function vulFles(fam) {
    const tot = Object.values(fam).reduce((x, y) => x + y, 0) || 1;
    let y = BODEM; const doel = {};
    VOLGORDE.forEach(f => { const h = fam[f] / tot * HOOG; y -= h; doel[f] = { y, h }; });
    const verschil = VOLGORDE.some(f => Math.abs(doel[f].h - vulling[f].h) > .3);
    if (!verschil) return;
    cancelAnimationFrame(flesAnim);
    const van = Object.fromEntries(VOLGORDE.map(f => [f, { ...vulling[f] }])), t0 = performance.now(), duur = stil() ? 0 : 1100;
    const stap = t => {
      const p = duur ? Math.min(1, (t - t0) / duur) : 1, e = 1 - Math.pow(1 - p, 3);
      VOLGORDE.forEach(f => {
        const ly = van[f].y + (doel[f].y - van[f].y) * e, lh = van[f].h + (doel[f].h - van[f].h) * e;
        lagen[f].setAttribute('y', ly.toFixed(2)); lagen[f].setAttribute('height', Math.max(0, lh).toFixed(2));
        vulling[f] = { y: ly, h: lh };
      });
      if (p < 1) flesAnim = requestAnimationFrame(stap);
    };
    flesAnim = requestAnimationFrame(stap);
    if (!stil()) { fles.classList.remove('s5-klots'); void fles.getBoundingClientRect(); fles.classList.add('s5-klots'); }
  }

  function zinDelen() {
    const v = VOOR[S.voor];
    if (!v) return [];
    const d = [v.zin];
    if (S.geur === WEET) d.push(v.weet);
    else if (S.geur) d.push(v.geur(S.geurNaam));
    if (S.karakter.length) d.push(groot(opsomming(S.karakter)) + '.');
    return d;
  }
  let vorigeZin = [];
  function toonZin() {
    const d = zinDelen();
    zinEl.textContent = '';
    if (!d.length) { zinEl.classList.add('s5-leeg'); zinEl.textContent = 'Bij elk antwoord kleurt dit flesje mee.'; vorigeZin = []; return; }
    zinEl.classList.remove('s5-leeg');
    d.forEach((deel, i) => {
      const nieuw = deel !== vorigeZin[i] && i === d.length - 1;
      if (i) zinEl.append(' ');
      if (nieuw) { const s = document.createElement('span'); s.className = 's5-nieuw'; s.textContent = deel; zinEl.append(s); }
      else zinEl.append(deel);
    });
    vorigeZin = d;
  }

  let rekenVolgnr = 0;
  function werkBij() {
    toonZin();
    const mijn = ++rekenVolgnr;
    laadRekenaar().then(() => {
      if (mijn !== rekenVolgnr) return;
      const u = reken();
      telNaar(u.teKoop);
      vulFles(u.fam);
      richtingEl.textContent = richtingTekst(u.fam);
      const zin = zinDelen().join(' ');
      // Pas melden na een antwoord, niet bij het laden van de pagina.
      if (zin || meld.textContent) meld.textContent = (zin ? zin + ' ' : '') + `Nog ${u.teKoop} parfums direct te koop. ${richtingEl.textContent}.`;
    }).catch(() => { richtingEl.textContent = ''; });
  }

  /* ---------- schakelen tussen vragen, binnen hetzelfde venster ---------- */
  let bezig = false;
  function zetBediening(n) {
    pil.hidden = n > 1; bediening.hidden = n === 1; dok.hidden = n === 1;
    nr.textContent = n; balk.style.setProperty('--deel', (n / 6).toFixed(4));
    verder.hidden = n !== 2; naarVraag.hidden = n !== 3;
    zetVerder();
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
      const h0 = app.getBoundingClientRect().height;
      if (oud) { oud.hidden = true; oud.getAnimations().forEach(a => a.cancel()); }
      nieuw.hidden = false;
      zetBediening(n);
      if (beweeg) {
        const h1 = app.getBoundingClientRect().height;
        app.style.overflow = 'hidden';
        const hoogte = app.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 460, easing: UIT });
        nieuw.animate([{ opacity: 0, transform: `translateX(${vooruit ? 26 : -26}px)` }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 40, easing: UIT, fill: 'backwards' });
        $$('.s5-app-kop > :not([hidden]), .s5-dok:not([hidden])').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' }));
        await hoogte.finished;
        app.style.overflow = '';
      }
    } finally { bezig = false; }
    if (focus) nieuw.querySelector('.s5-vraag').focus({ preventScroll: true });
  }

  function vulVraagTeksten() {
    const v = VOOR[S.voor] || VOOR.hem;
    $('[data-s5-vraag="draagt"]').innerHTML = v.draagt;
    $('[data-s5-vraag="omschrijf"]').innerHTML = v.omschrijf;
    $('[data-s5-hint3]').textContent = v.past;
    const vb = $('[data-s5-voorbeelden]');
    vb.textContent = '';
    const lbl = document.createElement('span'); lbl.textContent = 'Bijvoorbeeld'; vb.append(lbl);
    v.voorbeelden.forEach(([id, naam]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 's5-chip'; b.dataset.id = id; b.textContent = naam;
      vb.append(' ', b);
    });
  }

  function zetVerder() {
    const klaar = S.stap !== 2 || !!S.geur;
    verder.setAttribute('aria-disabled', String(!klaar));
  }

  /* ---------- vraag 1 ---------- */
  const tegels = $$('.s5-tegel');
  tegels.forEach(t => t.addEventListener('click', () => {
    if (bezig) return;
    laadRekenaar();
    tegels.forEach(x => x.setAttribute('aria-pressed', String(x === t)));
    if (S.voor !== t.dataset.voor) { S.geur = null; S.geurNaam = ''; S.karakter = []; }
    S.voor = t.dataset.voor;
    vulVraagTeksten(); tekenGeur(); tekenKarakter();
    werkBij();
    setTimeout(() => gaNaar(2), stil() ? 0 : 420);
  }));

  /* ---------- vraag 2: zoeken in de echte lijst ---------- */
  const zoekVeld = $('#s5-zoekveld'), lijst = $('#s5-lijst'), zoekStatus = $('.s5-zoek-status');
  const zoekBlok = $('.s5-zoek'), voorbeelden = $('[data-s5-voorbeelden]'), gekozen = $('.s5-gekozen'), weet = $('.s5-weet');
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
      li.className = 's5-optie'; li.id = 's5-optie-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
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
    S.geur = id; S.geurNaam = p.naam;
    zoekVeld.value = ''; sluitLijst(); zoekStatus.textContent = '';
    tekenGeur(); werkBij(); zetVerder();
    if (focus) $('.s5-gekozen-weg').focus();
  }
  function tekenGeur() {
    const heeft = S.geur && S.geur !== WEET;
    gekozen.hidden = !heeft;
    zoekBlok.hidden = !!heeft;
    voorbeelden.hidden = !!S.geur;
    weet.setAttribute('aria-pressed', String(S.geur === WEET));
    if (heeft && bronnen) {
      const p = bronnen.parfums.find(x => x.id === S.geur);
      $('[data-s5-gekozen-naam]').textContent = p.naam;
      $('[data-s5-gekozen-sub]').textContent = subVan(p);
      $('.s5-gekozen-weg').setAttribute('aria-label', p.naam + ' weghalen');
    }
  }
  voorbeelden.addEventListener('click', e => { const b = e.target.closest('.s5-chip'); if (b) kiesGeur(b.dataset.id); });
  $('.s5-gekozen-weg').addEventListener('click', () => {
    S.geur = null; S.geurNaam = '';
    tekenGeur(); werkBij(); zetVerder();
    zoekVeld.focus();
  });
  weet.addEventListener('click', () => {
    S.geur = S.geur === WEET ? null : WEET; S.geurNaam = '';
    tekenGeur(); werkBij(); zetVerder();
  });

  /* ---------- vraag 3: karakter ---------- */
  const pillen = $$('.s5-pilknop');
  function tekenKarakter() { pillen.forEach(b => b.setAttribute('aria-pressed', String(S.karakter.includes(b.dataset.karakter)))); }
  pillen.forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.karakter;
    S.karakter = S.karakter.includes(k) ? S.karakter.filter(x => x !== k) : [...S.karakter, k];
    tekenKarakter(); werkBij();
  }));

  /* ---------- bediening ---------- */
  verder.addEventListener('click', () => { if (verder.getAttribute('aria-disabled') !== 'true') gaNaar(3); });
  terug.addEventListener('click', () => gaNaar(Math.max(1, S.stap - 1)));
  $('.s5-sluit').addEventListener('click', () => {
    S.voor = null; S.geur = null; S.geurNaam = ''; S.karakter = [];
    tegels.forEach(x => x.setAttribute('aria-pressed', 'false'));
    tekenGeur(); tekenKarakter(); werkBij();
    gaNaar(1);
  });
  app.addEventListener('keydown', e => { if (e.key === 'Escape' && S.stap > 1 && lijst.hidden && e.target !== zoekVeld) gaNaar(S.stap - 1); });

  /* ---------- begin: eventueel een toestand uit de adresbalk ---------- */
  const toestand = new URLSearchParams(location.search).get('toestand');
  if (toestand) {
    const [voor, geur, kar] = toestand.split('-');
    if (VOOR[voor]) {
      S.voor = voor;
      tegels.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.voor === voor)));
      vulVraagTeksten();
      if (geur === 'dhi' || geur === 'weet') {
        laadRekenaar().then(() => {
          if (geur === 'dhi') { S.geur = 'dior-homme-intense'; S.geurNaam = bronnen.parfums.find(x => x.id === S.geur).naam; }
          else S.geur = WEET;
          if (kar === 'gk') S.karakter = ['gedurfd', 'klassiek'];
          tekenGeur(); tekenKarakter(); werkBij();
          gaNaar(kar ? 3 : 2, { focus: false, direct: true });
        });
      } else { werkBij(); gaNaar(2, { focus: false, direct: true }); }
    }
  }
  // Zonder toestand: de rekenmachine laden zodra de pagina rustig is, en het begingetal uit de engine halen.
  const later = window.requestIdleCallback || (f => setTimeout(f, 300));
  if (document.readyState === 'complete') later(() => werkBij());
  else addEventListener('load', () => later(() => werkBij()));
})();
