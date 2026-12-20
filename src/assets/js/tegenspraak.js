/* Tegenspraak: zinnen uit de geurverhalen (data/verhalen.jsonl) en "Deze geur als cadeau" (data/cadeau.jsonl) die tegen een antwoord
   van de bezoeker ingaan, laten we op de uitslag weg. Die teksten zijn per parfum geschreven, niet per bezoeker. Voorbeelden uit de
   audit van 20 december 2026: "licht genoeg voor overdag" bij 's avonds, "meer iets voor de avond dan voor kantoor" bij kantoor,
   "Als ze La Vie Est Belle draagt" terwijl er "Weet ik niet" was gekozen.

   Per zin kijken we naar drie dingen:
   - moment: de zin zegt dat de geur niet past bij kantoor of overdag (te veel, te zwaar, niet voor, meer voor de avond dan voor ...),
     of dat hij licht is voor overdag en te licht voor de avond;
   - seizoen (alleen bij "Deze geur als cadeau" en "past bij", en alleen als de bezoeker één seizoensgroep koos): de zin noemt de winter
     of juist de zomer als het moment voor deze geur;
   - geur: de zin gaat ervan uit dat de ontvanger een bepaald parfum draagt ("Draagt hij nu Eros", "zeker als ze Si draagt"), terwijl
     de bezoeker dat parfum niet noemde.
   Gaat een zin tegen een antwoord in, dan proberen we eerst alleen het laatste stuk weg te laten (na ", en", ", maar" of ";"), anders
   de hele zin. Pure functies, geen DOM. Browser: window.PPTegenspraak. Node: require("./tegenspraak.js") (tests/tegenspraak.test.js). */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PPTegenspraak = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function norm(t) {
    var s = String(t == null ? '' : t).toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/['\u2019`´]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  // Woorden die bij een tegenwerping horen, en woorden die de tegenwerping weer opheffen ("niet te sterk voor kantoor").
  var OPGEHEVEN = /\b(niet (te|zo)|nooit|geen last|niemand)\b/;
  var WERK = /\b(kantoor\w*|werk|werkdag\w*|het werk)\b/;
  var OVERDAG = /\boverdag\b/;
  var TEGEN_DAG = /\b(te veel|te zwaar|te sterk|wat veel|al (snel|gauw)|niet voor|minder voor|beter zuinig|kies dan iets)\b|\bdan voor (kantoor|overdag|het werk|een (gewone )?werkdag)\b/;
  var AVOND = /\b(avond\w*|avondje|uitgaan|uit eten|feest\w*)\b|'s avonds/;
  var TEGEN_AVOND = /\b(te licht|wat licht|weinig aan|kies dan iets|past een \w+ (geur )?beter)\b/;
  var LICHT_DAG = /\b(licht|zacht) genoeg (voor|om) overdag\b/;
  var KOU = /\b(winter\w*|kerst\w*|herfst\w*|koude (maanden|avonden|dagen)|koudere maanden|als het koud is)\b/;
  var WARMTE = /\b(zomer\w*|lente|voorjaar|warme (dag|dagen|werkdag|zomerdag)|strand\w*|terras)\b/;
  var TEGEN_SEIZOEN = /\b(te licht|wat licht|te zwaar|wat zwaar|weinig aan|kies dan iets)\b/;
  var HELE_JAAR = /\b(hele jaar|elk seizoen|alle seizoenen|tot ver in)\b/;
  var DRAGEN = /\b(draagt|draag|draagt|heeft|hebt|kent|vindt|gebruikt|houdt)\b|\b(zijn|haar|je) geur\b/;

  /* Waar gaat deze zin tegenin? Geeft een lijst labels, zoals in data/weten-tegen.json: "moment:kantoor", "moment:dagelijks",
     "moment:avond", "moment:uitgaan", "seizoen:lente_zomer", "seizoen:herfst_winter", en "geur" voor een parfum dat de bezoeker
     niet noemde. opties.seizoen: ook naar het seizoen kijken. opties.namen: zie maakNamen(); opties.refs: de namen die de bezoeker
     noemde; opties.eigen: de naam van het parfum zelf (die mag een zin altijd noemen). */
  function tegen(zin, opties) {
    var o = opties || {}, z = String(zin || ''), s = ' ' + z.toLowerCase() + ' ', uit = [];
    var opgeheven = OPGEHEVEN.test(s);
    function voeg(l) { if (uit.indexOf(l) < 0) uit.push(l); }
    // moment
    if (!opgeheven && TEGEN_DAG.test(s)) {
      if (WERK.test(s) || OVERDAG.test(s)) voeg('moment:kantoor');
      if (OVERDAG.test(s)) voeg('moment:dagelijks');
    }
    if (LICHT_DAG.test(s) || (!opgeheven && AVOND.test(s) && TEGEN_AVOND.test(s))) { voeg('moment:avond'); voeg('moment:uitgaan'); }
    // seizoen
    if (o.seizoen && !HELE_JAAR.test(s)) {
      var kou = KOU.test(s), warm = WARMTE.test(s), neg = TEGEN_SEIZOEN.test(s);
      if (kou && !warm) voeg(neg ? 'seizoen:herfst_winter' : 'seizoen:lente_zomer');
      if (warm && !kou) voeg(neg ? 'seizoen:lente_zomer' : 'seizoen:herfst_winter');
    }
    // een parfum dat de ontvanger zou dragen
    // Een zin met "nog niet" of "niet alleen" is een waarschuwing ("Kent ze Flowerbomb nog niet, geef dan eerst de gewone"), geen aanname: die blijft.
    if (o.namen && DRAGEN.test(s) && !/\b(nog niet|niet alleen)\b/.test(s)) {
      // De eigen naam mag, behalve als het om "de gewone" gaat: dat is een ander parfum (de gewone Sauvage bij Sauvage Parfum).
      var eigen = o.eigen && !/\bgewone\b/.test(s) ? norm(String(o.eigen).replace(CONC_EIGEN, '')) : '';
      var genoemd = namenIn(z, o.namen).filter(function (n) { return n !== eigen; });
      if (genoemd.length) {
        var refs = (o.refs || []).map(norm).filter(Boolean);
        var bekend = genoemd.some(function (n) {
          return refs.some(function (r) { return r === n || r.indexOf(n + ' ') === 0 || n.indexOf(r + ' ') === 0; });
        });
        if (!bekend) voeg('geur');
      }
    }
    return uit;
  }

  /* De namen om naar te zoeken: de naam van elk parfum zoals je hem uitspreekt (zonder "Eau de Parfum" en dergelijke), met
     hoofdletters zoals in de data, want in een zin staat een parfumnaam met een hoofdletter. Gewone woorden laten we weg. */
  var CONC_EIGEN = /\s+(eau de parfum|eau de toilette|extrait de parfum|extrait|parfum|edp|edt)$/i;
  var CONC = /\s+(eau de parfum|eau de toilette|extrait de parfum|parfum intense|extrait|parfum|edp|edt|intense|elixir)$/i;
  var GEWOON = { homme: 1, 'pour homme': 1, femme: 1, 'pour femme': 1, man: 1, men: 1, woman: 1, women: 1, parfum: 1, eau: 1, intense: 1,
    elixir: 1, absolu: 1, 'l homme': 1, 'le parfum': 1, 'eau fraiche': 1, original: 1, classic: 1, noir: 1, black: 1, gold: 1, rose: 1, oud: 1 };
  function spreek(naam) {
    var n = String(naam || '').trim(), vorige = null;
    while (n !== vorige) { vorige = n; n = n.replace(CONC, '').trim(); }
    return n;
  }
  function maakNamen(parfums) {
    var gezien = {}, uit = [];
    (parfums || []).forEach(function (p) {
      var n = spreek(p.naam), k = norm(n);
      if (!k || GEWOON[k] || gezien[n]) return;
      gezien[n] = true;
      uit.push(n);
    });
    // Langste eerst: "Stronger With You" vóór "You".
    uit.sort(function (a, b) { return b.length - a.length; });
    return uit;
  }
  function esc(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function namenIn(zin, namen) {
    var rest = ' ' + zin + ' ', uit = [];
    namen.forEach(function (n) {
      var re = new RegExp('(^|[^A-Za-z\u00C0-\u024F0-9])' + esc(n) + '(?=$|[^A-Za-z\u00C0-\u024F0-9])');
      if (re.test(rest)) { uit.push(norm(n)); rest = rest.replace(re, '$1 '); }
    });
    return uit;
  }

  function zinnen(tekst) { return String(tekst || '').match(/[^.!?]+[.!?]*/g) || []; }

  /* Laat uit een tekst weg wat tegen de antwoorden ingaat. antwoorden: { moment: [...], seizoen: [...] }.
     Geeft { tekst, weg: [{ zin, labels }] }: weg zijn de hele zinnen die eruit gingen (een ingekort stuk telt niet). */
  function zuiver(tekst, antwoorden, opties) {
    var a = antwoorden || {}, o = opties || {}, labels = {};
    (a.moment || []).forEach(function (m) { labels['moment:' + m] = true; });
    if ((a.seizoen || []).length === 1) labels['seizoen:' + a.seizoen[0]] = true;
    labels.geur = true;
    var zo = { seizoen: !!o.seizoen && (a.seizoen || []).length === 1, namen: o.namen, refs: o.refs, eigen: o.eigen };
    var botst = function (z) { return tegen(z, zo).filter(function (l) { return labels[l]; }); };
    var uit = [], weg = [];
    zinnen(tekst).forEach(function (ruw) {
      var z = ruw.trim();
      if (!z) return;
      var b = botst(z);
      if (!b.length) { uit.push(z); return; }
      // Eerst alleen het laatste stuk weglaten, als het begin op zichzelf een goede zin is.
      var m = /^(.*?)(,\s+(en|maar|dus|want)\s+|;\s+)(?!.*(,\s+(en|maar|dus|want)\s+|;\s+))(.*)$/.exec(z);
      if (m && m[1].split(/\s+/).length >= 4 && !botst(m[1]).length && botst(m[6]).length) { uit.push(m[1].replace(/[,;:]$/, '') + '.'); return; }
      weg.push({ zin: z, labels: b });
    });
    return { tekst: uit.join(' '), weg: weg };
  }

  return { tegen: tegen, zuiver: zuiver, maakNamen: maakNamen, zinnen: zinnen };
});
