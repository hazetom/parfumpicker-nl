/* /uitslag/: de uitslag. Leest de antwoorden uit het adres (dezelfde als in de wizard), vraagt ParfumEngine.explain() om de uitslag
   en tekent hem: de eerste keuze met zijn verhaal, de redenen, de maten en de koopknop, de noten, de andere keuzes en de tip boven budget.
   Namen, prijzen en zinnen komen uit explain() en uit verhalen.json. Er staan geen percentages of punten in beeld. */
(function () {
  'use strict';
  var A = window.PPAdres, CFG = window.PP_CONFIG || {};
  var wortel = document.querySelector('[data-uitslag]');
  if (!wortel) return;

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var T = window.PPTekst;   // tekst.js: vaste spaties en bedragen
  var esc = function (s) { return T.vast(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  var euro = T.euro;
  var M = window.PPMeet;    // meet.js: tellen en de plek op winkellinks
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var datumNl = function (iso) { var d = String(iso || '').split('-'); return d.length === 3 ? Number(d[2]) + ' ' + MAANDEN[Number(d[1]) - 1] : ''; };
  var parfumUrl = function (id) { return CFG.base + 'parfums/' + id + '/index.html'; };
  var kort = function (naam) { return String(naam).replace(/ Eau de (Parfum|Toilette)$/, ''); };
  var eerstHoofdletter = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
  var opsomming = function (l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1] : (l[0] || ''); };
  function script(src) { return new Promise(function (ok, mis) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mis; document.head.append(s); }); }

  var bronnen, verhalen = {}, perId = {};

  function fotoVan(id) { var x = bronnen.aanbod && bronnen.aanbod.parfums && bronnen.aanbod.parfums[id]; return x && x.foto; }

  /* De productfoto van de winkel op een linnen vlak. Laadt hij niet, dan zet main.js er een flesje met de naam voor in de plaats. */
  function pack(p, eager) {
    var foto = fotoVan(p.id);
    var terug = '<span class="pack-terug" aria-hidden="true"><svg viewBox="0 0 60 90" class="pack-fles"><use href="#fles"/></svg>' +
      '<span class="pack-naam">' + esc(kort(p.naam)) + '</span><span class="pack-merk">' + esc(p.merk) + '</span></span>';
    if (!foto) return '<span class="pack geen-foto">' + terug + '</span>';
    return '<span class="pack"><img src="' + esc(foto) + '" width="954" height="1192" alt="' + esc(kort(p.naam) + ' van ' + p.merk) + '" ' +
      (eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') + ' decoding="async" referrerpolicy="no-referrer">' + terug + '</span>';
  }

  /* ---------- de zin bovenaan: wat je ons vertelde ---------- */
  var MOMENT = { dagelijks: 'elke dag', kantoor: 'op kantoor', avond: "'s\u00a0avonds", uitgaan: 'om uit te gaan' };
  var RICHTING_ZIN = { fris: 'Een frisse geur', bloemig: 'Een bloemige geur', warm: 'Een warme geur', houtig: 'Een houtige geur' };
  function samenvatting(s) {
    var delen = [], zin = [];
    var pron = s.voor === 'hem' ? 'Hij' : s.voor === 'haar' ? 'Ze' : null;
    if (s.voor === 'haar') zin.push('Voor haar.');
    else if (s.voor === 'hem') zin.push('Voor hem.');
    else if (s.voor === 'zelf') zin.push(s.wie === 'dames' ? 'Voor jezelf, uit de damesgeuren.' : s.wie === 'heren' ? 'Voor jezelf, uit de herengeuren.' : 'Voor jezelf.');
    var namen = s.geuren.map(function (id) { var p = perId[id]; return p ? kort(p.naam) : null; }).filter(Boolean);
    if (namen.length) zin.push((pron ? pron + ' draagt ' : 'Je draagt ') + opsomming(namen) + '.');
    else if (s.geurWeetNiet && s.richting && RICHTING_ZIN[s.richting]) zin.push(RICHTING_ZIN[s.richting] + '.');
    if (s.karakter && s.karakter.length) delen.push(opsomming(s.karakter));
    if (s.sterkte && s.sterkte !== 'weetniet') delen.push(s.sterkte);
    if (s.moment && s.moment.length) delen.push(opsomming(s.moment.map(function (m) { return MOMENT[m]; }).filter(Boolean)));
    if (s.seizoen.length) delen.push(s.seizoen.length > 1 ? 'het hele jaar' : s.seizoen[0] === 'lente_zomer' ? 'in lente en zomer' : 'in herfst en winter');
    if (delen.length) zin.push(eerstHoofdletter(delen.join(', ')) + '.');
    if (typeof s.budget === 'number') zin.push('Tot ' + T.euroHeel(s.budget) + '.');
    else if (s.budget === null) zin.push('Het budget maakt niet uit.');
    return zin.join(' ');
  }

  /* Het flesje uit de keuzehulp, in de kleur van de geurfamilie van de eerste keuze. Alleen beeld. */
  var FAMILIE_MIX = { Fris: { fris: 1 }, Bloemig: { bloemig: 1 }, Amber: { warm: 1 }, Houtachtig: { hout: 1 } };
  function flesje(p) {
    var F = window.PPFles;
    if (!F) return '';
    var mix = p && FAMILIE_MIX[p.familie_hoofd] || { fris: 1, bloemig: 1, warm: 1, hout: 1 };
    try { return '<span class="samenvatting-fles" aria-hidden="true">' + F.svg({ mix: mix, vulling: .9 }) + '</span>'; } catch (e) { return ''; }
  }
  /* Het laatste woord van een titel in goud, zoals "één minuut" in de keuzehulp. */
  function accent(tekst) {
    var m = /^(.*\s)?(\S+)$/.exec(String(tekst));
    return m ? esc(m[1] || '') + '<em>' + esc(m[2]) + '</em>' : esc(tekst);
  }

  function bovenregel(r, p) {
    var tekst = samenvatting(r.s);
    var href = CFG.home + '?' + A.naarQuery(r.s, 6) + '#vak';
    return '<div class="samenvatting">' + flesje(p) + (tekst ? '<p>' + esc(tekst) + '</p>' : '<p>Je hebt nog niets verteld.</p>') + '<a href="' + esc(href) + '" aria-label="Antwoorden aanpassen">Aanpassen</a></div>';
  }

  /* De plek van de koopknop, als AWIN-clickref en als eigenschap van het event koopknop. */
  var PLEK_EERSTE = 'uitslag-1';

  /* ---------- koopblok: maten om uit te kiezen, de knop volgt de gekozen maat ---------- */
  var PM = window.PPMaat;   // maat.js: de maat die vooraf klaarstaat, de maattip, en alles wat de gekozen maat volgt
  var fmtMl = function (ml) { return String(ml).replace('.', ','); };
  /* Welke maat er vooraf gekozen staat: wat de engine koos (de grootste binnen het budget, anders de goedkoopste), tenzij een grotere fles
     even veel of minder kost en binnen het budget blijft (PPMaat.voorkeur). Geeft { maten, gekozen, goedkoopste }. */
  function keuzeVan(koop, budget) {
    var maten = koop.maten && koop.maten.length ? koop.maten : [koop.maat];
    var ml = PM ? PM.voorkeur(maten, koop.maat.ml, typeof budget === 'number' ? budget : null) : koop.maat.ml;
    var gekozen = maten.filter(function (m) { return m.ml === ml; })[0] || koop.maat;
    var goedkoopste = maten.reduce(function (a, x) { return x.prijs < a.prijs || (x.prijs === a.prijs && x.ml < a.ml) ? x : a; });
    return { maten: maten, gekozen: gekozen, goedkoopste: goedkoopste };
  }
  function leverZin(koop, id) {
    var delen = [];
    if (koop.levertijd) delen.push('Levertijd ' + koop.levertijd + '.');
    var vk = (CFG.verzend || {})[id];
    if (typeof vk === 'number') delen.push(vk === 0 ? 'Gratis verzonden.' : 'Verzendkosten ' + euro(vk) + '.');
    return delen.join(' ');
  }
  function koopblok(koop, keuze, id) {
    var winkel = koop.winkel || '';
    var maten = keuze.maten, gekozen = keuze.gekozen;
    var radios = '', tipHtml = '';
    if (maten.length > 1) {
      radios = '<fieldset class="maten"><legend>Kies een maat</legend><div class="maten-rij">' + maten.map(function (m) {
        return '<label class="maat"><input type="radio" name="maat" value="' + m.ml + '" data-ml="' + m.ml + '" data-bedrag="' + Number(m.prijs).toFixed(2) + '" data-prijs="' + esc(euro(m.prijs)) + '" data-url="' + esc(M.winkelLink(m.url, PLEK_EERSTE)) + '"' +
          (m.ml === gekozen.ml ? ' checked' : '') + '><span><b>' + fmtMl(m.ml) + ' ml</b><em>' + euro(m.prijs) + '</em></span></label>';
      }).join('') + '</div></fieldset>';
      tipHtml = '<p class="maat-tip" data-maat-tip aria-live="polite">' + esc(PM ? PM.tip(maten, gekozen.ml) : '') + '</p>';
    }
    var lever = leverZin(koop, id);
    var klein = [];
    if (koop.bijgewerkt) klein.push('Prijs van ' + datumNl(koop.bijgewerkt) + '.');
    klein.push(CFG.commissie);
    return '<div class="koop keus-koop" data-koop>' + radios + tipHtml +
      '<div class="koop-rij"><p class="prijs" aria-live="polite">' + euro(gekozen.prijs) + ' <small>' + fmtMl(gekozen.ml) + ' ml</small></p>' +
      '<a class="knop knop-groot" data-maat-knop data-umami-event="koopknop" data-umami-event-plek="' + PLEK_EERSTE + '" href="' + esc(M.winkelLink(gekozen.url, PLEK_EERSTE)) + '" target="_blank" rel="sponsored nofollow noopener">Bekijk bij ' + esc(winkel) +
      ' <svg aria-hidden="true"><use href="#pijl"/></svg></a></div>' +
      (lever ? '<p class="koop-lever"><svg aria-hidden="true"><use href="#levering"/></svg><span>' + esc(lever) + '</span></p>' : '') +
      klein.map(function (k) { return '<p class="koop-klein">' + esc(k) + '</p>'; }).join('') +
      (CFG.tegenvalt ? '<p class="koop-tegenvalt"><a class="lees-link" href="' + esc(CFG.tegenvalt) + '" data-umami-event="naar-gids">Wat je doet als het parfum toch niet bevalt <svg aria-hidden="true"><use href="#pijl"/></svg></a></p>' : '') + '</div>';
  }

  /* De korte prijsregel met knop direct onder naam en merk, alleen op de telefoon (CSS). Volgt de gekozen maat (maat.js). */
  var PLEK_BOVEN = 'uitslag-1-boven', PLEK_BALK = 'koopbalk-uitslag';
  function snelkoop(koop, keuze) {
    var g = keuze.gekozen, s = keuze.goedkoopste, meer = keuze.maten.length > 1;
    var ook = g.ml !== s.ml ? 'De ' + fmtMl(s.ml) + ' ml kost ' + euro(s.prijs) + '.' : '';
    return '<div class="uk-snel" data-maat-volg data-koop-zone><p class="uk-snel-prijs" data-volg-prijs="regel" aria-live="polite">' + (meer && g.ml === s.ml ? 'Vanaf ' : '') + '<b>' + euro(g.prijs) + '</b> voor ' + fmtMl(g.ml) + ' ml</p>' +
      '<p class="pf-snel-ook" data-volg-ook' + (ook ? '' : ' hidden') + '>' + esc(ook) + '</p>' +
      '<a class="knop knop-groot" data-volg-knop data-plek="' + PLEK_BOVEN + '" data-umami-event="koopknop" data-umami-event-plek="' + PLEK_BOVEN + '" href="' + esc(M.winkelLink(g.url, PLEK_BOVEN)) + '" target="_blank" rel="sponsored nofollow noopener">Bekijk bij ' + esc(koop.winkel || '') +
      ' <svg aria-hidden="true"><use href="#pijl"/></svg></a></div>';
  }

  /* De koopbalk onderin op de telefoon (koopbalk.js). Hij hangt aan body, zodat hij boven alles ligt. */
  function koopbalk(p, koop, keuze) {
    var oud = document.querySelector('[data-koopbalk]');
    if (oud) oud.remove();
    var g = keuze.gekozen;
    var balk = document.createElement('div');
    balk.className = 'koopbalk';
    balk.setAttribute('data-koopbalk', ''); balk.setAttribute('data-maat-volg', ''); balk.setAttribute('aria-hidden', 'true'); balk.setAttribute('inert', '');
    balk.innerHTML = '<div class="koopbalk-in"><p class="koopbalk-tekst"><span class="koopbalk-naam">' + esc(kort(p.naam)) + '</span><span class="koopbalk-prijs" data-volg-prijs="kort"><b>' + euro(g.prijs) + '</b> ' + fmtMl(g.ml) + ' ml</span></p>' +
      '<a class="knop koopbalk-knop" data-volg-knop data-plek="' + PLEK_BALK + '" data-umami-event="koopknop" data-umami-event-plek="' + PLEK_BALK + '" href="' + esc(M.winkelLink(g.url, PLEK_BALK)) + '" target="_blank" rel="sponsored nofollow noopener">Bekijk bij ' + esc(koop.winkel || '') + '</a></div>';
    document.body.append(balk);
    if (window.PPKoopbalk) window.PPKoopbalk.start();
  }

  /* Noten zoals we ze laten zien ("musk" wordt "muskus"): de lijst NOOT_WOORD uit build.py, via PP_CONFIG. */
  var NOOT_WOORD = CFG.nootWoord || {};
  function uniekeNoten(lijst) {
    var uit = [];
    lijst.forEach(function (n) { var t = String(n).trim().toLowerCase(); t = NOOT_WOORD[t] || t; if (uit.indexOf(t) < 0) uit.push(t); });
    return uit;
  }

  function noten(p) {
    // Topnoten, hartnoten en basisnoten, in de woorden van docs/woordenlijst.md: wat je eerst ruikt, daarna en aan het eind.
    var rij = [['Eerst', p.noten_top], ['Daarna', p.noten_hart], ['Aan het eind', p.noten_basis]].filter(function (x) { return x[1] && x[1].length; });
    if (!rij.length) return '';
    return '<section class="keus-deel keus-noten" aria-labelledby="noten-kop"><h2 id="noten-kop">Noten</h2><dl class="noten">' +
      rij.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(uniekeNoten(x[1]).join(', ')) + '</dd>'; }).join('') + '</dl>' +
      '<a class="lees-link noten-link" href="' + esc(parfumUrl(p.id)) + '">Alles over ' + esc(kort(p.naam)) + ' <svg aria-hidden="true"><use href="#pijl"/></svg></a></section>';
  }

  function naamKlasse(naam) { return naam.length > 24 ? ' keus-naam--lang' : naam.length > 14 ? ' keus-naam--midden' : ''; }

  /* ---------- andere mooie keuzes ---------- */
  var ANDER = 'data-umami-event="uitslag-andere-keuze"';
  var PLEK_ANDER = 'uitslag-alt';   // de winkelknop bij een andere keuze, als AWIN-clickref
  var VERGOEDING = 'Koop je via een knop naar de winkel, dan krijgen wij een klein bedrag. Jij betaalt hetzelfde, en de volgorde verandert er niet door.';   // Umami telt de klik; zie docs/metingen.md
  function anderen(u, wie) {
    var lijst = (u.keuzes && u.keuzes.anderen) || [];
    var perItem = {}; u.top.forEach(function (t) { perItem[t.id] = t; });
    var kaarten = lijst.map(function (k) {
      var it = perItem[k.id], p = perId[k.id];
      if (!it || !p || !it.koop) return '';
      var v = verhalen[k.id];
      var zin = (v && v.p) || (it.redenen && it.redenen[0]) || '';
      var href = esc(parfumUrl(k.id));
      return '<li class="ander"><a class="ander-foto" href="' + href + '" ' + ANDER + ' tabindex="-1" aria-hidden="true">' + pack(p) + '</a>' +
        '<p class="ander-label">' + esc(k.label) + '</p><h3><a href="' + href + '" ' + ANDER + '>' + esc(kort(p.naam)) + '</a></h3><p class="ander-merk">' + esc(p.merk) + '</p>' +
        (zin ? '<p class="ander-zin">' + esc(zin) + '</p>' : '') +
        '<div class="ander-koop"><p class="ander-prijs">Vanaf <b>' + euro(it.koop.vanaf) + '</b> voor ' + fmtMl(it.koop.vanafMl) + ' ml</p>' +
        '<div class="ander-knoppen"><a class="knop ander-winkel" href="' + esc(M.winkelLink(it.koop.maat.url, PLEK_ANDER)) + '" target="_blank" rel="sponsored nofollow noopener" data-umami-event="koopknop" data-umami-event-plek="' + PLEK_ANDER + '">' +
        'Naar de winkel<span class="vh"> (' + esc(kort(p.naam)) + ')</span></a>' +
        '<a class="lees-link ander-meer" href="' + href + '" ' + ANDER + '>Meer over deze geur<span class="vh"> (' + esc(kort(p.naam)) + ')</span> <svg aria-hidden="true"><use href="#pijl"/></svg></a></div></div></li>';
    }).filter(Boolean);
    if (!kaarten.length) return '';
    return '<section class="anders" aria-labelledby="anders-kop"><h2 id="anders-kop">Andere keuzes, elk net anders</h2>' +
      '<p class="anders-vergoeding">' + esc(VERGOEDING) + '</p><ul class="anders-rij" role="list">' + kaarten.join('') + '</ul></section>';
  }

  /* ---------- iets boven het budget ---------- */
  var TIP = 'data-umami-event="tip-boven-budget"';
  function tip(u, budget) {
    var t = u.tipBovenBudget;
    if (!t || !t.koop || !perId[t.id]) return '';
    var p = perId[t.id], href = esc(parfumUrl(t.id));
    var vraag = 'Mag het iets meer zijn?';
    var rest = String(t.tekst || '').replace(vraag, '').trim();
    var prijs = 'Vanaf ' + euro(t.koop.vanaf) + ' voor ' + t.koop.vanafMl + ' ml' + (typeof budget === 'number' ? ', iets boven je budget van ' + euro(budget).replace(',00', '') : '') + '.';
    return '<div class="tip-wrap"><aside class="tip" aria-label="Iets boven je budget"><a href="' + href + '" ' + TIP + ' tabindex="-1" aria-hidden="true">' + pack(p) + '</a><div>' +
      '<p><span class="tip-vraag">' + vraag + '</span> ' + esc(rest) + ' ' + esc(prijs) + '</p><a href="' + href + '" ' + TIP + '>Bekijk ' + esc(kort(p.naam)) + '</a></div></aside></div>';
  }

  /* ---------- kloon-tips bij een cadeau: een rustige regel ---------- */
  function kloonRegel(u) {
    var t = (u.tips || []).filter(function (x) { return x.koop && perId[x.id]; })[0];
    if (!t) return '';
    var p = perId[t.id], ref = (u.referenties || []).filter(function (r) { return r.id === t.alternatiefVoor; })[0];
    return '<p class="kloon-regel">Liever iets voordeliger? <a href="' + esc(parfumUrl(t.id)) + '">' + esc(kort(p.naam)) + ' van ' + esc(p.merk) + '</a> gaat dezelfde kant op' +
      (ref ? ' als ' + esc(kort(ref.naam)) : '') + ', vanaf ' + euro(t.koop.vanaf) + '.</p>';
  }

  function onderkant(u, r, winkelNaam) {
    var zonder = (u.zonderPrijs || []).filter(function (x) { return perId[x.id]; }).slice(0, 4);
    var details = zonder.length ? '<details><summary>Passen ook, maar zijn nu niet te koop</summary><ul role="list">' + zonder.map(function (x) {
      var p = perId[x.id]; return '<li><a href="' + esc(parfumUrl(x.id)) + '">' + esc(kort(p.naam)) + ' van ' + esc(p.merk) + '</a></li>';
    }).join('') + '</ul></details>' : '<span></span>';
    return '<footer class="blad-onder">' + details + '<p class="acties"><a href="' + esc(CFG.home + '?' + A.naarQuery(r.s, 6) + '#vak') + '">Antwoorden aanpassen</a>' +
      '<button type="button" data-kopieer>Link kopiëren</button><span class="delen" data-delen></span><a href="' + esc(CFG.home + '#vak') + '">Opnieuw beginnen</a></p></footer>';
  }

  /* ---------- meer ideeën in deze richting: hooguit twee lijstjes en één gids ---------- */
  function ideeen(a, p) {
    var I = CFG.ideeen || {};
    var geslacht = a.voor === 'haar' ? 'dames' : a.voor === 'hem' ? 'heren' : a.wie === 'dames' || a.wie === 'heren' ? a.wie : '';
    var lijst = (I.lijstjes || []).filter(function (l) {
      var wie = !l.geslacht || !geslacht || l.geslacht === geslacht;
      var familie = l.familie && p.familie_hoofd && l.familie.toLowerCase() === String(p.familie_hoofd).toLowerCase();
      var budget = typeof a.budget === 'number' && typeof l.max_prijs === 'number' && l.max_prijs <= a.budget;
      return wie && (familie || budget);
    }).slice(0, 2).map(function (l) { return l.html; });
    var gids = (I.gidsen || {})[a.geurWeetNiet ? 'weetniet' : 'anders'];
    if (gids) lijst.push(gids);
    if (!lijst.length) return '';
    return '<section class="ideeen" aria-labelledby="ideeen-kop"><h2 id="ideeen-kop">Meer ideeën in deze richting</h2><ul class="ideeen-rij" role="list">' + lijst.join('') + '</ul></section>';
  }

  /* ---------- doorsturen: het deelmenu van de telefoon, anders WhatsApp en mail. De bezoeker verstuurt zelf. ---------- */
  function deelKnoppen(p) {
    var plek = wortel.querySelector('[data-delen]');
    if (!plek) return;
    var tekst = 'Wat vind jij van deze? ' + kort(p.naam) + ' van ' + p.merk + ', gevonden met de keuzehulp van ParfumPicker.';
    var url = location.href;
    if (navigator.share) {
      plek.innerHTML = '<button type="button" data-deel><svg aria-hidden="true"><use href="#delen"/></svg>Stuur door</button>';
      plek.querySelector('[data-deel]').addEventListener('click', function () {
        navigator.share({ title: 'Wat vind jij van dit parfum?', text: tekst, url: url })
          .then(function () { M.event('link-gedeeld', { via: 'deelmenu' }); })
          .catch(function () { /* weggeklikt: niets aan de hand */ });
      });
      return;
    }
    var wa = 'https://wa.me/?text=' + encodeURIComponent(tekst + ' ' + url);
    var mail = 'mailto:?subject=' + encodeURIComponent('Wat vind jij van dit parfum?') + '&body=' + encodeURIComponent(tekst + '\n\n' + url);
    plek.innerHTML = '<a href="' + esc(wa) + '" target="_blank" rel="noopener" data-deel="whatsapp"><svg aria-hidden="true"><use href="#bericht"/></svg>Via WhatsApp</a>' +
      '<a href="' + esc(mail) + '" data-deel="mail"><svg aria-hidden="true"><use href="#mail"/></svg>Per mail</a>';
    Array.prototype.forEach.call(plek.querySelectorAll('[data-deel]'), function (x) {
      x.addEventListener('click', function () { M.event('link-gedeeld', { via: x.dataset.deel }); });
    });
  }

  function zetKop(titel, beschrijving) {
    document.title = titel + ' | ParfumPicker.nl';
    [['meta[name="description"]', 'content'], ['meta[property="og:title"]', 'content'], ['meta[property="og:description"]', 'content']].forEach(function (x, i) {
      var m = document.querySelector(x[0]); if (!m) return;
      m.setAttribute(x[1], i === 1 ? titel + ' | ParfumPicker.nl' : beschrijving);
    });
  }
  function eersteZin(t) { var m = /^.*?[.!?](\s|$)/.exec(t || ''); var z = m ? m[0].trim() : (t || ''); return z.length > 160 ? z.slice(0, 157).replace(/\s+\S*$/, '') + '...' : z; }

  /* ---------- niets (bijna) ingevuld, of niets te koop: een paar bekende geuren ---------- */
  function leeg(r, u) {
    var geenMatch = !!u.maximum;
    var kaarten = (u.bekend || []).filter(function (b) { return perId[b.id]; }).map(function (b) {
      var p = perId[b.id];
      return '<li><a class="fles" href="' + esc(parfumUrl(b.id)) + '">' + pack(p) + '<span class="fles-merk">' + esc(p.merk) + '</span><span class="fles-naam">' + esc(p.naam) +
        '</span><span class="fles-prijs">' + (b.koop ? 'vanaf ' + euro(b.koop.vanaf) : '') + '</span></a></li>';
    }).join('');
    var stap = r.s.geuren.length || r.s.geurWeetNiet && r.s.richting ? 3 : 2;
    var knop = CFG.home + '?' + A.naarQuery(r.s, geenMatch ? 6 : stap) + '#vak';
    wortel.innerHTML = bovenregel(r) +
      '<div class="leeg"><p class="rubriek">' + (geenMatch ? 'Geen geur gevonden' : 'Nog te weinig om te kiezen') + '</p><h1 id="uitslag-kop" class="leeg-kop" tabindex="-1">' + (geenMatch ? 'Daar is nu niets voor te <em>koop</em>' : 'Vertel ons nog één <em>ding</em>') + '</h1>' +
      '<p class="lede">' + (geenMatch ? 'Met deze antwoorden vinden we geen geur die je nu kunt bestellen. Vaak helpt een ruimer budget.' + (kaarten ? ' Of kijk naar deze bekende namen.' : '') :
        'Eén ding is genoeg: een geur die je al kent, of een paar woorden die erbij passen. Dan kunnen we echt kiezen.' + (kaarten ? ' Tot die tijd: een paar bekende namen, die je in bijna elke parfumerie ziet.' : '')) + '</p>' +
      (kaarten ? '<ul class="flessen flessen--raster" role="list">' + kaarten + '</ul>' : '') +
      '<p class="leeg-knop"><a class="knop knop-groot" href="' + esc(knop) + '">' + (geenMatch ? 'Antwoorden aanpassen' : 'Vertel nog één ding') + ' <svg aria-hidden="true"><use href="#pijl"/></svg></a></p></div>';
    if (geenMatch) zetKop('Daar is nu niets voor te koop', 'Met deze antwoorden vinden we geen geur die je nu kunt bestellen.');
    else zetKop('Vertel ons nog één ding', 'Vertel ons nog één ding, dan kunnen we een parfum voor je kiezen.');
  }

  function toon(r, u) {
    var eerste = u.top[0];
    if ((!u.maximum && !u.standaard) || !eerste || !eerste.koop || !perId[eerste.id]) { leeg(r, u); return; }
    var a = r.s;
    var wie = a.voor === 'haar' ? 'haar' : a.voor === 'hem' ? 'hem' : a.voor === 'zelf' ? 'jou' : 'diegene';
    var waarBij = a.voor === 'zelf' ? 'jou' : wie;
    var p = perId[eerste.id], v = verhalen[p.id];
    var naam = kort(p.naam);
    var redenen = (eerste.redenen || []).length ? '<section class="keus-deel keus-waarom" aria-labelledby="waarom-kop"><h2 id="waarom-kop">Waarom deze bij ' + waarBij + ' past</h2><ul class="redenen" role="list">' +
      eerste.redenen.map(function (z) { return '<li>' + esc(z) + '</li>'; }).join('') + '</ul></section>' : '';
    var geur = v && v.z ? '<section class="keus-deel keus-geur" aria-labelledby="geur-kop"><h2 id="geur-kop">Zo ruikt het</h2><p>' + esc(v.z) + '</p></section>' : '';
    var weten = eerste.goedOmTeWeten || (v && v.g) || '';
    /* Weinig of niets ingevuld: de eerste keuze komt uit een vaste lijst (data/standaardkeuzes.json). Dat zeggen we eerlijk, met een weg om gerichter te zoeken. */
    var stap = a.geuren.length || a.geurWeetNiet && a.richting ? 3 : 2;
    var standaard = u.standaard ? '<div class="keus-standaard"><p>' + esc(u.standaard.tekst) + '</p><a href="' + esc(CFG.home + '?' + A.naarQuery(a, stap) + '#vak') + '">Vertel ons één ding, dan zoeken we gerichter</a></div>' : '';
    var keuze = keuzeVan(eerste.koop, a.budget);
    var cadeau = (a.voor === 'haar' || a.voor === 'hem') && v && v.c ? '<section class="keus-deel pf-cadeau uk-cadeau" aria-labelledby="cadeau-kop"><h2 id="cadeau-kop"><svg aria-hidden="true"><use href="#cadeau"/></svg>Deze geur als cadeau</h2><p>' + esc(v.c) + '</p></section>' : '';
    var wetenHtml = weten ? '<aside class="keus-deel keus-weten" aria-labelledby="weten-kop"><h2 id="weten-kop">Handig om te weten</h2><p>' + esc(weten) + '</p></aside>' : '';
    wortel.innerHTML = bovenregel(r, p) +
      '<div class="keus"><div class="keus-links"><figure class="keus-foto">' + pack(p, true) + '</figure>' + noten(p) + '</div>' +
      '<div class="keus-rechts"><p class="rubriek">Onze eerste keuze voor ' + wie + '</p><h1 id="uitslag-kop" class="keus-naam' + naamKlasse(naam) + '" tabindex="-1">' + accent(naam) + '</h1>' +
      '<p class="keus-merk">' + esc(p.merk + ', ' + ({EDP: 'eau de parfum', EDT: 'eau de toilette', Parfum: 'parfum', 'Extrait de Parfum': 'extrait de parfum', 'Parfum Intense': 'parfum intense'}[p.concentratie] || p.concentratie)) + '</p>' + snelkoop(eerste.koop, keuze) + standaard + geur + redenen + cadeau + koopblok(eerste.koop, keuze, p.id) + wetenHtml + '</div></div>' +
      tip(u, a.budget) + anderen(u, wie) + kloonRegel(u) + ideeen(a, p) + onderkant(u, r);
    koopbalk(p, eerste.koop, keuze);
    deelKnoppen(p);
    zetKop('Onze eerste keuze voor ' + wie + ': ' + naam + ' van ' + p.merk, (v && v.z ? eersteZin(v.z) + ' ' : '') + 'Onze eerste keuze voor ' + wie + ': ' + naam + ' van ' + p.merk + '.');
    tel(a);
  }

  /* Bezoekersteller (Umami): alleen voor en budget, nooit vrije tekst. Zonder teller gebeurt er niets. */
  function tel(a) {
    try {
      M.event('uitslag', { voor: String(a.voor || 'onbekend'), budget: typeof a.budget === 'number' ? a.budget : 'geen' });
    } catch (e) { /* de teller mag nooit iets stukmaken */ }
  }

  function kopieer() {
    var knop = wortel.querySelector('[data-kopieer]');
    if (!knop) return;
    knop.addEventListener('click', function () {
      var klaar = function () { M.event('link-gekopieerd'); var oud = knop.textContent; knop.textContent = 'Gekopieerd'; setTimeout(function () { knop.textContent = oud; }, 1800); };
      var terugval = function () {
        var t = document.createElement('textarea'); t.value = location.href; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (e) { /* stil */ } t.remove(); klaar();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(klaar, terugval); else terugval();
    });
  }

  var r = A.uitAdres(location.search);
  var vraagVerhalen = CFG.verhalen && window.fetch ? fetch(CFG.verhalen).then(function (x) { return x.json(); }).catch(function () { return {}; }) : Promise.resolve({});
  Promise.all([script(CFG.engine).then(function () { return script(CFG.data); }), vraagVerhalen]).then(function (res) {
    verhalen = res[1] || {};
    A.normaliseer(r.s, window.ParfumEngine);
    bronnen = window.PP_BRONNEN;
    bronnen.parfums.forEach(function (p) { perId[p.id] = p; });
    var u = window.ParfumEngine.explain(bronnen, A.naarAntwoorden(r.s, { has: function (id) { return !!perId[id]; } }));
    toon(r, u);
    kopieer();
    var kop = document.getElementById('uitslag-kop');
    if (kop) kop.focus({ preventScroll: true });
  }).catch(function () {
    var laden = wortel.querySelector('[data-uitslag-laden]');
    if (laden) laden.textContent = 'De uitslag kon niet laden. Kijk of je internet hebt en ververs de pagina.';
  });
})();
