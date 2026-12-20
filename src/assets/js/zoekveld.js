/* Het zoekveld op de hele site: de bediening. De logica staat in zoek.js (PPZoek), de gegevens in assets/data/zoek.json.
   Elk veld (kop, menuscherm, 404) is een [data-zoek]-blok uit build.py (zoek_html) en werkt als ARIA-combobox:
   pijltjes, Enter, Esc, muis en aanraking; de gekozen regel staat in aria-activedescendant en een live gebied meldt het aantal.
   Het bestand met alle parfums laadt pas als iemand het veld aanraakt of er focus in zet. Meten (docs/metingen.md): bij een gekozen regel alleen
   de soort (parfum, merk, gids, lijstje, tip) en het zoekwoord (zoek-gekozen). Elk getypt woord telt als zoekwoord, met het aantal resultaten;
   bij niets ook zoek-geen-resultaat. Zie ZOEKWOORD_METEN hieronder (aan sinds Toms ja, 20 december 2026). Zonder JavaScript zijn de velden verborgen (CSS). */
(function () {
  'use strict';
  var Z = window.PPZoek;
  // Alleen de zoekvakken (.zoek): de kaartjes bij Alle geuren hebben ook data-zoek, met hun zoekwoorden.
  var doosjes = Array.prototype.slice.call(document.querySelectorAll('.zoek[data-zoek]'));
  if (!Z || !doosjes.length) return;

  var index = null, belofte = null;
  // Op Voor haar en Voor hem eerst wat bij die kant hoort (zoek.js, opties.voor); elders blijft de volgorde zoals hij is.
  var kant = /(?:^|\/)voor-(haar|hem)(?:\/|$)/.exec(location.pathname);
  var zoekOpties = kant ? { voor: kant[1] === 'haar' ? 'd' : 'h' } : {};
  var sterk = window.matchMedia('(min-width: 1280px)');
  var smal = window.matchMedia('(max-width: 999.98px)');
  var stil = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  function laad(bron) {
    if (index) return Promise.resolve(index);
    if (!belofte) {
      belofte = fetch(bron, { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error('zoek.json ' + r.status); return r.json(); })
        .then(function (d) { index = Z.bouwIndex(d); return index; })
        .catch(function (e) { belofte = null; throw e; });
    }
    return belofte;
  }

  function el(naam, klasse, tekst) {
    var e = document.createElement(naam);
    if (klasse) e.className = klasse;
    if (tekst != null) e.textContent = tekst;
    return e;
  }
  function euro(cent) { return '\u20ac\u00a0' + (cent / 100).toFixed(2).replace('.', ','); }
  var VOOR = { d: 'voor haar', h: 'voor hem', u: 'unisex' };
  function kort(t, n) { t = String(t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '\u2026' : t; }
  function meet(soort, term) {
    try {
      if (!window.PPMeet) return;
      var e = { soort: soort }, w = ZOEKWOORD_METEN ? schoon(term) : '';
      if (w) e.zoekwoord = w;
      woordSturen();   // het woord dat nog wachtte, eerst
      window.PPMeet.event('zoek-gekozen', e);
    } catch (e2) { /* meten mag nooit iets stukmaken */ }
  }

  /* Zoekwoorden tellen (besluit Tom, 20 december 2026: Iris meet zoveel mogelijk; staat in de privacyverklaring). Het woord zelf gaat mee,
     schoongemaakt: kleine letters, spaties samengevoegd, hooguit 40 tekens, en niets wat op een mailadres of een lang nummer lijkt.
     Pas als het een moment stil is (niet bij elke letter), hooguit één keer per woord per pagina.
     - zoekwoord: elk woord dat iemand typte, met resultaten (aantal regels, 0 = niets) en plek (kop, menu, groot).
     - zoek-geen-resultaat: als er niets bij past, met zoekwoord (blijft, zodat de oude telling doorloopt).
     - zoek-gekozen: de soort én het woord waarmee iemand iets koos. */
  var ZOEKWOORD_METEN = true;
  function schoon(term) {
    var w = String(term || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 40);
    return !w || /@/.test(w) || w.replace(/\D/g, '').length >= 6 ? '' : w;   // geen mailadres, geen nummer (ook niet met spaties)
  }
  var gemeld = {}, wacht = null, woordTimer = 0;
  function woordSturen() {
    clearTimeout(woordTimer);
    var x = wacht; wacht = null;
    if (!x || gemeld[x.w + '|' + x.plek]) return;
    gemeld[x.w + '|' + x.plek] = 1;
    try {
      if (!window.PPMeet || !ZOEKWOORD_METEN) return;
      window.PPMeet.event('zoekwoord', { zoekwoord: x.w, resultaten: x.n, plek: x.plek });
      if (!x.n) window.PPMeet.event('zoek-geen-resultaat', { zoekwoord: x.w });
    } catch (e) { /* meten mag nooit iets stukmaken */ }
  }
  function zoekWoord(term, n, plek) {
    var w = schoon(term);
    if (!w) return;
    wacht = { w: w, n: n, plek: plek || '' };
    clearTimeout(woordTimer);
    woordTimer = setTimeout(woordSturen, 1500);
  }
  var geenSturen = woordSturen;
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') geenSturen(); });
  window.addEventListener('pagehide', geenSturen);

  function maak(doos) {
    var soort = doos.getAttribute('data-zoek');                 // kop, menu of groot
    var bron = doos.getAttribute('data-bron');
    var wortel = doos.getAttribute('data-wortel') || '';
    var keuzehulp = doos.getAttribute('data-keuzehulp') || '#vak';
    var invoer = doos.querySelector('.zoek-invoer'), wis = doos.querySelector('.zoek-wis');
    var paneel = doos.querySelector('.zoek-paneel'), lijst = doos.querySelector('.zoek-lijst');
    var leeg = doos.querySelector('.zoek-leeg'), status = doos.querySelector('.zoek-status');
    var voor = invoer.id.replace(/-veld$/, '');
    var items = [], actief = -1, open = false, uitgeklapt = null, statusTimer = 0, binnenKlik = false, zacht = false, getypt = false;

    /* ---------- tonen en verbergen ---------- */
    function zetOpen(aan) {
      open = aan;
      paneel.hidden = !aan;
      invoer.setAttribute('aria-expanded', String(aan && items.length > 0));
      doos.classList.toggle('is-open', aan);
      if (!aan) { zetActief(-1); }
    }
    function sluit() { zetOpen(false); }
    function zetActief(i) {
      actief = i;
      items.forEach(function (it, j) { it.setAttribute('aria-selected', String(j === i)); });
      if (i > -1 && items[i]) {
        invoer.setAttribute('aria-activedescendant', items[i].id);
        if (items[i].scrollIntoView) items[i].scrollIntoView({ block: 'nearest' });
      } else invoer.removeAttribute('aria-activedescendant');
    }
    function meld(tekst, wacht) {
      clearTimeout(statusTimer);
      if (!tekst) { status.textContent = ''; return; }
      statusTimer = setTimeout(function () { status.textContent = tekst; }, wacht == null ? 350 : wacht);
    }

    /* ---------- regels maken ---------- */
    var teller = 0;
    function optie(href) {
      var a = el('a', 'zoek-optie');
      a.id = voor + '-o' + (++teller);
      a.setAttribute('role', 'option'); a.setAttribute('aria-selected', 'false'); a.tabIndex = -1;
      a.href = href || '#';
      return a;
    }
    function foto(p) {
      var f = el('span', 'zoek-foto');
      f.setAttribute('aria-hidden', 'true');
      var fles = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      fles.setAttribute('class', 'zoek-fles'); fles.setAttribute('viewBox', '0 0 60 90'); fles.setAttribute('focusable', 'false');
      var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#fles'); fles.appendChild(u);
      f.appendChild(fles);
      if (p.foto) {
        var img = el('img');
        img.alt = ''; img.width = 40; img.height = 50; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
        img.addEventListener('load', function () { f.classList.add('klaar'); });
        img.addEventListener('error', function () { img.remove(); });
        img.src = p.foto;
        f.appendChild(img);
      }
      return f;
    }
    function parfumRegel(p) {
      var a = optie(wortel + p.pad);
      a.setAttribute('data-soort', 'parfum');
      var t = el('span', 'zoek-tekst');
      t.appendChild(el('span', 'zoek-naam', p.naam));
      t.appendChild(el('span', 'zoek-sub', p.merk + ' \u00b7 ' + (VOOR[p.voor] || '')));
      t.appendChild(p.teKoop ? el('span', 'zoek-prijs', 'vanaf ' + euro(p.prijs)) : el('span', 'zoek-prijs zoek-prijs--geen', 'Nu niet te koop'));
      a.append(foto(p), t);
      return a;
    }
    function merkRegel(m) {
      var a = optie(m.href ? wortel + m.href : '');
      a.setAttribute('data-soort', 'merk');
      if (!m.href) a.setAttribute('data-merk', m.naam);
      var t = el('span', 'zoek-tekst');
      t.appendChild(el('span', 'zoek-naam', 'Alle geuren van ' + m.naam));
      var n = el('span', 'zoek-aantal', String(m.aantal));
      n.appendChild(el('span', 'vh', ' geuren'));
      a.append(t, n);
      a.classList.add('zoek-optie--merk');
      return a;
    }
    function gidsRegel(g) {
      var a = optie(wortel + g.pad);
      a.setAttribute('data-soort', g.soort);
      var t = el('span', 'zoek-tekst');
      t.appendChild(el('span', 'zoek-naam', g.titel));
      t.appendChild(el('span', 'zoek-sub', g.soort === 'lijstje' ? 'Lijstje' : 'Gids'));
      a.appendChild(t);
      a.classList.add('zoek-optie--gids');
      return a;
    }
    // Een woord als "vanille", "moeder" of "valentijn" wijst naar een richting, lijstje, gids of situatie: een duidelijke regel met een pijl.
    function tipRegel(r) {
      var a = optie(wortel + r.pad);
      a.setAttribute('data-soort', 'tip');
      var t = el('span', 'zoek-tekst');
      t.appendChild(el('span', 'zoek-naam', r.titel));
      if (r.sub) t.appendChild(el('span', 'zoek-sub', r.sub));
      a.appendChild(t);
      var pijl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      pijl.setAttribute('class', 'zoek-pijl'); pijl.setAttribute('aria-hidden', 'true'); pijl.setAttribute('focusable', 'false');
      var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#pijl'); pijl.appendChild(u);
      a.appendChild(pijl);
      a.classList.add('zoek-optie--tip');
      return a;
    }
    function groep(titel, regels) {
      if (!regels.length) return;
      var g = el('div', 'zoek-groep'), k = el('div', 'zoek-groepkop', titel);
      k.id = voor + '-g' + (++teller);
      g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', k.id);
      g.appendChild(k);
      regels.forEach(function (r) { g.appendChild(r); items.push(r); });
      lijst.appendChild(g);
    }

    function leegMelding(res, term) {
      leeg.textContent = '';
      if (res.bedoelJe) {
        var p = el('p', 'zoek-bedoel', 'Bedoel je ');
        var b = el('button', 'zoek-bedoel-knop', res.bedoelJe);
        b.type = 'button'; b.setAttribute('data-merk', res.bedoelJe);
        p.append(b, document.createTextNode('?'));
        leeg.appendChild(p);
      }
      var z = el('p', 'zoek-geen');
      z.append(document.createTextNode('Geen parfum gevonden met \u2018' + kort(term, 28) + '\u2019. Kijk of het anders gespeld wordt, of laat '));
      var l = el('a', '', 'de keuzehulp'); l.href = keuzehulp;
      z.append(l, document.createTextNode(' zoeken.'));
      leeg.appendChild(z);
    }

    function teken(res, term) {
      lijst.textContent = ''; items = []; actief = -1; invoer.removeAttribute('aria-activedescendant');
      if (res.leeg) {
        leegMelding(res, term);
        leeg.hidden = false; lijst.hidden = true;
        zetOpen(true); invoer.setAttribute('aria-expanded', 'false');
        meld('Geen parfum gevonden met \u2018' + kort(term, 28) + '\u2019.' + (res.bedoelJe ? ' Bedoel je ' + res.bedoelJe + '?' : ''));
        if (getypt) zoekWoord(term, 0, soort);
        return;
      }
      leeg.hidden = true; lijst.hidden = false;
      groep('Snel naar', (res.tips || []).map(tipRegel));
      groep(res.uitgeklapt ? 'Alle geuren van ' + res.uitgeklapt + ' (' + res.totaal + ')' : 'Parfums', res.parfums.map(parfumRegel));
      groep('Geuren met \u2018' + kort(term, 24) + '\u2019', (res.noten || []).map(parfumRegel));
      groep('Merk', res.merken.map(merkRegel));
      groep('Gidsen en lijstjes', res.gidsen.map(gidsRegel));
      zetOpen(true);
      var n = items.length;
      if (getypt && !res.uitgeklapt) zoekWoord(term, n, soort);
      meld(n + (n === 1 ? ' resultaat' : ' resultaten') + (n > 1 ? '. Gebruik pijl omlaag en pijl omhoog om te kiezen.' : '.'));
    }

    /* ---------- zoeken ---------- */
    function werk() {
      var term = invoer.value;
      wacht = null; clearTimeout(woordTimer);
      wis.hidden = !term;
      if (uitgeklapt) uitgeklapt = null;
      if (term.replace(/\s+/g, '').length < 2) { lijst.textContent = ''; items = []; leeg.hidden = true; sluit(); meld(''); return; }
      if (!index) {
        meld('Even zoeken\u2026', 0);
        laad(bron).then(function () { if (invoer.value === term) werk(); }).catch(fout);
        return;
      }
      teken(zacht ? Z.zoekZacht(index, term) : Z.zoek(index, term, zoekOpties), term);
    }
    function fout() {
      lijst.textContent = ''; items = []; lijst.hidden = true;
      leeg.textContent = ''; leeg.appendChild(el('p', 'zoek-geen', 'De lijst met parfums kon niet laden. Ververs de pagina en probeer het opnieuw.'));
      leeg.hidden = false; zetOpen(true); invoer.setAttribute('aria-expanded', 'false');
      meld('De lijst met parfums kon niet laden.', 0);
    }
    function klaarMaken() { laad(bron).catch(function () { /* de melding komt bij het typen */ }); }

    function klapUit(naam) {
      if (!index) return;
      var alle = Z.parfumsVanMerk(index, naam);
      uitgeklapt = naam;
      teken({ parfums: alle.slice(0, 40), totaal: alle.length, merken: [], gidsen: [], leeg: false, uitgeklapt: naam }, invoer.value);
      invoer.focus();
    }

    function kies(a) {
      meet(a.getAttribute('data-soort') || 'parfum', invoer.value);
      if (a.hasAttribute('data-merk') && a.getAttribute('href') === '#') klapUit(a.getAttribute('data-merk'));
    }

    /* ---------- bediening ---------- */
    invoer.addEventListener('focus', klaarMaken);
    invoer.addEventListener('pointerdown', klaarMaken);
    invoer.addEventListener('touchstart', klaarMaken, { passive: true });
    invoer.addEventListener('input', function () { zacht = false; getypt = true; werk(); });
    invoer.addEventListener('focus', function () { if (items.length && invoer.value && !open) { zetOpen(true); } });
    invoer.addEventListener('keydown', function (e) {
      var n = items.length;
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'ArrowDown') {
        if (!n) return;
        e.preventDefault();
        if (!open) { zetOpen(true); return; }
        zetActief(actief + 1 >= n ? 0 : actief + 1);
      } else if (e.key === 'ArrowUp') {
        if (!n) return;
        e.preventDefault();
        if (!open) { zetOpen(true); return; }
        zetActief(actief <= -1 ? n - 1 : actief - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (open && n) items[actief > -1 ? actief : 0].click();
      } else if (e.key === 'Escape') {
        if (open) { e.preventDefault(); e.stopPropagation(); sluit(); }
        else if (invoer.value) { e.preventDefault(); e.stopPropagation(); invoer.value = ''; werk(); }
        else if (doos.sluitKop) { e.preventDefault(); e.stopPropagation(); doos.sluitKop(true); }
      } else if (e.key === 'Tab' && open && !leeg.hidden) { /* naar de link in de melding mag */ }
    });
    wis.addEventListener('click', function () { invoer.value = ''; werk(); invoer.focus(); });

    // klik of tik op een regel: meten, en bij het merk de geuren uitklappen
    paneel.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.zoek-optie');
      if (a && paneel.contains(a)) {
        kies(a);
        if (a.getAttribute('href') === '#') e.preventDefault();
        return;
      }
      var b = e.target.closest && e.target.closest('.zoek-bedoel-knop');
      if (b) { woordSturen(); invoer.value = b.getAttribute('data-merk'); invoer.focus(); werk(); }   // de tikfout eerst tellen
    });
    // De focus blijft in het veld bij een klik in de lijst, zodat de lijst niet dichtgaat voor de klik aankomt
    paneel.addEventListener('mousedown', function (e) {
      if (e.target.closest && e.target.closest('.zoek-leeg a')) return;
      e.preventDefault();
    });
    paneel.addEventListener('pointerdown', function () { binnenKlik = true; setTimeout(function () { binnenKlik = false; }, 500); });
    doos.addEventListener('focusout', function () {
      setTimeout(function () {
        if (binnenKlik || doos.contains(document.activeElement)) return;
        geenSturen();
        if (soort === 'groot' && doos.getAttribute('data-vul-klaar')) return;   // de 404 laat de lijst staan
        sluit();
      }, 120);
    });
    document.addEventListener('pointerdown', function (e) { if (open && !doos.contains(e.target)) sluit(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) sluit(); });

    doos.PPzet = function (waarde, zachtZoeken) { invoer.value = waarde; zacht = !!zachtZoeken; getypt = false; wis.hidden = !waarde; laad(bron).then(function () { werk(); }).catch(fout); };
    doos.PPinvoer = invoer;
    return { doos: doos, soort: soort, invoer: invoer, sluit: sluit };
  }

  var velden = doosjes.map(maak);

  /* ---------- de kop: het veld op breed, de loep op minder breed ---------- */
  var kop = document.querySelector('.kop-in'), loep = document.querySelector('.loep');
  var kopVeld = velden.filter(function (v) { return v.soort === 'kop'; })[0];
  var menuVeld = velden.filter(function (v) { return v.soort === 'menu'; })[0];
  var menuKnop = document.querySelector('.menu-open');

  function kopOpen() { return kop && kop.classList.contains('zoek-open'); }
  function zetKop(aan, focus) {
    if (!kop || !kopVeld) return;
    kop.classList.toggle('zoek-open', aan);
    if (loep) loep.setAttribute('aria-expanded', String(aan));
    if (aan) kopVeld.invoer.focus();
    else { kopVeld.sluit(); if (focus && loep && loep.offsetParent !== null) loep.focus(); }
  }
  if (kopVeld) kopVeld.doos.sluitKop = function (focus) { if (!sterk.matches && kopOpen()) zetKop(false, focus); };

  if (loep) {
    loep.addEventListener('click', function () {
      if (smal.matches && menuKnop && menuVeld) {        // telefoon: het menuscherm met de cursor in het veld
        menuKnop.click();
        menuVeld.invoer.focus();
      } else if (!sterk.matches) {                       // 1000 tot 1279: het veld schuift over het menu
        zetKop(!kopOpen(), true);
      } else if (kopVeld) kopVeld.invoer.focus();
    });
  }
  if (kopVeld) {
    kopVeld.doos.addEventListener('focusout', function (e) {
      setTimeout(function () {
        if (sterk.matches || !kopOpen()) return;
        if (kopVeld.doos.contains(document.activeElement) || document.activeElement === loep) return;
        zetKop(false, false);
      }, 160);
    });
    document.addEventListener('pointerdown', function (e) {
      if (!sterk.matches && kopOpen() && !kopVeld.doos.contains(e.target) && !(loep && loep.contains(e.target))) zetKop(false, false);
    });
    var wissel = function () { if (sterk.matches && kopOpen()) { kop.classList.remove('zoek-open'); if (loep) loep.setAttribute('aria-expanded', 'false'); } };
    if (sterk.addEventListener) sterk.addEventListener('change', wissel); else if (sterk.addListener) sterk.addListener(wissel);
  }

  /* ---------- de 404: de woorden uit een kapot parfumadres ---------- */
  var vul = velden.filter(function (v) { return v.doos.getAttribute('data-vul') === 'adres'; })[0];
  if (vul) {
    var m = /\/parfums\/([a-z0-9-]+)\/?/.exec(location.pathname);
    if (m) {
      var woorden = m[1].replace(/-+/g, ' ').trim();
      if (woorden) { vul.doos.setAttribute('data-vul-klaar', '1'); vul.doos.PPzet(woorden, true); }
    }
  }
})();
