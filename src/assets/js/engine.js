/* ParfumEngine: de matching-logica van ParfumPicker. Pure functies, geen DOM,
   geen globale state. Data en antwoorden gaan als parameters naar binnen.
   Hoofdfunctie: explain(bronnen, antwoorden), zie docs/engine-contract.md.
   Browser: window.ParfumEngine. Node: require("./engine.js"). */
(function(root, factory){
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ParfumEngine = api;
})(typeof window !== "undefined" ? window : this, function(){
  "use strict";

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

  /* ====================================================================================
     Engine v2: explain(bronnen, antwoorden). Zie docs/engine-contract.md.
     Eén rekenmodel voor teller, ranking en uitleg. Geen ondergrenzen, geen afronding die
     iets mooier maakt. Prijs en beschikbaarheid bepalen de groep, nooit de volgorde.
     ==================================================================================== */

  // Gewichten per criterium (staan op "Hoe het werkt").
  // Seizoen telt sinds 20 december 2026 voor 3 (was 1): een wintergeur als eerste keuze voor de zomer viel te vaak (docs/nacht/seizoen-meting.md).
  var GEWICHT = {gelijkenis: 6, richting: 3, karakter: 3, sterkte: 2, moment: 1, seizoen: 3};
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
  // Hoeveel punten de eerste keuze lager mag staan dan de beste, als de beste met een antwoord botst (zie botsing()).
  var MARGE_ZWAAR = 3, MARGE_LICHT = 0;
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
    // Glijdend: bij één gekozen seizoensgroep het aandeel van de eigen seizoenen van het parfum dat in die groep valt.
    // Lente en zomer bij een vraag om de zomer is 1, herfst en lente is 0,5, herfst en winter is 0. Beide groepen gekozen: 1 als er een past.
    var score = raak.length ? 1 : 0;
    if (raak.length && seizoenen.length === 1) {
      var eigen = (p.seizoen || []).filter(function(n){ return SEIZOEN_GROEPEN.lente_zomer.namen.indexOf(n) > -1 || SEIZOEN_GROEPEN.herfst_winter.namen.indexOf(n) > -1; });
      var binnen = eigen.filter(function(n){ return SEIZOEN_GROEPEN[seizoenen[0]].namen.indexOf(n) > -1; }).length;
      score = eigen.length ? r9(binnen / eigen.length) : 1;
    }
    var tekst = raak.length ? "Past bij " + opsomming(raak.map(function(s){ return SEIZOEN_GROEPEN[s].tekst; })) :
      "Past niet bij " + opsomming(seizoenen.map(function(s){ return SEIZOEN_GROEPEN[s] ? SEIZOEN_GROEPEN[s].tekst : s; }));
    return maakCriterium("seizoen", score, {raak: raak, mis: mis, tekst: tekst});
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

  /* ====================================================================================
     Ronde 3: zinnen, keuzes en tips. Alle tekst volgt docs/stem.md: spreektaal, geen
     getallen of punten, geen em-dash. Zie "Uitbreiding ronde 3" in docs/engine-contract.md.
     ==================================================================================== */

  // Budgetstappen van de wizard (euro). "Maakt niet uit" is null en staat er niet bij.
  // Sinds 20 december 2026 ook 40 en 50: wie weinig wil uitgeven, kreeg anders een te dure eerste keuze.
  var BUDGET_STAPPEN = [40, 50, 60, 80, 100];

  // Zet een oud budget (30, 75, 150, "80") om naar de dichtstbijzijnde stap; bij gelijke afstand de lagere. Onder de laagste stap
  // wordt het de laagste stap (de uitslag zegt dat erbij). Boven de hoogste stap (en leeg of onbekend) is "maakt niet uit", dus null.
  function budgetNaarStap(budget){
    if (budget == null || budget === "") return null;
    var b = Number(budget);
    if (!isFinite(b) || b <= 0) return null;
    var hoogste = BUDGET_STAPPEN[BUDGET_STAPPEN.length - 1];
    if (b > hoogste) return null;
    var beste = BUDGET_STAPPEN[0];
    BUDGET_STAPPEN.forEach(function(s){ if (Math.abs(s - b) < Math.abs(beste - b)) beste = s; });
    return beste;
  }

  // Bijvoeglijke woorden per geurgroep uit accord-map.json: p = los ("fris"), a = voor een zelfstandig naamwoord ("frisse").
  var GROEP_BIJV = {
    citrus: {p: "fris", a: "frisse"}, aromatisch: {p: "fris", a: "frisse"}, waterig: {p: "zilt", a: "zilte"},
    groen: {p: "groen", a: "groene"}, bloemig: {p: "bloemig", a: "bloemige"}, fruitig: {p: "fruitig", a: "fruitige"},
    zoet: {p: "zoet", a: "zoete"}, kruidig: {p: "kruidig", a: "kruidige"}, houtig: {p: "houtig", a: "houtige"},
    amber: {p: "warm", a: "warme"}, muskus: {p: "poederig", a: "poederige"}, leer: {p: "leerachtig", a: "leerachtige"},
    mos: {p: "aards", a: "aardse"}
  };
  // Eigenschappen die de bezoeker koos (persoonlijkheid), met de vorm voor "het ...".
  var KARAKTER_A = {
    gedurfd: "gedurfde", zelfverzekerd: "zelfverzekerde", stoer: "stoere", warm: "warme", fris: "frisse",
    klassiek: "klassieke", modern: "moderne", elegant: "elegante", verfijnd: "verfijnde",
    mysterieus: "mysterieuze", sportief: "sportieve", speels: "speelse"
  };
  var RICHTING_TEKST = {fris: {p: "fris", a: "frisse", i: "fris"}, bloemig: {p: "bloemig", a: "bloemige", i: "bloemigs"}, warm: {p: "warm", a: "warme", i: "warms"}, houtig: {p: "houtig", a: "houtige", i: "houtigs"}};
  var MOMENT_ZIN = {dagelijks: "een gewone dag", kantoor: "een werkdag", avond: "een avond", uitgaan: "een avond uit"};
  var SEIZOEN_ZIN = {lente_zomer: "als het buiten warm is", herfst_winter: "als het buiten koud is"};
  var STERKTE_NAAM = ["subtiel", "gemiddeld", "opvallend"];
  var FAMILIE_BIJV = {Fris: {p: "fris", a: "frisse"}, Bloemig: {p: "bloemig", a: "bloemige"}, Amber: {p: "warm", a: "warme"}, Houtachtig: {p: "houtig", a: "houtige"}};
  var FAMILIE_LABEL = {Fris: "Iets frisser", Bloemig: "Iets bloemiger", Amber: "Iets warmer", Houtachtig: "Iets houtiger"};

  function hoofdletter(t){ return t.charAt(0).toUpperCase() + t.slice(1); }

  // Een naam in een zin: geen losse streepjes als leesteken.
  function zinNaam(t){ return String(t).replace(/\s+[-–—]+\s+/g, ": ").replace(/[–—]/g, ","); }

  // Naam van een bekende geur zoals je hem uitspreekt: zonder concentratiewoorden aan het eind.
  function sprekNaam(naam){
    var t = zinNaam(naam).trim(), klaar = false;
    while (!klaar) {
      klaar = true;
      for (var i = 0; i < CONC_EIND.length; i++) {
        var c = CONC_EIND[i], lc = t.toLowerCase();
        if (t.length > c.length && lc.slice(-(c.length + 1)) === " " + c) { t = t.slice(0, -(c.length + 1)).trim(); klaar = false; break; }
      }
    }
    return t;
  }

  function hash(t){
    var h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h;
  }
  // Deterministische keuze: zelfde parfum en criterium geven altijd dezelfde zin.
  function kies(vormen, id, sleutel){ return vormen[hash(id + "|" + sleutel) % vormen.length]; }

  // Voornaamwoorden. s = onderwerp, z = bezittelijk, o = na een voorzetsel ("naast hem"), w = wie je omschreef ("je omschreef jezelf").
  // De geur zelf is altijd "het" of "deze", nooit "hij" (docs/stem.md).
  function voornaamwoorden(a){
    if (a.cadeau === false) return {s: "je", z: "je", o: "je", w: "jezelf"};
    if (a.voorWie === "heren") return {s: "hij", z: "zijn", o: "hem", w: "hem"};
    if (a.voorWie === "dames") return {s: "ze", z: "haar", o: "haar", w: "haar"};
    return {s: "diegene", z: "diens", o: "diegene", w: "diegene"};
  }
  // "Houdt hij van", maar "Houd je van".
  function houdtVan(v){ return v.s === "je" ? "Houd je van" : "Houdt " + v.s + " van"; }

  // Wat ze delen, in de volgorde van de bekende geur: wat die het meest typeert, eerst.
  // Bij een losse verwantschap noemen we er maar één, zodat we niets beloven wat er niet is.
  function geurBijvoeglijk(idx, p, refId, max){
    var inP = {}, uit = [], gezien = {};
    idx.profielen[p.id].groepen.forEach(function(g){ inP[g] = true; });
    idx.profielen[refId].groepen.forEach(function(g){
      if (!inP[g] || !GROEP_BIJV[g] || gezien[GROEP_BIJV[g].p]) return;
      gezien[GROEP_BIJV[g].p] = true;
      uit.push(GROEP_BIJV[g]);
    });
    return uit.slice(0, max || 2);
  }
  function metEn(lijst, sleutel){ return opsomming(lijst.map(function(x){ return x[sleutel]; })); }

  function eigenschappen(lijst){
    // "gedurfds en klassieks": iets + eigenschap met een s erachter.
    return opsomming(lijst.map(function(k){ return /s$/.test(k) ? k : k + "s"; }));
  }
  function eigenschappenAttr(lijst){ return opsomming(lijst.map(function(k){ return KARAKTER_A[k] || k + "e"; })); }

  // De zinnen klinken als een vriend die zegt welke hij zou nemen, en waarom (docs/stem.md).
  function zinGelijkenis(c, ctx){
    var ref = ctx.perId[c.met], N = sprekNaam(ref.naam), v = ctx.v, S = v.s;
    var bij = geurBijvoeglijk(ctx.idx, ctx.p, c.met, c.niveau === "sterk" ? 2 : 1);
    var heeft = bij.length > 0, A = heeft ? metEn(bij, "a") : "", Ap = heeft ? metEn(bij, "p") : "";
    var vormen;
    if (c.niveau === "sterk") {
      vormen = heeft ? [
        hoofdletter(S) + " draagt " + N + ", en deze heeft datzelfde " + A + ".",
        "Deze komt dicht bij " + N + ", met datzelfde " + A + ".",
        "Wie " + N + " kent, herkent hier meteen het " + A + ".",
        houdtVan(v) + " " + N + ", dan zit je hier goed: het is net zo " + Ap + ".",
        "Dit gaat bijna dezelfde kant op als " + N + ": net zo " + Ap + ".",
        "Staat " + N + " al in de kast, dan ruik je hier veel van terug: ook " + Ap + "."
      ] : [
        hoofdletter(S) + " draagt " + N + ", en deze zit er heel dicht bij.",
        "Deze komt heel dicht bij " + N + ".",
        "Wie " + N + " kent, herkent hier veel in.",
        "Deze ligt dicht tegen " + N + " aan.",
        houdtVan(v) + " " + N + ", dan voelt deze meteen vertrouwd.",
        "Dicht bij " + N + ", maar wel een eigen geur."
      ];
    } else {
      vormen = heeft ? [
        "Net als " + N + " heeft deze een " + A + " kant, maar verder is het een eigen geur.",
        "Er zit iets van " + N + " in: ook " + Ap + ", maar niet hetzelfde.",
        "Ken je " + N + ", dan herken je hier het " + A + ". De rest is anders.",
        "Een beetje familie van " + N + ": ook " + Ap + ", maar net anders.",
        "Je herkent " + N + " in het " + A + ", al gaat deze net een andere kant op.",
        "Het " + A + " van " + N + " zit er ook in, maar deze doet er iets eigens mee."
      ] : [
        "Deze heeft iets van " + N + ", maar gaat een eigen kant op.",
        "Er zit iets van " + N + " in, al is het geen kopie.",
        "Deze zit in de buurt van " + N + ", maar is niet hetzelfde.",
        "Een beetje familie van " + N + ", maar net anders.",
        "Je kunt " + N + " er een beetje in terugvinden, maar het blijft een andere geur."
      ];
    }
    return kies(vormen, ctx.p.id, "gelijkenis");
  }

  function zinKarakter(c, ctx){
    var vormen;
    if (c.score >= 1) {
      var X = eigenschappen(c.raak), Xp = opsomming(c.raak);
      vormen = [
        "Je zocht iets " + X + ". Dat is deze.",
        "Je omschreef " + ctx.v.w + " als " + Xp + ", en zo is deze geur ook.",
        hoofdletter(Xp) + ", zei je. Dat past precies bij deze geur.",
        "Je wilde iets " + X + ", en daar zit je met deze goed.",
        "Vraag je om iets " + X + " in een flesje, dan kom je hier uit.",
        "Precies wat je beschreef: " + Xp + "."
      ];
    } else {
      var Aa = eigenschappenAttr(c.raak);
      vormen = [
        "Deze heeft het " + Aa + " dat je zocht.",
        "Het " + Aa + " dat je noemde, zit er duidelijk in.",
        "Je noemde iets " + eigenschappen(c.raak) + ". Dat ruik je hier terug.",
        "Je ruikt er het " + Aa + " in, waar je om vroeg.",
        "Vooral het " + Aa + " dat je noemde, past bij deze geur.",
        "Van wat je noemde, zit vooral het " + Aa + " erin."
      ];
    }
    return kies(vormen, ctx.p.id, "karakter");
  }

  function zinSterkte(c, ctx){
    var S = ctx.v.s, O = ctx.v.o;
    var vormen = {
      opvallend: [
        "Je wilde dat het opvalt, en dat doet deze: je ruikt het als " + S + " binnenkomt.",
        "Mensen ruiken het nog even als " + S + " voorbijloopt.",
        "Opvallend mocht, en dat is deze ook.",
        "Je ruikt het op een paar stappen afstand, zoals je wilde.",
        "Deze blijft even hangen in de kamer, zoals je vroeg."
      ],
      gemiddeld: [
        "Niet te veel en niet te weinig, precies wat je vroeg.",
        "Je ruikt het goed, maar het vult niet de hele kamer.",
        "Van dichtbij ruik je het goed, verderop wat minder.",
        "Je merkt het, zonder dat het opdringerig wordt.",
        "Je ruikt het wel, maar het is nooit te veel.",
        "Sterk genoeg om op te vallen, zacht genoeg om elke dag te dragen."
      ],
      subtiel: [
        "Je ruikt het alleen van dichtbij, zoals je wilde.",
        "Heel rustig: alleen wie naast " + O + " staat, ruikt het.",
        "Rustig, en alleen van dichtbij te ruiken. Dat zocht je.",
        "Alleen wie vlakbij komt, ruikt het.",
        "Het blijft op de achtergrond, zoals je vroeg.",
        "Zacht, en vooral fijn van dichtbij."
      ]
    }[c.sterkte];
    return kies(vormen, ctx.p.id, "sterkte");
  }

  function zinRichting(c, ctx){
    var r = RICHTING_TEKST[c.richting], vormen;
    if (c.score >= 1) {
      vormen = [
        "Een echte " + r.a + " geur, zoals je vroeg.",
        "Je vroeg om iets " + r.i + ", en deze is " + r.p + " van begin tot eind.",
        "Deze is door en door " + r.p + ", precies de kant die je koos.",
        "Helemaal " + r.p + ", zoals je het bedoelde.",
        "Je wilde iets " + r.i + ". Dit is het.",
        "Van het begin tot het eind een " + r.a + " geur."
      ];
    } else {
      // Half raak: de geur hoort bij een andere familie en heeft er een kant van wat je koos. Dat zeggen we eerlijk, met wat hij
      // vooral is, en niet alsof hij "het houtige dat je zocht" is (audit 20 december 2026: zo'n zin stond bij een citrusgeur).
      var eigen = FAMILIE_BIJV[ctx.p.familie_hoofd];
      vormen = eigen ? [
        "Vooral een " + eigen.a + " geur, met ook een " + r.a + " kant.",
        "Het is vooral " + eigen.p + ", maar er zit ook iets " + r.i + " in.",
        "Geen echte " + r.a + " geur, maar wel met een " + r.a + " kant. Verder vooral " + eigen.p + "."
      ] : [
        "Deze heeft ook een " + r.a + " kant, maar is niet alleen " + r.p + ".",
        "Ook " + r.p + ", maar niet alleen dat."
      ];
    }
    return kies(vormen, ctx.p.id, "richting");
  }

  // Moment en seizoen samen in één zin waar dat kan.
  function zinMomentSeizoen(m, s, ctx){
    var M = m ? m.raak.map(function(x){ return MOMENT_ZIN[x] || x; }).join(" of ") : "";
    var Sx = "";
    if (s) Sx = s.raak.length > 1 ? "het hele jaar door" : SEIZOEN_ZIN[s.raak[0]];
    var vormen;
    if (m && s) vormen = [
      "Op zijn best op " + M + " " + Sx + ".",
      "Doet het goed op " + M + " " + Sx + ".",
      "Een geur voor " + M + " " + Sx + ".",
      "Mooi voor " + M + " " + Sx + ".",
      "Draag het op " + M + ", " + Sx + "."
    ];
    else if (m) vormen = [
      "Op zijn best op " + M + ".",
      "Doet het goed op " + M + ", zoals je zocht.",
      "Een geur voor " + M + ".",
      "Mooi voor " + M + ".",
      "Past goed bij " + M + "."
    ];
    else if (s.raak.length > 1) vormen = [
      "Je kunt het in elk seizoen dragen.",
      "Mooi in elk seizoen."
    ];
    else vormen = [
      "Doet het goed " + Sx + ".",
      "Een geur voor " + Sx + ".",
      "Op zijn best " + Sx + ".",
      "Mooi " + Sx + ".",
      "Past bij de tijd van het jaar die je koos."
    ];
    return kies(vormen, ctx.p.id, "momentseizoen");
  }

  function maakRedenen(criteria, ctx){
    var perSleutel = {};
    criteria.forEach(function(c){ perSleutel[c.sleutel] = c; });
    var zinnen = [];
    function voeg(punten, volgorde, tekst){ zinnen.push({punten: punten, volgorde: volgorde, tekst: tekst}); }
    criteria.forEach(function(c, i){
      if (c.sleutel === "moment" || c.sleutel === "seizoen" || c.score < 0.5) return;
      if (c.sleutel === "gelijkenis") { if (c.niveau === "sterk" || c.niveau === "verwant") voeg(c.punten, i, zinGelijkenis(c, ctx)); }
      else if (c.sleutel === "karakter") voeg(c.punten, i, zinKarakter(c, ctx));
      else if (c.sleutel === "sterkte") { if (c.score >= 1) voeg(c.punten, i, zinSterkte(c, ctx)); }
      else if (c.sleutel === "richting") voeg(c.punten, i, zinRichting(c, ctx));
    });
    var m = perSleutel.moment && perSleutel.moment.score >= 0.5 ? perSleutel.moment : null;
    var s = perSleutel.seizoen && perSleutel.seizoen.score > 0.5 ? perSleutel.seizoen : null;   // half in het seizoen is geen reden
    if (m || s) voeg((m ? m.punten : 0) + (s ? s.punten : 0), 99, zinMomentSeizoen(m, s, ctx));
    zinnen.sort(function(x, y){ return y.punten !== x.punten ? y.punten - x.punten : x.volgorde - y.volgorde; });
    return zinnen.slice(0, 3).map(function(z){ return z.tekst; });
  }

  // Eén zin die de aankoop raakt, of null. Volgorde: sterkte, seizoen, naam die op de bekende geur lijkt.
  function maakGoedOmTeWeten(criteria, ctx){
    var i, c;
    for (i = 0; i < criteria.length; i++) {
      c = criteria[i];
      if (c.sleutel === "sterkte" && c.score === 0.5) {
        var eigen = STERKTE_NAAM.indexOf(c.klasse), gekozen = STERKTE_NAAM.indexOf(c.sterkte);
        return eigen > gekozen ? "Deze is wat steviger dan je vroeg. Eén keer spuiten is genoeg." : "Deze is wat zachter dan je vroeg. Spuit gerust wat extra.";
      }
    }
    for (i = 0; i < criteria.length; i++) {
      c = criteria[i];
      if (c.sleutel === "seizoen" && c.score === 0 && (ctx.p.seizoen || []).length) {
        var koud = ctx.p.seizoen.some(function(n){ return n === "herfst" || n === "winter"; });
        var warm = ctx.p.seizoen.some(function(n){ return n === "lente" || n === "zomer"; });
        if (koud && !warm) return "Deze is op zijn best in de kou. Op een warme zomerdag is het wat zwaar.";
        if (warm && !koud) return "Deze is op zijn best als het warm is. In de kou is het wat licht.";
      }
    }
    var eigenBasis = ctx.p.merk + "|" + basisNaam(ctx.p.naam);
    for (i = 0; i < ctx.refs.length; i++) {
      var r = ctx.refs[i];
      if (r.merk !== ctx.p.merk) continue;
      var pb = basisNaam(ctx.p.naam), rb = basisNaam(r.naam);
      if (eigenBasis !== r.merk + "|" + rb && (pb.indexOf(rb + " ") === 0 || rb.indexOf(pb + " ") === 0)) {
        return "Niet te verwarren met " + sprekNaam(r.naam) + ": de naam lijkt erop, maar het is een andere geur.";
      }
    }
    return null;
  }

  // Waar de zin van maakGoedOmTeWeten over gaat, in dezelfde volgorde: "sterkte" en "seizoen" gaan tegen een antwoord in,
  // "naam" niet. Los gehouden van de zinnen zelf, zodat de teksten kunnen veranderen zonder dat deze regel verschuift.
  function wetenSoort(criteria, ctx){
    var i, c;
    for (i = 0; i < criteria.length; i++) if (criteria[i].sleutel === "sterkte" && criteria[i].score === 0.5) return "sterkte";
    for (i = 0; i < criteria.length; i++) {
      c = criteria[i];
      if (c.sleutel === "seizoen" && c.score === 0 && (ctx.p.seizoen || []).length) {
        var koud = ctx.p.seizoen.some(function(n){ return n === "herfst" || n === "winter"; });
        var warm = ctx.p.seizoen.some(function(n){ return n === "lente" || n === "zomer"; });
        if (koud !== warm) return "seizoen";
      }
    }
    return maakGoedOmTeWeten(criteria, ctx) ? "naam" : null;
  }

  // De antwoorden als korte labels, zoals in data/weten-tegen.json: "sterkte:subtiel", "moment:kantoor", "seizoen:lente_zomer".
  // Seizoen alleen bij één gekozen groep: wie beide kiest, wil het hele jaar.
  function antwoordLabels(sterkte, momenten, seizoenen){
    var uit = {};
    if (sterkte) uit["sterkte:" + sterkte] = true;
    momenten.forEach(function(m){ uit["moment:" + m] = true; });
    if (seizoenen.length === 1) uit["seizoen:" + seizoenen[0]] = true;
    return uit;
  }

  // Botst dit parfum met een antwoord? Zwaar: het seizoen past helemaal niet, de sterkte zit twee stappen naast de wens, of het
  // geurverhaal zegt zelf iets dat tegen een antwoord ingaat (data/weten-tegen.json). Licht: de sterkte zit één stap ernaast; de engine
  // schrijft dan een "Goed om te weten" over de sterkte. Geeft {zwaar: label of null, licht: true of false}.
  function botsing(item, criteria, ctx, labels, verhaalTegen){
    var zwaar = null, licht = false, i;
    for (i = 0; i < criteria.length; i++) {
      var c = criteria[i];
      if (c.sleutel === "seizoen" && c.score === 0 && (ctx.p.seizoen || []).length) zwaar = zwaar || "seizoen";
      if (c.sleutel === "sterkte" && c.score === 0) zwaar = zwaar || "sterkte";
      if (c.sleutel === "sterkte" && c.score === 0.5) licht = true;
    }
    var tegen = verhaalTegen && verhaalTegen[item.id] && verhaalTegen[item.id].tegen || [];
    for (i = 0; i < tegen.length && !zwaar; i++) if (labels[tegen[i]]) zwaar = tegen[i];
    return {zwaar: zwaar, licht: licht};
  }

  // Een eerste keuze die één stap naast de gekozen sterkte zit, krijgt geen zin dat hij "steviger dan je vroeg" is: een stap
  // ernaast telt half en gaat niet tegen de wens in. Wel een tip over het spuiten, zodat hij uitkomt zoals gevraagd.
  function sterkteTip(criteria, id){
    for (var i = 0; i < criteria.length; i++) {
      var c = criteria[i];
      if (c.sleutel !== "sterkte" || c.score !== 0.5) continue;
      var steviger = STERKTE_NAAM.indexOf(c.klasse) > STERKTE_NAAM.indexOf(c.sterkte);
      return kies(steviger ? [
        "Eén keer spuiten is genoeg: deze heeft niet veel nodig.",
        "Begin met één keer spuiten. Meer heeft deze niet nodig."
      ] : [
        "Een keer extra spuiten mag gerust, dan ruik je het beter.",
        "Spuit gerust wat royaler, dan komt het beter uit."
      ], id, "sterktetip");
    }
    return null;
  }

  function sterkteKlasseVan(p){ return klasseVan(p.sillage); }

  function gelijkenisVan(item){
    for (var i = 0; i < item.criteria.length; i++) if (item.criteria[i].sleutel === "gelijkenis") return item.criteria[i];
    return null;
  }

  // De eerste keuze en twee of drie echt andere opties, elk met een label.
  function maakKeuzes(top, ctx){
    var gekozenKlasse = ctx.sterkte ? klasseNummer(ctx.sterkte) : -1;
    var richtingFamilie = ctx.richting && RICHTING[ctx.richting] ? RICHTING[ctx.richting].familie : null;
    if (!top.length) return {eerste: null, anderen: []};
    var eerste = top[0], pe = ctx.perId[eerste.id];
    var geEerste = gelijkenisVan(eerste);
    var basisEerste = pe.merk + "|" + basisNaam(pe.naam);
    var gebruikt = {}, gebruikteBasis = {}, anderen = [];
    gebruikteBasis[basisEerste] = true;
    var kandidaten = top.slice(1, 10).filter(function(it){
      var p = ctx.perId[it.id];
      return !!it.koop && p.merk + "|" + basisNaam(p.naam) !== basisEerste;
    });
    // Andere keuzes die zwaar met een antwoord botsen (seizoen, sterkte of hun eigen verhaal) komen pas aan bod als het zonder
    // hen niet lukt om er twee te vinden. Verder blijft de volgorde van de ranking.
    if (ctx.zwaar) kandidaten = kandidaten.filter(function(it){ return !ctx.zwaar[it.id]; }).concat(kandidaten.filter(function(it){ return ctx.zwaar[it.id]; }));
    // Bij de vaste lijst (standaardkeuzes) komen de andere keuzes alleen uit die lijst.
    if (ctx.alleen) kandidaten = kandidaten.filter(function(it){ return ctx.alleen[it.id]; });
    function label(it){
      var p = ctx.perId[it.id], vrij = function(l){ return l && !gebruikt[l]; };
      var opties = [], g = gelijkenisVan(it);
      if (g && geEerste && g.score - geEerste.score >= 0.15) opties.push("Lijkt meer op " + sprekNaam(ctx.perId[g.met].naam));
      if (p.familie_hoofd !== pe.familie_hoofd && FAMILIE_LABEL[p.familie_hoofd] && (!richtingFamilie || p.familie_hoofd === richtingFamilie)) opties.push(FAMILIE_LABEL[p.familie_hoofd]);
      var k1 = sterkteKlasseVan(p), k0 = sterkteKlasseVan(pe);
      if (k1 > -1 && k0 > -1 && k1 !== k0 && (gekozenKlasse < 0 || Math.abs(k1 - gekozenKlasse) <= Math.abs(k0 - gekozenKlasse))) opties.push(k1 < k0 ? "Iets zachter" : "Iets steviger");
      if (it.koop.vanaf <= eerste.koop.vanaf * 0.85) opties.push("Voordeliger");
      for (var i = 0; i < opties.length; i++) if (vrij(opties[i])) return opties[i];
      return null;
    }
    kandidaten.forEach(function(it){
      if (anderen.length >= 3) return;
      var p = ctx.perId[it.id], b = p.merk + "|" + basisNaam(p.naam);
      if (gebruikteBasis[b]) return;
      var l = label(it);
      if (!l) return;
      gebruikt[l] = true; gebruikteBasis[b] = true;
      anderen.push({id: it.id, label: l});
    });
    var aanvul = ["Past ook goed", "Ook het bekijken waard"], vulling = 0;
    kandidaten.forEach(function(it){
      if (anderen.length >= 2) return;
      var p = ctx.perId[it.id], b = p.merk + "|" + basisNaam(p.naam);
      if (gebruikteBasis[b]) return;
      gebruikteBasis[b] = true;
      anderen.push({id: it.id, label: aanvul[vulling++]});
    });
    return {eerste: eerste.id, anderen: anderen};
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
    var v = voornaamwoorden(a);
    var maximum = 0;
    if (refs.length) maximum += GEWICHT.gelijkenis;
    if (richting) maximum += GEWICHT.richting;
    if (karakter.length) maximum += GEWICHT.karakter;
    if (sterkte) maximum += GEWICHT.sterkte;
    if (momenten.length) maximum += GEWICHT.moment;
    if (seizoenen.length) maximum += GEWICHT.seizoen;

    // 1. Pool. Eerst voor wie, dan wat apart gezet wordt, dan het budget.
    // Bij "alle" met bekende geuren van één geslacht (geen unisex) bepaalt dat geslacht de pool. Het voornaamwoord blijft.
    var poolGeslacht = voorWie;
    if (voorWie === "alle" && refs.length && refs.every(function(r){ return r.geslacht === refs[0].geslacht && r.geslacht !== "unisex"; })) poolGeslacht = refs[0].geslacht;
    var voorWieLijst = parfums.filter(function(p){ return poolGeslacht === "alle" || p.geslacht === poolGeslacht || p.geslacht === "unisex"; });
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
    var labels = antwoordLabels(sterkte, momenten, seizoenen);
    var verhaalTegen = bronnen.wetenTegen && bronnen.wetenTegen.parfums;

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
      var ctx = {p: p, idx: idx, perId: idx.perId, refs: refs, v: v};
      var item = {id: p.id, punten: punten, puntenTonen: puntenTonen, percentage: percentage, gelijkMetVorige: false, criteria: criteria, koop: null,
        redenen: maakRedenen(criteria, ctx), goedOmTeWeten: maakGoedOmTeWeten(criteria, ctx), wetenSoort: wetenSoort(criteria, ctx)};
      return {p: p, item: item, pk: Math.round(punten * 1e6), rk: Math.round(ruw * 1e6),
        enen: criteria.filter(function(c){ return c.score === 1; }).length,
        botsing: botsing(item, criteria, ctx, labels, verhaalTegen)};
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
    // De eerste keuze gaat niet tegen een antwoord in (zie botsing() en docs/nacht/seizoen-meting.md). Botst de beste zwaar, dan wordt
    // de hoogste zonder botsing de eerste keuze als die hooguit MARGE_ZWAAR punten lager staat, en anders de hoogste zonder zware
    // botsing binnen die marge. Botst de beste licht, dan alleen een parfum zonder botsing dat hooguit MARGE_LICHT lager staat: zoveel
    // kost een stap naast de sterkte. De rest van de lijst blijft op volgorde.
    var verschoven = null;
    function zoekEerste(mag, marge){
      for (var vi = 1; vi < top.length; vi++) {
        if (top[0].item.punten - top[vi].item.punten > marge + 1e-9) return -1;
        if (mag(top[vi].botsing)) return vi;
      }
      return -1;
    }
    if (top.length && (top[0].botsing.zwaar || top[0].botsing.licht)) {
      var b0 = top[0].botsing, schoon = function(b){ return !b.zwaar && !b.licht; };
      var plek = zoekEerste(schoon, b0.zwaar ? MARGE_ZWAAR : MARGE_LICHT);
      if (plek < 0 && b0.zwaar) plek = zoekEerste(function(b){ return !b.zwaar; }, MARGE_ZWAAR);
      if (plek < 0 && b0.zwaar) plek = zoekEerste(function(b){ return !b.zwaar; }, Infinity);
      if (plek > 0) {
        verschoven = {id: top[plek].p.id, plaats: plek, minder: Math.max(0, r9(top[0].item.punten - top[plek].item.punten)), botsing: b0.zwaar || "sterkte half"};
        top.unshift(top.splice(plek, 1)[0]);
        markeerGelijk(top);
      }
    }
    if (top.length && top[0].botsing.licht) { top[0].item.goedOmTeWeten = sterkteTip(top[0].item.criteria, top[0].p.id); top[0].item.wetenSoort = "sterktetip"; }
    var standaard = maakStandaard(bronnen.standaardkeuzes, top, {refs: refs, richting: richting, karakter: karakter, sterkte: sterkte,
      seizoenen: seizoenen, momenten: momenten, voorWie: voorWie, budgetMax: budgetMax, cadeau: a.cadeau !== false});
    if (standaard) {
      verschoven = null;
      top = standaard.recs.concat(top.filter(function(x){ return !standaard.ids[x.p.id]; }));
      markeerGelijk(top);
    }
    var zwaarBotsend = {};
    top.forEach(function(x){ if (x.botsing.zwaar) zwaarBotsend[x.p.id] = true; });
    top.forEach(function(x){ x.item.koop = koopInfo(idx, x.p, budgetMax); });
    tips.forEach(function(x){ if (idx.teKoop[x.p.id]) x.item.koop = koopInfo(idx, x.p, budgetMax); });
    // Een tip net boven het budget: lijkt duidelijk meer op de bekende geur dan de eerste keuze.
    var tipBovenBudget = null;
    if (budgetMax != null && refs.length) {
      var eersteGel = top.length ? top[0].item.criteria[0].score : 0, besteTip = null;
      pool.forEach(function(p){
        var maten = idx.teKoop[p.id];
        if (!maten || inBudget(p)) return;
        var vanaf = Math.min.apply(null, maten.map(function(m){ return m.prijs; }));
        if (vanaf <= budgetMax || vanaf > budgetMax * 1.6) return;
        var rec = maakRecord(p), g = rec.item.criteria[0];
        if (g.score < NIVEAU_STERK || g.score < eersteGel + 0.25) return;
        if (!besteTip || g.score > besteTip.g.score || (g.score === besteTip.g.score && vergelijkVolgorde(rec, besteTip.rec) < 0)) besteTip = {rec: rec, g: g};
      });
      if (besteTip) {
        tipBovenBudget = besteTip.rec.item;
        tipBovenBudget.koop = koopInfo(idx, besteTip.rec.p, budgetMax);
        tipBovenBudget.tekst = "Mag het iets meer zijn? " + zinNaam(besteTip.rec.p.merk + " " + besteTip.rec.p.naam) + " lijkt het meest op wat " + (v.s === "je" ? "je" : v.s) + " al draagt.";
      }
    }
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
      zelfdeGeur: zelfdeGeur,
      keuzes: null,
      standaard: standaard ? {lijst: standaard.lijst, stap: standaard.stap, tekst: standaard.tekst} : null,
      tipBovenBudget: tipBovenBudget,
      eersteVerschoven: verschoven,
      bekend: maakBekend(bronnen.top10, voorWie, idx, refIds, inBudget, budgetMax, top)
    };
    var topItems = top.slice(0, TOP_MAX).map(function(x){ return x.item; });
    var keuzeCtx = {perId: idx.perId, sterkte: sterkte, richting: richting, zwaar: zwaarBotsend};
    if (standaard) {
      uit.keuzes = maakKeuzes(topItems, Object.assign({alleen: standaard.ids}, keuzeCtx));
      if (uit.keuzes.anderen.length < 2) uit.keuzes = maakKeuzes(topItems, keuzeCtx);
    } else uit.keuzes = maakKeuzes(topItems, keuzeCtx);
    // Lijkt een andere keuze of de tip meer op de bekende geur, zeg dan eerlijk waarom deze toch eerst staat.
    // Die zin komt als laatste: eerst wat er goed is aan deze geur, dan pas de verwijzing naar de rest.
    if (refs.length && top.length && uit.keuzes.eerste) {
      var e = top[0].item, eg = e.criteria[0];
      var dichter = !!tipBovenBudget || uit.keuzes.anderen.some(function(k){ return /^Lijkt meer op /.test(k.label); });
      if (dichter && eg && eg.sleutel === "gelijkenis" && eg.niveau !== "sterk" && idx.perId[eg.met]) {
        var naamRef = sprekNaam(idx.perId[eg.met].naam);
        e.redenen = e.redenen.filter(function(r){ return r.indexOf(naamRef) < 0; }).slice(0, 2).concat([kies([
          "Er zijn geuren die nog meer op " + naamRef + " lijken, maar deze past het best bij al je andere antwoorden.",
          "Wil je zo dicht mogelijk bij " + naamRef + " blijven, kijk dan hieronder. Deze past het best bij de rest van wat je vertelde."
        ], e.id, "waaromeerste")]);
      }
    }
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

  /* Niets of bijna niets ingevuld (geen bekende geur, richting, karakter of sterkte; moment en seizoen mogen): dan kiest de engine
     uit een vaste, met de hand gekozen lijst (data/standaardkeuzes.json) in plaats van uit een ranking waarin bijna alles gelijk
     staat. Lijst per voor wie (haar, hem, mezelf) en budgetstap; daarna de lijsten van de andere stappen van dezelfde voor wie, voor
     het geval er een wegvalt. Alleen wat in `top` staat (te koop, binnen budget, in de pool). Op volgorde van de lijst; zijn moment
     of seizoen ingevuld, dan eerst op die punten (bij gelijke punten blijft de lijstvolgorde), en de eerste botst niet zwaar als het
     anders kan. Geeft null als er niets overblijft: dan geldt het oude gedrag. */
  var STANDAARD_FAMILIE = {
    Fris: ["Fris en helder: een geur die bijna iedereen fijn vindt.", "Een frisse geur, en die valt bij bijna iedereen goed."],
    Bloemig: ["Zacht bloemig, zonder zwaar te worden. Daar houden veel mensen van.", "Bloemig en licht, een geur die bij veel mensen goed valt."],
    Amber: ["Warm, maar niet zwaar: een geur die veel mensen mooi vinden.", "Een warme geur die niet overheerst, en die veel mensen graag ruiken."],
    Houtachtig: ["Houtig en rustig, en makkelijk om elke dag te dragen.", "Een rustige houtige geur waar weinig mensen een hekel aan hebben."]
  };
  function maakStandaard(lijsten, top, a){
    if (!lijsten || a.refs.length || a.richting || a.karakter.length || a.sterkte) return null;
    var lijst = a.voorWie === "dames" ? "haar" : a.voorWie === "heren" ? "hem" : "mezelf";
    var stap = budgetNaarStap(a.budgetMax);
    stap = stap == null ? "geen" : String(stap);
    var perLijst = lijsten[lijst] || {};
    var volgorde = [stap].concat(BUDGET_STAPPEN.map(String).concat(["geen"]).filter(function(x){ return x !== stap; }));
    var inTop = {}, gezien = {}, recs = [];
    top.forEach(function(x){ inTop[x.p.id] = x; });
    volgorde.forEach(function(k){
      (perLijst[k] || []).forEach(function(id){ if (inTop[id] && !gezien[id]) { gezien[id] = true; recs.push(inTop[id]); } });
    });
    if (!recs.length) return null;
    var plek = {};
    recs.forEach(function(x, i){ plek[x.p.id] = i; });
    recs.sort(function(x, y){ return y.pk !== x.pk ? y.pk - x.pk : plek[x.p.id] - plek[y.p.id]; });
    if (recs[0].botsing.zwaar) {
      for (var i = 1; i < recs.length; i++) if (!recs[i].botsing.zwaar) { recs.unshift(recs.splice(i, 1)[0]); break; }
    }
    var ids = {};
    recs.forEach(function(x){
      ids[x.p.id] = true;
      var eigen = kies(STANDAARD_FAMILIE[x.p.familie_hoofd] || STANDAARD_FAMILIE.Fris, x.p.id, "standaard");
      var extra = a.cadeau ? ["Een bekende naam, en dat maakt het als cadeau makkelijk."] : [];
      x.item.redenen = [eigen].concat(x.item.redenen, extra).slice(0, 3);
    });
    var niets = !a.seizoenen.length && !a.momenten.length;
    var tekst = niets ?
      "Je liet de vragen open. Daarom kozen we uit geuren die bij heel veel mensen goed vallen: bekende namen, niet te zwaar en niet te zoet." :
      "Je vertelde nog weinig. Daarom kozen we uit geuren die bij heel veel mensen goed vallen, en daaruit wat het best past bij wat je wel vertelde.";
    return {recs: recs, ids: ids, lijst: lijst, stap: stap, tekst: tekst};
  }

  // Bekende geuren voor wie (bijna) niets invult: 4 tot 6 uit top10.json, te koop en binnen budget.
  function maakBekend(top10, voorWie, idx, refIds, inBudget, budgetMax, top){
    var uit = [], gezien = {};
    function voeg(p){
      if (!p || gezien[p.id] || refIds[p.id] || !idx.teKoop[p.id] || !inBudget(p)) return;
      gezien[p.id] = true;
      uit.push({id: p.id, naam: p.naam, merk: p.merk, concentratie: p.concentratie, koop: koopInfo(idx, p, budgetMax)});
    }
    if (top10) {
      var heren = top10.ids || [], dames = top10.ids_dames || [], lijst = [];
      if (voorWie === "heren") lijst = heren;
      else if (voorWie === "dames") lijst = dames;
      else for (var i = 0; i < Math.max(heren.length, dames.length); i++) { if (i < heren.length) lijst.push(heren[i]); if (i < dames.length) lijst.push(dames[i]); }
      lijst.forEach(function(id){ if (uit.length < 6) voeg(idx.perId[id]); });
    }
    // Te weinig over (strak budget)? Vul aan met wat bovenaan de gewone lijst staat.
    if (top10 && uit.length < 4) top.forEach(function(x){ if (uit.length < 4) voeg(x.p); });
    return uit;
  }

  function klasseNummer(v){
    for (var i = 0; i < STERKTE_KLASSEN.length; i++) if (STERKTE_KLASSEN[i].v === v) return i;
    return -1;
  }

  return {
    normalize: normalize,
    // Engine v2
    explain: explain, BUDGET_STAPPEN: BUDGET_STAPPEN, budgetNaarStap: budgetNaarStap, maakIndex: maakIndex, maakProfiel: maakProfiel, ruweGelijkenis: ruweGelijkenis, gelijkenisScore: gelijkenisScore, niveauVoorScore: niveauVoorScore, basisNaam: basisNaam,
    GEWICHT: GEWICHT, RUW_ONDER: RUW_ONDER, RUW_BOVEN: RUW_BOVEN, NIVEAU_STERK: NIVEAU_STERK, NIVEAU_VERWANT: NIVEAU_VERWANT,
    NIVEAU_OVERLAP: NIVEAU_OVERLAP, TIP_MIN_SCORE: TIP_MIN_SCORE, TOP_MAX: TOP_MAX, ZONDER_PRIJS_MAX: ZONDER_PRIJS_MAX, TIPS_MAX: TIPS_MAX
  };
});
