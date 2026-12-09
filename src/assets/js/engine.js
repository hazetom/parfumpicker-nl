/* ParfumEngine: de matching-logica van ParfumPicker. Pure functies, geen DOM,
   geen globale state. Data en antwoorden gaan als parameters naar binnen.
   `a` (antwoorden) heeft de vorm van de wizard-state: geslacht, bekendeGeur,
   persoonlijkheid[], sillage, moment[], seizoen[], budget, bekendeGeurId.
   Browser: window.ParfumEngine. Node: require("./engine.js"). */
(function(root, factory){
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ParfumEngine = api;
})(typeof window !== "undefined" ? window : this, function(){
  "use strict";

  var PRICE_RANK = {"€":1,"€€":2,"€€€":3,"€€€€":4};
  var SILLAGE_OPTIONS = [
    {v:"subtiel", l:"Liever subtiel", match:["licht","intiem"]},
    {v:"gemiddeld", l:"Gemiddeld, hoeft niet op te vallen", match:["gemiddeld"]},
    {v:"opvallend", l:"Mag goed opvallen", match:["sterk","zeer sterk"]},
    {v:"geen_voorkeur", l:"Maakt me niet uit", match:null}
  ];
  var SEIZOEN_OPTIONS = [
    {v:"lente_zomer", l:"Lente / Zomer", match:["lente","zomer"]},
    {v:"herfst_winter", l:"Herfst / Winter", match:["herfst","winter"]}
  ];
  // Scoregewichten (punten per overeenkomst).
  var W_PERSOONLIJKHEID = 2, W_SILLAGE = 2, W_MOMENT = 1, W_SEIZOEN = 1, W_ACCORD = 1.2, W_LIJKT_OP = 4;
  // Ondergrens van de teller en ondergrens van het percentage (bestaand gedrag).
  var COUNTER_FLOOR = 6, PCT_FLOOR = 45, PCT_CEIL = 100, PCT_NO_TOP = 60;

  function sillageBucket(a){
    return SILLAGE_OPTIONS.filter(function(o){ return o.v === a.sillage; })[0] || null;
  }

  function seizoenOverlapCount(a, item){
    var n = 0;
    (a.seizoen || []).forEach(function(sKey){
      var bucket = SEIZOEN_OPTIONS.filter(function(o){ return o.v === sKey; })[0];
      if (bucket && item.seizoen.some(function(s){ return bucket.match.indexOf(s) > -1; })) n += W_SEIZOEN;
    });
    return n;
  }

  function genderPool(data, a){
    if (!a.geslacht || a.geslacht === "unisex") return data;
    return data.filter(function(p){ return p.geslacht === a.geslacht; });
  }

  // Voor "ken je al een geur": mag ook unisex tonen naast het gekozen geslacht.
  function autocompletePool(data, a){
    if (!a.geslacht || a.geslacht === "unisex") return data;
    return data.filter(function(p){ return p.geslacht === a.geslacht || p.geslacht === "unisex"; });
  }

  // Zoektermen en namen vergelijkbaar maken: kleine letters, accenten weg, apostrofs,
  // streepjes en punten als spatie, "n°", "nr" en "no." als "no", dubbele spaties samen.
  function normalize(str){
    var t = String(str == null ? "" : str).toLowerCase();
    if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    t = t.replace(/\bn\s*[\u00b0\u00ba]\s*/g, "no ");
    t = t.replace(/\bnr\.?\s*(?=\d)/g, "no ");
    t = t.replace(/['\u2019\u2018\u02bc`\u00b4\u2032\u2010-\u2015\-._\u00b7]/g, " ");
    t = t.replace(/[\u00b0\u00ba]/g, " ");
    return t.replace(/\s+/g, " ").trim();
  }

  function matchesQuery(q, qNoSpace, p){
    var naam = normalize(p.naam), vol = normalize(p.merk + " " + p.naam);
    return naam.indexOf(q) > -1 || vol.indexOf(q) > -1 ||
      naam.replace(/ /g, "").indexOf(qNoSpace) > -1 || vol.replace(/ /g, "").indexOf(qNoSpace) > -1;
  }

  function findMatches(query, limit, pool){
    var q = normalize(query);
    if (!q) return [];
    var qNoSpace = q.replace(/ /g, "");
    var out = [];
    for (var i = 0; i < pool.length && out.length < limit; i++) {
      if (matchesQuery(q, qNoSpace, pool[i])) out.push(pool[i]);
    }
    return out;
  }

  // Exacte (genormaliseerde) match op naam, of merk plus naam, binnen de autocomplete-pool.
  function exactMatch(data, a, query){
    var q = normalize(query);
    if (!q) return null;
    var pool = autocompletePool(data, a);
    for (var i = 0; i < pool.length; i++) {
      if (normalize(pool[i].naam) === q || normalize(pool[i].merk + " " + pool[i].naam) === q) return pool[i];
    }
    return null;
  }

  // De referentiegeur is alleen wat de bezoeker expliciet koos (a.bekendeGeurId); er wordt niet geraden.
  function findRef(data, a){
    if (!a.bekendeGeurId) return null;
    var pool = autocompletePool(data, a);
    for (var i = 0; i < pool.length; i++) if (pool[i].id === a.bekendeGeurId) return pool[i];
    return null;
  }

  function scoreItem(a, item, ref){
    var score = 0;
    (a.persoonlijkheid || []).forEach(function(t){ if (item.persoonlijkheid.indexOf(t) > -1) score += W_PERSOONLIJKHEID; });
    var bucket = sillageBucket(a);
    if (bucket && bucket.match && bucket.match.indexOf(item.sillage) > -1) score += W_SILLAGE;
    (a.moment || []).forEach(function(m){ if (item.moment.indexOf(m) > -1) score += W_MOMENT; });
    score += seizoenOverlapCount(a, item);
    if (ref && ref.id !== item.id) {
      var overlap = item.accords.filter(function(x){ return ref.accords.indexOf(x) > -1; }).length;
      score += overlap * W_ACCORD;
      if ((item.lijkt_op||[]).some(function(n){ return n.toLowerCase().indexOf(ref.naam.toLowerCase())>-1; })) score += W_LIJKT_OP;
    }
    return score;
  }

  // Elk criterium is een harde AND-filter (meerdere keuzes binnen een criterium
  // tellen als OR). De bekende geur telt hier bewust niet mee.
  function itemMatchesCriteria(a, item){
    var pers = a.persoonlijkheid || [], mom = a.moment || [], sz = a.seizoen || [];
    if (pers.length && !pers.some(function(t){ return item.persoonlijkheid.indexOf(t) > -1; })) return false;
    if (a.sillage && a.sillage !== "geen_voorkeur") {
      var bucket = sillageBucket(a);
      if (bucket && bucket.match && bucket.match.indexOf(item.sillage) === -1) return false;
    }
    if (mom.length && !mom.some(function(m){ return item.moment.indexOf(m) > -1; })) return false;
    if (sz.length && seizoenOverlapCount(a, item) === 0) return false;
    return true;
  }

  function liveMatchCount(data, a){
    var pool = genderPool(data, a);
    if (a.budget) {
      var budgetRank = PRICE_RANK[a.budget] || 4;
      pool = pool.filter(function(p){ return PRICE_RANK[p.prijsklasse] <= budgetRank; });
    }
    var count = 0;
    for (var i = 0; i < pool.length; i++) {
      if (itemMatchesCriteria(a, pool[i])) count++;
    }
    return Math.max(count, Math.min(COUNTER_FLOOR, pool.length));
  }

  // Gesorteerde lijst parfums (hoogste score eerst; gelijke score houdt bestandsvolgorde).
  function rankedList(data, a){
    var budgetRank = PRICE_RANK[a.budget] || 4;
    var ref = findRef(data, a);
    var pool = genderPool(data, a).filter(function(p){ return PRICE_RANK[p.prijsklasse] <= budgetRank; });
    pool = pool.map(function(p){ return {p:p, s: scoreItem(a, p, ref)}; });
    pool.sort(function(x,y){ return y.s - x.s; });
    return pool.map(function(x){ return x.p; });
  }

  // Percentage t.o.v. de topscore.
  function pctFor(score, topScore){
    return topScore > 0 ? Math.max(PCT_FLOOR, Math.min(PCT_CEIL, Math.round((score/topScore)*100))) : PCT_NO_TOP;
  }

  // Score en percentage per parfum in een gerangschikte lijst.
  function percentages(a, all, ref){
    var topScore = all.length ? scoreItem(a, all[0], ref) : 0;
    return all.map(function(p){
      var s = scoreItem(a, p, ref);
      return {id: p.id, score: s, pct: pctFor(s, topScore)};
    });
  }

  function matchChecklist(a, p){
    var bucket = sillageBucket(a);
    var overlap = (a.persoonlijkheid || []).filter(function(t){ return p.persoonlijkheid.indexOf(t)>-1; });
    var momentOverlap = (a.moment || []).filter(function(m){ return p.moment.indexOf(m)>-1; });
    return [
      {label: overlap.length ? "sluit aan bij " + overlap.join(", ") : "past bij je persoonlijkheid", on: overlap.length > 0},
      {label: "heeft de sterkte die je zocht", on: !!(bucket && bucket.match && bucket.match.indexOf(p.sillage) > -1)},
      {label: "past bij hoe je 'm wil dragen", on: momentOverlap.length > 0},
      {label: "past bij het seizoen dat je koos", on: seizoenOverlapCount(a, p) > 0}
    ];
  }

  return {
    PRICE_RANK: PRICE_RANK, SILLAGE_OPTIONS: SILLAGE_OPTIONS, SEIZOEN_OPTIONS: SEIZOEN_OPTIONS,
    COUNTER_FLOOR: COUNTER_FLOOR, PCT_FLOOR: PCT_FLOOR, PCT_CEIL: PCT_CEIL, PCT_NO_TOP: PCT_NO_TOP,
    genderPool: genderPool, autocompletePool: autocompletePool, normalize: normalize, findMatches: findMatches, exactMatch: exactMatch, findRef: findRef,
    scoreItem: scoreItem, itemMatchesCriteria: itemMatchesCriteria, liveMatchCount: liveMatchCount,
    rankedList: rankedList, pctFor: pctFor, percentages: percentages, matchChecklist: matchChecklist,
    seizoenOverlapCount: seizoenOverlapCount, sillageBucket: sillageBucket
  };
});
