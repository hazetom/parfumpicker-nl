// Schets 2, "Het zoekveld": het startvak denkt mee terwijl je typt.
// Vraag 1 (voor wie) en 2 (wat draagt diegene nu) op Home, daarna vraag 3 in hetzelfde blad, dan door naar vraag.html.
(() => {
  const blad = document.querySelector('.zb');
  if (!blad) return;
  const $ = (s, el = blad) => el.querySelector(s);
  const $$ = (s, el = blad) => [...el.querySelectorAll(s)];
  const stil = matchMedia('(prefers-reduced-motion: reduce)');
  const smal = matchMedia('(max-width: 767px)');
  const wacht = ms => new Promise(r => setTimeout(r, ms));

  const stappen = { start: $('form[data-stap="start"]'), smaak: $('form[data-stap="smaak"]'), karakter: $('form[data-stap="karakter"]') };
  const inp = $('#zb-invoer'), lijst = $('#zb-lijst'), veld = $('.zb-invoer'), wis = $('.zb-wis'), merkTag = $('.zb-merk');
  const vraagLabel = $('#zb-vraag'), weetRest = $('.zb-weetniet-rest'), melding = $('#zb-melding'), sr = $('#zb-sr');
  const baan = $('.zb-wie-baan'), streep = $$('.zb-streep i'), statusTekst = $('.zb-status-tekst');

  // Wat de bezoeker tot nu toe vertelde.
  const S = { voor: null, geur: null, familie: null, karakter: [], vorige: 'start' };

  // Zo praten we over de ontvanger, per keuze in de schakelaar.
  const WIE = {
    haar:   { voor: 'Voor haar.',   vraag: 'Welk parfum draagt <em>zij</em> nu?',     weet: 'Geen probleem, dan vragen we naar haar smaak.',          draagt: n => `Zij draagt ${n}.`,      houdt: x => `Zij houdt van ${x}.`,      omschrijf: 'Hoe zou je haar omschrijven?',    smaak: 'Wat voor geur past bij haar, denk je?' },
    hem:    { voor: 'Voor hem.',    vraag: 'Welk parfum draagt <em>hij</em> nu?',     weet: 'Geen probleem, dan vragen we naar zijn smaak.',          draagt: n => `Hij draagt ${n}.`,      houdt: x => `Hij houdt van ${x}.`,      omschrijf: 'Hoe zou je hem omschrijven?',     smaak: 'Wat voor geur past bij hem, denk je?' },
    mezelf: { voor: 'Voor jezelf.', vraag: 'Welk parfum draag <em>je</em> nu?',       weet: 'Geen probleem, dan vragen we naar je smaak.',            draagt: n => `Je draagt ${n}.`,       houdt: x => `Je houdt van ${x}.`,       omschrijf: 'Hoe zou je jezelf omschrijven?',  smaak: 'Wat voor geur past bij jou?' },
    geen:   { voor: '',             vraag: 'Welk parfum draagt <em>diegene</em> nu?', weet: 'Geen probleem, dan vragen we naar zijn of haar smaak.', draagt: n => `Diegene draagt ${n}.`,  houdt: x => `Diegene houdt van ${x}.`,  omschrijf: 'Hoe zou je diegene omschrijven?', smaak: 'Wat voor geur past bij diegene, denk je?' }
  };
  const wie = () => WIE[S.voor || 'geen'];
  const GESLACHT = { hem: 'heren', haar: 'dames' };

  const FAMILIE = {
    fris:    { iets: 'iets fris',        kleur: 'fris',    noten: 'Citrus, zee en groene blaadjes.' },
    bloemig: { iets: 'iets bloemigs',    kleur: 'bloemig', noten: 'Roos, jasmijn en zachte bloemen.' },
    warm:    { iets: 'iets warms',       kleur: 'amber',   noten: 'Vanille, amber en kruiden.' },
    hout:    { iets: 'iets houtachtigs', kleur: 'hout',    noten: 'Ceder, sandelhout en vetiver.' }
  };
  const KLEUR = { Fris: 'fris', Bloemig: 'bloemig', Amber: 'amber', Houtachtig: 'hout' };
  const SOORT = { EDT: 'eau de toilette', EDP: 'eau de parfum', Parfum: 'parfum', 'Parfum Intense': 'parfum intense', 'Extrait de Parfum': 'extrait de parfum' };

  // Voorbeelden in het lege veld: echte namen uit de lijst. Toms voorbeeld eerst.
  const VOORBEELD = {
    hem:    ['Dior Homme Intense', 'Sauvage', "Terre d'Hermès", 'Acqua di Giò', 'Le Male'],
    haar:   ['La Vie Est Belle', 'Flowerbomb', "J'adore", 'Black Opium', 'Good Girl'],
    mezelf: ['Dior Homme Intense', 'La Vie Est Belle', 'Sauvage', 'Flowerbomb', "Terre d'Hermès", 'Black Opium'],
    geen:   ['Dior Homme Intense', 'La Vie Est Belle', 'Sauvage', 'Flowerbomb', "Terre d'Hermès", 'Black Opium']
  };

  /* ---------- gegevens: 752 parfums en wat er te koop is ---------- */
  let data = null, laden = null;
  const laad = () => laden || (laden = Promise.all([
    fetch('../../data/parfums.jsonl').then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }),
    fetch('../../data/aanbod.json').then(r => (r.ok ? r.json() : null)).catch(() => null)
  ]).then(([tekst, aanbod]) => {
    const parfums = tekst.split('\n').filter(Boolean).map((regel, i) => {
      const p = JSON.parse(regel);
      p._i = i; p._naam = norm(p.naam); p._vol = norm(p.merk + ' ' + p.naam);
      return p;
    });
    data = { parfums, aanbod: aanbod ? aanbod.parfums : null, winkel: aanbod ? aanbod.winkel : 'ICI Paris XL' };
    telStatus(false);
    return data;
  }).catch(() => null));

  /* ---------- zoeken zonder accenten ---------- */
  const kaal = c => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function norm(s) { return kaal(s).replace(/[’'`´]/g, '').replace(/&/g, ' en ').replace(/[^a-z0-9]+/g, ' ').trim(); }
  // Dezelfde normalisatie, maar met een kaart terug naar de letters van het origineel (voor het onderstrepen).
  function normKaart(s) {
    let t = '', kaart = [];
    [...s].forEach((c, i) => {
      let n = kaal(c);
      if (/[’'`´]/.test(n)) return;
      n = n.replace(/[^a-z0-9]/g, ' ');
      for (const x of n) {
        if (x === ' ' && (t === '' || t.endsWith(' '))) continue;
        t += x; kaart.push(i);
      }
    });
    return { t, kaart };
  }

  function zoek(q, max) {
    if (!data) return [];
    const n = norm(q);
    if (!n) return [];
    const nz = n.replace(/ /g, '');
    const voorkeur = GESLACHT[S.voor];
    const uit = [];
    for (const p of data.parfums) {
      let r = -1;
      if (p._naam.startsWith(n)) r = 0;
      else if (p._vol.startsWith(n)) r = 1;
      else if (p._naam.includes(' ' + n) || p._vol.includes(' ' + n)) r = 2;
      else if (p._naam.includes(n) || p._vol.includes(n)) r = 3;
      else if (p._naam.replace(/ /g, '').includes(nz) || p._vol.replace(/ /g, '').includes(nz)) r = 4;
      if (r > -1) uit.push([r, voorkeur && p.geslacht !== voorkeur ? 1 : 0, p._i, p]);
    }
    uit.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return uit.slice(0, max).map(x => x[3]);
  }

  function naamMetStreep(naam, q) {
    const frag = document.createDocumentFragment();
    const n = norm(q), { t, kaart } = normKaart(naam);
    let i = t.startsWith(n) ? 0 : t.indexOf(' ' + n);
    if (i > 0) i += 1;
    if (!n || i < 0) { frag.append(naam); return frag; }
    const tekens = [...naam];
    const van = kaart[i], tot = kaart[i + n.length - 1] + 1;
    const mark = document.createElement('mark');
    mark.textContent = tekens.slice(van, tot).join('');
    frag.append(tekens.slice(0, van).join(''), mark, tekens.slice(tot).join(''));
    return frag;
  }

  /* ---------- de combobox ---------- */
  let treffers = [], actief = -1, srTimer;
  const maxTreffers = () => (smal.matches ? 5 : 6);
  const isOpen = () => !lijst.hidden;

  function open(aan) {
    lijst.hidden = !aan;
    inp.setAttribute('aria-expanded', String(aan));
    if (!aan) { actief = -1; inp.removeAttribute('aria-activedescendant'); }
  }

  function toonLijst() {
    const q = inp.value;
    lijst.replaceChildren(...treffers.map((p, i) => {
      const li = document.createElement('li');
      li.className = 'zb-optie'; li.id = 'zb-optie-' + i;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.setAttribute('aria-label', `${p.naam}, ${p.merk}`);
      const kleur = document.createElement('span');
      kleur.className = 'zb-o-kleur zb-k-' + (KLEUR[p.familie_hoofd] || 'hout');
      const tekst = document.createElement('span'); tekst.className = 'zb-o-tekst';
      const naam = document.createElement('span'); naam.className = 'zb-o-naam'; naam.append(naamMetStreep(p.naam, q));
      const merk = document.createElement('span'); merk.className = 'zb-o-merk';
      merk.textContent = p.merk + (SOORT[p.concentratie] ? ', ' + SOORT[p.concentratie] : '');
      tekst.append(naam, merk);
      li.append(kleur, tekst);
      li.insertAdjacentHTML('beforeend', '<svg class="zb-o-pijl" aria-hidden="true"><use href="#pijl"/></svg>');
      li.addEventListener('pointerdown', e => e.preventDefault()); // focus blijft in het veld
      li.addEventListener('pointermove', () => { if (actief !== i) zet(i, false); });
      li.addEventListener('click', () => kies(p));
      return li;
    }));
    open(treffers.length > 0);
    clearTimeout(srTimer);
    srTimer = setTimeout(() => {
      sr.textContent = treffers.length ? `${treffers.length} ${treffers.length === 1 ? 'naam' : 'namen'} gevonden. Kies met de pijltjes.` : '';
    }, 450);
  }

  function zet(i, scroll = true) {
    actief = i;
    $$('.zb-optie', lijst).forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
    const li = $('#zb-optie-' + i, lijst);
    if (li) { inp.setAttribute('aria-activedescendant', li.id); if (scroll) li.scrollIntoView({ block: 'nearest' }); }
    else inp.removeAttribute('aria-activedescendant');
  }

  function kies(p) {
    S.geur = p;
    inp.value = p.naam;
    merkTag.textContent = p.merk;
    veld.classList.add('heeft-keuze');
    veld.classList.remove('net-gekozen'); void veld.offsetWidth; veld.classList.add('net-gekozen');
    wis.hidden = false;
    open(false);
    melding.textContent = '';
    // Nog niet gezegd voor wie? Dan denken we mee, en je ziet het meteen in de schakelaar.
    let extra = '';
    if (!S.voor && GESLACHT.hem === p.geslacht) { zetVoor('hem'); extra = ' Voor hem.'; }
    else if (!S.voor && GESLACHT.haar === p.geslacht) { zetVoor('haar'); extra = ' Voor haar.'; }
    sr.textContent = `${p.naam} van ${p.merk} gekozen.${extra}`;
    vulStreep();
  }

  function leeg() {
    inp.value = ''; S.geur = null; merkTag.textContent = '';
    veld.classList.remove('heeft-keuze');
    wis.hidden = true; melding.textContent = '';
    treffers = []; open(false); vulStreep();
  }

  inp.addEventListener('input', async () => {
    S.geur = null; merkTag.textContent = ''; veld.classList.remove('heeft-keuze');
    melding.textContent = '';
    wis.hidden = !inp.value;
    voorbeeld();
    vulStreep();
    const q = inp.value;
    if (!q.trim()) { treffers = []; open(false); return; }
    if (!data) {
      await laad();
      if (inp.value !== q) return;
      if (!data) { melding.textContent = 'De lijst met namen laadt nu niet. Typ de naam gewoon uit en ga verder.'; return; }
    }
    treffers = zoek(q, maxTreffers());
    actief = -1;
    toonLijst();
    if (!treffers.length && norm(q).length > 2) melding.textContent = 'Die naam vinden we niet. Probeer het merk, of ga verder zonder naam.';
  });

  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!treffers.length) return;
      e.preventDefault();
      if (!isOpen()) { toonLijst(); }
      const n = treffers.length;
      if (e.key === 'ArrowDown') zet(e.altKey ? Math.max(actief, 0) : (actief + 1) % n);
      else zet(actief <= 0 ? n - 1 : actief - 1);
    } else if (e.key === 'Enter') {
      if (isOpen() && actief > -1) { e.preventDefault(); kies(treffers[actief]); }
    } else if (e.key === 'Escape') {
      if (isOpen()) { e.preventDefault(); open(false); }
      else if (inp.value) { e.preventDefault(); leeg(); }
    } else if (e.key === 'Tab') {
      open(false);
    }
  });

  inp.addEventListener('focus', () => {
    laad();
    voorbeeld();
    // Op de telefoon schuift het veld omhoog, zodat de namen boven het toetsenbord passen.
    if (smal.matches) setTimeout(() => {
      const kop = document.querySelector('.kop')?.offsetHeight || 0;
      const top = vraagLabel.getBoundingClientRect().top;
      if (top > kop + 24) window.scrollBy({ top: top - kop - 12, behavior: stil.matches ? 'auto' : 'smooth' });
    }, 260);
  });
  inp.addEventListener('blur', () => { open(false); voorbeeld(); });
  wis.addEventListener('click', () => { leeg(); inp.focus(); });
  document.addEventListener('pointerdown', e => { if (isOpen() && !veld.contains(e.target)) open(false); });

  /* ---------- het voorbeeld in het lege veld typt zichzelf ---------- */
  const vbNaam = $('.zb-voorbeeld-naam');
  let typBeurt = 0, inBeeld = true;
  const toonVoorbeeld = () => !inp.value && document.activeElement !== inp && blad.dataset.modus === 'start';

  function voorbeeld() {
    const aan = toonVoorbeeld();
    veld.classList.toggle('met-voorbeeld', aan);
    if (aan) typ(); else typBeurt++;
  }

  async function typ() {
    const beurt = ++typBeurt;
    const namen = VOORBEELD[S.voor || 'geen'];
    vbNaam.textContent = namen[0];
    if (stil.matches) return;
    const mag = () => beurt === typBeurt;
    let i = 0;
    await wacht(4200); // eerst rustig Toms voorbeeld laten staan
    while (mag()) {
      if (!inBeeld || document.hidden) { await wacht(700); continue; }
      const woord = [...namen[i % namen.length]];
      for (let k = woord.length; k >= 0; k--) { if (!mag()) return; vbNaam.textContent = woord.slice(0, k).join(''); await wacht(26); }
      await wacht(380);
      i++;
      const nieuw = [...namen[i % namen.length]];
      for (let k = 1; k <= nieuw.length; k++) { if (!mag()) return; vbNaam.textContent = nieuw.slice(0, k).join(''); await wacht(65 + Math.random() * 55); }
      await wacht(2600);
    }
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(([x]) => { inBeeld = x.isIntersecting; }).observe(veld);
  stil.addEventListener?.('change', voorbeeld);

  /* ---------- de schakelaar ---------- */
  const radios = $$('input[name="voor"]');
  function zetVoor(waarde) {
    const r = radios.find(x => x.value === waarde);
    if (r) { r.checked = true; naVoor(r); }
  }
  function naVoor(r) {
    S.voor = r.value;
    baan.style.setProperty('--i', radios.indexOf(r));
    baan.classList.add('gekozen');
    vraagLabel.innerHTML = wie().vraag;
    weetRest.textContent = wie().weet;
    telStatus(true);
    vulStreep();
    if (inp.value && !S.geur && data) { treffers = zoek(inp.value, maxTreffers()); if (document.activeElement === inp) toonLijst(); }
    voorbeeld();
  }
  radios.forEach(r => r.addEventListener('change', () => naVoor(r)));

  /* ---------- statusregel met echte getallen ---------- */
  function telStatus(vers) {
    if (!data || !data.aanbod) return;
    const g = GESLACHT[S.voor];
    const groep = g ? data.parfums.filter(p => p.geslacht === g) : data.parfums;
    const koop = groep.filter(p => data.aanbod[p.id]).length;
    const soort = g === 'heren' ? 'herenparfums' : g === 'dames' ? 'damesparfums' : 'parfums';
    const b1 = document.createElement('b'), b2 = document.createElement('b');
    b1.textContent = groep.length; b2.textContent = koop;
    statusTekst.replaceChildren(b1, ` ${soort}, waarvan `, b2, ` nu te koop bij ${data.winkel}`);
    if (vers && !stil.matches) { statusTekst.classList.remove('vers'); void statusTekst.offsetWidth; statusTekst.classList.add('vers'); }
  }

  function vulStreep() {
    streep[0].classList.toggle('af', !!S.voor);
    streep[1].classList.toggle('af', !!S.geur);
  }

  /* ---------- naar de volgende stap, in hetzelfde blad ---------- */
  let startHoogte = 0;
  function naar(naam) {
    const doel = stappen[naam];
    // Het blad houdt zijn maat, zodat het niet verspringt; de knop staat onderaan.
    if (blad.dataset.modus === 'start') startHoogte = blad.offsetHeight;
    blad.style.minHeight = naam === 'start' || !startHoogte ? '' : startHoogte + 'px';
    Object.values(stappen).forEach(s => { s.hidden = s !== doel; });
    blad.dataset.modus = naam;
    if (naam === 'smaak') vulSmaak();
    if (naam === 'karakter') vulKarakter();
    voorbeeld();
    doel.classList.remove('zb-in'); void doel.offsetWidth; doel.classList.add('zb-in');
    (naam === 'start' ? $('#vak-kop') : $('h2', doel)).focus({ preventScroll: true });
    const kop = document.querySelector('.kop')?.offsetHeight || 0;
    const top = blad.getBoundingClientRect().top;
    if (top < kop) window.scrollBy({ top: top - kop - 8, behavior: stil.matches ? 'auto' : 'smooth' });
  }

  stappen.start.addEventListener('submit', async e => {
    e.preventDefault();
    open(false);
    if (!S.geur) {
      const q = inp.value.trim();
      if (!q) {
        melding.textContent = 'Typ eerst een naam. Weet je het niet, kies dan de regel hieronder.';
        inp.focus();
        return;
      }
      await laad();
      if (data) {
        const beste = zoek(q, 1)[0];
        if (!beste) { melding.textContent = 'Die naam vinden we niet. Probeer het merk, of ga verder zonder naam.'; inp.focus(); return; }
        kies(beste);
      } else {
        S.geur = { id: null, naam: q, merk: '' };
      }
    }
    S.familie = null; S.vorige = 'start';
    naar('karakter');
  });

  $('.zb-weetniet').addEventListener('click', () => {
    leeg();
    naar('smaak');
  });

  /* vraag 2b: smaak */
  const smaakZin = $('[data-zin-basis]', stappen.smaak), smaakNieuw = $('.nieuw', stappen.smaak);
  function vulSmaak() {
    $('h2', stappen.smaak).textContent = wie().smaak;
    smaakZin.textContent = wie().voor;
    zinErbij(smaakNieuw, S.familie ? ' ' + wie().houdt(FAMILIE[S.familie].iets) : '', false);
  }
  $$('input[name="familie"]', stappen.smaak).forEach(r => r.addEventListener('change', () => {
    S.familie = r.value;
    zinErbij(smaakNieuw, (wie().voor ? ' ' : '') + wie().houdt(FAMILIE[r.value].iets), true);
  }));
  stappen.smaak.addEventListener('submit', e => { e.preventDefault(); S.vorige = 'smaak'; naar('karakter'); });

  /* vraag 3: karakter */
  const kar = stappen.karakter;
  const karZin = $('[data-zin-basis]', kar), karNieuw = $('.nieuw', kar), noten = $('[data-noten]', kar);
  const pack = $('.zb-pack', kar), packImg = $('img', pack), staal = $('.zb-staal-rond', kar), gekozen = $('.zb-gekozen', kar);
  const hulp = $('#zb-karakter-hulp'), woorden = $$('input[name="karakter"]', kar);
  packImg.addEventListener('error', () => pack.classList.add('geen-foto'));

  const lijstje = woorden => woorden.length < 2 ? woorden.join('') : woorden.slice(0, -1).join(', ') + ' en ' + woorden[woorden.length - 1];
  const hoofd = s => s.charAt(0).toUpperCase() + s.slice(1);

  function vulKarakter() {
    const w = wie();
    $('h2', kar).textContent = w.omschrijf;
    const delen = [];
    if (w.voor) delen.push(w.voor);
    if (S.geur) delen.push(w.draagt(S.geur.naam));
    else if (S.familie) delen.push(w.houdt(FAMILIE[S.familie].iets));
    karZin.textContent = delen.join(' ') || 'Je weet nog niet wat diegene draagt, en dat geeft niet.';

    pack.hidden = staal.hidden = true;
    gekozen.classList.remove('zonder-beeld');
    if (S.geur) {
      const p = S.geur, foto = data && data.aanbod && data.aanbod[p.id] ? data.aanbod[p.id].foto : null;
      pack.hidden = false;
      pack.classList.toggle('geen-foto', !foto);
      if (foto) { if (packImg.getAttribute('src') !== foto) packImg.src = foto; } else packImg.removeAttribute('src');
      const n = [...new Set([...(p.noten_top || []), ...(p.noten_hart || []), ...(p.noten_basis || [])].map(x => x.toLowerCase()))].slice(0, 4);
      const soort = SOORT[p.concentratie];
      noten.textContent = [p.merk && (p.merk + (soort ? ', ' + soort : '') + '.'), n.length ? hoofd(lijstje(n)) + '.' : ''].filter(Boolean).join(' ');
    } else if (S.familie) {
      staal.hidden = false;
      staal.className = 'zb-staal zb-staal-rond zb-k-' + FAMILIE[S.familie].kleur;
      noten.textContent = FAMILIE[S.familie].noten;
    } else {
      gekozen.classList.add('zonder-beeld');
      noten.textContent = '';
    }
    karakterBij(false);
  }

  function karakterBij(vers) {
    const vol = S.karakter.length >= 3;
    woorden.forEach(x => { x.disabled = vol && !x.checked; });
    hulp.textContent = vol ? 'Dat zijn er drie. Haal er een weg om te wisselen.' : 'Kies er hooguit drie.';
    $('[data-streep3]', kar).classList.toggle('af', S.karakter.length > 0);
    zinErbij(karNieuw, S.karakter.length ? ' ' + hoofd(lijstje(S.karakter)) + '.' : '', vers);
  }
  woorden.forEach(c => c.addEventListener('change', () => {
    if (c.checked) S.karakter.push(c.value); else S.karakter = S.karakter.filter(x => x !== c.value);
    karakterBij(true);
  }));

  function zinErbij(el, tekst, vers) {
    el.textContent = tekst;
    if (vers) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  }

  $$('[data-terug]').forEach(k => k.addEventListener('click', () => {
    naar(k.dataset.terug === 'vorige' ? S.vorige : 'start');
  }));

  /* ---------- begin ---------- */
  let breedte = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== breedte) { breedte = innerWidth; startHoogte = 0; blad.style.minHeight = ''; } });
  voorbeeld();
  const later = window.requestIdleCallback || (f => setTimeout(f, 1200));
  later(() => laad(), { timeout: 3000 });
})();
