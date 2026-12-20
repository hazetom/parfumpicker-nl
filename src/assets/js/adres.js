/* De antwoorden van de keuzehulp en hun plek in het adres. Gedeeld door de wizard op de Home en de uitslag.
   Een antwoord dat nog niet gegeven is, is undefined. "Weet ik niet" is een echt antwoord:
     karakter [] en moment [] (zonder seizoen), sterkte 'weetniet', geurWeetNiet true.
   Budget: een getal (de stappen uit ParfumEngine.BUDGET_STAPPEN), null voor "maakt niet uit". */
(function () {
  'use strict';
  var KARAKTERS = ['zelfverzekerd', 'elegant', 'fris', 'warm', 'modern', 'gedurfd', 'verfijnd', 'speels', 'klassiek', 'mysterieus', 'sportief', 'stoer'];
  var RICHTINGEN = ['fris', 'bloemig', 'warm', 'houtig'];
  var STERKTES = ['subtiel', 'gemiddeld', 'opvallend'];
  var MOMENTEN = ['dagelijks', 'kantoor', 'avond', 'uitgaan'];
  var SEIZOENEN = ['lente_zomer', 'herfst_winter'];
  var AANTAL = 6;

  function leeg() {
    return { voor: undefined, wie: undefined, geuren: [], geurWeetNiet: false, richting: undefined,
      karakter: undefined, sterkte: undefined, moment: undefined, seizoen: [], budget: undefined };
  }
  function lijstUit(v, toegestaan) { return v ? v.split(',').filter(function (x) { return toegestaan.indexOf(x) > -1; }) : []; }

  /* Leest een adres (location.search). Geeft { s: toestand, stap: 1..6 | 'rekenen' | 'uitkomst' | null }. */
  function uitAdres(zoek) {
    var q = new URLSearchParams(zoek);
    var s = leeg();
    if (['haar', 'hem', 'zelf'].indexOf(q.get('voor')) > -1) s.voor = q.get('voor');
    if (s.voor === 'zelf' && ['dames', 'heren', 'alle'].indexOf(q.get('wie')) > -1) s.wie = q.get('wie');
    var g = q.get('geur');
    if (g === 'weetniet') s.geurWeetNiet = true;
    else if (g) {
      // Een parfum dat een ander adres kreeg (data/doorverwijzingen.json) werkt ook in oude links: dezelfde geur onder het nieuwe id.
      var alias = (window.PP_CONFIG && window.PP_CONFIG.idAlias) || {};
      s.geuren = g.split(',').filter(function (x) { return /^[a-z0-9-]+$/.test(x); }).map(function (x) { return alias[x] || x; })
        .filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(0, 2);
    }
    var r = q.get('richting');
    if (s.geurWeetNiet && RICHTINGEN.indexOf(r) > -1) s.richting = r;
    var k = q.get('karakter');
    if (k === 'weetniet') s.karakter = [];
    else if (k) { var kl = lijstUit(k, KARAKTERS).slice(0, 3); if (kl.length) s.karakter = kl; }
    var st = q.get('sterkte');
    if (st === 'weetniet' || STERKTES.indexOf(st) > -1) s.sterkte = st;
    var m = q.get('moment');
    if (m === 'weetniet') s.moment = [];
    else if (m) { var ml = lijstUit(m, MOMENTEN); if (ml.length) s.moment = ml; }
    s.seizoen = lijstUit(q.get('seizoen'), SEIZOENEN);
    var b = q.get('budget');
    if (b === 'geen') s.budget = null;
    else if (b && isFinite(Number(b)) && Number(b) > 0) s.budget = Number(b);   // oude adressen (30, 75, 150): zie normaliseer()
    var p = q.get('stap');
    var stap = null;
    if (p === 'uitkomst' || p === 'rekenen') stap = p;
    else if (p) stap = Math.min(AANTAL, Math.max(1, parseInt(p, 10) || 1));
    return { s: s, stap: stap };
  }

  /* Zet een oud budget (30, 75, 150) om naar de dichtstbijzijnde stap van de engine. Sinds 20 december 2026 zijn 40 en 50 echte stappen. */
  function normaliseer(s, engine) {
    if (typeof s.budget === 'number' && engine && engine.budgetNaarStap) s.budget = engine.budgetNaarStap(s.budget);
    return s;
  }

  /* De toestand als query (zonder vraagteken). stap is optioneel: de uitslag heeft er geen. */
  function naarQuery(s, stap) {
    var q = new URLSearchParams();
    if (s.voor) q.set('voor', s.voor);
    if (s.voor === 'zelf' && s.wie) q.set('wie', s.wie);
    if (s.geuren.length) q.set('geur', s.geuren.join(','));
    else if (s.geurWeetNiet) q.set('geur', 'weetniet');
    if (s.geurWeetNiet && s.richting) q.set('richting', s.richting);
    if (s.karakter) q.set('karakter', s.karakter.length ? s.karakter.join(',') : 'weetniet');
    if (s.sterkte) q.set('sterkte', s.sterkte);
    if (s.moment) q.set('moment', s.moment.length ? s.moment.join(',') : 'weetniet');
    if (s.seizoen.length) q.set('seizoen', s.seizoen.join(','));
    if (s.budget !== undefined) q.set('budget', s.budget === null ? 'geen' : String(s.budget));
    if (stap) q.set('stap', String(stap));
    return q.toString().replace(/%2C/g, ',');
  }

  /* De antwoorden in de vorm van het engine-contract (docs/engine-contract.md). */
  function naarAntwoorden(s, bekend) {
    var ids = s.geuren.slice(0, 2);
    if (bekend) ids = ids.filter(function (id) { return bekend.has ? bekend.has(id) : bekend[id]; });
    return {
      voorWie: s.voor === 'haar' ? 'dames' : s.voor === 'hem' ? 'heren' : s.wie || 'alle',
      bekendeGeurIds: ids,
      richting: !ids.length && s.geurWeetNiet && RICHTINGEN.indexOf(s.richting) > -1 ? s.richting : null,
      karakter: (s.karakter || []).slice(0, 3),
      sterkte: STERKTES.indexOf(s.sterkte) > -1 ? s.sterkte : null,
      moment: (s.moment || []).slice(),
      seizoen: s.seizoen.slice(),
      budgetMax: s.budget == null ? null : s.budget,
      cadeau: s.voor !== 'zelf'
    };
  }

  /* Is vraag n beantwoord? Ook "weet ik niet" telt. */
  var beantwoord = {
    1: function (s) { return !!s.voor; },
    2: function (s) { return s.geuren.length > 0 || s.geurWeetNiet; },
    3: function (s) { return !!s.karakter; },
    4: function (s) { return !!s.sterkte; },
    5: function (s) { return !!s.moment || s.seizoen.length > 0; },
    6: function (s) { return s.budget !== undefined; }
  };
  function eersteOpen(s) {
    for (var i = 1; i <= AANTAL; i++) if (!beantwoord[i](s)) return i;
    return null;
  }

  window.PPAdres = { AANTAL: AANTAL, KARAKTERS: KARAKTERS, leeg: leeg, uitAdres: uitAdres, naarQuery: naarQuery, naarAntwoorden: naarAntwoorden,
    normaliseer: normaliseer, beantwoord: beantwoord, eersteOpen: eersteOpen };
})();
