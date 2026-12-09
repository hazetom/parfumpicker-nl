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

  // LET OP: alles tot aan het blok "Engine v2" hieronder is de v1-engine die de wizard nog gebruikt.
  // Die functies verdwijnen in fase 5, als de wizard op explain() overgaat.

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

  /* ====================================================================================
     Engine v2: explain(bronnen, antwoorden). Zie docs/engine-contract.md.
     Eén rekenmodel voor teller, ranking en uitleg. Geen ondergrenzen, geen afronding die
     iets mooier maakt. Prijs en beschikbaarheid bepalen de groep, nooit de volgorde.
     ==================================================================================== */

  // Gewichten per criterium (staan op "Hoe het werkt").
  var GEWICHT = {gelijkenis: 5, richting: 3, karakter: 3, sterkte: 2, moment: 1, seizoen: 1};
  // Gelijkenis is glijdend: score = (ruw - ONDER) / (BOVEN - ONDER), begrensd tussen 0 en 1.
  // ONDER is de mediaan van `ruw` over alle paren, BOVEN ligt rond het hoogste procent.
  var RUW_ONDER = 0.20, RUW_BOVEN = 0.55;
  // Het woord bij de gelijkenis volgt uit de score: sterk vanaf 0,75, verwant vanaf 0,45, enige overlap vanaf 0,15.
  var NIVEAU_STERK = 0.75, NIVEAU_VERWANT = 0.45, NIVEAU_OVERLAP = 0.15;
  // Een voordelig alternatief komt alleen als tip als de gelijkenis-score minstens dit is.
  var TIP_MIN_SCORE = NIVEAU_VERWANT;   // een tip belooft dat hij erop lijkt, dus minstens 'verwant'
  // Weging van de onderdelen van de ruwe gelijkenis.
  var RUW_GEWICHT_ACCORDS = 0.35, RUW_GEWICHT_NOTEN = 0.35, RUW_GEWICHT_GROEPEN = 0.20, RUW_GEWICHT_FAMILIE = 0.10;
  // Prijsklassen: bovengrens in euro voor parfums zonder prijs.
  var KLASSE_MAX = {"€": 40, "€€": 80, "€€€": 150, "€€€€": Infinity};
  // Hoeveel parfums per groep de uitvoer meegeeft (de trechter telt altijd alles).
  var TOP_MAX = 10, ZONDER_PRIJS_MAX = 10, TIPS_MAX = 3;
  // "Weinig informatie" onder dit aantal punten.
  var WEINIG_INFO_MAX = 4;
  // Een percentage van minstens dit getal telt als "goed".
  var GOED_VANAF = 70;
  // Geurrichting: familie_hoofd en geurgroepen per richting.
  var RICHTING = {
    fris:    {familie: "Fris",       groepen: ["citrus", "aromatisch", "waterig", "groen"], bijvoeglijk: "frisse"},
    bloemig: {familie: "Bloemig",    groepen: ["bloemig"],                                 bijvoeglijk: "bloemige"},
    warm:    {familie: "Amber",      groepen: ["zoet", "amber", "kruidig"],                bijvoeglijk: "warme"},
    houtig:  {familie: "Houtachtig", groepen: ["houtig", "leer", "mos"],                   bijvoeglijk: "houtige"}
  };
  // Sterkte: klassen op de waarde van `sillage`, in volgorde van zacht naar sterk.
  var STERKTE_KLASSEN = [
    {v: "subtiel",   sillage: ["licht", "intiem"]},
    {v: "gemiddeld", sillage: ["gemiddeld"]},
    {v: "opvallend", sillage: ["sterk", "zeer sterk"]}
  ];
  var SEIZOEN_GROEPEN = {lente_zomer: {namen: ["lente", "zomer"], tekst: "lente en zomer"}, herfst_winter: {namen: ["herfst", "winter"], tekst: "herfst en winter"}};

  function r9(x){ return Math.round(x * 1e9) / 1e9; }

  function opsomming(lijst){
    if (lijst.length <= 1) return lijst.join("");
    return lijst.slice(0, -1).join(", ") + " en " + lijst[lijst.length - 1];
  }

  function uniek(lijst){
    var gezien = {}, uit = [];
    lijst.forEach(function(x){ if (!gezien[x]) { gezien[x] = true; uit.push(x); } });
    return uit;
  }

  function jaccard(a, b){
    if (!a.length && !b.length) return 0;
    var inB = {}, i, snijding = 0;
    for (i = 0; i < b.length; i++) inB[b[i]] = true;
    for (i = 0; i < a.length; i++) if (inB[a[i]]) snijding++;
    var vereniging = a.length + b.length - snijding;
    return vereniging ? snijding / vereniging : 0;
  }

  function schrijfwijze(accordMap, term){
    var t = String(term).toLowerCase();
    var m = accordMap && accordMap.accords && accordMap.accords[t];
    return m ? m.kern : t;
  }

  // Per parfum de verzamelingen waarmee de gelijkenis wordt berekend.
  function maakProfiel(p, accordMap){
    var accords = [], groepen = [], noten = [];
    (p.accords || []).forEach(function(a){
      accords.push(schrijfwijze(accordMap, a));
      var m = accordMap && accordMap.accords && accordMap.accords[String(a).toLowerCase()];
      if (m) groepen.push(m.groep);
    });
    ["noten_top", "noten_hart", "noten_basis"].forEach(function(k){
      (p[k] || []).forEach(function(n){ noten.push(schrijfwijze(accordMap, n)); });
    });
    return {accords: uniek(accords), groepen: uniek(groepen), noten: uniek(noten), familie: p.familie_hoofd};
  }

  function ruweGelijkenis(pa, pb){
    return RUW_GEWICHT_ACCORDS * jaccard(pa.accords, pb.accords) +
      RUW_GEWICHT_NOTEN * jaccard(pa.noten, pb.noten) +
      RUW_GEWICHT_GROEPEN * jaccard(pa.groepen, pb.groepen) +
      RUW_GEWICHT_FAMILIE * (pa.familie && pa.familie === pb.familie ? 1 : 0);
  }

  function gelijkenisScore(ruw){
    return Math.min(1, Math.max(0, (ruw - RUW_ONDER) / (RUW_BOVEN - RUW_ONDER)));
  }

  function niveauVoorScore(score){
    if (score >= NIVEAU_STERK) return "sterk";
    if (score >= NIVEAU_VERWANT) return "verwant";
    if (score >= NIVEAU_OVERLAP) return "overlap";
    return "geen";
  }

  // Basisnaam: de naam zonder concentratiewoorden aan het eind. "Sauvage" en "Sauvage Eau de Parfum"
  // zijn dezelfde geur, "Sauvage Elixir" niet.
  var CONC_EIND = ["extrait de parfum", "eau de parfum", "eau de toilette", "extrait", "parfum", "edp", "edt"];
  function basisNaam(naam){
    var t = normalize(naam), klaar = false;
    while (!klaar) {
      klaar = true;
      for (var i = 0; i < CONC_EIND.length; i++) {
        var c = CONC_EIND[i];
        if (t.length > c.length && t.slice(-(c.length + 1)) === " " + c) { t = t.slice(0, -(c.length + 1)); klaar = false; break; }
      }
    }
    return t;
  }

  var CONC_WOORDEN = {
    "EDT": ["edt", "eau de toilette"], "EDP": ["edp", "eau de parfum"],
    "Parfum": ["parfum"], "Extrait de Parfum": ["extrait de parfum", "extrait"], "Parfum Intense": ["parfum intense"]
  };

  // Zet de teksten in `lijkt_op` om naar id's. Een tekst met concentratie ("Bleu de Chanel EDT")
  // wijst één parfum aan; zonder concentratie alle concentraties van die naam.
  // Geeft per id de verzameling id's waar het parfum zelf naar verwijst.
  function maakLijktOpIndex(parfums){
    var perSleutel = {};
    parfums.forEach(function(p){
      var naam = normalize(p.naam), vol = normalize(p.merk + " " + p.naam);
      var conc = (CONC_WOORDEN[p.concentratie] || []).map(normalize);
      var sleutels = [naam, vol];
      conc.forEach(function(c){ sleutels.push(naam + " " + c, vol + " " + c); });
      uniek(sleutels).forEach(function(s){ (perSleutel[s] = perSleutel[s] || []).push(p); });
    });
    var naamAantalMerken = {};
    parfums.forEach(function(p){
      var n = normalize(p.naam);
      (naamAantalMerken[n] = naamAantalMerken[n] || {})[p.merk] = true;
    });
    var uit = {};
    parfums.forEach(function(p){
      var doelen = {};
      (p.lijkt_op || []).forEach(function(tekst){
        var t = normalize(tekst);
        (perSleutel[t] || []).forEach(function(q){
          // zonder merk in de tekst: alleen als de naam bij één merk hoort
          var metMerk = normalize(q.merk + " " + q.naam);
          var conclijst = (CONC_WOORDEN[q.concentratie] || []).map(normalize);
          var isVol = t === metMerk || conclijst.some(function(c){ return t === metMerk + " " + c; });
          if (!isVol && Object.keys(naamAantalMerken[normalize(q.naam)] || {}).length > 1) return;
          if (q.id !== p.id) doelen[q.id] = true;
        });
      });
      uit[p.id] = doelen;
    });
    return uit;
  }

  function maatOpVoorraad(maten){
    return (maten || []).filter(function(m){ return m.voorraad > 0 && m.prijs > 0; });
  }

  // Bereidt de bronnen eenmalig voor. Los te gebruiken voor analyses (bijvoorbeeld de verdeling van `ruw`).
  function maakIndex(bronnen){
    var parfums = bronnen.parfums, accordMap = bronnen.accordMap || {accords: {}};
    var aanbod = (bronnen.aanbod && bronnen.aanbod.parfums) || {};
    var profielen = {}, perId = {};
    parfums.forEach(function(p){ profielen[p.id] = maakProfiel(p, accordMap); perId[p.id] = p; });
    var kloon = {};
    ((bronnen.kloonmerken && bronnen.kloonmerken.merken) || []).forEach(function(m){ kloon[m] = true; });
    var teKoop = {};
    Object.keys(aanbod).forEach(function(id){
      var maten = maatOpVoorraad(aanbod[id].maten);
      if (maten.length && perId[id]) teKoop[id] = maten;
    });
    return {
      parfums: parfums, perId: perId, profielen: profielen, aanbod: aanbod, teKoop: teKoop, kloon: kloon,
      lijktOp: maakLijktOpIndex(parfums), bijgewerkt: bronnen.aanbod && bronnen.aanbod.bijgewerkt,
      winkel: bronnen.aanbod && bronnen.aanbod.winkel
    };
  }

  function gedeeldeTermen(pa, pb){
    var inB = {};
    pb.accords.forEach(function(x){ inB[x] = true; });
    var accords = pa.accords.filter(function(x){ return inB[x]; });
    var inN = {};
    pb.noten.forEach(function(x){ inN[x] = true; });
    var noten = pa.noten.filter(function(x){ return inN[x]; });
    return uniek(accords.concat(noten));
  }

  function klasseVan(sillage){
    for (var i = 0; i < STERKTE_KLASSEN.length; i++) if (STERKTE_KLASSEN[i].sillage.indexOf(sillage) > -1) return i;
    return -1;
  }

  function maakCriterium(sleutel, score, extra){
    var c = {sleutel: sleutel, gewicht: GEWICHT[sleutel], score: score, punten: r9(GEWICHT[sleutel] * score)};
    for (var k in extra) c[k] = extra[k];
    return c;
  }

  function gelijkenisCriterium(idx, p, refs){
    var beste = null;
    refs.forEach(function(r){
      var ruw = ruweGelijkenis(idx.profielen[p.id], idx.profielen[r.id]);
      var score = gelijkenisScore(ruw);
      if (!beste || score > beste.score || (score === beste.score && ruw > beste.ruw)) beste = {r: r, ruw: ruw, score: score};
    });
    var niveau = niveauVoorScore(beste.score);
    var gedeeld = gedeeldeTermen(idx.profielen[p.id], idx.profielen[beste.r.id]);
    var deelt = gedeeld.length ? ": deelt " + opsomming(gedeeld.slice(0, 3)) : "";
    var tekst;
    if (niveau === "sterk") tekst = "Sterk verwant aan " + beste.r.naam + deelt;
    else if (niveau === "verwant") tekst = "Verwant aan " + beste.r.naam + deelt;
    else if (niveau === "overlap") tekst = "Enige overlap met " + beste.r.naam + deelt;
    else tekst = gedeeld.length ? "Weinig overlap met " + beste.r.naam : "Geen gedeelde geurnoten met " + beste.r.naam;
    var c = maakCriterium("gelijkenis", beste.score, {ruw: beste.ruw, niveau: niveau, met: beste.r.id, gedeeld: gedeeld, tekst: tekst});
    return {criterium: c, ruw: beste.ruw};
  }

  function richtingCriterium(idx, p, richting){
    var def = RICHTING[richting];
    var score = 0, tekst;
    if (p.familie_hoofd === def.familie) {
      score = 1; tekst = "Hoofdrichting is " + richting;
    } else if (idx.profielen[p.id].groepen.some(function(g){ return def.groepen.indexOf(g) > -1; })) {
      score = 0.5; tekst = "Heeft ook een " + def.bijvoeglijk + " kant";
    } else {
      tekst = "Past niet bij de richting " + richting;
    }
    return maakCriterium("richting", score, {richting: richting, tekst: tekst});
  }

  function karakterCriterium(p, karakter){
    var raak = karakter.filter(function(k){ return (p.persoonlijkheid || []).indexOf(k) > -1; });
    var mis = karakter.filter(function(k){ return raak.indexOf(k) === -1; });
    var tekst = !raak.length ? "Past niet bij " + opsomming(karakter) :
      "Past bij " + opsomming(raak) + (mis.length ? ", minder bij " + opsomming(mis) : "");
    return maakCriterium("karakter", raak.length / karakter.length, {raak: raak, mis: mis, tekst: tekst});
  }

  function sterkteCriterium(p, sterkte){
    var gekozen = -1, i;
    for (i = 0; i < STERKTE_KLASSEN.length; i++) if (STERKTE_KLASSEN[i].v === sterkte) gekozen = i;
    var eigen = klasseVan(p.sillage);
    var score = 0, tekst;
    var eigenNaam = eigen > -1 ? STERKTE_KLASSEN[eigen].v : "onbekend";
    if (eigen === gekozen) { score = 1; tekst = "Heeft de sterkte die je koos: " + sterkte; }
    else if (eigen > -1 && Math.abs(eigen - gekozen) === 1) {
      score = 0.5;
      tekst = (eigen < gekozen ? "Iets minder sterk dan je zocht: " : "Iets sterker dan je zocht: ") + eigenNaam + " in plaats van " + sterkte;
    }
    else tekst = "Andere sterkte dan je zocht: " + eigenNaam + " in plaats van " + sterkte;
    return maakCriterium("sterkte", score, {sterkte: sterkte, klasse: eigenNaam, tekst: tekst});
  }

  // Hoe een moment in een zin heet ("Past bij de avond").
  var MOMENT_TEKST = {dagelijks: "dagelijks gebruik", kantoor: "kantoor", avond: "de avond", uitgaan: "uitgaan"};
  function momentCriterium(p, momenten){
    var raak = momenten.filter(function(m){ return (p.moment || []).indexOf(m) > -1; });
    var mis = momenten.filter(function(m){ return raak.indexOf(m) === -1; });
    function woord(m){ return MOMENT_TEKST[m] || m; }
    var tekst = !raak.length ? "Past niet bij " + opsomming(momenten.map(woord)) :
      "Past bij " + opsomming(raak.map(woord)) + (mis.length ? ", minder bij " + opsomming(mis.map(woord)) : "");
    return maakCriterium("moment", raak.length / momenten.length, {raak: raak, mis: mis, tekst: tekst});
  }

  function seizoenCriterium(p, seizoenen){
    var raak = seizoenen.filter(function(s){
      var g = SEIZOEN_GROEPEN[s];
      return g && g.namen.some(function(n){ return (p.seizoen || []).indexOf(n) > -1; });
    });
    var mis = seizoenen.filter(function(s){ return raak.indexOf(s) === -1; });
    var tekst = raak.length ? "Past bij " + opsomming(raak.map(function(s){ return SEIZOEN_GROEPEN[s].tekst; })) :
      "Past niet bij " + opsomming(seizoenen.map(function(s){ return SEIZOEN_GROEPEN[s] ? SEIZOEN_GROEPEN[s].tekst : s; }));
    return maakCriterium("seizoen", raak.length ? 1 : 0, {raak: raak, mis: mis, tekst: tekst});
  }

  function koopInfo(idx, p, budgetMax){
    var a = idx.aanbod[p.id], maten = idx.teKoop[p.id];
    var goedkoopste = maten.reduce(function(m, x){ return x.prijs < m.prijs || (x.prijs === m.prijs && x.ml < m.ml) ? x : m; });
    var maat = goedkoopste;
    if (budgetMax != null) {
      maat = maten.filter(function(m){ return m.prijs <= budgetMax; })
        .reduce(function(m, x){ return !m || x.ml > m.ml ? x : m; }, null) || goedkoopste;
    }
    return {
      vanaf: goedkoopste.prijs, vanafMl: goedkoopste.ml, maat: {ml: maat.ml, prijs: maat.prijs, url: maat.url},
      maten: maten.slice().sort(function(x, y){ return x.ml - y.ml; }).map(function(m){ return {ml: m.ml, prijs: m.prijs, url: m.url}; }),
      winkel: idx.winkel, bijgewerkt: idx.bijgewerkt, levertijd: a.levertijd || null
    };
  }

  function vergelijkVolgorde(x, y){
    if (x.pk !== y.pk) return y.pk - x.pk;
    if (x.rk !== y.rk) return y.rk - x.rk;
    if (x.enen !== y.enen) return y.enen - x.enen;
    var ax = normalize(x.p.merk + " " + x.p.naam), ay = normalize(y.p.merk + " " + y.p.naam);
    if (ax !== ay) return ax < ay ? -1 : 1;
    return x.p.id < y.p.id ? -1 : x.p.id > y.p.id ? 1 : 0;
  }

  function markeerGelijk(lijst){
    lijst.forEach(function(x, i){
      x.item.gelijkMetVorige = i > 0 && lijst[i - 1].pk === x.pk && lijst[i - 1].rk === x.rk && lijst[i - 1].enen === x.enen;
    });
    // gelijkeStand staat op elk parfum van een groep met gelijke stand, dus ook op het eerste
    lijst.forEach(function(x, i){
      x.item.gelijkeStand = x.item.gelijkMetVorige || (i + 1 < lijst.length && lijst[i + 1].item.gelijkMetVorige);
    });
  }

  // opties.leden: geef ook per trechterstap de id's mee (voor een beeld waarin elk parfum een punt is).
  function explain(bronnen, antwoorden, opties){
    var a = antwoorden || {};
    var idx = maakIndex(bronnen);
    var parfums = idx.parfums;
    var voorWie = a.voorWie || "alle";
    var budgetMax = a.budgetMax == null ? null : a.budgetMax;

    var refs = (a.bekendeGeurIds || []).map(function(id){ return idx.perId[id]; }).filter(Boolean).slice(0, 2);
    var refIds = {}, refNamen = {};
    refs.forEach(function(r){ refIds[r.id] = true; refNamen[normalize(r.merk + " " + r.naam)] = true; });

    // Antwoorden die als criterium meetellen.
    var karakter = (a.karakter || []).slice(0, 3);
    var momenten = a.moment || [];
    var seizoenen = (a.seizoen || []).filter(function(s){ return SEIZOEN_GROEPEN[s]; });
    var sterkte = a.sterkte && klasseNummer(a.sterkte) > -1 ? a.sterkte : null;
    var richting = a.richting && RICHTING[a.richting] ? a.richting : null;
    var maximum = 0;
    if (refs.length) maximum += GEWICHT.gelijkenis;
    if (richting) maximum += GEWICHT.richting;
    if (karakter.length) maximum += GEWICHT.karakter;
    if (sterkte) maximum += GEWICHT.sterkte;
    if (momenten.length) maximum += GEWICHT.moment;
    if (seizoenen.length) maximum += GEWICHT.seizoen;

    // 1. Pool. Eerst voor wie, dan wat apart gezet wordt, dan het budget.
    var voorWieLijst = parfums.filter(function(p){ return voorWie === "alle" || p.geslacht === voorWie || p.geslacht === "unisex"; });
    var refBasis = {};
    refs.forEach(function(r){ refBasis[r.merk + "|" + basisNaam(r.naam)] = true; });
    var zelfdeGeurLijst = [], alternatieven = [], pool = [];
    voorWieLijst.forEach(function(p){
      if (refIds[p.id]) return;
      if (refBasis[p.merk + "|" + basisNaam(p.naam)]) zelfdeGeurLijst.push(p);
      else if (a.cadeau && idx.kloon[p.merk] && (p.lijkt_op || []).length) alternatieven.push(p);
      else pool.push(p);
    });
    function inBudget(p){
      if (budgetMax == null) return true;
      if (idx.teKoop[p.id]) return idx.teKoop[p.id].some(function(m){ return m.prijs <= budgetMax; });
      return (KLASSE_MAX[p.prijsklasse] == null ? Infinity : KLASSE_MAX[p.prijsklasse]) <= budgetMax;
    }
    var binnenBudget = pool.filter(inBudget);

    // 2. Criteria en 4. volgorde.
    function maakRecord(p){
      var criteria = [], ruw = 0;
      if (refs.length) {
        var g = gelijkenisCriterium(idx, p, refs);
        criteria.push(g.criterium);
        ruw = g.ruw;
      }
      if (richting) criteria.push(richtingCriterium(idx, p, richting));
      if (karakter.length) criteria.push(karakterCriterium(p, karakter));
      if (sterkte) criteria.push(sterkteCriterium(p, sterkte));
      if (momenten.length) criteria.push(momentCriterium(p, momenten));
      if (seizoenen.length) criteria.push(seizoenCriterium(p, seizoenen));
      var punten = r9(criteria.reduce(function(s, c){ return s + c.punten; }, 0));
      // Wat in beeld staat: punten op een decimaal, naar beneden afgerond. Het percentage volgt uit
      // dat getal, zodat iedereen het kan narekenen (10,6 van 12 is 88%).
      var puntenTonen = Math.floor(punten * 10 + 1e-6) / 10;
      var percentage = maximum > 0 ? Math.floor(puntenTonen / maximum * 100 + 1e-9) : null;
      var item = {id: p.id, punten: punten, puntenTonen: puntenTonen, percentage: percentage, gelijkMetVorige: false, criteria: criteria, koop: null};
      return {p: p, item: item, pk: Math.round(punten * 1e6), rk: Math.round(ruw * 1e6),
        enen: criteria.filter(function(c){ return c.score === 1; }).length};
    }
    var top = [], zonder = [], tips = [];
    binnenBudget.forEach(function(p){
      var rec = maakRecord(p);
      if (idx.teKoop[p.id]) top.push(rec);
      else { rec.item.prijsklasse = p.prijsklasse; zonder.push(rec); }
    });
    // Tips: een alternatief waarvan de eigen lijkt_op een bekende geur noemt (een richting)
    // en waarvan de gemeten gelijkenis minstens TIP_MIN_SCORE is.
    if (a.cadeau && refs.length) {
      alternatieven.filter(inBudget).forEach(function(p){
        for (var i = 0; i < refs.length; i++) {
          if (idx.lijktOp[p.id] && idx.lijktOp[p.id][refs[i].id] &&
              gelijkenisScore(ruweGelijkenis(idx.profielen[p.id], idx.profielen[refs[i].id])) >= TIP_MIN_SCORE) {
            var rec = maakRecord(p);
            rec.item.alternatiefVoor = refs[i].id;
            rec.item.prijsklasse = p.prijsklasse;
            tips.push(rec);
            return;
          }
        }
      });
    }
    [top, zonder, tips].forEach(function(l){ l.sort(vergelijkVolgorde); markeerGelijk(l); });
    top.forEach(function(x){ x.item.koop = koopInfo(idx, x.p, budgetMax); });
    tips.forEach(function(x){ if (idx.teKoop[x.p.id]) x.item.koop = koopInfo(idx, x.p, budgetMax); });
    var zelfdeGeur = zelfdeGeurLijst.map(function(p){
      return {id: p.id, naam: p.naam, merk: p.merk, concentratie: p.concentratie, koop: idx.teKoop[p.id] ? koopInfo(idx, p, budgetMax) : null};
    }).sort(function(x, y){
      var nx = normalize(x.naam), ny = normalize(y.naam);
      return nx !== ny ? (nx < ny ? -1 : 1) : (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
    });

    var uit = {
      referenties: refs.map(function(r){ return {id: r.id, naam: r.naam, merk: r.merk}; }),
      trechter: {
        totaal: parfums.length, voorWie: voorWieLijst.length, kandidaten: pool.length,
        binnenBudget: binnenBudget.length, teKoop: top.length,
        volledig: top.filter(function(x){ return x.item.percentage === 100; }).length,
        goed: top.filter(function(x){ return x.item.percentage != null && x.item.percentage >= GOED_VANAF; }).length,
        apartGezet: {zelfdeGeur: zelfdeGeurLijst.length, alternatieven: alternatieven.length}
      },
      maximum: maximum, weinigInfo: maximum < WEINIG_INFO_MAX,
      top: top.slice(0, TOP_MAX).map(function(x){ return x.item; }),
      zonderPrijs: zonder.slice(0, ZONDER_PRIJS_MAX).map(function(x){ return x.item; }),
      tips: tips.slice(0, TIPS_MAX).map(function(x){ return x.item; }),
      zelfdeGeur: zelfdeGeur
    };
    if (opties && opties.leden) {
      var id = function(p){ return p.id; };
      uit.trechterLeden = {
        voorWie: voorWieLijst.map(id), kandidaten: pool.map(id), binnenBudget: binnenBudget.map(id),
        teKoop: top.map(function(x){ return x.p.id; }),
        goed: top.filter(function(x){ return x.item.percentage != null && x.item.percentage >= GOED_VANAF; }).map(function(x){ return x.p.id; })
      };
    }
    return uit;
  }

  function klasseNummer(v){
    for (var i = 0; i < STERKTE_KLASSEN.length; i++) if (STERKTE_KLASSEN[i].v === v) return i;
    return -1;
  }

  return {
    PRICE_RANK: PRICE_RANK, SILLAGE_OPTIONS: SILLAGE_OPTIONS, SEIZOEN_OPTIONS: SEIZOEN_OPTIONS,
    COUNTER_FLOOR: COUNTER_FLOOR, PCT_FLOOR: PCT_FLOOR, PCT_CEIL: PCT_CEIL, PCT_NO_TOP: PCT_NO_TOP,
    genderPool: genderPool, autocompletePool: autocompletePool, normalize: normalize, findMatches: findMatches, exactMatch: exactMatch, findRef: findRef,
    scoreItem: scoreItem, itemMatchesCriteria: itemMatchesCriteria, liveMatchCount: liveMatchCount,
    rankedList: rankedList, pctFor: pctFor, percentages: percentages, matchChecklist: matchChecklist,
    seizoenOverlapCount: seizoenOverlapCount, sillageBucket: sillageBucket,
    // Engine v2
    explain: explain, maakIndex: maakIndex, maakProfiel: maakProfiel, ruweGelijkenis: ruweGelijkenis, gelijkenisScore: gelijkenisScore, niveauVoorScore: niveauVoorScore, basisNaam: basisNaam,
    GEWICHT: GEWICHT, RUW_ONDER: RUW_ONDER, RUW_BOVEN: RUW_BOVEN, NIVEAU_STERK: NIVEAU_STERK, NIVEAU_VERWANT: NIVEAU_VERWANT,
    NIVEAU_OVERLAP: NIVEAU_OVERLAP, TIP_MIN_SCORE: TIP_MIN_SCORE, TOP_MAX: TOP_MAX, ZONDER_PRIJS_MAX: ZONDER_PRIJS_MAX, TIPS_MAX: TIPS_MAX
  };
});
