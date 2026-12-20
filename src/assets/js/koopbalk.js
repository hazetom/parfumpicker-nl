/* De koopbalk onderin op de telefoon (parfumpagina en uitslag): naam, prijs van de gekozen maat en de knop naar de winkel.
   Hij komt in beeld zodra je voorbij de koopknoppen bent gescrold (het koopblok en de knop bovenaan zijn allebei uit beeld),
   en gaat weg als een van die twee weer in beeld komt, als het toetsenbord open is of als het scherm breder is dan een telefoon.
   Verborgen is hij inert en aria-hidden, dus niet in de tabvolgorde. Prijs en knop volgen de gekozen maat via maat.js.
   De parfumpagina start hem zelf; de uitslag roept PPKoopbalk.start() aan als het koopblok getekend is. */
(function () {
  'use strict';
  var TELEFOON = '(max-width: 767px)';

  function start() {
    var balk = document.querySelector('[data-koopbalk]');
    var blok = document.querySelector('[data-koop]');
    if (!balk || !blok || balk.dataset.gestart) return;
    balk.dataset.gestart = '1';
    var html = document.documentElement;
    // De prijs met knop in het koopblok telt als zone, niet het hele blok: op de telefoon staat die rij verborgen (de knop bovenaan
    // is dan de enige), en wie verderop een maat kiest, ziet zo de balk met prijs en knop.
    var rij = blok.querySelector('.koop-rij');
    var zones = [rij || blok].concat(Array.prototype.slice.call(document.querySelectorAll('[data-koop-zone]')));
    var inBeeld = new Map();
    var aan = false;
    var mq = window.matchMedia(TELEFOON);
    html.classList.add('heeft-koopbalk');

    function typt() {
      var a = document.activeElement;
      if (a && (a.tagName === 'TEXTAREA' || a.isContentEditable || (a.tagName === 'INPUT' && !/^(radio|checkbox|button|submit|reset)$/i.test(a.type)))) return true;
      var vv = window.visualViewport;
      return !!(vv && vv.height < window.innerHeight * 0.7);
    }
    function zet(nieuw) {
      if (nieuw === aan) return;
      aan = nieuw;
      balk.classList.toggle('koopbalk--aan', aan);
      html.classList.toggle('koopbalk-open', aan);
      if (aan) {
        balk.removeAttribute('inert'); balk.removeAttribute('aria-hidden');
        if (window.PPMeet) window.PPMeet.eenmaal('koopbalk-getoond');
      } else {
        if (balk.contains(document.activeElement)) document.activeElement.blur();
        balk.setAttribute('inert', ''); balk.setAttribute('aria-hidden', 'true');
      }
    }
    function bijwerken() {
      if (!mq.matches || typt()) { zet(false); return; }
      var ietsInBeeld = zones.some(function (z) { return inBeeld.get(z); });
      // Pas tonen als je er voorbij bent: minstens één koopknop staat boven het scherm.
      var voorbij = zones.some(function (z) { return z.getBoundingClientRect().bottom < 0; });
      zet(!ietsInBeeld && voorbij);
    }
    if ('IntersectionObserver' in window) {
      // 120px onder het scherm telt al als in beeld: zo flitst de balk niet tussen de knop bovenaan en het koopblok.
      var io = new IntersectionObserver(function (items) {
        items.forEach(function (it) { inBeeld.set(it.target, it.isIntersecting); });
        bijwerken();
      }, { rootMargin: '0px 0px 120px 0px' });
      zones.forEach(function (z) { io.observe(z); });
    } else {
      window.addEventListener('scroll', function () {
        zones.forEach(function (z) { var r = z.getBoundingClientRect(); inBeeld.set(z, r.bottom > 0 && r.top < window.innerHeight + 120); });
        bijwerken();
      }, { passive: true });
    }
    if (mq.addEventListener) mq.addEventListener('change', bijwerken);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', bijwerken);
    document.addEventListener('focusin', bijwerken);
    document.addEventListener('focusout', function () { setTimeout(bijwerken, 0); });
    bijwerken();
  }

  window.PPKoopbalk = { start: start };
  if (document.querySelector('[data-koopbalk]')) start();
})();
