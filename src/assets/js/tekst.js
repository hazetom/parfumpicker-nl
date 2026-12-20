/* Kleine hulpjes voor tekst die de browser zelf maakt (wizard, uitslag). Gedeeld, zodat bedragen en dagdelen overal hetzelfde ogen.
   - vast(tekst): vaste spaties (U+00A0), zodat een regel niet breekt tussen het euroteken en het bedrag en tussen 's en avonds.
     build.py doet hetzelfde voor de HTML die het bouwt (vaste_spaties() in build.py).
   - euro(bedrag): "€ 29,99" met vaste spatie. euroHeel(bedrag): zonder ",00" als het een rond bedrag is.
   - De zinnen van de uitslag over het budget (getalWoord, geurenTelling, tekortZin, besteZin, alleLink, oudBudgetZin): getallen tot en met
     twaalf voluit ("zes geuren", "één geur"), daarboven met cijfers.
   Draait ook in Node (zie tests/tekst.test.js). */
(function () {
  'use strict';
  var DAGDEEL = /(^|[^A-Za-z0-9\u00c0-\u024f])(['\u2019]s) (?=(?:avonds|ochtends|middags|nachts|winters|zomers|morgens)(?![A-Za-z]))/gi;
  var EURO = /€ (?=\d)/g;

  function vast(tekst) {
    return String(tekst == null ? '' : tekst).replace(EURO, '€\u00a0').replace(DAGDEEL, '$1$2\u00a0');
  }
  function euro(bedrag) {
    return '€\u00a0' + Number(bedrag).toFixed(2).replace('.', ',');
  }
  function euroHeel(bedrag) {
    return euro(bedrag).replace(',00', '');
  }

  var GETAL = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
  function getalWoord(n) { return n >= 0 && n <= 12 && n === Math.floor(n) ? GETAL[n] : String(n); }
  function geurenTelling(n) { return n === 1 ? 'één geur' : getalWoord(n) + ' geuren'; }
  /* "Tot € 40 hebben we nu zes geuren voor haar." wie is ' voor haar', ' voor hem' of ''. */
  function tekortZin(budget, n, wie) { return 'Tot ' + euroHeel(budget) + ' hebben we nu ' + geurenTelling(n) + (wie || '') + '.'; }
  /* Hoeveel de uitslag zelf toont (de eerste keuze en de andere keuzes), als er meer geuren onder het budget zijn dan hij toont. */
  // Telt de eerste keuze mee, dus "op deze pagina" (onder Andere keuzes staat er één minder). Proef ronde 2.
  function besteZin(getoond) { return getoond === 1 ? 'Op deze pagina staat de geur die het best bij je antwoorden past.' : 'Op deze pagina staan de ' + getalWoord(getoond) + ' die het best bij je antwoorden passen.'; }
  function alleLink(n) { return 'Bekijk alle ' + getalWoord(n); }
  /* Een oude link met een budget dat geen stap meer is. onder: hoeveel geuren er tot dat oude budget zijn (alleen bij een bedrag onder de laagste stap),
     naar: het budget van nu (een getal) of null. */
  function oudBudgetZin(oud, onder, naar, onderLaagste) {
    var nu = typeof naar === 'number' ? 'we kijken naar geuren tot ' + euroHeel(naar) : 'we kijken naar alle prijzen';
    if (onderLaagste) return 'Je link had een budget tot ' + euroHeel(oud) + '. Daar hebben we nu ' + (onder ? geurenTelling(onder) : 'niets') + ' voor, dus ' + nu + '.';
    return 'Je link had een budget tot ' + euroHeel(oud) + '. Dat is geen vaste stap meer, dus ' + nu + '.';
  }

  var api = { vast: vast, euro: euro, euroHeel: euroHeel, getalWoord: getalWoord, geurenTelling: geurenTelling, tekortZin: tekortZin, besteZin: besteZin,
    alleLink: alleLink, oudBudgetZin: oudBudgetZin };
  if (typeof window !== 'undefined') window.PPTekst = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
