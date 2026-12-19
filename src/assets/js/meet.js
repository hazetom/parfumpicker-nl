/* Meten (Umami) en de plek op winkellinks. Anoniem: geen cookies, geen persoonsgegevens. Zie docs/metingen.md.
   - PPMeet.event(naam, eigenschappen): telt een gebeurtenis, als de teller op de pagina staat. Zonder teller (of als die
     geblokkeerd is) gebeurt er niets, en een fout in de teller maakt nooit iets stuk.
   - PPMeet.eenmaal(naam, eigenschappen): hetzelfde, maar hooguit één keer per paginabezoek per naam.
   - PPMeet.winkelLink(url, plek): zet de plek als AWIN-clickref op een winkellink (&clickref=uitslag-1). Alleen de plek op onze site.
     AWIN: kleine letters, hooguit 50 tekens, geen # + " ; & | '. Een clickref die er al staat wordt vervangen.
     Hetzelfde doet winkel_link() in build.py voor de HTML die het bouwt.
   Namen van gebeurtenissen: kleine letters met streepjes. Draait ook in Node (tests/meet.test.js). */
(function () {
  'use strict';
  var gedaan = {};

  function event(naam, eigenschappen) {
    try {
      var u = typeof window !== 'undefined' && window.umami;
      if (u && typeof u.track === 'function') {
        if (eigenschappen) u.track(naam, eigenschappen); else u.track(naam);
        return true;
      }
    } catch (e) { /* de teller mag nooit iets stukmaken */ }
    return false;
  }

  function eenmaal(naam, eigenschappen) {
    if (gedaan[naam]) return false;
    gedaan[naam] = true;
    return event(naam, eigenschappen);
  }

  function winkelLink(url, plek) {
    var p = String(plek || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 50);
    var u = String(url || '').replace(/([?&])clickref=[^&#]*&?/, '$1').replace(/[?&]+$/, '');
    if (!p) return u;
    return u + (u.indexOf('?') > -1 ? '&' : '?') + 'clickref=' + encodeURIComponent(p);
  }

  var api = { event: event, eenmaal: eenmaal, winkelLink: winkelLink };
  if (typeof window !== 'undefined') window.PPMeet = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
