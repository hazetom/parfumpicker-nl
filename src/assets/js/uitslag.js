/* /uitslag/: de schil van de uitslag. Leest de antwoorden uit het adres (dezelfde als in de wizard), vraagt
   ParfumEngine.explain() om de uitslag en toont de eerste keuze. Zijn er geen antwoorden, dan staat de lijst `bekend` er.
   Alle getallen, namen en zinnen komen uit explain(). Een volgende bouwer maakt de rest van de uitslag af. */
(function () {
  'use strict';
  var A = window.PPAdres, CFG = window.PP_CONFIG || {};
  var wortel = document.querySelector('[data-uitslag]');
  if (!wortel) return;
  var kopEl = document.getElementById('uitslag-kop');
  var labelEl = wortel.querySelector('[data-uitslag-label]');
  var ladenEl = wortel.querySelector('[data-uitslag-laden]');

  var el = function (tag, cls, tekst) { var n = document.createElement(tag); if (cls) n.className = cls; if (tekst != null) n.textContent = tekst; return n; };
  var euro = function (v) { return '€ ' + Number(v).toFixed(2).replace('.', ','); };
  var parfumUrl = function (id) { return CFG.base + 'parfums/' + id + '/index.html'; };
  function script(src) { return new Promise(function (ok, mis) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mis; document.head.append(s); }); }

  function pack(id, naam, merk, foto) {
    var p = el('span', 'pack');
    if (foto) {
      var img = el('img'); img.src = foto; img.width = 954; img.height = 1192; img.alt = naam + ' van ' + merk;
      img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', function () { p.classList.add('geen-foto'); });
      p.append(img);
    } else p.classList.add('geen-foto');
    var terug = el('span', 'pack-terug'); terug.setAttribute('aria-hidden', 'true');
    terug.innerHTML = '<svg viewBox="0 0 60 90" class="pack-fles"><use href="#fles"/></svg>';
    terug.append(el('span', 'pack-naam', naam), el('span', 'pack-merk', merk));
    p.append(terug);
    return p;
  }
  function koopknop(koop, winkel) {
    var a = el('a', 'knop knop-groot', 'Bekijk bij ' + winkel);
    a.href = koop.maat.url; a.target = '_blank'; a.rel = 'sponsored nofollow noopener';
    return a;
  }

  function toon(r, u, bronnen) {
    var a = r.s;
    var wie = a.voor === 'haar' ? 'haar' : a.voor === 'hem' ? 'hem' : null;
    var perId = {}; bronnen.parfums.forEach(function (p) { perId[p.id] = p; });
    var foto = function (id) { var x = bronnen.aanbod && bronnen.aanbod.parfums && bronnen.aanbod.parfums[id]; return x && x.foto; };
    var winkel = (bronnen.aanbod && bronnen.aanbod.winkel) || '';
    var eerste = u.top[0];
    ladenEl.remove();
    // Niets of bijna niets ingevuld, of niets te koop: een paar bekende geuren en de vraag om één ding te vertellen.
    if (!u.maximum || !eerste) {
      labelEl.textContent = 'Een paar bekende geuren';
      kopEl.textContent = u.maximum ? 'Hier vonden we nu niets voor' : 'Vertel ons nog één ding';
      wortel.append(el('p', 'lede', u.maximum ? 'Probeer een hoger budget, of kijk eens naar deze bekende geuren.' : 'Dan zoeken we gerichter. Tot dat moment: dit zijn geuren die veel mensen mooi vinden.'));
      var ul = el('ul', 'flessen flessen--raster'); ul.setAttribute('role', 'list');
      (u.bekend || []).forEach(function (b) {
        var p = perId[b.id] || {};
        var li = el('li'), l = el('a', 'fles'); l.href = parfumUrl(b.id);
        l.append(pack(b.id, b.naam, b.merk, foto(b.id)), el('span', 'fles-merk', b.merk), el('span', 'fles-naam', b.naam),
          el('span', 'fles-prijs', b.koop ? 'vanaf ' + euro(b.koop.vanaf) : ''));
        li.append(l); ul.append(li);
      });
      wortel.append(ul);
      wortel.append(el('p', 'uitslag-terug'));
      var t = wortel.lastChild; var l2 = el('a', 'knop', 'Vul nog iets in'); l2.href = CFG.home + '?' + A.naarQuery(a, 5); t.append(l2);
      return;
    }
    var p = perId[eerste.id];
    labelEl.textContent = wie ? 'Onze eerste keuze voor ' + wie : 'Onze eerste keuze';
    kopEl.textContent = p.naam;
    var rij = el('div', 'uitslag-eerste');
    var links = el('div', 'uitslag-foto'); links.append(pack(p.id, p.naam, p.merk, foto(p.id)));
    var rechts = el('div', 'uitslag-tekst');
    rechts.append(el('p', 'uitslag-merk', p.merk + ', ' + p.concentratie));
    if (eerste.redenen && eerste.redenen.length) {
      var rl = el('ul', 'uitslag-redenen'); eerste.redenen.forEach(function (z) { rl.append(el('li', '', z)); });
      rechts.append(rl);
    }
    if (eerste.goedOmTeWeten) rechts.append(el('p', 'uitslag-weten', eerste.goedOmTeWeten));
    if (eerste.koop) {
      var k = el('div', 'uitslag-koop');
      k.append(el('p', 'uitslag-prijs', euro(eerste.koop.maat.prijs) + ' voor ' + eerste.koop.maat.ml + ' ml'), koopknop(eerste.koop, winkel), el('p', 'uitslag-klein', CFG.commissie));
      rechts.append(k);
    }
    var meer = el('p', 'uitslag-terug');
    var pagina = el('a', 'lees-link', 'Meer over ' + p.naam); pagina.href = parfumUrl(p.id);
    var aanpassen = el('a', 'lees-link', 'Antwoorden aanpassen'); aanpassen.href = CFG.home + '?' + A.naarQuery(a, 6);
    meer.append(pagina, aanpassen);
    rechts.append(meer);
    rij.append(links, rechts);
    wortel.append(rij);
    document.title = p.naam + ': onze eerste keuze | ParfumPicker.nl';
  }

  var r = A.uitAdres(location.search);
  script(CFG.engine).then(function () { return script(CFG.data); }).then(function () {
    A.normaliseer(r.s, window.ParfumEngine);
    var bronnen = window.PP_BRONNEN;
    var perId = {}; bronnen.parfums.forEach(function (p) { perId[p.id] = p; });
    var u = window.ParfumEngine.explain(bronnen, A.naarAntwoorden(r.s, { has: function (id) { return !!perId[id]; } }));
    toon(r, u, bronnen);
    kopEl.focus({ preventScroll: true });
  }).catch(function () {
    ladenEl.textContent = 'De uitslag kon niet laden. Controleer je verbinding en ververs de pagina.';
  });
})();
