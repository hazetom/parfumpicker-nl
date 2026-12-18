// Schets 4: glazen app op de foto.
// De eerste drie vragen werken in het paneel zelf. "Jouw zoektocht" rekent mee met de echte engine:
// ParfumEngine.explain(PP_BRONNEN, antwoorden). Getoond worden alleen trechter.teKoop (het getal)
// en de verhouding van de vier geurkleuren (het flesje). Zonder criteria staat alles gelijk en is de
// volgorde in top alleen het alfabet; dan tonen we de kleuren van alles wat direct te koop is.
(() => {
  const app = document.querySelector('.s4-app');
  if (!app) return;
  const $ = (s, el = app) => el.querySelector(s);
  const $$ = (s, el = app) => [...el.querySelectorAll(s)];
  const veld = k => app.querySelector(`[data-s4="${k}"]`);
  const stilMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const stil = () => stilMQ.matches;

  const BASIS = '../../';
  const KARAKTER = ['zelfverzekerd', 'elegant', 'fris', 'warm', 'modern', 'gedurfd', 'verfijnd', 'speels', 'klassiek', 'mysterieus', 'sportief', 'stoer'];
  const FAMILIES = ['Houtachtig', 'Amber', 'Bloemig', 'Fris']; // van onder naar boven in het flesje
  const FAM_VAR = { Houtachtig: '--s-hout', Amber: '--s-amber', Bloemig: '--s-bloemig', Fris: '--s-fris' };
  const FAM_WOORD = { Fris: 'fris', Bloemig: 'bloemig', Amber: 'warm', Houtachtig: 'houtachtig' };
  const RICHTING_ZIN = { fris: 'Iets frisses.', bloemig: 'Iets bloemigs.', warm: 'Iets warms.', houtig: 'Iets houtachtigs.' };
  const KOP_1 = 'Voor <em>wie</em> zoek je een parfum?';
  const HINT_1 = 'Vertel in zes korte vragen wat je van diegene weet. Wij zeggen welk parfum we zouden nemen, en waarom.';
  const ZIN_LEEG = 'Kies voor wie het is, dan kijken we mee.';
  const VOOR = {
    haar: {
      voorWie: 'dames', cadeau: true, zin: 'Voor haar.', draagt: 'Zij draagt', weetNiet: 'Je weet niet wat zij draagt.',
      v2: 'Draagt zij nu al een parfum <em>dat je kent?</em>', v3: 'Hoe zou je haar <em>omschrijven?</em>', v3tekst: 'Hoe zou je haar omschrijven?',
      voorbeeld: 'Bijvoorbeeld Coco Mademoiselle', snel: ['chanel-coco-mademoiselle-edp', 'lancome-la-vie-est-belle', 'ysl-libre-edp']
    },
    hem: {
      voorWie: 'heren', cadeau: true, zin: 'Voor hem.', draagt: 'Hij draagt', weetNiet: 'Je weet niet wat hij draagt.',
      v2: 'Draagt hij nu al een parfum <em>dat je kent?</em>', v3: 'Hoe zou je hem <em>omschrijven?</em>', v3tekst: 'Hoe zou je hem omschrijven?',
      voorbeeld: 'Bijvoorbeeld Dior Homme Intense', snel: ['dior-homme-intense', 'dior-sauvage-edt', 'hermes-terre-dhermes']
    },
    zelf: {
      voorWie: 'alle', cadeau: false, zin: 'Voor jezelf.', draagt: 'Je draagt', weetNiet: 'Je hebt nog geen vaste geur.',
      v2: 'Draag je nu al een parfum <em>dat je fijn vindt?</em>', v3: 'Hoe zou je <em>jezelf</em> omschrijven?', v3tekst: 'Hoe zou je jezelf omschrijven?',
      voorbeeld: 'Bijvoorbeeld Dior Homme Intense', snel: ['dior-homme-intense', 'dior-sauvage-edt', 'lancome-la-vie-est-belle']
    }
  };
  // Namen voor de snelle keuzes, zolang de lijst nog laadt. Daarna komen ze uit de data.
  const SNEL_NAAM = {
    'dior-homme-intense': 'Dior Homme Intense', 'dior-sauvage-edt': 'Sauvage', 'hermes-terre-dhermes': "Terre d'Hermès",
    'chanel-coco-mademoiselle-edp': 'Coco Mademoiselle', 'lancome-la-vie-est-belle': 'La Vie Est Belle', 'ysl-libre-edp': 'Libre'
  };

  const st = { stap: 1, voor: null, geuren: [], weetNiet: false, richting: null, karakter: [], karakterWeetNiet: false };

  const lijstje = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];
  const hoofdletter = s => s.charAt(0).toUpperCase() + s.slice(1);
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/['’‘`´\-._]/g, ' ').replace(/\s+/g, ' ').trim();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- de echte rekenmachine, geladen na de eerste weergave ----------
  let laden = null, perId = {}, lijst = [];
  const laadScript = src => new Promise((ok, fout) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = ok; s.onerror = fout;
    document.head.appendChild(s);
  });
  function motor() {
    if (!laden) {
      laden = Promise.all([
        window.PP_BRONNEN ? 1 : laadScript(BASIS + 'dist/assets/data/bronnen.js'),
        window.ParfumEngine ? 1 : laadScript(BASIS + 'src/assets/js/engine.js')
      ]).then(() => {
        perId = {};
        lijst = window.PP_BRONNEN.parfums.map(p => {
          perId[p.id] = p;
          const sleutel = norm(p.merk + ' ' + p.naam);
          return { p, sleutel, naam: norm(p.naam), woorden: sleutel.split(' ') };
        });
        veld('zoekstatus').textContent = '';
        $('.s4-zoekveld').disabled = st.geuren.length >= 2;
        return true;
      }).catch(() => {
        veld('zoekstatus').textContent = 'De lijst met parfums laadt niet. Probeer het zo nog eens.';
        return false;
      });
    }
    return laden;
  }
  const klaar = () => !!(window.ParfumEngine && window.PP_BRONNEN && lijst.length);

  function antwoorden() {
    const v = VOOR[st.voor];
    return {
      voorWie: v ? v.voorWie : 'alle',
      cadeau: v ? v.cadeau : false,
      bekendeGeurIds: st.geuren.map(g => g.id),
      richting: st.weetNiet ? st.richting : null,
      karakter: st.karakter.slice(0, 3)
    };
  }

  function reken() {
    if (!klaar()) return null;
    const uit = window.ParfumEngine.explain(window.PP_BRONNEN, antwoorden(), { leden: true });
    const ids = uit.maximum === 0 ? uit.trechterLeden.teKoop : uit.top.map(t => t.id);
    const tel = { Houtachtig: 0, Amber: 0, Bloemig: 0, Fris: 0 };
    ids.forEach(id => { const f = perId[id] && perId[id].familie_hoofd; if (f in tel) tel[f]++; });
    return { teKoop: uit.trechter.teKoop, tel, n: ids.length };
  }

  // ---------- het levende deel ----------
  function zinDelen() {
    const v = VOOR[st.voor];
    if (!v) return [];
    const d = [v.zin];
    if (st.geuren.length) d.push(`${v.draagt} ${lijstje(st.geuren.map(g => g.naam))}.`);
    else if (st.weetNiet) { d.push(v.weetNiet); if (st.richting) d.push(RICHTING_ZIN[st.richting]); }
    if (st.karakter.length) d.push(hoofdletter(lijstje(KARAKTER.filter(k => st.karakter.includes(k)))) + '.');
    return d;
  }

  let vorigeDelen = [];
  function zetZin(delen) {
    const el = veld('zin');
    if (!delen.length) {
      el.innerHTML = `<span class="s4-zin-leeg">${ZIN_LEEG}</span>`;
      vorigeDelen = [];
      return;
    }
    let i = 0;
    while (i < delen.length && i < vorigeDelen.length && delen[i] === vorigeDelen[i]) i++;
    if (i >= delen.length) i = delen.length - 1; // niets nieuws: het laatste deel blijft gemarkeerd
    el.textContent = '';
    delen.forEach((tekst, k) => {
      const s = document.createElement('span');
      s.textContent = (k ? ' ' : '') + tekst;
      if (k >= i) s.className = 's4-nieuw';
      el.append(s);
    });
    vorigeDelen = delen;
  }

  function mixZin(tel, n) {
    if (!n) return 'Nog niets gevonden. Probeer iets anders.';
    const rij = Object.entries(tel).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);
    const [f1, c1] = rij[0];
    if (c1 / n >= .95) return `Helemaal ${FAM_WOORD[f1]}.`;
    if (c1 / n >= .5) {
      const rest = rij.slice(1).filter(([, c]) => c / n >= .1).map(([f]) => FAM_WOORD[f]);
      return `Vooral ${FAM_WOORD[f1]}${rest.length ? ', met wat ' + lijstje(rest) : ''}.`;
    }
    return `Van alles wat: ${lijstje(rij.filter(([, c]) => c / n >= .05).map(([f]) => FAM_WOORD[f]))}.`;
  }

  function zetFles(tel, n) {
    let som = 0;
    FAMILIES.forEach(f => {
      som += n ? tel[f] / n : 0;
      app.style.setProperty(FAM_VAR[f], Math.min(1, som).toFixed(3));
    });
  }

  let getalNu = Number(veld('getal').textContent) || 0, getalRaf = 0;
  function zetGetal(doel, direct) {
    const el = veld('getal');
    cancelAnimationFrame(getalRaf);
    if (direct || stil() || doel === getalNu) { getalNu = doel; el.textContent = doel; return; }
    const van = getalNu, t0 = performance.now();
    const duur = Math.min(1500, 600 + Math.abs(doel - van) * 6);
    const stap = t => {
      const p = Math.min(1, (t - t0) / duur);
      getalNu = Math.round(van + (doel - van) * (1 - Math.pow(1 - p, 3)));
      el.textContent = getalNu;
      if (p < 1) getalRaf = requestAnimationFrame(stap);
    };
    getalRaf = requestAnimationFrame(stap);
  }

  let pufTimer = 0;
  function toonLeven({ direct = false, zwijg = false } = {}) {
    const delen = zinDelen();
    zetZin(delen);
    const r = reken();
    if (!r) { if (!klaar()) motor().then(ok => ok && toonLeven({ direct, zwijg })); return; }
    if (direct) app.classList.add('s4-direct');
    zetGetal(r.teKoop, direct);
    zetFles(r.tel, r.n);
    const mix = mixZin(r.tel, r.n);
    veld('mix').textContent = mix;
    if (direct) requestAnimationFrame(() => requestAnimationFrame(() => app.classList.remove('s4-direct')));
    if (!direct && !zwijg) {
      app.classList.remove('s4-puf'); void app.offsetWidth; app.classList.add('s4-puf', 's4-bezig');
      veld('livetekst').textContent = 'rekent…';
      clearTimeout(pufTimer);
      pufTimer = setTimeout(() => {
        app.classList.remove('s4-puf', 's4-bezig');
        veld('livetekst').textContent = 'rekent mee';
      }, 1300);
    }
    if (!zwijg) veld('meld').textContent = `${delen.join(' ')} ${mix} ${r.teKoop} parfums direct te koop.`.trim();
  }

  // ---------- vragen en stappen ----------
  const kop = $('#vak-kop');
  function gaNaar(stap, { direct = false, terug = false } = {}) {
    st.stap = stap;
    app.dataset.stap = String(stap);
    $$('[data-stap-blok]').forEach(b => { b.hidden = Number(b.dataset.stapBlok) !== stap; });
    const v = VOOR[st.voor] || VOOR.hem;
    if (stap === 1) { kop.innerHTML = KOP_1; veld('hint').textContent = HINT_1; }
    if (stap === 2) {
      kop.innerHTML = v.v2;
      veld('hint').textContent = 'Zoek op naam of merk. Dan zoeken wij geuren die erop lijken.';
      tekenGekozen(); tekenSnel(); tekenWeetNiet();
    }
    if (stap === 3) {
      kop.innerHTML = v.v3;
      veld('hint').textContent = 'Kies er hooguit drie.';
      veld('karakterlegend').textContent = v.v3tekst + ' Kies er hooguit drie.';
      tekenKarakter();
    }
    veld('nummer').textContent = stap;
    const doel = stap === 1 ? 0 : stap / 6;
    if (direct || stil() || stap === 1) app.style.setProperty('--voortgang', doel);
    else { app.style.setProperty('--voortgang', (stap - 1) / 6); requestAnimationFrame(() => requestAnimationFrame(() => app.style.setProperty('--voortgang', doel))); }
    zetVerder();
    const vraag = $('.s4-vraag');
    vraag.classList.remove('s4-in', 's4-terugin');
    if (!direct) {
      void vraag.offsetWidth;
      vraag.classList.add('s4-in');
      if (terug) vraag.classList.add('s4-terugin');
      kop.focus({ preventScroll: true });
      const kopH = document.querySelector('.kop')?.offsetHeight || 0;
      const boven = app.getBoundingClientRect().top;
      if (boven < kopH) window.scrollBy({ top: boven - kopH - 12, behavior: stil() ? 'auto' : 'smooth' });
    }
  }

  function zetVerder() {
    const ok = st.stap === 2 ? (st.geuren.length > 0 || st.weetNiet)
      : st.stap === 3 ? (st.karakter.length > 0 || st.karakterWeetNiet) : false;
    veld('verder').setAttribute('aria-disabled', String(!ok));
  }

  function reset() {
    Object.assign(st, { voor: null, geuren: [], weetNiet: false, richting: null, karakter: [], karakterWeetNiet: false });
    $$('.s4-tegel').forEach(t => t.setAttribute('aria-pressed', 'false'));
    $$('.s4-druppel-knop').forEach(b => b.setAttribute('aria-pressed', 'false'));
    zoekveld.value = ''; sluitLijst();
  }

  // Vraag 1
  let doorTimer = 0;
  $$('.s4-tegel').forEach(tegel => tegel.addEventListener('click', () => {
    const voor = tegel.dataset.voor;
    if (st.voor !== voor) {
      Object.assign(st, { voor, geuren: [], weetNiet: false, richting: null, karakter: [], karakterWeetNiet: false });
      $$('.s4-druppel-knop').forEach(b => b.setAttribute('aria-pressed', 'false'));
    }
    $$('.s4-tegel').forEach(t => t.setAttribute('aria-pressed', String(t === tegel)));
    toonLeven();
    clearTimeout(doorTimer);
    doorTimer = setTimeout(() => gaNaar(2), stil() ? 200 : 700);
  }));

  // Vraag 2: zoeken in de echte lijst
  const zoekveld = $('.s4-zoekveld');
  const keuzelijst = $('.s4-lijst');
  let treffers = [], actief = -1;

  function zoek(q) {
    const n = norm(q);
    if (n.length < 2 || !lijst.length) return [];
    const woorden = n.split(' ');
    const geslacht = VOOR[st.voor] ? VOOR[st.voor].voorWie : 'alle';
    // Elk woord van de zoekvraag moet het begin zijn van een woord in merk of naam.
    return lijst
      .filter(x => woorden.every(w => x.woorden.some(t => t.startsWith(w))) && !st.geuren.some(g => g.id === x.p.id))
      .map(x => {
        const r = x.naam.startsWith(n) ? 0 : (' ' + x.naam).includes(' ' + n) || x.sleutel.startsWith(n) ? 1
          : (' ' + x.sleutel).includes(' ' + n) ? 2 : 3;
        const past = geslacht === 'alle' || x.p.geslacht === geslacht || x.p.geslacht === 'unisex';
        return { x, r: r + (past ? 0 : 4) };
      })
      .sort((a, b) => a.r - b.r || a.x.p.naam.length - b.x.p.naam.length || a.x.sleutel.localeCompare(b.x.sleutel))
      .slice(0, 6).map(o => o.x.p);
  }
  const subregel = p => [p.merk, p.concentratie].filter(Boolean).join(', ');

  function tekenLijst() {
    if (!treffers.length) { sluitLijst(); return; }
    keuzelijst.innerHTML = treffers.map((p, i) =>
      `<li class="s4-optie" role="option" id="s4-optie-${i}" data-id="${esc(p.id)}" aria-selected="${i === actief}"><b>${esc(p.naam)}</b><small>${esc(subregel(p))}</small></li>`
    ).join('');
    keuzelijst.hidden = false;
    zoekveld.setAttribute('aria-expanded', 'true');
    if (actief > -1) zoekveld.setAttribute('aria-activedescendant', `s4-optie-${actief}`);
    else zoekveld.removeAttribute('aria-activedescendant');
  }
  function sluitLijst() {
    keuzelijst.hidden = true; keuzelijst.innerHTML = ''; treffers = []; actief = -1;
    zoekveld.setAttribute('aria-expanded', 'false'); zoekveld.removeAttribute('aria-activedescendant');
  }

  zoekveld.addEventListener('input', () => {
    if (!klaar()) {
      veld('zoekstatus').textContent = 'Even geduld, de lijst laadt.';
      motor().then(ok => { if (ok && zoekveld.value) zoekveld.dispatchEvent(new Event('input')); });
      return;
    }
    treffers = zoek(zoekveld.value); actief = treffers.length ? 0 : -1;
    const q = norm(zoekveld.value);
    veld('zoekstatus').textContent = q.length >= 2 && !treffers.length ? 'Die kennen we niet. Probeer een andere schrijfwijze, of kies Weet ik niet.' : '';
    tekenLijst();
  });
  zoekveld.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!treffers.length) return;
      e.preventDefault();
      actief = (actief + (e.key === 'ArrowDown' ? 1 : treffers.length - 1)) % treffers.length;
      tekenLijst();
    } else if (e.key === 'Enter') {
      if (actief > -1 && treffers[actief]) { e.preventDefault(); kiesGeur(treffers[actief].id, true); }
    } else if (e.key === 'Escape') { sluitLijst(); }
  });
  zoekveld.addEventListener('blur', () => setTimeout(() => { if (!app.contains(document.activeElement) || document.activeElement !== zoekveld) sluitLijst(); }, 150));
  keuzelijst.addEventListener('mousedown', e => e.preventDefault());
  keuzelijst.addEventListener('click', e => { const li = e.target.closest('.s4-optie'); if (li) kiesGeur(li.dataset.id, true); });

  function kiesGeur(id, focusVeld) {
    const p = perId[id];
    if (!p || st.geuren.length >= 2 || st.geuren.some(g => g.id === id)) return;
    st.geuren.push({ id, naam: p.naam, merk: p.merk, concentratie: p.concentratie });
    st.weetNiet = false; st.richting = null;
    $$('.s4-druppel-knop').forEach(b => b.setAttribute('aria-pressed', 'false'));
    zoekveld.value = ''; sluitLijst(); veld('zoekstatus').textContent = '';
    tekenGekozen(); tekenSnel(); tekenWeetNiet(); zetVerder();
    toonLeven();
    if (focusVeld && !zoekveld.disabled) zoekveld.focus();
  }

  function tekenGekozen() {
    const ul = veld('gekozen');
    ul.innerHTML = st.geuren.map(g =>
      `<li><span class="s4-gekozen-teken" aria-hidden="true"><svg><use href="#s4-vink"/></svg></span>` +
      `<span class="s4-gekozen-tekst"><b>${esc(g.naam)}</b><small>${esc(subregel(g))}</small></span>` +
      `<button class="s4-weg" type="button" data-weg="${esc(g.id)}" aria-label="Haal ${esc(g.naam)} weg"><svg aria-hidden="true"><use href="#s4-kruis"/></svg></button></li>`
    ).join('');
    const v = VOOR[st.voor] || VOOR.hem;
    zoekveld.disabled = st.geuren.length >= 2;
    zoekveld.placeholder = st.geuren.length >= 2 ? 'Hooguit twee, haal er een weg om te wisselen'
      : st.geuren.length ? 'Nog een? Hooguit twee' : v.voorbeeld;
  }
  veld('gekozen').addEventListener('click', e => {
    const knop = e.target.closest('[data-weg]');
    if (!knop) return;
    st.geuren = st.geuren.filter(g => g.id !== knop.dataset.weg);
    tekenGekozen(); tekenSnel(); zetVerder(); toonLeven();
    zoekveld.focus();
  });

  function tekenSnel() {
    const v = VOOR[st.voor] || VOOR.hem;
    const blok = veld('snel');
    blok.hidden = st.geuren.length > 0 || st.weetNiet;
    veld('snelrij').innerHTML = v.snel.map(id =>
      `<button class="s4-chip" type="button" data-snel="${esc(id)}">${esc((perId[id] && perId[id].naam) || SNEL_NAAM[id] || id)}</button>`
    ).join('');
  }
  veld('snel').addEventListener('click', e => {
    const knop = e.target.closest('[data-snel]');
    if (!knop) return;
    const id = knop.dataset.snel;
    if (klaar()) kiesGeur(id, true);
    else motor().then(ok => ok && kiesGeur(id, true));
  });

  function tekenWeetNiet() {
    const knop = veld('weetniet');
    knop.setAttribute('aria-pressed', String(st.weetNiet));
    veld('richting').hidden = !st.weetNiet;
    $$('.s4-druppel-knop').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.richting === st.richting)));
  }
  veld('weetniet').addEventListener('click', () => {
    st.weetNiet = !st.weetNiet;
    st.richting = null;
    if (st.weetNiet) { st.geuren = []; zoekveld.value = ''; sluitLijst(); tekenGekozen(); }
    tekenWeetNiet(); tekenSnel(); zetVerder(); toonLeven();
  });
  $$('.s4-druppel-knop').forEach(b => b.addEventListener('click', () => {
    st.richting = st.richting === b.dataset.richting ? null : b.dataset.richting;
    tekenWeetNiet(); toonLeven();
  }));

  // Vraag 3: karakter, hooguit drie
  const pillen = veld('pillen');
  pillen.innerHTML = KARAKTER.map(k =>
    `<label class="s4-k"><input type="checkbox" name="karakter" value="${k}"><span class="s4-vinkje" aria-hidden="true"><svg><use href="#s4-vink"/></svg></span>${hoofdletter(k)}</label>`
  ).join('');
  function tekenKarakter() {
    const vol = st.karakter.length >= 3;
    $$('.s4-k', pillen).forEach(l => {
      const inp = $('input', l);
      inp.checked = st.karakter.includes(inp.value);
      l.classList.toggle('s4-vol', vol && !inp.checked);
      inp.setAttribute('aria-disabled', String(vol && !inp.checked));
    });
    veld('karakterweetniet').setAttribute('aria-pressed', String(st.karakterWeetNiet));
  }
  pillen.addEventListener('change', e => {
    const inp = e.target;
    if (inp.checked && st.karakter.length >= 3) { inp.checked = false; return; }
    st.karakter = inp.checked ? [...st.karakter, inp.value] : st.karakter.filter(k => k !== inp.value);
    if (st.karakter.length) st.karakterWeetNiet = false;
    tekenKarakter(); zetVerder(); toonLeven();
  });
  veld('karakterweetniet').addEventListener('click', () => {
    st.karakterWeetNiet = !st.karakterWeetNiet;
    if (st.karakterWeetNiet) st.karakter = [];
    tekenKarakter(); zetVerder(); toonLeven();
  });

  // Bediening
  veld('terug').addEventListener('click', () => {
    if (st.stap === 2) { gaNaar(1, { terug: true }); }
    else if (st.stap === 3) { gaNaar(2, { terug: true }); }
  });
  veld('sluit').addEventListener('click', () => {
    clearTimeout(doorTimer);
    reset();
    gaNaar(1, { terug: true });
    toonLeven();
  });
  veld('verder').addEventListener('click', () => {
    if (veld('verder').getAttribute('aria-disabled') === 'true') {
      veld('meld').textContent = st.stap === 2 ? 'Kies eerst een parfum, of tik op Weet ik niet.' : 'Kies eerst iets, of tik op Weet ik niet.';
      return;
    }
    if (st.stap === 2) gaNaar(3);
    else if (st.stap === 3) location.href = 'vraag.html';
  });
  app.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !keuzelijst.hidden) { sluitLijst(); zoekveld.focus(); }
  });

  // ---------- toestanden voor schermbeelden: ?toestand=hem, hem-dhi, hem-dhi-karakter, haar, zelf, hem-weetniet ----------
  function herstel(t) {
    const [voor, ...rest] = t.split('-');
    if (!VOOR[voor]) return;
    st.voor = voor;
    $$('.s4-tegel').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.voor === voor)));
    let stap = 2;
    if (rest.includes('dhi')) st.geuren = [{ id: 'dior-homme-intense', naam: perId['dior-homme-intense'].naam, merk: 'Dior', concentratie: perId['dior-homme-intense'].concentratie }];
    if (rest.includes('weetniet')) { st.weetNiet = true; st.richting = rest.includes('houtig') ? 'houtig' : null; }
    if (rest.includes('karakter')) { st.karakter = ['gedurfd', 'klassiek']; stap = 3; }
    gaNaar(stap, { direct: true });
    vorigeDelen = zinDelen().slice(0, -1); // alleen het laatste antwoord staat als nieuw in de zin
    toonLeven({ direct: true, zwijg: true });
  }

  const toestand = new URLSearchParams(location.search).get('toestand');
  if (toestand) {
    motor().then(ok => ok && herstel(toestand));
  } else {
    // Na de eerste weergave laden, of meteen bij de eerste aanraking.
    const vroeg = () => motor().then(ok => ok && toonLeven({ direct: true, zwijg: true }));
    app.addEventListener('pointerdown', vroeg, { once: true });
    app.addEventListener('focusin', vroeg, { once: true });
    const naLaden = () => (window.requestIdleCallback ? requestIdleCallback(vroeg, { timeout: 1500 }) : setTimeout(vroeg, 400));
    if (document.readyState === 'complete') naLaden(); else addEventListener('load', naLaden, { once: true });
  }
})();
