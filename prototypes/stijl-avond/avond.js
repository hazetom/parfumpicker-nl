/* Stijlproef Avondlicht: de homepage met de wizard erin.
   Vier toestanden op één pagina: hero (vraag 1), vraag (karakter), rekenen, uitkomst.
   Direct tonen: ?toon=hero|vraag|rekenen|uitkomst  (met &stil=1 blijft het rekenmoment staan).
   Alle getallen komen uit /prototypes/voorbeeld/scenario-3.json; het aantal parfums dat
   direct te koop is uit /data/aanbod.json. Niets wordt verzonnen of tussentijds geteld. */
(function () {
  'use strict';

  const DATA_URL = '/prototypes/voorbeeld/scenario-3.json';
  const AANBOD_URL = '/data/aanbod.json';
  const FALLBACK = '/src/assets/img/fallback-dames.jpg';
  const KARAKTERS = ['warm', 'elegant', 'fris', 'zelfverzekerd', 'speels', 'klassiek', 'mysterieus', 'modern'];
  const MAX_KARAKTER = 3;
  const EASE = 'cubic-bezier(.22,1,.36,1)';

  const params = new URLSearchParams(location.search);
  const stil = params.get('stil') === '1';
  const rmQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const rustig = () => rmQuery.matches;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const inhoud = $('#inhoud');
  const podium = $('#podium');
  const omroep = $('#omroep');

  const S = { toestand: null, voor: 'haar', karakter: [], data: null, teKoopTotaal: null, timers: [] };

  /* ---------- opmaak ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euro = v => '€ ' + Number(v).toFixed(2).replace('.', ',');
  const punten = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const datum = v => { const [, m, d] = String(v).split('-').map(Number); return d + ' ' + MAANDEN[m - 1]; };
  const lijst = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1]);

  const VOOR = {
    haar: { kort: 'Cadeau voor haar', samen: 'Voor haar', obj: 'haar', vraag: 'Hoe zou je haar omschrijven?', zij: 'ze' },
    hem: { kort: 'Cadeau voor hem', samen: 'Voor hem', obj: 'hem', vraag: 'Hoe zou je hem omschrijven?', zij: 'hij' },
    zelf: { kort: 'Voor mezelf', samen: 'Voor jezelf', obj: 'jou', vraag: 'Hoe zou je jezelf omschrijven?', zij: 'je' }
  };

  const ICOON = {
    pijl: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    terug: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    uit: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 13 13.5 6.5M8 6.5h5.5V12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    vink: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 8.4 2.6 2.6L12 5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".14"/><path d="m6.3 10.3 2.4 2.4 5-5.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    min: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".16"/><path d="M6.5 10h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };

  /* Drie flesjes voor de drie keuzes: lijnwerk met glas en een kleurtje vloeistof. */
  const FLES = {
    haar: '<svg viewBox="0 0 48 64" aria-hidden="true">' +
      '<rect x="19" y="5" width="10" height="11" rx="3" fill="url(#g-goud)"/>' +
      '<rect x="21.5" y="15.5" width="5" height="4.5" fill="#CFE9E4" fill-opacity=".5"/>' +
      '<path d="M15 20h18l5 9v21a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8V29z" fill="url(#g-glas)" stroke="#E6FBF7" stroke-opacity=".75" stroke-width="1.2"/>' +
      '<path d="M12.6 33h22.8v17a6 6 0 0 1-6 6H18.6a6 6 0 0 1-6-6z" fill="url(#g-amber)" opacity=".9"/>' +
      '<path d="M15 26v24" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/></svg>',
    hem: '<svg viewBox="0 0 48 64" aria-hidden="true">' +
      '<rect x="15" y="4" width="18" height="13" rx="2" fill="url(#g-metaal)" stroke="#E6FBF7" stroke-opacity=".35"/>' +
      '<rect x="20" y="17" width="8" height="4" fill="#CFE9E4" fill-opacity=".5"/>' +
      '<rect x="7" y="21" width="34" height="38" rx="4" fill="url(#g-glas)" stroke="#E6FBF7" stroke-opacity=".75" stroke-width="1.2"/>' +
      '<rect x="9.6" y="31" width="28.8" height="25.4" rx="2.4" fill="url(#g-teal)" opacity=".9"/>' +
      '<path d="M11.5 25v29" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/></svg>',
    zelf: '<svg viewBox="0 0 48 64" aria-hidden="true">' +
      '<circle cx="24" cy="11" r="6.5" fill="url(#g-goud)"/>' +
      '<rect x="21" y="16.5" width="6" height="5" fill="#CFE9E4" fill-opacity=".5"/>' +
      '<circle cx="24" cy="40" r="18.5" fill="url(#g-glas)" stroke="#E6FBF7" stroke-opacity=".75" stroke-width="1.2"/>' +
      '<path d="M7.6 44a16.6 16.6 0 0 0 32.8 0z" fill="url(#g-champ)" opacity=".92"/>' +
      '<path d="M13.5 32a12.5 12.5 0 0 1 6-6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/></svg>'
  };

  /* ---------- gegevens ---------- */
  const U = () => S.data.uitvoer;
  const parfum = id => S.data.parfums[id] || { naam: id, merk: '', concentratie: '' };
  const fotoSrc = id => parfum(id).foto || FALLBACK;
  function criteriumNaam(c) {
    if (c.sleutel === 'gelijkenis') {
      const r = U().referenties.find(x => x.id === c.met) || U().referenties[0];
      return 'Lijkt op ' + (r ? r.naam : 'de geur die ze kent');
    }
    return { richting: 'Geurrichting', karakter: 'Karakter', sterkte: 'Sterkte', moment: 'Moment', seizoen: 'Seizoen' }[c.sleutel] || c.sleutel;
  }
  /* Belangrijkste reden: het criterium met de meeste punten dat grotendeels past.
     Voorbehoud: het criterium met het grootste verlies (gewicht min punten), als dat er is. */
  function redenEnVoorbehoud(t) {
    let vb = null;
    t.criteria.forEach(c => { const v = c.gewicht - c.punten; if (v > 1e-9 && (!vb || v > vb.gewicht - vb.punten)) vb = c; });
    const kandidaten = t.criteria.filter(c => c !== vb && c.punten > 0);
    const goed = kandidaten.filter(c => c.score >= 0.75);
    const reden = (goed.length ? goed : kandidaten).slice().sort((a, b) => b.punten - a.punten)[0] || null;
    return { reden, vb };
  }
  function trechterReeks() {
    const r = [['totaal', 'alle parfums'], ['kandidaten', 'om te wegen']];
    if (S.data.scenario.antwoorden.budgetMax != null) r.push(['binnenBudget', 'binnen budget']);
    r.push(['teKoop', 'direct te koop']);
    return r;
  }
  function foto(id, cls, extra = '') {
    return '<img class="' + cls + '" src="' + esc(fotoSrc(id)) + '" alt="" referrerpolicy="no-referrer" decoding="async" ' + extra + ' data-foto>';
  }
  function bewaakFotos(root) {
    $$('img[data-foto]', root).forEach(img => {
      const val = () => { if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = FALLBACK; } };
      img.addEventListener('error', val);
      if (img.complete && img.naturalWidth === 0 && img.src) val();
    });
  }
  /* De buisjes: één per criterium, breedte naar gewicht, vulling naar score. */
  function buizen(t, cls = '') {
    return '<div class="buizen ' + cls + '" aria-hidden="true">' + t.criteria.map((c, i) =>
      '<span class="buis" style="--g:' + c.gewicht + '"><i style="--s:' + c.score.toFixed(4) + ';--i:' + i + '"></i></span>').join('') + '</div>';
  }
  function scoreTekst(t) { return punten(t.punten) + ' van ' + U().maximum + ' punten'; }

  /* ---------- toestanden ---------- */
  function viewHero() {
    const keuze = (voor, titel, sub) =>
      '<button type="button" class="keuze" data-voor="' + voor + '">' +
        '<span class="keuze-licht" aria-hidden="true"></span>' +
        '<span class="keuze-beeld">' + FLES[voor] + '</span>' +
        '<span class="keuze-tekst"><span class="keuze-titel">' + titel + '</span><span class="keuze-sub">' + sub + '</span></span>' +
        '<span class="keuze-pijl">' + ICOON.pijl + '</span>' +
      '</button>';
    const totaal = S.data ? U().trechter.totaal : null;
    const eerlijk = totaal != null && S.teKoopTotaal != null
      ? '<b>' + totaal + '</b> parfums gewogen, <b>' + S.teKoopTotaal + '</b> direct te koop'
      : '';
    return '<section class="hero" aria-labelledby="hero-kop">' +
      '<p class="boventitel">Zes vragen, ongeveer een minuut</p>' +
      '<h1 id="hero-kop" class="hero-kop" tabindex="-1">Voor wie zoek je een parfum?</h1>' +
      '<div class="keuzes" role="group" aria-labelledby="hero-kop">' +
        keuze('haar', 'Een cadeau voor haar', 'Afgestemd op haar smaak') +
        keuze('hem', 'Een cadeau voor hem', 'Afgestemd op zijn smaak') +
        keuze('zelf', 'Voor mezelf', 'Afgestemd op je eigen smaak') +
      '</div>' +
      '<p class="eerlijk' + (eerlijk ? ' is-klaar' : '') + '" id="eerlijk"><span class="eerlijk-punt" aria-hidden="true"></span><span class="eerlijk-tekst">' + eerlijk + '</span></p>' +
    '</section>';
  }

  function viewVraag() {
    const v = VOOR[S.voor];
    const stappen = Array.from({ length: 6 }, (_, i) => '<i class="' + (i < 3 ? 'is-vol' : '') + (i === 2 ? ' is-nu' : '') + '"></i>').join('');
    const pillen = KARAKTERS.map(k =>
      '<label class="pil"><input type="checkbox" name="karakter" value="' + k + '"' + (S.karakter.includes(k) ? ' checked' : '') + '>' +
      '<span class="pil-vink" aria-hidden="true">' + ICOON.vink + '</span><span class="pil-tekst">' + k.charAt(0).toUpperCase() + k.slice(1) + '</span></label>').join('');
    return '<section class="vraag" aria-labelledby="vraag-kop">' +
      '<div class="voortgang">' +
        '<button type="button" class="rond-knop" id="terug" aria-label="Terug naar de vorige vraag">' + ICOON.terug + '</button>' +
        '<div class="stap"><span class="stap-tekst">Vraag 3 van 6</span><span class="stap-balk" aria-hidden="true">' + stappen + '</span></div>' +
        '<span class="voor-chip" style="view-transition-name:keuze"><span class="voor-chip-fles">' + FLES[S.voor] + '</span>' + v.kort + '</span>' +
      '</div>' +
      '<fieldset class="vraag-veld" aria-describedby="vraag-hulp">' +
        '<legend class="vraag-legend"><span class="vraag-kop" id="vraag-kop" tabindex="-1" role="heading" aria-level="1">' + v.vraag + '</span></legend>' +
        '<p class="vraag-hulp" id="vraag-hulp">Kies er hooguit drie. <span class="teller" id="teller"></span></p>' +
        '<div class="pillen">' + pillen + '</div>' +
      '</fieldset>' +
      '<div class="vraag-acties">' +
        '<button type="button" class="knop knop--licht" id="bereken"><span>Bereken de beste match</span>' + ICOON.pijl + '</button>' +
        '<button type="button" class="tekst-knop" id="weetniet">Weet ik niet</button>' +
      '</div>' +
    '</section>';
  }

  function viewRekenen() {
    const u = U();
    const top5 = u.top.slice(0, 5);
    const trechter = trechterReeks().map(([k, label], i) =>
      '<li class="t-cel" style="--i:' + i + '"><span class="t-getal">' + u.trechter[k] + '</span><span class="t-label">' + label + '</span></li>').join('');
    const rijen = top5.map((t, i) => {
      const p = parfum(t.id);
      const w = i === 0;
      return '<li class="kand' + (w ? ' kand--een' : '') + '" style="--r:' + i + '">' +
        '<span class="kand-spot" aria-hidden="true"></span>' +
        '<span class="kand-rang" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="kand-foto"' + (w ? ' style="view-transition-name:w-foto"' : '') + '>' + foto(t.id, 'kand-img') + '</span>' +
        '<span class="kand-tekst"><span class="kand-naam"' + (w ? ' style="view-transition-name:w-naam"' : '') + '>' + esc(p.naam) + '</span><span class="kand-merk">' + esc(p.merk) + '</span></span>' +
        '<span class="kand-score"' + (w ? ' style="view-transition-name:w-score"' : '') + '><b>' + t.percentage + '%</b><small>' + scoreTekst(t) + '</small></span>' +
        buizen(t, 'buizen--donker') +
      '</li>';
    }).join('');
    return '<section class="rekenen" aria-labelledby="rek-kop">' +
      '<div class="rek-kop"><div class="rek-boven"><p class="boventitel">Even rekenen</p>' +
      '<button type="button" class="knop knop--glas knop--klein" id="overslaan">Overslaan</button></div>' +
      '<h1 class="rek-titel" id="rek-kop" tabindex="-1">We wegen alle parfums ' + (S.voor === 'zelf' ? 'voor jou' : 'voor ' + VOOR[S.voor].obj) + '</h1></div>' +
      '<ol class="trechter" aria-label="Van alle parfums naar wat direct te koop is">' + trechter + '</ol>' +
      '<div class="rek-stand"><p class="crit-nu" id="crit-nu" aria-hidden="true"><span class="crit-dot"></span><span class="crit-tekst"></span></p>' +
      '<p class="rek-sub">De vijf beste, in hun echte volgorde</p></div>' +
      '<ol class="kandidaten">' + rijen + '</ol>' +
    '</section>';
  }

  function viewUitkomst() {
    const u = U();
    const a = S.data.scenario.antwoorden;
    const w = u.top[0];
    const p = parfum(w.id);
    const k = w.koop;
    const { reden, vb } = redenEnVoorbehoud(w);
    const samen = [VOOR[S.voor].samen, lijst(a.karakter), a.budgetMax != null ? 'tot € ' + a.budgetMax : null].filter(Boolean).join(' · ');
    const alt = u.top.slice(1, 3).map((t, i) => {
      const q = parfum(t.id);
      const r = redenEnVoorbehoud(t).reden;
      return '<article class="alt" aria-labelledby="alt-' + i + '">' +
        '<div class="alt-vitrine">' + foto(t.id, 'alt-img') + '<span class="alt-rang">' + (i + 2) + '</span></div>' +
        '<div class="alt-info">' +
          '<h3 class="alt-naam" id="alt-' + i + '">' + esc(q.naam) + '</h3>' +
          '<p class="alt-merk">' + esc(q.merk) + (q.concentratie ? ', ' + esc(q.concentratie) : '') + '</p>' +
          '<p class="alt-score"><b>' + t.percentage + '%</b><span>' + scoreTekst(t) + '</span></p>' +
          (r ? '<p class="alt-reden">' + esc(r.tekst) + '</p>' : '') +
        '</div>' +
          (t.koop ? '<div class="alt-koop"><p class="alt-prijs"><b>' + euro(t.koop.maat.prijs) + '</b> <span>' + t.koop.maat.ml + ' ml</span></p>' +
            '<a class="knop knop--glas-licht" href="' + esc(t.koop.maat.url) + '" target="_blank" rel="sponsored noopener">Bekijk bij ' + esc(t.koop.winkel) + ICOON.uit + '</a></div>' : '') +
      '</article>';
    }).join('');

    return '<section class="uitkomst" aria-labelledby="w-naam">' +
      '<div class="uit-kop"><p class="uit-samen">' + esc(samen) + '</p>' +
        '<button type="button" class="tekst-knop tekst-knop--klein" id="opnieuw">Opnieuw</button></div>' +
      '<article class="vitrine">' +
        '<div class="vitrine-podium">' +
          '<span class="vitrine-spot" aria-hidden="true"></span>' +
          '<span class="vitrine-plank" aria-hidden="true"></span>' +
          '<div class="fles" style="view-transition-name:w-foto">' + foto(w.id, 'fles-img') + '</div>' +
          '<div class="fles-spiegel" aria-hidden="true">' + foto(w.id, 'fles-img') + '</div>' +
          '<p class="label-goud"><span aria-hidden="true" class="label-ster"></span>Hoogste score, direct te koop</p>' +
          '<span class="vitrine-donker" aria-hidden="true"></span>' +
        '</div>' +
        '<div class="vitrine-info">' +
          '<div class="naam-rij">' +
            '<div class="naam-blok"><h1 class="w-naam" id="w-naam" tabindex="-1"><span style="view-transition-name:w-naam">' + esc(p.naam) + '</span></h1>' +
            '<p class="w-merk">' + esc(p.merk) + (p.concentratie ? ', ' + esc(p.concentratie) : '') + '</p></div>' +
            '<p class="w-score" style="view-transition-name:w-score"><span class="w-pct">' + w.percentage + '%</span><span class="w-pnt">' + scoreTekst(w) + '</span></p>' +
          '</div>' +
          buizen(w, 'buizen--licht') +
          '<p class="w-geur">' + esc(p.beschrijving) + '</p>' +
          '<ul class="waarom">' +
            (reden ? '<li class="waarom-plus">' + ICOON.plus + '<span>' + esc(reden.tekst) + '</span></li>' : '') +
            (vb ? '<li class="waarom-min">' + ICOON.min + '<span>' + esc(vb.tekst) + '</span></li>' : '') +
          '</ul>' +
          (k ? '<div class="koop">' +
            '<p class="prijs"><b>' + euro(k.maat.prijs) + '</b><span>' + k.maat.ml + ' ml, bij ' + esc(k.winkel) + '</span></p>' +
            '<a class="knop knop--diep" href="' + esc(k.maat.url) + '" target="_blank" rel="sponsored noopener"><span>Bekijk bij ' + esc(k.winkel) + '</span>' + ICOON.uit + '</a>' +
            '<p class="commissie">Via deze knop krijgen wij een kleine commissie van de winkel. Jij betaalt niets extra, en de commissie telt niet mee in de volgorde.</p>' +
            '<p class="koop-meta">Prijs van ' + datum(k.bijgewerkt) + ' · levertijd ' + esc(k.levertijd) + '</p>' +
          '</div>' : '') +
        '</div>' +
      '</article>' +
      '<section class="ook" aria-labelledby="ook-kop">' +
        '<h2 class="ook-kop" id="ook-kop">Ook sterk ' + (S.voor === 'zelf' ? 'voor jou' : 'voor ' + VOOR[S.voor].obj) + '</h2>' +
        '<div class="ook-rij">' + alt + '</div>' +
      '</section>' +
    '</section>';
  }

  /* ---------- regie ---------- */
  function wisTimers() { S.timers.forEach(clearTimeout); S.timers = []; }
  const later = (fn, ms) => S.timers.push(setTimeout(fn, ms));

  function render(naar) {
    wisTimers();
    S.toestand = naar;
    document.body.dataset.toestand = naar;
    inhoud.innerHTML = { hero: viewHero, vraag: viewVraag, rekenen: viewRekenen, uitkomst: viewUitkomst }[naar]();
    bewaakFotos(inhoud);
    ({ hero: bindHero, vraag: bindVraag, rekenen: bindRekenen, uitkomst: bindUitkomst })[naar]();
    if (naar !== 'hero') window.scrollTo(0, 0);
  }

  /* Eén vloeiende beweging tussen toestanden: View Transitions waar het kan, anders een
     zachte crossfade. Bij reduced motion: direct wisselen, zonder beweging. */
  function ga(naar, { geschiedenis = 'push', focus = true } = {}) {
    const van = S.toestand;
    const klaar = () => {
      if (focus) { const h = inhoud.querySelector('[tabindex="-1"]'); if (h) h.focus({ preventScroll: true }); }
    };
    const url = naar === 'hero' ? location.pathname : location.pathname + '?toon=' + naar;
    if (geschiedenis === 'push') history.pushState({ toestand: naar }, '', url);
    else if (geschiedenis === 'replace') history.replaceState({ toestand: naar }, '', url);

    if (rustig()) { render(naar); klaar(); return; }
    if (document.startViewTransition) {
      document.documentElement.dataset.vt = van + '-' + naar;
      const vt = document.startViewTransition(() => render(naar));
      vt.updateCallbackDone.then(klaar, klaar);
      vt.ready.catch(() => {});
      vt.finished.catch(() => {}).then(() => { delete document.documentElement.dataset.vt; });
      return;
    }
    inhoud.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in' }).finished.then(() => {
      render(naar); klaar();
      inhoud.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
    });
  }

  function bindHero() {
    $$('.keuze', inhoud).forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        b.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
      b.addEventListener('click', () => {
        S.voor = b.dataset.voor;
        b.classList.add('is-gekozen');
        b.style.viewTransitionName = 'keuze';
        later(() => ga('vraag'), rustig() ? 0 : 140);
      });
    });
  }

  function bindVraag() {
    const boxen = $$('input[name="karakter"]', inhoud);
    const teller = $('#teller', inhoud);
    const sync = () => {
      const n = S.karakter.length;
      teller.textContent = n ? n + ' van ' + MAX_KARAKTER + ' gekozen' : '';
      boxen.forEach(x => { x.disabled = !x.checked && n >= MAX_KARAKTER; x.closest('.pil').classList.toggle('is-uit', x.disabled); });
    };
    boxen.forEach(x => x.addEventListener('change', () => {
      if (x.checked) S.karakter.push(x.value); else S.karakter = S.karakter.filter(k => k !== x.value);
      sync();
    }));
    sync();
    $('#terug', inhoud).addEventListener('click', () => ga('hero'));
    $('#weetniet', inhoud).addEventListener('click', () => { S.karakter = []; ga('rekenen'); });
    $('#bereken', inhoud).addEventListener('click', () => ga('rekenen'));
  }

  /* Het rekenmoment: de trechter staat in een paar tellen op zijn echte waarden, de vijf
     beste staan meteen in hun echte volgorde en per criterium gaan hun buisjes aan.
     Daarna krijgt nummer 1 het licht en loopt die door in de vitrine. */
  function bindRekenen() {
    const sec = $('.rekenen', inhoud);
    const w = U().top[0];
    const crit = w.criteria;
    const critNu = $('#crit-nu .crit-tekst', inhoud);
    const naarUitkomst = () => ga('uitkomst', { geschiedenis: 'replace' });
    $('#overslaan', inhoud).addEventListener('click', naarUitkomst);
    omroep.textContent = 'We wegen de parfums. De vijf beste staan klaar.';

    if (rustig()) {
      sec.classList.add('is-aan', 'is-alles', 'is-klaar', 'is-spot');
      critNu.textContent = 'Gewogen op ' + crit.length + ' criteria';
      $('#overslaan', inhoud).textContent = 'Bekijk de uitkomst';
      if (!stil) later(naarUitkomst, 2600);
      return;
    }
    const STAP = 390, START = 820;
    requestAnimationFrame(() => requestAnimationFrame(() => sec.classList.add('is-aan')));
    crit.forEach((c, i) => later(() => {
      sec.dataset.crit = i;
      critNu.textContent = criteriumNaam(c) + ' · weegt ' + c.gewicht + ' van ' + U().maximum + ' punten';
      critNu.parentElement.classList.remove('is-wissel'); void critNu.offsetWidth; critNu.parentElement.classList.add('is-wissel');
    }, START + i * STAP));
    const eind = START + crit.length * STAP + 280;
    later(() => { sec.classList.add('is-klaar'); critNu.textContent = 'Gewogen op ' + crit.length + ' criteria'; }, eind);
    later(() => sec.classList.add('is-spot'), eind + 220);
    if (!stil) later(naarUitkomst, eind + 1100);
  }

  function bindUitkomst() {
    $('#opnieuw', inhoud).addEventListener('click', () => { S.karakter = S.data.scenario.antwoorden.karakter.slice(); ga('hero'); });
    const p = parfum(U().top[0].id);
    omroep.textContent = 'Hoogste score: ' + p.naam + ' van ' + p.merk + '.';
    zetDonker();
    if (!rustig()) {
      const st = $('.vitrine-podium', inhoud);
      st.classList.add('is-donker');
      requestAnimationFrame(() => requestAnimationFrame(() => st.classList.remove('is-donker')));
    }
  }

  /* Het donkere podium loopt in de uitkomst tot halverwege de vitrine; daaronder is het licht. */
  function zetDonker() {
    if (S.toestand !== 'uitkomst') { podium.style.removeProperty('--donker'); return; }
    const kaart = $('.vitrine', inhoud);
    const st = $('.vitrine-podium', inhoud);
    if (!kaart || !st) return;
    const top = podium.getBoundingClientRect().top;
    const breed = innerWidth >= 900;
    const r = (breed ? kaart : st).getBoundingClientRect();
    const h = breed ? r.top - top + r.height * 0.56 : r.top - top + r.height * 0.62;
    podium.style.setProperty('--donker', Math.round(h) + 'px');
  }
  addEventListener('resize', zetDonker);

  addEventListener('popstate', () => {
    const t = new URLSearchParams(location.search).get('toon');
    const naar = ['vraag', 'rekenen', 'uitkomst'].includes(t) ? t : 'hero';
    ga(naar === 'rekenen' ? 'vraag' : naar, { geschiedenis: 'geen' });
  });

  /* ---------- start ---------- */
  function vulHero() {
    const p = $('#eerlijk', inhoud);
    if (!p || !S.data || S.teKoopTotaal == null) return;
    $('.eerlijk-tekst', p).innerHTML = '<b>' + U().trechter.totaal + '</b> parfums gewogen, <b>' + S.teKoopTotaal + '</b> direct te koop';
    requestAnimationFrame(() => p.classList.add('is-klaar'));
  }

  async function start() {
    const toon = params.get('toon');
    const begin = ['hero', 'vraag', 'rekenen', 'uitkomst'].includes(toon) ? toon : 'hero';
    if (params.get('voor') && VOOR[params.get('voor')]) S.voor = params.get('voor');
    try {
      const r = await fetch(DATA_URL, { cache: 'no-store' });
      S.data = await r.json();
    } catch (e) {
      inhoud.innerHTML = '<p class="fout">De voorbeeldgegevens konden niet worden geladen.</p>';
      return;
    }
    S.karakter = S.data.scenario.antwoorden.karakter.slice(0, MAX_KARAKTER);
    const a = S.data.scenario.antwoorden;
    const ref = S.data.uitvoer.referenties[0];
    $('#voet-tekst').textContent = 'Stijlproef Avondlicht. De uitkomst rekent met voorbeeld ' + S.data.scenario.id + ': ' +
      (ref ? 'ze vindt ' + ref.naam + ' mooi, ' : '') + lijst(a.karakter) + (a.budgetMax != null ? ', tot € ' + a.budgetMax : '') + '.';
    $$('.js-totaal').forEach(n => (n.textContent = 'alle ' + S.data.uitvoer.trechter.totaal));
    history.replaceState({ toestand: begin }, '', location.href);
    render(begin);
    fetch(AANBOD_URL, { cache: 'force-cache' }).then(r => r.json()).then(j => {
      S.teKoopTotaal = Object.keys(j.parfums || {}).length || null;
      if (S.toestand === 'hero') vulHero();
    }).catch(() => {});
  }
  start();
})();
