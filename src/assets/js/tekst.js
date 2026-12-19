/* Kleine hulpjes voor tekst die de browser zelf maakt (wizard, uitslag). Gedeeld, zodat bedragen en dagdelen overal hetzelfde ogen.
   - vast(tekst): vaste spaties (U+00A0), zodat een regel niet breekt tussen het euroteken en het bedrag en tussen 's en avonds.
     build.py doet hetzelfde voor de HTML die het bouwt (vaste_spaties() in build.py).
   - euro(bedrag): "€ 29,99" met vaste spatie. euroHeel(bedrag): zonder ",00" als het een rond bedrag is.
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

  var api = { vast: vast, euro: euro, euroHeel: euroHeel };
  if (typeof window !== 'undefined') window.PPTekst = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
