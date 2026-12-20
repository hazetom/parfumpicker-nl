/* Zoeken op de hele site: de logica. Geen DOM, draait ook in Node (tests/zoek.test.js). De bediening staat in zoekveld.js.
   Gegevens: assets/data/zoek.json, gemaakt door build.py (zie schrijf_zoek_json). Korte sleutels:
     { v: 1, f: "https://winkel/medias/", p: [[id, naam, merk, voor, prijsInCenten, foto], ...], g: [[titel, pad, soort], ...] }
   Later kan er een "m": { "Dior": "voor-haar/?merk=dior" } bij, een adres per merk; zoekveld.js linkt er dan naar in plaats van de geuren zelf uit te klappen.
   voor = "d" (dames, dus haar), "h" (heren, dus hem) of "u" (unisex). Prijs is 0 als het parfum nu niet te koop is. foto is leeg of
   het stuk van het adres na f. soort is "g" (gids) of "l" (lijstje). Paden staan zonder beginstreep ("parfums/dior-sauvage-edt/").
   Regels (docs/plan-indeling.md, Zoeken op de hele site): hoofdletters, accenten, apostrofs en koppeltekens tellen niet mee;
   elk woord van de zoekterm moet het begin zijn van een woord in merk of naam; volgorde: naam begint met de term, dan merk, dan de rest;
   binnen elke groep staat wat te koop is eerst. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PPZoek = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var TEKENS_SPATIE = /['\u2019\u2018\u02bc`\u00b4\u2032\u2010-\u2015\-._\u00b7&]/g;   // worden een spatie: "d'Hermès" is "d hermes"
  var TEKENS_WEG = /['\u2019\u2018\u02bc`\u00b4\u2032\u2010-\u2015\-._\u00b7&]/g;       // worden niets: "dhermes", "jeanpaul"

  /* Dezelfde regels als normalize() in engine.js (de keuzehulp), met "&" er ook uit. tests/zoek.test.js vergelijkt de twee. */
  function ontdoe(str) {
    var t = String(str == null ? '' : str).toLowerCase();
    if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    t = t.replace(/\bn\s*[\u00b0\u00ba]\s*/g, 'no ');
    t = t.replace(/\bnr\.?\s*(?=\d)/g, 'no ');
    return t;
  }
  function normaliseer(str) {
    return ontdoe(str).replace(TEKENS_SPATIE, ' ').replace(/[\u00b0\u00ba]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Dezelfde tekst, maar apostrofs en koppeltekens vallen weg in plaats van spatie te worden. Zo vindt "terre dhermes" Terre d'Hermès.
  function kaal(str) {
    return ontdoe(str).replace(TEKENS_WEG, '').replace(/[\u00b0\u00ba]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function woorden(t) { return t ? t.split(' ') : []; }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var vorig = [], i, j;
    for (j = 0; j <= b.length; j++) vorig[j] = j;
    for (i = 1; i <= a.length; i++) {
      var nu = [i];
      for (j = 1; j <= b.length; j++) {
        nu[j] = Math.min(vorig[j] + 1, nu[j - 1] + 1, vorig[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
      }
      vorig = nu;
    }
    return vorig[b.length];
  }

  // Elk woord van de term is het begin van een woord in de tekst (woorden uit beide schrijfwijzen).
  function allesBegin(termWoorden, tekstWoorden) {
    if (!termWoorden.length) return false;
    for (var i = 0; i < termWoorden.length; i++) {
      var w = termWoorden[i], gevonden = false;
      for (var j = 0; j < tekstWoorden.length; j++) {
        if (tekstWoorden[j].lastIndexOf(w, 0) === 0) { gevonden = true; break; }
      }
      if (!gevonden) return false;
    }
    return true;
  }
  function uniek(lijst) {
    var gezien = {}, uit = [];
    for (var i = 0; i < lijst.length; i++) if (!gezien[lijst[i]]) { gezien[lijst[i]] = 1; uit.push(lijst[i]); }
    return uit;
  }

  /* Het JSON-bestand omzetten naar de lijst waarmee gezocht wordt, één keer per pagina. */
  function bouwIndex(data) {
    var voorvoeg = data.f || '';
    var parfums = (data.p || []).map(function (r, i) {
      var naam = r[1], merk = r[2];
      var volA = normaliseer(merk + ' ' + naam), volB = kaal(merk + ' ' + naam);
      return {
        i: i, id: r[0], naam: naam, merk: merk, voor: r[3], prijs: r[4] || 0, teKoop: (r[4] || 0) > 0,
        foto: r[5] ? voorvoeg + r[5] : '', pad: 'parfums/' + r[0] + '/',
        naamA: normaliseer(naam), naamB: kaal(naam), merkA: normaliseer(merk), merkB: kaal(merk), volA: volA, volB: volB,
        w: uniek(woorden(volA).concat(woorden(volB))),
        sleutel: normaliseer(naam)
      };
    });
    var perMerk = {}, merken = [];
    parfums.forEach(function (p) {
      var m = perMerk[p.merkA];
      if (!m) {
        m = perMerk[p.merkA] = { naam: p.merk, a: p.merkA, b: p.merkB, w: uniek(woorden(p.merkA).concat(woorden(p.merkB))), aantal: 0, teKoop: 0, ids: [], href: (data.m || {})[p.merk] || '' };
        merken.push(m);
      }
      m.aantal++; if (p.teKoop) m.teKoop++; m.ids.push(p.i);
    });
    var gidsen = (data.g || []).map(function (r) {
      var a = normaliseer(r[0]), b = kaal(r[0]);
      return { titel: r[0], pad: r[1], soort: r[2] === 'l' ? 'lijstje' : 'gids', w: uniek(woorden(a).concat(woorden(b))) };
    });
    return { parfums: parfums, merken: merken, gidsen: gidsen };
  }

  function termVan(term) {
    var a = normaliseer(term), b = kaal(term);
    return { a: a, b: b, wa: woorden(a), wb: woorden(b), lengte: a.length };
  }

  function sorteer(lijst, rangVan) {
    // te koop eerst, binnen de groep: korte naam voor lange (Sauvage voor Sauvage Elixir), daarna alfabet
    return lijst.sort(function (x, y) {
      return rangVan(x) - rangVan(y) || (y.teKoop - x.teKoop) || (x.naamA.length - y.naamA.length) ||
        (x.sleutel < y.sleutel ? -1 : x.sleutel > y.sleutel ? 1 : x.i - y.i);
    });
  }

  function groepVan(p, t) {
    if (p.naamA.lastIndexOf(t.a, 0) === 0 || p.naamB.lastIndexOf(t.b, 0) === 0) return 0;               // de naam begint met de term
    if (p.merkA.lastIndexOf(t.a, 0) === 0 || p.merkB.lastIndexOf(t.b, 0) === 0 ||
        p.volA.lastIndexOf(t.a, 0) === 0 || p.volB.lastIndexOf(t.b, 0) === 0) return 1;                  // het merk (of merk plus naam) begint met de term
    return 2;
  }

  function parfumPast(p, t) { return allesBegin(t.wa, p.w) || allesBegin(t.wb, p.w); }

  function zoekParfums(index, t) {
    var uit = [];
    for (var i = 0; i < index.parfums.length; i++) {
      var p = index.parfums[i];
      if (parfumPast(p, t)) uit.push(p);
    }
    var rang = {};
    uit.forEach(function (p) { rang[p.id] = groepVan(p, t); });
    return sorteer(uit, function (p) { return rang[p.id]; });
  }

  function merkPast(m, t) {
    if (t.lengte < 2) return false;
    if (m.a.lastIndexOf(t.a, 0) === 0 || m.b.lastIndexOf(t.b, 0) === 0) return 1;
    if (t.lengte >= 3 && (allesBegin(t.wa, m.w) || allesBegin(t.wb, m.w))) return 2;
    return false;
  }

  function zoekMerken(index, t, max) {
    var uit = [];
    index.merken.forEach(function (m) { var r = merkPast(m, t); if (r) uit.push([r, m]); });
    uit.sort(function (x, y) { return x[0] - y[0] || y[1].aantal - x[1].aantal || (x[1].a < y[1].a ? -1 : 1); });
    return uit.slice(0, max).map(function (x) { return x[1]; });
  }

  function zoekGidsen(index, t, max) {
    return index.gidsen.filter(function (g) { return allesBegin(t.wa, g.w) || allesBegin(t.wb, g.w); }).slice(0, max);
  }

  /* De hoofdfunctie. Geeft { parfums (hooguit maxParfums), totaal (hoeveel parfums passen), merken, gidsen, leeg, bedoelJe }.
     Een merk komt alleen mee als het meer parfums heeft dan er al in de lijst staan: anders voegt "alle geuren van" niets toe. */
  function zoek(index, term, opties) {
    var o = opties || {};
    var maxP = o.maxParfums || 6, maxG = o.maxGidsen || 3, maxM = o.maxMerken || 1;
    var t = termVan(term);
    var leeg = { parfums: [], totaal: 0, merken: [], gidsen: [], leeg: true, bedoelJe: null, term: String(term == null ? '' : term).trim() };
    if (t.lengte < 2 && t.b.length < 2) return leeg;
    var alle = zoekParfums(index, t);
    var parfums = alle.slice(0, maxP);
    var merken = zoekMerken(index, t, maxM).filter(function (m) { return m.aantal > parfums.length; });
    var gidsen = zoekGidsen(index, t, maxG);
    var res = { parfums: parfums, totaal: alle.length, merken: merken, gidsen: gidsen, term: leeg.term };
    res.leeg = !parfums.length && !merken.length && !gidsen.length;
    res.bedoelJe = res.leeg ? bedoelJe(index, term) : null;
    return res;
  }

  /* Zacht zoeken, voor de 404 met de woorden uit een kapot adres ("dior sauvage edp"): wat de meeste woorden van de term haalt, wint. */
  function zoekZacht(index, term, opties) {
    var o = opties || {};
    var strikt = zoek(index, term, o);
    if (!strikt.leeg) return strikt;
    var t = termVan(term), maxP = o.maxParfums || 6;
    var beste = 0, kandidaten = [];
    index.parfums.forEach(function (p) {
      var n = 0;
      t.wa.forEach(function (w) { if (allesBegin([w], p.w)) n++; });
      if (n > beste) { beste = n; kandidaten = []; }
      if (n === beste && n > 0) kandidaten.push(p);
    });
    var rang = {};
    kandidaten.forEach(function (p) { rang[p.id] = groepVan(p, t); });
    sorteer(kandidaten, function (p) { return rang[p.id]; });
    var parfums = kandidaten.slice(0, maxP);
    return { parfums: parfums, totaal: kandidaten.length, merken: [], gidsen: [], leeg: !parfums.length, bedoelJe: null, term: strikt.term, zacht: true };
  }

  /* "Bedoel je Chanel?": de term lijkt op een merk, hooguit twee letters verschil (Levenshtein). Termen korter dan vier letters raden we niet. */
  function bedoelJe(index, term) {
    var t = termVan(term);
    var kandidaten = [t.a.replace(/ /g, '')].concat(t.wa.filter(function (w) { return w.length >= 4; }));
    var beste = null, besteAfstand = 99;
    index.merken.forEach(function (m) {
      var namen = [m.a.replace(/ /g, '')].concat(m.w.filter(function (w) { return w.length >= 4; }));
      kandidaten.forEach(function (k) {
        if (k.length < 4) return;
        var max = 2;
        namen.forEach(function (n) {
          var d = levenshtein(k, n);
          if (d > 0 && d <= max && d < besteAfstand) { besteAfstand = d; beste = m; }
        });
      });
    });
    return beste ? beste.naam : null;
  }

  /* Alle parfums van een merk (voor "Alle geuren van Dior"): te koop eerst, dan op alfabet. */
  function parfumsVanMerk(index, merkNaam) {
    var a = normaliseer(merkNaam);
    var lijst = index.parfums.filter(function (p) { return p.merkA === a; });
    return lijst.sort(function (x, y) { return (y.teKoop - x.teKoop) || (x.sleutel < y.sleutel ? -1 : x.sleutel > y.sleutel ? 1 : x.i - y.i); });
  }

  return {
    normaliseer: normaliseer, kaal: kaal, levenshtein: levenshtein, bouwIndex: bouwIndex,
    zoek: zoek, zoekZacht: zoekZacht, bedoelJe: bedoelJe, parfumsVanMerk: parfumsVanMerk
  };
});
