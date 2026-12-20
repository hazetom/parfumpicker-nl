/* Een maat kiezen op de uitslag of de parfumpagina: de prijs, de koopknop en de maattip volgen de gekozen maat,
   en ook alles met data-maat-volg (de korte prijsregel met knop bovenaan op de telefoon, en de koopbalk onderin).
   Luistert op het hele document, zodat het ook werkt voor wat de uitslag pas na het laden tekent.

   Twee regels, dezelfde als maat_voorkeur() en maat_tip() in build.py (verander ze samen):
   - voorkeur(maten, standaardMl, budget): kost een grotere fles even veel of minder dan de standaardmaat zelf, dan staat
     de grootste zo'n fles vooraf klaar, als hij binnen het budget blijft.
   - tip(maten, gekozenMl): één korte zin als een grotere fles even veel, minder of hooguit 10 procent meer kost dan een kleinere
     (kost hij meer: 'Voor € 13,19 meer krijg je de dubbele hoeveelheid: 150 ml in plaats van 75 ml.').
     Eerst vergeleken met de gekozen maat, anders het opvallendste paar. Geen tip: ''.
   maten: [{ml, prijs}], op ml of niet. Draait ook in Node (tests/maat.test.js). */
(function () {
  'use strict';
  var BIJNA = 1.10;
  var CENT = 0.005;

  function fmtMl(ml) { return String(ml).replace('.', ','); }
  function opMl(maten) { return maten.slice().sort(function (a, b) { return a.ml - b.ml; }); }
  function goedkoper(klein, groot) { return groot.prijs <= klein.prijs + CENT; }
  function bijna(klein, groot) { return groot.prijs <= klein.prijs * BIJNA + CENT; }

  function zin(groot, klein) {
    var g = fmtMl(groot.ml), k = fmtMl(klein.ml);
    if (Math.abs(groot.prijs - klein.prijs) < CENT) return 'De ' + g + ' ml kost nu even veel als de ' + k + ' ml.';
    if (groot.prijs < klein.prijs) return 'De ' + g + ' ml is nu goedkoper dan de ' + k + ' ml.';
    /* Kost hij een beetje meer: zeg hoeveel meer en wat je ervoor krijgt. Rekent in centen, net als build.py. */
    var cent = Math.round(groot.prijs * 100) - Math.round(klein.prijs * 100);
    var meer = '\u20ac\u00a0' + Math.floor(cent / 100) + ',' + ('0' + (cent % 100)).slice(-2);
    var verhouding = groot.ml / klein.ml;
    var krijg = verhouding >= 1.95 && verhouding <= 2.05 ? 'de dubbele hoeveelheid: ' : '';
    return 'Voor ' + meer + ' meer krijg je ' + krijg + g + ' ml in plaats van ' + k + ' ml.';
  }

  function voorkeur(maten, standaardMl, budget) {
    var std = maten.filter(function (x) { return x.ml === standaardMl; })[0];
    if (!std) return standaardMl;
    var lijst = opMl(maten).reverse();
    for (var i = 0; i < lijst.length; i++) {
      var groot = lijst[i];
      if (groot.ml > standaardMl && groot.prijs <= std.prijs + CENT && (budget == null || groot.prijs <= budget + CENT)) return groot.ml;
    }
    return standaardMl;
  }

  function tip(maten, gekozenMl) {
    if (!maten || maten.length < 2) return '';
    var regels = [goedkoper, bijna], r, i;
    var m = maten.filter(function (x) { return x.ml === gekozenMl; })[0];
    if (m) {
      var groter = opMl(maten).reverse().filter(function (x) { return x.ml > m.ml; });
      for (r = 0; r < regels.length; r++) for (i = 0; i < groter.length; i++) if (regels[r](m, groter[i])) return zin(groter[i], m);
    }
    var groot = opMl(maten).reverse();
    for (r = 0; r < regels.length; r++) {
      for (i = 0; i < groot.length; i++) {
        var g = groot[i], regel = regels[r];
        var kleiner = opMl(maten).filter(function (x) { return x.ml < g.ml && regel(x, g); });
        if (kleiner.length) {
          var echt = kleiner.filter(function (x) { return x.prijs > g.prijs + CENT; });
          return zin(g, (echt.length ? echt : kleiner)[0]);
        }
      }
    }
    return '';
  }

  var api = { voorkeur: voorkeur, tip: tip, zetVolgers: function () {} };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  window.PPMaat = api;

  var T = window.PPTekst;
  function euro(b) { return T ? T.euro(b) : '€\u00a0' + Number(b).toFixed(2).replace('.', ','); }
  function winkelLink(url, plek) { return window.PPMeet && plek ? window.PPMeet.winkelLink(url, plek) : url; }

  /* Zet prijs, knop en tip in het koopblok, en alles met data-maat-volg, op de gekozen maat. */
  function zetVolgers(blok) {
    if (!blok) return;
    var radios = Array.prototype.slice.call(blok.querySelectorAll('.maat input'));
    if (!radios.length) return;
    var maten = radios.map(function (r) { return { ml: Number(r.dataset.ml), prijs: Number(r.dataset.bedrag), url: r.dataset.url, inp: r }; });
    var gekozen = maten.filter(function (m) { return m.inp.checked; })[0] || maten[0];
    var goedkoopste = maten.reduce(function (a, x) { return x.prijs < a.prijs || (x.prijs === a.prijs && x.ml < a.ml) ? x : a; });

    var prijs = blok.querySelector('.prijs');
    if (prijs) {
      prijs.textContent = euro(gekozen.prijs) + ' ';
      var klein = document.createElement('small');
      klein.textContent = fmtMl(gekozen.ml) + ' ml';
      prijs.append(klein);
    }
    var knop = blok.querySelector('[data-maat-knop]');
    if (knop && gekozen.url) knop.href = gekozen.url;
    var tipEl = blok.querySelector('[data-maat-tip]');
    if (tipEl) { var t = tip(maten, gekozen.ml); if (tipEl.textContent !== t) tipEl.textContent = t; }

    Array.prototype.forEach.call(document.querySelectorAll('[data-maat-volg]'), function (v) {
      Array.prototype.forEach.call(v.querySelectorAll('[data-volg-prijs]'), function (el) {
        var vanaf = el.dataset.volgPrijs === 'regel' && maten.length > 1 && gekozen.ml === goedkoopste.ml ? 'Vanaf ' : '';
        el.innerHTML = vanaf + '<b>' + euro(gekozen.prijs) + '</b> ' + (el.dataset.volgPrijs === 'regel' ? 'voor ' : '') + fmtMl(gekozen.ml) + ' ml';
      });
      Array.prototype.forEach.call(v.querySelectorAll('[data-volg-ook]'), function (el) {
        var anders = gekozen.ml !== goedkoopste.ml;
        el.textContent = anders ? 'De ' + fmtMl(goedkoopste.ml) + ' ml kost ' + euro(goedkoopste.prijs) + '.' : '';
        el.hidden = !anders;
      });
      Array.prototype.forEach.call(v.querySelectorAll('[data-volg-knop]'), function (a) {
        if (gekozen.url) a.href = winkelLink(gekozen.url, a.dataset.plek);
      });
    });
  }
  api.zetVolgers = zetVolgers;

  document.addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp || !inp.matches || !inp.matches('.maat input')) return;
    var blok = inp.closest('[data-koop]');
    if (!blok) return;
    zetVolgers(blok);
    if (window.PPMeet) window.PPMeet.event('maat-gekozen', { ml: Number(inp.dataset.ml) });
  });
})();
