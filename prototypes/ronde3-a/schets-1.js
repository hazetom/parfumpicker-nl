// Schets 1: de vragenkaart. Elk antwoord wordt in de regel geschreven, de open regel schuift door.
// Regel 1 tot 3 werken op Home; de knop gaat daarna naar vraag.html (vraag 4).
(() => {
  const kaart = document.querySelector('[data-kaart]');
  if (!kaart) return;
  const $ = (s, el = kaart) => el.querySelector(s);
  const $$ = (s, el = kaart) => [...el.querySelectorAll(s)];
  const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const grof = () => matchMedia('(pointer: coarse)').matches;

  const regels = $$('.regel').slice(0, 3);
  const regel = n => regels[n - 1];
  const invoer = $('#k-draagt');
  const lijst = $('#k-zoeklijst');
  const nog = $('[data-nog]');
  const belofte = $('[data-belofte]');
  const status = $('[data-status]');
  const statusBegin = status.textContent;
  const beloofd = belofte.textContent;

  const staat = { voor: null, draagt: null, karakter: [] };

  const woorden = {
    diegene: { draagt: 'Wat draagt diegene nu', omschrijf: 'Hoe zou je diegene omschrijven? Kies er hooguit drie.' },
    haar: { draagt: 'Wat draagt zij nu', omschrijf: 'Hoe zou je haar omschrijven? Kies er hooguit drie.' },
    hem: { draagt: 'Wat draagt hij nu', omschrijf: 'Hoe zou je hem omschrijven? Kies er hooguit drie.' },
    mezelf: { draagt: 'Wat draag je nu', omschrijf: 'Hoe zou je jezelf omschrijven? Kies er hooguit drie.' },
  };
  const voorbeelden = {
    hem: [['Dior Homme Intense', 'Dior'], ['Sauvage', 'Dior'], ['Bleu de Chanel', 'Chanel']],
    haar: [['La Vie Est Belle', 'Lancôme'], ["J'adore Eau de Parfum", 'Dior'], ['Black Opium', 'Yves Saint Laurent']],
    mezelf: [['Dior Homme Intense', 'Dior'], ['La Vie Est Belle', 'Lancôme'], ['Bleu de Chanel', 'Chanel']],
  };
  const richtingen = {
    fris: ['iets fris', 'frisse'], bloemig: ['iets bloemigs', 'bloemige'],
    warm: ['iets warms', 'warme'], hout: ['iets houtigs', 'houtachtige'],
  };
  const aantal = ['Zes korte vragen.', 'Nog vijf vragen.', 'Nog vier vragen.', 'Nog drie vragen.'];

  // ---------- schrijven en openen ----------
  const schrijf = (r, tekst) => {
    const a = $('.regel-antwoord', r);
    if (a.textContent === tekst) return;
    a.textContent = tekst;
    r.classList.toggle('heeft-antwoord', !!tekst);
    a.classList.remove('schrijft'); void a.offsetWidth; if (tekst) a.classList.add('schrijft');
  };
  const isAf = n => n === 1 ? !!staat.voor : n === 2 ? !!staat.draagt : staat.karakter.length > 0;
  const volgende = () => !staat.voor ? 1 : !staat.draagt ? 2 : 3;

  const open = (n, { focus = false } = {}) => {
    regels.forEach((r, i) => {
      const nr = i + 1, aan = nr === n;
      r.dataset.staat = aan ? 'open' : isAf(nr) ? 'af' : 'wacht';
      const p = $('.regel-paneel', r); if (p) p.hidden = !aan;
      const w = $('.regel-wijzig', r); if (w) w.hidden = aan || !isAf(nr);
    });
    // regel 2: invulveld alleen als hij open staat
    const twee = regel(2), aan2 = n === 2;
    invoer.hidden = !aan2;
    $('.regel-antwoord', twee).hidden = aan2;
    if (aan2) invoer.value = staat.draagt?.naam || '';
    sluitLijst();
    werkVoetBij();
    if (!focus) return;
    const r = regel(n);
    const eerste = n === 2 ? invoer : $('.regel-paneel button:not([aria-disabled="true"])', r);
    // op een telefoon geen toetsenbord opdringen: focus op de regel zelf
    ((grof() && n === 2) ? r : eerste || r).focus({ preventScroll: true });
    const b = r.getBoundingClientRect();
    if (b.bottom > innerHeight - 16 || b.top < 70) r.scrollIntoView({ block: 'nearest', behavior: stil() ? 'auto' : 'smooth' });
  };

  const werkVoetBij = () => {
    const af = (staat.voor ? 1 : 0) + (staat.draagt ? 1 : 0) + (staat.karakter.length ? 1 : 0);
    nog.textContent = aantal[af];
    belofte.textContent = beloofd;
    if (!staat.draagt) status.textContent = statusBegin;
    else if (staat.draagt.naam) status.textContent = `We zoeken geuren die op ${staat.draagt.naam} lijken.`;
    else status.textContent = `We zoeken in de ${richtingen[staat.draagt.richting][1]} geuren.`;
  };

  const zetWoorden = () => {
    const w = woorden[staat.voor] || woorden.diegene;
    $$('[data-vn]').forEach(el => { el.textContent = w[el.dataset.vn]; });
    const doos = $('[data-voorbeelden]');
    doos.replaceChildren(...(voorbeelden[staat.voor] || voorbeelden.hem).map(([naam, merk]) => {
      const k = document.createElement('button');
      k.type = 'button'; k.className = 'knopje knopje-naam'; k.textContent = naam;
      k.dataset.naam = naam; k.dataset.merk = merk;
      k.setAttribute('aria-label', `${naam} van ${merk}`);
      return k;
    }));
  };

  const wijs = n => {
    open(n, { focus: true });
    const r = regel(n);
    r.classList.remove('wijs'); void r.offsetWidth; r.classList.add('wijs');
    setTimeout(() => r.classList.remove('wijs'), 1400);
    nog.textContent = n === 1 ? 'Begin bij regel 1.' : 'Eerst regel 2.';
    belofte.textContent = n === 1 ? 'Voor wie zoek je een parfum?' : 'Typ een naam, of kies een richting als je het niet weet.';
  };

  // ---------- regel 1: voor wie ----------
  // Zonder JavaScript sturen de tegels het formulier naar vraag.html; hiermee blijft alles op de kaart.
  $$('.tegel').forEach(t => t.addEventListener('click', e => {
    e.preventDefault();
    staat.voor = t.value;
    schrijf(regel(1), t.dataset.schrijf);
    zetWoorden();
    open(volgende(), { focus: true });
  }));
  kaart.addEventListener('submit', e => {
    e.preventDefault();
    if (!staat.voor) return wijs(1);
    if (!staat.draagt) return wijs(2);
    location.href = 'vraag.html';
  });

  // ---------- regel 2: wat draagt diegene nu ----------
  const kiesDraagt = d => {
    staat.draagt = d;
    schrijf(regel(2), d.naam || `weet ik niet, ${richtingen[d.richting][0]}`);
    open(3, { focus: true });
  };
  regel(2).addEventListener('click', e => {
    const k = e.target.closest('.knopje'); if (!k) return;
    if (k.dataset.naam) kiesDraagt({ naam: k.dataset.naam, merk: k.dataset.merk });
    else if (k.dataset.richting) kiesDraagt({ richting: k.dataset.richting });
  });

  // De echte lijst van 752 parfums, pas geladen als iemand begint te typen.
  let parfums = null, laden = null;
  const plat = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const maak = (naam, merk, geslacht) => { const zoek = plat(`${naam} ${merk}`); return { naam, merk, geslacht, zoek, woorden: zoek.split(/[^a-z0-9]+/).filter(Boolean) }; };
  const haalParfums = () => laden ||= fetch('../../data/parfums.jsonl')
    .then(r => r.ok ? r.text() : Promise.reject())
    .then(t => { parfums = t.trim().split('\n').map(l => { const p = JSON.parse(l); return maak(p.naam, p.merk, p.geslacht); }); })
    .catch(() => { parfums = Object.values(voorbeelden).flat().map(([naam, merk]) => maak(naam, merk)); });

  let treffers = [], actief = -1;
  const sluitLijst = () => { lijst.hidden = true; invoer.setAttribute('aria-expanded', 'false'); invoer.removeAttribute('aria-activedescendant'); actief = -1; };
  const toonLijst = () => {
    const q = plat(invoer.value.trim());
    if (q.length < 2 || !parfums) return sluitLijst();
    const delen = q.split(/\s+/);
    const geslacht = staat.voor === 'hem' ? 'heren' : staat.voor === 'haar' ? 'dames' : null;
    const plek = p => { const i = plat(p.naam).indexOf(delen[0]); return i < 0 ? 99 : i; };
    // eerst op woordbegin ("homme int" vindt Homme Intense, niet Saint Laurent); anders los in de naam
    const begin = parfums.filter(p => delen.every(d => p.woorden.some(w => w.startsWith(d))));
    treffers = (begin.length ? begin : parfums.filter(p => delen.every(d => p.zoek.includes(d))))
      .sort((a, b) => (b.geslacht === geslacht) - (a.geslacht === geslacht) || plek(a) - plek(b) || a.naam.length - b.naam.length)
      .slice(0, 6);
    actief = -1;
    lijst.replaceChildren(...(treffers.length ? treffers.map((p, i) => {
      const li = document.createElement('li');
      li.id = `k-optie-${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      li.innerHTML = '<b></b><span></span>';
      li.firstChild.textContent = p.naam; li.lastChild.textContent = p.merk;
      li.addEventListener('mousedown', e => e.preventDefault());
      li.addEventListener('click', () => kiesDraagt({ naam: p.naam, merk: p.merk }));
      return li;
    }) : [Object.assign(document.createElement('li'), { className: 'zoek-leeg', textContent: 'Die kennen we niet. Kies hieronder een richting.' })]));
    lijst.hidden = false;
    invoer.setAttribute('aria-expanded', 'true');
  };
  const zetActief = i => {
    const opties = $$('[role="option"]', lijst);
    if (!opties.length) return;
    actief = (i + opties.length) % opties.length;
    opties.forEach((o, j) => o.setAttribute('aria-selected', String(j === actief)));
    invoer.setAttribute('aria-activedescendant', opties[actief].id);
    opties[actief].scrollIntoView({ block: 'nearest' });
  };
  invoer.addEventListener('focus', haalParfums);
  invoer.addEventListener('input', () => { haalParfums().then(toonLijst); });
  invoer.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (lijst.hidden) toonLijst(); zetActief(actief + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); zetActief(actief - 1); }
    else if (e.key === 'Escape') { sluitLijst(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const p = treffers[actief >= 0 ? actief : 0];
      if (!lijst.hidden && p) kiesDraagt({ naam: p.naam, merk: p.merk });
    }
  });
  invoer.addEventListener('blur', () => setTimeout(sluitLijst, 120));

  // ---------- regel 3: karakter, hooguit drie ----------
  const karakterKnopjes = $$('[data-karakter] .knopje');
  const zin = w => w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} en ${w.at(-1)}`;
  karakterKnopjes.forEach(k => k.addEventListener('click', () => {
    if (k.getAttribute('aria-disabled') === 'true') return;
    const woord = k.textContent.trim();
    const aan = k.getAttribute('aria-pressed') !== 'true';
    k.setAttribute('aria-pressed', String(aan));
    staat.karakter = aan ? [...staat.karakter, woord] : staat.karakter.filter(x => x !== woord);
    const vol = staat.karakter.length >= 3;
    karakterKnopjes.forEach(x => { if (x.getAttribute('aria-pressed') !== 'true') x.setAttribute('aria-disabled', String(vol)); });
    schrijf(regel(3), zin(staat.karakter));
    werkVoetBij();
  }));

  // ---------- wijzigen ----------
  regels.forEach((r, i) => {
    const w = $('.regel-wijzig', r);
    if (w) w.addEventListener('click', () => open(i + 1, { focus: true }));
  });

  zetWoorden();
  open(1);
})();
