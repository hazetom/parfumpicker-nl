/* Meten (Umami) en de plek op winkellinks. Anoniem: geen cookies, geen persoonsgegevens. Zie docs/metingen.md.
   - PPMeet.event(naam, eigenschappen): telt een gebeurtenis, als de teller op de pagina staat. Zonder teller (of als die
     geblokkeerd is) gebeurt er niets, en een fout in de teller maakt nooit iets stuk.
   - PPMeet.eenmaal(naam, eigenschappen): hetzelfde, maar hooguit één keer per paginabezoek per naam.
   - PPMeet.winkelLink(url, plek): zet de plek als AWIN-clickref op een winkellink (&clickref=uitslag-1). Alleen de plek op onze site.
     AWIN: kleine letters, hooguit 50 tekens, geen # + " ; & | '. Een clickref die er al staat wordt vervangen.
     Hetzelfde doet winkel_link() in build.py voor de HTML die het bouwt.
   A/B-tests (data/tests.json, docs/tests.md): staat er een test aan, dan zet src/ab/kop.js in de kop window.PPAB = { testnaam: variant }.
   - Elke gebeurtenis krijgt er een eigenschap bij: ab-<testnaam> met de variant. Ook de klikken die Umami zelf meet (data-umami-event):
     een luisteraar op window zet daar vlak voor data-umami-event-ab-<testnaam> bij.
   - ab-weergave { test, variant }: één keer per test per paginabezoek, zodat Umami ook weet hoeveel bezoeken elke variant kreeg.
   Staat er geen test aan, dan is window.PPAB er niet en doet dit alles niets.
   Namen van gebeurtenissen: kleine letters met streepjes. Draait ook in Node (tests/meet.test.js, tests/ab.test.js). */
(function () {
  'use strict';
  var gedaan = {};

  // De tests die voor deze bezoeker gelden: { naam: variant }, of null als er geen test aan staat.
  function proef() {
    try {
      var ab = typeof window !== 'undefined' && window.PPAB;
      if (!ab || typeof ab !== 'object') return null;
      return Object.keys(ab).length ? ab : null;
    } catch (e) { return null; }
  }

  function event(naam, eigenschappen) {
    try {
      var u = typeof window !== 'undefined' && window.umami;
      if (u && typeof u.track === 'function') {
        var ab = proef();
        if (ab) {
          var alles = {};
          Object.keys(ab).forEach(function (t) { alles['ab-' + t] = ab[t]; });
          if (eigenschappen) Object.keys(eigenschappen).forEach(function (k) { alles[k] = eigenschappen[k]; });   // wat de aanroeper meegeeft gaat voor
          u.track(naam, alles);
        } else if (eigenschappen) u.track(naam, eigenschappen); else u.track(naam);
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

  // Klikken die Umami zelf meet (data-umami-event="..."): de test en variant gaan als data-umami-event-ab-<test> mee.
  // Umami luistert met capture op document; deze luisteraar zit op window en komt dus eerder.
  function klikMetTest(e) {
    try {
      var ab = proef();
      var el = ab && e.target && e.target.closest && e.target.closest('[data-umami-event]');
      if (!el) return;
      Object.keys(ab).forEach(function (t) { el.setAttribute('data-umami-event-ab-' + t, ab[t]); });
    } catch (x) { /* nooit iets stukmaken */ }
  }

  // Eén keer per paginabezoek: welke variant dit bezoek kreeg (ab-weergave, per test). Is de teller er nog niet, dan nog eens bij window load.
  function start() {
    var ab = proef();
    if (!ab) return;
    window.addEventListener('click', klikMetTest, true);
    var verstuurd = {};
    var stuur = function () {
      Object.keys(ab).forEach(function (t) {
        if (verstuurd[t]) return;
        try {
          var u = window.umami;
          if (u && typeof u.track === 'function') { u.track('ab-weergave', { test: t, variant: ab[t] }); verstuurd[t] = 1; }
        } catch (x) { /* nooit iets stukmaken */ }
      });
    };
    stuur();
    window.addEventListener('load', stuur);
  }

  var api = { event: event, eenmaal: eenmaal, winkelLink: winkelLink, start: start, klikMetTest: klikMetTest };
  if (typeof window !== 'undefined') { window.PPMeet = api; if (window.document) start(); }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
